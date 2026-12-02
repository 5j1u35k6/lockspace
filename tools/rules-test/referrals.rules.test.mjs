// Firestore rules: invite-a-friend codes and referral records.
import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, deleteDoc, writeBatch, collection, query, where, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-referrals', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const db = uid => env.authenticatedContext(uid).firestore();
const member = name => ({ username: name, profile: { displayName: name }, verification: { status: 'pending', proofReady: true }, updatedAt: 'x' });
const TODAY = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const withLockProof = name => ({ ...member(name), lockProof: { status: 'pending', noteDate: TODAY, submittedAt: 'x' } });
const CODE = 'ABCD2345', CODE2 = 'WXYZ6789';

async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    for (const name of ['alice', 'bob', 'old']) await setDoc(doc(d, 'members', name), member(name));
    await setDoc(doc(d, 'referralCodes', CODE), { ownerId: 'alice', createdAt: new Date() });
    await setDoc(doc(d, 'memberReferrals', 'alice'), { code: CODE, createdAt: new Date() });
  });
}
function createCode(uid, code) {
  const d = db(uid), b = writeBatch(d);
  b.set(doc(d, 'referralCodes', code), { ownerId: uid, createdAt: serverTimestamp() });
  b.set(doc(d, 'memberReferrals', uid), { code, createdAt: serverTimestamp() });
  return b.commit();
}
function register(uid, referral, { withMember = true } = {}) {
  const d = db(uid), b = writeBatch(d);
  if (withMember) {
    b.set(doc(d, 'members', uid), withLockProof(uid));
    b.set(doc(d, 'lockProofs', uid), { dataUrl: 'data:image/jpeg;base64,AA', noteDate: TODAY, updatedAt: serverTimestamp() });
  }
  b.set(doc(d, 'referrals', uid), { createdAt: serverTimestamp(), ...referral });
  return b.commit();
}

test('members create one code, together with their pointer', async () => {
  await seed();
  await assertSucceeds(createCode('bob', CODE2));
  await assertFails(createCode('alice', 'QQQQ2222'));
  await assertFails(createCode('stranger', 'RRRR3333'));
  const d = db('old');
  await assertFails(setDoc(doc(d, 'referralCodes', 'SSSS4444'), { ownerId: 'old', createdAt: serverTimestamp() }));
  await assertFails(createCode('old', 'bad-code'));
  await assertSucceeds(getDoc(doc(db('newbie'), 'referralCodes', CODE)));
  await assertFails(getDoc(doc(db('bob'), 'memberReferrals', 'alice')));
});

test('a referral is recorded only with a first registration and the right inviter', async () => {
  await seed();
  await assertFails(register('n1', { inviterId: 'bob', code: CODE }));
  await assertFails(register('n2', { inviterId: 'alice', code: CODE }, { withMember: false }));
  await assertFails(register('old', { inviterId: 'alice', code: CODE }));
  await assertFails(register('alice', { inviterId: 'alice', code: CODE }));
  await assertFails(register('n3', { inviterId: 'alice', code: 'NOPE2345' }));
  await assertSucceeds(register('n4', { inviterId: 'alice', code: CODE }));
  await assertFails(setDoc(doc(db('n4'), 'referrals', 'n4'), { inviterId: 'alice', code: CODE, createdAt: serverTimestamp() }));
});

test('the inviter can list their referrals; others cannot', async () => {
  await seed();
  await assertSucceeds(register('n5', { inviterId: 'alice', code: CODE }));
  await assertSucceeds(getDocs(query(collection(db('alice'), 'referrals'), where('inviterId', '==', 'alice'))));
  await assertFails(getDocs(query(collection(db('bob'), 'referrals'), where('inviterId', '==', 'alice'))));
  await assertSucceeds(getDoc(doc(db('n5'), 'referrals', 'n5')));
  await assertSucceeds(deleteDoc(doc(db('n5'), 'referrals', 'n5')));
});

test.after(() => env.cleanup());
