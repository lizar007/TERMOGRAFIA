import React, { useState, useEffect } from 'react';
import { Technician } from '../types';
import { getTechnicians, saveTechnician, deleteTechnician } from '../services/storageService';
import { Briefcase, Plus, Trash2, User, X } from 'lucide-react';
import { SignatureCanvas } from './SignatureCanvas';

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
    const newTech = { ...formData, id: formData.id || Date.now().toString() };
    await saveTechnician(newTech);
    await loadTechs();
    setShowForm(false);
    setFormData({ id: '', name: '', role: '', email: '', signature: null });
  };

  const handleDelete = async (id: string) => {
    if (confirm('Remover este técnico?')) {
      await deleteTechnician(id);
      await loadTechs();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Gerenciar Técnicos</h2>
        <button onClick={onBack} className="text-slate-500 hover:text-slate-800">Voltar</button>
      </div>

      {!showForm ? (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center">
             <h3 className="font-bold text-slate-700">Equipe Técnica</h3>
             <button 
                onClick={() => setShowForm(true)}
                className="bg-slate-700 text-white px-3 py-2 rounded flex items-center text-sm font-medium hover:bg-slate-600"
             >
                <Plus size={16} className="mr-2"/> Novo Técnico
             </button>
          </div>
          
          {techs.length === 0 ? (
            <div className="p-8 text-center text-slate-400">Nenhum técnico cadastrado.</div>
          ) : (
            <div className="divide-y divide-slate-100">
               {techs.map(tech => (
                   <div key={tech.id} className="p-4 flex justify-between items-center hover:bg-slate-50">
                       <div className="flex items-center gap-3">
                           <div className="h-10 w-10 bg-slate-200 rounded-full flex items-center justify-center text-slate-500 overflow-hidden">
                               {tech.signature ? (
                                   <img src={tech.signature} alt="Sig" className="h-full w-full object-cover opacity-50" />
                               ) : (
                                   <User size={20} />
                               )}
                           </div>
                           <div>
                               <p className="font-bold text-slate-800">{tech.name}</p>
                               <p className="text-sm text-slate-500">{tech.role}</p>
                           </div>
                       </div>
                       <button 
                         onClick={() => handleDelete(tech.id)}
                         className="text-slate-300 hover:text-red-500 p-2"
                       >
                           <Trash2 size={18} />
                       </button>
                   </div>
               ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow p-6 max-w-lg mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold">Novo Técnico</h3>
                <button onClick={() => setShowForm(false)}><X className="text-slate-400"/></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nome Completo</label>
                    <div className="relative">
                        <User size={16} className="absolute left-3 top-3 text-slate-400" />
                        <input required type="text" className="w-full border p-2 pl-9 rounded focus:border-slate-800 outline-none" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Nome do Técnico" />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Cargo / Função</label>
                    <div className="relative">
                        <Briefcase size={16} className="absolute left-3 top-3 text-slate-400" />
                        <input required type="text" className="w-full border p-2 pl-9 rounded focus:border-slate-800 outline-none" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} placeholder="Ex: Termografista Nível 1" />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email (Opcional)</label>
                    <input type="email" className="w-full border p-2 rounded focus:border-slate-800 outline-none" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="email@empresa.com" />
                </div>
                
                <div className="mt-4">
                     <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Assinatura Padrão</label>
                     <SignatureCanvas onChange={(sig) => setFormData({...formData, signature: sig})} />
                </div>

                <div className="pt-6 flex justify-end gap-3 border-t border-slate-100">
                    <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-slate-500 hover:text-slate-700">Cancelar</button>
                    <button type="submit" className="px-6 py-2 bg-slate-800 text-white rounded font-medium hover:bg-slate-700 shadow-lg">Salvar Técnico</button>
                </div>
            </form>
        </div>
      )}
    </div>
  );
};