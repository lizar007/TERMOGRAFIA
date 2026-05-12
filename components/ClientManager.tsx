import React, { useState, useEffect } from 'react';
import { Client } from '../types';
import { getClients, saveClient, deleteClient } from '../services/storageService';
import { Building2, Mail, MapPin, Phone, Plus, Trash2, User, X } from 'lucide-react';

interface Props {
  onBack: () => void;
}

export const ClientManager: React.FC<Props> = ({ onBack }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [showForm, setShowForm] = useState(false);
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
    const newClient = { ...formData, id: formData.id || Date.now().toString() };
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Gerenciar Clientes</h2>
        <button onClick={onBack} className="text-slate-500 hover:text-slate-800">Voltar</button>
      </div>

      {!showForm ? (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center">
             <h3 className="font-bold text-slate-700">Clientes Cadastrados</h3>
             <button 
                onClick={() => setShowForm(true)}
                className="bg-accent text-white px-3 py-2 rounded flex items-center text-sm font-medium hover:bg-sky-600"
             >
                <Plus size={16} className="mr-2"/> Novo Cliente
             </button>
          </div>
          
          {clients.length === 0 ? (
            <div className="p-8 text-center text-slate-400">Nenhum cliente cadastrado.</div>
          ) : (
            <div className="divide-y divide-slate-100">
               {clients.map(client => (
                   <div key={client.id} className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center hover:bg-slate-50">
                       <div className="flex-1">
                           <p className="font-bold text-slate-800">{client.name}</p>
                           <div className="flex flex-wrap gap-4 text-sm text-slate-500 mt-1">
                               <span className="flex items-center"><User size={12} className="mr-1"/> {client.contactPerson}</span>
                               <span className="flex items-center"><Phone size={12} className="mr-1"/> {client.phone}</span>
                               <span className="flex items-center"><MapPin size={12} className="mr-1"/> {client.address}</span>
                           </div>
                       </div>
                       <button 
                         onClick={() => handleDelete(client.id)}
                         className="mt-3 md:mt-0 text-red-400 hover:text-red-600 p-2"
                       >
                           <Trash2 size={18} />
                       </button>
                   </div>
               ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow p-6 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold">Novo Cliente</h3>
                <button onClick={() => setShowForm(false)}><X className="text-slate-400"/></button>
            </div>
            <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Empresa</label>
                    <div className="relative">
                        <Building2 size={16} className="absolute left-3 top-3 text-slate-400" />
                        <input required type="text" className="w-full border p-2 pl-9 rounded" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Nome da Empresa" />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Contato</label>
                    <input required type="text" className="w-full border p-2 rounded" value={formData.contactPerson} onChange={e => setFormData({...formData, contactPerson: e.target.value})} placeholder="Nome do Responsável" />
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Telefone</label>
                    <input required type="text" className="w-full border p-2 rounded" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="(00) 00000-0000" />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email</label>
                    <input required type="email" className="w-full border p-2 rounded" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="email@empresa.com" />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Endereço</label>
                    <input required type="text" className="w-full border p-2 rounded" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Endereço Completo" />
                </div>
                <div className="md:col-span-2 pt-4 flex justify-end gap-3">
                    <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-slate-500">Cancelar</button>
                    <button type="submit" className="px-4 py-2 bg-accent text-white rounded font-medium hover:bg-sky-600">Salvar Cliente</button>
                </div>
            </form>
        </div>
      )}
    </div>
  );
};