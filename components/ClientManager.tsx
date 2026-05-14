
import React, { useState, useEffect } from 'react';
import { Client } from '../types';
import { getClients, saveClient, deleteClient } from '../services/storageService';
import { Building2, Mail, MapPin, Phone, Plus, Trash2, User, X, Search, ChevronRight, Edit2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  onBack: () => void;
}

export const ClientManager: React.FC<Props> = ({ onBack }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<Client>({
    id: '', name: '', contactPerson: '', email: '', phone: '', address: ''
  });

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    setClients(await getClients());
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const newClient = { ...formData, id: formData.id || `cli-${Date.now()}` };
    await saveClient(newClient);
    await loadClients();
    setShowForm(false);
    setFormData({ id: '', name: '', contactPerson: '', email: '', phone: '', address: '' });
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este cliente?')) {
      await deleteClient(id);
      await loadClients();
    }
  };

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.contactPerson.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Base de Clientes</h2>
          <p className="text-slate-500">Gerencie as empresas e contatos para os quais você realiza inspeções.</p>
        </div>
        <button 
          onClick={() => setShowForm(true)}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all active:scale-95"
        >
          <Plus size={20} />
          <span>Novo Cliente</span>
        </button>
      </header>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm mb-8 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por nome ou contato..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-transparent rounded-2xl text-sm focus:bg-white focus:border-sky-500 transition-all outline-none"
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <button className="flex-1 md:flex-none px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors">
            Filtros
          </button>
          <button className="flex-1 md:flex-none px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors">
            Exportar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredClients.map((client) => (
            <motion.div 
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={client.id}
              className="card-gradient rounded-3xl p-6 relative group"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-bold text-xl">
                  {client.name.charAt(0)}
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button 
                    onClick={() => { setFormData(client); setShowForm(true); }}
                    className="p-2 text-slate-400 hover:text-sky-500 hover:bg-sky-50 rounded-lg transition-colors"
                   >
                     <Edit2 size={16} />
                   </button>
                   <button 
                    onClick={() => handleDelete(client.id)}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                   >
                     <Trash2 size={16} />
                   </button>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">{client.name}</h3>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <User size={14} className="text-slate-400" />
                    <span>{client.contactPerson}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Phone size={14} className="text-slate-400" />
                    <span>{client.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Mail size={14} className="text-slate-400" />
                    <span className="truncate">{client.email}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm text-slate-500 pt-2 border-t border-slate-100 mt-2">
                    <MapPin size={14} className="text-slate-400 mt-1" />
                    <span className="line-clamp-2">{client.address}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredClients.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-center">
             <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mb-4 text-slate-300">
               <Building2 size={40} />
             </div>
             <h4 className="font-bold text-slate-500">Nenhum cliente encontrado</h4>
             <p className="text-sm text-slate-400 mt-1 max-w-xs">Tente ajustar sua busca ou cadastre um novo cliente para começar.</p>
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
                     <h3 className="text-2xl font-bold text-slate-900">{formData.id ? 'Editar Cliente' : 'Novo Cliente'}</h3>
                     <p className="text-sm text-slate-500">Preencha os dados da empresa</p>
                   </div>
                   <button 
                    onClick={() => setShowForm(false)}
                    className="p-3 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-900 rounded-full transition-all shadow-sm"
                   >
                     <X size={20} />
                   </button>
                </div>

                <form onSubmit={handleSave} className="p-8 space-y-6">
                   <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Nome da Empresa / Razão Social</label>
                          <input 
                            required 
                            type="text" 
                            value={formData.name}
                            onChange={e => setFormData({...formData, name: e.target.value})}
                            className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all font-medium"
                            placeholder="Ex: TermoTech Indústrias"
                          />
                        </div>
                        
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Pessoa de Contato</label>
                          <input 
                            required 
                            type="text" 
                            value={formData.contactPerson}
                            onChange={e => setFormData({...formData, contactPerson: e.target.value})}
                            className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all font-medium"
                            placeholder="Nome do responsável"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Telefone / WhatsApp</label>
                          <input 
                            required 
                            type="text" 
                            value={formData.phone}
                            onChange={e => setFormData({...formData, phone: e.target.value})}
                            className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all font-medium"
                            placeholder="(00) 00000-0000"
                          />
                        </div>

                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">E-mail Institucional</label>
                          <input 
                            required 
                            type="email" 
                            value={formData.email}
                            onChange={e => setFormData({...formData, email: e.target.value})}
                            className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all font-medium"
                            placeholder="contato@empresa.com"
                          />
                        </div>

                        <div className="md:col-span-2 space-y-1.5">
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Endereço Completo</label>
                          <textarea 
                            required 
                            rows={3}
                            value={formData.address}
                            onChange={e => setFormData({...formData, address: e.target.value})}
                            className="w-full px-5 py-3 bg-slate-100 border-2 border-transparent rounded-2xl focus:bg-white focus:border-sky-500 outline-none transition-all font-medium resize-none"
                            placeholder="Rua, Número, Bairro, Cidade, Estado"
                          />
                        </div>
                      </div>
                   </div>

                   <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                      <button 
                        type="button" 
                        onClick={() => setShowForm(false)}
                        className="px-6 py-3 font-bold text-slate-500 hover:text-slate-800 transition-colors"
                      >
                        Descartar
                      </button>
                      <button 
                        type="submit"
                        className="px-10 py-3 bg-slate-900 text-white rounded-2xl font-bold shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all active:scale-95"
                      >
                        Salvar Alterações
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
