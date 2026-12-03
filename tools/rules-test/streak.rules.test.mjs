// Firestore rules: streaks, push subscriptions and Taipei-only task dates.
// Run with the keyholder tests: npm test --prefix tools/rules-test
import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';

// Separate project id keeps this file's data apart from the keyholder tests running in parallel.
const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-streak', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
const fmt = (d) => d.toISOString().slice(0, 10);
const now = new Date(Date.now() + 8 * 3600000); // Taipei wall clock
const today = fmt(now);
const yesterday = fmt(new Date(now.getTime() - 86400000 * 1));
const twoAgo = fmt(new Date(now.getTime() - 86400000 * 2));
const tomorrow3 = fmt(new Date(now.getTime() + 86400000 * 3));
const day = s => Math.round(Date.parse(s + 'T00:00:00Z') / 86400000);
await env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'members/alice'), { username: 'alice', verification: { status: 'approved', proofReady: true } });
  await setDoc(doc(db, 'members/bob'), { username: 'bob', verification: { status: 'approved', proofReady: true } });
  for (const d of [yesterday, twoAgo]) await setDoc(doc(db, `submissions/alice_${d}`), { ownerId: 'alice', submittedDate: d });
});
const alice = env.authenticatedContext('alice').firestore();
const bob = env.authenticatedContext('bob').firestore();
const sub = (d) => ({ ownerId: 'alice', displayName: 'a', imageDataUrl: 'x', taskCode: 'AB1 234', taskType: 't', taskInstruction: 'i', submittedDate: d, createdAt: 'now', updatedAt: 'now' });
const rec = (o) => ({ timeZone: 'Asia/Taipei', current: 0, best: 0, lastDate: '', lastDay: 0, ...o });
const ref = doc(alice, 'memberStreaks/alice');
const results = [];
const check = async (name, p) => { try { await p; results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message.slice(0, 200)]); } };

await check('submission for a past day is refused', assertFails(setDoc(doc(alice, `submissions/alice_${'2026-01-01'}`), sub('2026-01-01'))));
await check('submission three days ahead refused', assertFails(setDoc(doc(alice, `submissions/alice_${tomorrow3}`), sub(tomorrow3))));
await check('create empty streak', assertSucceeds(setDoc(ref, rec({}))));
await check('cannot create with fake count', assertFails(setDoc(doc(alice, 'memberStreaks/alice'), rec({ current: 5, best: 5, lastDate: today, lastDay: day(today) }))));
await check('bob cannot read alice streak', assertFails(getDoc(doc(bob, 'memberStreaks/alice'))));
await check('bob cannot write alice streak', assertFails(setDoc(doc(bob, 'memberStreaks/alice'), rec({}))));
await check('cannot claim today without submission', assertFails(setDoc(ref, rec({ current: 1, best: 1, lastDate: today, lastDay: day(today) }))));
await check('submission for today allowed', assertSucceeds(setDoc(doc(alice, `submissions/alice_${today}`), sub(today))));
await check('mismatched lastDay refused', assertFails(setDoc(ref, rec({ current: 1, best: 1, lastDate: today, lastDay: day(today) + 1 }))));
await check('cannot jump to 2 from empty', assertFails(setDoc(ref, rec({ current: 2, best: 2, lastDate: today, lastDay: day(today) }))));
await check('record today as 1', assertSucceeds(setDoc(ref, rec({ current: 1, best: 1, lastDate: today, lastDay: day(today) }))));
await check('other time zones refused', assertFails(setDoc(ref, rec({ timeZone: 'Asia/Tokyo', current: 1, best: 1, lastDate: today, lastDay: day(today) }))));
await check('rewrite cannot bump streak', assertFails(setDoc(ref, rec({ current: 2, best: 2, lastDate: today, lastDay: day(today) }))));
await check('submission dated yesterday (Taipei) refused', assertFails(setDoc(doc(alice, `submissions/alice_${yesterday}x`.replace('x',''), ), sub(yesterday))));
await check('cannot move back to yesterday', assertFails(setDoc(ref, rec({ current: 1, best: 1, lastDate: yesterday, lastDay: day(yesterday) }))));
// continuing streak: set server state to yesterday=3 then record today
await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), 'memberStreaks/alice'), rec({ current: 3, best: 3, lastDate: yesterday, lastDay: day(yesterday) })));
await check('continue to 4', assertSucceeds(setDoc(ref, rec({ current: 4, best: 4, lastDate: today, lastDay: day(today) }))));
await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), 'memberStreaks/alice'), rec({ current: 3, best: 7, lastDate: twoAgo, lastDay: day(twoAgo) })));
await check('gap cannot continue', assertFails(setDoc(ref, rec({ current: 4, best: 7, lastDate: today, lastDay: day(today) }))));
await check('best must stay max', assertFails(setDoc(ref, rec({ current: 1, best: 1, lastDate: today, lastDay: day(today) }))));
await check('gap restarts at 1', assertSucceeds(setDoc(ref, rec({ current: 1, best: 7, lastDate: today, lastDay: day(today) }))));
// v4.12.0: a location task is saved under {uid}_{date}_place, independent of the code task, and also counts for the streak.
const bobSub = (d, o = {}) => ({ ...sub(d), ownerId: 'bob', ...o });
await check('location submission needs the location type', assertFails(setDoc(doc(bob, `submissions/bob_${today}_place`), bobSub(today, { taskType: '驗證任務碼' }))));
await check('other suffixes refused', assertFails(setDoc(doc(bob, `submissions/bob_${today}_extra`), bobSub(today, { taskType: '鎖具外觀' }))));
await check('location submission allowed', assertSucceeds(setDoc(doc(bob, `submissions/bob_${today}_place`), bobSub(today, { taskType: '鎖具外觀' }))));
await check('code submission still allowed the same day', assertSucceeds(setDoc(doc(bob, `submissions/bob_${today}`), bobSub(today, { taskType: '驗證任務碼' }))));
await check('location submission alone counts for the streak', assertSucceeds((async () => {
  await env.withSecurityRulesDisabled(async ctx => { await deleteDoc(doc(ctx.firestore(), `submissions/bob_${today}`)); });
  await setDoc(doc(bob, 'memberStreaks/bob'), rec({ current: 1, best: 1, lastDate: today, lastDay: day(today) }));
})()));
const task = (o) => ({ ownerId: 'bob', taskDate: today, taskCode: 'ABC234', type: '鎖具外觀', instruction: 'i', sourceIdeaId: '', createdAt: 'now', ...o });
await check('location daily task must be a location task', assertFails(setDoc(doc(bob, `dailyMemberTasks/bob_${today}_place`), task({ type: '驗證任務碼' }))));
await check('location daily task allowed', assertSucceeds(setDoc(doc(bob, `dailyMemberTasks/bob_${today}_place`), task())));
await check('code daily task allowed beside it', assertSucceeds(setDoc(doc(bob, `dailyMemberTasks/bob_${today}`), task({ type: '驗證任務碼' }))));
const push = { endpoint: 'https://push.example/abc', p256dh: 'k', auth: 'a', timeZone: 'Asia/Taipei', reminderHour: 21, language: 'en', lastSentDate: '', updatedAt: 'x' };
await check('push subscription create', assertSucceeds(setDoc(doc(alice, 'pushSubscriptions/alice'), push)));
await check('push http endpoint refused', assertFails(setDoc(doc(alice, 'pushSubscriptions/alice'), { ...push, endpoint: 'http://x' })));
await check('push other zone refused', assertFails(setDoc(doc(alice, 'pushSubscriptions/alice'), { ...push, timeZone: 'UTC' })));
await check('push hour range', assertFails(setDoc(doc(alice, 'pushSubscriptions/alice'), { ...push, reminderHour: 24 })));
await check('push extra key refused', assertFails(setDoc(doc(alice, 'pushSubscriptions/alice'), { ...push, evil: 1 })));
await check('bob cannot read push', assertFails(getDoc(doc(bob, 'pushSubscriptions/alice'))));
await check('push delete', assertSucceeds(deleteDoc(doc(alice, 'pushSubscriptions/alice'))));
// Activity pushes (v4.5.0): keyholder-only accounts may register a device; per-type opt-out list.
await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), 'keyholders/kate'), { username: 'kate', verification: { status: 'pending' } }));
const kate = env.authenticatedContext('kate').firestore();
const stranger = env.authenticatedContext('nobody').firestore();
await check('keyholder account can register push', assertSucceeds(setDoc(doc(kate, 'pushSubscriptions/kate'), push)));
await check('account without profile cannot register push', assertFails(setDoc(doc(stranger, 'pushSubscriptions/nobody'), push)));
await check('push opt-out list saved', assertSucceeds(setDoc(doc(alice, 'memberPreferences/alice'), { pushOff: ['taskDone', 'reportReviewed'], updatedAt: 'x' })));
await check('push opt-out merges with task props', assertSucceeds(setDoc(doc(alice, 'memberPreferences/alice'), { taskProps: ['collar'] }, { merge: true })));
await check('unknown push type refused', assertFails(setDoc(doc(alice, 'memberPreferences/alice'), { pushOff: ['everything'] })));
await check('keyholder saves push opt-out', assertSucceeds(setDoc(doc(kate, 'memberPreferences/kate'), { pushOff: [] })));
await check('nobody reads push state', assertFails(getDoc(doc(alice, 'pushEventState/main'))));
await check('daily task with past date refused', assertFails(setDoc(doc(alice, 'dailyMemberTasks/alice_2026-01-01'), { ownerId: 'alice', taskDate: '2026-01-01', taskCode: 'ABCDEF', type: '驗證任務碼', instruction: 'i', sourceIdeaId: '', createdAt: 'x' })));
await check('daily task today allowed', assertSucceeds(setDoc(doc(alice, `dailyMemberTasks/alice_${tomorrow3}`.replace(tomorrow3, today)), { ownerId: 'alice', taskDate: today, taskCode: 'ABCDEF', type: '驗證任務碼', instruction: 'i', sourceIdeaId: '', createdAt: 'x' })));
await env.cleanup();

test('streak, push subscription and Taipei date rules', () => {
  const failures = results.filter(r => r[0] === 'FAIL');
  assert.deepEqual(failures, [], failures.map(r => r.join(' | ')).join('\n'));
  assert.equal(results.length, 43);
});
