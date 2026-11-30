// Admin bundle. Firestore Lite supports every call the admin console makes, including runTransaction.
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
export { initializeApp } from 'firebase/app';
export { signInWithEmailAndPassword, onAuthStateChanged, signOut, setPersistence, browserSessionPersistence } from 'firebase/auth';
export { getFirestore, collection, doc, getDoc, getDocs, query, where, setDoc, updateDoc, deleteDoc, serverTimestamp, runTransaction } from 'firebase/firestore/lite';

const auths = new WeakMap();
export function getAuth(app) {
  if (!auths.has(app)) auths.set(app, initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence] }));
  return auths.get(app);
}
