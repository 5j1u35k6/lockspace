import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, deleteDoc, writeBatch, collection, query, where, Timestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-lockspace', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const db = uid => env.authenticatedContext(uid).firestore();
const member = name => ({ username: name, profile: { displayName: name }, verification: { status: 'approved', proofReady: true }, updatedAt: 'x' });
const day = Date.now() + 86400000;
const PROOF = { dataUrl: 'data:image/jpeg;base64,AA', updatedAt: 'x' };
const khProfile = name => ({ username: name, displayName: 'N', adultConfirmed: true, birthDate: '1990-01-01', verification: { status: 'pending', proofReady: true, submittedAt: 'x' }, createdAt: 'x' });
function signUpKeyholder(uid, profile = khProfile(uid), { proof = true } = {}) {
  const d = db(uid), b = writeBatch(d);
  if (proof) b.set(doc(d, 'birthProofs', uid), PROOF);
  b.set(doc(d, 'keyholders', uid), profile);
  return b.commit();
}
const CODE = 'ABCDEFGHJKLM', CODE2 = 'ZZZZZZZZZZZ2', EXPIRED = 'EXPEXPEXPEXP';

async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    for (const id of ['wearer', 'other', 'memberkh']) await setDoc(doc(d, 'members', id), member(id));
    await setDoc(doc(d, 'keyholders', 'kh'), { ...khProfile('kh'), verification: { status: 'approved', proofReady: true, submittedAt: 'x' } });
    await setDoc(doc(d, 'keyholders', 'pendingkh'), khProfile('pendingkh'));
    await setDoc(doc(d, 'keyholders', 'legacykh'), { username: 'legacykh', displayName: 'L', adultConfirmed: true, createdAt: 'x' });
    await setDoc(doc(d, 'submissions', 'wearer_2026-11-29'), { ownerId: 'wearer', imageDataUrl: 'data:image/jpeg;base64,AA' });
    await setDoc(doc(d, 'submissions', 'other_2026-11-29'), { ownerId: 'other' });
    await setDoc(doc(d, 'keyholderInvites', EXPIRED), { wearerId: 'other', wearerName: 'other', status: 'open', createdAt: 'x', expiresAt: Timestamp.fromMillis(Date.now() - 1000) });
  });
}
const invite = { wearerId: 'wearer', wearerName: 'W', status: 'open', createdAt: 'x' };
function accept(d, uid, code, wearerId = 'wearer', { updateInvite = true } = {}) {
  const b = writeBatch(d);
  b.set(doc(d, 'keyholderLinks', wearerId), { wearerId, keyholderId: uid, wearerName: 'W', keyholderName: 'K', inviteCode: code, createdAt: 'x' });
  if (updateInvite) b.update(doc(d, 'keyholderInvites', code), { status: 'accepted', keyholderId: uid, acceptedAt: 'x' });
  return b.commit();
}
async function linked(uid = 'kh') {
  await assertSucceeds(setDoc(doc(db('wearer'), 'keyholderInvites', CODE), { ...invite, expiresAt: new Date(day) }));
  await assertSucceeds(accept(db(uid), uid, CODE));
}

test('keyholder-only account creation needs a birth proof and starts pending', async () => {
  await seed();
  await assertSucceeds(signUpKeyholder('newkh'));
  // No proof photo, self-approval, under 18, or the old checkbox-only shape are refused.
  await assertFails(signUpKeyholder('a1', khProfile('a1'), { proof: false }));
  await assertFails(signUpKeyholder('a2', { ...khProfile('a2'), verification: { status: 'approved', proofReady: true, submittedAt: 'x' } }));
  await assertFails(signUpKeyholder('a3', { ...khProfile('a3'), birthDate: `${new Date().getUTCFullYear() - 10}-01-01` }));
  await assertFails(signUpKeyholder('a4', { username: 'a4a', displayName: 'N', adultConfirmed: true, createdAt: 'x' }));
  await assertFails(signUpKeyholder('wearer', khProfile('wearer')));
  await assertFails(getDoc(doc(db('wearer'), 'keyholders', 'kh')));
  await assertFails(getDoc(doc(db('wearer'), 'birthProofs', 'newkh')));
});

test('keyholder review: no self-approval, resubmit after rejection, proof deletable', async () => {
  await seed();
  const verification = { status: 'approved', proofReady: true, submittedAt: 'y' };
  await assertFails(setDoc(doc(db('pendingkh'), 'keyholders', 'pendingkh'), { verification }, { merge: true }));
  await assertSucceeds(setDoc(doc(db('pendingkh'), 'keyholders', 'pendingkh'), { displayName: 'Renamed' }, { merge: true }));
  // Older checkbox-only account adds a proof and goes to review.
  const d = db('legacykh'), b = writeBatch(d);
  b.set(doc(d, 'birthProofs', 'legacykh'), PROOF);
  b.set(doc(d, 'keyholders', 'legacykh'), { birthDate: '1990-01-01', verification: { status: 'pending', proofReady: true, submittedAt: 'y' } }, { merge: true });
  await assertSucceeds(b.commit());
  // An approved account cannot reset itself to pending.
  const k = db('kh'), b2 = writeBatch(k);
  b2.set(doc(k, 'birthProofs', 'kh'), PROOF);
  b2.set(doc(k, 'keyholders', 'kh'), { birthDate: '1991-01-01', verification: { status: 'pending', proofReady: true, submittedAt: 'z' } }, { merge: true });
  await assertFails(b2.commit());
  await assertSucceeds(deleteDoc(doc(db('legacykh'), 'birthProofs', 'legacykh')));
});

test('unapproved keyholders cannot accept invites or see a wearer', async () => {
  await seed();
  await assertSucceeds(setDoc(doc(db('wearer'), 'keyholderInvites', CODE), { ...invite, expiresAt: new Date(day) }));
  await assertFails(accept(db('pendingkh'), 'pendingkh', CODE));
  await assertFails(accept(db('legacykh'), 'legacykh', CODE));
  // A link made before review existed stops working until approval.
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'keyholderLinks', 'wearer'), { wearerId: 'wearer', keyholderId: 'legacykh', wearerName: 'W', keyholderName: 'L', inviteCode: CODE, createdAt: 'x' });
  });
  await assertFails(getDoc(doc(db('legacykh'), 'submissions', 'wearer_2026-11-29')));
  await assertFails(setDoc(doc(db('legacykh'), 'keyholderTasks', 'tx'), { wearerId: 'wearer', keyholderId: 'legacykh', instruction: 'xx', dueDate: '2026-12-01', status: 'assigned', createdAt: 'x' }));
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'keyholders', 'legacykh'), { verification: { status: 'approved', proofReady: true, submittedAt: 'x' } }, { merge: true });
  });
  await assertSucceeds(getDoc(doc(db('legacykh'), 'submissions', 'wearer_2026-11-29')));
});

test('invites: create, limits, list', async () => {
  await seed();
  await assertSucceeds(setDoc(doc(db('wearer'), 'keyholderInvites', CODE), { ...invite, expiresAt: new Date(day) }));
  await assertFails(setDoc(doc(db('wearer'), 'keyholderInvites', CODE2), { ...invite, expiresAt: new Date(Date.now() + 10 * 86400000) }));
  await assertFails(setDoc(doc(db('wearer'), 'keyholderInvites', 'short'), { ...invite, expiresAt: new Date(day) }));
  await assertFails(setDoc(doc(db('kh'), 'keyholderInvites', CODE2), { ...invite, wearerId: 'kh', expiresAt: new Date(day) }));
  await assertFails(setDoc(doc(db('other'), 'keyholderInvites', CODE2), { ...invite, expiresAt: new Date(day) }));
  await assertSucceeds(getDocs(query(collection(db('wearer'), 'keyholderInvites'), where('wearerId', '==', 'wearer'))));
  await assertFails(getDocs(query(collection(db('kh'), 'keyholderInvites'), where('wearerId', '==', 'wearer'))));
  await assertSucceeds(getDoc(doc(db('kh'), 'keyholderInvites', CODE)));
});

test('accepting is single-use and requires the invite update', async () => {
  await seed();
  await assertSucceeds(setDoc(doc(db('wearer'), 'keyholderInvites', CODE), { ...invite, expiresAt: new Date(day) }));
  await assertFails(accept(db('kh'), 'kh', CODE, 'wearer', { updateInvite: false }));
  await assertFails(accept(db('wearer'), 'wearer', CODE));
  await assertFails(accept(db('kh'), 'kh', CODE, 'other'));
  await assertFails(accept(db('nobody'), 'nobody', CODE));
  await assertSucceeds(accept(db('kh'), 'kh', CODE));
  await assertFails(accept(db('memberkh'), 'memberkh', CODE));
  await assertFails(accept(db('kh'), 'kh', EXPIRED, 'other'));
});

test('revoked invite cannot be accepted; member can be keyholder', async () => {
  await seed();
  await assertSucceeds(setDoc(doc(db('wearer'), 'keyholderInvites', CODE), { ...invite, expiresAt: new Date(day) }));
  await assertFails(setDoc(doc(db('kh'), 'keyholderInvites', CODE), { status: 'revoked' }, { merge: true }));
  await assertSucceeds(setDoc(doc(db('wearer'), 'keyholderInvites', CODE), { status: 'revoked' }, { merge: true }));
  await assertFails(accept(db('kh'), 'kh', CODE));
  await assertSucceeds(setDoc(doc(db('wearer'), 'keyholderInvites', CODE2), { ...invite, expiresAt: new Date(day) }));
  await assertSucceeds(accept(db('memberkh'), 'memberkh', CODE2));
});

test('keyholder reads history by day only for their wearer', async () => {
  await seed();
  await assertFails(getDoc(doc(db('kh'), 'submissions', 'wearer_2026-11-29')));
  await linked();
  await assertSucceeds(getDoc(doc(db('kh'), 'submissions', 'wearer_2026-11-29')));
  await assertSucceeds(getDoc(doc(db('kh'), 'submissions', 'wearer_2026-11-20')));
  await assertFails(getDoc(doc(db('kh'), 'submissions', 'other_2026-11-29')));
  await assertFails(getDocs(query(collection(db('kh'), 'submissions'), where('ownerId', '==', 'wearer'))));
  await assertSucceeds(getDoc(doc(db('kh'), 'keyholderLinks', 'wearer')));
  await assertSucceeds(getDocs(query(collection(db('kh'), 'keyholderLinks'), where('keyholderId', '==', 'kh'))));
  await assertFails(getDoc(doc(db('other'), 'keyholderLinks', 'wearer')));
  // Wearer ends it; access stops.
  await assertSucceeds(deleteDoc(doc(db('wearer'), 'keyholderLinks', 'wearer')));
  await assertFails(getDoc(doc(db('kh'), 'submissions', 'wearer_2026-11-29')));
});

test('task lifecycle', async () => {
  await seed();
  const task = { wearerId: 'wearer', keyholderId: 'kh', instruction: 'Photo by the window', dueDate: '2026-12-01', status: 'assigned', createdAt: 'x' };
  await assertFails(setDoc(doc(db('kh'), 'keyholderTasks', 't0'), task));
  await linked();
  await assertSucceeds(setDoc(doc(db('kh'), 'keyholderTasks', 't1'), task));
  // v6.3.0: the keyholder rewords an open task; the wearer and others cannot.
  await assertSucceeds(setDoc(doc(db('kh'), 'keyholderTasks', 't1'), { instruction: 'Photo by the door', dueDate: '2026-12-02' }, { merge: true }));
  await assertFails(setDoc(doc(db('kh'), 'keyholderTasks', 't1'), { instruction: 'x' }, { merge: true }));
  await assertFails(setDoc(doc(db('wearer'), 'keyholderTasks', 't1'), { instruction: 'Wearer rewrite' }, { merge: true }));
  await assertFails(setDoc(doc(db('kh'), 'keyholderTasks', 't1'), { instruction: 'Sneaky', status: 'approved' }, { merge: true }));
  await assertFails(setDoc(doc(db('other'), 'keyholderTasks', 't2'), { ...task, keyholderId: 'other' }));
  await assertFails(setDoc(doc(db('kh'), 'keyholderTasks', 't3'), { ...task, wearerId: 'other' }));
  await assertFails(setDoc(doc(db('kh'), 'keyholderTasks', 't4'), { ...task, status: 'approved' }));
  await assertSucceeds(getDocs(query(collection(db('kh'), 'keyholderTasks'), where('wearerId', '==', 'wearer'), where('keyholderId', '==', 'kh'))));
  await assertSucceeds(getDocs(query(collection(db('wearer'), 'keyholderTasks'), where('wearerId', '==', 'wearer'))));
  await assertFails(getDocs(query(collection(db('other'), 'keyholderTasks'), where('wearerId', '==', 'wearer'))));
  await assertFails(setDoc(doc(db('kh'), 'keyholderTasks', 't1'), { status: 'approved', reviewedAt: 'x' }, { merge: true }));
  await assertFails(setDoc(doc(db('wearer'), 'keyholderTasks', 't1'), { status: 'approved', completedAt: 'x' }, { merge: true }));
  await assertSucceeds(setDoc(doc(db('wearer'), 'keyholderTasks', 't1'), { status: 'done', completedAt: 'x' }, { merge: true }));
  await assertFails(setDoc(doc(db('wearer'), 'keyholderTasks', 't1'), { status: 'done', completedAt: 'y' }, { merge: true }));
  await assertSucceeds(setDoc(doc(db('kh'), 'keyholderTasks', 't1'), { status: 'approved', reviewedAt: 'x' }, { merge: true }));
  await assertFails(setDoc(doc(db('kh'), 'keyholderTasks', 't1'), { instruction: 'After approval' }, { merge: true }));
  await assertSucceeds(setDoc(doc(db('kh'), 'keyholderTasks', 't5'), task));
  await assertSucceeds(setDoc(doc(db('kh'), 'keyholderTasks', 't5'), { status: 'cancelled', reviewedAt: 'x' }, { merge: true }));
  await assertSucceeds(deleteDoc(doc(db('kh'), 'keyholderLinks', 'wearer')));
  await assertFails(getDocs(query(collection(db('kh'), 'keyholderTasks'), where('wearerId', '==', 'wearer'), where('keyholderId', '==', 'kh'))));
  await assertFails(setDoc(doc(db('kh'), 'keyholderTasks', 't6'), task));
  await assertSucceeds(deleteDoc(doc(db('wearer'), 'keyholderTasks', 't1')));
});

test('existing rules unaffected: members still read feed', async () => {
  await seed();
  await assertSucceeds(getDocs(query(collection(db('other'), 'submissions'))));
  await assertFails(getDocs(query(collection(db('kh'), 'submissions'))));
});

test('members waiting for (or refused) age verification see no one else', async () => {
  await seed();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'members', 'pend'), { ...member('pend'), verification: { status: 'pending', proofReady: true } });
    await setDoc(doc(d, 'members', 'nope'), { ...member('nope'), verification: { status: 'rejected', proofReady: true } });
  });
  for (const uid of ['pend', 'nope']) {
    await assertFails(getDocs(query(collection(db(uid), 'submissions'))));
    await assertFails(getDoc(doc(db(uid), 'members', 'other')));
    await assertFails(getDocs(query(collection(db(uid), 'reviews'))));
    await assertSucceeds(getDoc(doc(db(uid), 'members', uid)));
  }
  await assertSucceeds(getDoc(doc(db('other'), 'members', 'wearer')));
});

test.after(() => env.cleanup());
