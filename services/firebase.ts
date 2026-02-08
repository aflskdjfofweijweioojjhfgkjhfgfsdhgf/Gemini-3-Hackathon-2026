import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { Auth, getAuth, GoogleAuthProvider } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Functions, getFunctions } from 'firebase/functions';
import { getRemoteConfig, RemoteConfig } from 'firebase/remote-config';
import { FirebaseStorage, getStorage } from 'firebase/storage';



// --- Configuration Helper ---
const getEnv = (key: string): string | undefined => {
  const prefixes = ['', 'VITE_', 'REACT_APP_'];

  // Try import.meta.env (Vite)
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      for (const prefix of prefixes) {
        // @ts-ignore
        const val = import.meta.env[`${prefix}${key}`];
        if (val) return val;
      }
    }
  } catch (e) { /* ignore */ }

  // Try process.env (Webpack/CRA/Next)
  try {
    if (typeof process !== 'undefined' && process.env) {
      for (const prefix of prefixes) {
        const val = process.env[`${prefix}${key}`];
        if (val) return val;
      }
    }
  } catch (e) { /* ignore */ }

  return undefined;
};

// --- Configuration ---
// Firebase client config values are public by design — security is enforced
// server-side via Security Rules and App Check, not by hiding these keys.
const firebaseConfig = {
  apiKey: "AIzaSyBKjiFY4vYJzig4VoJ2glVAlIMc1Dq0Dac",
  authDomain: "authcareers.firebaseapp.com",
  projectId: "authcareers",
  storageBucket: "authcareers.firebasestorage.app",
  messagingSenderId: "986505646432",
  appId: "1:986505646432:web:a9d7a86cc8a5370a934e05",
};

// --- Singleton Initialization ---
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let functions: Functions;
let storage: FirebaseStorage;
let remoteConfig: RemoteConfig;
const googleProvider = new GoogleAuthProvider();

// Initialize App
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

// Initialize Services
// We initialize these directly. If they fail, it's better to fail hard here 
// than to export undefined variables that crash React components later.

// Initialize App Check BEFORE other services
// Key source: New reCAPTCHA v3 key pair (site key here, secret key in Firebase Console → App Check)
const RECAPTCHA_SITE_KEY = '6LdKOGQsAAAAAJ6ZKCgNCsrucvZyBNb7J3h27a4k';

try {
  if (typeof window !== 'undefined') {
    if (import.meta.env.DEV) {
      // @ts-ignore
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }

    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
    console.log('App Check: Initialized with reCAPTCHA v3');
  }
} catch (appCheckError) {
  console.warn('App Check init failed:', appCheckError);
}

auth = getAuth(app);
db = getFirestore(app);
functions = getFunctions(app);
storage = getStorage(app);



try {
  // Remote Config is optional, handle failure gracefully
  if (typeof window !== 'undefined') {
    remoteConfig = getRemoteConfig(app);
    remoteConfig.settings.minimumFetchIntervalMillis = 3600000;
    remoteConfig.defaultConfig = {
      resume_parsing_prompt: "",
    };
  }
} catch (rcError) {
  console.warn("Remote Config init failed:", rcError);
}

export { auth, db, functions, googleProvider, remoteConfig, storage };
