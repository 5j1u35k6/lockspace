// Firestore rules: the public badge mirrors memberStreaks (one source of truth).
import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, getDocs, collection, query, where, serverTimestamp, deleteDoc, writeBatch } from 'firebase/firestore';
import fs from 'node:fs';
const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-badges', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const tpe = d => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
const today = tpe(new Date()), yesterday = tpe(new Date(Date.now() - 86400000)), twoAgo = tpe(new Date(Date.now() - 2 * 86400000));
const dayOf = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / 86400000);
const ID = n => ('badge' + n).padEnd(24, 'x');
const streakOf = (current, lastDate) => ({ timeZone: 'Asia/Taipei', current, best: current, lastDate, lastDay: lastDate ? dayOf(lastDate) : 0 });
await env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'members/ok'), { username: 'ok', profile: {}, verification: { status: 'approved', proofReady: true } });
  await setDoc(doc(db, 'members/pend'), { username: 'p', profile: {}, verification: { status: 'pending', proofReady: true } });
  await setDoc(doc(db, 'members/gone'), { username: 'g', profile: {}, deleted: true, verification: { status: 'approved', proofReady: true } });
  await setDoc(doc(db, 'members/fresh'), { username: 'f', profile: {}, verification: { status: 'approved', proofReady: true } });
  await setDoc(doc(db, `submissions/ok_${today}`), { ownerId: 'ok' });
  await setDoc(doc(db, 'memberStreaks/ok'), streakOf(2, yesterday));
  await setDoc(doc(db, 'memberStreaks/pend'), streakOf(0, ''));
  await setDoc(doc(db, `publicBadges/${ID('chain')}`), { ownerId: 'ok', streak: 1, startDate: yesterday, lastDate: yesterday, createdAt: new Date(), updatedAt: new Date() });
  await setDoc(doc(db, `publicBadges/${ID('gone')}`), { ownerId: 'gone', streak: 3, startDate: twoAgo, lastDate: twoAgo, createdAt: new Date(), updatedAt: new Date() });
  await setDoc(doc(db, `publicBadges/${ID('pend')}`), { ownerId: 'pend', streak: 0, startDate: '', lastDate: '', createdAt: new Date(), updatedAt: new Date() });
});
const anon = env.unauthenticatedContext().firestore();
const ok = env.authenticatedContext('ok').firestore();
const pend = env.authenticatedContext('pend').firestore();
const fresh = env.authenticatedContext('fresh').firestore();
const stranger = env.authenticatedContext('nobody').firestore();
const ts = { createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
const mirror2 = { streak: 2, startDate: twoAgo, lastDate: yesterday };
let pass = 0, fail = 0;
async function check(name, p) { try { await p; pass++; console.log('ok  ', name); } catch (e) { fail++; console.log('FAIL', name, e.message.split('\n')[0]); } }
await check('anon can get approved member badge', assertSucceeds(getDoc(doc(anon, `publicBadges/${ID('chain')}`))));
await check('anon cannot list badges', assertFails(getDocs(collection(anon, 'publicBadges'))));
await check('anon cannot get deleted member badge', assertFails(getDoc(doc(anon, `publicBadges/${ID('gone')}`))));
await check('anon cannot get pending member badge', assertFails(getDoc(doc(anon, `publicBadges/${ID('pend')}`))));
await check('anon still cannot read submissions', assertFails(getDoc(doc(anon, `submissions/ok_${today}`))));
await check('owner can list own badges', assertSucceeds(getDocs(query(collection(ok, 'publicBadges'), where('ownerId', '==', 'ok')))));
await check('approved member can look up other members badges', assertSucceeds(getDocs(query(collection(ok, 'publicBadges'), where('ownerId', 'in', ['ok', 'gone'])))));
await check('pending member cannot look up other members badges', assertFails(getDocs(query(collection(pend, 'publicBadges'), where('ownerId', 'in', ['ok', 'gone'])))));
await check('signed-in non-member cannot list badges', assertFails(getDocs(query(collection(stranger, 'publicBadges'), where('ownerId', '==', 'ok')))));
await check('pending member cannot create', assertFails(setDoc(doc(pend, `publicBadges/${ID('p2')}`), { ownerId: 'pend', streak: 0, startDate: '', lastDate: '', ...ts })));
await check('create copies the member streak', assertSucceeds(setDoc(doc(ok, `publicBadges/${ID('new1')}`), { ownerId: 'ok', ...mirror2, ...ts })));
await check('create cannot differ from the member streak', assertFails(setDoc(doc(ok, `publicBadges/${ID('new0')}`), { ownerId: 'ok', streak: 0, startDate: '', lastDate: '', ...ts })));
await check('create cannot inflate', assertFails(setDoc(doc(ok, `publicBadges/${ID('new5')}`), { ownerId: 'ok', streak: 5, startDate: twoAgo, lastDate: yesterday, ...ts })));
await check('create without a streak record fails', assertFails(setDoc(doc(fresh, `publicBadges/${ID('f1')}`), { ownerId: 'fresh', streak: 0, startDate: '', lastDate: '', ...ts })));
{
  const b = writeBatch(fresh);
  b.set(doc(fresh, 'memberStreaks/fresh'), streakOf(0, ''));
  b.set(doc(fresh, `publicBadges/${ID('f2')}`), { ownerId: 'fresh', streak: 0, startDate: '', lastDate: '', ...ts });
  await check('create together with an empty streak record', assertSucceeds(b.commit()));
}
await check('cannot create for someone else', assertFails(setDoc(doc(pend, `publicBadges/${ID('steal')}`), { ownerId: 'ok', ...mirror2, ...ts })));
await check('short id rejected', assertFails(setDoc(doc(ok, `publicBadges/short`), { ownerId: 'ok', ...mirror2, ...ts })));
await check('extra field rejected', assertFails(setDoc(doc(ok, `publicBadges/${ID('extra')}`), { ownerId: 'ok', ...mirror2, photo: 'x', ...ts })));
await check('old badge resyncs to the member streak', assertSucceeds(setDoc(doc(ok, `publicBadges/${ID('chain')}`), { ...mirror2, updatedAt: serverTimestamp() }, { merge: true })));
await check('cannot change owner', assertFails(setDoc(doc(ok, `publicBadges/${ID('chain')}`), { ownerId: 'pend', updatedAt: serverTimestamp() }, { merge: true })));
await check('cannot extend the badge alone', assertFails(setDoc(doc(ok, `publicBadges/${ID('chain')}`), { streak: 3, startDate: twoAgo, lastDate: today, updatedAt: serverTimestamp() }, { merge: true })));
{
  const b = writeBatch(ok);
  b.set(doc(ok, 'memberStreaks/ok'), { ...streakOf(3, today), updatedAt: serverTimestamp() });
  b.set(doc(ok, `publicBadges/${ID('chain')}`), { streak: 3, startDate: twoAgo, lastDate: today, updatedAt: serverTimestamp() }, { merge: true });
  await check('streak and badge advance together', assertSucceeds(b.commit()));
}
await check('pending member cannot update', assertFails(setDoc(doc(pend, `publicBadges/${ID('pend')}`), { streak: 0, startDate: '', lastDate: '', updatedAt: serverTimestamp() }, { merge: true })));
await check('owner can delete', assertSucceeds(deleteDoc(doc(ok, `publicBadges/${ID('new1')}`))));
await check('other cannot delete', assertFails(deleteDoc(doc(pend, `publicBadges/${ID('chain')}`))));
await env.cleanup();
test(`public badge rules (${pass} passed)`, () => assert.equal(fail, 0));
