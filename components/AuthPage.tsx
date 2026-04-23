import React, { useState } from 'react';
import { supabase } from '../supabase';

const AuthPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');

    try {
      const cleanEmail = email.trim().toLowerCase();

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) throw error;

      setMsg('Logado com sucesso.');
      // Não precisa navegar manualmente.
      // O App.tsx vai detectar a session e trocar de tela sozinho.
    } catch (err: any) {
      setMsg(err?.message || 'Erro ao entrar.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setLoading(true);
    setMsg('');

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        setMsg('Digite seu e-mail primeiro.');
        return;
      }

      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin,
      });

      if (error) throw error;
      setMsg('Enviei um e-mail para redefinir sua senha.');
    } catch (err: any) {
      setMsg(err?.message || 'Erro ao enviar reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-notion-dark flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand/5 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-brand/10 blur-[100px] rounded-full"></div>

      <div className="max-w-md w-full bg-white/5 backdrop-blur-xl p-12 rounded-[40px] border border-white/10 shadow-2xl relative z-10">
        <div className="flex justify-center mb-10">
          <div className="w-16 h-16 bg-brand rounded-2xl flex items-center justify-center text-black font-black text-3xl">
            F
          </div>
        </div>

        <div className="text-center mb-10">
          <h1 className="text-3xl font-black text-white tracking-tighter mb-2">
            Entrar no Flow
          </h1>
          <p className="text-gray-500 text-sm font-medium tracking-tight">
            Acesso somente equipe autorizada.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-1">
              E-mail
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@dominio.com"
              className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-sm text-white placeholder:text-gray-700"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-1">
              Senha
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="sua senha"
              className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-sm text-white placeholder:text-gray-700"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand text-black py-4 rounded-2xl font-black uppercase text-xs tracking-[0.2em] hover:scale-[1.02] transition-all"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={handleResetPassword}
            disabled={loading}
            className="text-[10px] font-black text-gray-600 hover:text-brand uppercase tracking-widest transition-colors"
          >
            Esqueci minha senha
          </button>
        </div>

        {msg && <p className="mt-6 text-center text-xs text-gray-300">{msg}</p>}
      </div>
    </div>
  );
};

export default AuthPage;
