import React, { createContext, useContext, useEffect, useState } from 'react';
import {
    User as FirebaseUser,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut as firebaseSignOut,
    updateProfile,
    GoogleAuthProvider,
    signInWithPopup
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { db } from '@/lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { User } from '@/services/types';
import { createUserDocument } from '@/services/userService';

interface AuthContextType {
    user: User | null;
    loading: boolean;
    isAuthenticated: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, displayName: string) => Promise<void>;
    signInWithGoogle: () => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within an AuthProvider');
    return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                const newUser: User = {
                    id: firebaseUser.uid,
                    email: firebaseUser.email,
                    displayName: firebaseUser.displayName,
                    initials: getInitials(firebaseUser.displayName || firebaseUser.email || ""),
                    photoURL: firebaseUser.photoURL
                };
                setUser(newUser);
                // Track usage / update user doc
                try {
                    await createUserDocument(newUser);
                } catch (error) {
                    console.error("Failed to update user document", error);
                }
            } else {
                setUser(null);
            }
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    const signIn = async (email: string, password: string) => {
        await signInWithEmailAndPassword(auth, email, password);
    };

    const signUp = async (email: string, password: string, displayName: string) => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName });

        // Create user document in Firestore - standard email/pass flow
        // The onAuthStateChanged will also trigger, but we explicit set here for immediate usage? 
        // Actually onAuthStateChanged is enough, but setting name here ensures it's ready.
        // We can keep specific logic if needed, but onAuthStateChanged handles the main sync.

        // Let's rely on onAuthStateChanged for the user Doc creation to be consistent for Google Auth too.
        // But we DO need to set the display name on the profile *before* the auth state change fires fully 
        // if we want it to be perfectly sync, but updateProfile is async.
        // The existing code did explicit doc creation. I'll leave it for signUp to be safe,
        // but Google Auth relies on onAuthStateChanged.

        const userRef = doc(db, 'users', userCredential.user.uid);
        await setDoc(userRef, {
            uid: userCredential.user.uid,
            email,
            displayName,
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
        });
    };

    const signInWithGoogle = async () => {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
        // User doc creation handled by onAuthStateChanged
    };

    const signOut = async () => {
        await firebaseSignOut(auth);
    };

    const value = {
        user,
        loading,
        isAuthenticated: !!user,
        signIn,
        signUp,
        signInWithGoogle,
        signOut
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
