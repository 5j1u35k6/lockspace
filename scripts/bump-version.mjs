// Bump the Lockspace version (Major.Minor.Patch; see "Versioning" in README.md).
//   node scripts/bump-version.mjs patch   bug fix or small tweak, no new feature
//   node scripts/bump-version.mjs minor   new feature, still compatible
//   node scripts/bump-version.mjs major   big redesign or incompatible change (stays 0 until launch)
// Updates package.json, APP_VERSION and the ?v= stamps in app.js, every version in index.html,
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pkg = JSON.parse(read('package.json'));
  const from = pkg.version;
  const to = nextVersion(from, process.argv[2]);
  const date = taipeiDate();
  const escaped = from.replace(/\./g, '\\.');

  pkg.version = to;
  write('package.json', JSON.stringify(pkg, null, 2) + '\n');

  let app = read('app.js');
  app = app.replace(`const APP_VERSION = "${from}";`, `const APP_VERSION = "${to}";`)
    .replace(new RegExp(`\\?v=${escaped}(?=["'])`, 'g'), `?v=${to}`)
    .replace('const RELEASE_NOTES = [\n', `const RELEASE_NOTES = [\n      { version:"${to}", date:"${date}", changes:["TODO"] },\n`);
  write('app.js', app);

  write('index.html', read('index.html').replace(new RegExp(`(?<![\\d.])${escaped}(?![\\d.])`, 'g'), to));
  write('CHANGELOG.md', `## ${to} — ${date}\n\n- TODO\n\n` + read('CHANGELOG.md'));
  console.log(`${from} → ${to}. Now replace the TODO in CHANGELOG.md (details) and RELEASE_NOTES in app.js (short Chinese note for members).`);
}
