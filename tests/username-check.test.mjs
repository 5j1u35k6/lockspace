import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');

test('signup screen checks if the account name is taken before the profile form', () => {
  assert.match(html, /id="signupAccountStatus"[^>]*aria-live="polite"/);
  assert.match(app, /getDoc\(doc\(db, "usernames", key\)\)/);
  assert.match(app, /signupAccountInput\.addEventListener\("input"/);
  assert.match(app, /signupAccountInput\.addEventListener\("blur"/);
  // A taken name stops the signup before the visitor reaches the profile form.
  const submit = app.slice(app.indexOf('quickSignupForm.addEventListener("submit"'));
  assert.ok(submit.indexOf('taken === true') < submit.indexOf('showOnly(registrationPage)'));
});

test('members claim their name and free it when deleting the account', () => {
  assert.match(app, /onAuthStateChanged\(auth, user => \{ if \(user\) claimUsername\(user\); \}\);/);
  // Deleting the account files accountDeletions/{uid}; the service-account job frees the name.
  assert.match(app, /batch\.set\(doc\(db, "accountDeletions", uid\)/);
  assert.match(fs.readFileSync(new URL('../tools/password-resets/account-deletions.mjs', import.meta.url), 'utf8'), /db\.doc\(`usernames\/\$\{name\}`\)/);
  assert.match(rules, /match \/usernames\/\{name\} \{\s*allow get: if true;\s*allow list: if false;/);
});

test('every language has the available message', () => {
  for (const lang of ['en', 'ja', 'ko', 'vi', 'ms', 'fil']) {
    const ui = JSON.parse(fs.readFileSync(new URL(`../locales/${lang}.json`, import.meta.url), 'utf8')).ui;
    assert.ok(ui['可以使用這個帳號。'], lang);
    assert.ok(ui['這個帳號已註冊。'], lang);
  }
});
