import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = (fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8') + fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8'));
const loader = html.slice(html.indexOf('    const languageLoads ='), html.indexOf('    // end language loader'));
function harness(fetch) {
  const context = vm.createContext({ fetch, AbortSignal, TRANSLATIONS: {en:{Reviewed:'Approved'}}, Map });
  vm.runInContext(loader + '\nthis.load = ensureLanguage;', context);
  return context;
}
test('Traditional Chinese needs no language download', async () => {
  const ctx = harness(() => { throw new Error('Unexpected request'); });
  await ctx.load('zh-Hant');
});
test('concurrent requests share one download and retain reviewed copy', async () => {
  let count = 0;
  const ctx = harness(async () => { count++; return { ok:true, json: async () => ({ui:{Reviewed:'Unreviewed',Hello:'Hello'},tasks:{}}) }; });
  await Promise.all([ctx.load('en'),ctx.load('en')]);
  await ctx.load('en');
  assert.equal(count,1);
  assert.equal(ctx.TRANSLATIONS.en.Reviewed,'Approved');
  assert.equal(ctx.TRANSLATIONS.en.Hello,'Hello');
});
test('failed language requests can be retried', async () => {
  let count = 0;
  const ctx = harness(async () => ({ok:++count > 1,json:async()=>({ui:{},tasks:{}})}));
  await assert.rejects(ctx.load('en'));
  await ctx.load('en');
  assert.equal(count,2);
});
test('every supported non-default language has a valid dictionary', () => {
  const select = html.match(/<select id="languageSelect"[\s\S]*?<\/select>/)[0];
  for (const [,language] of select.matchAll(/value="([^"]+)"/g)) {
    if (language==='zh-Hant') continue;
    const data=JSON.parse(fs.readFileSync(new URL(`../locales/${language}.json`,import.meta.url),'utf8'));
    assert.ok(data.ui && data.tasks,language);
  }
});
const detector = html.slice(html.indexOf('    function detectInterfaceLanguage('), html.indexOf('    // end language detection'));
const detect = (saved, tags) => {
  const context = vm.createContext({});
  vm.runInContext(detector + '\nthis.detect = detectInterfaceLanguage;', context);
  return context.detect(saved, tags, ['zh-Hant','en','ja','ko','vi','ms','fil']);
};
test('language is chosen from the device locale, defaulting to Traditional Chinese', () => {
  assert.equal(detect('ja', ['en-US']), 'ja');
  assert.equal(detect('de', ['en-US']), 'en');
  assert.equal(detect(null, ['zh-TW']), 'zh-Hant');
  assert.equal(detect(null, ['zh-CN']), 'zh-Hant');
  assert.equal(detect(null, ['en-US', 'zh-HK']), 'zh-Hant');
  assert.equal(detect(null, ['en-TW']), 'zh-Hant');
  assert.equal(detect(null, ['ja-JP']), 'ja');
  assert.equal(detect(null, ['ko']), 'ko');
  assert.equal(detect(null, ['vi-VN']), 'vi');
  assert.equal(detect(null, ['ms-MY']), 'ms');
  assert.equal(detect(null, ['tl-PH']), 'fil');
  assert.equal(detect(null, ['fil']), 'fil');
  assert.equal(detect(null, ['en-SG']), 'en');
  assert.equal(detect(null, ['fr-FR']), 'zh-Hant');
  assert.equal(detect(null, []), 'zh-Hant');
});
test('only the supported languages are offered', () => {
  const select = html.match(/<select id="languageSelect"[\s\S]*?<\/select>/)[0];
  const values = [...select.matchAll(/value="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(values, ['zh-Hant','en','ja','ko','vi','ms','fil']);
  const dialog = [...html.matchAll(/class="language-option" data-language="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(dialog, values);
});
