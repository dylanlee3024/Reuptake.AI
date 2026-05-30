import admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

// Initialize Firebase Admin SDK
// Option 1: Service account key file (recommended for local dev)
// Option 2: GOOGLE_APPLICATION_CREDENTIALS env var
// Option 3: Application Default Credentials (on GCP)

let initialized = false;

function initializeFirebaseAdmin() {
    if (initialized) return;

    try {
        // Try loading service account from file
        const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');
        if (fs.existsSync(serviceAccountPath)) {
            const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf-8'));
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
            });
            console.log('🔥 Firebase Admin initialized with service account key');
        } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
            admin.initializeApp();
            console.log('🔥 Firebase Admin initialized with GOOGLE_APPLICATION_CREDENTIALS');
        } else {
            // Try default credentials (works on GCP, Firebase hosting, etc.)
            admin.initializeApp();
            console.log('🔥 Firebase Admin initialized with default credentials');
        }
        initialized = true;
    } catch (error) {
        console.error('❌ Failed to initialize Firebase Admin:', error);
        throw error;
    }
}

initializeFirebaseAdmin();

export const adminDb = admin.firestore();
export const adminAuth = admin.auth();
export default admin;
