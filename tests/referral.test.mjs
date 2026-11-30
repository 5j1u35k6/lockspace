import test from 'node:test';
import assert from 'node:assert/strict';
import { createReferralCode, isReferralCode, readReferralParam, referralUrl, rememberReferral, storedReferral, forgetReferral, referralSummary, REFERRAL_TEXT, referralCopy } from '../referral.js';

function memoryStorage() {
  const map = new Map();
  return { getItem: k => map.has(k) ? map.get(k) : null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
}

test('codes are 8 unambiguous characters and match the rules pattern', () => {
  const codes = new Set(Array.from({ length: 50 }, () => createReferralCode()));
  assert.equal(codes.size, 50);
  for (const code of codes) { assert.ok(isReferralCode(code)); assert.match(code, /^[A-Z2-9]{8}$/); }
  assert.equal(isReferralCode('ABCD2341'), false);
});

test('link parameter is read, normalised and turned into a share URL', () => {
  assert.equal(readReferralParam('?ref=abcd2345'), 'ABCD2345');
  assert.equal(readReferralParam('?ref=nope'), null);
  assert.equal(referralUrl({ href: 'https://lockspace-app.github.io/index.html#x' }, 'ABCD2345'), 'https://lockspace-app.github.io/?ref=ABCD2345');
});

test('a remembered code lasts 30 days and can be forgotten', () => {
  const storage = memoryStorage(), now = Date.UTC(2026, 10, 30);
  rememberReferral('ABCD2345', storage, now);
  assert.equal(storedReferral(storage, now + 29 * 86400000), 'ABCD2345');
  assert.equal(storedReferral(storage, now + 31 * 86400000), null);
  rememberReferral('ABCD2345', storage, now);
  forgetReferral(storage);
  assert.equal(storedReferral(storage, now), null);
});

test('summary counts verified friends toward the next milestone', () => {
  assert.deepEqual(referralSummary([]), { joined: 0, verified: 0, next: 1 });
  assert.deepEqual(referralSummary([{ status: 'approved' }, { status: 'pending' }]), { joined: 2, verified: 1, next: 3 });
  assert.equal(referralSummary(Array.from({ length: 10 }, () => ({ status: 'approved' }))).next, null);
});

test('copy exists in all seven languages', () => {
  const keys = Object.keys(REFERRAL_TEXT['zh-Hant']).sort();
  for (const language of ['en', 'ja', 'ko', 'vi', 'ms', 'fil']) assert.deepEqual(Object.keys(REFERRAL_TEXT[language]).sort(), keys, language);
  assert.equal(referralCopy('en', 'stats', { joined: 3, verified: 1 }), '3 joined · 1 verified');
});
