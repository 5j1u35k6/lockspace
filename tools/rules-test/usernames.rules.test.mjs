// Firestore rules: public lookup of taken account names.
import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, deleteDoc, collection, serverTimestamp, writeBatch, updateDoc } from 'firebase/firestore';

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

test('admins request permanent removal only for deactivated non-admin members', async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'admins', 'boss'), { at: 1 });
    await setDoc(doc(d, 'admins', 'oldadmin'), { at: 1 });
    await setDoc(doc(d, 'members', 'gone'), { username: 'gone', deleted: true });
    await setDoc(doc(d, 'members', 'oldadmin'), { username: 'oldadmin', deleted: true });
    await setDoc(doc(d, 'members', 'active'), { username: 'active', profile: {} });
  });
  const req = by => ({ username: 'x', requestedBy: by, createdAt: serverTimestamp() });
  const boss = env.authenticatedContext('boss').firestore();
  await assertSucceeds(setDoc(doc(boss, 'accountDeletions', 'gone'), req('boss')));
  await assertFails(setDoc(doc(boss, 'accountDeletions', 'active'), req('boss')));
  await assertFails(setDoc(doc(boss, 'accountDeletions', 'oldadmin'), req('boss')));
  await assertFails(setDoc(doc(env.authenticatedContext('gone').firestore(), 'accountDeletions', 'gone'), req('gone')));
  await assertSucceeds(getDocs(collection(boss, 'accountDeletions')));
  await assertSucceeds(getDocs(collection(boss, 'deletedAccounts')));
  await assertFails(getDocs(collection(env.authenticatedContext('active').firestore(), 'deletedAccounts')));
  await assertFails(setDoc(doc(boss, 'deletedAccounts', 'gone'), { username: 'gone' }));
});

test('members delete their own account only by deactivating and filing the request together', async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'admins', 'boss'), { at: 1 });
    await setDoc(doc(d, 'members', 'boss'), { username: 'boss', profile: {} });
    await setDoc(doc(d, 'members', 'alice'), { username: 'alice', profile: {}, verification: { status: 'approved', proofReady: true } });
    await setDoc(doc(d, 'members', 'bob'), { username: 'bob', profile: {} });
  });
  const record = (uid, name, extra = {}) => ({ username: name, deleted: true, deletedAt: '2026-12-02T00:00:00.000Z',
    deactivation: { method: 'self-delete', byUid: uid, byName: name, reason: '', at: '2026-12-02T00:00:00.000Z', ...extra } });
  const req = uid => ({ username: 'x', requestedBy: uid, createdAt: serverTimestamp() });
  const selfDelete = (db, uid, name, member = record(uid, name), target = uid) => {
    const batch = writeBatch(db);
    batch.set(doc(db, 'members', target), member);
    batch.set(doc(db, 'accountDeletions', target), req(uid));
    return batch.commit();
  };
  const alice = as('alice', 'alice'), bob = as('bob', 'bob');
  // Not alone: the deactivation needs the request and the request needs the deactivation.
  await assertFails(setDoc(doc(alice, 'members', 'alice'), record('alice', 'alice')));
  await assertFails(setDoc(doc(alice, 'accountDeletions', 'alice'), req('alice')));
  // Not for someone else, not with another method or a renamed account.
  await assertFails(selfDelete(bob, 'bob', 'alice', record('bob', 'alice'), 'alice'));
  await assertFails(selfDelete(alice, 'alice', 'alice', record('alice', 'alice', { method: 'admin-delete' })));
  await assertFails(selfDelete(alice, 'alice', 'alice', { ...record('alice', 'alice'), username: 'other' }));
  await assertFails(selfDelete(alice, 'alice', 'alice', { ...record('alice', 'alice'), profile: {} }));
  // Admins cannot remove themselves this way.
  await assertFails(selfDelete(env.authenticatedContext('boss').firestore(), 'boss', 'boss'));
  await assertSucceeds(selfDelete(alice, 'alice', 'alice'));
  // A deactivated member cannot file again or reactivate.
  await assertFails(setDoc(doc(alice, 'accountDeletions', 'alice'), req('alice')));
  await assertFails(updateDoc(doc(alice, 'members', 'alice'), { deleted: false }));
});

test.after(() => env.cleanup());
