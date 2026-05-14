
import React from 'react';
import { 
  PlusCircle, 
  FileText, 
  Users, 
  Briefcase, 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp,
  ArrowUpRight,
  Clock,
  Settings
} from 'lucide-react';
import { motion } from 'motion/react';
import { AppView, Report, Client } from '../types';

interface DashboardProps {
  onNavigate: (view: AppView) => void;
  recentReports: Report[];
  clientsCount: number;
  reportsCount: number;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  onNavigate, 
  recentReports,
  clientsCount,
  reportsCount
}) => {
  const stats = [
    { label: 'Relatórios Totais', value: reportsCount.toString(), icon: FileText, color: 'bg-blue-500', trend: '+12% este mês' },
    { label: 'Clientes Ativos', value: clientsCount.toString(), icon: Users, color: 'bg-indigo-500', trend: 'Fiel e consolidada' },
    { label: 'Pontos Críticos', value: '8', icon: AlertTriangle, color: 'bg-rose-500', trend: 'Ações imediatas' },
    { label: 'Inspeções OK', value: '42', icon: CheckCircle, color: 'bg-emerald-500', trend: 'Sistemas estáveis' },
  ];

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, scale: 0.95 },
    show: { opacity: 1, scale: 1 }
  };

  return (
    <div className="space-y-10 max-w-7xl mx-auto pb-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Dashboard Operacional</h2>
          <p className="text-slate-500">Bem-vindo de volta! Aqui está um resumo das atividades termográficas.</p>
        </div>
        <button 
          onClick={() => onNavigate('NEW_REPORT')}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-900/10 hover:bg-slate-800 hover:-translate-y-0.5 transition-all active:scale-95"
        >
          <PlusCircle size={20} />
          <span>Novo Relatório</span>
        </button>
      </header>

      {/* Stats Grid */}
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {stats.map((stat, i) => (
          <motion.div 
            key={i}
            variants={item}
            className="card-gradient rounded-3xl p-6 flex flex-col justify-between"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-2xl ${stat.color} text-white shadow-lg shadow-blue-500/10`}>
                <stat.icon size={22} />
              </div>
              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-full uppercase tracking-wider">Últimos 30 dias</span>
            </div>
            <div>
              <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">{stat.value}</h3>
              <p className="text-sm font-medium text-slate-500 mb-1">{stat.label}</p>
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                <TrendingUp size={12} />
                <span>{stat.trend}</span>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Reports List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-900">Relatórios Recentes</h3>
            <button onClick={() => onNavigate('HISTORY')} className="text-xs font-bold text-sky-500 hover:text-sky-600 flex items-center gap-1 group">
              Ver histórico completo
              <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {recentReports.length > 0 ? recentReports.map((report) => (
              <motion.div 
                key={report.id}
                whileHover={{ x: 4 }}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between group cursor-pointer"
                onClick={() => onNavigate('REPORT_VIEW')}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                    <FileText size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 group-hover:text-sky-500 transition-colors uppercase text-sm tracking-wide">{report.id}</h4>
                    <p className="text-xs text-slate-500 font-medium">{report.client.name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-8">
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Pontos</span>
                    <span className="text-xs font-bold text-slate-700">{report.items.length}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Data</span>
                    <span className="text-xs font-bold text-slate-700">{new Date(report.date).toLocaleDateString()}</span>
                  </div>
                  <button className="p-2 border border-transparent group-hover:border-slate-200 group-hover:bg-slate-50 rounded-xl transition-all">
                    <ArrowUpRight size={18} className="text-slate-400 group-hover:text-slate-900" />
                  </button>
                </div>
              </motion.div>
            )) : (
              <div className="bg-slate-100/50 border-2 border-dashed border-slate-200 rounded-3xl p-10 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mb-4 shadow-sm text-slate-300">
                  <FileText size={32} />
                </div>
                <h4 className="font-bold text-slate-500">Nenhum relatório recente</h4>
                <p className="text-xs text-slate-400 max-w-[200px] mt-1">Seus relatórios salvos aparecerão aqui para acesso rápido.</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions / Activity */}
        <div className="space-y-6">
          <h3 className="text-xl font-bold text-slate-900">Ações Rápidas</h3>
          <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 shadow-sm">
             <button 
                onClick={() => onNavigate('CLIENTS')}
                className="w-full p-4 bg-slate-50 rounded-2xl flex items-center gap-4 hover:bg-slate-100 transition-colors text-left group"
              >
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-500 shadow-sm">
                  <Users size={20} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-800">Cadastrar Cliente</p>
                  <p className="text-[10px] text-slate-500">Gerenciar base de empresas</p>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
             </button>

             <button 
                onClick={() => onNavigate('TECHNICIANS')}
                className="w-full p-4 bg-slate-50 rounded-2xl flex items-center gap-4 hover:bg-slate-100 transition-colors text-left group"
              >
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-500 shadow-sm">
                  <Briefcase size={20} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-800">Equipe Técnica</p>
                  <p className="text-[10px] text-slate-500">Assinaturas e profissionais</p>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
             </button>

             <button 
                onClick={() => onNavigate('SETTINGS')}
                className="w-full p-4 bg-slate-50 rounded-2xl flex items-center gap-4 hover:bg-slate-100 transition-colors text-left group"
              >
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-500 shadow-sm">
                  <Settings size={20} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-800">Configurações</p>
                  <p className="text-[10px] text-slate-500">Empresa, Usuários e IA</p>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
             </button>
          </div>

          {/* Tips Section */}
          <div className="bg-indigo-600 rounded-3xl p-6 text-white relative overflow-hidden shadow-xl shadow-indigo-200">
             <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Dica Pro</span>
                </div>
                <h4 className="font-bold text-lg leading-tight mb-2">Análise via IA otimizada</h4>
                <p className="text-xs text-indigo-100 leading-relaxed mb-4">
                  Ao carregar imagens térmicas, nossa IA identifica automaticamente os pontos mais quentes e sugere causas técnicas.
                </p>
                <button className="text-[11px] font-bold py-2 px-4 bg-white/20 hover:bg-white/30 rounded-xl backdrop-blur-sm transition-colors border border-white/10">
                  Saiba mais
                </button>
             </div>
             {/* Decorative element */}
             <div className="absolute top-0 right-0 p-4 opacity-10">
                <AlertTriangle size={120} className="-mr-10 -mt-10 rotate-12" />
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Simple helper components missing in this scope
const ChevronRight = ({ size, className }: { size: number, className?: string }) => (
  <svg height={size} width={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="m9 18 6-6-6-6"/>
  </svg>
);
