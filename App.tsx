import React, { useEffect, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';

import { supabase } from './supabase';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import TaskBoard from './components/TaskBoard';
import ClientView from './components/ClientView';
import AIAssistant from './components/AIAssistant';
import AuthPage from './components/AuthPage';
import ProfileView from './components/ProfileView';
import TeamView from './components/TeamView';
import AdminView from './components/AdminView';

import { ICONS, isBirthdayToday } from './constants';
import { Client, Task, User } from './types';
import { db } from './supabaseClient';

type WorkspaceCache = {
  currentUser: User | null;
  workspaceId: string | null;
  clients: Client[];
  tasks: Task[];
  members: User[];
};

const WORKSPACE_CACHE_KEY = 'agency_workspace_cache_v1';

const App: React.FC = () => {
  const loadingMessages = [
    'Ligando propulsores...',
    'Sincronizando workspace...',
    'Organizando tarefas...',
    'Carregando tripulação...',
    'Preparando painel de comando...',
  ];

  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);

  const [session, setSession] = useState<Session | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  const [activeSection, setActiveSection] = useState<string>('dashboard');
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [hasBootstrapped, setHasBootstrapped] = useState(false);
  const [isRefreshingData, setIsRefreshingData] = useState(false);

  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('agency_theme');
    return saved === 'light' ? false : true;
  });

  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
  const [newClientName, setNewClientName] = useState('');

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);

  const [clients, setClients] = useState<Client[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<User[]>([]);

  const hasHydratedCacheRef = useRef(false);

  const saveWorkspaceCache = (payload: WorkspaceCache) => {
    try {
      sessionStorage.setItem(WORKSPACE_CACHE_KEY, JSON.stringify(payload));
    } catch (error) {
      console.error('Falha ao salvar cache do workspace:', error);
    }
  };

  const readWorkspaceCache = (): WorkspaceCache | null => {
    try {
      const raw = sessionStorage.getItem(WORKSPACE_CACHE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as WorkspaceCache;
    } catch (error) {
      console.error('Falha ao ler cache do workspace:', error);
      return null;
    }
  };

  const clearWorkspaceCache = () => {
    try {
      sessionStorage.removeItem(WORKSPACE_CACHE_KEY);
    } catch (error) {
      console.error('Falha ao limpar cache do workspace:', error);
    }
  };

  const loadMembersIfNeeded = async (wid?: string | null) => {
    try {
      const targetWorkspaceId = wid || workspaceId;
      if (!targetWorkspaceId) return;

      if (members.length > 0) return;

      const dbMembers = await db.fetchWorkspaceMembers(targetWorkspaceId);
      const safeMembers = Array.isArray(dbMembers) ? dbMembers : [];

      setMembers(safeMembers);

      saveWorkspaceCache({
        currentUser,
        workspaceId: targetWorkspaceId,
        clients,
        tasks,
        members: safeMembers,
      });
    } catch (e) {
      console.error('Erro ao carregar membros sob demanda:', e);
    }
  };

  useEffect(() => {
    if (!isLoadingData) return;

    const interval = window.setInterval(() => {
      setLoadingMessageIndex((prev) => (prev + 1) % loadingMessages.length);
    }, 1800);

    return () => window.clearInterval(interval);
  }, [isLoadingData]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('agency_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('agency_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setIsLoadingAuth(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (hasHydratedCacheRef.current) return;

    const cached = readWorkspaceCache();
    if (!cached) {
      hasHydratedCacheRef.current = true;
      return;
    }

    setCurrentUser(cached.currentUser);
    setWorkspaceId(cached.workspaceId);
    setClients(cached.clients || []);
    setTasks(cached.tasks || []);
    setMembers(cached.members || []);

    setHasBootstrapped(true);
    setIsLoadingData(false);
    hasHydratedCacheRef.current = true;
  }, []);

  useEffect(() => {
    const loadWorkspaceData = async () => {
      if (!session?.user) {
        setWorkspaceId(null);
        setCurrentUser(null);
        setClients([]);
        setTasks([]);
        setMembers([]);
        setHasBootstrapped(false);
        setIsLoadingData(false);
        setIsRefreshingData(false);
        clearWorkspaceCache();
        return;
      }

      const shouldBlockScreen = !hasBootstrapped;

      if (shouldBlockScreen) {
        setIsLoadingData(true);
      } else {
        setIsRefreshingData(true);
      }

      try {
        const user = session.user;

        const wid = await db.getMyWorkspaceId(true);
        setWorkspaceId(wid);

        if (!wid) {
          const fallbackUser: User = {
            id: user.id,
            name: user.email?.split('@')[0] || 'Usuário',
            email: user.email || '',
            role: 'Member',
            joinedAt: '',
            photo: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email || user.id}`,
          };

          setCurrentUser(fallbackUser);
          setClients([]);
          setTasks([]);
          setMembers([]);

          saveWorkspaceCache({
            currentUser: fallbackUser,
            workspaceId: null,
            clients: [],
            tasks: [],
            members: [],
          });

          setHasBootstrapped(true);
          return;
        }

        const { data: wmRow, error: wmErr } = await supabase
          .from('workspace_members')
          .select('role,status')
          .eq('workspace_id', wid)
          .eq('user_id', user.id)
          .maybeSingle();

        if (wmErr) throw wmErr;

        const { data: profileRow, error: profileErr } = await supabase
          .from('profiles')
          .select('name, avatar_url, birth_date, created_at')
          .eq('id', user.id)
          .maybeSingle();

        if (profileErr) throw profileErr;

        const appUser: User = {
          id: user.id,
          name:
            (profileRow?.name as string) ||
            (user.user_metadata?.name as string) ||
            user.email?.split('@')[0] ||
            'Usuário',
          email: user.email || '',
          role: (wmRow?.role as string) || 'Member',
          joinedAt: profileRow?.created_at
            ? new Date(profileRow.created_at).toLocaleDateString()
            : '',
          photo:
            (profileRow?.avatar_url as string) ||
            `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email || user.id}`,
          birthDate: (profileRow?.birth_date as string) || undefined,
        };

        console.time('workspaceLoad');

        const [dbClients, dbTasks] = await Promise.all([
          db.fetchClients(wid),
          db.fetchTasks(wid),
        ]);

        console.timeEnd('workspaceLoad');
        console.log('clients:', dbClients);
        console.log('tasks:', dbTasks);

        const safeClients = Array.isArray(dbClients) ? dbClients : [];
        const safeTasks = Array.isArray(dbTasks) ? dbTasks : [];
        const safeMembers = Array.isArray(members) ? members : [];

        setCurrentUser(appUser);
        setClients(safeClients);
        setTasks(safeTasks);

        saveWorkspaceCache({
          currentUser: appUser,
          workspaceId: wid,
          clients: safeClients,
          tasks: safeTasks,
          members: safeMembers,
        });

        setHasBootstrapped(true);
      } catch (e: any) {
        console.error('Erro ao carregar dados do workspace:', e);

        const message = e?.message || '';

        if (!hasBootstrapped) {
          if (message.toLowerCase().includes('statement timeout')) {
            alert('O sistema demorou mais do que o esperado para responder. Atualize a página e tente novamente.');
          } else {
            alert(message || 'Erro ao carregar dados.');
          }
        } else {
          setIsRefreshingData(false);
        }
      } finally {
        setIsLoadingData(false);
        setIsRefreshingData(false);
      }
    };

    loadWorkspaceData();
  }, [session, hasBootstrapped]);

  useEffect(() => {
    if (activeSection === 'team' || activeSection === 'tasks') {
      loadMembersIfNeeded();
    }
  }, [activeSection]);

  const handleCreateClient = async () => {
    if (!newClientName.trim()) return;

    try {
      const newClient = {
        id: `client-${Date.now()}-${Math.floor(Math.random() * 1000000)}`,
        name: newClientName,
        logo: `https://api.dicebear.com/7.x/initials/svg?seed=${newClientName}`,
        cover_url:
          'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=2000',
        description: 'Nova marca registrada no workspace.',
        wiki: '# Wiki da Marca\n\nComece a documentar aqui.',
        links: [],
        tags: ['Nova Marca'],
      };

      const saved = await db.upsertClient(newClient);

      const nextClients = [saved as any, ...clients];
      setClients(nextClients);
      setNewClientName('');
      setIsAddClientModalOpen(false);
      setActiveSection(`client-${saved.id}`);

      saveWorkspaceCache({
        currentUser,
        workspaceId,
        clients: nextClients,
        tasks,
        members,
      });
    } catch (e: any) {
      console.error(e);
      alert(e?.message || 'Falha ao criar cliente no Supabase.');
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    if (!window.confirm('Excluir esta marca permanentemente?')) return;

    try {
      await db.deleteClient(clientId);

      const nextClients = clients.filter((c) => c.id !== clientId);
      const nextTasks = tasks.filter((t) => t.clientId !== clientId);

      setClients(nextClients);
      setTasks(nextTasks);
      setActiveSection('dashboard');

      saveWorkspaceCache({
        currentUser,
        workspaceId,
        clients: nextClients,
        tasks: nextTasks,
        members,
      });
    } catch (e: any) {
      console.error(e);
      alert(e?.message || 'Falha ao excluir cliente no Supabase.');
    }
  };

  const handleUpdateClient = async (updatedClient: Client) => {
    try {
      const saved = await db.upsertClient(updatedClient);
      const nextClients = clients.map((c) =>
        c.id === saved.id ? (saved as any) : c
      );

      setClients(nextClients);

      saveWorkspaceCache({
        currentUser,
        workspaceId,
        clients: nextClients,
        tasks,
        members,
      });
    } catch (e: any) {
      console.error(e);
      alert(e?.message || 'Falha ao salvar cliente.');
    }
  };

  const handleUpdateProfile = async (updatedUser: User) => {
    try {
      const nextMembers = members.map((m) =>
        m.id === updatedUser.id ? updatedUser : m
      );

      setCurrentUser(updatedUser);
      setMembers(nextMembers);

      const { error } = await supabase
        .from('profiles')
        .update({
          name: updatedUser.name,
          avatar_url: updatedUser.photo || null,
          birth_date: updatedUser.birthDate || null,
        })
        .eq('id', updatedUser.id);

      if (error) throw error;

      saveWorkspaceCache({
        currentUser: updatedUser,
        workspaceId,
        clients,
        tasks,
        members: nextMembers,
      });
    } catch (e: any) {
      console.error('Erro ao salvar perfil:', e);
      alert(e?.message || 'Falha ao salvar perfil no Supabase.');
    }
  };

  if (isLoadingAuth) {
    return (
      <div className="p-6 text-sm text-gray-400">
        Carregando autenticação...
      </div>
    );
  }

  if (!session) {
    return <AuthPage />;
  }

  if (isLoadingData && !hasBootstrapped) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-white dark:bg-notion-dark">
        <div className="relative mb-6">
          <div className="w-16 h-16 rounded-full border-4 border-brand/15 border-t-brand animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center text-brand text-lg">
            {ICONS.Sparkles}
          </div>
        </div>

        <p className="text-sm font-black text-gray-800 dark:text-white uppercase tracking-widest animate-pulse">
          {loadingMessages[loadingMessageIndex]}
        </p>

        <p className="mt-3 text-xs text-gray-400 uppercase tracking-[0.2em]">
          Aguarde um instante 🖖👽🛸
        </p>
      </div>
    );
  }

  const isUserBirthday = isBirthdayToday(currentUser?.birthDate);
  void isUserBirthday;
  void workspaceId;

  return (
    <div className="flex h-screen w-full bg-white dark:bg-notion-dark overflow-hidden relative text-[#37352f] dark:text-notion-darkText">
      {isRefreshingData && (
        <div className="absolute top-3 right-4 z-[200] px-3 py-1 rounded-full bg-black/70 text-white text-[10px] font-black uppercase tracking-widest">
          Atualizando...
        </div>
      )}

      <div
        className={`transition-all duration-300 ease-in-out h-full border-r border-[#ececec] dark:border-[#2b2b2b] bg-[#fbfbfa] dark:bg-notion-darkSide overflow-hidden flex-shrink-0 ${
          isSidebarVisible ? 'w-64' : 'w-0'
        }`}
      >
        <Sidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          clients={clients}
          currentUser={currentUser}
          onCollapse={() => setIsSidebarVisible(false)}
          onAddClientClick={() => setIsAddClientModalOpen(true)}
          darkMode={darkMode}
          toggleDarkMode={() => setDarkMode(!darkMode)}
        />
      </div>

      <main className="flex-1 overflow-hidden relative flex flex-col h-full bg-white dark:bg-notion-dark transition-all duration-300">
        {!isSidebarVisible && (
          <button
            onClick={() => setIsSidebarVisible(true)}
            className="absolute top-4 left-4 z-40 p-2 text-gray-400 hover:text-brand hover:bg-brand/10 dark:hover:bg-gray-800 rounded-lg transition-all group shadow-sm bg-white/80 dark:bg-notion-dark/80 backdrop-blur"
          >
            {ICONS.Menu}
          </button>
        )}

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className={activeSection === 'dashboard' ? 'block' : 'hidden'}>
            <Dashboard tasks={tasks} members={members} darkMode={darkMode} />
          </div>

          <div className={activeSection === 'tasks' ? 'block' : 'hidden'}>
            <TaskBoard
              currentUser={currentUser}
              clients={clients}
              tasks={tasks}
              setTasks={setTasks}
              members={members}
            />
          </div>

          <div className={activeSection === 'team' ? 'block' : 'hidden'}>
            <TeamView members={members} setMembers={setMembers} />
          </div>

          <div className={activeSection === 'admin' ? 'block' : 'hidden'}>
            <AdminView members={members} setMembers={setMembers} />
          </div>

          <div className={activeSection === 'profile' ? 'block' : 'hidden'}>
            {currentUser && (
              <ProfileView user={currentUser} onUpdate={handleUpdateProfile} />
            )}
          </div>

          {clients.map((client) => (
            <div
              key={client.id}
              className={
                activeSection === `client-${client.id}` ? 'block' : 'hidden'
              }
            >
              <ClientView
                client={client}
                onUpdate={handleUpdateClient}
                onDelete={handleDeleteClient}
                currentUser={currentUser}
              />
            </div>
          ))}
        </div>

        <AIAssistant />
      </main>

      {isAddClientModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-[4px] z-[150] flex items-center justify-center p-6 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-notion-darkCard w-full max-w-md rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 flex flex-col overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
            <div className="px-8 py-6 border-b border-gray-50 dark:border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-brand">
                {ICONS.Clients}
                <span className="text-xs font-black uppercase tracking-widest">
                  Nova Marca / Cliente
                </span>
              </div>
              <button
                onClick={() => setIsAddClientModalOpen(false)}
                className="text-gray-300 hover:text-gray-600 dark:hover:text-white"
              >
                {ICONS.Close}
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div>
                <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-widest">
                  NOME DA MARCA
                </label>
                <input
                  type="text"
                  autoFocus
                  placeholder="Ex: Apple Inc."
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateClient()}
                  className="w-full text-xl font-bold text-gray-800 dark:text-white bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand/20 transition-all"
                />
              </div>
            </div>

            <div className="p-8 pt-0 flex justify-end gap-3">
              <button
                onClick={() => setIsAddClientModalOpen(false)}
                className="px-6 py-2.5 text-xs font-bold text-gray-400"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreateClient}
                disabled={!newClientName.trim()}
                className="px-8 py-2.5 bg-black dark:bg-brand dark:text-black text-white rounded-xl text-xs font-black uppercase hover:opacity-90 transition-all"
              >
                Criar Marca
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
