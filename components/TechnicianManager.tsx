
import React, { useState, useEffect } from 'react';
import { Technician } from '../types';
import { getTechnicians, saveTechnician, deleteTechnician } from '../services/storageService';
import { Briefcase, Plus, Trash2, User, X, Mail, Edit2, ShieldCheck } from 'lucide-react';
import { SignatureCanvas } from './SignatureCanvas';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  onBack: () => void;
}

export const TechnicianManager: React.FC<Props> = ({ onBack }) => {
  const [techs, setTechs] = useState<Technician[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Technician>({
    id: '', name: '', role: '', email: '', signature: null
  });

  useEffect(() => {
    loadTechs();
  }, []);

  const loadTechs = async () => {
    setTechs(await getTechnicians());
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const newTech = { ...formData, id: formData.id || `tech-${Date.now()}` };
    await saveTechnician(newTech);
    await loadTechs();
    setShowForm(false);
    setFormData({ id: '', name: '', role: '', email: '', signature: null });
  };

  const handleDelete = async (id: string) => {
    if (confirm('Remover este técnico da base da equipe?')) {
      await deleteTechnician(id);
      await loadTechs();
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Equipe Técnica</h2>
          <p className="text-slate-500">Gerencie os profissionais certificados que assinarão os laudos.</p>
        </div>
        <button 
          onClick={() => setShowForm(true)}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all active:scale-95"
        >
          <Plus size={20} />
          <span>Novo Técnico</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {techs.map((tech) => (
            <motion.div 
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={tech.id}
              className="bg-white rounded-[32px] p-8 border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 group"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="relative">
                  <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center overflow-hidden border-4 border-white shadow-inner">
                    {tech.signature ? (
                      <img src={tech.signature} alt="Assinatura" className="w-full h-full object-contain p-2 hover:scale-110 transition-transform opacity-70 group-hover:opacity-100" />
                    ) : (
                      <User size={32} className="text-slate-300" />
                    )}
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1.5 rounded-xl border-2 border-white">
                    <ShieldCheck size={12} />
                  </div>
                </div>
                <div className="flex gap-1">
                   <button 
                    onClick={() => { setFormData(tech); setShowForm(true); }}
                    className="p-2 text-slate-400 hover:text-sky-500 transition-colors"
                   >
                     <Edit2 size={16} />
                   </button>
                   <button 
                    onClick={() => handleDelete(tech.id)}
                    className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                   >
                     <Trash2 size={16} />
                   </button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-sky-600 transition-colors">{tech.name}</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">{tech.role}</p>
                </div>

                {tech.email && (
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Mail size={14} className="text-slate-400" />
                    <span className="truncate/80 font-medium">{tech.email}</span>
                  </div>
                )}
                
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  {tech.signature ? (
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-tighter bg-emerald-50 px-2 py-0.5 rounded">Digitalizada</span>
                  ) : (
                    <span className="text-[10px] font-bold text-amber-600 uppercase tracking-tighter bg-amber-50 px-2 py-0.5 rounded">Sem Assinatura</span>
                  )}
                  <div className="flex -space-x-2">
                    <div className="w-6 h-6 rounded-full border-2 border-white bg-slate-200"></div>
                    <div className="w-6 h-6 rounded-full border-2 border-white bg-slate-300"></div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {techs.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-center">
             <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mb-4 text-slate-300">
               <Briefcase size={40} />
             </div>
             <h4 className="font-bold text-slate-500">Nenhum técnico cadastrado</h4>
             <p className="text-sm text-slate-400 mt-1 max-w-xs">Adicione profissionais certificados para assinar os relatórios automaticamente.</p>
          </div>
        )}
      </div>

      {/* Form Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setShowForm(false)}
               className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
             />
             <motion.div 
               initial={{ opacity: 0, scale: 0.95, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.95, y: 20 }}
               className="relative w-full max-w-xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
             >
                <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                   <div>
                     <h3 className="text-2xl font-bold text-slate-900">{formData.id ? 'Editar Profissional' : 'Novo Técnico'}</h3>
                     <p className="text-sm text-slate-500">Cadastro de equipe certificada</p>
                   </div>
                   <button 
                    onClick={() => setShowForm(false)}
                    className="p-3 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-900 rounded-full transition-all shadow-sm"
                   >
                     <X size={20} />
                   </button>
                </div>

                <form onSubmit={handleSave} className="p-8 space-y-6 max-h-[80vh] overflow-y-auto">
                   <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Nome Completo</label>
                          <input 
                            required 
                            type="text" 
                            value={formData.name}
                            onChange={e => setFormData({...formData, name: e.target.value})}
                            className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all font-medium"
                            placeholder="Ex: João Silva Mendes"
                          />
                        </div>
                        
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Cargo / Certificação</label>
                          <input 
                            required 
                            type="text" 
                            value={formData.role}
                            onChange={e => setFormData({...formData, role: e.target.value})}
                            className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all font-medium"
                            placeholder="Ex: Termografista Nível 2"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">E-mail de Contato</label>
                          <input 
                            type="email" 
                            value={formData.email}
                            onChange={e => setFormData({...formData, email: e.target.value})}
                            className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all font-medium"
                            placeholder="joao@arletrica.com.br"
                          />
                        </div>
                      </div>

                      <div className="space-y-3">
                         <label className="text-xs font-bold text-slate-400 uppercase ml-1">Assinatura Digitalizada</label>
                         <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-2 relative">
                            <SignatureCanvas onChange={(sig) => setFormData({...formData, signature: sig})} />
                            {formData.signature && (
                              <div className="absolute top-4 right-4 flex items-center gap-2 bg-emerald-500 text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-lg">
                                <ShieldCheck size={12} />
                                CAPTURADO
                              </div>
                            )}
                         </div>
                         <p className="text-[10px] text-slate-400 text-center uppercase tracking-widest">Utilize o mouse ou tela touch para assinar acima</p>
                      </div>
                   </div>

                   <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                      <button 
                        type="button" 
                        onClick={() => setShowForm(false)}
                        className="px-6 py-3 font-bold text-slate-500 hover:text-slate-800 transition-colors"
                      >
                        Cancelar
                      </button>
                      <button 
                        type="submit"
                        className="px-10 py-3 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all active:scale-95"
                      >
                        Finalizar Cadastro
                      </button>
                   </div>
                </form>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
