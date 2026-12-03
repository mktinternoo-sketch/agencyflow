import React, { useMemo } from 'react';
import { ICONS } from '../constants';
import { Task, User } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface DashboardProps {
  tasks: Task[];
  members: User[];
  darkMode: boolean;
}

const COLORS = ['#c1ff00', '#39ff14', '#e8ff8c', '#a8db00'];

const normalizeText = (value?: string) => {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
};

const Dashboard: React.FC<DashboardProps> = ({ tasks, members, darkMode }) => {
  const today = new Date().toISOString().split('T')[0];

  const { stats, chartData } = useMemo(() => {
    let inProgress = 0, done = 0, overdue = 0;
    let toDo = 0, inProg = 0, review = 0;

    for (const t of tasks) {
      if (t.status === 'Done') {
        done++;
      } else {
        inProgress++;
        if (t.dueDate < today) overdue++;
      }
      if (t.status === 'To Do') toDo++;
      else if (t.status === 'In Progress') inProg++;
      else if (t.status === 'Review') review++;
    }

    const delayRate = tasks.length > 0 ? Math.round((overdue / tasks.length) * 100) : 0;

    return {
      stats: [
        { label: 'Fluxo Ativo', value: inProgress, change: 'Tarefas', icon: ICONS.Clock, color: 'text-brand', bg: 'bg-brand/10' },
        { label: 'Taxa de Entrega', value: done, change: 'Finalizadas', icon: ICONS.Tasks, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
        { label: 'Alerta Atraso', value: `${delayRate}%`, change: 'Crítico', icon: ICONS.Calendar, color: 'text-red-400', bg: 'bg-red-400/10' },
        { label: 'Carga Workspace', value: tasks.length, change: 'Total', icon: ICONS.Hash, color: 'text-gray-400', bg: 'bg-gray-400/10' },
      ],
      chartData: [
        { name: 'Backlog', value: toDo },
        { name: 'Produção', value: inProg },
        { name: 'Review', value: review },
        { name: 'Done', value: done },
      ],
    };
  }, [tasks, today]);

const leaderboard = useMemo(() => {
  return members
    .map((member) => {
      const memberName = normalizeText(member.name);
      let delivered = 0, open = 0, delayed = 0;

      for (const t of tasks) {
        if (normalizeText(t.assignee) !== memberName) continue;
        if (t.status === 'Done') {
          delivered++;
        } else {
          open++;
          if (t.dueDate < today) delayed++;
        }
      }

      return {
        ...member,
        delivered,
        open,
        delayed,
        score: Math.max(0, delivered * 20 + open * 5 - delayed * 30),
      };
    })
    .sort((a, b) => b.score - a.score);
}, [tasks, members, today]);


  const deadlineTasks = useMemo(() =>
    tasks
      .filter(t => t.status !== 'Done')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4),
  [tasks]);

  return (
    <div className="flex-1 bg-white dark:bg-notion-dark h-full overflow-y-auto p-12 transition-colors duration-500">
      <header className="mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-brand text-[10px] font-black uppercase tracking-widest mb-4">
           {ICONS.Sparkles} Monitoramento Flow
        </div>
        <h1 className="text-4xl font-black tracking-tighter text-gray-900 dark:text-white">Agency Core OS</h1>
        <p className="text-gray-500 dark:text-gray-500 mt-2 font-medium">Controle total da sua agência em tempo real.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {stats.map((s, i) => (
          <div key={i} className="bg-white dark:bg-notion-darkCard p-6 rounded-[24px] border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-xl hover:border-brand/30 transition-all group">
            <div className={`w-12 h-12 ${s.bg} ${s.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
              {s.icon}
            </div>
            <p className="text-[10px] font-black uppercase text-gray-400 dark:text-gray-600 tracking-widest mb-1">{s.label}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-gray-900 dark:text-white tracking-tighter">{s.value}</span>
              <span className="text-[9px] font-black text-gray-400 dark:text-gray-700 uppercase">{s.change}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="lg:col-span-2 bg-white dark:bg-notion-darkCard p-8 rounded-[32px] border border-gray-100 dark:border-white/5 shadow-sm">
          <h2 className="text-lg font-black mb-10 flex items-center gap-3 dark:text-white uppercase tracking-tight">
            <div className="w-1 h-6 bg-brand rounded-full"></div>
            Workflow Analytics
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={darkMode ? '#222' : '#f0f0f0'} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={10} tick={{fill: '#666', fontWeight: 700}} />
                <YAxis axisLine={false} tickLine={false} fontSize={10} tick={{fill: '#666', fontWeight: 700}} />
                <Tooltip 
                  cursor={{fill: darkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'}} 
                  contentStyle={{ 
                    backgroundColor: darkMode ? '#1f1f1f' : '#fff', 
                    borderRadius: '16px', 
                    border: '1px solid #c1ff0033', 
                    color: darkMode ? '#fff' : '#000',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.4)' 
                  }} 
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={40}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-notion-darkCard p-8 rounded-[32px] border border-gray-100 dark:border-white/5 shadow-sm flex flex-col">
          <h2 className="text-lg font-black mb-8 flex items-center gap-3 dark:text-white uppercase tracking-tight">
            <div className="w-1 h-6 bg-emerald-400 rounded-full"></div>
            Deadlines Críticos
          </h2>
          <div className="space-y-4 flex-1">
            {deadlineTasks.map((task, idx) => (
              <div key={idx} className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-black/20 border border-transparent hover:border-brand/20 transition-all group">
                <div className={`w-1.5 h-10 rounded-full ${task.priority === 'High' ? 'bg-red-500' : 'bg-brand'}`} />
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-gray-800 dark:text-gray-100 truncate group-hover:text-brand transition-colors">{task.title}</h4>
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{task.assignee}</p>
                </div>
                <div className="text-right">
                   <div className={`text-[11px] font-black ${task.dueDate < today ? 'text-red-400' : 'text-gray-500'}`}>{task.dueDate.split('-').reverse().slice(0,2).join('/')}</div>
                   <div className="text-[9px] text-gray-400 uppercase">Prazo</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-notion-darkCard rounded-[40px] border border-gray-100 dark:border-white/5 shadow-2xl overflow-hidden mb-20">
        <div className="p-10 border-b border-gray-50 dark:border-white/5 flex items-center justify-between bg-gray-50/50 dark:bg-black/10">
          <div>
            <h2 className="text-2xl font-black flex items-center gap-3 dark:text-white tracking-tighter uppercase">
               Rank de Performance
            </h2>
            <p className="text-xs text-gray-400 dark:text-gray-600 mt-1 font-medium italic">Baseado em entregas e eficiência de prazos.</p>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-[0.2em]">
                <th className="px-10 py-6">Posição</th>
                <th className="px-10 py-6">Membro</th>
                <th className="px-10 py-6 text-center">Entregas</th>
                <th className="px-10 py-6 text-right">Score Flow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-white/5">
              {leaderboard.map((member, index) => (
                <tr key={member.id} className="hover:bg-brand/[0.03] transition-colors group">
                  <td className="px-10 py-6">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-100 dark:border-white/5 font-black text-xs">
                       {index + 1}
                    </div>
                  </td>
                  <td className="px-10 py-6">
                    <div className="flex items-center gap-4">
                      <img src={member.photo} className="w-11 h-11 rounded-2xl object-cover ring-2 ring-white dark:ring-notion-darkCard shadow-lg" alt={member.name} />
                      <div>
                        <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{member.name}</p>
                        <p className="text-[10px] text-brand uppercase font-black tracking-widest">{member.role}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-6 text-center">
                    <span className="text-sm font-black text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-lg">{member.delivered}</span>
                  </td>
                  <td className="px-10 py-6 text-right pr-12">
                    <span className="text-2xl font-black text-gray-900 dark:text-white tracking-tighter">{member.score}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;