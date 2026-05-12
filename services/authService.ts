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
            
            // If Firestore record is missing but Auth exists, restore it (rarity)
            if (!userData) {
                const restoredUser: User = {
                    id: userCredential.user.uid,
                    username: username,
                    name: 'Usuário Restaurado',
                    role: 'ADMIN' // Default to admin for safety if auth exists but firestore died
                };
                await saveUser(restoredUser);
                return restoredUser;
            }
            return userData;
        } catch (signInError: any) {
            // Handle first-time setup or missing Auth records
            if (signInError.code === 'auth/user-not-found' || signInError.code === 'auth/invalid-credential' || signInError.code === 'auth/invalid-login-credentials') {
                
                // Only auto-seed if strictly using the hardcoded default and DB is empty-ish
                if (username === 'admin' && password === 'admin123456') {
                    const users = await getUsers();
                    if (users.length === 0 || !users.some(u => u.username === 'admin')) {
                         return await bootstrapAdmin(username, password);
                    }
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
            const userData = await getUserById(firebaseUser.uid);
            callback(userData || null);
        } else {
            callback(null);
        }
    });
};

