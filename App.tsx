
import React, { useState, useEffect } from 'react';
import { AppView, User, Report, Client, Technician, CompanySettings } from './types';
import { Shell } from './components/layout/Shell';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';
import { ClientManager } from './components/ClientManager';
import { TechnicianManager } from './components/TechnicianManager';
import { ReportHistory } from './components/ReportHistory';
import { ReportView } from './components/ReportView';
import { InspectionItemForm } from './components/InspectionItemForm';
import { NewReportFlow } from './components/NewReportFlow';
import { SettingsView } from './components/SettingsView';

// Services
import { subscribeToAuth, login, logout, signInWithGoogle, bootstrapAdmin } from './services/authService';
import { 
  getReports, 
  getClients, 
  getTechnicians, 
  getCompanySettings,
  getUsers,
  testConnection
} from './services/storageService';

const App: React.FC = () => {
    // Auth & App state
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [view, setView] = useState<AppView>('LOGIN');
    const [isLoading, setIsLoading] = useState(true);
    const [isFirstRun, setIsFirstRun] = useState(false);
    const [error, setError] = useState<string | undefined>();

    // Data state
    const [recentReports, setRecentReports] = useState<Report[]>([]);
    const [selectedReport, setSelectedReport] = useState<Report | null>(null);
    const [clientsCount, setClientsCount] = useState(0);
    const [reportsCount, setReportsCount] = useState(0);
    const [companySettings, setCompanySettings] = useState<CompanySettings | null>(null);

    // Initialization
    useEffect(() => {
        testConnection();

        const unsubscribe = subscribeToAuth((user) => {
            setCurrentUser(user);
            if (user) {
                if (view === 'LOGIN') setView('DASHBOARD');
                loadDashboardData();
            } else {
                setView('LOGIN');
            }
            setIsLoading(false);
        });

        const checkInit = async () => {
            try {
                const settings = await getCompanySettings();
                if (!settings) {
                    setIsFirstRun(true);
                } else {
                    setIsFirstRun(false);
                    setCompanySettings(settings);
                }
            } catch (e) {
                console.log("Check init failed, likely unauth.");
            }
        };

        checkInit();

        return () => unsubscribe();
    }, []); // Empty deps to run once on mount

    const loadDashboardData = async () => {
        try {
            const [reports, clients] = await Promise.all([
                getReports(),
                getClients()
            ]);
            setRecentReports(reports.slice(0, 5));
            setReportsCount(reports.length);
            setClientsCount(clients.length);
        } catch (e) {
            console.error("Failed to load dashboard data", e);
        }
    };

    // Handlers
    const handleLogin = async (username: string, password: string, token: string | null) => {
        setIsLoading(true);
        setError(undefined);
        try {
            let user;
            if (isFirstRun) {
                user = await bootstrapAdmin(username, password);
            } else {
                user = await login(username, password);
            }
            
            if (user) {
                setCurrentUser(user);
                setView('DASHBOARD');
            }
        } catch (e: any) {
            setError(e.message || String(e));
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setIsLoading(true);
        setError(undefined);
        try {
            const user = await signInWithGoogle();
            if (user) {
                setCurrentUser(user);
                setView('DASHBOARD');
            }
        } catch (e: any) {
            setError(e.message || String(e));
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        setCurrentUser(null);
        setView('LOGIN');
    };

    // View Router
    const renderView = () => {
        switch (view) {
            case 'DASHBOARD':
                return (
                    <Dashboard 
                        onNavigate={setView} 
                        recentReports={recentReports}
                        clientsCount={clientsCount}
                        reportsCount={reportsCount}
                    />
                );
            case 'CLIENTS':
                return <ClientManager onBack={() => setView('DASHBOARD')} />;
            case 'TECHNICIANS':
                return <TechnicianManager onBack={() => setView('DASHBOARD')} />;
            case 'HISTORY':
                return (
                    <ReportHistory 
                        onBack={() => setView('DASHBOARD')} 
                        onViewReport={(r) => { 
                            setSelectedReport(r);
                            setView('REPORT_VIEW');
                        }} 
                    />
                );
            case 'REPORT_VIEW':
                return selectedReport ? (
                    <ReportView 
                        report={selectedReport} 
                        companySettings={companySettings} 
                        onBack={() => setView('HISTORY')} 
                    />
                ) : <Dashboard onNavigate={setView} recentReports={recentReports} clientsCount={clientsCount} reportsCount={reportsCount} />;
            case 'NEW_REPORT':
                return (
                    <NewReportFlow 
                        onBack={() => setView('DASHBOARD')} 
                        onComplete={(report) => {
                            setSelectedReport(report);
                            setView('REPORT_VIEW');
                            loadDashboardData();
                        }}
                    />
                );
            case 'SETTINGS':
                return <SettingsView onBack={() => setView('DASHBOARD')} currentUser={currentUser} />;
            default:
                return <Dashboard onNavigate={setView} recentReports={recentReports} clientsCount={clientsCount} reportsCount={reportsCount} />;
        }
    };

    if (view === 'LOGIN' && !currentUser) {
        return (
            <Login 
                onLogin={handleLogin}
                onGoogleLogin={handleGoogleLogin}
                isLoading={isLoading}
                isFirstRun={isFirstRun}
                error={error}
                recaptchaSiteKey={companySettings?.recaptchaSiteKey}
            />
        );
    }

    return (
        <Shell 
            activeView={view} 
            onNavigate={setView} 
            onLogout={handleLogout}
            currentUser={currentUser}
        >
            {renderView()}
        </Shell>
    );
};

export default App;
