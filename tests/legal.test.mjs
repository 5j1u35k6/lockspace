import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { POLICIES, translations, OPERATOR } from '../scripts/build-policies.mjs';
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('every policy page is built from scripts/build-policies.mjs and translated to English', () => {
  const en = JSON.parse(read('locales/en.json')).policies;
  for (const page of Object.keys(POLICIES)) {
    const html = read(page);
    for (const [kind, zh] of POLICIES[page]) {
      const escaped = zh.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      assert.ok(html.includes(escaped), `${page} is out of date (run node scripts/build-policies.mjs): ${kind} ${zh.slice(0, 30)}`);
    }
    assert.deepEqual(en[page], translations(page), `${page} English translations are out of date`);
    assert.match(html, new RegExp(`initPolicyI18n\\("${page.replace('.', '\\.')}"\\)`));
    assert.match(html, /<script src="legal\.js\?v=[^"]+" defer><\/script>/);
    assert.ok(html.includes(OPERATOR.zh), `${page} names the operator`);
  }
});

test('other languages fall back to English on policy pages', () => {
  assert.match(read('i18n-runtime.js'), /ensureLocale\("en"\)/);
  for (const lang of ['ja', 'ko', 'vi', 'ms', 'fil'])
    for (const page of Object.keys(POLICIES)) assert.equal(JSON.parse(read(`locales/${lang}.json`)).policies[page], undefined, `${lang} ${page}`);
});

test('member pages link every policy and load the storage notice', () => {
  for (const page of ['index.html', 'keyholder.html', 'feedback.html', 'badge.html']) {
    const html = read(page);
    assert.match(html, /data-legal-links/, page);
    assert.match(html, /<script src="legal\.js\?v=[^"]+" defer><\/script>/, page);
  }
  const legal = read('legal.js');
  for (const href of ['terms.html', 'privacy.html', 'cookies.html', 'refund.html', 'terms.html#operator']) assert.ok(legal.includes(`"${href}"`), href);
  for (const lang of ['zh-Hant', 'en', 'ja', 'ko', 'vi', 'ms', 'fil']) assert.match(legal, new RegExp(`(^|\\s)"?${lang}"?: \\{`, 'm'), lang);
});

test('sign-up asks for terms consent and explicit special-category consent', () => {
  const html = read('index.html');
  assert.match(html, /<form id="quickSignupForm">[\s\S]*name="termsConsent" required[\s\S]*<\/form>/);
  assert.match(html, /name="sensitiveDataConsent" required/);
  assert.match(read('app.js'), /profile\.consentPolicy = POLICY_VERSION/);
});

test('member pushes carry a notification-settings action', () => {
  const sw = read('sw.js');
  assert.match(sw, /action: "settings"/);
  assert.match(sw, /#notifications/);
  assert.match(read('app.js'), /lockspace-open-push-settings/);
  assert.match(read('keyholder.html'), /lockspace-open-push-settings/);
});

test('members without the current consent are asked once, in every language', async () => {
  const { needsConsent, POLICY_VERSION, CONSENT_COPY } = await import('../consent-prompt.js');
  assert.equal(needsConsent({ profile: {} }), true);
  assert.equal(needsConsent({ profile: { consentPolicy: POLICY_VERSION } }), false);
  assert.equal(needsConsent(null), false);
  const keys = Object.keys(CONSENT_COPY['zh-Hant']);
  for (const lang of ['en', 'ja', 'ko', 'vi', 'ms', 'fil']) assert.deepEqual(Object.keys(CONSENT_COPY[lang]), keys, lang);
  const app = read('app.js');
  assert.match(app, /checkConsent\(\);/);
  assert.match(read('index.html'), /<dialog id="consentDialog"/);
});

test('review times promise 3 working days, not 24 hours', () => {
  for (const file of ['app.js', 'onboarding.js', 'lock-proof.js']) assert.doesNotMatch(read(file), /24 ?(小時|hours|時間|시간|giờ|jam|oras)/, file);
});
