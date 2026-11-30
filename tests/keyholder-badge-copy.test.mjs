import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KH_TEXT, keyholderCopy } from '../keyholder-copy.js';
import { BADGE_TEXT, badgeCopy } from '../badge-copy.js';
import { TASK_STATUS } from '../keyholder-core.js';

const LANGUAGES = ['en', 'ja', 'ko', 'vi', 'ms', 'fil'];

// Every Chinese source string the keyholder page shows, from markup and code.
function keyholderSources() {
  const html = fs.readFileSync(new URL('../keyholder.html', import.meta.url), 'utf8');
  const sources = new Set(Object.values(TASK_STATUS));
  for (const match of html.matchAll(/data-kh="([^"]+)"/g)) sources.add(match[1]);
  for (const match of html.matchAll(/copy\("([^"]+)"/g)) sources.add(match[1]);
  for (const match of html.matchAll(/(?:notice|copy)\([^,()]*?,\s*"([^"]*[一-鿿][^"]*)"/g)) sources.add(match[1]);
  for (const match of html.matchAll(/"([^"]*[一-鿿][^"]*)"/g)) if (KH_TEXT.en[match[1]]) sources.add(match[1]);
  return [...sources].filter(text => /[一-鿿]/.test(text));
}

test('keyholder page has every string in all seven languages', () => {
  const sources = keyholderSources();
  assert.ok(sources.length > 60);
  for (const language of LANGUAGES) {
    const missing = sources.filter(source => !KH_TEXT[language][source]);
    assert.deepEqual(missing, [], `${language} is missing strings`);
  }
  assert.equal(keyholderCopy('zh-Hant', '登出'), '登出');
  assert.equal(keyholderCopy('ja', '登出'), 'ログアウト');
  assert.equal(keyholderCopy('xx', '登出'), 'Sign out');
});

test('translations keep their {placeholders}', () => {
  for (const language of LANGUAGES) {
    for (const [source, text] of Object.entries(KH_TEXT[language])) {
      const want = [...source.matchAll(/\{\w+\}/g)].map(m => m[0]).sort();
      assert.deepEqual([...text.matchAll(/\{\w+\}/g)].map(m => m[0]).sort(), want, `${language}: ${source}`);
    }
    assert.match(BADGE_TEXT[language].chip, /\{n\}/);
  }
});

test('badge copy is complete in all seven languages and selectable on the badge page', () => {
  const keys = Object.keys(BADGE_TEXT['zh-Hant']);
  for (const language of LANGUAGES) assert.deepEqual(Object.keys(BADGE_TEXT[language]).sort(), [...keys].sort(), language);
  assert.equal(badgeCopy('ko', 'menu'), '인증 배지 공유');
  const html = fs.readFileSync(new URL('../badge.html', import.meta.url), 'utf8');
  for (const language of ['zh-Hant', ...LANGUAGES]) assert.match(html, new RegExp(`<option value="${language}">`));
});
