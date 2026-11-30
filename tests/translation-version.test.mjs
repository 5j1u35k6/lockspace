import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PAGES, translationsHash } from '../scripts/stamp-translations.mjs';
test('pages carry the current translations version (run node scripts/stamp-translations.mjs)', () => {
  const version = translationsHash();
  for (const page of PAGES) {
    const html = fs.readFileSync(new URL(`../${page}`, import.meta.url), 'utf8');
    assert.match(html, new RegExp(`<meta name="translations-version" content="${version}">`), page);
    for (const [, v] of html.matchAll(/i18n-runtime\.js\?v=([^"']*)/g)) assert.equal(v, version, page);
  }
});
