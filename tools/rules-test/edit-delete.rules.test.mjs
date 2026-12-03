// v6.1.0: members edit their pending task ideas, withdraw their own votes and delete their own posts
// (with the votes on them); other members cannot.
import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-edit', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const db = uid => env.authenticatedContext(uid).firestore();

async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    for (const name of ['alice', 'bob', 'carol']) await setDoc(doc(d, 'members', name), { username: name, verification: { status: 'approved', proofReady: true } });
    await setDoc(doc(d, 'admins', 'admin'), { role: 'admin' });
    await setDoc(doc(d, 'taskIdeas', 'idea1'), { ownerId: 'alice', displayName: 'a', content: 'original idea', status: 'pending', createdAt: 'now', updatedAt: 'now' });
    await setDoc(doc(d, 'taskIdeas', 'idea2'), { ownerId: 'alice', displayName: 'a', content: 'approved idea', status: 'approved', createdAt: 'now', updatedAt: 'now' });
    await setDoc(doc(d, 'submissions', 'alice_2026-12-01'), { ownerId: 'alice', displayName: 'a', submittedDate: '2026-12-01' });
    await setDoc(doc(d, 'submissionPhotos', 'alice_2026-12-01'), { ownerId: 'alice', dataUrl: 'x', createdAt: 'now' });
    await setDoc(doc(d, 'reviews', 'alice_2026-12-01_bob'), { submissionId: 'alice_2026-12-01', reviewerId: 'bob', decision: 'approved', createdAt: 'now' });
    await setDoc(doc(d, 'reviews', 'alice_2026-12-01_carol'), { submissionId: 'alice_2026-12-01', reviewerId: 'carol', decision: 'rejected', createdAt: 'now' });
  });
}

test('members edit only their own pending task ideas', async () => {
  await seed();
  await assertSucceeds(updateDoc(doc(db('alice'), 'taskIdeas', 'idea1'), { content: 'better wording', updatedAt: 'later' }));
  await assertFails(updateDoc(doc(db('alice'), 'taskIdeas', 'idea1'), { content: 'short' }));
  await assertFails(updateDoc(doc(db('alice'), 'taskIdeas', 'idea1'), { status: 'approved' }));
  await assertFails(updateDoc(doc(db('alice'), 'taskIdeas', 'idea2'), { content: 'changed after approval' }));
  await assertFails(updateDoc(doc(db('bob'), 'taskIdeas', 'idea1'), { content: 'not my idea at all' }));
  await assertSucceeds(updateDoc(doc(db('admin'), 'taskIdeas', 'idea2'), { content: 'admin tidy up' }));
  await assertFails(deleteDoc(doc(db('bob'), 'taskIdeas', 'idea1')));
  await assertSucceeds(deleteDoc(doc(db('alice'), 'taskIdeas', 'idea1')));
});

test('reviewers withdraw their own vote only', async () => {
  await seed();
  await assertFails(deleteDoc(doc(db('carol'), 'reviews', 'alice_2026-12-01_bob')));
  await assertSucceeds(deleteDoc(doc(db('bob'), 'reviews', 'alice_2026-12-01_bob')));
});

test('the owner deletes a post with its photo and votes in one batch', async () => {
  await seed();
  const remove = uid => {
    const d = db(uid), b = writeBatch(d);
    b.delete(doc(d, 'submissions', 'alice_2026-12-01'));
    b.delete(doc(d, 'submissionPhotos', 'alice_2026-12-01'));
    b.delete(doc(d, 'reviews', 'alice_2026-12-01_bob'));
    b.delete(doc(d, 'reviews', 'alice_2026-12-01_carol'));
    return b.commit();
  };
  await assertFails(remove('bob'));
  await assertSucceeds(remove('alice'));
});

test.after(() => env.cleanup());
