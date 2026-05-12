import { signInWithEmailAndPassword, signOut, onAuthStateChanged, User as FirebaseUser, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from './firebase';
import { User } from "../types";
import { getUserById, getUsers, saveUser } from "./storageService";

export const login = async (username: string, password: string): Promise<User | null> => {
    try {
        const email = `${username}@thermoreport.app`;
        
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const userData = await getUserById(userCredential.user.uid);
            return userData || null;
        } catch (signInError: any) {
            // Handle first-time setup or missing Auth records for existing Firestore users
            if (signInError.code === 'auth/user-not-found' || signInError.code === 'auth/invalid-credential' || signInError.code === 'auth/invalid-login-credentials') {
                
                // Case 1: Seeded Admin (only if database is empty or has our seeded user)
                if (username === 'admin' && password === 'admin123456') {
                    const users = await getUsers();
                    // If we find the seed user or no users at all
                    if (users.length === 0 || users.some(u => u.username === 'admin')) {
                         const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                         const newUser: User = {
                             id: userCredential.user.uid,
                             username: 'admin',
                             name: 'Administrador Inicial',
                             role: 'ADMIN'
                         };
                         await saveUser(newUser);
                         return newUser;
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

