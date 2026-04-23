import React, { useEffect, useState } from 'react';
import { User } from '../types';
import { db, isSupabaseConfigured } from '../supabaseClient';
import { supabase } from '../supabase';

interface AdminViewProps {
  members: User[];
  setMembers: React.Dispatch<React.SetStateAction<User[]>>;
}

const AdminView: React.FC<AdminViewProps> = ({ members, setMembers }) => {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');

  useEffect(() => {
    const boot = async () => {
      setLoading(true);
      setMsg('');
      try {
        if (!isSupabaseConfigured()) {
          setMsg('Supabase não configurado no .env');
          return;
        }

        const wid = await db.getMyWorkspaceId(true);
        setWorkspaceId(wid);

        if (!wid) {
          setMsg('Você não está vinculada a um workspace.');
        }
      } catch (e: any) {
        console.error(e);
        setMsg(e?.message || 'Erro ao carregar admin.');
      } finally {
        setLoading(false);
      }
    };

    boot();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  const handleAddLocalMember = () => {
    const email = inviteEmail.trim().toLowerCase();
    if (!email) return;

    const exists = members.some((m) => (m.email || '').toLowerCase() === email);
    if (exists) {
      setMsg('Esse e-mail já está na lista local.');
      return;
    }

    setMembers((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: email.split('@')[0],
        email,
        role: 'Member',
        joinedAt: new Date().toLocaleDateString(),
        photo: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
      },
    ]);

    setMsg('Adicionado localmente. Para inserir no workspace, use o SQL.');
    setInviteEmail('');
  };

  return (
    <div className="p-12">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black dark:text-white">Admin</h1>
          <p className="text-sm text-gray-400 mt-2">
            Controle de workspace, usuários e conexão com Supabase.
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="px-5 py-2 rounded-xl bg-black text-white dark:bg-brand dark:text-black text-xs font-black uppercase"
        >
          Sair
        </button>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-gray-100 dark:border-notion-darkBorder bg-white dark:bg-notion-darkCard p-6">
          <div className="text-xs font-black uppercase tracking-widest text-gray-400">
            Status
          </div>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Supabase</span>
              <span className="font-bold">
                {isSupabaseConfigured() ? 'configurado' : 'não configurado'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-gray-500">Workspace</span>
              <span className="font-mono text-xs">
                {workspaceId ? workspaceId : 'não encontrado'}
              </span>
            </div>

            {loading && <div className="text-gray-400 mt-4">Carregando...</div>}
            {!loading && msg && <div className="text-gray-300 mt-4">{msg}</div>}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 dark:border-notion-darkBorder bg-white dark:bg-notion-darkCard p-6">
          <div className="text-xs font-black uppercase tracking-widest text-gray-400">
            Adicionar usuário no workspace
          </div>

          <p className="text-xs text-gray-500 mt-3">
            No front não dá para buscar user_id pelo e-mail com segurança. O
            jeito correto é criar uma função RPC no Supabase, ou inserir
            manualmente no SQL.
          </p>

          <div className="mt-5 flex gap-3">
            <input
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="email@dominio.com"
              className="flex-1 px-4 py-3 rounded-xl bg-gray-50 dark:bg-black/20 border border-gray-100 dark:border-notion-darkBorder text-sm dark:text-white outline-none"
            />
            <button
              onClick={handleAddLocalMember}
              className="px-5 py-3 rounded-xl bg-brand text-black text-xs font-black uppercase"
            >
              Adicionar
            </button>
          </div>

          {workspaceId && (
            <div className="mt-6 text-xs text-gray-400">
              SQL exemplo, primeiro pegue o user_id no Auth. Depois rode:
              <div className="mt-3 p-4 rounded-xl bg-black/5 dark:bg-black/30 font-mono text-[11px] whitespace-pre-wrap">
                {`insert into public.workspace_members (workspace_id, user_id, role, status)
values ('${workspaceId}', 'USER_ID_AQUI', 'MEMBRO', 'active')
on conflict do nothing;`}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminView;
