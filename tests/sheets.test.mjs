import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('every page loads the swipe-to-close sheets', () => {
  for (const page of ['index.html', 'keyholder.html', 'feedback.html', 'badge.html', 'privacy.html', 'terms.html', 'admin.html'])
    assert.match(read(page), /<script src="sheet-swipe\.js\?v=[^"]+" defer><\/script>/, page);
  assert.match(read('scripts/build-admin-site.mjs'), /'sheet-swipe\.js'/);
});

test('pages with photo uploads use the shared photo picker', () => {
  for (const page of ['index.html', 'keyholder.html']) {
    const html = read(page);
    if (/type="file"/.test(html)) assert.match(html, /<script src="photo-picker\.js\?v=[^"]+" defer><\/script>/, page);
  }
  assert.match(read('photo-picker.js'), /選擇照片/);
});

test('a sheet only starts closing when it is scrolled to the top', () => {
  const src = read('sheet-swipe.js');
  assert.match(src, /dialog\.scrollTop > 0\) return/);
  assert.match(src, /max-width: 640px/);
});

test('filter dropdowns open the shared bottom-sheet picker', () => {
  for (const page of ['index.html', 'feedback.html', 'admin.html']) {
    const html = read(page);
    assert.match(html, /<select[^>]*data-select-sheet/, page);
    assert.match(html, /<script src="select-sheet\.js\?v=[^"]+" defer><\/script>/, page);
  }
  assert.match(read('scripts/build-admin-site.mjs'), /'select-sheet\.js'/);
});

test('date fields with data-date-sheet load the calendar sheet', () => {
  for (const page of ['index.html', 'keyholder.html', 'feedback.html', 'badge.html', 'admin.html']) {
    const html = read(page);
    if (/data-date-sheet/.test(html)) assert.match(html, /<script src="date-sheet\.js\?v=[^"]+" defer><\/script>/, page);
  }
  assert.match(read('keyholder.html'), /name="dueDate"[^>]*data-date-sheet/);
});

test('member pages show a notice while offline', () => {
  for (const page of ['index.html', 'keyholder.html', 'feedback.html', 'badge.html', 'admin.html'])
    assert.match(read(page), /<script src="net-status\.js\?v=[^"]+" defer><\/script>/, page);
  assert.match(read('scripts/build-admin-site.mjs'), /'net-status\.js'/);
});
