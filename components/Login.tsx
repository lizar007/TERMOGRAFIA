
import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  User as UserIcon, 
  AlertCircle, 
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { motion } from 'motion/react';
import ReCAPTCHA from 'react-google-recaptcha';

interface LoginProps {
  onLogin: (username: string, password: string, recaptchaToken: string | null) => Promise<void>;
  error?: string;
  isLoading: boolean;
  isFirstRun: boolean;
  recaptchaSiteKey?: string;
}

export const Login: React.FC<LoginProps> = ({ 
  onLogin, 
  error, 
  isLoading, 
  isFirstRun,
  recaptchaSiteKey 
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(username, password, recaptchaToken);
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-white">
      {/* Visual Side */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 items-center justify-center p-12 relative overflow-hidden">
        {/* Background Patterns */}
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-sky-500/30 rounded-full blur-[120px] -mr-[400px] -mt-[400px]"></div>
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-500/20 rounded-full blur-[100px] -ml-[250px] -mb-[250px]"></div>
        </div>

        <div className="relative z-10 space-y-12 max-w-lg">
          <div className="space-y-4">
            <div className="w-16 h-16 bg-sky-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-sky-500/40">
              <ShieldCheck size={32} className="text-white" />
            </div>
            <h1 className="text-5xl font-extrabold text-white tracking-tight">
              ARL ELÉTRICA <br />
              <span className="text-sky-400">Solução Digital</span>
            </h1>
          </div>

          <div className="space-y-8">
            <div className="flex gap-4">
              <div className="w-1.5 h-auto bg-sky-500 rounded-full"></div>
              <p className="text-lg text-slate-400 leading-relaxed">
                Sistema avançado de inspeções termográficas com análise biométrica e inteligência artificial.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="bg-white/5 border border-white/10 rounded-3xl p-5 backdrop-blur-md">
                 <p className="text-2xl font-bold text-white mb-1">100%</p>
                 <p className="text-xs text-slate-500 uppercase font-bold tracking-widest leading-none">Cloud Ready</p>
               </div>
               <div className="bg-white/5 border border-white/10 rounded-3xl p-5 backdrop-blur-md">
                 <p className="text-2xl font-bold text-white mb-1">IA</p>
                 <p className="text-xs text-slate-500 uppercase font-bold tracking-widest leading-none">Smart Analysis</p>
               </div>
            </div>
          </div>

          <div className="pt-12 text-slate-600 flex items-center gap-2 text-xs font-mono">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            SISTEMA OPERACIONAL ATIVO - v2.0.4
          </div>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 lg:p-24 relative bg-slate-50 lg:bg-white">
        <div className="w-full max-w-sm space-y-10">
          <header className="space-y-2">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Olá novamente!</h2>
            <p className="text-slate-500 font-medium">Preencha seus dados para acessar a plataforma.</p>
          </header>

          <form onSubmit={handleSubmit} className="space-y-6">
            {isFirstRun && (
              <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex gap-3 items-start">
                <ShieldCheck className="text-emerald-500 shrink-0 mt-0.5" size={18} />
                <div className="text-sm">
                  <p className="font-bold text-emerald-800">Primeiro Acesso</p>
                  <p className="text-emerald-600/80 leading-snug tracking-tight">O sistema está pronto! Defina seu usuário e senha inicial acima. O acesso padrão sugerido é <b>admin / admin</b>.</p>
                </div>
              </div>
            )}

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-red-50 border border-red-100 rounded-2xl flex gap-3 items-start"
              >
                <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={18} />
                <div className="text-sm">
                  <p className="font-bold text-red-800">Erro de acesso</p>
                  <p className="text-red-600/80 leading-snug">{error}</p>
                </div>
              </motion.div>
            )}

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Usuário / Email</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-500 transition-colors">
                    <UserIcon size={18} />
                  </div>
                  <input 
                    type="text" 
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ex: admin"
                    className="w-full pl-12 pr-4 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 outline-none transition-all font-medium"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Senha</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-500 transition-colors">
                    <Lock size={18} />
                  </div>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-12 pr-4 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 outline-none transition-all font-medium"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Recaptcha Placeholder - only if sitekey provided */}
            {recaptchaSiteKey && (
              <div className="flex justify-center p-2 bg-slate-50 rounded-2xl border border-slate-100 scale-90 sm:scale-100 origin-center overflow-hidden">
                <ReCAPTCHA
                  sitekey={recaptchaSiteKey}
                  onChange={setRecaptchaToken}
                  hl="pt-BR"
                />
              </div>
            )}

            <button 
              type="submit"
              disabled={isLoading}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg shadow-xl shadow-slate-900/15 hover:bg-slate-800 transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed group"
            >
              {isLoading ? (
                <RefreshCw size={22} className="animate-spin" />
              ) : (
                <>
                  <span>{isFirstRun ? 'Criar Acesso Admin' : 'Entrar na Plataforma'}</span>
                  <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <footer className="pt-8 text-center text-[10px] uppercase font-bold tracking-[0.2em] text-slate-400">
            © 2026 ARL ELÉTRICA - Todos os direitos reservados
          </footer>
        </div>
      </div>
    </div>
  );
};
