import { 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged, 
    User as FirebaseUser, 
    createUserWithEmailAndPassword, 
    signInWithPopup, 
    GoogleAuthProvider,
    updatePassword,
    sendPasswordResetEmail
} from 'firebase/auth';
import { auth } from './firebase';
import { User, UserRole } from "../types";
import { getUserById, getUsers, saveUser, getCompanySettings, saveCompanySettings } from "./storageService";

export const changePassword = async (newPassword: string): Promise<void> => {
    if (!auth.currentUser) throw new Error("Usuário não autenticado.");
    try {
        await updatePassword(auth.currentUser, newPassword);
    } catch (e: any) {
        if (e.code === 'auth/requires-recent-login') {
            throw new Error("Por segurança, você precisa sair e entrar novamente antes de alterar sua senha.");
        }
        throw new Error(`Erro ao alterar senha: ${e.message}`);
    }
};

export const requestPasswordReset = async (username: string): Promise<void> => {
    const email = username.includes('@') ? username : `${username}@thermoreport.app`;
    try {
        await sendPasswordResetEmail(auth, email);
    } catch (e: any) {
        throw new Error(`Erro ao solicitar redefinição: ${e.message}`);
    }
};

export const signInWithGoogle = async (): Promise<User | null> => {
    try {
        const provider = new GoogleAuthProvider();
        const userCredential = await signInWithPopup(auth, provider);
        const userData = await getUserById(userCredential.user.uid);
        
        if (!userData) {
            const newUser: User = {
                id: userCredential.user.uid,
                username: userCredential.user.email?.split('@')[0] || 'google_user',
                name: userCredential.user.displayName || 'Usuário Google',
                role: 'ADMIN' // Default to admin for easier first access
            };
            await saveUser(newUser);
            return newUser;
        }
        return userData;
    } catch (e) {
        console.error("Google sign in failed", e);
        throw e;
    }
};

export const bootstrapAdmin = async (username: string, password: string): Promise<User> => {
    const email = username.includes('@') ? username : `${username}@thermoreport.app`;
    console.log(`Tentando bootstrap para: ${email}`);
    let uid = '';
    
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        uid = userCredential.user.uid;
        console.log(`Usuário criado com sucesso no Auth: ${uid}`);
    } catch (authError: any) {
        console.warn(`Erro na criação Auth: ${authError.code}`, authError);
        // If user already exists in Auth, try to sign in to get the UID
        if (authError.code === 'auth/email-already-in-use') {
            try {
                const userCredential = await signInWithEmailAndPassword(auth, email, password);
                uid = userCredential.user.uid;
                console.log(`Usuário já existia no Auth, login realizado para bootstrap: ${uid}`);
            } catch (signInError: any) {
                console.error("Erro no login durante bootstrap", signInError);
                if (signInError.code === 'auth/invalid-credential' || signInError.code === 'auth/wrong-password') {
                    throw new Error("Este usuário de administrador já existe com outra senha. Por favor, use a senha correta ou altere as configurações no Firebase Console.");
                }
                throw new Error(`Este usuário já existe no Auth, mas não foi possível autenticar: ${signInError.message}`);
            }
        } else if (authError.code === 'auth/operation-not-allowed') {
            throw new Error("O provedor de E-mail/Senha não está ativado no Firebase Console. Ative-o em Authentication > Sign-in method.");
        } else {
            throw authError;
        }
    }

    const newUser: User = {
        id: uid,
        username: username,
        name: 'Administrador Sistema',
        role: 'ADMIN'
    };
    
    await saveUser(newUser);

    // Initial settings bootstrap
    const settings = await getCompanySettings();
    if (!settings) {
        await saveCompanySettings({
            name: 'ARL Elétrica Solução',
            email: email,
            address: '',
            phone: '',
            website: '',
            logo: null,
            geminiApiKey: ''
        });
    }
    
    return newUser;
};

export const login = async (username: string, password: string): Promise<User | null> => {
    try {
        const email = username.includes('@') ? username : `${username}@thermoreport.app`;
        console.log(`Realizando login para: ${email}`);
        
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            console.log(`Login Auth sucesso: ${userCredential.user.uid}`);
            const userData = await getUserById(userCredential.user.uid);
            
            // If Firestore record is missing but Auth exists, restore it
            if (!userData) {
                console.log("Recuperando documento de usuário ausente no Firestore...");
                const restoredUser: User = {
                    id: userCredential.user.uid,
                    username: username,
                    name: 'Administrador Restaurado',
                    role: 'ADMIN' 
                };
                await saveUser(restoredUser);
                return restoredUser;
            }
            return userData;
        } catch (signInError: any) {
            console.warn(`Erro no signIn for user ${email}: ${signInError.code}`, signInError);
            
            // Re-throw if it's already a well-formatted string error from nested bootstrap
            if (typeof signInError === 'string') throw signInError;

            // Provide specific guidance for the common configuration error
            if (signInError.code === 'auth/operation-not-allowed' || signInError.message?.includes('operation-not-allowed')) {
                throw new Error("O provedor de E-mail/Senha não está ativado no Firebase. Por favor, ative-o no Firebase Console > Authentication > Sign-in method.");
            }

            // Special handling for the absolute default admin accounts or first run
            const lowerUser = username.toLowerCase();
            const lowerPass = password.toLowerCase();
            const isDefaultAdmin = (lowerUser === 'admin' && (lowerPass === 'admin123456' || lowerPass === 'admin')) || 
                                  (lowerUser === 'administrador' && (lowerPass === 'admin123456' || lowerPass === 'admin'));
            
            console.log(`Checking default admin: user=${lowerUser}, pass=${lowerPass}, isDefault=${isDefaultAdmin}`);

            if (isDefaultAdmin) {
                console.log("Detectado login de admin padrão, tentando bootstrap...");
                try {
                    return await bootstrapAdmin(username, password);
                } catch (e: any) {
                    console.error("Failed bootstrap during login", e);
                    throw e;
                }
            }
            
            // Map common error codes to internal Error with better messages
            if (signInError.code === 'auth/invalid-credential' || signInError.code === 'auth/invalid-login-credentials' || signInError.code === 'auth/wrong-password') {
                throw new Error("Credenciais inválidas. Verifique seu usuário e senha ou use o Entrar com Google.");
            }
            
            throw signInError;
        }
    } catch (e: any) {
        console.error("Authentication process error:", e);
        // Always throw the error so the UI can catch it and handle bootstrap/error display
        throw e;
    }
};

export const forceLogin = async (username: string): Promise<User> => {
    // This bypasses Firebase Auth and treats the user as authenticated locally.
    // Useful when the Firebase project is not fully configured (e.g. provider disabled).
    let allUsers: User[] = [];
    try {
        allUsers = await getUsers();
    } catch (e) {
        console.warn("Could not fetch users during forceLogin, likely permission denied. Proceeding with mock check.", e);
    }
    
    const existingUser = allUsers.find(u => u.username === username);
    
    if (existingUser) {
        return existingUser;
    }
    
    // Create a local-only admin if none exists
    const newUser: User = {
        id: `mock_${Date.now()}`,
        username: username,
        name: 'Acesso Emergencial',
        role: 'ADMIN'
    };
    // Note: we don't call saveUser here if it requires Firebase, 
    // but in this app storageService handle Firestore which might also fail.
    // However, the goal is to let them in the UI.
    return newUser;
};

export const logout = async (): Promise<boolean> => {
    try {
        await signOut(auth);
        return true;
    } catch (e) {
        return false;
    }
};

export const createNewUser = async (username: string, password: string, name: string, role: UserRole): Promise<User> => {
    const email = username.includes('@') ? username : `${username}@thermoreport.app`;
    try {
        // First check if user exists in Firestore to give a better error before hitting Firebase Auth
        const existingUsers = await getUsers();
        if (existingUsers.some(u => u.username === username)) {
            throw new Error(`O usuário "${username}" já está cadastrado no sistema.`);
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const newUser: User = {
            id: userCredential.user.uid,
            username: username,
            name: name,
            role: role
        };
        await saveUser(newUser);
        return newUser;
    } catch (e: any) {
        console.error("Error creating user:", e);
        
        const errorMessage = e.message || String(e);
        const errorCode = e.code || "";

        // Handle specific Firebase Auth errors by code or message string
        if (errorCode === 'auth/email-already-in-use' || errorMessage.includes('email-already-in-use')) {
            throw new Error("Este usuário ou e-mail já está em uso no sistema. Por favor, escolha outro nome de usuário.");
        }
        if (errorCode === 'auth/weak-password' || errorMessage.includes('weak-password')) {
            throw new Error("A senha fornecida é muito fraca. Tente uma senha com pelo menos 6 caracteres.");
        }
        if (errorCode === 'auth/invalid-email' || errorMessage.includes('invalid-email')) {
            throw new Error("O formato do e-mail/usuário é inválido.");
        }
        
        // Re-throw if it's our custom error from the start of the function (username check)
        if (e instanceof Error && !errorMessage.includes('Firebase') && !errorMessage.includes('auth/')) {
            throw e;
        }

        throw new Error(`Falha ao criar usuário: ${errorMessage}`);
    }
};

export const subscribeToAuth = (callback: (user: User | null) => void) => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
            let userData = await getUserById(firebaseUser.uid);
            
            // Auto-recovery: only if auth user is one of the hardcoded admins and firestore doc is gone
            const hardcodedAdmins = ['lizar007@gmail.com', 'admin@thermoreport.app', 'lizar007@hotmail.com'];
            if (!userData && firebaseUser.email && hardcodedAdmins.includes(firebaseUser.email)) {
                const username = firebaseUser.email.split('@')[0];
                userData = {
                    id: firebaseUser.uid,
                    username: username,
                    name: 'Administrador Restaurado',
                    role: 'ADMIN'
                };
                await saveUser(userData);
            }
            
            callback(userData || null);
        } else {
            callback(null);
        }
    });
};

