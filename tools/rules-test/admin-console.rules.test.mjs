// Firestore rules: admin console v6.0.0 history, stats and broadcast log.
import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-admin', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const db = uid => env.authenticatedContext(uid).firestore();
const entry = (by = 'boss') => ({ action: 'ageApproved', targetId: 'm1', targetName: 'Ann', reason: '', byUid: by, byName: 'boss', at: new Date().toISOString() });

await env.withSecurityRulesDisabled(async ctx => {
  const d = ctx.firestore();
  await setDoc(doc(d, 'admins', 'boss'), { role: 'admin' });
  await setDoc(doc(d, 'adminStats', 'daily'), { days: [] });
  await setDoc(doc(d, 'broadcastLog', 'b1'), { body: 'hi' });
  await setDoc(doc(d, 'members', 'm1'), { username: 'ann', profile: {}, verification: { status: 'rejected', proofReady: true } });
});

test('admins write their own history records, nobody edits or deletes them', async () => {
  await assertSucceeds(setDoc(doc(db('boss'), 'adminLog', 'a1'), entry()));
  await assertFails(setDoc(doc(db('boss'), 'adminLog', 'a2'), entry('someone')));
  await assertFails(setDoc(doc(db('boss'), 'adminLog', 'a3'), { ...entry(), extra: 1 }));
  await assertFails(setDoc(doc(db('m1'), 'adminLog', 'a4'), entry('m1')));
  await assertFails(updateDoc(doc(db('boss'), 'adminLog', 'a1'), { reason: 'x' }));
  await assertFails(deleteDoc(doc(db('boss'), 'adminLog', 'a1')));
  await assertSucceeds(getDoc(doc(db('boss'), 'adminLog', 'a1')));
  await assertFails(getDoc(doc(db('m1'), 'adminLog', 'a1')));
});

test('stats and broadcast history are admin-read only', async () => {
  await assertSucceeds(getDoc(doc(db('boss'), 'adminStats', 'daily')));
  await assertSucceeds(getDoc(doc(db('boss'), 'broadcastLog', 'b1')));
  await assertFails(getDoc(doc(db('m1'), 'adminStats', 'daily')));
  await assertFails(getDoc(doc(db('m1'), 'broadcastLog', 'b1')));
  await assertFails(setDoc(doc(db('boss'), 'adminStats', 'daily'), { days: [1] }));
  await assertFails(setDoc(doc(db('boss'), 'broadcastLog', 'b2'), { body: 'x' }));
});

test('an admin can store a rejection reason on the 18+ review', async () => {
  await assertSucceeds(updateDoc(doc(db('boss'), 'members', 'm1'), { 'verification.rejectReason': 'unclear' }));
});

test.after(() => env.cleanup());
