import {
    collection,
    doc,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    serverTimestamp,
    Timestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UnifiedArticle, Collection, ResearchThread, ChatMsg, ChatSession } from '@/services/types';

// Helper to get subcollection reference
const getUserCollection = (userId: string, collectionName: string) => {
    return collection(db, 'users', userId, collectionName);
};

// --- Articles ---

export const getArticles = async (userId: string): Promise<UnifiedArticle[]> => {
    const q = query(getUserCollection(userId, 'articles'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UnifiedArticle));
};

export const addArticle = async (userId: string, article: Omit<UnifiedArticle, 'id'>) => {
    const docRef = await addDoc(getUserCollection(userId, 'articles'), {
        ...article,
        createdAt: serverTimestamp()
    });
    return { id: docRef.id, ...article };
};

export const deleteArticle = async (userId: string, articleId: string) => {
    await deleteDoc(doc(db, 'users', userId, 'articles', articleId));
};

// --- Collections ---

export const getCollections = async (userId: string): Promise<Collection[]> => {
    const q = query(getUserCollection(userId, 'collections'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Collection));
};

export const addCollection = async (userId: string, collectionData: Omit<Collection, 'id'>) => {
    const docRef = await addDoc(getUserCollection(userId, 'collections'), {
        ...collectionData,
        createdAt: serverTimestamp()
    });
    return { id: docRef.id, ...collectionData };
};

export const updateCollection = async (userId: string, collectionId: string, updates: Partial<Collection>) => {
    const docRef = doc(db, 'users', userId, 'collections', collectionId);
    await updateDoc(docRef, updates);
};

export const deleteCollection = async (userId: string, collectionId: string) => {
    await deleteDoc(doc(db, 'users', userId, 'collections', collectionId));
};

// --- Threads ---

export const getThreads = async (userId: string): Promise<ResearchThread[]> => {
    const q = query(getUserCollection(userId, 'threads'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ResearchThread));
};

export const addThread = async (userId: string, thread: Omit<ResearchThread, 'id'>) => {
    const docRef = await addDoc(getUserCollection(userId, 'threads'), {
        ...thread,
        createdAt: serverTimestamp()
    });
    return { id: docRef.id, ...thread };
};

export const updateThread = async (userId: string, threadId: string, updates: Partial<ResearchThread>) => {
    const docRef = doc(db, 'users', userId, 'threads', threadId);
    await updateDoc(docRef, updates);
};

export const deleteThread = async (userId: string, threadId: string) => {
    await deleteDoc(doc(db, 'users', userId, 'threads', threadId));
};

// --- Chat Sessions ---

export const getChatSessions = async (userId: string): Promise<ChatSession[]> => {
    const q = query(getUserCollection(userId, 'chatSessions'), orderBy('updatedAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ChatSession));
};

export const addChatSession = async (userId: string, session: Omit<ChatSession, 'id'>) => {
    const docRef = await addDoc(getUserCollection(userId, 'chatSessions'), {
        ...session,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    });
    return { id: docRef.id, ...session };
};

export const updateChatSession = async (userId: string, sessionId: string, updates: Partial<ChatSession>) => {
    const docRef = doc(db, 'users', userId, 'chatSessions', sessionId);
    await updateDoc(docRef, { ...updates, updatedAt: serverTimestamp() });
};

export const deleteChatSession = async (userId: string, sessionId: string) => {
    await deleteDoc(doc(db, 'users', userId, 'chatSessions', sessionId));
};
