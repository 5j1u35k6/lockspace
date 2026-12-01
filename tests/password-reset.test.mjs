import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { decideReset, hashCode, accountEmail } from '../tools/password-resets/reset-core.mjs';
import { newRecoveryCode, formatRecoveryCode, normalizeRecoveryCode, isRecoveryCode, hashRecoveryCode, newStatusId, RECOVERY_TEXT } from '../recovery.js';

test('recovery codes are 24 base32 characters and survive copy formatting', async () => {
  const code = newRecoveryCode(webcrypto);
  assert.ok(isRecoveryCode(code));
  assert.equal(normalizeRecoveryCode(formatRecoveryCode(code).toLowerCase() + ' '), code);
  assert.equal(await hashRecoveryCode(formatRecoveryCode(code), webcrypto), hashCode(code));
  assert.match(newStatusId(webcrypto), /^[A-Za-z0-9]{32}$/);
  assert.notEqual(newRecoveryCode(webcrypto), code);
});

test('every language has every recovery string', () => {
  const keys = Object.keys(RECOVERY_TEXT['zh-Hant']).sort();
  for (const language of ['en', 'ja', 'ko', 'vi', 'ms', 'fil']) assert.deepEqual(Object.keys(RECOVERY_TEXT[language]).sort(), keys, language);
});

function fakes(stored) {
  const calls = [];
  return { calls, deps: {
    findUid: async email => (email === accountEmail('alice') ? 'uid-a' : null),
    readHash: async uid => (uid === 'uid-a' ? stored : null),
    setPassword: async (uid, password) => calls.push(['set', uid, password]),
    dropKey: async uid => calls.push(['drop', uid])
  } };
}

test('a correct code resets the password once and drops the key', async () => {
  const code = 'ABCDEFGHIJKLMNOPQRSTUVWX';
  const { calls, deps } = fakes(hashCode(code));
  assert.equal(await decideReset({ username: 'Alice', code, newPassword: 'NewPass!1' }, deps), 'done');
  assert.deepEqual(calls, [['set', 'uid-a', 'NewPass!1'], ['drop', 'uid-a']]);
});

test('wrong code, unknown user, weak password or stale request change nothing', async () => {
  const code = 'ABCDEFGHIJKLMNOPQRSTUVWX';
  const { calls, deps } = fakes(hashCode(code));
  assert.equal(await decideReset({ username: 'alice', code: 'BBCDEFGHIJKLMNOPQRSTUVWX', newPassword: 'NewPass!1' }, deps), 'invalid');
  assert.equal(await decideReset({ username: 'bob', code, newPassword: 'NewPass!1' }, deps), 'invalid');
  assert.equal(await decideReset({ username: 'alice', code, newPassword: 'weakpass' }, deps), 'invalid');
  assert.equal(await decideReset({ username: 'alice', code, newPassword: 'NewPass!1', createdAtMs: 0 }, deps, 2 * 86400000), 'invalid');
  assert.equal(calls.length, 0);
});
