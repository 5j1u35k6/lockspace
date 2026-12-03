import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SEMVER, nextVersion } from '../scripts/bump-version.mjs';
const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const version = JSON.parse(read('package.json')).version;
const compare = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };

test('version is Major.Minor.Patch', () => {
  assert.match(version, SEMVER);
});

test('app.js, index.html and CHANGELOG.md show the package.json version (use scripts/bump-version.mjs)', () => {
  const app = read('app.js');
  assert.equal(/const APP_VERSION = "([^"]+)"/.exec(app)[1], version);
  assert.equal(/const RELEASE_NOTES = \[\s*\{ version:"([^"]+)"/.exec(app)[1], version);
  const html = read('index.html');
  assert.match(html, new RegExp(`<meta name="application-version" content="${version}">`));
  for (const [, shown] of html.matchAll(/Lockspace v(\d+\.\d+\.\d+)/g)) assert.equal(shown, version);
  assert.equal(/^## (\S+) — \d{4}-\d{2}-\d{2}/m.exec(read('CHANGELOG.md'))[1], version);
  for (const page of ['admin.html', 'feedback.html']) assert.match(read(page), new RegExp(`<meta name="application-version" content="${version}">`), page);
});

test('newest CHANGELOG and release-note entries are filled in', () => {
  const top = read('CHANGELOG.md').split(/^## /m)[1];
  assert.doesNotMatch(top, /^- TODO$/m);
  const notes = /const RELEASE_NOTES = \[\s*(\{[^\n]*\})/.exec(read('app.js'))[1];
  assert.doesNotMatch(notes, /\["TODO"\]/);
});

test('CHANGELOG and in-app release-note versions only go up', () => {
  const versions = [...read('CHANGELOG.md').matchAll(/^## (\d+\.\d+\.\d+) — /gm)].map(m => m[1]);
  const notes = [...read('app.js').matchAll(/\{ version: ?"(\d+\.\d+\.\d+)"/g)].map(m => m[1]);
  for (const list of [versions, notes])
    for (let i = 1; i < list.length; i++) assert.ok(compare(list[i - 1], list[i]) > 0, `${list[i - 1]} after ${list[i]}`);
});

test('bump rules: patch, minor and major reset the lower numbers', () => {
  assert.equal(nextVersion('2.4.1', 'patch'), '2.4.2');
  assert.equal(nextVersion('2.4.1', 'minor'), '2.5.0');
  assert.equal(nextVersion('2.4.1', 'major'), '3.0.0');
  assert.equal(nextVersion('0.40.0', 'patch'), '0.40.1');
  assert.throws(() => nextVersion('0.40', 'patch'));
  assert.throws(() => nextVersion('0.40.0', 'hotfix'));
});

test('release notes members see stay short: at most 2 lines of 40 characters each', () => {
  const app = read('app.js');
  const shown = Number(/const RELEASES_SHOWN = (\d+);/.exec(app)[1]);
  const entries = [...app.matchAll(/\{ version: ?"(\d+\.\d+\.\d+)", date: ?"[^"]+", changes: ?(\[[^\n]*?\]) \}/g)].slice(0, shown);
  assert.equal(entries.length, shown);
  for (const [, v, list] of entries) {
    const changes = JSON.parse(list);
    assert.ok(changes.length <= 2, `${v} has ${changes.length} lines`);
    for (const change of changes) assert.ok([...change].length <= 40, `${v}: "${change}" is ${[...change].length} characters (max 40)`);
  }
});
