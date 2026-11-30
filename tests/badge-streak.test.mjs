import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { nextBadgeState, badgeStatus, addDays, taipeiDate, newBadgeId } from '../badge-streak.js';

test('streak extends only from yesterday and restarts after a gap', () => {
  assert.deepEqual(nextBadgeState({ streak: 0, startDate: '', lastDate: '' }, '2026-11-30'), { streak: 1, startDate: '2026-11-30', lastDate: '2026-11-30' });
  assert.deepEqual(nextBadgeState({ streak: 4, startDate: '2026-11-26', lastDate: '2026-11-29' }, '2026-11-30'), { streak: 5, startDate: '2026-11-26', lastDate: '2026-11-30' });
  assert.deepEqual(nextBadgeState({ streak: 4, startDate: '2026-11-25', lastDate: '2026-11-28' }, '2026-11-30'), { streak: 1, startDate: '2026-11-30', lastDate: '2026-11-30' });
  assert.equal(nextBadgeState({ streak: 2, startDate: '2026-11-29', lastDate: '2026-11-30' }, '2026-11-30'), null);
});

test('month, year and leap-day boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(nextBadgeState({ streak: 9, startDate: '2026-11-22', lastDate: '2026-11-30' }, '2026-12-01').streak, 10);
});

test('status seen by a visitor', () => {
  const badge = { streak: 7, startDate: '2026-11-24', lastDate: '2026-11-30' };
  assert.equal(badgeStatus(badge, '2026-11-30').state, 'active');
  assert.equal(badgeStatus(badge, '2026-12-01').state, 'pending');
  assert.equal(badgeStatus(badge, '2026-12-02').state, 'ended');
  assert.equal(badgeStatus(badge, '2026-12-02').streak, 7);
  assert.equal(badgeStatus({ streak: 0, startDate: '', lastDate: '' }, '2026-12-02').state, 'none');
});

test('Taipei day rolls over at 16:00 UTC', () => {
  assert.equal(taipeiDate(new Date('2026-11-30T15:59:59Z')), '2026-11-30');
  assert.equal(taipeiDate(new Date('2026-11-30T16:00:00Z')), '2026-12-01');
});

test('badge ids are unguessable and match the rules pattern', () => {
  const ids = new Set(Array.from({ length: 50 }, () => newBadgeId()));
  assert.equal(ids.size, 50);
  for (const id of ids) assert.match(id, /^[A-Za-z0-9_-]{24,40}$/);
});

test('public badge page never asks Firestore for the owner id or photos', () => {
  const html = fs.readFileSync(new URL('../badge.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /imageDataUrl|ownerId|displayName|submissions/);
  assert.match(html, /mask\.fieldPaths=streak/);
});
