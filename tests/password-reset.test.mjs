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

// Sealed requests (6.7.2): the browser seals { code, newPassword } with reset-seal.js;
// only the workflow's RESET_PRIVATE_KEY opens them.
import { generateKeyPairSync, createPublicKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { sealReset, RESET_PUBLIC_KEY } from '../reset-seal.js';
import { openSealed, SEALED_PATTERN } from '../tools/password-resets/reset-core.mjs';

const pair = () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 });
  return { pub: publicKey.export({ type: 'spki', format: 'pem' }), priv: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
};
const keys = pair();

test('a sealed reset opens with the private key and only with it', async () => {
  const sealed = await sealReset({ code: 'ABCDEFGHIJKLMNOPQRSTUVWX', newPassword: 'NewPass!1' }, keys.pub);
  assert.match(sealed, SEALED_PATTERN);
  assert.doesNotMatch(sealed, /NewPass|ABCDEFGHIJ/);
  assert.deepEqual(openSealed(sealed, keys.priv), { code: 'ABCDEFGHIJKLMNOPQRSTUVWX', newPassword: 'NewPass!1' });
  assert.equal(openSealed(sealed, pair().priv), null);
  const parts = sealed.split('.');
  const data = Buffer.from(parts[3], 'base64'); data[0] ^= 1;
  assert.equal(openSealed([parts[0], parts[1], parts[2], data.toString('base64')].join('.'), keys.priv), null);
  assert.equal(openSealed('v1.AAAA.AAAA.AAAA', keys.priv), null);
  assert.equal(openSealed(sealed, ''), null);
  assert.equal(openSealed({ code: 'x' }, keys.priv), null);
});

test('two seals of the same request differ', async () => {
  const request = { code: 'ABCDEFGHIJKLMNOPQRSTUVWX', newPassword: 'NewPass!1' };
  assert.notEqual(await sealReset(request, keys.pub), await sealReset(request, keys.pub));
});

test('the largest allowed request fits the Firestore rule', async () => {
  const sealed = await sealReset({ code: 'ABCDEFGHIJKLMNOPQRSTUVWX', newPassword: 'A!' + '密\u0000"'.repeat(42) }, RESET_PUBLIC_KEY);
  assert.ok(sealed.length <= 2400, `${sealed.length}`);
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.match(rules, /request\.resource\.data\.sealed\.size\(\) <= 2400/);
  assert.match(rules, /hasOnly\(\["username", "sealed", "statusId", "createdAt"\]\)/);
});

test('the shipped public key is RSA 3072 and the app seals before writing', () => {
  const key = createPublicKey(RESET_PUBLIC_KEY);
  assert.equal(key.asymmetricKeyType, 'rsa');
  assert.equal(key.asymmetricKeyDetails.modulusLength, 3072);
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /const sealed = await sealReset\(\{ code, newPassword \}\);/);
  assert.doesNotMatch(app, /passwordResets", username\), \{ username, code, newPassword/);
  const workflow = readFileSync(new URL('../.github/workflows/password-resets.yml', import.meta.url), 'utf8');
  assert.match(workflow, /RESET_PRIVATE_KEY: \$\{\{ secrets\.RESET_PRIVATE_KEY \}\}/);
});

test('the reset dialog pops a reminder on the field that breaks a rule', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /input\.setCustomValidity\(rt\(key\)\);[\s\S]{0,120}input\.reportValidity\(\);/);
  for (const [field, key] of [['account', 'badAccount'], ['code', 'badCode'], ['password', 'badPassword'], ['confirm', 'mismatch'], ['password', 'pwned']])
    assert.match(app, new RegExp(`resetFieldError\\(form\\.elements\\.${field}, "${key}"\\)`));
  assert.match(app, /form\.elements\.password\.addEventListener\("blur"/);
  assert.match(readFileSync(new URL('../app.css', import.meta.url), 'utf8'), /#passwordResetMessage\.error,#passwordChangeMessage\.error\{/);
});
