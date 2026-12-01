# Lockspace

An adults-only chastity-lock verification community. Members pass an 18+ birth-date check (ID photo reviewed by an admin, then deleted), draw a random daily task, submit a watermarked photo, and verify each other's photos. Wearers can invite a keyholder; members can share a public streak badge.

The live site is static: GitHub Pages serves `index.html`, `admin.html`, `keyholder.html`, `badge.html` and friends from this repository, and all data lives in Firebase Auth + Firestore (`firestore.rules`) on the free Spark plan. There is no server or build step.

## Development

The member site is `index.html` (markup) + `app.js` (application module) + `app.css`/`welcome.css` (styles). Translations live in `locales/<language>.json` (member pages, policies and feedback) and `inline-translations.js` (whole-sentence overrides); edit them directly, run `node scripts/stamp-translations.mjs` (updates the cache-busting version in every page), then run `node --test tests/*.test.mjs`. Supported languages are Traditional Chinese (default, no download), English, Japanese, Korean, Vietnamese, Malay and Filipino; the admin console is Traditional Chinese only. Serve the repository with a static HTTP server to preview. Member photos remain subject to the existing authorization rules and are not stored in a new browser cache.

The static Firebase SDK bundle uses the existing Firebase 12.3.0 APIs. Rebuild with `npm install --no-package-lock --prefix tools/firebase-bundle` then `npm run build --prefix tools/firebase-bundle` (package.json pins exact versions), or let `.github/workflows/build-firebase-bundle.yml` rebuild it; the versioned bundle retains license notices and avoids a second asset origin. Run all static tests with `npm test` (no install needed). Firestore rules tests (age-verification gate, private birth dates, password recovery, keyholder invites, links and tasks; streaks and push subscriptions) run against the emulator: `npm i --prefix tools/rules-test` then `npm test --prefix tools/rules-test` (needs Java). Public entry content renders before SDK readiness; forms become active only after initialization. Feed photos render before review reads, with voting withheld until the corresponding reviews are available. Recent feed state is memory-only (60 seconds) and clears on logout.

### 連續紀錄提醒 (streaks, time zones and push reminders)

- Lockspace runs on Taipei time (UTC+8) for every member. Streaks live in `memberStreaks/{uid}` (helpers in `streak.js`); the `timeZone` field is fixed to `Asia/Taipei` by the rules. Until the new `firestore.rules` are deployed the streak card stays hidden.
- Publish rules after merging: Firebase console → Firestore → Rules, or `firebase deploy --only firestore:rules`.
- Push reminders are off until configured:
  1. `npx web-push generate-vapid-keys`.
  2. Put the public key in `PUSH_PUBLIC_KEY` in `index.html`.
  3. In GitHub → Settings → Secrets and variables → Actions add secrets `FIREBASE_SERVICE_ACCOUNT` (service-account JSON) and `VAPID_PRIVATE_KEY`, and variables `VAPID_PUBLIC_KEY`, `VAPID_SUBJECT` (e.g. `mailto:you@example.com`) and `REMINDERS_ENABLED=true`.
  4. `.github/workflows/streak-reminders.yml` then runs every 15 minutes and notifies members from 21:00 Taipei time (once per day, even if a scheduled run is late) when today's task is not submitted. Test with "Run workflow".
- On iPhone/iPad, Web Push only works after "Add to Home Screen" (iOS 16.4+).

### 忘記密碼 (password recovery)

- Members create a recovery code under 我的帳號 → 救援碼 (only its SHA-256 hash is stored in `recoveryKeys/{uid}`). On the sign-in page, 忘記密碼？ files a write-only `passwordResets/{username}` request.
- `.github/workflows/password-resets.yml` processes requests every 15 minutes with the same `FIREBASE_SERVICE_ACCOUNT` secret as the streak reminders (no other setup). Without that secret, requests wait until it is added. Run it by hand with "Run workflow".

### Age gate

- Only members whose birth proof an admin approved (`members/{uid}.verification.status == "approved"`) can see other members' photos, profiles and votes, submit photos, vote, report or hold a keyholder link. Pending or rejected members see a status panel on the dashboard.
