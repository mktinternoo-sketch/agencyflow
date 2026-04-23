import React, { useEffect, useRef, useState } from 'react';
import { User } from '../types';
import { ICONS } from '../constants';
import { supabase } from '../supabase';

interface ProfileViewProps {
  user: User;
  onUpdate: (updatedUser: User) => void;
}

const ProfileView: React.FC<ProfileViewProps> = ({ user, onUpdate }) => {
  // Estados locais do formulário
  const [name, setName] = useState(user.name || '');
  const [photo, setPhoto] = useState(user.photo || '');
  const [birthDate, setBirthDate] = useState(user.birthDate || '');
  const [saved, setSaved] = useState(false);

  // Referência do input de arquivo
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sempre que o user mudar no App, sincroniza os campos do formulário
  useEffect(() => {
    setName(user.name || '');
    setPhoto(user.photo || '');
    setBirthDate(user.birthDate || '');
  }, [user]);

  // Salva no App
  // O App.tsx é quem persiste no Supabase
  const handleSave = () => {
    onUpdate({
      ...user,
      name,
      photo,
      birthDate,
    });

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // Faz upload local da imagem para preview
  // Por enquanto usamos base64 para não complicar mais esta etapa
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onloadend = () => {
      setPhoto(reader.result as string);
    };

    reader.readAsDataURL(file);
  };

  // Logout real do Supabase
  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (e: any) {
      console.error('Erro ao sair:', e);
      alert(e?.message || 'Falha ao sair.');
    }
  };

  return (
    <div className="flex-1 bg-white dark:bg-notion-dark h-full overflow-y-auto p-12 transition-colors duration-500">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-black mb-12 flex items-center gap-4 dark:text-white uppercase tracking-tighter">
          <span className="text-brand">{ICONS.Settings}</span>
          Configurações
        </h1>

        <div className="bg-gray-50 dark:bg-notion-darkCard border border-gray-100 dark:border-notion-darkBorder rounded-[40px] p-10 mb-8 shadow-xl">
          <div className="flex flex-col items-center mb-12">
            <div
              className="relative group cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="w-32 h-32 rounded-3xl overflow-hidden ring-4 ring-brand/20 dark:ring-brand/10 shadow-2xl relative">
                <img
                  src={
                    photo ||
                    'https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}'
                  }
                  alt="Profile"
                  className="w-full h-full object-cover"
                />

                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="text-brand mb-1">{ICONS.Camera}</div>
                  <span className="text-white text-[10px] font-black uppercase tracking-widest">
                    Alterar
                  </span>
                </div>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleImageUpload}
              />
            </div>

            <p className="mt-4 text-gray-400 dark:text-gray-600 text-[10px] uppercase font-black tracking-[0.2em]">
              Avatar do Workspace
            </p>
          </div>

          <div className="space-y-8">
            <div className="space-y-3">
              <label className="block text-[10px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-widest ml-1">
                Nome de Exibição
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-6 py-4 bg-white dark:bg-black/20 border border-gray-100 dark:border-notion-darkBorder rounded-2xl focus:ring-2 focus:ring-brand/20 focus:outline-none text-lg font-bold dark:text-white transition-all"
              />
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-widest ml-1">
                E-mail Profissional
              </label>

              <input
                type="email"
                disabled
                value={user.email}
                className="w-full px-6 py-4 bg-gray-100 dark:bg-black/40 border border-gray-200 dark:border-notion-darkBorder rounded-2xl text-gray-400 dark:text-gray-700 cursor-not-allowed font-medium"
              />
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-widest ml-1 flex items-center gap-2">
                {ICONS.Cake}
                Data de Nascimento
              </label>

              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-6 py-4 bg-white dark:bg-black/20 border border-gray-100 dark:border-notion-darkBorder rounded-2xl focus:ring-2 focus:ring-brand/20 focus:outline-none dark:text-white font-bold transition-all"
              />
            </div>
          </div>

          <div className="mt-12 flex items-center justify-between">
            <button
              onClick={handleSave}
              className="bg-brand text-black px-10 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:scale-105 transition-all active:scale-95 flex items-center gap-2 shadow-xl shadow-brand/20"
            >
              {saved ? 'Atualizado ✨' : 'Salvar Perfil'}
            </button>

            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
              Membro desde {user.joinedAt || '...'}
            </p>
          </div>
        </div>

        <div className="p-8 border border-red-500/20 rounded-[32px] bg-red-500/[0.02]">
          <h3 className="text-red-500 font-black uppercase text-xs tracking-widest mb-2 flex items-center gap-2">
            {ICONS.Trash}
            Encerrar Sessão
          </h3>

          <p className="text-xs text-gray-500 mb-6 font-medium">
            Sair da conta encerrará seu acesso imediato a este workspace.
          </p>

          <button
            onClick={handleLogout}
            className="text-red-400 font-black text-[10px] uppercase tracking-widest hover:underline"
          >
            Sair do AgencyOS Flow
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileView;
