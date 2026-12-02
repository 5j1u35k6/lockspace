import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selfDeletionRecords, confirmsAccount, ACCOUNT_DELETE_TEXT, SELF_DELETE_METHOD } from '../account-delete.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('every language has every account-deletion string', () => {
  const keys = Object.keys(ACCOUNT_DELETE_TEXT['zh-Hant']).sort();
  for (const language of ['en', 'ja', 'ko', 'vi', 'ms', 'fil']) assert.deepEqual(Object.keys(ACCOUNT_DELETE_TEXT[language]).sort(), keys, language);
});

test('the typed account name must match, ignoring case and spaces', () => {
  assert.ok(confirmsAccount(' Alice ', 'alice'));
  assert.ok(!confirmsAccount('alic', 'alice'));
  assert.ok(!confirmsAccount('', ''));
});

test('self-deletion writes only the fields the rules accept', () => {
  const { member, request } = selfDeletionRecords({ uid: 'u1', username: 'alice', reason: ` ${'x'.repeat(400)} `, at: '2026-12-02T00:00:00.000Z' });
  assert.deepEqual(Object.keys(member).sort(), ['deactivation', 'deleted', 'deletedAt', 'username']);
  assert.deepEqual(Object.keys(member.deactivation).sort(), ['at', 'byName', 'byUid', 'method', 'reason']);
  assert.equal(member.deleted, true);
  assert.equal(member.deactivation.method, SELF_DELETE_METHOD);
  assert.equal(member.deactivation.byUid, 'u1');
  assert.equal(member.deactivation.reason.length, 300);
  assert.deepEqual(request, { username: 'alice', requestedBy: 'u1' });
});

test('the account menu offers deletion and the rules and admin console know self-deletion', () => {
  const html = read('index.html'), app = read('app.js'), rules = read('firestore.rules'), admin = read('admin.html');
  assert.match(html, /id="deleteAccountButton"/);
  assert.match(html, /id="accountDeleteDialog"/);
  assert.match(app, /reauthenticateWithCredential\(user, EmailAuthProvider\.credential/);
  assert.match(app, /batch\.set\(doc\(db, "accountDeletions", uid\)/);
  assert.match(rules, /deactivation\.method == "self-delete"/);
  assert.match(rules, /existsAfter\(\/databases\/\$\(database\)\/documents\/accountDeletions\/\$\(memberId\)\)/);
  assert.match(admin, /info\.method === "self-delete"/);
});
