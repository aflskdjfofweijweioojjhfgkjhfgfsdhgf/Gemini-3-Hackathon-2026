import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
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
// Using placeholder values prevents the app from crashing entirely if env vars are missing.
// Auth operations will still fail with network errors, but the UI can handle that.
const firebaseConfig = {
  apiKey: getEnv("FIREBASE_API_KEY") || "AIzaSy_DUMMY_KEY_FOR_INITIALIZATION",
  authDomain: getEnv("FIREBASE_AUTH_DOMAIN") || "demo-project.firebaseapp.com",
  projectId: getEnv("FIREBASE_PROJECT_ID") || "demo-project",
  storageBucket: getEnv("FIREBASE_STORAGE_BUCKET") || "demo-project.appspot.com",
  messagingSenderId: getEnv("FIREBASE_MESSAGING_SENDER_ID") || "123456789",
  appId: getEnv("FIREBASE_APP_ID") || "1:123456789:web:abc12345",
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
try {
  if (typeof window !== 'undefined') {
    const reCaptchaSiteKey = getEnv('FIREBASE_RECAPTCHA_SITE_KEY');

    if (import.meta.env.DEV) {
      // DEVELOPMENT: Use Debug Token (bypasses reCAPTCHA domain check)
      // The token will be printed to console - add it to Firebase Console → App Check → Debug tokens
      // @ts-ignore
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = true; // Let Firebase generate and log the token

      initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider('6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI'), // Dummy key for dev
        isTokenAutoRefreshEnabled: true,
      });
      console.log('App Check: Initialized in DEBUG mode');

    } else if (reCaptchaSiteKey) {
      // PRODUCTION: Use Real reCAPTCHA Enterprise
      initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(reCaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
      console.log('App Check: Initialized with reCAPTCHA Enterprise');
    }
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
