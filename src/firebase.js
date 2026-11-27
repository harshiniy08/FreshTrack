
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getMessaging, isSupported } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyDwojl43HswS2WtvqQ5P6H1PjCQ8Kr3OtE",
  authDomain: "freshtrack-d5159.firebaseapp.com",
  projectId: "freshtrack-d5159",
  storageBucket: "freshtrack-d5159.firebasestorage.app",
  messagingSenderId: "362445858572",
  appId: "1:362445858572:web:b06622225a2d4bd9008b29",
  measurementId: "G-K00L5RC4HJ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const db = getFirestore(app);

export const messagingPromise = isSupported().then((supported) => {
  return supported ? getMessaging(app) : null;
});
