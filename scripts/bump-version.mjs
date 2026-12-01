// Bump the Lockspace version (Major.Minor.Patch; see "Versioning" in README.md).
//   node scripts/bump-version.mjs patch   bug fix or small tweak, no new feature
//   node scripts/bump-version.mjs minor   new feature, still compatible
//   node scripts/bump-version.mjs major   big redesign or incompatible change (stays 0 until launch)
// Updates package.json, APP_VERSION and the ?v= stamps in app.js, the version shown and stamped in
// index.html, admin.html and feedback.html,
// and adds a TODO entry to CHANGELOG.md and RELEASE_NOTES; replace both TODOs before committing
// (npm test fails while they remain).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const write = (file, text) => fs.writeFileSync(path.join(root, file), text);

export const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export function nextVersion(current, part) {
  const match = SEMVER.exec(current);
  if (!match) throw new Error(`not a Major.Minor.Patch version: ${current}`);
  const [major, minor, patch] = match.slice(1).map(Number);
  if (part === 'major') return `${major + 1}.0.0`;
  if (part === 'minor') return `${major}.${minor + 1}.0`;
  if (part === 'patch') return `${major}.${minor}.${patch + 1}`;
  throw new Error('usage: node scripts/bump-version.mjs patch|minor|major');
}
export const taipeiDate = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(now);

export const PAGES = ['index.html', 'admin.html', 'feedback.html'];
// Write `to` everywhere the current version appears (package.json, app.js, PAGES).
export function setVersion(from, to) {
  const pkg = JSON.parse(read('package.json'));
  pkg.version = to;
  write('package.json', JSON.stringify(pkg, null, 2) + '\n');
  const escaped = from.replace(/\./g, '\\.');
  write('app.js', read('app.js').replace(/const APP_VERSION = "[^"]*";/, `const APP_VERSION = "${to}";`)
    .replace(new RegExp(`\\?v=${escaped}(?=["'])`, 'g'), `?v=${to}`));
  for (const page of PAGES) {
    let html = read(page)
      .replace(/<meta name="application-version" content="[^"]*">/, `<meta name="application-version" content="${to}">`)
      .replace(/(version-stamp">[^<]*v)\d+\.\d+\.\d+/g, `$1${to}`)
      .replace(/(<span>Lockspace v)\d+\.\d+\.\d+/g, `$1${to}`)
      .replace(/const APP_VERSION\s*=\s*"[^"]*";/, `const APP_VERSION="${to}";`);
    if (page === 'index.html') html = html.replace(new RegExp(`\\.(js|css)\\?v=${escaped}(?=["'])`, 'g'), `.$1?v=${to}`);
    write(page, html);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const from = JSON.parse(read('package.json')).version;
  const to = nextVersion(from, process.argv[2]);
  const date = taipeiDate();
  setVersion(from, to);
  write('app.js', read('app.js').replace('const RELEASE_NOTES = [\n', `const RELEASE_NOTES = [\n      { version:"${to}", date:"${date}", changes:["TODO"] },\n`));
  write('CHANGELOG.md', read('CHANGELOG.md').replace(/^## /m, `## ${to} — ${date}\n\n- TODO\n\n## `));
  console.log(`${from} → ${to}. Now replace the TODO in CHANGELOG.md (details) and RELEASE_NOTES in app.js (short Chinese note for members).`);
}
