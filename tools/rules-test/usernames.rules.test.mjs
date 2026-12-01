// Firestore rules: public lookup of taken account names.
import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, deleteDoc, collection } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-usernames', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const as = (uid, name) => env.authenticatedContext(uid, { email: `${name}@members.lockspace.app` }).firestore();

test('anyone can check one name, nobody can list names', async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), 'usernames', 'alice'), { uid: 'u1' }));
  const visitor = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(visitor, 'usernames', 'alice')));
  await assertSucceeds(getDoc(doc(visitor, 'usernames', 'nobody')));
  await assertFails(getDocs(collection(visitor, 'usernames')));
});

test('only the owner of the account email claims a name', async () => {
  await env.clearFirestore();
  await assertSucceeds(setDoc(doc(as('u1', 'alice'), 'usernames', 'alice'), { uid: 'u1' }));
  await assertSucceeds(setDoc(doc(as('u1', 'alice'), 'usernames', 'alice'), { uid: 'u1' }));
  await assertFails(setDoc(doc(as('u2', 'bob'), 'usernames', 'carol'), { uid: 'u2' }));
  await assertFails(setDoc(doc(as('u2', 'bob'), 'usernames', 'bob'), { uid: 'u1' }));
  await assertFails(setDoc(doc(as('u2', 'bob'), 'usernames', 'bob'), { uid: 'u2', extra: 1 }));
  await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'usernames', 'dave'), { uid: 'x' }));
});

test('owner frees the name; others cannot', async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), 'usernames', 'alice'), { uid: 'u1' }));
  await assertFails(deleteDoc(doc(as('u2', 'bob'), 'usernames', 'alice')));
  await assertSucceeds(deleteDoc(doc(as('u1', 'alice'), 'usernames', 'alice')));
});

test('admins can list admins; members cannot', async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => { await setDoc(doc(ctx.firestore(), 'admins', 'boss'), { at: 1 }); await setDoc(doc(ctx.firestore(), 'admins', 'boss2'), { at: 1 }); });
  await assertSucceeds(getDocs(collection(env.authenticatedContext('boss').firestore(), 'admins')));
  await assertFails(getDocs(collection(env.authenticatedContext('member').firestore(), 'admins')));
  await assertSucceeds(getDoc(doc(env.authenticatedContext('member').firestore(), 'admins', 'member')));
});

test.after(() => env.cleanup());
