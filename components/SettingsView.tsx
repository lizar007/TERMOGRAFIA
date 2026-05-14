import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  UserCircle, 
  BrainCircuit, 
  ChevronLeft, 
  Save, 
  Upload, 
  Trash2, 
  UserPlus,
  Shield,
  Layout,
  Mail,
  Phone,
  MapPin,
  Globe,
  Loader2,
  Key,
  Pencil
} from 'lucide-react';
import { CompanySettings, User, UserRole } from '../types';
import { getCompanySettings, saveCompanySettings, getUsers, deleteUser, saveUser } from '../services/storageService';
import { createNewUser, changePassword, requestPasswordReset } from '../services/authService';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  onBack: () => void;
  currentUser: User | null;
}

export const SettingsView: React.FC<Props> = ({ onBack, currentUser }) => {
  const [activeTab, setActiveTab] = useState<'company' | 'ai' | 'users'>('company');
  const [isLoading, setIsLoading] = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editPassword, setEditPassword] = useState('');
  
  // User Form State
  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    name: '',
    role: 'OPERATOR' as UserRole
  });

  const [settings, setSettings] = useState<CompanySettings>({
    name: '',
    logo: null,
    address: '',
    phone: '',
    email: '',
    website: '',
    geminiApiKey: ''
  });
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const s = await getCompanySettings();
        if (s) setSettings(prev => ({ ...prev, ...s }));
        
        // Only load users if common user is admin
        if (currentUser?.role === 'ADMIN') {
          const u = await getUsers();
          setUsers(u);
        }
      } catch (error) {
        console.error("Erro ao carregar configurações", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [currentUser]);

  const handleSaveSettings = async () => {
    setIsLoading(true);
    try {
      await saveCompanySettings(settings);
      alert('Configurações salvas com sucesso!');
    } catch (error: any) {
      alert('Erro ao salvar configurações: ' + (error.message || error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const created = await createNewUser(newUser.username, newUser.password, newUser.name, newUser.role);
      setUsers([...users, created]);
      setShowAddUser(false);
      setNewUser({ username: '', password: '', name: '', role: 'OPERATOR' });
      alert('Usuário criado com sucesso!');
    } catch (error: any) {
      alert(error.message || 'Erro ao criar usuário.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    setIsLoading(true);
    try {
      // Update basics in Firestore
      await saveUser(editingUser);
      
      // Update password if provided
      if (editPassword) {
        if (editingUser.id === currentUser?.id) {
          await changePassword(editPassword);
          setEditPassword('');
          alert('Dados e senha atualizados com sucesso!');
        } else {
          // Explaining constraints
          alert('Informações atualizadas. Nota: Por segurança do Firebase, administradores não podem alterar diretamente a senha de outros usuários. Uma solicitação de redefinição foi preparada.');
          try {
            await requestPasswordReset(editingUser.username);
          } catch (resetError) {
            console.error("Auth reset failed", resetError);
          }
        }
      } else {
        alert('Usuário atualizado com sucesso!');
      }

      setUsers(users.map(u => u.id === editingUser.id ? editingUser : u));
      setEditingUser(null);
    } catch (error: any) {
      alert(error.message || 'Erro ao atualizar usuário.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettings({ ...settings, logo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (id === currentUser?.id) {
      alert("Você não pode excluir a si mesmo.");
      return;
    }
    if (confirm('Tem certeza que deseja excluir este usuário?')) {
      try {
        await deleteUser(id);
        setUsers(users.filter(u => u.id !== id));
      } catch (error: any) {
        console.error("Erro ao excluir usuário", error);
        let detail = "";
        try {
          const info = JSON.parse(error.message);
          detail = `\nMotivo: ${info.error}`;
        } catch (e) {}
        alert('Erro ao excluir usuário.' + detail);
      }
    }
  };

  const tabs = [
    { id: 'company', label: 'Empresa', icon: Building2 },
    { id: 'ai', label: 'Integrações & IA', icon: BrainCircuit },
    { id: 'users', label: 'Usuários', icon: UserCircle },
  ];

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-slate-400 hover:text-slate-900 transition-colors font-bold text-sm mb-4"
          >
            <ChevronLeft size={20} />
            Voltar ao Dashboard
          </button>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Configurações</h1>
          <p className="text-slate-500 mt-2 font-medium">Gerencie sua empresa, acessos e IA.</p>
        </div>
        
        <button 
          onClick={handleSaveSettings}
          disabled={isLoading}
          className="px-10 py-4 bg-slate-900 text-white rounded-[24px] font-bold shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-95"
        >
          {isLoading ? <Loader2 size={24} className="animate-spin" /> : <Save size={24} />}
          <span>Salvar Alterações</span>
        </button>
      </header>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Tabs */}
        <aside className="lg:w-72 space-y-2">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center gap-4 p-5 rounded-[24px] transition-all font-bold text-left ${
                  isActive 
                    ? 'bg-sky-500 text-white shadow-xl shadow-sky-500/20' 
                    : 'bg-white text-slate-400 hover:bg-slate-50 border border-slate-100'
                }`}
              >
                <Icon size={24} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Content Area */}
        <main className="flex-1">
          <div className="bg-white rounded-[40px] border border-slate-200 shadow-sm p-8 md:p-12 min-h-[600px]">
            <AnimatePresence mode="wait">
              {activeTab === 'company' && (
                <motion.div
                  key="company"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-12"
                >
                  <section>
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-12 h-12 bg-sky-50 text-sky-500 rounded-2xl flex items-center justify-center">
                        <Building2 size={28} />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-slate-900">Perfil da Empresa</h2>
                        <p className="text-sm text-slate-500">Dados que aparecerão nos laudos oficiais.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="col-span-full">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Logotipo Escaneado</label>
                        <div className="flex items-center gap-8">
                          <div className="w-32 h-32 rounded-[32px] bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative group">
                            {settings.logo ? (
                              <>
                                <img src={settings.logo} className="w-full h-full object-contain p-2" />
                                <button 
                                  onClick={() => setSettings({ ...settings, logo: null })}
                                  className="absolute inset-0 bg-slate-900/60 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                                >
                                  <Trash2 size={24} />
                                </button>
                              </>
                            ) : (
                              <Building2 size={32} className="text-slate-300" />
                            )}
                          </div>
                          <label className="flex flex-col gap-2 cursor-pointer">
                            <span className="flex items-center gap-2 px-6 py-3 bg-slate-100 dark:bg-slate-800 rounded-2xl text-sm font-bold text-slate-700 hover:bg-slate-200 transition-colors">
                              <Upload size={18} />
                              Trocar Logo
                            </span>
                            <span className="text-[10px] text-slate-400">PNG ou JPG até 5MB</span>
                            <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />
                          </label>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Nome da Empresa</label>
                        <div className="relative">
                          <Building2 className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                          <input 
                            type="text"
                            value={settings.name}
                            onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                            className="w-full pl-16 pr-8 py-5 bg-slate-50 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold text-slate-900 placeholder:text-slate-300"
                            placeholder="ARL Elétrica Solução"
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">E-mail Corporativo</label>
                        <div className="relative">
                          <Mail className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                          <input 
                            type="email"
                            value={settings.email}
                            onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                            className="w-full pl-16 pr-8 py-5 bg-slate-50 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold text-slate-900 placeholder:text-slate-300"
                            placeholder="contato@empresa.com"
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Telefone / WhatsApp</label>
                        <div className="relative">
                          <Phone className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                          <input 
                            type="text"
                            value={settings.phone}
                            onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                            className="w-full pl-16 pr-8 py-5 bg-slate-50 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold text-slate-900 placeholder:text-slate-300"
                            placeholder="(11) 99999-9999"
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Website</label>
                        <div className="relative">
                          <Globe className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                          <input 
                            type="text"
                            value={settings.website}
                            onChange={(e) => setSettings({ ...settings, website: e.target.value })}
                            className="w-full pl-16 pr-8 py-5 bg-slate-50 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold text-slate-900 placeholder:text-slate-300"
                            placeholder="www.suaempresa.com.br"
                          />
                        </div>
                      </div>

                      <div className="col-span-full space-y-4 pt-4 border-t border-slate-100">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">Endereço Completo</label>
                        <div className="relative">
                          <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                          <input 
                            type="text"
                            value={settings.address}
                            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                            className="w-full pl-16 pr-8 py-5 bg-slate-50 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold text-slate-900 placeholder:text-slate-300"
                            placeholder="Rua Exemplo, 123 - Cidade, Estado"
                          />
                        </div>
                      </div>
                    </div>
                  </section>
                </motion.div>
              )}

              {activeTab === 'ai' && (
                <motion.div
                  key="ai"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-12"
                >
                  <section>
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-12 h-12 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center">
                        <BrainCircuit size={28} />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-slate-900">Integrações Técnicas</h2>
                        <p className="text-sm text-slate-500">Configurações de API e Segurança do sistema.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-12">
                      {/* AI SECTION */}
                      <div className="space-y-6">
                        <div className="p-8 bg-slate-900 text-white rounded-[32px]">
                          <div className="flex items-start gap-4">
                            <BrainCircuit className="text-sky-400 mt-1 shrink-0" size={24} />
                            <div>
                              <h4 className="font-bold text-lg mb-2">Chave da Google AI Studio</h4>
                              <p className="text-sm text-slate-400 leading-relaxed">
                                O ThermoReport utiliza o modelo Gemini Pro Vision para analisar suas imagens térmicas. Insira sua chave de API aqui para habilitar a análise automática.
                              </p>
                              <a 
                                href="https://aistudio.google.com/app/apikey" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-block mt-4 text-sky-400 font-bold text-sm hover:underline"
                              >
                                Obter chave gratuita no Google AI Studio →
                              </a>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Gemini API Key</label>
                          <div className="relative">
                            <Key className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                            <input 
                              type="password"
                              value={settings.geminiApiKey || ''}
                              onChange={(e) => setSettings({ ...settings, geminiApiKey: e.target.value })}
                              className="w-full pl-16 pr-8 py-5 bg-slate-50 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold text-slate-900 placeholder:text-slate-300"
                              placeholder="Digite ou cole sua chave aqui..."
                            />
                          </div>
                        </div>
                      </div>

                      {/* RECAPTCHA SECTION */}
                      <div className="space-y-6 pt-12 border-t border-slate-100">
                        <div className="p-8 bg-slate-50 border border-slate-200 text-slate-700 rounded-[32px]">
                          <div className="flex items-start gap-4">
                            <Shield className="text-indigo-500 mt-1 shrink-0" size={24} />
                            <div>
                              <h4 className="font-bold text-lg mb-2 text-slate-900">Google reCAPTCHA v2</h4>
                              <p className="text-sm text-slate-500 leading-relaxed">
                                Proteja sua tela de login contra ataques de força bruta usando o reCAPTCHA "Não sou um robô".
                              </p>
                              <a 
                                href="https://www.google.com/recaptcha/admin" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-block mt-4 text-indigo-500 font-bold text-sm hover:underline"
                              >
                                Configurar reCAPTCHA no Console Admin →
                              </a>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest px-2">reCAPTCHA v2 Site Key</label>
                          <div className="relative">
                            <Key className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                            <input 
                              type="text"
                              value={settings.recaptchaSiteKey || ''}
                              onChange={(e) => setSettings({ ...settings, recaptchaSiteKey: e.target.value })}
                              className="w-full pl-16 pr-8 py-5 bg-slate-50 border-2 border-transparent rounded-[24px] focus:bg-white focus:border-indigo-500 outline-none transition-all font-bold text-slate-900 placeholder:text-slate-300"
                              placeholder="Ex: 6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"
                            />
                          </div>
                          <p className="text-[10px] text-slate-400 italic px-2">O ThermoReport utiliza apenas a chave de site para verificação do usuário no carregamento do login.</p>
                        </div>
                      </div>
                    </div>
                  </section>
                </motion.div>
              )}

              {activeTab === 'users' && (
                <motion.div
                  key="users"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-12"
                >
                  <section>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center">
                          <UserCircle size={28} />
                        </div>
                        <div>
                          <h2 className="text-2xl font-bold text-slate-900">Controle de Usuários</h2>
                          <p className="text-sm text-slate-500">Gerencie quem tem acesso ao sistema e permissões.</p>
                        </div>
                      </div>
                      
                      <button 
                        onClick={() => setShowAddUser(true)}
                        className="flex items-center gap-3 px-8 py-4 bg-emerald-500 text-white rounded-[20px] font-bold hover:bg-emerald-600 transition-all shadow-xl shadow-emerald-500/20 active:scale-95 text-sm"
                      >
                        <UserPlus size={18} />
                        <span>Novo Usuário</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {users.map(u => (
                        <div key={u.id} className="p-6 bg-slate-50 border border-slate-100 rounded-[28px] flex items-center justify-between group transition-all hover:bg-white hover:shadow-lg hover:border-slate-200">
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${u.role === 'ADMIN' ? 'bg-slate-900 text-white' : 'bg-white text-slate-400 border border-slate-200'}`}>
                              {u.role === 'ADMIN' ? <Shield size={20} /> : <UserCircle size={20} />}
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-900 uppercase text-xs tracking-wide">{u.name}</h4>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{u.role} • {u.username}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            <button 
                              onClick={() => setEditingUser(u)}
                              className="p-3 text-slate-300 hover:text-sky-500 hover:bg-sky-50 rounded-xl transition-all md:opacity-0 group-hover:opacity-100"
                              title="Editar Usuário"
                            >
                              <Pencil size={20} />
                            </button>
                            <button 
                              onClick={() => handleDeleteUser(u.id)}
                              className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all md:opacity-0 group-hover:opacity-100"
                              title="Excluir Usuário"
                            >
                              <Trash2 size={20} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Add User Modal */}
      <AnimatePresence>
        {showAddUser && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddUser(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-8 md:p-12">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center">
                    <UserPlus size={28} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">Novo Usuário</h3>
                    <p className="text-sm text-slate-500">Crie uma nova conta de acesso.</p>
                  </div>
                </div>

                <form onSubmit={handleCreateUser} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Nome Completo</label>
                    <input 
                      type="text"
                      required
                      value={newUser.name}
                      onChange={e => setNewUser({...newUser, name: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-[20px] focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold"
                      placeholder="Ex: João Silva"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Usuário (E-mail ou ID)</label>
                    <input 
                      type="text"
                      required
                      value={newUser.username}
                      onChange={e => setNewUser({...newUser, username: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-[20px] focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold"
                      placeholder="Ex: joao.silva"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Senha Inicial</label>
                    <input 
                      type="password"
                      required
                      value={newUser.password}
                      onChange={e => setNewUser({...newUser, password: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-[20px] focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold"
                      placeholder="••••••••"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Nível de Acesso</label>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setNewUser({...newUser, role: 'OPERATOR'})}
                        className={`py-4 rounded-[20px] font-bold border-2 transition-all ${newUser.role === 'OPERATOR' ? 'bg-emerald-50 border-emerald-500 text-emerald-600' : 'bg-slate-50 border-transparent text-slate-400'}`}
                      >
                        Operador
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewUser({...newUser, role: 'ADMIN'})}
                        className={`py-4 rounded-[20px] font-bold border-2 transition-all ${newUser.role === 'ADMIN' ? 'bg-slate-900 border-slate-900 text-white shadow-lg shadow-slate-900/20' : 'bg-slate-50 border-transparent text-slate-400'}`}
                      >
                        Admin
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button 
                      type="button"
                      onClick={() => setShowAddUser(false)}
                      className="flex-1 py-4 text-slate-400 font-bold hover:text-slate-900 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit"
                      disabled={isLoading}
                      className="flex-1 py-4 bg-emerald-500 text-white rounded-[20px] font-bold shadow-xl shadow-emerald-500/20 hover:bg-emerald-600 transition-all flex items-center justify-center gap-2"
                    >
                      {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                      Salvar Cadastro
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit User Modal */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setEditingUser(null);
                setEditPassword('');
              }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-8 md:p-12">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 bg-sky-50 text-sky-500 rounded-2xl flex items-center justify-center">
                    <Pencil size={28} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">Editar Usuário</h3>
                    <p className="text-sm text-slate-500">Alterar dados do colaborador.</p>
                  </div>
                </div>

                <form onSubmit={handleUpdateUser} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Nome Completo</label>
                    <input 
                      type="text"
                      required
                      value={editingUser.name}
                      onChange={e => setEditingUser({...editingUser, name: e.target.value})}
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-[20px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold"
                      placeholder="Ex: João Silva"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Usuário (Não alterável)</label>
                    <input 
                      type="text"
                      disabled
                      value={editingUser.username}
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-[20px] outline-none transition-all font-bold opacity-50 cursor-not-allowed"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Nível de Acesso</label>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setEditingUser({...editingUser, role: 'OPERATOR'})}
                        className={`py-4 rounded-[20px] font-bold border-2 transition-all ${editingUser.role === 'OPERATOR' ? 'bg-sky-50 border-sky-500 text-sky-600' : 'bg-slate-50 border-transparent text-slate-400'}`}
                      >
                        Operador
                      </button>
                      <button
                        type="button"
                        disabled={editingUser.id === currentUser?.id}
                        onClick={() => setEditingUser({...editingUser, role: 'ADMIN'})}
                        className={`py-4 rounded-[20px] font-bold border-2 transition-all ${editingUser.role === 'ADMIN' ? 'bg-slate-900 border-slate-900 text-white shadow-lg shadow-slate-900/20' : 'bg-slate-50 border-transparent text-slate-400'} ${editingUser.id === currentUser?.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                        title={editingUser.id === currentUser?.id ? "Você não pode alterar seu próprio nível Administrativo aqui" : ""}
                      >
                        Admin
                      </button>
                    </div>
                    {editingUser.id === currentUser?.id && (
                      <p className="text-[10px] text-slate-400 mt-2 italic px-2">Por segurança, você não pode alterar seu próprio nível de acesso.</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Nova Senha (Opcional)</label>
                    <input 
                      type="password"
                      value={editPassword}
                      onChange={e => setEditPassword(e.target.value)}
                      className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent rounded-[20px] focus:bg-white focus:border-sky-500 outline-none transition-all font-bold"
                      placeholder="Deixe em branco para manter"
                    />
                    {editingUser.id !== currentUser?.id && editPassword && (
                      <p className="text-[10px] text-orange-500 mt-2 italic px-2">
                        Nota: Como administrador, você só pode solicitar a redefinição de senha para outros usuários via e-mail.
                      </p>
                    )}
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button 
                      type="button"
                      onClick={() => {
                        setEditingUser(null);
                        setEditPassword('');
                      }}
                      className="flex-1 py-4 text-slate-400 font-bold hover:text-slate-900 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit"
                      disabled={isLoading}
                      className="flex-1 py-4 bg-sky-500 text-white rounded-[20px] font-bold shadow-xl shadow-sky-500/20 hover:bg-sky-600 transition-all flex items-center justify-center gap-2"
                    >
                      {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                      Atualizar
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
