import React, { useState, useEffect } from 'react';
import { Report } from '../types';
import { getReports, deleteReport } from '../services/storageService';
import { Calendar, Eye, FileText, Search, Trash2, User } from 'lucide-react';

interface Props {
  onBack: () => void;
  onViewReport: (report: Report) => void;
}

export const ReportHistory: React.FC<Props> = ({ onBack, onViewReport }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setReports(await getReports());
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Tem certeza que deseja excluir este relatório permanentemente?')) {
      await deleteReport(id);
      await loadReports();
    }
  };

  const filteredReports = reports.filter(r => 
    r.client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold text-slate-800">Histórico de Relatórios</h2>
            <p className="text-slate-500 text-sm">Gerencie os relatórios gerados anteriormente</p>
        </div>
        <button onClick={onBack} className="text-slate-500 hover:text-slate-800 self-end md:self-auto">Voltar</button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden min-h-[400px]">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center">
            <div className="relative w-full md:w-64">
                <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                <input 
                    type="text" 
                    placeholder="Buscar Cliente ou ID..." 
                    className="w-full pl-9 pr-4 py-2 rounded border border-slate-300 focus:outline-none focus:border-accent text-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </div>

        {filteredReports.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                <FileText size={48} className="mb-4 opacity-20" />
                <p>Nenhum relatório encontrado.</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                {filteredReports.map(report => (
                    <div 
                        key={report.id} 
                        onClick={() => onViewReport(report)}
                        className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer bg-white group"
                    >
                        <div className="flex justify-between items-start mb-3">
                            <span className="text-[10px] font-mono bg-slate-100 px-2 py-1 rounded text-slate-600">{report.id}</span>
                            <span className="text-xs text-slate-400 flex items-center">
                                <Calendar size={12} className="mr-1" />
                                {new Date(report.date).toLocaleDateString('pt-BR')}
                            </span>
                        </div>
                        
                        <h3 className="font-bold text-slate-800 text-lg mb-1 truncate">{report.client.name}</h3>
                        <div className="text-sm text-slate-500 flex items-center mb-4">
                            <User size={14} className="mr-1" />
                            {report.technician}
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-2">
                             <span className="text-xs font-semibold text-slate-600">
                                {report.items.length} Pontos de Inspeção
                             </span>
                             <div className="flex gap-2">
                                <button className="text-accent hover:text-sky-700 p-1" title="Visualizar">
                                    <Eye size={18} />
                                </button>
                                <button 
                                    onClick={(e) => handleDelete(report.id, e)}
                                    className="text-slate-300 hover:text-red-500 p-1" 
                                    title="Excluir"
                                >
                                    <Trash2 size={18} />
                                </button>
                             </div>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};