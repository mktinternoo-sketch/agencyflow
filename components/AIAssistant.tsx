import React, { useState, useRef, useEffect } from 'react';
import { ICONS } from '../constants';
import { chatWithAssistant } from '../geminiService';
import { AIMessage } from '../types';

const AIAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AIMessage[]>([
    { role: 'model', text: 'Fala! Sou o AgencyOS AI. Posso te ajudar a resumir wikis, planejar posts ou organizar tarefas. O que vamos fazer?' }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    const context = "O usuário está na AgencyOS Flow, um dashboard criativo com sotaque Verde Neon. O sistema foca em produtividade máxima e minimalismo.";
    const response = await chatWithAssistant(userMsg, messages, context);
    
    setMessages(prev => [...prev, { role: 'model', text: response || "Putz, deu um erro aqui na rede. Tenta de novo?" }]);
    setIsLoading(false);
  };

  return (
    <div className="fixed bottom-8 right-8 z-[200] flex flex-col items-end">
      {isOpen && (
        <div className="mb-6 w-[400px] h-[550px] bg-white dark:bg-notion-darkCard rounded-[32px] notion-shadow border border-gray-100 dark:border-white/5 flex flex-col overflow-hidden animate-in slide-in-from-bottom-6 duration-500">
          {/* Header */}
          <div className="p-6 border-b border-gray-50 dark:border-white/5 flex items-center justify-between bg-white dark:bg-notion-darkCard">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shadow-inner">
                {ICONS.Sparkles}
              </div>
              <div>
                <h3 className="text-sm font-black dark:text-white uppercase tracking-tight">Flow Core AI</h3>
                <p className="text-[9px] text-brand font-bold uppercase tracking-widest">Ativo & Processando</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-colors text-gray-400">
              {ICONS.Close}
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#fbfbfa] dark:bg-notion-dark/50 custom-scrollbar">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] p-4 rounded-3xl text-sm leading-relaxed ${
                  m.role === 'user' 
                    ? 'bg-brand text-black font-bold rounded-tr-none shadow-lg shadow-brand/10' 
                    : 'bg-white dark:bg-notion-darkCard border border-gray-100 dark:border-white/10 text-gray-800 dark:text-gray-200 notion-shadow rounded-tl-none'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-notion-darkCard border border-gray-100 dark:border-white/10 p-4 rounded-3xl rounded-tl-none notion-shadow">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 bg-brand rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-brand rounded-full animate-bounce delay-75"></div>
                    <div className="w-2 h-2 bg-brand rounded-full animate-bounce delay-150"></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-6 border-t border-gray-50 dark:border-white/5 bg-white dark:bg-notion-darkCard">
            <div className="relative flex items-center">
              <input 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Como posso otimizar seu workflow?"
                className="w-full bg-gray-50 dark:bg-black/20 border border-gray-100 dark:border-white/5 rounded-2xl pl-5 pr-14 py-4 text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-brand/30 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-700"
              />
              <button 
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="absolute right-3 p-2 bg-brand text-black rounded-xl hover:scale-105 disabled:opacity-20 transition-all shadow-md"
              >
                {ICONS.Send}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toggle Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-16 h-16 rounded-[24px] flex items-center justify-center shadow-2xl transition-all duration-500 hover:scale-110 active:scale-95 group ${
          isOpen ? 'bg-white dark:bg-notion-darkCard border border-gray-200 dark:border-white/10 text-gray-400' : 'bg-brand text-black shadow-brand/20'
        }`}
      >
        <div className={isOpen ? '' : 'group-hover:rotate-12 transition-transform'}>
          {isOpen ? ICONS.Close : ICONS.Sparkles}
        </div>
      </button>
    </div>
  );
};

export default AIAssistant;