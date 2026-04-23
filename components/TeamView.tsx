import React, { useState } from 'react';
import { User } from '../types';
import { ICONS, isBirthdayToday } from '../constants';

interface TeamViewProps {
  members: User[];
  setMembers: React.Dispatch<React.SetStateAction<User[]>>;
}

const TeamView: React.FC<TeamViewProps> = ({ members, setMembers }) => {
  const [isAdding, setIsAdding] = useState(false);

  return (
    <div className="flex-1 bg-white dark:bg-notion-dark h-full overflow-y-auto p-12 transition-colors duration-500">
      <div className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-3xl font-black dark:text-white tracking-tight">Equipe FLOW</h1>
          <p className="text-gray-500 dark:text-gray-600 font-medium">Os talentos por trás da operação.</p>
        </div>
        <button onClick={() => setIsAdding(true)} className="bg-brand text-black px-5 py-2.5 rounded-xl text-xs font-black uppercase shadow-lg shadow-brand/10 hover:opacity-90 active:scale-95 transition-all">
          {ICONS.Plus} Novo Colaborador
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {members.map(member => {
          const birthday = isBirthdayToday(member.birthDate);
          return (
            <div key={member.id} className={`p-8 rounded-[32px] border transition-all group relative overflow-hidden ${
              birthday ? 'border-brand bg-brand/5 shadow-[0_0_30px_rgba(193,255,0,0.1)]' : 'border-gray-100 dark:border-notion-darkBorder bg-gray-50/50 dark:bg-notion-darkCard hover:border-brand/30'
            }`}>
              {birthday && <div className="absolute -top-1 -right-1 p-3 bg-brand text-black font-black rotate-12">{ICONS.PartyPopper}</div>}
              <div className="flex items-center gap-6 mb-6">
                <img src={member.photo} className="w-16 h-16 rounded-2xl object-cover ring-4 ring-white dark:ring-notion-dark shadow-xl" alt={member.name} />
                <div>
                  <h3 className="font-black text-gray-900 dark:text-gray-100 tracking-tight">{member.name}</h3>
                  <p className="text-[10px] text-brand uppercase font-black tracking-widest">{member.role}</p>
                </div>
              </div>
              <div className="pt-6 border-t border-gray-100 dark:border-notion-darkBorder flex justify-between items-center">
                 <span className="text-[11px] font-bold text-gray-400 dark:text-gray-600">{member.email}</span>
                 {birthday && <span className="text-[10px] font-black text-brand animate-pulse uppercase tracking-widest">ANIVERSÁRIO!</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TeamView;