import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getAnalytics,
  isSupported,
  type Analytics,
} from "firebase/analytics";
import {
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

function createApp(): FirebaseApp {
  if (getApps().length) return getApps()[0]!;
  return initializeApp(firebaseConfig);
}

export const firebaseApp = createApp();

let authInstance: Auth | undefined;
export function getFirebaseAuth(): Auth {
  if (authInstance) return authInstance;
  if (typeof window === "undefined") {
    authInstance = getAuth(firebaseApp);
    return authInstance;
  }
  try {
    authInstance = initializeAuth(firebaseApp, {
      persistence: indexedDBLocalPersistence,
    });
  } catch {
    authInstance = getAuth(firebaseApp);
  }
  return authInstance;
}

let dbInstance: Firestore | undefined;
export function getDb(): Firestore {
  if (dbInstance) return dbInstance;
  if (typeof window === "undefined") {
    // Static export path: no persistent cache on the server.
    dbInstance = getFirestore(firebaseApp);
    return dbInstance;
  }
  dbInstance = initializeFirestore(firebaseApp, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
  return dbInstance;
}

/** Analytics only in the browser, when supported and online. Never blocks SSR/offline. */
export const analyticsReady: Promise<Analytics | null> =
  typeof window === "undefined"
    ? Promise.resolve(null)
    : !navigator.onLine
      ? Promise.resolve(null)
      : isSupported()
          .then((ok) => (ok ? getAnalytics(firebaseApp) : null))
          .catch(() => null);

export const ALLOWED_EMAIL =
  process.env.NEXT_PUBLIC_ALLOWED_EMAIL?.trim().toLowerCase() ?? "";
