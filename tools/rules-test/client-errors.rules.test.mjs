// Firestore rules: clientErrors (script errors sent by error-report.js for the nightly maintenance job).
// Run with the other rules tests: npm test --prefix tools/rules-test
import test from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-lockspace-client-errors', firestore: { rules: fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 } });
await env.withSecurityRulesDisabled(async ctx => {
  await setDoc(doc(ctx.firestore(), 'admins/boss'), { role: 'admin' });
  await setDoc(doc(ctx.firestore(), 'clientErrors/old'), { userId: 'alice', message: 'x', appVersion: '1', createdAt: 'then' });
});
const alice = env.authenticatedContext('alice').firestore();
const boss = env.authenticatedContext('boss').firestore();
const guest = env.unauthenticatedContext().firestore();
const entry = extra => ({ userId: 'alice', message: 'TypeError: x is undefined', source: 'https://lockspace-app.github.io/app.js', line: 12, column: 3, stack: 'at f', page: '/', userAgent: 'UA', appVersion: '4.9.5', createdAt: serverTimestamp(), ...extra });

test('signed-in user can send an error', () => assertSucceeds(setDoc(doc(alice, 'clientErrors/a1'), entry())));
test('guest cannot send an error', () => assertFails(setDoc(doc(guest, 'clientErrors/g1'), entry())));
test('cannot send as someone else', () => assertFails(setDoc(doc(alice, 'clientErrors/a2'), entry({ userId: 'bob' }))));
test('extra fields refused', () => assertFails(setDoc(doc(alice, 'clientErrors/a3'), entry({ email: 'x' }))));
test('oversized message refused', () => assertFails(setDoc(doc(alice, 'clientErrors/a4'), entry({ message: 'x'.repeat(301) }))));
test('client time refused', () => assertFails(setDoc(doc(alice, 'clientErrors/a5'), entry({ createdAt: new Date() }))));
test('member cannot read errors', () => assertFails(getDoc(doc(alice, 'clientErrors/old'))));
test('member cannot delete errors', () => assertFails(deleteDoc(doc(alice, 'clientErrors/old'))));
test('admin can read errors', () => assertSucceeds(getDoc(doc(boss, 'clientErrors/old'))));
test.after(() => env.cleanup());
