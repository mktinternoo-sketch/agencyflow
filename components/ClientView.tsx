import React, { useState, useEffect, useRef } from 'react';
import { Client, ClientLink, User } from '../types';
import { ICONS } from '../constants';
import { summarizeWiki } from '../geminiService';

interface ClientViewProps {
  client: Client;
  onUpdate: (updatedClient: Client) => void;
  onDelete: (clientId: string) => void;
  currentUser: User | null;
}

const ClientView: React.FC<ClientViewProps> = ({ client, onUpdate, onDelete, currentUser }) => {
  const [wikiContent, setWikiContent] = useState(client.wiki || '');
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setWikiContent(client.wiki || '');
    setAiSummary(null);
  }, [client.id]);

  const handleWikiChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setWikiContent(newContent);
    onUpdate({ ...client, wiki: newContent });
  };

  const handleAiSummary = async () => {
    if (!wikiContent.trim()) return;
    setLoadingAi(true);
    const summary = await summarizeWiki(wikiContent);
    setAiSummary(summary);
    setLoadingAi(false);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-white dark:bg-notion-dark min-h-screen text-[#37352f] dark:text-notion-darkText transition-colors duration-500">
      <div className="relative group/cover w-full h-[30vh] min-h-[180px] bg-gray-100 dark:bg-black/20">
        {client.cover_url && <img src={client.cover_url} className="w-full h-full object-cover transition-opacity duration-300" alt="Capa" />}
        <div className="absolute bottom-4 right-[calc(10%+24px)] opacity-0 group-hover/cover:opacity-100 transition-opacity">
          <button onClick={() => coverInputRef.current?.click()} className="px-3 py-1 bg-white/90 dark:bg-black/60 backdrop-blur border border-gray-200 dark:border-notion-darkBorder rounded text-[11px] font-bold dark:text-white">
            Alterar Capa
          </button>
          <input type="file" ref={coverInputRef} className="hidden" accept="image/*" onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              const reader = new FileReader();
              reader.onloadend = () => onUpdate({ ...client, cover_url: reader.result as string });
              reader.readAsDataURL(file);
            }
          }} />
        </div>
      </div>

      <div className="max-w-[900px] mx-auto px-12 md:px-24 pb-32 relative">
        <div className="absolute -top-16 left-12 md:left-24">
          <div className="w-32 h-32 rounded-3xl bg-white dark:bg-notion-darkCard p-1 border-4 border-white dark:border-notion-dark shadow-xl overflow-hidden group/logo relative">
            <img src={client.logo || client.logo_url || 'https://via.placeholder.com/150'} alt={client.name} className="w-full h-full object-cover rounded-2xl" />
            <button onClick={() => logoInputRef.current?.click()} className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/logo:opacity-100 transition-opacity">
              <div className="text-white">{ICONS.Camera}</div>
            </button>
            <input type="file" ref={logoInputRef} className="hidden" accept="image/*" onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onloadend = () => onUpdate({ ...client, logo: reader.result as string });
                reader.readAsDataURL(file);
              }
            }} />
          </div>
        </div>

        <div className="pt-24 space-y-8">
          <input 
            type="text"
            value={client.name}
            onChange={(e) => onUpdate({ ...client, name: e.target.value })}
            className="text-5xl font-black text-[#37352f] dark:text-white tracking-tighter bg-transparent border-none outline-none focus:ring-0 w-full p-0"
            placeholder="Nome da Marca"
          />

          <div className="space-y-4 py-6 border-y border-gray-100 dark:border-notion-darkBorder">
             <div className="flex items-center text-xs gap-12">
                <span className="w-24 text-gray-400 font-bold uppercase tracking-widest">Proprietário</span>
                <span className="font-bold dark:text-gray-300">{currentUser?.name}</span>
             </div>
             <div className="flex items-center text-xs gap-12">
                <span className="w-24 text-gray-400 font-bold uppercase tracking-widest">Tags</span>
                <div className="flex gap-2">
                  {client.tags?.map(tag => (
                    <span key={tag} className="px-2 py-0.5 bg-brand/5 text-brand rounded-md border border-brand/10 font-bold">{tag}</span>
                  ))}
                </div>
             </div>
          </div>

          <div className="flex justify-end">
             <button onClick={handleAiSummary} disabled={loadingAi} className="flex items-center gap-2 text-[11px] font-black uppercase text-brand tracking-widest hover:scale-105 transition-all">
               {loadingAi ? 'Processando...' : <>{ICONS.Sparkles} Resumir com AI</>}
             </button>
          </div>

          {aiSummary && (
            <div className="p-6 bg-brand/5 border border-brand/10 rounded-2xl text-sm leading-relaxed text-gray-700 dark:text-gray-300 animate-in fade-in slide-in-from-top-4">
              <div className="text-brand font-black uppercase text-[10px] tracking-widest mb-2">Estratégia AI</div>
              {aiSummary}
            </div>
          )}

          <textarea 
            value={wikiContent}
            onChange={handleWikiChange}
            className="w-full min-h-[500px] outline-none text-[17px] leading-[1.7] resize-none bg-transparent dark:text-notion-darkText placeholder:text-gray-300 dark:placeholder:text-gray-800"
            placeholder="Comece a documentar aqui..."
          />

          <div className="pt-20 border-t border-gray-100 dark:border-notion-darkBorder flex justify-center">
            <button onClick={() => onDelete(client.id)} className="text-[10px] font-black text-red-400/40 hover:text-red-500 uppercase tracking-[0.2em] transition-all">
              Excluir marca permanentemente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientView;