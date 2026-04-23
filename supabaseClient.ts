import { supabase } from './supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = () => {
  const okUrl = SUPABASE_URL.includes('supabase.co');
  const okKey = SUPABASE_ANON_KEY.length > 40;
  return okUrl && okKey;
};

// Cache do workspace para não consultar toda hora
let workspaceIdCache: string | null = null;

type AnyObj = Record<string, any>;

/**
 * Converte task da UI para o formato do banco
 */
const mapTaskToDb = (task: AnyObj, workspaceId: string) => ({
  id: task.id,
  workspace_id: task.workspace_id || workspaceId,
  title: task.title ?? '',
  description: task.description ?? '',
  status: task.status ?? 'To Do',
  priority: task.priority ?? 'Medium',
  assignee: task.assignee ?? null,
  due_date: task.due_date ?? task.dueDate ?? null,
  client_id: task.client_id ?? task.clientId ?? null,
  type: task.type ?? null,
  tags: Array.isArray(task.tags) ? task.tags : [],
});

/**
 * Converte task do banco para o formato da UI
 */
const mapTaskFromDb = (row: AnyObj) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  status: row.status,
  priority: row.priority,
  assignee: row.assignee,
  dueDate: row.due_date,
  clientId: row.client_id,
  type: row.type,
  tags: row.tags ?? [],
});

/**
 * Converte cliente da UI para o formato do banco
 */
const mapClientToDb = (client: AnyObj, workspaceId: string) => ({
  id: client.id,
  workspace_id: client.workspace_id || workspaceId,
  name: client.name ?? '',
  logo: client.logo ?? null,
  cover_url: client.cover_url ?? client.coverUrl ?? null,
  description: client.description ?? null,
  wiki: client.wiki ?? null,
  links: client.links ?? [],
  tags: Array.isArray(client.tags) ? client.tags : [],
  instagram: client.instagram ?? null,
  drive_link: client.drive_link ?? client.driveLink ?? null,
  brandbook_link: client.brandbook_link ?? client.brandbookLink ?? null,
  notes: client.notes ?? null,
});

/**
 * Converte cliente do banco para o formato da UI
 */
const mapClientFromDb = (row: AnyObj) => ({
  id: row.id,
  name: row.name,
  logo: row.logo,
  cover_url: row.cover_url,
  description: row.description,
  wiki: row.wiki,
  links: row.links ?? [],
  tags: row.tags ?? [],
  instagram: row.instagram ?? null,
  drive_link: row.drive_link ?? null,
  brandbook_link: row.brandbook_link ?? null,
  notes: row.notes ?? null,
});

/**
 * Pega o user_id da sessão atual
 */
async function getSessionUserId() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user?.id || null;
}

export const db = {
  /**
   * Descobre o workspace do usuário logado
   * Usa cache para evitar bater no banco toda hora
   */
  async getMyWorkspaceId(force = false) {
    if (!force && workspaceIdCache) return workspaceIdCache;

    const userId = await getSessionUserId();
    if (!userId) return null;

    const { data, error } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', userId)
      .eq('status', 'active')
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    const wid = data?.workspace_id ?? null;
    workspaceIdCache = wid;
    return wid;
  },

  /**
   * Busca clientes do workspace
   * Enxuto, sem select *
   * Limite para não explodir consumo
   */
  async fetchClients(workspaceId: string) {
    const { data, error } = await supabase
      .from('clients')
      .select(
        'id, name, logo, cover_url, description, wiki, links, tags, instagram, drive_link, brandbook_link, notes'
      )
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;
    return (data || []).map(mapClientFromDb);
  },

  /**
   * Cria ou atualiza cliente
   */
  async upsertClient(client: AnyObj) {
    const workspaceId = await this.getMyWorkspaceId();
    if (!workspaceId) {
      throw new Error('Você não está vinculado a um workspace.');
    }

    const payload = mapClientToDb(client, workspaceId);

    const { data, error } = await supabase
      .from('clients')
      .upsert(payload, { onConflict: 'id' })
      .select(
        'id, name, logo, cover_url, description, wiki, links, tags, instagram, drive_link, brandbook_link, notes'
      )
      .single();

    if (error) throw error;
    return mapClientFromDb(data);
  },

  /**
   * Exclui cliente
   */
  async deleteClient(id: string) {
    const { error } = await supabase.from('clients').delete().eq('id', id);
    if (error) throw error;
  },

  /**
   * Busca tarefas do workspace
   * Enxuto, sem select *
   * Limite para não explodir consumo
   */
  async fetchTasks(workspaceId: string) {
    const { data, error } = await supabase
      .from('tasks')
      .select(
        'id, title, description, status, priority, assignee, due_date, client_id, type, tags'
      )
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) throw error;
    return (data || []).map(mapTaskFromDb);
  },

  /**
   * Cria ou atualiza task
   */
  async upsertTask(task: AnyObj) {
    const workspaceId = await this.getMyWorkspaceId();
    if (!workspaceId) {
      throw new Error('Você não está vinculado a um workspace.');
    }

    const payload = mapTaskToDb(task, workspaceId);

    const { data, error } = await supabase
      .from('tasks')
      .upsert(payload, { onConflict: 'id' })
      .select(
        'id, title, description, status, priority, assignee, due_date, client_id, type, tags'
      )
      .single();

    if (error) throw error;
    return mapTaskFromDb(data);
  },

  /**
   * Exclui task
   */
  async deleteTask(id: string) {
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) throw error;
  },

  /**
   * Busca perfil do usuário logado
   */
  async fetchMyProfile() {
    const { data: u, error: ue } = await supabase.auth.getUser();
    if (ue) throw ue;

    const userId = u.user?.id;
    if (!userId) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, avatar_url, birth_date, created_at')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;
    return data || null;
  },

  /**
   * Busca membros do workspace
   * Faz em 2 etapas menores, trazendo só o necessário
   */
  async fetchWorkspaceMembers(workspaceId: string) {
    const { data: workspaceMembers, error: workspaceMembersError } = await supabase
      .from('workspace_members')
      .select('user_id, role')
      .eq('workspace_id', workspaceId)
      .eq('status', 'active')
      .limit(50);

    if (workspaceMembersError) throw workspaceMembersError;

    const memberIds = (workspaceMembers || []).map((m: any) => m.user_id);
    if (memberIds.length === 0) return [];

    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, name, avatar_url, birth_date, created_at')
      .in('id', memberIds);

    if (profilesError) throw profilesError;

    const profilesMap = (profiles || []).reduce(
      (acc: Record<string, any>, profile: any) => {
        acc[profile.id] = profile;
        return acc;
      },
      {}
    );

    return (workspaceMembers || []).map((member: any) => {
      const profile = profilesMap[member.user_id];

      return {
        id: member.user_id,
        name: profile?.name || 'Usuário',
        email: '',
        role: member.role || 'MEMBRO',
        joinedAt: profile?.created_at
          ? new Date(profile.created_at).toLocaleDateString()
          : '',
        photo:
          profile?.avatar_url ||
          `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.user_id}`,
        birthDate: profile?.birth_date || undefined,
      };
    });
  },

  /**
   * Compatibilidade com código antigo
   */
  async upsert(table: string, payload: AnyObj) {
    if (table === 'tasks') return this.upsertTask(payload);
    if (table === 'clients') return this.upsertClient(payload);

    const { data, error } = await supabase
      .from(table)
      .upsert(payload)
      .select();

    if (error) throw error;
    return data;
  },

  /**
   * Compatibilidade com código antigo
   */
  async delete(table: string, id: string) {
    if (table === 'tasks') return this.deleteTask(id);
    if (table === 'clients') return this.deleteClient(id);

    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) throw error;
  },

  /**
   * Limpa cache local do workspace
   */
  clearWorkspaceCache() {
    workspaceIdCache = null;
  },
};
