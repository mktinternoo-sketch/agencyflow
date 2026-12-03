import React, { useMemo, useState } from 'react';
import { Task, Status, User, Priority, Client } from '../types';
import { ICONS } from '../constants';
import { db, isSupabaseConfigured } from '../supabaseClient';

const generateTaskId = () => {
  return `task-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
};

const STATUS_LABEL: Record<Status, string> = {
  'To Do': 'A Fazer',
  'In Progress': 'Em Andamento',
  Review: 'Em Revisão',
  Done: 'Concluído',
};

const PRIORITY_LABEL: Record<Priority, string> = {
  High: 'Alta',
  Medium: 'Média',
  Low: 'Baixa',
};

const normalizeText = (value?: string) => {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
};

interface TaskBoardProps {
  currentUser: User | null;
  clients: Client[];
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  members: User[];
}

interface Filters {
  search: string;
  clientId: string;
  status: string;
  priority: string;
  type: string;
  assignee: string;
  dateRange: string;
  tag: string;
}

const TaskBoard: React.FC<TaskBoardProps> = ({
  currentUser,
  clients,
  tasks,
  setTasks,
  members,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [tagInput, setTagInput] = useState('');

  const [filters, setFilters] = useState<Filters>({
    search: '',
    clientId: 'all',
    status: 'all',
    priority: 'all',
    type: 'all',
    assignee: 'all',
    dateRange: 'all',
    tag: 'all',
  });

  const columns: Status[] = ['To Do', 'In Progress', 'Review', 'Done'];

  const clientMap = useMemo(() => new Map(clients.map(c => [c.id, c.name])), [clients]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const clientName = clientMap.get(task.clientId) || '';

      const searchBase = normalizeText(filters.search);

      const matchSearch =
        searchBase === '' ||
        normalizeText(task.title).includes(searchBase) ||
        normalizeText(task.description).includes(searchBase) ||
        normalizeText(task.assignee).includes(searchBase) ||
        normalizeText(clientName).includes(searchBase);

      const matchClient =
        filters.clientId === 'all' || task.clientId === filters.clientId;

      const matchStatus =
        filters.status === 'all' || task.status === filters.status;

      const matchPriority =
        filters.priority === 'all' || task.priority === filters.priority;

      const matchAssignee =
        filters.assignee === 'all' ||
        normalizeText(task.assignee) === normalizeText(filters.assignee);

      const matchTag =
        filters.tag === 'all' || task.tags?.includes(filters.tag);

      return (
        matchSearch &&
        matchClient &&
        matchStatus &&
        matchPriority &&
        matchAssignee &&
        matchTag
      );
    });
  }, [tasks, filters, clientMap]);

  const handleOpenModal = (task?: Task, status?: Status) => {
    if (task) {
      setEditingTask({ ...task });
      setTagInput(task.tags?.join(', ') || '');
      setIsModalOpen(true);
      return;
    }

    if (!clients || clients.length === 0) {
      alert('Você precisa criar pelo menos uma marca/cliente antes de abrir um chamado.');
      return;
    }

    const newTask: Task = {
      id: generateTaskId(),
      title: '',
      description: '',
      status: status || 'To Do',
      priority: 'Medium',
      assignee: currentUser?.name || 'Equipe',
      dueDate: new Date().toISOString().split('T')[0],
      clientId: clients[0].id,
      type: '',
      tags: [],
    };

    setEditingTask(newTask);
    setTagInput('');
    setIsModalOpen(true);
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Excluir esta tarefa permanentemente?')) return;

    setTasks((prev) => prev.filter((t) => t.id !== id));
    setIsModalOpen(false);

    if (isSupabaseConfigured()) {
      try {
        await db.deleteTask(id);
      } catch (e) {
        console.error('Falha ao excluir no Supabase:', e);
        alert('Não consegui excluir no Supabase. Veja o console.');
      }
    }
  };

  const handleSaveTask = async () => {
    if (!editingTask) return;

    if (!editingTask.title.trim()) {
      alert('Digite um título para a tarefa.');
      return;
    }

    const processedTags = tagInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const taskToSave: Task = {
      ...editingTask,
      tags: processedTags,
    };

    setTasks((prev) => {
      const exists = prev.find((t) => t.id === taskToSave.id);

      if (exists) {
        return prev.map((t) => (t.id === taskToSave.id ? taskToSave : t));
      }

      return [...prev, taskToSave];
    });

    setIsModalOpen(false);

    if (isSupabaseConfigured()) {
      try {
        await db.upsertTask(taskToSave);
      } catch (e) {
        console.error('Falha ao salvar no Supabase:', e);
        alert('Não consegui salvar no Supabase. Veja o console.');
      }
    }
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      clientId: 'all',
      status: 'all',
      priority: 'all',
      type: 'all',
      assignee: 'all',
      dateRange: 'all',
      tag: 'all',
    });
  };

  const hasActiveFilters =
    filters.search !== '' ||
    filters.clientId !== 'all' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.assignee !== 'all';

  return (
    <div className="flex-1 bg-white dark:bg-notion-dark h-full flex flex-col transition-colors duration-500">
      <div className="px-12 py-8 border-b border-gray-100 dark:border-notion-darkBorder bg-white dark:bg-notion-dark sticky top-0 z-30">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-black tracking-tight dark:text-white">
              Produção
            </h1>
            <p className="text-gray-400 dark:text-gray-500 text-sm mt-1 font-medium italic">
              Gerenciamento de fluxo operacional.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => handleOpenModal()}
              className="bg-brand text-black px-6 py-2.5 rounded-xl text-[11px] font-black uppercase flex items-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-brand/10"
            >
              {ICONS.Plus} Abrir Chamado
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              {ICONS.Search}
            </div>

            <input
              type="text"
              placeholder="Pesquisar por tarefa, cliente ou responsável..."
              value={filters.search}
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value })
              }
              className="pl-10 pr-4 py-2 bg-gray-50 dark:bg-notion-darkCard border border-gray-200 dark:border-notion-darkBorder rounded-xl text-xs outline-none focus:ring-2 focus:ring-brand/20 w-72 transition-all dark:text-white"
            />
          </div>

          <select
            value={filters.assignee}
            onChange={(e) =>
              setFilters({ ...filters, assignee: e.target.value })
            }
            className="px-4 py-2 bg-gray-50 dark:bg-notion-darkCard border border-gray-200 dark:border-notion-darkBorder rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-brand/20 dark:text-white"
          >
            <option value="all">Todos os responsáveis</option>
            {members.map((member) => (
              <option key={member.id} value={member.name}>
                {member.name}
              </option>
            ))}
          </select>

          <select
            value={filters.clientId}
            onChange={(e) =>
              setFilters({ ...filters, clientId: e.target.value })
            }
            className="px-4 py-2 bg-gray-50 dark:bg-notion-darkCard border border-gray-200 dark:border-notion-darkBorder rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-brand/20 dark:text-white"
          >
            <option value="all">Todas as marcas</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) =>
              setFilters({ ...filters, status: e.target.value })
            }
            className="px-4 py-2 bg-gray-50 dark:bg-notion-darkCard border border-gray-200 dark:border-notion-darkBorder rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-brand/20 dark:text-white"
          >
            <option value="all">Todos os status</option>
            {columns.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABEL[status]}
              </option>
            ))}
          </select>

          <select
            value={filters.priority}
            onChange={(e) =>
              setFilters({ ...filters, priority: e.target.value })
            }
            className="px-4 py-2 bg-gray-50 dark:bg-notion-darkCard border border-gray-200 dark:border-notion-darkBorder rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-brand/20 dark:text-white"
          >
            <option value="all">Todas as prioridades</option>
            <option value="High">Alta</option>
            <option value="Medium">Média</option>
            <option value="Low">Baixa</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="px-4 py-2 rounded-xl text-xs font-black uppercase bg-black text-white dark:bg-brand dark:text-black"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-x-auto p-12 bg-[#fbfbfa] dark:bg-notion-dark">
        <div className="flex gap-8 min-h-full">
          {columns.map((status) => (
            <div key={status} className="w-80 flex-shrink-0 flex flex-col h-full">
              <div className="flex items-center justify-between mb-6 px-1">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-[0.1em] ${
                      status === 'Done'
                        ? 'bg-emerald-400/10 text-emerald-400'
                        : status === 'In Progress'
                        ? 'bg-brand/10 text-brand'
                        : 'bg-gray-400/10 text-gray-400'
                    }`}
                  >
                    {STATUS_LABEL[status]}
                  </span>

                  <span className="text-gray-400 dark:text-gray-600 text-[11px] font-bold">
                    {filteredTasks.filter((t) => t.status === status).length}
                  </span>
                </div>
              </div>

              <div className="space-y-4 flex-1">
                {filteredTasks
                  .filter((t) => t.status === status)
                  .map((task) => (
                    <div
                      key={task.id}
                      onClick={() => handleOpenModal(task)}
                      className={`group relative bg-white dark:bg-notion-darkCard rounded-2xl border border-gray-100 dark:border-notion-darkBorder shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-brand/30 transition-all cursor-pointer overflow-hidden ${
                        task.status === 'Done' ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="p-5">
                        <div className="flex items-center justify-between mb-3">
                          <span
                            className={`text-[9px] px-2 py-0.5 rounded-md font-black uppercase border ${
                              task.priority === 'High'
                                ? 'text-red-400 border-red-400/20 bg-red-400/5'
                                : 'text-gray-400 border-gray-100 dark:border-white/5'
                            }`}
                          >
                            {PRIORITY_LABEL[task.priority]}
                          </span>

                        </div>

                        <h3 className="font-bold text-[14px] text-gray-800 dark:text-gray-100 mb-4 leading-snug">
                          {task.title}
                        </h3>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-50 dark:border-notion-darkBorder">
                          <span className="text-[10px] font-black text-brand uppercase tracking-tighter">
                            {clientMap.get(task.clientId) || 'Geral'}
                          </span>

                          <div className="w-6 h-6 rounded-lg bg-gray-100 dark:bg-black/40 flex items-center justify-center text-[10px] font-black text-gray-400">
                            {task.assignee?.[0] || 'U'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                <button
                  onClick={() => handleOpenModal(undefined, status)}
                  className="w-full py-4 flex items-center justify-center gap-2 text-gray-300 dark:text-gray-700 hover:text-brand rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 border-dashed border-gray-100 dark:border-notion-darkBorder hover:border-brand/20"
                >
                  {ICONS.Plus} Novo Card
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {isModalOpen && editingTask && (
        <div className="fixed inset-0 bg-black/40 dark:bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-notion-darkCard w-full max-w-[680px] rounded-[40px] shadow-[0_20px_50px_rgba(0,0,0,0.2)] border border-gray-100 dark:border-notion-darkBorder flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-10 py-8 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-brand/10 text-indigo-600 dark:text-brand flex items-center justify-center">
                  {ICONS.File}
                </div>

                <span className="text-xs font-black uppercase tracking-[0.15em] text-gray-400 dark:text-gray-500">
                  Gerenciar Tarefa
                </span>
              </div>

              <div className="flex items-center gap-4">
                <button
                  onClick={() => handleDeleteTask(editingTask.id)}
                  className="text-gray-300 hover:text-red-500 transition-colors p-2"
                >
                  {ICONS.Trash}
                </button>

                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-300 hover:text-gray-600 dark:hover:text-white transition-colors p-2"
                >
                  {ICONS.Close}
                </button>
              </div>
            </div>

            <div className="px-10 pb-10 space-y-10 overflow-y-auto max-h-[75vh] custom-scrollbar">
              <div className="relative pl-6">
                <div className="absolute left-0 top-1 bottom-1 w-0.5 bg-gray-200 dark:bg-notion-darkBorder"></div>

                <input
                  type="text"
                  placeholder="Qual o nome da entrega?"
                  value={editingTask.title}
                  onChange={(e) =>
                    setEditingTask({ ...editingTask, title: e.target.value })
                  }
                  className="w-full text-4xl font-black text-gray-900 dark:text-white placeholder:text-gray-200 dark:placeholder:text-gray-800 outline-none border-none bg-transparent tracking-tighter"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                    {ICONS.Clock} Status
                  </label>

                  <select
                    value={editingTask.status}
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        status: e.target.value as Status,
                      })
                    }
                    className="w-full px-6 py-4 bg-gray-50 dark:bg-black/20 rounded-2xl outline-none font-black text-xs text-gray-700 dark:text-white border border-transparent focus:border-brand/20 transition-all appearance-none uppercase"
                  >
                    {columns.map((c) => (
                      <option key={c} value={c} className="bg-notion-darkCard">
                        {STATUS_LABEL[c]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                    {ICONS.Clients} Marca
                  </label>

                  <select
                    value={editingTask.clientId}
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        clientId: e.target.value,
                      })
                    }
                    className="w-full px-6 py-4 bg-gray-50 dark:bg-black/20 rounded-2xl outline-none font-black text-xs text-gray-700 dark:text-white border border-transparent focus:border-brand/20 transition-all appearance-none"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id} className="bg-notion-darkCard">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                    {ICONS.Sparkles} Prioridade
                  </label>

                  <select
                    value={editingTask.priority}
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        priority: e.target.value as Priority,
                      })
                    }
                    className="w-full px-6 py-4 bg-gray-50 dark:bg-black/20 rounded-2xl outline-none font-black text-xs text-gray-700 dark:text-white border border-transparent focus:border-brand/20 transition-all appearance-none uppercase"
                  >
                    <option value="Low" className="bg-notion-darkCard">
                      Baixa
                    </option>
                    <option value="Medium" className="bg-notion-darkCard">
                      Média
                    </option>
                    <option value="High" className="bg-notion-darkCard">
                      Alta
                    </option>
                  </select>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                    Responsável
                  </label>

                  <select
                    value={editingTask.assignee}
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        assignee: e.target.value,
                      })
                    }
                    className="w-full px-6 py-4 bg-gray-50 dark:bg-black/20 rounded-2xl outline-none font-black text-xs text-gray-700 dark:text-white border border-transparent focus:border-brand/20 transition-all appearance-none"
                  >
                    {members.map((member) => (
                      <option key={member.id} value={member.name} className="bg-notion-darkCard">
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3 md:col-span-2">
                  <label className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                    {ICONS.Calendar} Prazo Final
                  </label>

                  <input
                    type="date"
                    value={editingTask.dueDate}
                    onChange={(e) =>
                      setEditingTask({
                        ...editingTask,
                        dueDate: e.target.value,
                      })
                    }
                    className="w-full px-6 py-4 bg-gray-50 dark:bg-black/20 rounded-2xl outline-none font-bold text-xs text-gray-700 dark:text-white border border-transparent focus:border-brand/20 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                  {ICONS.Hash} Tags
                </label>

                <input
                  type="text"
                  placeholder="Ex: Carrossel, Avulso, Site"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  className="w-full px-6 py-4 bg-gray-50 dark:bg-black/20 rounded-2xl outline-none text-sm text-gray-600 dark:text-white border border-transparent focus:border-brand/20 transition-all"
                />
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                  {ICONS.File} Detalhamento
                </label>

                <textarea
                  placeholder="Instruções para a equipe..."
                  value={editingTask.description}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      description: e.target.value,
                    })
                  }
                  className="w-full min-h-[160px] bg-gray-50 dark:bg-black/20 rounded-[32px] p-8 outline-none text-sm text-gray-600 dark:text-gray-300 leading-relaxed placeholder:text-gray-200 dark:placeholder:text-gray-800 resize-none transition-all border border-transparent focus:border-brand/10"
                />
              </div>
            </div>

            <div className="px-10 py-10 flex items-center justify-end gap-6 bg-white dark:bg-notion-darkCard border-t border-gray-50 dark:border-notion-darkBorder">
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[11px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
              >
                Fechar
              </button>

              <button
                onClick={handleSaveTask}
                className="px-12 py-4 bg-black dark:bg-brand text-white dark:text-black rounded-full text-[11px] font-black uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-[0_10px_30px_rgba(0,0,0,0.15)] dark:shadow-brand/10"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskBoard;
