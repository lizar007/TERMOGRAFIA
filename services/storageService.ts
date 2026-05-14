
import { collection, doc, getDocs, getDoc, setDoc, deleteDoc, query, orderBy, limit, onSnapshot, getDocFromServer } from 'firebase/firestore';
import { db, auth } from './firebase';
import { Client, Report, Technician, Severity, CompanySettings, User } from "../types";

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const isPermissionError = error instanceof Error && error.message.toLowerCase().includes('permission');
  
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  
  // Omit logs for permission errors if not logged in (background checks)
  if (!isPermissionError || auth.currentUser) {
    if (isPermissionError) {
        console.warn(`Firestore Permission Denied: ${operationType} on ${path}`);
    } else {
        console.error('Firestore Error: ', JSON.stringify(errInfo));
    }
  }
  
  throw new Error(JSON.stringify(errInfo));
}

// Ensure connection helper
export async function testConnection() {
  const testPath = 'test/connection';
  try {
    const testDoc = doc(db, 'test', 'connection');
    await getDocFromServer(testDoc);
    console.log("Firestore connection verified on:", (db as any).databaseId);
  } catch (error: any) {
    console.error("Firestore connectivity test failed:", error.message);
    if (error.message.includes('Missing or insufficient permissions')) {
      console.warn("Permission denied for unauthenticated test read. This might be expected if rules are strict, but users/list currently allows it.");
    }
  }
}

// --- CLIENTS ---
export const getClients = async (): Promise<Client[]> => {
  const path = 'clients';
  try {
    const q = query(collection(db, path), orderBy('name'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ ...doc.data() as Client, id: doc.id }));
  } catch (e) {
    handleFirestoreError(e, OperationType.LIST, path);
    return [];
  }
};

export const saveClient = async (client: Client): Promise<void> => {
  const path = `clients/${client.id}`;
  try {
    await setDoc(doc(db, 'clients', client.id), client);
  } catch (e) {
    handleFirestoreError(e, OperationType.WRITE, path);
  }
};

export const deleteClient = async (id: string): Promise<void> => {
  const path = `clients/${id}`;
  try {
    await deleteDoc(doc(db, 'clients', id));
  } catch (e) {
    handleFirestoreError(e, OperationType.DELETE, path);
  }
};

// --- TECHNICIANS ---
export const getTechnicians = async (): Promise<Technician[]> => {
  const path = 'technicians';
  try {
    const q = query(collection(db, path), orderBy('name'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ ...doc.data() as Technician, id: doc.id }));
  } catch (e) {
    handleFirestoreError(e, OperationType.LIST, path);
    return [];
  }
};

export const saveTechnician = async (tech: Technician): Promise<void> => {
  const path = `technicians/${tech.id}`;
  try {
    await setDoc(doc(db, 'technicians', tech.id), tech);
  } catch (e) {
    handleFirestoreError(e, OperationType.WRITE, path);
  }
};

export const deleteTechnician = async (id: string): Promise<void> => {
  const path = `technicians/${id}`;
  try {
    await deleteDoc(doc(db, 'technicians', id));
  } catch (e) {
    handleFirestoreError(e, OperationType.DELETE, path);
  }
};

// --- REPORTS ---
export const getReports = async (): Promise<Report[]> => {
  const path = 'reports';
  try {
    const q = query(collection(db, path), orderBy('date', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ ...doc.data() as Report, id: doc.id }));
  } catch (e) {
    handleFirestoreError(e, OperationType.LIST, path);
    return [];
  }
};

export const saveReport = async (report: Report): Promise<void> => {
  const path = `reports/${report.id}`;
  try {
    await setDoc(doc(db, 'reports', report.id), report);
  } catch (e) {
    handleFirestoreError(e, OperationType.WRITE, path);
  }
};

export const deleteReport = async (id: string): Promise<void> => {
  const path = `reports/${id}`;
  try {
    await deleteDoc(doc(db, 'reports', id));
  } catch (e) {
    handleFirestoreError(e, OperationType.DELETE, path);
  }
};

// --- COMPANY SETTINGS ---
export const getCompanySettings = async (): Promise<CompanySettings | null> => {
    const path = 'settings/global';
    try {
        const docRef = doc(db, 'settings', 'global');
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? docSnap.data() as CompanySettings : null;
    } catch (e) {
        handleFirestoreError(e, OperationType.GET, path);
        return null;
    }
}

export const saveCompanySettings = async (settings: CompanySettings): Promise<void> => {
    const path = 'settings/global';
    try {
        await setDoc(doc(db, 'settings', 'global'), settings);
    } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, path);
    }
}

// --- USER MANAGEMENT ---
export const getUsers = async (): Promise<User[]> => {
    const path = 'users';
    try {
        if (!auth.currentUser) return [];
        const q = query(collection(db, path));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ ...doc.data() as User, id: doc.id }));
    } catch (e) {
        // If it's a permission error, it's likely a non-admin trying to load the view
        console.warn("Permission denied listing users. User might not be an admin.");
        return [];
    }
};

export const getUserById = async (id: string): Promise<User | undefined> => {
    const path = `users/${id}`;
    try {
        const docRef = doc(db, 'users', id);
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? docSnap.data() as User : undefined;
    } catch (e) {
        handleFirestoreError(e, OperationType.GET, path);
        return undefined;
    }
}

export const saveUser = async (user: User): Promise<void> => {
    const path = `users/${user.id}`;
    try {
        console.log('Salvando usuário no Firestore:', JSON.stringify({ ...user, password: '***' }));
        const userToSave = { ...user } as any;
        delete userToSave.password; // Never store passwords in Firestore
        await setDoc(doc(db, 'users', user.id), userToSave);
    } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, path);
    }
};

export const deleteUser = async (id: string): Promise<void> => {
    const path = `users/${id}`;
    try {
        await deleteDoc(doc(db, 'users', id));
    } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, path);
    }
};

export const clearAllData = async (): Promise<void> => {
    // Implementing a full clear in Firestore is dangerous and complex (requires deleting all docs one by one)
    // For this context, we might not want to provide a "nuclear button" that wipes the shared DB.
    console.warn("clearAllData not implemented for Firestore to prevent accidental wipes.");
};

// --- BACKUP & RESTORE SYSTEM ---
// Keep these but they might be less relevant for Firestore which has its own backups
export const exportAllData = async (): Promise<string> => {
    const backup = {
        timestamp: new Date().toISOString(),
        version: "1.2-firebase",
        clients: await getClients(),
        technicians: await getTechnicians(),
        reports: await getReports(),
        settings: await getCompanySettings(),
        users: await getUsers()
    };
    return JSON.stringify(backup, null, 2);
}

export const importData = async (jsonString: string): Promise<boolean> => {
    try {
        const backup = JSON.parse(jsonString);
        // Sequential migration would be slow, but for small datasets it's okay
        for (const c of backup.clients) await saveClient(c);
        for (const t of backup.technicians) await saveTechnician(t);
        for (const r of backup.reports) await saveReport(r);
        if (backup.settings) await saveCompanySettings(backup.settings);
        for (const u of backup.users) await saveUser(u);
        return true;
    } catch (e) {
        console.error("Import failed", e);
        return false;
    }
}

export const saveAutoBackup = () => {}; // No-op for Firebase
export const getLastAutoBackupDate = () => null;
export const restoreFromAutoBackup = () => Promise.resolve(false);

export const loadDemoData = async (): Promise<void> => {
    const demoClients: Client[] = [
        { id: 'cli-001', name: 'Indústria Metalúrgica SteelCorp', contactPerson: 'Eng. Roberto Mendes', email: 'roberto@steelcorp.com.br', phone: '(11) 98765-4321', address: 'Av. das Indústrias, 4500 - Distrito Industrial, SP' },
        { id: 'cli-002', name: 'Shopping Center Plaza Norte', contactPerson: 'Mariana Costa (Gerente Op.)', email: 'operacoes@plazanorte.com.br', phone: '(11) 3344-5566', address: 'Rua do Comércio, 100 - Centro, SP' }
    ];
    for (const c of demoClients) await saveClient(c);
};

