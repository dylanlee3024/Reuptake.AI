import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { User } from '@/services/types'; // Assuming User type matches or we define a FirestoreUser type

export const createUserDocument = async (user: User) => {
    if (!user.id) return;

    const userRef = doc(db, 'users', user.id);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        await setDoc(userRef, {
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL || '',
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
            settings: {
                theme: 'system',
                notifications: true
            }
        });
    } else {
        // Update last login
        await updateDoc(userRef, {
            lastLogin: serverTimestamp()
        });
    }
};

export const updateUserProfile = async (userId: string, data: Partial<User>) => {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
        ...data,
        updatedAt: serverTimestamp()
    });
};
