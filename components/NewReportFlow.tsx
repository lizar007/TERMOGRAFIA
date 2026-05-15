
import React, { useState, useEffect } from 'react';
import { AppView, Report, Client, Technician, InspectionItem, Severity } from '../types';
import { getClients, getTechnicians, saveReport } from '../services/storageService';
import { generateReportSummary } from '../services/geminiService';
import { 
  Users, 
  Briefcase, 
  Plus, 
  ChevronRight, 
  ChevronLeft, 
  CheckCircle, 
  FileText, 
  Trash2, 
  Layout,
  AlertCircle,
  Save,
  Clock,
  Loader2,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { InspectionItemForm } from './InspectionItemForm';

interface Props {
  onBack: () => void;
  onComplete: (report: Report) => void;
}

type Step = 'select-client' | 'select-tech' | 'add-items' | 'review';

export const NewReportFlow: React.FC<Props> = ({ onBack, onComplete }) => {
  const [step, setStep] = useState<Step>('select-client');
  const [clients, setClients] = useState<Client[]>([]);
  const [techs, setTechs] = useState<Technician[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Report State
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedTech, setSelectedTech] = useState<Technician | null>(null);
  const [items, setItems] = useState<InspectionItem[]>([]);
  const [summary, setSummary] = useState('');
  const [showItemForm, setShowItemForm] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  const handleGenerateSummary = async () => {
    if (items.length === 0) return;
    setIsGeneratingSummary(true);
    try {
      const generatedSummary = await generateReportSummary(items);
      setSummary(generatedSummary);
    } catch (e: any) {
      alert("Falha ao gerar resumo: " + e.message);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const [c, t] = await Promise.all([getClients(), getTechnicians()]);
      setClients(c);
      setTechs(t);
      setIsLoading(false);
    };
    loadData();
  }, []);

  const handleSaveReport = async () => {
    if (!selectedClient || !selectedTech) return;

    const report: Report = {
      id: `L-${Date.now().toString().slice(-6)}`,
      date: new Date().toISOString(),
      clientId: selectedClient.id,
      client: selectedClient,
      technician: selectedTech.name,
      technicianSignature: selectedTech.signature,
      items: items,
      summary: summary
    };

    setIsLoading(true);
    await saveReport(report);
    onComplete(report);
  };

  const steps: { id: Step; label: string; icon: any }[] = [
    { id: 'select-client', label: 'Cliente', icon: Users },
    { id: 'select-tech', label: 'Técnico', icon: Briefcase },
    { id: 'add-items', label: 'Inspeção', icon: Layout },
    { id: 'review', label: 'Revisão', icon: CheckCircle }
  ];

  const currentStepIndex = steps.findIndex(s => s.id === step);

  return (
    <div className="max-w-5xl mx-auto pb-20">
      {/* Wizard Header */}
      <header className="mb-10">
         <div className="flex items-center justify-between mb-8">
            <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-slate-900 transition-colors font-bold text-sm">
               <ChevronLeft size={20} />
               Cancelar
            </button>
            <div className="px-4 py-1.5 bg-sky-500/10 text-sky-600 rounded-full text-[10px] font-bold uppercase tracking-widest border border-sky-500/20">
               Assistente de Novo Laudo
            </div>
         </div>

         <div className="flex items-center justify-between relative px-2">
            {/* Background Line */}
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-100 -translate-y-1/2 z-0" />
            
            {steps.map((s, idx) => {
              const Icon = s.icon;
              const isPast = idx < currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              
              return (
                <div key={s.id} className="relative z-10 flex flex-col items-center gap-3">
                   <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 border-4 border-white shadow-xl ${isPast || isCurrent ? 'bg-sky-500 text-white' : 'bg-white text-slate-300'}`}>
                      {isPast ? <CheckCircle size={20} /> : <Icon size={20} />}
                   </div>
                   <span className={`text-[10px] font-bold uppercase tracking-widest ${isCurrent ? 'text-sky-600' : 'text-slate-400'}`}>{s.label}</span>
                </div>
              );
            })}
         </div>
      </header>

      {/* Step Content */}
      <div className="min-h-[500px]">
        <AnimatePresence mode="wait">
          {step === 'select-client' && (
            <motion.div 
              key="client"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm">
                 <h2 className="text-2xl font-bold text-slate-900 mb-2">Selecione o Cliente</h2>
                 <p className="text-slate-500 mb-8 text-sm">Para quem este laudo está sendo gerado?</p>
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {clients.map(c => (
                      <button 
                        key={c.id} 
                        onClick={() => setSelectedClient(c)}
                        className={`p-6 rounded-3xl border-2 text-left transition-all group ${selectedClient?.id === c.id ? 'bg-sky-50 border-sky-500 shadow-lg shadow-sky-500/10' : 'bg-slate-50 border-transparent hover:border-slate-200'}`}
                      >
                         <h4 className="font-bold text-slate-900 group-hover:text-sky-600 transition-colors uppercase text-xs tracking-wide mb-1">{c.name}</h4>
                         <p className="text-xs text-slate-500">{c.contactPerson}</p>
                      </button>
                    ))}
                    {clients.length === 0 && (
                      <div className="col-span-full py-10 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                        <Users size={32} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Nenhum cliente disponível</p>
                        <p className="text-xs text-slate-500 mt-1">Crie um cliente na aba lateral primeiro.</p>
                      </div>
                    )}
                 </div>
              </div>
              
              <div className="flex justify-end">
                 <button 
                  disabled={!selectedClient}
                  onClick={() => setStep('select-tech')}
                  className="px-10 py-5 bg-slate-900 text-white rounded-3xl font-bold shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all flex items-center gap-3 disabled:opacity-30 active:scale-95 group"
                 >
                   Continuar para Equipe
                   <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                 </button>
              </div>
            </motion.div>
          )}

          {step === 'select-tech' && (
            <motion.div 
               key="tech"
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               className="space-y-6"
            >
              <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm">
                 <h2 className="text-2xl font-bold text-slate-900 mb-2">Técnico Responsável</h2>
                 <p className="text-slate-500 mb-8 text-sm">Qual profissional assinará este documento?</p>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2">
                    {techs.map(t => (
                      <button 
                        key={t.id} 
                        onClick={() => setSelectedTech(t)}
                        className={`p-6 rounded-3xl border-2 text-left transition-all group flex items-center gap-4 ${selectedTech?.id === t.id ? 'bg-indigo-50 border-indigo-500 shadow-lg shadow-indigo-500/10' : 'bg-slate-50 border-transparent hover:border-slate-200'}`}
                      >
                         <div className="h-14 w-14 bg-white rounded-2xl flex items-center justify-center overflow-hidden border border-slate-100">
                            {t.signature ? <img src={t.signature} className="h-full w-full object-contain p-2" /> : <Briefcase size={24} className="text-slate-300" />}
                         </div>
                         <div>
                            <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors uppercase text-xs tracking-wide">{t.name}</h4>
                            <p className="text-xs text-slate-500 font-medium uppercase tracking-widest">{t.role}</p>
                         </div>
                      </button>
                    ))}
                    {techs.length === 0 && (
                      <div className="col-span-full py-10 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                        <Briefcase size={32} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Nenhum técnico disponível</p>
                      </div>
                    )}
                 </div>
              </div>

              <div className="flex justify-between">
                <button onClick={() => setStep('select-client')} className="px-8 py-5 text-slate-400 font-bold hover:text-slate-900 transition-colors flex items-center gap-2">
                  <ChevronLeft size={20} />
                  Voltar
                </button>
                <button 
                  disabled={!selectedTech}
                  onClick={() => setStep('add-items')}
                  className="px-10 py-5 bg-slate-900 text-white rounded-3xl font-bold shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all flex items-center gap-3 disabled:opacity-30 active:scale-95 group"
                 >
                   Próximo: Inspeção
                   <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                 </button>
              </div>
            </motion.div>
          )}

          {step === 'add-items' && (
             <motion.div 
               key="items"
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="space-y-8"
             >
               <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-extrabold text-slate-900 leading-tight">Pontos de Inspeção</h2>
                    <p className="text-slate-500">Adicione as anomalias capturadas com a câmera térmica.</p>
                  </div>
                  <button 
                    onClick={() => setShowItemForm(true)}
                    className="flex items-center gap-3 px-8 py-4 bg-sky-500 text-white rounded-2xl font-bold hover:bg-sky-600 transition-all shadow-xl shadow-sky-500/20 active:scale-95 group"
                  >
                    <Plus size={24} className="group-hover:rotate-90 transition-transform duration-300" />
                    <span>Adicionar Ponto</span>
                  </button>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {items.map((item, idx) => (
                    <motion.div 
                      key={item.id}
                      layoutId={item.id}
                      className="bg-white rounded-[32px] overflow-hidden border border-slate-200 shadow-sm relative group"
                    >
                       <div className="aspect-video bg-slate-900 relative">
                          <img src={item.thermalImage} className="w-full h-full object-cover" />
                          <div className={`absolute top-4 left-4 px-3 py-1 rounded-full text-[10px] font-bold text-white uppercase tracking-widest ${item.severity === 'CRITICAL' ? 'bg-red-500' : item.severity === 'HIGH' ? 'bg-orange-500' : 'bg-emerald-500'}`}>
                             {item.severity}
                          </div>
                          <button 
                            onClick={() => setItems(items.filter(i => i.id !== item.id))}
                            className="absolute top-4 right-4 p-2 bg-black/40 hover:bg-red-500 text-white rounded-xl backdrop-blur-md transition-all opacity-0 group-hover:opacity-100"
                          >
                             <Trash2 size={16} />
                          </button>
                       </div>
                       <div className="p-6">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Ponto #{idx + 1}</p>
                          <h4 className="font-bold text-slate-800 line-clamp-1 group-hover:text-sky-500 transition-colors uppercase text-xs tracking-wide">{item.title}</h4>
                          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                             <Clock size={12} />
                             <span>Visto no {item.location}</span>
                          </div>
                       </div>
                    </motion.div>
                  ))}

                  {items.length === 0 && (
                     <div className="col-span-full py-20 flex flex-col items-center justify-center bg-white rounded-[40px] border-2 border-dashed border-slate-100 shadow-inner">
                        <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mb-4">
                           <Layout size={32} />
                        </div>
                        <h4 className="text-lg font-bold text-slate-400 uppercase tracking-widest">Nenhum ponto adicionado</h4>
                        <p className="text-xs text-slate-400 mt-1">Capture imagens térmicas para ver laudos aqui.</p>
                     </div>
                  )}
               </div>

               <div className="flex justify-between items-center bg-slate-900 p-8 rounded-[40px] text-white">
                  <div className="hidden sm:block">
                     <p className="text-sm font-bold opacity-60 uppercase tracking-widest mb-1">Status do Laudo</p>
                     <p className="text-2xl font-extrabold">{items.length} Pontos de Risco</p>
                  </div>
                  <div className="flex gap-4 w-full sm:w-auto">
                    <button onClick={() => setStep('select-tech')} className="flex-1 sm:flex-none px-6 py-4 text-slate-400 font-bold hover:text-white transition-colors">Voltar</button>
                    <button 
                      disabled={items.length === 0}
                      onClick={() => setStep('review')}
                      className="flex-1 sm:flex-none px-12 py-4 bg-sky-500 hover:bg-sky-400 text-white rounded-2xl font-bold shadow-xl shadow-sky-500/20 active:scale-95 transition-all text-center"
                    >
                      Revisar Final
                    </button>
                  </div>
               </div>
             </motion.div>
          )}

          {step === 'review' && (
             <motion.div 
              key="review"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
             >
                <div className="bg-white p-8 md:p-12 rounded-[40px] border border-slate-200 shadow-sm space-y-12">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                      <div className="space-y-6">
                         <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Resumo do Laudo Técnico</label>
                              <button 
                                onClick={handleGenerateSummary}
                                disabled={isGeneratingSummary || items.length === 0}
                                className="flex items-center gap-2 px-3 py-1.5 bg-sky-500/10 text-sky-600 rounded-lg text-[10px] font-bold uppercase tracking-widest border border-sky-500/20 hover:bg-sky-500 hover:text-white transition-all disabled:opacity-50"
                              >
                                {isGeneratingSummary ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                                Gerar com IA
                              </button>
                            </div>
                            <textarea 
                              rows={8}
                              value={summary}
                              onChange={(e) => setSummary(e.target.value)}
                              className="w-full p-6 bg-slate-50 border-2 border-transparent rounded-[32px] focus:bg-white focus:border-sky-500 outline-none transition-all font-medium text-sm leading-relaxed text-slate-700 resize-none"
                              placeholder="Fale brevemente sobre o estado geral das instalações e considerações finais..."
                            />
                         </div>
                         <div className="flex items-start gap-4 p-4 bg-blue-50/50 rounded-2xl border border-blue-100">
                            <AlertCircle size={20} className="text-blue-500 shrink-0 mt-0.5" />
                            <p className="text-xs text-blue-800 leading-relaxed">Este resumo aparecerá logo no início do PDF, servindo como uma conclusão para o cliente.</p>
                         </div>
                      </div>

                      <div className="space-y-8">
                         <div className="space-y-6">
                            <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4">Checklist de Confirmação</h3>
                            <div className="space-y-4">
                               <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center shadow-sm">
                                    <CheckCircle size={20} />
                                  </div>
                                  <div className="flex-1">
                                     <p className="text-sm font-bold text-slate-800">Cliente Identificado</p>
                                     <p className="text-[10px] text-slate-400 uppercase tracking-widest">{selectedClient?.name}</p>
                                  </div>
                               </div>
                               <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center shadow-sm">
                                    <CheckCircle size={20} />
                                  </div>
                                  <div className="flex-1">
                                     <p className="text-sm font-bold text-slate-800">Técnico Validado</p>
                                     <p className="text-[10px] text-slate-400 uppercase tracking-widest">{selectedTech?.role}</p>
                                  </div>
                               </div>
                               <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center shadow-sm">
                                    <CheckCircle size={20} />
                                  </div>
                                  <div className="flex-1">
                                     <p className="text-sm font-bold text-slate-800">{items.length} Pontos Adicionados</p>
                                     <p className="text-[10px] text-slate-400 uppercase tracking-widest">Diagnóstico completo</p>
                                  </div>
                               </div>
                            </div>
                         </div>

                         <div className="p-8 bg-slate-900 rounded-[32px] text-white">
                            <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest mb-2">Finalização Remota</p>
                            <h4 className="text-lg font-bold">O laudo será publicado na nuvem e ficará disponível imediatamente.</h4>
                         </div>
                      </div>
                   </div>
                </div>

                <div className="flex justify-between items-center">
                   <button onClick={() => setStep('add-items')} className="px-8 py-5 text-slate-400 font-bold hover:text-slate-900 transition-colors flex items-center gap-2">
                     <ChevronLeft size={20} />
                     Editar Pontos
                   </button>
                   <button 
                    onClick={handleSaveReport}
                    disabled={isLoading}
                    className="px-16 py-5 bg-sky-500 text-white rounded-3xl font-bold shadow-2xl shadow-sky-500/20 hover:bg-sky-600 hover:-translate-y-1 transition-all active:scale-95 flex items-center gap-3"
                   >
                     {isLoading ? <Loader2 size={24} className="animate-spin" /> : <Save size={24} />}
                     <span>Publicar Relatório Oficial</span>
                   </button>
                </div>
             </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Item Form Modal Overflow */}
      <AnimatePresence>
        {showItemForm && (
          <InspectionItemForm 
             onSave={(item) => {
               setItems([...items, item]);
               setShowItemForm(false);
             }}
             onCancel={() => setShowItemForm(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
