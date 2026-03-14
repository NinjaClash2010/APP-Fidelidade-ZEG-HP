/// <reference types="vite/client" />
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAtvSkPuqm4BbLjyxNBLHyO6drFFBC4omA",
  authDomain: "zeg-hp-loyalty.firebaseapp.com",
  projectId: "zeg-hp-loyalty",
  storageBucket: "zeg-hp-loyalty.firebasestorage.app",
  messagingSenderId: "804854028669",
  appId: "1:804854028669:web:e8b9302de8d61d8079d414",
  measurementId: "G-MR199SWZFC"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
