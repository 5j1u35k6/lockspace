// Stamp a content hash of the translation files into every page, so browsers fetch
// updated translations immediately instead of serving a cached copy.
// Run after editing inline-translations.js, i18n-runtime.js or locales/*.json:
//   node scripts/stamp-translations.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PAGES = ['index.html', 'feedback.html', 'keyholder.html', 'privacy.html', 'terms.html', 'refund.html', 'cookies.html', 'badge.html'];
export function translationsHash() {
  const files = ['inline-translations.js', 'i18n-runtime.js',
    ...fs.readdirSync(path.join(root, 'locales')).filter(name => name.endsWith('.json')).sort().map(name => `locales/${name}`)];
  const hash = crypto.createHash('sha256');
  for (const file of files) hash.update(file).update('\0').update(fs.readFileSync(path.join(root, file))).update('\0');
  return hash.digest('hex').slice(0, 10);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const version = translationsHash();
  for (const page of PAGES) {
    const file = path.join(root, page);
    let html = fs.readFileSync(file, 'utf8');
    if (/<meta name="translations-version" content="[^"]*">/.test(html)) {
      html = html.replace(/<meta name="translations-version" content="[^"]*">/, `<meta name="translations-version" content="${version}">`);
    } else {
      html = html.replace(/(<meta name="application-version" content="[^"]*">)/, `$1\n  <meta name="translations-version" content="${version}">`);
    }
    html = html.replace(/i18n-runtime\.js\?v=[^"']*/g, `i18n-runtime.js?v=${version}`);
    fs.writeFileSync(file, html);
  }
  console.log(`translations-version ${version}`);
}
