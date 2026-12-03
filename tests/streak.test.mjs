import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { localDate, localHour, minutesUntilMidnight, dayNumber, emptyStreak, recordSubmission, streakStatus, reminderDue, isValidTimeZone } from '../streak.js';
import { reminderMessage } from '../tools/reminders/reminder-copy.mjs';

const at = iso => new Date(iso);

test('daily rollover follows the member time zone instead of Taipei', () => {
  const moment = at('2026-11-30T20:30:00Z');
  assert.equal(localDate('Asia/Taipei', moment), '2026-12-01');
  assert.equal(localDate('America/New_York', moment), '2026-11-30');
  assert.equal(localDate('Pacific/Kiritimati', moment), '2026-12-01');
  assert.equal(localHour('America/New_York', moment), 15);
  assert.equal(minutesUntilMidnight('America/New_York', moment), 8 * 60 + 30);
  assert.equal(localDate('Not/AZone', moment), '2026-12-01', 'invalid zones fall back to Taipei');
  assert.equal(isValidTimeZone('Europe/London'), true);
  assert.equal(isValidTimeZone('x'.repeat(65)), false);
});

test('day numbers are consecutive across months and years', () => {
  assert.equal(dayNumber('1970-01-01'), 0);
  assert.equal(dayNumber('2027-01-01') - dayNumber('2026-12-31'), 1);
  assert.equal(dayNumber('2028-03-01') - dayNumber('2028-02-29'), 1);
  assert.ok(Number.isNaN(dayNumber('2026/11/30')));
});

test('streaks grow by consecutive days, restart after a gap, and keep the best', () => {
  let streak = emptyStreak('Asia/Taipei');
  streak = recordSubmission(streak, '2026-11-28');
  streak = recordSubmission(streak, '2026-11-29');
  streak = recordSubmission(streak, '2026-11-30');
  assert.deepEqual([streak.current, streak.best, streak.lastDate], [3, 3, '2026-11-30']);
  assert.equal(recordSubmission(streak, '2026-11-30'), streak, 'same day does not count twice');
  assert.equal(recordSubmission(streak, '2026-11-29'), streak, 'older days are ignored');
  streak = recordSubmission(streak, '2026-12-03');
  assert.deepEqual([streak.current, streak.best], [1, 3]);
  assert.equal(streak.timeZone, 'Asia/Taipei');
});

test('status tells done, at-risk and broken apart', () => {
  const streak = recordSubmission(recordSubmission(emptyStreak('UTC'), '2026-11-29'), '2026-11-30');
  assert.deepEqual(streakStatus(streak, '2026-11-30'), { state: 'done', current: 2, best: 2 });
  assert.deepEqual(streakStatus(streak, '2026-12-01'), { state: 'at-risk', current: 2, best: 2 });
  assert.deepEqual(streakStatus(streak, '2026-12-02'), { state: 'broken', current: 0, best: 2, lost: 2 });
  assert.equal(streakStatus(null, '2026-12-02').state, 'none');
});

test('reminders fire once, from the local hour until midnight, only when today is not submitted', () => {
  const subscription = { timeZone: 'America/New_York', reminderHour: 21, lastSentDate: '' };
  const streak = recordSubmission(emptyStreak('America/New_York'), '2026-11-30');
  const ninePmNewYork = at('2026-12-02T02:07:00Z'); // 21:07 on 1 Dec in New York
  assert.deepEqual(reminderDue(subscription, streak, ninePmNewYork), { today: '2026-12-01', status: { state: 'at-risk', current: 1, best: 1 } });
  assert.equal(reminderDue(subscription, streak, at('2026-12-02T01:07:00Z')), null, 'before the reminder hour');
  assert.equal(reminderDue(subscription, streak, at('2026-12-02T04:52:00Z')).today, '2026-12-01', 'a late run before midnight still sends');
  assert.equal(reminderDue(subscription, streak, at('2026-12-02T05:07:00Z')), null, 'after midnight it is a new day, before its reminder hour');
  assert.equal(reminderDue({ ...subscription, lastSentDate: '2026-12-01' }, streak, ninePmNewYork), null, 'already sent');
  assert.equal(reminderDue(subscription, recordSubmission(streak, '2026-12-01'), ninePmNewYork), null, 'already submitted');
  assert.equal(reminderDue(subscription, null, ninePmNewYork).status.state, 'none');
});

test('push copy stays discreet and localised', () => {
  for (const language of ['zh-Hant', 'en', 'ja', 'ko', 'vi', 'ms', 'fil', 'unknown']) {
    const message = reminderMessage(language, { state: 'at-risk', current: 4 });
    assert.equal(message.title, 'Lockspace');
    assert.match(message.body, /4/);
    assert.doesNotMatch(message.body, /鎖|貞操|chastity|lock/i);
  }
  assert.doesNotMatch(reminderMessage('en', { state: 'broken', current: 0 }).body, /streak/);
});

test('member page rolls over on Taipei time for task dates and ships streak copy in every language', () => {
  const source = (fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8') + fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8'));
  assert.match(source, /function memberTimeZone\(\) \{\n      return DEFAULT_TIME_ZONE;/);
  const block = source.slice(source.indexOf('    const STREAK_TEXT'), source.indexOf('    function streakCopy'));
  const copy = new Function(`${block.replace('const STREAK_TEXT =', 'return')}`)();
  const keys = Object.keys(copy['zh-Hant']);
  for (const language of ['en', 'ja', 'ko', 'vi', 'ms', 'fil']) assert.deepEqual(Object.keys(copy[language]), keys, language);
});

test("evening review summary push states the count and the eligible share", async () => {
  const { reviewSummaryMessage } = await import("../tools/reminders/reminder-copy.mjs");
  assert.equal(reviewSummaryMessage("zh-Hant", 5, 4).body, "今天你的驗證有 5 人看過，符合率 80%。");
  assert.match(reviewSummaryMessage("xx", 1, 1).body, /1 人看過，符合率 100%/);
  for (const language of ["en", "ja", "ko", "vi", "ms", "fil"]) assert.doesNotMatch(reviewSummaryMessage(language, 3, 3).body, /\{/);
});
