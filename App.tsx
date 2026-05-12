
import React, { useState, useEffect, useRef } from 'react';
import { PlusCircle, FileText, Users, ArrowRight, Trash2, Settings, Phone, Mail, MapPin, User as UserIcon, Building2, Briefcase, History, CheckCircle, RefreshCcw, Database, ArrowLeft, AlertTriangle, Globe, Image as ImageIcon, Save, Upload, Download, RotateCcw, ShieldCheck, Cloud, CloudRain, Info, HelpCircle, ExternalLink, Copy, Lock, LogOut, Key, Bot, Edit2, CloudDownload } from 'lucide-react';
import ReCAPTCHA from 'react-google-recaptcha';
import { AppView, Client, Report, InspectionItem, Severity, Technician, CompanySettings, User } from './types';
import { InspectionItemForm } from './components/InspectionItemForm';
import { ReportView } from './components/ReportView';
import { SignatureCanvas } from './components/SignatureCanvas';
import { ClientManager } from './components/ClientManager';
import { TechnicianManager } from './components/TechnicianManager';
import { ReportHistory } from './components/ReportHistory';
import { getClients, getTechnicians, saveReport, loadDemoData, clearAllData, getCompanySettings, saveCompanySettings, exportAllData, importData, saveAutoBackup, getLastAutoBackupDate, restoreFromAutoBackup, getUsers, saveUser, deleteUser, getUserById, testConnection } from './services/storageService';
import { initGoogleDrive, requestDriveAccess, uploadToDrive, isDriveAuthenticated, listFilesFromDrive, downloadFromDrive, DriveFile } from './services/googleDriveService';
import { login, subscribeToAuth, logout as authLogout } from './services/authService';

const getErrorMessage = (error: unknown): string => {
    if (error instanceof Error) return error.message;
    if (typeof error === 'object' && error !== null && 'message' in error) return String((error as any).message);
    return String(error);
};

const App: React.FC = () => {
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  // reCAPTCHA State
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const recaptchaRef = useRef<ReCAPTCHA>(null);

  // App State
  const [view, setView] = useState<AppView>('LOGIN'); // Default to login
  const [isLoading, setIsLoading] = useState(false);
  const [isFirstRun, setIsFirstRun] = useState(false);
  
  // Data for Selects
  const [availableClients, setAvailableClients] = useState<Client[]>([]);
  const [availableTechs, setAvailableTechs] = useState<Technician[]>([]);
  
  // Company Settings
  const [companySettings, setCompanySettings] = useState<CompanySettings | null>(null);

  // Drive State
  const [isDriveConnected, setIsDriveConnected] = useState(false);
  const [driveStatus, setDriveStatus] = useState<string>('Desconectado');
  const [showDriveHelp, setShowDriveHelp] = useState(false);
  const [cloudBackups, setCloudBackups] = useState<DriveFile[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [showCloudRestoreModal, setShowCloudRestoreModal] = useState(false);

  // Report State
  const [currentReportId, setCurrentReportId] = useState('');
  const [client, setClient] = useState<Client>({
    id: '', name: '', contactPerson: '', email: '', phone: '', address: ''
  });
  const [technician, setTechnician] = useState(''); // Name string
  const [technicianId, setTechnicianId] = useState(''); // ID reference
  const [technicianSignature, setTechnicianSignature] = useState<string | null>(null);
  const [summary, setSummary] = useState('');
  const [items, setItems] = useState<InspectionItem[]>([]);
  const [showItemForm, setShowItemForm] = useState(false);
  const [reportDate, setReportDate] = useState(new Date().toISOString());

  // Viewer State
  const [viewingReport, setViewingReport] = useState<Report | null>(null);

  // Backup State
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Settings: User Management State
  const [usersList, setUsersList] = useState<User[]>([]);
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [newUser, setNewUser] = useState<Partial<User>>({ name: '', username: '', password: '', role: 'OPERATOR' });

  // Initial Load of data
  useEffect(() => {
    // Test Firebase connection
    testConnection();

    // Auth Subscription
    const unsubscribe = subscribeToAuth((user) => {
        if (user) {
            setCurrentUser(user);
            if (view === 'LOGIN') setView('DASHBOARD');
        } else {
            setCurrentUser(null);
            setView('LOGIN');
            // Reset ReCAPTCHA on logout/view change to login
            recaptchaRef.current?.reset();
            setRecaptchaToken(null);
        }
    });

    const initData = async () => {
        setIsLoading(true);
        try {
            const users = await getUsers();
            if (users.length === 0) {
                setIsFirstRun(true);
            }

            const settings = await getCompanySettings();
            setCompanySettings(settings);
            setLastBackupDate(getLastAutoBackupDate());
            
            if (view === 'NEW_REPORT') {
                const [clients, techs] = await Promise.all([getClients(), getTechnicians()]);
                setAvailableClients(clients);
                setAvailableTechs(techs);
            }

            // Try to init Drive if keys exist
            if (settings?.googleDriveClientId && settings?.googleDriveApiKey) {
                initGoogleDrive(settings.googleDriveClientId, settings.googleDriveApiKey, () => {
                     // Init complete
                });
                if (isDriveAuthenticated()) {
                     setIsDriveConnected(true);
                     setDriveStatus('Conectado');
                }
            }
        } finally {
            setIsLoading(false);
        }
    };

    initData();

    return () => unsubscribe();
  }, [view]);

  // Settings State for Form
  const [tempCompanySettings, setTempCompanySettings] = useState<CompanySettings>({
      name: '', logo: null, address: '', phone: '', email: '', website: '',
      googleDriveClientId: '', googleDriveApiKey: '', googleDriveAutoBackup: false,
      geminiApiKey: '', recaptchaSiteKey: ''
  });
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Auth Handlers
  const handleLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      
      // reCAPTCHA Verification
      if (!recaptchaToken) {
          setLoginError('Por favor, complete a verificação de segurança (reCAPTCHA).');
          return;
      }

      setIsLoading(true);
      try {
          const user = await login(loginUsername, loginPassword);
          if (user) {
              setCurrentUser(user);
              setView('DASHBOARD');
              setLoginError('');
          } else {
              setLoginError('Usuário ou senha inválidos.');
              recaptchaRef.current?.reset();
              setRecaptchaToken(null);
          }
      } catch (err) {
          setLoginError(getErrorMessage(err));
          recaptchaRef.current?.reset();
          setRecaptchaToken(null);
      } finally {
          setIsLoading(false);
      }
  };

  const handleLogout = async () => {
      await authLogout();
      setCurrentUser(null);
      setView('LOGIN');
      setLoginUsername('');
      setLoginPassword('');
      recaptchaRef.current?.reset();
      setRecaptchaToken(null);
      
      // Re-check if we need bootstrap
      const users = await getUsers();
      setIsFirstRun(users.length === 0);
  };

  const handleBootstrapAdmin = async () => {
      if (!loginUsername || !loginPassword || loginPassword.length < 10) {
          alert("Por favor, preencha usuário e uma senha de no mínimo 10 caracteres.");
          return;
      }
      
      if (!recaptchaToken) {
          alert("Por favor, complete o reCAPTCHA.");
          return;
      }

      setIsLoading(true);
      try {
          // In Firebase, we just save to the users collection. 
          // The authService login will handle creation if it doesn't exist (conceptually) 
          // but actually we need to 'saveUser' so the DB has the record.
          const newUser: User = {
              id: 'admin-' + Date.now(),
              name: 'Administrador Inicial',
              username: loginUsername,
              password: loginPassword,
              role: 'ADMIN'
          };
          await saveUser(newUser);
          setIsFirstRun(false);
          alert("Administrador inicial criado! Agora você pode fazer login.");
          recaptchaRef.current?.reset();
          setRecaptchaToken(null);
      } catch (err) {
          alert(getErrorMessage(err));
      } finally {
          setIsLoading(false);
      }
  };

  // Helper to reset form
  const startNewReport = () => {
    setCurrentReportId(`REL-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000)}`);
    setReportDate(new Date().toISOString());
    setClient({ id: Date.now().toString(), name: '', contactPerson: '', email: '', phone: '', address: '' });
    setTechnician('');
    setTechnicianId('');
    setTechnicianSignature(null);
    setSummary('');
    setItems([]);
    setView('NEW_REPORT');
  };

  const handleSelectClient = (clientId: string) => {
    const selected = availableClients.find(c => c.id === clientId);
    if (selected) {
        setClient(selected);
    }
  };

  const handleSelectTech = (techId: string) => {
      setTechnicianId(techId);
      const selectedTech = availableTechs.find(t => t.id === techId);
      
      if (selectedTech) {
          setTechnician(selectedTech.name);
          // Auto-load signature if available
          if (selectedTech.signature) {
              setTechnicianSignature(selectedTech.signature);
          } else {
              setTechnicianSignature(null);
          }
      }
  };

  const handleAddItem = (item: InspectionItem) => {
    setItems([...items, item]);
    setShowItemForm(false);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const handleDriveBackup = async () => {
      try {
          // Force authentication check
          if (!isDriveAuthenticated()) {
              await requestDriveAccess();
              setIsDriveConnected(true);
          }
          setDriveStatus('Enviando Backup...');
          const data = await exportAllData();
          const fileName = `backup_arletrica_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
          
          await uploadToDrive(fileName, data);
          setDriveStatus('Backup Concluído!');
          
          setTimeout(() => setDriveStatus('Conectado'), 3000);
      } catch (error: any) {
          console.error(error);
          setDriveStatus('Erro no Backup');
          alert(`Falha ao enviar para o Google Drive: ${getErrorMessage(error)}`);
      }
  };

  const handleOpenCloudRestore = async () => {
      try {
          setIsLoadingCloud(true);
          // Force authentication check
          if (!isDriveAuthenticated()) {
              await requestDriveAccess();
              setIsDriveConnected(true);
          }
          
          const files = await listFilesFromDrive();
          setCloudBackups(files);
          setShowCloudRestoreModal(true);
      } catch (error: any) {
          console.error(error);
          alert(`Erro ao listar backups: ${getErrorMessage(error)}`);
      } finally {
          setIsLoadingCloud(false);
      }
  }

  const handleRestoreFromCloudFile = async (fileId: string) => {
      if (!confirm("Isso irá substituir todos os dados locais pelos dados do backup selecionado. Deseja continuar?")) return;
      
      try {
          setIsLoadingCloud(true);
          const jsonContent = await downloadFromDrive(fileId);
          if (await importData(jsonContent)) {
              alert("Dados restaurados da nuvem com sucesso!");
              const settings = await getCompanySettings();
              setCompanySettings(settings);
              setLastBackupDate(getLastAutoBackupDate());
              setShowCloudRestoreModal(false);
          } else {
              alert("Erro ao importar: Arquivo inválido ou corrompido.");
          }
      } catch (error: any) {
          console.error(error);
          alert(`Erro ao restaurar: ${getErrorMessage(error)}`);
      } finally {
          setIsLoadingCloud(false);
      }
  }

  const handleFinishReport = async () => {
    // Robust validation
    const errors = [];
    if (!client.name || client.name.trim() === '') errors.push("- Nome do Cliente/Empresa");
    if (items.length === 0) errors.push("- Pelo menos 1 Ponto de Inspeção");
    
    if (errors.length > 0) {
      alert(`Para finalizar o relatório, preencha:\n\n${errors.join('\n')}`);
      return;
    }

    const finalReport: Report = {
        id: currentReportId,
        date: reportDate,
        client,
        technician: technician || 'Técnico Não Identificado',
        technicianSignature: technicianSignature,
        items,
        summary: summary || `Relatório contendo ${items.length} anomalias identificadas.`
    };
    
    try {
        await saveReport(finalReport);
        // Trigger local auto backup
        saveAutoBackup();
        
        // Trigger Cloud Backup if enabled
        if (companySettings?.googleDriveAutoBackup) {
            handleDriveBackup(); // Fire and forget (don't await to block UI)
        }

        setViewingReport(finalReport);
        setView('REPORT_VIEW');
    } catch (e) {
        console.error(e);
        alert('Erro ao salvar relatório. Tente novamente.');
    }
  };

  const handleViewHistoryReport = (report: Report) => {
      setViewingReport(report);
      setView('REPORT_VIEW');
  }

  // Backup Handlers
  const handleExportData = async () => {
      const jsonString = await exportAllData();
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `backup_arletrica_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  }

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setIsLoading(true);

      const reader = new FileReader();
      reader.onload = async (event) => {
          try {
              const content = event.target?.result as string;
              if (await importData(content)) {
                  alert("Dados restaurados com sucesso!");
                  const settings = await getCompanySettings();
                  setCompanySettings(settings);
                  setLastBackupDate(getLastAutoBackupDate());
                  setView('DASHBOARD');
              } else {
                  alert("Erro ao importar: Arquivo inválido ou corrompido.");
              }
          } catch (error) {
              alert(`Erro ao ler o arquivo: ${getErrorMessage(error)}`);
          } finally {
              setIsLoading(false);
          }
      };
      reader.readAsText(file);
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const handleRestoreAutoBackup = async () => {
      if (window.confirm("Isso reverterá os dados para o último ponto de salvamento automático. Dados recentes não salvos podem ser perdidos. Continuar?")) {
          if (await restoreFromAutoBackup()) {
              alert("Sistema restaurado para o backup automático mais recente.");
              const settings = await getCompanySettings();
              setCompanySettings(settings);
              setView('DASHBOARD');
          } else {
              alert("Não foi possível encontrar um backup automático válido.");
          }
      }
  }

  // Settings Handlers
  const initSettingsForm = async () => {
      if (companySettings) {
          setTempCompanySettings({
              ...companySettings,
              // ensure we default to empty strings to avoid uncontrolled input warnings
              geminiApiKey: companySettings.geminiApiKey || '',
              recaptchaSiteKey: companySettings.recaptchaSiteKey || ''
          });
      }
      setLastBackupDate(getLastAutoBackupDate());
      setUsersList(await getUsers());
  }

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onloadend = () => {
          setTempCompanySettings(prev => ({ ...prev, logo: reader.result as string }));
      };
      reader.readAsDataURL(file);
  }

  const saveSettings = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);
      try {
          await saveCompanySettings(tempCompanySettings);
          setCompanySettings(tempCompanySettings);
          
          // Re-init drive if keys changed
          if (tempCompanySettings.googleDriveClientId && tempCompanySettings.googleDriveApiKey) {
               initGoogleDrive(tempCompanySettings.googleDriveClientId, tempCompanySettings.googleDriveApiKey, () => {
                   console.log("Drive initialized after save settings");
               });
          }
          
          alert("Configurações salvas com sucesso!");
      } finally {
          setIsLoading(false);
      }
  }

  const handleConnectGoogle = async () => {
      // Check if user has unsaved changes that might affect connection
      if (!companySettings?.googleDriveClientId) {
          alert("Por favor, preencha o Client ID e API Key e clique em 'Salvar Empresa' antes de conectar.");
          return;
      }
      
      try {
          await requestDriveAccess();
          setIsDriveConnected(true);
          setDriveStatus('Conectado');
          alert("Conectado ao Google Drive com sucesso!");
      } catch (e: any) {
          console.error(e);
          alert(`Falha ao conectar: ${getErrorMessage(e)}`);
      }
  }

  // User Management Handlers
  const handleEditUser = async (user: User) => {
      setEditingUserId(user.id);
      const userData = await getUserById(user.id);
      setNewUser({
          name: user.name,
          username: user.username,
          role: user.role,
          password: '' // Don't show current password, allow overwrite, if empty ignore
      });
      setShowUserForm(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);
      try {
          // If editing
          if (editingUserId) {
              const existingUser = await getUserById(editingUserId);
              if (!existingUser) throw new Error("Usuário não encontrado.");

              let finalPassword = existingUser.password;
              
              // Only update password if user typed something
              if (newUser.password && newUser.password.trim() !== '') {
                  if (newUser.password.length < 10) {
                      alert("A senha deve conter no mínimo 10 caracteres/algarismos.");
                      return;
                  }
                  finalPassword = newUser.password;
              }

              await saveUser({
                  id: existingUser.id,
                  username: newUser.username || existingUser.username,
                  name: newUser.name || existingUser.name,
                  role: (newUser.role as 'ADMIN' | 'OPERATOR') || existingUser.role,
                  password: finalPassword
              });
              alert("Usuário atualizado com sucesso!");

          } else {
              // Creating new
              if (!newUser.username || !newUser.password || !newUser.name) return;

              if (newUser.password.length < 10) {
                  alert("A senha deve conter no mínimo 10 caracteres/algarismos.");
                  return;
              }
              
              await saveUser({
                  id: Date.now().toString(),
                  username: newUser.username,
                  password: newUser.password,
                  name: newUser.name,
                  role: newUser.role as 'ADMIN' | 'OPERATOR' || 'OPERATOR'
              });
              alert("Usuário criado com sucesso!");
          }
          
          setUsersList(await getUsers());
          setShowUserForm(false);
          setEditingUserId(null);
          setNewUser({ name: '', username: '', password: '', role: 'OPERATOR' });
      } catch (err: any) {
          alert(getErrorMessage(err));
      } finally {
          setIsLoading(false);
      }
  }

  const handleDeleteUser = async (id: string) => {
      if (confirm("Tem certeza que deseja remover este usuário?")) {
          setIsLoading(true);
          try {
              await deleteUser(id);
              // Force refresh the list from storage
              const updatedList = await getUsers();
              setUsersList(updatedList);
          } catch (err: any) {
              alert(getErrorMessage(err));
          } finally {
              setIsLoading(false);
          }
      }
  }

  const handleCancelUserForm = () => {
      setShowUserForm(false);
      setEditingUserId(null);
      setNewUser({ name: '', username: '', password: '', role: 'OPERATOR' });
  }

  // --- RENDERERS ---

  if (view === 'LOGIN' || !currentUser) {
      return (
          <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-md relative overflow-hidden">
                  {isLoading && (
                      <div className="absolute inset-0 bg-white/70 z-10 flex items-center justify-center">
                          <RefreshCcw className="animate-spin text-accent" size={32} />
                      </div>
                  )}
                  <div className="flex justify-center mb-6">
                      <img src="https://orderservice.srv.br/logo.png" alt="Logo" className="h-16 w-auto" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800 text-center mb-1">ARL ELETRICA Solução</h2>
                  <p className="text-slate-500 text-center mb-8 text-sm">Faça login para acessar o sistema</p>

                  <form onSubmit={handleLogin} className="space-y-4">
                      {loginError && (
                          <div className="bg-red-50 text-red-600 p-3 rounded text-sm flex items-center gap-2">
                              <AlertTriangle size={16} /> {loginError}
                          </div>
                      )}
                      <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Usuário</label>
                          <div className="relative">
                              <UserIcon className="absolute left-3 top-3 text-slate-400" size={18} />
                              <input 
                                type="text" 
                                className="w-full pl-10 pr-4 py-2 border rounded focus:outline-none focus:border-accent"
                                placeholder="admin"
                                value={loginUsername}
                                onChange={e => setLoginUsername(e.target.value)}
                              />
                          </div>
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Senha</label>
                          <div className="relative">
                              <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
                              <input 
                                type="password" 
                                className="w-full pl-10 pr-4 py-2 border rounded focus:outline-none focus:border-accent"
                                placeholder="admin123456"
                                value={loginPassword}
                                onChange={e => setLoginPassword(e.target.value)}
                              />
                          </div>
                      </div>

                      {/* Security reCAPTCHA Verification */}
                      <div className="flex flex-col items-center my-4 overflow-hidden rounded-lg border-2 border-slate-100 p-2 bg-slate-50 min-h-[100px] transition-all">
                        {(companySettings !== null || isFirstRun) && (
                          <>
                            <ReCAPTCHA
                              key={((companySettings?.recaptchaSiteKey?.trim()) || "6Lc-F-csAAAAAFQVYPzEZP7XeOjcEFYXfeZEstil")}
                              ref={recaptchaRef}
                              sitekey={((companySettings?.recaptchaSiteKey?.trim()) || "6Lc-F-csAAAAAFQVYPzEZP7XeOjcEFYXfeZEstil")}
                              onChange={(token) => setRecaptchaToken(token)}
                              hl="pt-BR"
                              size="normal"
                              theme="light"
                            />
                            {(!companySettings?.recaptchaSiteKey?.trim() || companySettings?.recaptchaSiteKey?.trim() === "6Lc-F-csAAAAAFQVYPzEZP7XeOjcEFYXfeZEstil") && (
                              <div className="mt-1 flex items-center gap-1.5 animate-pulse">
                                <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                                <span className="text-[10px] text-amber-700 font-bold uppercase tracking-wider">
                                  Modo de Teste reCAPTCHA
                                </span>
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {isFirstRun ? (
                          <div className="space-y-4 pt-2">
                               <div className="bg-amber-50 border border-amber-200 p-3 rounded text-xs text-amber-800 flex gap-2">
                                  <Info size={16} className="shrink-0" />
                                  <span>O banco de dados está vazio. Use usuário <strong>admin</strong> e senha <strong>admin123456</strong> para o primeiro acesso.</span>
                               </div>
                               <button 
                                  type="submit"
                                  className="w-full bg-accent text-white py-3 rounded font-bold hover:bg-sky-600 transition-colors shadow-lg mt-2 flex items-center justify-center gap-2"
                               >
                                  <ShieldCheck size={18} /> Entrar (Seeding Inicial)
                               </button>
                          </div>
                      ) : (
                          <button 
                              type="submit" 
                              className="w-full bg-accent text-white py-3 rounded font-bold hover:bg-sky-600 transition-colors shadow-lg mt-2 flex items-center justify-center gap-2"
                          >
                              {isLoading ? <RefreshCcw className="animate-spin" size={18} /> : <ShieldCheck size={18} />} Acessar Sistema
                          </button>
                      )}
                  </form>
              </div>
          </div>
      );
  }

  if (view === 'REPORT_VIEW' && viewingReport) {
    return <ReportView report={viewingReport} companySettings={companySettings} onBack={() => setView('DASHBOARD')} />;
  }

  if (view === 'CLIENTS') {
      return (
          <div className="min-h-screen bg-slate-100 p-4 md:p-8">
              <div className="max-w-6xl mx-auto">
                 <ClientManager onBack={() => setView('DASHBOARD')} />
              </div>
          </div>
      )
  }

  if (view === 'TECHNICIANS') {
    return (
        <div className="min-h-screen bg-slate-100 p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
               <TechnicianManager onBack={() => setView('DASHBOARD')} />
            </div>
        </div>
    )
  }

  if (view === 'HISTORY') {
    return (
        <div className="min-h-screen bg-slate-100 p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
               <ReportHistory onBack={() => setView('DASHBOARD')} onViewReport={handleViewHistoryReport} />
            </div>
        </div>
    )
  }

  if (view === 'SETTINGS') {
      // Initialize form state on first render of this view
      if (!tempCompanySettings.name && companySettings) {
          initSettingsForm();
      }

      return (
        <div className="min-h-screen bg-slate-100 p-4 md:p-8">
            {/* Modal for Cloud Restore */}
            {showCloudRestoreModal && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col animate-fade-in">
                        <div className="p-4 border-b flex justify-between items-center bg-slate-50 rounded-t-lg">
                            <h3 className="font-bold text-lg flex items-center gap-2">
                                <CloudDownload size={20} className="text-blue-600" />
                                Restaurar da Nuvem (Google Drive)
                            </h3>
                            <button onClick={() => setShowCloudRestoreModal(false)} className="p-2 hover:bg-slate-200 rounded-full">
                                <RotateCcw size={20} className="rotate-45" /> {/* Use icon as close X */}
                            </button>
                        </div>
                        
                        <div className="p-4 overflow-y-auto flex-1">
                            {isLoadingCloud && (
                                <div className="flex flex-col items-center justify-center py-10">
                                    <RefreshCcw className="animate-spin text-blue-500 mb-2" size={32} />
                                    <p className="text-slate-500">Processando...</p>
                                </div>
                            )}

                            {!isLoadingCloud && cloudBackups.length === 0 && (
                                <div className="text-center py-10 text-slate-500">
                                    <p>Nenhum backup encontrado no Google Drive.</p>
                                    <p className="text-xs mt-1">(Verifique se você já realizou um backup através deste aplicativo)</p>
                                </div>
                            )}

                            {!isLoadingCloud && cloudBackups.length > 0 && (
                                <div className="space-y-2">
                                    <p className="text-sm text-slate-500 mb-2">Selecione um arquivo para restaurar:</p>
                                    {cloudBackups.map(file => (
                                        <button 
                                            key={file.id}
                                            onClick={() => handleRestoreFromCloudFile(file.id)}
                                            className="w-full flex justify-between items-center p-3 border rounded hover:bg-blue-50 hover:border-blue-300 transition-colors text-left group"
                                        >
                                            <div>
                                                <p className="font-bold text-slate-800 text-sm group-hover:text-blue-700">{file.name}</p>
                                                <p className="text-xs text-slate-500">
                                                    {new Date(file.createdTime).toLocaleString()}
                                                </p>
                                            </div>
                                            <Download size={18} className="text-slate-300 group-hover:text-blue-600" />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="p-4 border-t bg-slate-50 rounded-b-lg flex justify-end">
                            <button 
                                onClick={() => setShowCloudRestoreModal(false)}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="max-w-3xl mx-auto">
                <div className="flex items-center gap-4 mb-8">
                    <button onClick={() => setView('DASHBOARD')} className="p-2 hover:bg-slate-200 rounded-full">
                        <ArrowLeft size={24} />
                    </button>
                    <h2 className="text-2xl font-bold text-slate-800">Configurações</h2>
                </div>

                <div className="bg-white rounded-lg shadow overflow-hidden space-y-8 p-6 mb-8">
                    <div className="border-b border-slate-100 pb-4">
                        <h3 className="font-bold text-lg mb-2 flex items-center gap-2 text-slate-800">
                            <Building2 size={20} className="text-accent" />
                            Dados da Sua Empresa
                        </h3>
                        <p className="text-slate-500 text-sm">
                            Estas informações aparecerão no cabeçalho dos seus relatórios.
                        </p>
                    </div>

                    <form onSubmit={saveSettings} className="space-y-6">
                        {/* Logo Upload */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Logotipo da Empresa</label>
                            <div className="flex items-center gap-6">
                                <div 
                                    onClick={() => logoInputRef.current?.click()}
                                    className="h-24 w-24 border-2 border-dashed border-slate-300 rounded-lg flex items-center justify-center cursor-pointer hover:bg-slate-50 hover:border-accent overflow-hidden bg-slate-50 relative group"
                                >
                                    {tempCompanySettings.logo ? (
                                        <img src={tempCompanySettings.logo} alt="Logo" className="w-full h-full object-contain" />
                                    ) : (
                                        <ImageIcon className="text-slate-400" />
                                    )}
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Upload className="text-white" size={20} />
                                    </div>
                                </div>
                                <div className="text-sm text-slate-500">
                                    <p>Clique para carregar seu logo.</p>
                                    <p className="text-xs">Recomendado: PNG ou JPG com fundo transparente.</p>
                                    {tempCompanySettings.logo && (
                                        <button 
                                            type="button"
                                            onClick={() => setTempCompanySettings(prev => ({...prev, logo: null}))}
                                            className="text-red-500 text-xs mt-2 hover:underline"
                                        >
                                            Remover Logo
                                        </button>
                                    )}
                                </div>
                                <input 
                                    type="file" 
                                    ref={logoInputRef} 
                                    className="hidden" 
                                    accept="image/*"
                                    onChange={handleLogoUpload}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-bold text-slate-700 mb-1">Nome da Empresa</label>
                                <input 
                                    type="text" 
                                    value={tempCompanySettings.name}
                                    onChange={e => setTempCompanySettings({...tempCompanySettings, name: e.target.value})}
                                    className="w-full border p-2 rounded focus:outline-none focus:border-accent"
                                    placeholder="Ex: TermoTech Soluções"
                                />
                            </div>
                            
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-slate-700 mb-1">Endereço</label>
                                <div className="relative">
                                    <MapPin size={16} className="absolute left-3 top-3 text-slate-400" />
                                    <input 
                                        type="text" 
                                        value={tempCompanySettings.address}
                                        onChange={e => setTempCompanySettings({...tempCompanySettings, address: e.target.value})}
                                        className="w-full border p-2 pl-9 rounded focus:outline-none focus:border-accent"
                                        placeholder="Endereço comercial completo"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
                                <div className="relative">
                                    <Phone size={16} className="absolute left-3 top-3 text-slate-400" />
                                    <input 
                                        type="text" 
                                        value={tempCompanySettings.phone}
                                        onChange={e => setTempCompanySettings({...tempCompanySettings, phone: e.target.value})}
                                        className="w-full border p-2 pl-9 rounded focus:outline-none focus:border-accent"
                                        placeholder="(00) 0000-0000"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                <div className="relative">
                                    <Mail size={16} className="absolute left-3 top-3 text-slate-400" />
                                    <input 
                                        type="text" 
                                        value={tempCompanySettings.email}
                                        onChange={e => setTempCompanySettings({...tempCompanySettings, email: e.target.value})}
                                        className="w-full border p-2 pl-9 rounded focus:outline-none focus:border-accent"
                                        placeholder="contato@empresa.com"
                                    />
                                </div>
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-slate-700 mb-1">Website</label>
                                <div className="relative">
                                    <Globe size={16} className="absolute left-3 top-3 text-slate-400" />
                                    <input 
                                        type="text" 
                                        value={tempCompanySettings.website}
                                        onChange={e => setTempCompanySettings({...tempCompanySettings, website: e.target.value})}
                                        className="w-full border p-2 pl-9 rounded focus:outline-none focus:border-accent"
                                        placeholder="www.suaempresa.com.br"
                                    />
                                </div>
                            </div>
                        </div>

                         {/* AI Integration Section */}
                        <div className="pt-8 border-t border-slate-100">
                             <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-slate-800">
                                <Bot size={20} className="text-indigo-600" />
                                Inteligência Artificial (Gemini)
                            </h3>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-slate-700 mb-1">Chave de API do Gemini (AI Studio)</label>
                                <input 
                                    type="text" 
                                    value={tempCompanySettings.geminiApiKey || ''}
                                    onChange={e => setTempCompanySettings({...tempCompanySettings, geminiApiKey: e.target.value})}
                                    className="w-full border p-2 rounded focus:outline-none focus:border-accent font-mono text-sm"
                                    placeholder="AIzaSy..."
                                />
                                <p className="text-xs text-slate-500 mt-1">
                                    Necessário para a análise automática de imagens térmicas em hospedagens que não suportam variáveis de ambiente (como Hostinger). 
                                    <a href="https://aistudio.google.com/app/apikey" target="_blank" className="text-accent underline ml-1 inline-flex items-center">Obter chave aqui <ExternalLink size={10} className="ml-0.5" /></a>.
                                </p>
                            </div>

                            <div className="mt-4">
                                <label className="block text-sm font-medium text-slate-700 mb-1 flex justify-between items-center">
                                    Chave do Site reCAPTCHA v2
                                    <button 
                                        type="button"
                                        onClick={() => setTempCompanySettings({...tempCompanySettings, recaptchaSiteKey: '6Lc-F-csAAAAAFQVYPzEZP7XeOjcEFYXfeZEstil'})}
                                        className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-0.5 rounded transition-colors"
                                    >
                                        Usar Chave de Teste Padrão
                                    </button>
                                </label>
                                <input 
                                    type="text" 
                                    value={tempCompanySettings.recaptchaSiteKey || ''}
                                    onChange={e => setTempCompanySettings({...tempCompanySettings, recaptchaSiteKey: e.target.value})}
                                    className="w-full border p-2 rounded focus:outline-none focus:border-accent font-mono text-sm"
                                    placeholder="6LeIxAcTAAAAAJcZvrqyHh71UMIEGNQ_MXjiZKhI"
                                />
                                <p className="text-xs text-slate-500 mt-1">
                                    Esta chave é usada para a verificação de segurança no login. Se deixada em branco, será usada a chave de teste padrão do Google.
                                </p>
                            </div>
                        </div>

                        {/* Google Drive Integration Section */}
                        <div className="pt-8 border-t border-slate-100">
                             <div className="flex items-center justify-between mb-4">
                                <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800">
                                    <Cloud size={20} className="text-blue-500" />
                                    Integração Google Drive
                                </h3>
                                <button 
                                    type="button"
                                    onClick={() => setShowDriveHelp(!showDriveHelp)}
                                    className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-bold flex items-center hover:bg-blue-100"
                                >
                                    <HelpCircle size={14} className="mr-1" />
                                    {showDriveHelp ? 'Ocultar Guia' : 'Como Configurar?'}
                                </button>
                             </div>

                             {showDriveHelp && (
                                 <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6 text-sm text-slate-700 space-y-3 animate-fade-in">
                                     <h4 className="font-bold border-b pb-2 mb-2">Procedimento de Configuração:</h4>
                                     <ol className="list-decimal list-inside space-y-2">
                                         <li>Acesse o <a href="https://console.cloud.google.com/" target="_blank" className="text-blue-600 underline font-bold inline-flex items-center">Google Cloud Console <ExternalLink size={10} className="ml-0.5"/></a>.</li>
                                         <li>Crie um <strong>Novo Projeto</strong>. Vá em <strong>APIs e Serviços &gt; Biblioteca</strong> e ative a <strong>Google Drive API</strong>.</li>
                                         <li>Vá em <strong>Tela de permissão OAuth</strong>, selecione "Externo" (ou Interno se tiver GSuite), preencha os dados e salve. Adicione seu email em usuários de teste se o app não for verificado.</li>
                                         <li>Vá em <strong>Credenciais</strong> e clique em <strong>Criar Credenciais &gt; ID do cliente OAuth</strong>:
                                            <ul className="list-disc list-inside ml-4 mt-1 text-slate-600">
                                                <li>Tipo de Aplicativo: <strong>Aplicação Web</strong>.</li>
                                                <li><strong>Origens JavaScript autorizadas:</strong> Adicione EXATAMENTE a URL que você vê no navegador agora (ex: <code>https://meu-projeto.stackblitz.io</code>). Sem a barra no final.</li>
                                                <li><strong>URIs de redirecionamento:</strong> Adicione a mesma URL.</li>
                                                <li>Clique em criar e copie o <strong>ID do Cliente</strong>.</li>
                                            </ul>
                                         </li>
                                         <li>Crie também uma <strong>Chave de API</strong> em Credenciais.</li>
                                     </ol>
                                     <div className="bg-yellow-50 p-3 rounded border border-yellow-200 text-xs text-yellow-800 mt-2">
                                         <strong>Erro Comum:</strong> "Origin mismatch" significa que a URL em "Origens JavaScript" no Google Console não bate exatamente com a URL do site.
                                     </div>
                                 </div>
                             )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Google Client ID</label>
                                    <input 
                                        type="text" 
                                        value={tempCompanySettings.googleDriveClientId || ''}
                                        onChange={e => setTempCompanySettings({...tempCompanySettings, googleDriveClientId: e.target.value})}
                                        className="w-full border p-2 rounded text-sm font-mono"
                                        placeholder="ex: 12345...apps.googleusercontent.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Google API Key</label>
                                    <input 
                                        type="text" 
                                        value={tempCompanySettings.googleDriveApiKey || ''}
                                        onChange={e => setTempCompanySettings({...tempCompanySettings, googleDriveApiKey: e.target.value})}
                                        className="w-full border p-2 rounded text-sm font-mono"
                                        placeholder="ex: AIzaSy..."
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col md:flex-row items-center gap-4 bg-slate-50 p-4 rounded border border-slate-200">
                                <div className="flex-1">
                                    <p className="font-bold text-slate-800">Status da Conexão: <span className={isDriveAuthenticated() ? 'text-green-600' : 'text-slate-500'}>{driveStatus}</span></p>
                                    <label className="flex items-center mt-2 cursor-pointer">
                                        <input 
                                            type="checkbox" 
                                            checked={tempCompanySettings.googleDriveAutoBackup || false}
                                            onChange={e => setTempCompanySettings({...tempCompanySettings, googleDriveAutoBackup: e.target.checked})}
                                            className="mr-2 h-4 w-4"
                                            disabled={!isDriveAuthenticated()}
                                        />
                                        <span className={`text-sm ${!isDriveAuthenticated() ? 'text-slate-400' : 'text-slate-700'}`}>
                                            Ativar Backup Automático ao Salvar Relatório
                                        </span>
                                    </label>
                                </div>
                                <div>
                                    <button 
                                        type="button"
                                        onClick={handleConnectGoogle}
                                        disabled={!tempCompanySettings.googleDriveClientId}
                                        className={`px-4 py-2 rounded text-white font-bold flex items-center gap-2 ${isDriveConnected ? 'bg-green-600' : 'bg-blue-600 hover:bg-blue-700'}`}
                                    >
                                        <Cloud size={18} />
                                        {isDriveConnected ? 'Drive Conectado' : 'Conectar Google Drive'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end pt-4 border-t border-slate-100">
                             <button 
                                type="submit"
                                className="bg-slate-800 text-white px-6 py-2 rounded font-bold hover:bg-slate-700 flex items-center gap-2"
                             >
                                <Save size={18} /> Salvar Empresa
                             </button>
                        </div>
                    </form>
                </div>

                {/* User Management Section - ADMIN ONLY */}
                {currentUser.role === 'ADMIN' && (
                    <div className="bg-white rounded-lg shadow overflow-hidden space-y-6 mb-8">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                            <div>
                                <h3 className="font-bold text-lg mb-1 flex items-center gap-2 text-slate-800">
                                    <Users size={20} className="text-purple-600" />
                                    Gerenciar Usuários
                                </h3>
                                <p className="text-slate-500 text-sm">Controle de acesso ao sistema.</p>
                            </div>
                            {!showUserForm && (
                                <button 
                                    onClick={() => { setShowUserForm(true); setEditingUserId(null); }}
                                    className="bg-purple-600 text-white px-3 py-2 rounded flex items-center gap-2 text-sm font-bold hover:bg-purple-700"
                                >
                                    <PlusCircle size={16} /> Novo Usuário
                                </button>
                            )}
                        </div>

                        {showUserForm && (
                            <div className="bg-purple-50 p-6 border-b border-purple-100 animate-fade-in">
                                <h4 className="font-bold text-purple-900 mb-4">{editingUserId ? 'Editar Usuário' : 'Adicionar Usuário'}</h4>
                                <form onSubmit={handleSaveUser} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nome</label>
                                        <input 
                                            required type="text" className="w-full border p-2 rounded focus:outline-none focus:border-purple-400" 
                                            value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Usuário (Login)</label>
                                        <input 
                                            required type="text" className="w-full border p-2 rounded focus:outline-none focus:border-purple-400" 
                                            value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Senha</label>
                                        <input 
                                            type="password" 
                                            className="w-full border p-2 rounded focus:outline-none focus:border-purple-400" 
                                            value={newUser.password} 
                                            onChange={e => setNewUser({...newUser, password: e.target.value})} 
                                            placeholder={editingUserId ? "Deixe em branco para manter a atual" : "Mínimo 10 caracteres"}
                                            required={!editingUserId}
                                        />
                                        <p className="text-[10px] text-purple-700 mt-1">
                                            {editingUserId ? "Preencha apenas se quiser alterar a senha." : "A senha deve ter no mínimo 10 algarismos/caracteres."}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Permissão</label>
                                        <select 
                                            className="w-full border p-2 rounded bg-white focus:outline-none focus:border-purple-400"
                                            value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value as any})}
                                        >
                                            <option value="OPERATOR">Operador (Acesso Básico)</option>
                                            <option value="ADMIN">Administrador (Total)</option>
                                        </select>
                                    </div>
                                    <div className="md:col-span-2 flex justify-end gap-2 mt-2">
                                        <button type="button" onClick={handleCancelUserForm} className="px-4 py-2 text-slate-500 hover:text-slate-800">Cancelar</button>
                                        <button type="submit" className="bg-purple-600 text-white px-4 py-2 rounded font-bold hover:bg-purple-700">
                                            {editingUserId ? "Salvar Alterações" : "Criar Usuário"}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}

                        <div className="divide-y divide-slate-100">
                            {usersList.map(u => (
                                <div key={u.id} className="p-4 flex justify-between items-center hover:bg-slate-50 group">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 bg-slate-200 rounded-full flex items-center justify-center text-slate-500">
                                            {u.role === 'ADMIN' ? <ShieldCheck size={20} className="text-purple-600"/> : <UserIcon size={20}/>}
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-800">{u.name}</p>
                                            <p className="text-xs text-slate-500">@{u.username} • {u.role === 'ADMIN' ? 'Administrador' : 'Operador'}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => handleEditUser(u)} className="text-slate-300 hover:text-blue-500 p-2" title="Editar">
                                            <Edit2 size={18} />
                                        </button>
                                        {/* Allow deleting any user, backend protects against deleting the last admin */}
                                        {u.id !== currentUser.id && (
                                            <button onClick={() => handleDeleteUser(u.id)} className="text-slate-300 hover:text-red-500 p-2" title="Excluir">
                                                <Trash2 size={18} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Backup Section */}
                <div className="bg-white rounded-lg shadow overflow-hidden space-y-6 mb-8">
                    <div className="p-6 border-b border-slate-100">
                         <h3 className="font-bold text-lg mb-2 flex items-center gap-2 text-slate-800">
                            <Database size={20} className="text-green-600" />
                            Backup de Dados
                        </h3>
                        <p className="text-slate-500 text-sm mb-4">
                            Faça cópias de segurança dos seus relatórios, clientes e técnicos. O sistema também realiza um backup automático local sempre que você salva um relatório.
                        </p>

                        {/* Status do Auto Backup */}
                        <div className="bg-green-50 border border-green-200 rounded p-4 mb-6 flex items-start gap-3">
                             <CheckCircle className="text-green-600 flex-shrink-0 mt-1" size={18} />
                             <div>
                                 <p className="text-sm font-bold text-green-800">Backup Local Automático Ativo</p>
                                 <p className="text-xs text-green-700 mt-1">
                                    {lastBackupDate 
                                        ? `Último salvamento local: ${new Date(lastBackupDate).toLocaleString('pt-BR')}`
                                        : "Nenhum backup automático recente."}
                                 </p>
                                 {lastBackupDate && (
                                     <button 
                                        onClick={handleRestoreAutoBackup}
                                        className="text-xs font-bold text-green-800 underline mt-2 hover:text-green-900"
                                     >
                                         Restaurar deste ponto
                                     </button>
                                 )}
                             </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <button 
                                onClick={handleExportData}
                                className="border border-slate-300 rounded-lg p-4 flex items-center justify-center gap-3 hover:bg-slate-50 transition-colors group"
                            >
                                <div className="bg-slate-100 p-2 rounded-full group-hover:bg-slate-200">
                                    <Download size={20} className="text-slate-700" />
                                </div>
                                <div className="text-left">
                                    <span className="block font-bold text-slate-800">Baixar Backup Local</span>
                                    <span className="block text-xs text-slate-500">Salvar arquivo .json no computador</span>
                                </div>
                            </button>
                            
                            <button 
                                onClick={() => fileInputRef.current?.click()}
                                className="border border-slate-300 rounded-lg p-4 flex items-center justify-center gap-3 hover:bg-slate-50 transition-colors group"
                            >
                                <div className="bg-slate-100 p-2 rounded-full group-hover:bg-slate-200">
                                    <RotateCcw size={20} className="text-slate-700" />
                                </div>
                                <div className="text-left">
                                    <span className="block font-bold text-slate-800">Restaurar Local</span>
                                    <span className="block text-xs text-slate-500">Carregar arquivo .json do computador</span>
                                </div>
                                <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    className="hidden" 
                                    accept=".json"
                                    onChange={handleImportData}
                                />
                            </button>
                            
                            {/* Manual Cloud Backup Button */}
                            <button 
                                onClick={handleDriveBackup}
                                className={`border border-slate-300 rounded-lg p-4 flex items-center justify-center gap-3 transition-colors group ${!isDriveConnected && !isDriveAuthenticated() ? 'opacity-50 cursor-not-allowed bg-slate-50' : 'hover:bg-blue-50 hover:border-blue-300'}`}
                            >
                                <div className="bg-blue-50 p-2 rounded-full group-hover:bg-blue-100">
                                    <CloudRain size={20} className="text-blue-600" />
                                </div>
                                <div className="text-left">
                                    <span className="block font-bold text-slate-800">Backup para Nuvem</span>
                                    <span className="block text-xs text-slate-500">Enviar agora para Google Drive</span>
                                </div>
                            </button>

                            {/* Cloud Restore Button */}
                            <button 
                                onClick={handleOpenCloudRestore}
                                className={`border border-slate-300 rounded-lg p-4 flex items-center justify-center gap-3 transition-colors group ${!isDriveConnected && !isDriveAuthenticated() ? 'opacity-50 cursor-not-allowed bg-slate-50' : 'hover:bg-blue-50 hover:border-blue-300'}`}
                            >
                                <div className="bg-blue-50 p-2 rounded-full group-hover:bg-blue-100">
                                    <CloudDownload size={20} className="text-blue-600" />
                                </div>
                                <div className="text-left">
                                    <span className="block font-bold text-slate-800">Restaurar da Nuvem</span>
                                    <span className="block text-xs text-slate-500">Baixar backup do Google Drive</span>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="p-4 bg-slate-100 text-center rounded-lg">
                    <p className="text-xs text-slate-400 font-mono">ARL ELETRICA Solução v1.1.0</p>
                </div>
            </div>
        </div>
      )
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans">
      {/* Header */}
      <nav className="bg-slate-900 text-white p-4 shadow-lg sticky top-0 z-30 print:hidden">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('DASHBOARD')}>
            <img src="https://orderservice.srv.br/logo.png" alt="Logo" className="h-10 w-auto bg-white rounded p-1" />
            <span className="text-xl font-bold tracking-tight">ARL ELETRICA <span className="text-accent">Solução</span></span>
          </div>
          <div className="flex items-center gap-4">
             {currentUser && (
                 <div className="hidden md:flex items-center gap-2 text-sm text-slate-300 border-r border-slate-700 pr-4">
                     <UserIcon size={14} />
                     Olá, <span className="font-bold text-white">{currentUser.name}</span>
                 </div>
             )}
             
             {view === 'NEW_REPORT' && (
                 <button onClick={() => setView('DASHBOARD')} className="text-sm text-slate-300 hover:text-white">
                    Cancelar Relatório
                 </button>
             )}
             
             <button onClick={handleLogout} className="text-slate-300 hover:text-white flex items-center gap-1 text-sm font-bold">
                 <LogOut size={16} /> Sair
             </button>
          </div>
        </div>
      </nav>

      {/* Global Loading Overlay */}
      {isLoading && view !== 'LOGIN' && (
          <div className="fixed inset-0 bg-slate-900/10 backdrop-blur-[1px] z-[9999] flex items-center justify-center pointer-events-none">
              <div className="bg-white p-4 rounded-lg shadow-xl flex items-center gap-3 border border-slate-200">
                  <RefreshCcw className="animate-spin text-accent" size={20} />
                  <span className="text-sm font-bold text-slate-700">Carregando...</span>
              </div>
          </div>
      )}

      <main className="max-w-6xl mx-auto p-4 md:p-8 print:p-0 print:max-w-none">
        
        {view === 'DASHBOARD' && (
          <div className="flex flex-col items-center justify-center py-10 space-y-10">
            <div className="text-center">
                <h1 className="text-4xl font-bold text-slate-800 mb-2">Painel de Controle</h1>
                <p className="text-slate-500">Gerenciamento de inspeções termográficas</p>
                {/* Cloud Status Indicator */}
                {isDriveConnected && (
                    <div className="mt-4 inline-flex items-center bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-bold border border-blue-100 animate-fade-in">
                        <Cloud size={12} className="mr-1.5" /> Google Drive Conectado
                    </div>
                )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
              
              <button 
                onClick={startNewReport}
                className="col-span-1 md:col-span-2 bg-white p-8 rounded-xl shadow-md hover:shadow-xl transition-all border border-slate-200 flex flex-col items-center justify-center group h-64"
              >
                <div className="h-20 w-20 bg-blue-50 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <PlusCircle size={40} className="text-accent" />
                </div>
                <h3 className="text-2xl font-bold text-slate-700">Novo Relatório</h3>
                <p className="text-slate-400 text-sm mt-2">Iniciar nova inspeção</p>
              </button>

              <div className="space-y-6 col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                
                <button 
                    onClick={() => setView('HISTORY')}
                    className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all border border-slate-200 flex flex-col items-center justify-center"
                >
                    <div className="h-12 w-12 bg-purple-50 rounded-full flex items-center justify-center mb-3">
                        <History size={24} className="text-purple-500" />
                    </div>
                    <h3 className="font-bold text-slate-700">Histórico</h3>
                    <p className="text-xs text-slate-400">Ver relatórios anteriores</p>
                </button>

                <button 
                    onClick={() => setView('CLIENTS')}
                    className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all border border-slate-200 flex flex-col items-center justify-center"
                >
                    <div className="h-12 w-12 bg-green-50 rounded-full flex items-center justify-center mb-3">
                        <Building2 size={24} className="text-green-500" />
                    </div>
                    <h3 className="font-bold text-slate-700">Clientes</h3>
                    <p className="text-xs text-slate-400">Gerenciar cadastros</p>
                </button>

                <button 
                    onClick={() => setView('TECHNICIANS')}
                    className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all border border-slate-200 flex flex-col items-center justify-center"
                >
                    <div className="h-12 w-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                        <Briefcase size={24} className="text-slate-600" />
                    </div>
                    <h3 className="font-bold text-slate-700">Técnicos</h3>
                    <p className="text-xs text-slate-400">Equipe técnica</p>
                </button>
                
                <button 
                     onClick={() => setView('SETTINGS')}
                     className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex flex-col items-center justify-center hover:bg-white hover:shadow-md transition-all"
                >
                     <Settings size={24} className="text-slate-400 mb-2" />
                     <h3 className="font-bold text-slate-600 text-sm">Configurações</h3>
                </button>

              </div>
            </div>
          </div>
        )}

        {view === 'NEW_REPORT' && (
          <div className="space-y-8 animate-fade-in pb-20">
            
            {/* Step 1: Client Info */}
            <section className="bg-white rounded-lg shadow p-6 border-l-4 border-accent">
              <div className="flex items-center justify-between mb-6">
                 <div className="flex items-center gap-3">
                    <Users className="text-slate-400" />
                    <h2 className="text-xl font-bold text-slate-800">Dados do Relatório</h2>
                 </div>
                 <span className="text-xs font-mono text-slate-400">{currentReportId}</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Client Selection */}
                <div className="md:col-span-2 p-4 bg-slate-50 rounded-lg border border-slate-200 mb-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Selecionar Cliente Cadastrado</label>
                    <select 
                        className="w-full border p-2 rounded focus:outline-none focus:border-accent text-slate-700 bg-white"
                        onChange={(e) => handleSelectClient(e.target.value)}
                        defaultValue=""
                    >
                        <option value="" disabled>-- Selecione um Cliente --</option>
                        {availableClients.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                    <p className="text-xs text-slate-400 mt-1">Ou preencha manualmente abaixo</p>
                </div>

                <div className="md:col-span-2">
                    <label className="block text-sm text-slate-500 mb-1">Cliente / Empresa *</label>
                    <div className="relative">
                        <Building2 size={18} className="absolute left-3 top-3 text-slate-400" />
                        <input 
                        type="text" 
                        placeholder="Nome do Cliente / Empresa" 
                        className="w-full border p-2 pl-10 rounded focus:outline-none focus:border-accent"
                        value={client.name}
                        onChange={e => setClient({...client, name: e.target.value})}
                        required
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm text-slate-500 mb-1">Responsável</label>
                    <div className="relative">
                        <UserIcon size={18} className="absolute left-3 top-3 text-slate-400" />
                        <input 
                        type="text" 
                        placeholder="Pessoa de Contato" 
                        className="w-full border p-2 pl-10 rounded focus:outline-none focus:border-accent"
                        value={client.contactPerson}
                        onChange={e => setClient({...client, contactPerson: e.target.value})}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm text-slate-500 mb-1">Email</label>
                    <div className="relative">
                        <Mail size={18} className="absolute left-3 top-3 text-slate-400" />
                        <input 
                        type="email" 
                        placeholder="Email de contato" 
                        className="w-full border p-2 pl-10 rounded focus:outline-none focus:border-accent"
                        value={client.email}
                        onChange={e => setClient({...client, email: e.target.value})}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm text-slate-500 mb-1">Telefone</label>
                    <div className="relative">
                        <Phone size={18} className="absolute left-3 top-3 text-slate-400" />
                        <input 
                        type="tel" 
                        placeholder="(00) 00000-0000" 
                        className="w-full border p-2 pl-10 rounded focus:outline-none focus:border-accent"
                        value={client.phone}
                        onChange={e => setClient({...client, phone: e.target.value})}
                        />
                    </div>
                </div>
                
                <div className="md:col-span-2">
                    <label className="block text-sm text-slate-500 mb-1">Endereço Completo</label>
                    <div className="relative">
                        <MapPin size={18} className="absolute left-3 top-3 text-slate-400" />
                        <input 
                        type="text" 
                        placeholder="Rua, Número, Bairro, Cidade - UF" 
                        className="w-full border p-2 pl-10 rounded focus:outline-none focus:border-accent"
                        value={client.address}
                        onChange={e => setClient({...client, address: e.target.value})}
                        />
                    </div>
                </div>
              </div>
            </section>

             {/* Technician Selection */}
             <section className="bg-white rounded-lg shadow p-6">
                 <h3 className="text-lg font-bold text-slate-800 mb-4">Responsável Técnico</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Selecionar Técnico</label>
                        <select 
                            className="w-full border p-2 rounded focus:outline-none focus:border-accent text-slate-700 bg-white"
                            onChange={(e) => handleSelectTech(e.target.value)}
                            value={technicianId}
                        >
                            <option value="">-- Manual / Outro --</option>
                            {availableTechs.map(t => (
                                <option key={t.id} value={t.id}>{t.name} - {t.role}</option>
                            ))}
                        </select>
                     </div>
                     <div>
                        <label className="block text-sm text-slate-500 mb-1">Nome do Técnico</label>
                        <div className="relative">
                            <UserIcon size={18} className="absolute left-3 top-3 text-slate-400" />
                            <input 
                            type="text" 
                            placeholder="Nome do Técnico" 
                            className="w-full border p-2 pl-10 rounded focus:outline-none focus:border-accent"
                            value={technician}
                            onChange={e => {
                                setTechnician(e.target.value);
                                setTechnicianId(''); // reset selection if typing manually
                            }}
                            />
                        </div>
                     </div>
                 </div>
             </section>

            {/* Step 2: Items List */}
            <section>
               <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold text-slate-800">Pontos de Inspeção ({items.length})</h2>
                  {!showItemForm && (
                    <button 
                        onClick={() => setShowItemForm(true)}
                        className="bg-accent text-white px-4 py-2 rounded hover:bg-sky-600 flex items-center gap-2 shadow-sm font-medium"
                    >
                        <PlusCircle size={18} />
                        Adicionar Ponto
                    </button>
                  )}
               </div>

               {showItemForm && (
                   <InspectionItemForm 
                     onSave={handleAddItem} 
                     onCancel={() => setShowItemForm(false)} 
                   />
               )}

               <div className="grid grid-cols-1 gap-4">
                   {items.map((item) => (
                       <div key={item.id} className="bg-white p-4 rounded-lg shadow border border-slate-200 flex flex-col md:flex-row gap-4 items-start md:items-center">
                           <div className="h-20 w-20 bg-slate-100 rounded flex-shrink-0 overflow-hidden">
                               <img src={item.thermalImage || ''} alt="thumb" className="h-full w-full object-cover" />
                           </div>
                           <div className="flex-grow">
                               <h4 className="font-bold text-slate-800">{item.title}</h4>
                               {item.location && <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{item.location}</p>}
                               <p className="text-sm text-slate-500 line-clamp-1 mt-1">{item.description}</p>
                               <div className="mt-2">
                                   <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                                       item.severity === Severity.LOW ? 'bg-green-100 text-green-800' :
                                       item.severity === Severity.MEDIUM ? 'bg-yellow-100 text-yellow-800' :
                                       item.severity === Severity.HIGH ? 'bg-orange-100 text-orange-800' :
                                       'bg-red-100 text-red-800'
                                   }`}>
                                       {item.severity}
                                   </span>
                               </div>
                           </div>
                           <button 
                            onClick={() => handleRemoveItem(item.id)}
                            className="text-slate-400 hover:text-red-500 p-2"
                           >
                               <Trash2 size={20} />
                           </button>
                       </div>
                   ))}
                   
                   {items.length === 0 && !showItemForm && (
                       <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-lg p-12 text-center">
                           <p className="text-slate-400">Nenhum ponto de inspeção adicionado ainda.</p>
                       </div>
                   )}
               </div>
            </section>

            {/* Step 3: Summary, Signature & Finalize */}
            <section className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-bold text-slate-800 mb-4">Finalização do Relatório</h2>
                
                <div className="mb-6">
                    <label className="block text-sm font-medium text-slate-700 mb-2">Resumo Geral da Inspeção</label>
                    <textarea
                        rows={4}
                        className="w-full border p-3 rounded focus:outline-none focus:border-accent text-slate-700"
                        placeholder="Escreva um resumo executivo sobre a inspeção geral..."
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                    ></textarea>
                </div>

                <div className="mb-6 max-w-md">
                     <div className="flex justify-between items-center mb-2">
                         <label className="block text-sm font-medium text-slate-700">Assinatura do Técnico</label>
                         {technicianSignature && (
                             <button 
                                onClick={() => setTechnicianSignature(null)}
                                className="text-xs text-accent hover:underline flex items-center gap-1"
                             >
                                <RefreshCcw size={12} /> Assinar Novamente
                             </button>
                         )}
                     </div>
                     
                     {technicianSignature ? (
                        <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 flex flex-col items-center">
                             <img src={technicianSignature} alt="Assinatura Salva" className="h-24 object-contain mb-2" />
                             <div className="flex items-center gap-2 text-green-600 text-xs font-bold">
                                 <CheckCircle size={14} /> Assinatura carregada
                             </div>
                        </div>
                     ) : (
                        <SignatureCanvas onChange={setTechnicianSignature} />
                     )}
                </div>
            </section>

            <div className="flex justify-end pb-12">
                <button 
                    onClick={handleFinishReport}
                    className="bg-green-600 text-white px-8 py-3 rounded-lg text-lg font-bold hover:bg-green-700 shadow-lg flex items-center gap-2 transition-transform transform hover:scale-105 active:scale-95"
                >
                    Finalizar e Salvar <ArrowRight />
                </button>
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default App;
