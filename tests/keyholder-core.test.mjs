import test from 'node:test';
import assert from 'node:assert/strict';
import { createInviteCode, isInviteCode, readInviteCode, inviteUrl, inviteState, historyDates, safeImage } from '../keyholder-core.js';

test('invite codes are 12 unambiguous characters and parse from the link', () => {
  const code = createInviteCode({ getRandomValues(values) { values.forEach((_, i) => { values[i] = i * 7; }); } });
  assert.equal(code.length, 12);
  assert.ok(isInviteCode(code));
  assert.equal(readInviteCode(`?invite=${code.toLowerCase()}`), code);
  assert.equal(readInviteCode('?invite=../../x'), null);
  assert.equal(readInviteCode(''), null);
  const url = inviteUrl({ href: 'https://example.github.io/lockspace/keyholder.html?x=1#top' }, code);
  assert.equal(url, `https://example.github.io/lockspace/keyholder.html?invite=${code}`);
});

test('invite state follows status and expiry', () => {
  const now = Date.UTC(2026, 10, 30);
  assert.equal(inviteState({ status: 'open', expiresAt: { toMillis: () => now + 1 } }, now), 'open');
  assert.equal(inviteState({ status: 'open', expiresAt: { toMillis: () => now - 1 } }, now), 'expired');
  assert.equal(inviteState({ status: 'accepted', expiresAt: { toMillis: () => now + 1 } }, now), 'accepted');
  assert.equal(inviteState({ status: 'revoked', expiresAt: new Date(now + 1) }, now), 'revoked');
});

test('history dates are Taipei days, newest first', () => {
  // 2026-11-30 17:00 UTC is already 2026-12-01 in Taipei.
  assert.deepEqual(historyDates(new Date(Date.UTC(2026, 10, 30, 17)), 3), ['2026-12-01', '2026-11-30', '2026-11-29']);
});

test('only inline raster images are rendered', () => {
  assert.ok(safeImage('data:image/jpeg;base64,/9j/AA=='));
  assert.ok(!safeImage('javascript:alert(1)'));
  assert.ok(!safeImage('data:image/svg+xml;base64,AA=='));
  assert.ok(!safeImage('data:image/jpeg;base64,AA" onerror="x'));
});
