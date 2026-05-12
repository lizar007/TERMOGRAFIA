import { signInWithEmailAndPassword, signOut, onAuthStateChanged, User as FirebaseUser, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from './firebase';
import { User } from "../types";
import { getUserById, getUsers, saveUser } from "./storageService";

export const bootstrapAdmin = async (username: string, password: string): Promise<User> => {
    const email = `${username}@thermoreport.app`;
    let uid = '';
    
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        uid = userCredential.user.uid;
    } catch (authError: any) {
        // If user already exists in Auth, try to sign in to get the UID
        if (authError.code === 'auth/email-already-in-use') {
            try {
                const userCredential = await signInWithEmailAndPassword(auth, email, password);
                uid = userCredential.user.uid;
            } catch (signInError: any) {
                // If we can't sign in (maybe wrong password), we still need the UID. 
                // There isn't an easy way without Admin SDK, but we can report a clearer error.
                throw new Error("Este usuário já existe no sistema de autenticação, mas a senha fornecida está incorreta.");
            }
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
    return newUser;
};

export const login = async (username: string, password: string): Promise<User | null> => {
    try {
        const email = `${username}@thermoreport.app`;
        
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const userData = await getUserById(userCredential.user.uid);
            
            // If Firestore record is missing but Auth exists, restore it
            if (!userData) {
                const restoredUser: User = {
                    id: userCredential.user.uid,
                    username: username,
                    name: 'Administrador Restaurado',
                    role: 'ADMIN' // Default to admin if we're recovering an auth account
                };
                await saveUser(restoredUser);
                return restoredUser;
            }
            return userData;
        } catch (signInError: any) {
            // Special handling for the absolute default admin accounts
            const isDefaultAdmin = (username === 'admin' && (password === 'admin123456' || password === 'admin')) || 
                                  (username === 'administrador' && (password === 'admin123456' || password === 'admin'));
            
            if (isDefaultAdmin) {
                try {
                    // Try to sign in first in case it already exists in Auth
                    const userCredential = await signInWithEmailAndPassword(auth, email, password);
                    const userData = await getUserById(userCredential.user.uid);
                    if (!userData) {
                        const newUser: User = {
                            id: userCredential.user.uid,
                            username: username,
                            name: 'Administrador Sistema',
                            role: 'ADMIN'
                        };
                        await saveUser(newUser);
                        return newUser;
                    }
                    return userData;
                } catch (e: any) {
                    // If login failed because user doesn't exist, try to bootstrap it
                    if (e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential' || e.code === 'auth/invalid-login-credentials' || e.code === 'auth/user-disabled') {
                        // Attempt to fix password if it's the wrong one for default
                        try {
                            return await bootstrapAdmin(username, password);
                        } catch (bootstrapErr) {
                             // Fallback to searching all users if auth fails
                             const allUsers = await getUsers();
                             const matchingUser = allUsers.find(u => u.username === username);
                             if (matchingUser && matchingUser.role === 'ADMIN') return matchingUser;
                             throw bootstrapErr;
                        }
                    }
                    throw e;
                }
            }
            throw signInError;
        }
    } catch (e) {
        console.error("Login failed", e);
        return null;
    }
};

export const logout = async (): Promise<boolean> => {
    try {
        await signOut(auth);
        return true;
    } catch (e) {
        return false;
    }
};

export const subscribeToAuth = (callback: (user: User | null) => void) => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
            let userData = await getUserById(firebaseUser.uid);
            
            // Auto-recovery: if auth user is logged in but firestore doc is gone
            if (!userData && firebaseUser.email) {
                const username = firebaseUser.email.split('@')[0];
                userData = {
                    id: firebaseUser.uid,
                    username: username,
                    name: 'Usuário Restaurado',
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

