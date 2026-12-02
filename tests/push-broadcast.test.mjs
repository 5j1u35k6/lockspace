import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { broadcastRequest, broadcastPayload } from '../tools/reminders/broadcast.mjs';

const uid = 'AbCdEf1234567890';

test('broadcast requests are checked before anything is sent', () => {
  assert.deepEqual(broadcastRequest({ title: '  ', body: ' 新功能上線 ', audience: 'all', uid }), { title: 'Lockspace', body: '新功能上線', audience: 'all', uid, translations: {} });
  assert.equal(broadcastRequest({ body: 'hi', audience: 'self', uid }).uid, uid);
  assert.throws(() => broadcastRequest({ body: '  ', audience: 'all', uid }), /empty-body/);
  assert.throws(() => broadcastRequest({ body: 'x'.repeat(241), audience: 'all', uid }), /body-too-long/);
  assert.throws(() => broadcastRequest({ title: 'x'.repeat(61), body: 'hi', audience: 'all', uid }), /title-too-long/);
  assert.throws(() => broadcastRequest({ body: 'hi', audience: 'everyone', uid }), /bad-audience/);
  assert.throws(() => broadcastRequest({ body: 'hi', audience: 'all', uid: '../admins' }), /bad-uid/);
  assert.throws(() => broadcastRequest({ body: 'hi', audience: 'self' }), /bad-uid/);
});

test('a broadcast does not replace the daily reminder notification', () => {
  const payload = broadcastPayload({ title: 'T', body: 'B' }, new Date(1000));
  assert.deepEqual(payload, { title: 'T', body: 'B', url: './', tag: 'lockspace-broadcast-1000' });
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /data\.tag\.startsWith\("lockspace-"\)/);
});

test('the workflow passes admin text through env, never into the shell script', () => {
  const workflow = readFileSync(new URL('../.github/workflows/push-broadcast.yml', import.meta.url), 'utf8');
  const run = workflow.split('\n').filter(line => line.trim().startsWith('run:'));
  assert.ok(run.every(line => !line.includes('${{')), 'no expressions inside run:');
  assert.match(workflow, /BROADCAST_BODY: \$\{\{ inputs\.body \}\}/);
});

test('a broadcast shows each device its own language', async () => {
  const { parseTranslations } = await import('../tools/reminders/broadcast.mjs');
  const request = broadcastRequest({ body: '新功能上線', audience: 'all', uid, translations: JSON.stringify({ en: { title: 'Lockspace', body: 'New feature is live' }, ja: { body: '新機能' }, xx: { body: 'ignored' }, ko: { body: '  ' } }) });
  assert.deepEqual(Object.keys(request.translations), ['en', 'ja']);
  assert.equal(broadcastPayload(request, new Date(1), 'en').body, 'New feature is live');
  assert.equal(broadcastPayload(request, new Date(1), 'ja').title, 'Lockspace');
  assert.equal(broadcastPayload(request, new Date(1), 'ko').body, '新功能上線');
  assert.equal(broadcastPayload(request, new Date(1), 'zh-Hant').body, '新功能上線');
  assert.deepEqual(parseTranslations(''), {});
  assert.throws(() => parseTranslations('{oops'), /bad-translations/);
  assert.throws(() => parseTranslations({ en: { body: 'x'.repeat(481) } }), /translation-too-long/);
  const workflow = readFileSync(new URL('../.github/workflows/push-broadcast.yml', import.meta.url), 'utf8');
  assert.match(workflow, /BROADCAST_TRANSLATIONS: \$\{\{ inputs\.translations \}\}/);
  const sender = readFileSync(new URL('../tools/reminders/send-broadcast.mjs', import.meta.url), 'utf8');
  assert.match(sender, /broadcastPayload\(request, sentAt, subscription\.language\)/);
});

test('the site keeps the push language in step with the chosen language', () => {
  assert.match(readFileSync(new URL('../app.js', import.meta.url), 'utf8'), /async function syncPushLanguage\(uid\)/);
  assert.match(readFileSync(new URL('../push-settings.js', import.meta.url), 'utf8'), /async languageChanged\(\)/);
});
