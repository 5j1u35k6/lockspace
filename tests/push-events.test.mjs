import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUSH_EVENT_TYPES, PUSH_EVENT_GROUPS, PUSH_LANGUAGES, PUSH_MESSAGE_KEYS, pushSettingsText, pushEventMessage, normalizePushOff, cleanName } from '../push-events.js';
import { buildEvents, eventPayload, eventAllowed, scanWindow, pruneSent, OVERLAP_MS } from '../tools/reminders/events.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('every language has the settings labels and lock-screen text', () => {
  const settingKeys = ['menu', 'title', 'close', 'intro', 'off', 'on', 'enable', 'disable', 'working', 'saved', 'saveFailed', 'ios', 'unsupported', 'denied', 'failed',
    ...PUSH_EVENT_GROUPS.map(group => group.key), ...PUSH_EVENT_TYPES];
  for (const language of PUSH_LANGUAGES) {
    for (const key of settingKeys) assert.ok(pushSettingsText(language, key) && pushSettingsText(language, key) !== key, `${language}.${key}`);
    for (const key of PUSH_MESSAGE_KEYS) assert.ok(!pushEventMessage(language, key, { name: 'A', date: '2026-12-03' }).includes('{'), `${language}.${key}`);
  }
  assert.deepEqual(PUSH_EVENT_GROUPS.flatMap(group => group.types).sort(), [...PUSH_EVENT_TYPES].sort());
  assert.equal(pushEventMessage('xx', 'keyholderTask', { date: '2026-12-03' }), '你收到一項新任務，期限 2026-12-03。');
});

test('lock-screen text stays discreet', () => {
  for (const language of PUSH_LANGUAGES) for (const key of PUSH_MESSAGE_KEYS) {
    assert.doesNotMatch(pushEventMessage(language, key, { name: 'A', date: 'd' }), /鎖|chastity|lock|cage|貞操/i, `${language}.${key}`);
  }
  assert.equal(cleanName('  a\nb  '), 'a b');
  assert.equal(cleanName(''), 'Lockspace');
  assert.equal(cleanName('x'.repeat(60)).length, 40);
});

test('recent changes become pushes for the right person', () => {
  const links = new Map([['wearer1', { keyholderId: 'kh1', wearerName: 'W' }]]);
  const events = buildEvents({
    submissions: [{ id: 'wearer1_2026-12-02', ownerId: 'wearer1', displayName: 'W' }, { id: 'loner_2026-12-02', ownerId: 'loner' }],
    links: [{ id: 'wearer1', wearerId: 'wearer1', keyholderId: 'kh1', keyholderName: 'K', createdAt: '2026-12-02T10:00:00.000Z' }],
    tasksCreated: [{ id: 't1', wearerId: 'wearer1', keyholderId: 'kh1', dueDate: '2026-12-03', status: 'assigned' }, { id: 't0', wearerId: 'wearer1', status: 'cancelled' }],
    tasksDone: [{ id: 't2', wearerId: 'wearer1', keyholderId: 'kh1', status: 'done' }, { id: 't3', wearerId: 'wearer1', keyholderId: 'old', status: 'done' }],
    tasksReviewed: [{ id: 't4', wearerId: 'wearer1', status: 'approved' }, { id: 't5', wearerId: 'wearer1', status: 'cancelled' }],
    reports: [{ id: 'r1', reporterId: 'rep', status: 'rejected' }, { id: 'r2', reporterId: 'rep', status: 'open' }],
    verifications: [{ id: 'm1', kind: 'member', verification: { status: 'approved', reviewedAt: 'x' } }, { id: 'k1', kind: 'keyholder', verification: { status: 'rejected', reviewedAt: 'y' } }, { id: 'm2', verification: { status: 'pending' } }]
  }, links);
  const brief = events.map(event => [event.type, event.recipient, event.messageKey]);
  assert.deepEqual(brief, [
    ['wearerSubmitted', 'kh1', 'wearerSubmitted'],
    ['keyholderJoined', 'wearer1', 'keyholderJoined'],
    ['keyholderTask', 'wearer1', 'keyholderTask'],
    ['taskDone', 'kh1', 'taskDone'],
    ['taskReviewed', 'wearer1', 'taskApproved'],
    ['reportReviewed', 'rep', 'reportRejected'],
    ['verificationReviewed', 'm1', 'verificationApproved'],
    ['verificationReviewed', 'k1', 'verificationRejected']
  ]);
  assert.equal(events.find(event => event.recipient === 'k1').url, 'keyholder.html');
  assert.equal(new Set(events.map(event => event.key)).size, events.length);
  const payload = eventPayload(events[0], 'en');
  assert.deepEqual(payload, { title: 'Lockspace', body: "W just uploaded today's verification.", url: 'keyholder.html', tag: 'lockspace-event-sub-wearer1_2026-12-02' });
  assert.ok(payload.tag.startsWith('lockspace-'), 'the service worker keeps lockspace- tags');
});

test('switched-off types are not sent', () => {
  assert.equal(eventAllowed({ type: 'taskDone' }, { pushOff: ['taskDone'] }), false);
  assert.equal(eventAllowed({ type: 'taskDone' }, null), true);
  assert.deepEqual(normalizePushOff(['taskDone', 'bogus', 'taskDone']), ['taskDone']);
});

test('each run looks back past the last run and forgets old sends', () => {
  const now = new Date('2026-12-02T12:00:00.000Z');
  assert.deepEqual(scanWindow({}, now), { since: new Date(now - OVERLAP_MS).toISOString(), until: now.toISOString() });
  assert.equal(scanWindow({ cursor: '2026-12-02T11:55:00.000Z' }, now).since, '2026-12-02T11:35:00.000Z');
  assert.deepEqual(pruneSent({ a: '2026-12-02T11:00:00.000Z', b: '2026-11-29T11:00:00.000Z' }, now), { a: '2026-12-02T11:00:00.000Z' });
});

test('rules, admin console and workflow are wired up', () => {
  const rules = read('../firestore.rules');
  for (const type of PUSH_EVENT_TYPES) assert.match(rules, new RegExp(`"${type}"`));
  assert.match(rules, /\(isRegistered\(\) \|\| isKeyholderAccount\(\)\)\s*&& request\.auth\.uid == memberId/);
  assert.match(read('../admin.html'), /"verification\.reviewedAt":serverTimestamp\(\)/);
  const workflow = read('../.github/workflows/password-resets.yml');
  assert.match(workflow, /name: Send activity pushes\n\s+if: always\(\)\n\s+continue-on-error: true/);
  assert.match(workflow, /run: npm run events/);
  assert.ok(workflow.split('\n').filter(line => line.trim().startsWith('run:')).every(line => !line.includes('${{')));
  assert.match(read('../tools/reminders/send-reminders.mjs'), /collection\("members"\)\.doc\(uid\)\.get\(\)/);
  assert.match(read('../index.html'), /id="pushSettingsButton"/);
  assert.match(read('../keyholder.html'), /id="pushDialog"/);
  assert.doesNotMatch(read('../keyholder.html'), /id="pushSection"/);
});

test('phones are sent to the home-screen app; desktop and other pages are not gated', () => {
  const index = read('../index.html');
  assert.match(index, /classList\.add\("install-gate"\)/);
  assert.match(index, /<script src="install-gate\.js\?v=[0-9.]+" defer><\/script>/);
  assert.match(index, /id="installGate"/);
  for (const page of ['../keyholder.html', '../badge.html', '../admin.html']) assert.doesNotMatch(read(page), /install-gate/);
  const gate = read('../install-gate.js');
  for (const language of ['"zh-Hant"', 'en:', 'ja:', 'ko:', 'vi:', 'ms:', 'fil:']) assert.ok(gate.includes(language), language);
  assert.match(read('../app.js'), /function maybeAskForPush\(uid\)/);
});
