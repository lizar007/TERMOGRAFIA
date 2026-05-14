
import React from 'react';
import { motion } from 'motion/react';
import { 
  PlusCircle, 
  LayoutDashboard, 
  Users, 
  History, 
  Settings, 
  LogOut, 
  Briefcase,
  ChevronRight,
  Bell,
  Search
} from 'lucide-react';
import { User, AppView } from '../../types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ShellProps {
  children: React.ReactNode;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
  currentUser: User | null;
}

export const Shell: React.FC<ShellProps> = ({ 
  children, 
  activeView, 
  onNavigate, 
  onLogout,
  currentUser 
}) => {
  const navItems = [
    { id: 'DASHBOARD', label: 'Início', icon: LayoutDashboard },
    { id: 'NEW_REPORT', label: 'Novo Relatório', icon: PlusCircle, primary: true },
    { id: 'HISTORY', label: 'Histórico', icon: History },
    { id: 'CLIENTS', label: 'Clientes', icon: Users },
    { id: 'TECHNICIANS', label: 'Equipe', icon: Briefcase },
    { id: 'SETTINGS', label: 'Ajustes', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-72 flex-col bg-slate-900 text-white border-r border-slate-800">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-sky-500 rounded-xl flex items-center justify-center font-bold text-xl shadow-lg shadow-sky-500/20">
              A
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">ARL ELÉTRICA</h1>
              <p className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">Termografia v2.0</p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id as AppView)}
                  className={cn(
                    "w-full flex items-center justify-between p-3 rounded-xl transition-all duration-200 group text-sm font-medium",
                    isActive 
                      ? "bg-sky-500 text-white shadow-lg shadow-sky-500/20" 
                      : "text-slate-400 hover:text-white hover:bg-slate-800"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={20} className={cn("transition-transform group-hover:scale-110", isActive ? "text-white" : "text-slate-500 group-hover:text-sky-400")} />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight size={14} />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-8 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center overflow-hidden">
              <span className="font-bold text-slate-400">{currentUser?.name?.charAt(0) || 'U'}</span>
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold truncate">{currentUser?.name || 'Inspecionador'}</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">{currentUser?.role || 'OPERADOR'}</p>
            </div>
          </div>
          
          <button 
            onClick={onLogout}
            className="w-full flex items-center gap-3 p-3 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors text-sm font-medium"
          >
            <LogOut size={20} />
            <span>Sair do Sistema</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between z-20">
          <div className="flex items-center gap-6">
            {/* Mobile Menu Button - Would go here */}
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Buscar relatórios ou clientes..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-transparent rounded-lg text-sm focus:bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-sky-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-800">{currentUser?.name}</p>
                <p className="text-[10px] text-slate-400">Online</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                <Users size={20} className="text-slate-400" />
              </div>
            </div>
          </div>
        </header>

        {/* Content View */}
        <div className="flex-1 overflow-y-auto p-8 relative">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="h-full"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
};
