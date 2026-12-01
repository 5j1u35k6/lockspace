// Firestore rules: preview in the submission + full photo in submissionPhotos.
import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, deleteDoc, writeBatch, collection, query, where } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-photos', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const db = uid => env.authenticatedContext(uid).firestore();
const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
const base = { ownerId: 'alice', displayName: 'a', taskCode: 'AB1 234', taskType: 't', taskInstruction: 'i', submittedDate: today, createdAt: 'now', updatedAt: 'now' };
const photo = { ownerId: 'alice', dataUrl: 'data:image/webp;base64,AA', createdAt: 'now' };
const id = `alice_${today}`;

async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    for (const name of ['alice', 'bob']) await setDoc(doc(d, 'members', name), { username: name, verification: { status: 'approved', proofReady: true } });
    await setDoc(doc(d, 'keyholders', 'kh'), { username: 'kh', verification: { status: 'approved' } });
    await setDoc(doc(d, 'keyholderLinks', 'alice'), { wearerId: 'alice', keyholderId: 'kh' });
  });
}
function submit(uid, submission, full = photo, docId = id) {
  const d = db(uid), b = writeBatch(d);
  b.set(doc(d, 'submissions', docId), submission);
  if (full) b.set(doc(d, 'submissionPhotos', docId), full);
  return b.commit();
}

test('new shape: preview plus full photo in one batch', async () => {
  await seed();
  await assertFails(submit('alice', { ...base, previewDataUrl: 'p' }, null));
  await assertFails(submit('alice', { ...base, previewDataUrl: 'x'.repeat(120001) }));
  await assertFails(submit('alice', { ...base, previewDataUrl: 'p' }, { ...photo, dataUrl: 'x'.repeat(450001) }));
  await assertFails(submit('alice', { ...base, previewDataUrl: 'p', imageDataUrl: 'i' }));
  await assertFails(submit('alice', { ...base, previewDataUrl: 'p', extra: 1 }));
  await assertFails(submit('bob', { ...base, previewDataUrl: 'p' }, { ...photo, ownerId: 'bob' }));
  await assertSucceeds(submit('alice', { ...base, previewDataUrl: 'p' }));
  // The full photo cannot be replaced later.
  await assertFails(setDoc(doc(db('alice'), 'submissionPhotos', id), photo));
});

test('old single-image shape still accepted', async () => {
  await seed();
  await assertSucceeds(submit('alice', { ...base, imageDataUrl: 'i' }, null));
});

test('who can read and delete full photos', async () => {
  await seed();
  await assertSucceeds(submit('alice', { ...base, previewDataUrl: 'p' }));
  await assertSucceeds(getDoc(doc(db('bob'), 'submissionPhotos', id)));
  await assertSucceeds(getDoc(doc(db('kh'), 'submissionPhotos', id)));
  await assertFails(getDoc(doc(db('stranger'), 'submissionPhotos', id)));
  await assertFails(getDocs(query(collection(db('bob'), 'submissionPhotos'), where('ownerId', '==', 'alice'))));
  await assertSucceeds(getDocs(query(collection(db('alice'), 'submissionPhotos'), where('ownerId', '==', 'alice'))));
  await assertFails(deleteDoc(doc(db('bob'), 'submissionPhotos', id)));
  await assertSucceeds(deleteDoc(doc(db('alice'), 'submissionPhotos', id)));
});

test.after(() => env.cleanup());
