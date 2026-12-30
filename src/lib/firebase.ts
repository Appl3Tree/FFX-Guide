/// <reference types="vite/client" />
import type { FirebaseOptions } from 'firebase/app';
import type * as FirebaseAuthModule from 'firebase/auth';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import type * as FirebaseFirestoreModule from 'firebase/firestore/lite';
import type { Firestore } from 'firebase/firestore/lite';
import { firebaseAuthOrigin } from './firebaseAuthDomain';

export const GUIDE_SLUG = 'ff10' as const;

const env = import.meta.env ?? {};
const apiKey = (env.VITE_FIREBASE_API_KEY ?? '').trim();
const authDomain = (env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim();
const projectId = (env.VITE_FIREBASE_PROJECT_ID ?? '').trim();
const appId = (env.VITE_FIREBASE_APP_ID ?? '').trim();
const storageBucket = (env.VITE_FIREBASE_STORAGE_BUCKET ?? '').trim();
const messagingSenderId = (env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim();
const measurementId = (env.VITE_FIREBASE_MEASUREMENT_ID ?? '').trim();
const configuredSlug = (env.VITE_GUIDE_SLUG ?? GUIDE_SLUG).trim();

const safeAuthOrigin = firebaseAuthOrigin(authDomain);

export const firebaseEnabled: boolean = Boolean(
  apiKey &&
    safeAuthOrigin &&
    projectId &&
    appId &&
    configuredSlug === GUIDE_SLUG,
);

export interface FirebaseClients {
  auth: Auth;
  db: Firestore;
  googleProvider: GoogleAuthProvider;
  authModule: typeof FirebaseAuthModule;
  firestoreModule: typeof FirebaseFirestoreModule;
}

let clientsPromise: Promise<FirebaseClients | null> | null = null;

export async function loadFirebaseClients(): Promise<FirebaseClients | null> {
  if (!firebaseEnabled) {
    return null;
  }

  if (!clientsPromise) {
    clientsPromise = (async () => {
      const [appModule, authModule, firestoreModule] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth'),
        import('firebase/firestore/lite'),
      ]);

      const firebaseConfig: FirebaseOptions = {
        apiKey,
        authDomain: authDomain.toLowerCase(),
        projectId,
        appId,
        ...(storageBucket ? { storageBucket } : {}),
        ...(messagingSenderId ? { messagingSenderId } : {}),
        ...(measurementId ? { measurementId } : {}),
      };

      const app =
        appModule.getApps().length > 0
          ? appModule.getApps()[0]!
          : appModule.initializeApp(firebaseConfig);
      const auth = authModule.getAuth(app);
      const db = firestoreModule.getFirestore(app);
      const googleProvider = new authModule.GoogleAuthProvider();
      googleProvider.setCustomParameters({ prompt: 'select_account' });

      return {
        auth,
        db,
        googleProvider,
        authModule,
        firestoreModule,
      };
    })().catch((err) => {
      clientsPromise = null;
      throw err;
    });
  }

  return clientsPromise;
}
