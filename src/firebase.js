import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: "AIzaSyAy8PWp6NMMGxzZ-No-19c1DK_Xqk2TYO4",
  authDomain: "safora-50b6b.firebaseapp.com",
  projectId: "safora-50b6b",
  storageBucket: "safora-50b6b.firebasestorage.app",
  messagingSenderId: "466258675483",
  appId: "1:466258675483:web:90938ebec41e001b28f5be"
}

const app = initializeApp(firebaseConfig)

export const firebaseReady = true
export const auth = getAuth(app)
export const db = getFirestore(app)
export const storage = getStorage(app)
