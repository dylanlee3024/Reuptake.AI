import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Basic validation to prevent white screen crash
if (!firebaseConfig.apiKey) {
    console.error("Firebase API Key is missing! The app will not function correctly.");
    // We'll let it proceed to initializeApp so we don't break exports, 
    // but the SDK might throw. 
    // Actually, providing a dummy object if missing might save the render.
}

// Fallback to prevent immediate crash if keys are missing (so UI can show error)
if (!firebaseConfig.apiKey) {
    // This allows the app to load, but auth/db calls will fail gracefully or with specific errors
    // rather than crashing the entire module evaluation.
    Object.assign(firebaseConfig, {
        apiKey: "dummy-key",
        authDomain: "dummy.firebaseapp.com",
        projectId: "dummy-project"
    });
}

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Analytics requires a valid appId — skip if missing to prevent crash
export const analytics = firebaseConfig.appId && firebaseConfig.appId !== "dummy-key"
  ? getAnalytics(app)
  : null;
