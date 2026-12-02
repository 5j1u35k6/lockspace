import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildAdminEvents, adminPayload, ADMIN_MESSAGES } from '../tools/reminders/events.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('new admin work becomes one push per admin device', () => {
  const events = buildAdminEvents({
    ageChecks: [{ id: 'm1', profile: { displayName: 'Ann' }, verification: { status: 'pending', submittedAt: 't1' } },
      { id: 'k1', displayName: 'Kay', verification: { status: 'pending', submittedAt: 't2' } },
      { id: 'm2', verification: { status: 'approved', submittedAt: 't3' } }],
    lockProofs: [{ id: 'm3', username: 'bob', lockProof: { status: 'pending', submittedAt: 't4' } }, { id: 'm4', lockProof: { status: 'requested' } }],
    reports: [{ id: 'r1', status: 'open' }, { id: 'r2', status: 'accepted' }],
    feedback: [{ id: 'f1', displayName: 'Fay' }],
    ideas: [{ id: 'i1', displayName: 'Ivy', status: 'pending' }],
    deletions: [{ id: 'd1', username: 'gone', deletedAt: 't5', deactivation: { method: 'self-delete' } }, { id: 'd2', deactivation: { method: 'admin-delete' } }]
  }, ['boss']);
  assert.deepEqual(events.map(event => [event.recipient, event.messageKey, event.vars.name]), [
    ['boss', 'ageCheck', 'Ann'], ['boss', 'ageCheck', 'Kay'], ['boss', 'lockProof', 'bob'],
    ['boss', 'report', ''], ['boss', 'feedback', 'Fay'], ['boss', 'idea', 'Ivy'], ['boss', 'accountDeleted', 'gone']
  ]);
  assert.ok(events.every(event => event.channel === 'admin' && event.url === 'admin.html'));
  assert.equal(new Set(events.map(event => event.key)).size, events.length);
  assert.equal(buildAdminEvents({ feedback: [{ id: 'f1' }] }, []).length, 0, 'no admin device, no push');
  assert.equal(buildAdminEvents({ feedback: [{ id: 'f1' }] }, ['a', 'b']).length, 2);
});

test('admin push text is discreet and filled in', () => {
  for (const key of Object.keys(ADMIN_MESSAGES)) {
    const payload = adminPayload({ key: `admin:boss:${key}`, messageKey: key, vars: { name: 'A' }, url: 'admin.html' });
    assert.doesNotMatch(payload.body, /鎖|貞操|\{/);
    assert.ok(payload.tag.startsWith('lockspace-'));
  }
  assert.match(adminPayload({ key: 'k', messageKey: 'report', vars: {} }).body, /檢舉/);
});

test('admin console can be installed and turn pushes on', () => {
  const admin = read('../admin.html');
  assert.match(admin, /<link rel="manifest" href="admin.webmanifest\?v=[0-9.]+">/);
  assert.match(admin, /doc\(db, "adminPushSubscriptions", uid\)/);
  const manifest = JSON.parse(read('../admin.webmanifest'));
  assert.equal(manifest.start_url, './admin.html?app=admin');
  assert.equal(manifest.scope, './admin.html', 'own scope so Android installs it beside the member app');
  assert.notEqual(manifest.id, JSON.parse(read('../manifest.webmanifest')).id);
  assert.match(read('../firestore.rules'), /match \/adminPushSubscriptions\/\{adminId\}/);
  assert.match(read('../tools/reminders/send-events.mjs'), /adminPushSubscriptions/);
});
