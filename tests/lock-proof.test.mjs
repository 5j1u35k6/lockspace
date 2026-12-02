import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LOCK_PROOF_REASONS, taipeiDate, lockProofCleared, lockProofGate, lockProofText, lockProofSubmission, validLockProofFile, LOCK_PROOF_LANGUAGES } from '../lock-proof.js';
import { buildEvents } from '../tools/reminders/events.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('the note date follows Taipei time', () => {
  assert.equal(taipeiDate(new Date('2026-12-02T15:59:00Z')), '2026-12-02');
  assert.equal(taipeiDate(new Date('2026-12-02T16:00:00Z')), '2026-12-03');
  const sub = lockProofSubmission(new Date('2026-12-02T16:30:00Z'));
  assert.deepEqual(sub, { status: 'pending', noteDate: '2026-12-03', submittedAt: '2026-12-02T16:30:00.000Z' });
});

test('only members who were asked (or signed up with one) are gated', () => {
  assert.equal(lockProofCleared({}), true, 'never asked');
  assert.equal(lockProofGate({ lockProof: { status: 'approved' } }), null);
  assert.equal(lockProofGate({ lockProof: { status: 'requested' } }), 'upload');
  assert.equal(lockProofGate({ lockProof: { status: 'pending' } }), 'pending');
  assert.equal(lockProofGate({ lockProof: { status: 'rejected' } }), 'rejected');
  assert.equal(lockProofGate({ lockProof: { status: 'weird' } }), 'upload');
});

test('files are checked before upload', () => {
  assert.equal(validLockProofFile({ size: 1000, type: 'image/jpeg' }), true);
  assert.equal(validLockProofFile({ size: 9 * 1024 * 1024, type: 'image/jpeg' }), false);
  assert.equal(validLockProofFile({ size: 10, type: 'image/gif' }), false);
  assert.equal(validLockProofFile(null), false);
});

test('every language has every text and the date is filled in', () => {
  for (const language of LOCK_PROOF_LANGUAGES) {
    for (const key of ['stepTitle', 'intro', 'note', 'privacy', 'fileLabel', 'confirm', 'missing', 'uploadTitle', 'uploadBody', 'rejectedTitle', 'rejectedBody', 'pendingTitle', 'pendingBody', 'upload', 'uploading', 'uploaded', 'noFile', 'invalid', 'failed', 'check', 'checking', 'warnTitle', 'warnWrite', 'good', 'bad', 'noConfirm', 'reasonLabel', ...LOCK_PROOF_REASONS.map(reason => `reason_${reason}`)]) {
      const text = lockProofText(language, key, { date: '2026-12-02' });
      assert.ok(text && text !== key && !text.includes('{'), `${language}.${key}`);
    }
  }
  assert.match(lockProofText('zh-Hant', 'note', { date: '2026-12-02' }), /2026-12-02/);
});

test('admin requests and decisions become pushes to the member', () => {
  const events = buildEvents({ lockProofs: [
    { id: 'a', lockProof: { status: 'requested', requestedAt: '2026-12-02T10:00:00.000Z' } },
    { id: 'b', lockProof: { status: 'approved', reviewedAt: '2026-12-02T10:01:00.000Z' } },
    { id: 'c', lockProof: { status: 'rejected', reviewedAt: '2026-12-02T10:02:00.000Z' } },
    { id: 'd', lockProof: { status: 'pending', submittedAt: 'x' } },
    { id: 'e', lockProof: { status: 'approved', waived: true } }
  ] });
  assert.deepEqual(events.map(event => [event.recipient, event.messageKey, event.type]), [
    ['a', 'lockProofRequested', 'verificationReviewed'],
    ['b', 'lockProofApproved', 'verificationReviewed'],
    ['c', 'lockProofRejected', 'verificationReviewed']
  ]);
});

test('signup, home gate, rules and admin are wired up', () => {
  const html = read('../index.html'), app = read('../app.js'), rules = read('../firestore.rules'), admin = read('../admin.html');
  assert.match(html, /id="lockProofStep"[\s\S]*name="lockProof" type="file"/);
  assert.match(html, /id="lockProofGateFile"/);
  assert.match(app, /batch\.set\(doc\(db, "lockProofs", user\.uid\)/);
  assert.match(app, /function memberVerified[^\n]*lockProofCleared/);
  assert.match(rules, /match \/lockProofs\/\{memberId\}/);
  assert.match(rules, /get\("lockProof", \{"status": "approved"\}\)/);
  assert.match(admin, /data-lock-request=/);
  for (const reason of LOCK_PROOF_REASONS) assert.match(admin, new RegExp(`data-lock-reject="${reason}"`));
  assert.match(html, /id="lockProofStep"[\s\S]*data-lock-warning/);
  assert.match(html, /id="lockProofGateConfirm"/);
  assert.match(app, /if \(!confirmBox\.checked\)/);
  assert.match(admin, /deleteDoc\(doc\(db, "lockProofs", memberId\)\)/);
});
