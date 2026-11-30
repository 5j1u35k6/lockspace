export { initializeApp } from 'firebase/app';
export { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut, deleteUser, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
export { getFirestore, collection, doc, getDoc, getDocs, setDoc, writeBatch, addDoc, deleteDoc, query, where, orderBy, limit, startAfter, serverTimestamp } from 'firebase/firestore';

// A single HTTPS request avoids opening a snapshot stream for the login check.
import { getFirestore as getLiteFirestore, doc as liteDoc, getDoc as getLiteDoc } from 'firebase/firestore/lite';
export function readMemberProfile(app, uid) {
  return getLiteDoc(liteDoc(getLiteFirestore(app), 'members', uid));
}
