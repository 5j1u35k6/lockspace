import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ADMIN_FILES, hostedManifest } from '../scripts/build-admin-site.mjs';

test('every admin file exists and the hosted app owns its origin', () => {
  for (const file of ADMIN_FILES) assert.ok(fs.existsSync(new URL(`../${file}`, import.meta.url)), file);
  const admin = fs.readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
  for (const [, file] of admin.matchAll(/(?:src|href)="(?!https?:|#|index\.html|admin\.webmanifest)([^"?]+)/g)) assert.ok(ADMIN_FILES.includes(file), `admin.html needs ${file}`);
  const manifest = hostedManifest(JSON.parse(fs.readFileSync(new URL('../admin.webmanifest', import.meta.url), 'utf8')));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './admin.html');
  const config = JSON.parse(fs.readFileSync(new URL('../firebase.json', import.meta.url), 'utf8'));
  assert.equal(config.hosting.public, 'admin-site');
  assert.equal(config.firestore.rules, 'firestore.rules');
});
