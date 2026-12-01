import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { broadcastRequest, broadcastPayload } from '../tools/reminders/broadcast.mjs';

const uid = 'AbCdEf1234567890';

test('broadcast requests are checked before anything is sent', () => {
  assert.deepEqual(broadcastRequest({ title: '  ', body: ' 新功能上線 ', audience: 'all', uid }), { title: 'Lockspace', body: '新功能上線', audience: 'all', uid });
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
