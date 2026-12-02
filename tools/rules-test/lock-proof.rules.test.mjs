// Firestore rules: lock-wearing proof at signup and on admin request (lock-proof.js).
import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-lockproof', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const db = uid => env.authenticatedContext(uid).firestore();
const TODAY = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const approved = { status: 'approved', proofReady: true };
const PHOTO = { dataUrl: 'data:image/jpeg;base64,AA', noteDate: TODAY };
const base = name => ({ username: name, profile: { displayName: name }, updatedAt: 'x' });

async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'admins', 'boss'), { role: 'admin' });
    await setDoc(doc(d, 'members', 'old'), { ...base('old'), verification: approved });
    await setDoc(doc(d, 'members', 'asked'), { ...base('asked'), verification: approved, lockProof: { status: 'requested' } });
    await setDoc(doc(d, 'members', 'boss'), { ...base('boss'), verification: approved });
    await setDoc(doc(d, 'submissions', 'boss_2026-01-01'), { ownerId: 'boss' });
  });
}
function signup(uid, { photo = true, lockProof = { status: 'pending', noteDate: TODAY, submittedAt: 'now' } } = {}) {
  const d = db(uid), b = writeBatch(d);
  b.set(doc(d, 'birthProofs', uid), { dataUrl: 'data:image/jpeg;base64,AA', updatedAt: serverTimestamp() });
  if (photo) b.set(doc(d, 'lockProofs', uid), { ...PHOTO, updatedAt: serverTimestamp() });
  b.set(doc(d, 'members', uid), { ...base(uid), verification: { status: 'pending', proofReady: true, submittedAt: 'now' }, ...(lockProof && { lockProof }), updatedAt: serverTimestamp() });
  return b.commit();
}
function upload(uid, noteDate = TODAY) {
  const d = db(uid), b = writeBatch(d);
  b.set(doc(d, 'lockProofs', uid), { dataUrl: 'data:image/jpeg;base64,AA', noteDate, updatedAt: serverTimestamp() });
  b.update(doc(d, 'members', uid), { lockProof: { status: 'pending', noteDate, submittedAt: 'now' }, updatedAt: serverTimestamp() });
  return b.commit();
}

test('signup needs the lock-wearing proof with today\'s date', async () => {
  await seed();
  await assertFails(signup('a', { lockProof: null }));
  await assertFails(signup('b', { photo: false }));
  await assertFails(signup('c', { lockProof: { status: 'approved', noteDate: TODAY, submittedAt: 'now' } }));
  await assertFails(signup('d', { lockProof: { status: 'pending', noteDate: '2020-01-01', submittedAt: 'now' } }));
  await assertSucceeds(signup('e'));
});

test('members an admin asked are locked out until approved; others are not', async () => {
  await seed();
  await assertSucceeds(getDoc(doc(db('old'), 'submissions', 'boss_2026-01-01')));
  await assertFails(getDoc(doc(db('asked'), 'submissions', 'boss_2026-01-01')));
  // A member cannot clear the request or approve themselves.
  await assertFails(updateDoc(doc(db('asked'), 'members', 'asked'), { lockProof: { status: 'approved' } }));
  await assertFails(updateDoc(doc(db('old'), 'members', 'old'), { lockProof: { status: 'approved' } }));
  await assertFails(upload('asked', '2020-01-01'));
  await assertSucceeds(upload('asked'));
  await assertFails(getDoc(doc(db('asked'), 'submissions', 'boss_2026-01-01')));
  // Only the member and admins see the photo.
  await assertSucceeds(getDoc(doc(db('asked'), 'lockProofs', 'asked')));
  await assertFails(getDoc(doc(db('old'), 'lockProofs', 'asked')));
  await assertSucceeds(getDoc(doc(db('boss'), 'lockProofs', 'asked')));
  // The admin approves and deletes the photo; access comes back.
  await assertSucceeds(updateDoc(doc(db('boss'), 'members', 'asked'), { 'lockProof.status': 'approved', 'lockProof.reviewedAt': serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(db('boss'), 'lockProofs', 'asked')));
  await assertSucceeds(getDoc(doc(db('asked'), 'submissions', 'boss_2026-01-01')));
  // Profile edits still work without touching lockProof.
  await assertSucceeds(updateDoc(doc(db('asked'), 'members', 'asked'), { profile: { displayName: 'new' }, updatedAt: serverTimestamp() }));
});
test('only an admin registers their own admin push device', async () => {
  await seed();
  const sub = { endpoint: 'https://push.example/1', p256dh: 'k', auth: 'a', updatedAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(db('boss'), 'adminPushSubscriptions', 'boss'), sub));
  await assertFails(setDoc(doc(db('old'), 'adminPushSubscriptions', 'old'), sub));
  await assertFails(setDoc(doc(db('boss'), 'adminPushSubscriptions', 'other'), sub));
  await assertFails(getDoc(doc(db('old'), 'adminPushSubscriptions', 'boss')));
  await assertSucceeds(deleteDoc(doc(db('boss'), 'adminPushSubscriptions', 'boss')));
});
test.after(() => env.cleanup());
