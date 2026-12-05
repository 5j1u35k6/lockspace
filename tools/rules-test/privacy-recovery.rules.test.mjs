// Firestore rules: private birth dates and password recovery.
// Run with the other rules tests: npm test --prefix tools/rules-test
import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, writeBatch, collection, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-privacy', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const dbs = new Map();
const db = uid => dbs.get(uid) || dbs.set(uid, env.authenticatedContext(uid).firestore()).get(uid);
const anon = () => env.unauthenticatedContext().firestore();
const approved = { status: 'approved', proofReady: true };
const TODAY = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const lockProof = { status: 'pending', noteDate: TODAY, submittedAt: 'x' };
const HASH = 'a'.repeat(64);
const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWX';
const STATUS = 'Abcdefghijklmnopqrstuvwxyz012345';

async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'members', 'alice'), { username: 'alice', profile: { displayName: 'A' }, verification: approved, updatedAt: 'x' });
    await setDoc(doc(d, 'members', 'legacy'), { username: 'legacy', profile: { displayName: 'L', birthDate: '1990-01-01' }, verification: approved, updatedAt: 'x' });
    await setDoc(doc(d, 'memberPrivate', 'alice'), { birthDate: '1990-01-01', updatedAt: 'x' });
  });
}

test('birth dates stay out of the profile and are private', async () => {
  await seed();
  const newProfile = { username: 'carol', profile: { displayName: 'C' }, verification: { status: 'pending', proofReady: true }, lockProof, updatedAt: serverTimestamp() };
  const leaky = writeBatch(db('carol'));
  leaky.set(doc(db('carol'), 'members', 'carol'), { ...newProfile, profile: { displayName: 'C', birthDate: '1990-01-01' } });
  await assertFails(leaky.commit());
  const ok = writeBatch(db('carol'));
  ok.set(doc(db('carol'), 'memberPrivate', 'carol'), { birthDate: '1990-01-01', updatedAt: serverTimestamp() });
  ok.set(doc(db('carol'), 'members', 'carol'), newProfile);
  ok.set(doc(db('carol'), 'lockProofs', 'carol'), { dataUrl: 'data:image/jpeg;base64,AA', noteDate: TODAY, updatedAt: serverTimestamp() });
  await assertSucceeds(ok.commit());
  await assertFails(setDoc(doc(db('dave'), 'memberPrivate', 'dave'), { birthDate: '2020-01-01', updatedAt: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(db('alice'), 'memberPrivate', 'alice')));
  await assertFails(getDoc(doc(db('legacy'), 'memberPrivate', 'alice')));
  await assertFails(getDocs(collection(db('alice'), 'memberPrivate')));
});

test('a legacy profile can only be saved without its birth date', async () => {
  await seed();
  await assertFails(updateDoc(doc(db('legacy'), 'members', 'legacy'), { profile: { displayName: 'L2', birthDate: '1990-01-01' } }));
  const move = writeBatch(db('legacy'));
  move.set(doc(db('legacy'), 'memberPrivate', 'legacy'), { birthDate: '1990-01-01', updatedAt: serverTimestamp() });
  move.update(doc(db('legacy'), 'members', 'legacy'), { profile: { displayName: 'L' }, updatedAt: serverTimestamp() });
  await assertSucceeds(move.commit());
});

test('recovery keys are write-only hashes for their owner', async () => {
  await seed();
  await assertSucceeds(setDoc(doc(db('alice'), 'recoveryKeys', 'alice'), { hash: HASH, updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(db('alice'), 'recoveryKeys', 'alice'), { hash: 'plain', updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(db('legacy'), 'recoveryKeys', 'alice'), { hash: HASH, updatedAt: serverTimestamp() }));
  await assertFails(getDoc(doc(db('legacy'), 'recoveryKeys', 'alice')));
  await assertSucceeds(getDoc(doc(db('alice'), 'recoveryKeys', 'alice')));
});

test('anyone can file one reset request but nobody can read it', async () => {
  await seed();
  const SEALED = 'v1.' + 'A'.repeat(512) + '.' + 'B'.repeat(16) + '.' + 'C'.repeat(100) + '==';
  const request = { username: 'alice', sealed: SEALED, statusId: STATUS, createdAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(anon(), 'passwordResets', 'alice'), request));
  await assertFails(setDoc(doc(anon(), 'passwordResets', 'alice'), request));
  await assertFails(getDoc(doc(anon(), 'passwordResets', 'alice')));
  await assertFails(getDoc(doc(db('alice'), 'passwordResets', 'alice')));
  await assertFails(setDoc(doc(anon(), 'passwordResets', 'bob'), request));
  // Plain-text code/password are refused; only a sealed request is accepted.
  await assertFails(setDoc(doc(anon(), 'passwordResets', 'carol'), { username: 'carol', code: CODE, newPassword: 'NewPass!123', statusId: STATUS, createdAt: serverTimestamp() }));
  await assertFails(setDoc(doc(anon(), 'passwordResets', 'carol'), { ...request, username: 'carol', newPassword: 'NewPass!123' }));
  await assertFails(setDoc(doc(anon(), 'passwordResets', 'carol'), { ...request, username: 'carol', sealed: 'NewPass!123' }));
  await assertFails(setDoc(doc(anon(), 'passwordResets', 'carol'), { ...request, username: 'carol', sealed: 'v1.' + 'A'.repeat(2400) + '.AA.AA' }));
  await assertSucceeds(setDoc(doc(anon(), 'passwordResets', 'carol'), { ...request, username: 'carol' }));
  await assertSucceeds(getDoc(doc(anon(), 'passwordResetStatus', STATUS)));
  await assertFails(getDocs(collection(anon(), 'passwordResetStatus')));
  await assertFails(setDoc(doc(anon(), 'passwordResetStatus', STATUS), { status: 'done' }));
});

test.after(() => env.cleanup());
