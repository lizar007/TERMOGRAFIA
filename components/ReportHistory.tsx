
import React, { useState, useEffect } from 'react';
import { Report } from '../types';
import { getReports, deleteReport } from '../services/storageService';
import { Calendar, Eye, FileText, Search, Trash2, User, ChevronRight, FileDown, Clock, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  onBack: () => void;
  onViewReport: (report: Report) => void;
}

export const ReportHistory: React.FC<Props> = ({ onBack, onViewReport }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setIsLoading(true);
    try {
      setReports(await getReports());
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Atenção: Esta ação excluirá este relatório permanentemente dos servidores em nuvem. Continuar?')) {
      await deleteReport(id);
      await loadReports();
    }
  };

  const filteredReports = reports.filter(r => 
    r.client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Central de Laudos</h2>
          <p className="text-slate-500">Histórico completo de inspeções termográficas realizadas.</p>
        </div>
        <div className="flex gap-2">
            <button 
              onClick={onBack}
              className="px-6 py-3 border-2 border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-50 transition-all active:scale-95"
            >
              Voltar ao Início
            </button>
        </div>
      </header>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-[32px] border border-slate-200 shadow-sm mb-8 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por cliente, ID do laudo ou técnico..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-transparent rounded-2xl text-sm focus:bg-white focus:border-sky-500 transition-all outline-none"
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <button className="flex-1 md:flex-none px-5 py-3 bg-slate-100 text-slate-600 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-200 transition-colors">
            <Filter size={16} />
            Filtrar
          </button>
        </div>
      </div>

      {isLoading ? (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="bg-slate-100 h-64 rounded-[32px] animate-pulse"></div>
            ))}
         </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredReports.map((report) => (
              <motion.div 
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                key={report.id}
                onClick={() => onViewReport(report)}
                className="bg-white border border-slate-200 rounded-[32px] p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-4">
                   <div className="bg-slate-50 text-slate-400 p-2 rounded-xl group-hover:bg-sky-500 group-hover:text-white transition-colors">
                      <ChevronRight size={16} />
                   </div>
                </div>

                <div className="flex flex-col h-full">
                  <div className="mb-6">
                    <span className="text-[10px] font-bold text-sky-500 bg-sky-50 px-2.5 py-1 rounded-full uppercase tracking-widest mb-3 inline-block">
                      {report.id}
                    </span>
                    <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-sky-600 transition-colors line-clamp-2 leading-tight">
                      {report.client.name}
                    </h3>
                  </div>

                  <div className="mt-auto space-y-4">
                    <div className="flex items-center justify-between text-slate-500">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                        <Calendar size={14} className="text-slate-400" />
                        <span>{new Date(report.date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-right">
                        <Clock size={14} className="text-slate-400" />
                        <span>{new Date(report.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl space-y-3">
                       <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                          <User size={14} className="text-slate-400" />
                          <span className="truncate">{report.technician}</span>
                       </div>
                       <div className="flex items-center justify-between pt-2 border-t border-slate-200/50">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{report.items.length} Pontos</span>
                          </div>
                          <button 
                            onClick={(e) => handleDelete(report.id, e)}
                            className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                       </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {!isLoading && filteredReports.length === 0 && (
        <div className="col-span-full py-24 flex flex-col items-center justify-center text-center">
           <div className="w-24 h-24 bg-slate-50 rounded-[40px] flex items-center justify-center mb-6 text-slate-200 shadow-inner">
             <FileText size={48} />
           </div>
           <h4 className="text-2xl font-bold text-slate-400">Nenhum laudo encontrado</h4>
           <p className="text-sm text-slate-400 mt-2 max-w-xs leading-relaxed">Não encontramos nenhum relatório para os termos buscados. Tente ajustar os filtros ou criar um novo laudo.</p>
           <button 
            onClick={() => onBack()}
            className="mt-8 px-8 py-3 bg-slate-900 text-white rounded-2xl font-bold shadow-lg shadow-slate-900/10 hover:bg-slate-800 transition-all active:scale-95"
           >
             Criar Primeiro Laudo
           </button>
        </div>
      )}
    </div>
  );
};
