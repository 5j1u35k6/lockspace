// Member site bundle. Uses Firestore Lite (REST, no realtime listeners or local cache) and
// email/password auth without the popup/redirect resolver, so unused SDK code is tree-shaken.
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence } from 'firebase/auth';
import { getFirestore as getLiteFirestore, doc as liteDoc, getDoc as getLiteDoc } from 'firebase/firestore/lite';
export { initializeApp } from 'firebase/app';
export { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut, deleteUser, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
export { getFirestore, collection, doc, getDoc, getDocs, setDoc, writeBatch, addDoc, deleteDoc, query, where, orderBy, limit, startAfter, serverTimestamp } from 'firebase/firestore/lite';

// Same persistence order as the SDK's getAuth(), so existing sign-ins keep working.
const auths = new WeakMap();
export function getAuth(app) {
  if (!auths.has(app)) auths.set(app, initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence] }));
  return auths.get(app);
}

export function readMemberProfile(app, uid) {
  return getLiteDoc(liteDoc(getLiteFirestore(app), 'members', uid));
}
