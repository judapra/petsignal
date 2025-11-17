
"use client";

// Import the functions you need from the SDKs you need
import {initializeApp, getApp, getApps} from "firebase/app";
import {initializeAppCheck, ReCaptchaV3Provider, onTokenChanged} from "firebase/app-check";
import {getAuth} from "firebase/auth";
import {getFirestore, enableMultiTabIndexedDbPersistence} from "firebase/firestore";
import {getStorage} from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "petlife-njkd8",
  "appId": "1:376073478091:web:1091b96a54023e39af604e",
  "storageBucket": "petlife-njkd8.appspot.com",
  "apiKey": "AIzaSyDiQXTO48jCMTg16EbbGyFC7SvR7jRArOk",
  "authDomain": "petlife-njkd8.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "376073478091",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

const db = getFirestore(app);
// This check ensures that persistence is only enabled on the client-side.
if (typeof window !== "undefined") {
  enableMultiTabIndexedDbPersistence(db).catch((err) => {
    if (err.code == "failed-precondition") {
      console.log("Falha ao ativar persistência em múltiplas abas: pré-condição falhou.");
    } else if (err.code == "unimplemented") {
      console.log("O navegador atual não suporta persistência em múltiplas abas.");
    }
  });
}


// Initialize App Check - This should also only run on the client
if (typeof window !== "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  const appCheck = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider("6LdVuMorAAAAACVvNKg4vkB_XdclwsPMYNRAw3Lr"),
    isTokenAutoRefreshEnabled: true
  });
  
  onTokenChanged(appCheck, (token) => {
    if (token) {
        console.log("App Check token changed:", token);
    }
});
}

// Correctly get auth instance
const auth = getAuth(app);
const storage = getStorage(app);

// Export a function to get the auth instance, which is safer.
const getFirebaseAuth = () => auth;

export {getFirebaseAuth, db, storage, app};
