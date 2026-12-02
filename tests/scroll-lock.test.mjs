import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('scroll lock is loaded on member and keyholder pages', () => {
  for (const page of ['index.html', 'keyholder.html']) assert.match(read(page), /<script src="scroll-lock\.js\?v=[^"]+"><\/script>/, page);
});

test('scroll lock pins the body while any dialog or the account menu is open', () => {
  const src = read('scroll-lock.js');
  assert.match(src, /dialog\[open\]/);
  assert.match(src, /details\.account-menu\[open\]/);
  assert.match(src, /position = "fixed"/);
  assert.match(src, /window\.scrollTo\(0, savedY\)/);
});

test('dialogs contain overscroll', () => {
  assert.match(read('welcome.css'), /dialog, \.account-menu \.header-actions \{ overscroll-behavior: contain; \}/);
});
