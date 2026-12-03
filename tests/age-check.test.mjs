import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ageOn, taipeiToday, AGE_REJECT_REASONS, ageRejectText } from '../age-check.js';
const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('age is counted in whole years on the Taipei date', () => {
  assert.equal(ageOn('2008-12-04', '2026-12-03'), 17);
  assert.equal(ageOn('2008-12-03', '2026-12-03'), 18);
  assert.equal(ageOn('2001-05-12', '2026-12-03'), 25);
  assert.equal(ageOn('', '2026-12-03'), null);
  assert.equal(ageOn('2001-13-01', '2026-12-03'), null);
  assert.equal(taipeiToday(new Date('2026-12-02T16:30:00Z')), '2026-12-03');
});

test('every rejection reason has text in all seven languages', () => {
  for (const language of ['zh-Hant', 'en', 'ja', 'ko', 'vi', 'ms', 'fil'])
    for (const reason of AGE_REJECT_REASONS) assert.ok(ageRejectText(language, reason).length > 5, `${language} ${reason}`);
  assert.equal(ageRejectText('en', 'bogus'), '');
});

test('admin blocks under-18 approvals and records reasons and history', () => {
  const admin = read('admin.html');
  for (const reason of AGE_REJECT_REASONS) assert.match(admin, new RegExp(`data-age-reject="${reason}"`));
  assert.match(admin, /"verification\.rejectReason":status === "rejected" \? reason : ""/);
  assert.match(admin, /if \(status === "approved" && !\(ageOn\(data\.profile\?\.birthDate/);
  assert.match(admin, /setDoc\(doc\(collection\(db, "adminLog"\)\), entry\)/);
  const rules = read('firestore.rules');
  assert.match(rules, /match \/adminLog\/\{entryId\}[\s\S]*?request\.resource\.data\.byUid == request\.auth\.uid[\s\S]*?allow update, delete: if false;/);
  assert.match(rules, /match \/adminStats\/\{statId\} \{\s*allow read: if isAdmin\(\);\s*\}/);
  // v6.2.0: admins may delete push history entries; nobody writes them from a client.
  assert.match(rules, /match \/broadcastLog\/\{entryId\} \{\s*allow read: if isAdmin\(\);[^}]*allow delete: if isAdmin\(\);\s*\}/);
  assert.doesNotMatch(rules.match(/match \/broadcastLog\/\{entryId\} \{[^}]*\}/)[0], /allow (create|update|write)/);
  assert.match(read('app.js'), /ageRejectText\(currentLanguage\(\), state\.member\.verification\?\.rejectReason\)/);
  assert.match(read('keyholder.html'), /ageRejectText\(pageLanguage\(\)/);
});
