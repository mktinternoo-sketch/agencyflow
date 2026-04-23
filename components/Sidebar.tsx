import React, { useState } from 'react';
import { ICONS, isBirthdayToday } from '../constants';
import { User } from '../types';

interface SidebarProps {
  activeSection: string;
  setActiveSection: (section: string) => void;
  clients: any[];
  currentUser: User | null;
  onCollapse: () => void;
  onAddClientClick: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  activeSection, 
  setActiveSection, 
  clients, 
  currentUser, 
  onCollapse,
  onAddClientClick,
  darkMode,
  toggleDarkMode
}) => {
  const [clientSearch, setClientSearch] = useState('');
  const isUserBirthday = isBirthdayToday(currentUser?.birthDate);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: ICONS.Dashboard },
    { id: 'tasks', label: 'Produção', icon: ICONS.Tasks },
    { id: 'team', label: 'Equipe', icon: ICONS.Clients },
  ];

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(clientSearch.toLowerCase())
  );

  return (
    <div className="w-64 bg-[#fbfbfa] dark:bg-notion-darkSide h-full flex flex-col select-none transition-colors duration-300">
      {/* Header com User Info */}
      <div className="px-5 py-6 flex items-center justify-between group">
        <div 
          onClick={() => setActiveSection('profile')}
          className="flex items-center gap-3 overflow-hidden cursor-pointer flex-1"
        >
          <div className="relative flex-shrink-0">
            {currentUser?.photo ? (
                <img src={currentUser.photo} className="w-8 h-8 rounded-xl object-cover border border-gray-100 dark:border-gray-700 shadow-sm" alt="User" />
            ) : (
                <div className="w-8 h-8 bg-brand rounded-xl flex items-center justify-center text-black text-[10px] font-black">
                {currentUser?.name[0] || 'A'}
                </div>
            )}
            {isUserBirthday && <div className="absolute -top-1.5 -right-1.5 text-[10px]">🎉</div>}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="font-bold text-[13px] text-gray-800 dark:text-gray-100 truncate tracking-tight">{currentUser?.name || 'Flow Workspace'}</span>
            <span className="text-[10px] text-gray-400 dark:text-gray-500 truncate tracking-tight uppercase font-medium">{currentUser?.role}</span>
          </div>
        </div>

        <button 
          onClick={(e) => {
            e.stopPropagation();
            onCollapse();
          }}
          className="p-1.5 text-gray-300 hover:text-brand hover:bg-[#efefed] dark:hover:bg-white/5 rounded-lg transition-all opacity-0 group-hover:opacity-100 ml-2"
        >
          {ICONS.ChevronLeft}
        </button>
      </div>

      <div className="mt-2 px-3 space-y-0.5 overflow-y-auto flex-1 custom-scrollbar">
        <div className="px-3 py-2 text-[10px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-[0.2em]">Fluxo de Trabalho</div>
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveSection(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-all group ${
              activeSection === item.id 
                ? 'bg-brand/10 text-brand font-bold shadow-sm' 
                : 'text-gray-500 hover:bg-[#efefed] dark:hover:bg-white/5 hover:text-gray-800 dark:hover:text-gray-200'
            }`}
          >
            <span className={`${activeSection === item.id ? 'text-brand' : 'text-gray-400 dark:text-gray-600 group-hover:text-brand'}`}>{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </button>
        ))}

        <div className="mt-8">
          <div className="px-3 py-2 text-[10px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-[0.2em] flex items-center justify-between">
            <span>CLIENTES</span>
            <button 
              onClick={onAddClientClick}
              className="text-gray-400 hover:text-brand transition-colors p-1"
            >
              {ICONS.Plus}
            </button>
          </div>
          
          <div className="px-3 mb-2">
            <div className="relative">
              <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-600 scale-75">
                {ICONS.Search}
              </div>
              <input 
                type="text"
                placeholder="Filtrar marcas..."
                value={clientSearch}
                onChange={e => setClientSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-gray-100/50 dark:bg-black/20 rounded-lg text-xs outline-none focus:ring-1 focus:ring-brand/30 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-700 text-gray-800 dark:text-gray-200"
              />
            </div>
          </div>

          <div className="space-y-0.5 max-h-[40vh] overflow-y-auto custom-scrollbar">
            {filteredClients.map((client) => (
              <button
                key={client.id}
                onClick={() => setActiveSection(`client-${client.id}`)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] text-left transition-all ${
                  activeSection === `client-${client.id}`
                    ? 'bg-brand/5 text-brand font-bold border-l-2 border-brand rounded-l-none'
                    : 'text-gray-500 hover:bg-[#efefed] dark:hover:bg-white/5'
                }`}
              >
                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                   activeSection === `client-${client.id}` ? 'bg-brand shadow-[0_0_8px_#c1ff00]' : 'bg-gray-200 dark:bg-gray-800'
                }`} />
                <span className="truncate">{client.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 space-y-1 mt-auto border-t border-gray-200/30 dark:border-gray-800/50">
        <button 
          onClick={toggleDarkMode}
          className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider w-full px-4 py-2.5 rounded-xl text-gray-500 hover:text-brand hover:bg-brand/5 transition-all mb-1"
        >
          {darkMode ? ICONS.Sparkles : ICONS.Clock} {darkMode ? 'Modo Light' : 'Modo Dark'}
        </button>
        {currentUser?.role === 'Admin' && (
          <button 
            onClick={() => setActiveSection('admin')}
            className={`flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider w-full px-4 py-2.5 rounded-xl transition-all ${
              activeSection === 'admin' ? 'bg-brand text-black shadow-lg shadow-brand/20' : 'text-gray-500 hover:bg-brand/5 hover:text-brand'
            }`}
          >
            {ICONS.Settings} Painel Admin
          </button>
        )}
      </div>
    </div>
  );
};

export default Sidebar;