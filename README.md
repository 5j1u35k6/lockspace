# Lockspace

An adults-only chastity-lock verification community. Members pass an 18+ birth-date check (ID photo reviewed by an admin, then deleted), draw a random daily task, submit a watermarked photo, and verify each other's photos. Wearers can invite a keyholder; members can share a public streak badge.

The live site is static: GitHub Pages serves `index.html`, `admin.html`, `keyholder.html`, `badge.html` and friends from this repository, and all data lives in Firebase Auth + Firestore (`firestore.rules`) on the free Spark plan. There is no server or build step.

## Development

The member site is `index.html` (markup) + `app.js` (application module) + `app.css`/`welcome.css` (styles). Translations live in `locales/<language>.json` (member pages, policies and feedback) and `inline-translations.js` (whole-sentence overrides); edit them directly, run `node scripts/stamp-translations.mjs` (updates the cache-busting version in every page), then run `node --test tests/*.test.mjs`. Supported languages are Traditional Chinese (default, no download), English, Japanese, Korean, Vietnamese, Malay and Filipino; the admin console is Traditional Chinese only. Serve the repository with a static HTTP server to preview. Member photos remain subject to the existing authorization rules and are not stored in a new browser cache.

The static Firebase SDK bundle uses the existing Firebase 12.3.0 APIs. Rebuild with `npm install --no-package-lock --prefix tools/firebase-bundle` then `npm run build --prefix tools/firebase-bundle` (package.json pins exact versions), or let `.github/workflows/build-firebase-bundle.yml` rebuild it; the versioned bundle retains license notices and avoids a second asset origin. Run all static tests with `npm test` (no install needed). Firestore rules tests (age-verification gate, private birth dates, password recovery, account-name lookup, keyholder invites, links and tasks; streaks and push subscriptions) run against the emulator: `npm i --prefix tools/rules-test` then `npm test --prefix tools/rules-test` (needs Java). Public entry content renders before SDK readiness; forms become active only after initialization. Feed photos render before review reads, with voting withheld until the corresponding reviews are available. Recent feed state is memory-only (60 seconds) and clears on logout.

### Versioning (版本號規則)

Versions are `Major.Minor.Patch`, e.g. `v2.4.1`. Compare with the version before the change and bump exactly one number:

| Part | 中文 | Bump when | Example |
| --- | --- | --- | --- |
| **Major** | 主版本號 | 重大改版、架構調整或不相容的變更 (big redesign, architecture change, anything incompatible: old data, links or app versions stop working). The first public release was `1.0.0`. | `4.0.1 → 5.0.0` |
| **Minor** | 次版本號 | 新增功能但維持向下相容 (a new feature or a new visible capability; existing data and links keep working). Resets Patch to 0. | `4.0.1 → 4.1.0` |
| **Patch** | 修訂版本號 (Hotfix) | 僅修復錯誤或微調，不影響相容性與新功能 (bug fix, copy/translation fix, styling tweak, performance or cleanup with no new feature). | `4.0.1 → 4.0.2` |

- One merged PR that changes the live site = one version. If it contains both a feature and fixes, it is a Minor bump. Layout, copy, translation and speed tweaks are Patch; a complete redesign of a main screen (重大改版), or a change that takes away access or moves stored data so old behaviour stops working, is Major.
- PRs that change nothing members see or use (README, tests, CI, scripts) keep the current version.
- History was renumbered under these rules on 2026-12-01 (first release = 1.0.0, old 0.40.0 = 4.0.0); CHANGELOG headings keep the original number as "(was x.y.z)".
- Bump with `node scripts/bump-version.mjs patch|minor|major`. It updates `package.json`, `APP_VERSION` and the `?v=` stamps in `app.js`, and the version in `index.html`, `admin.html` and `feedback.html`, and adds a dated TODO entry (Taipei date) to `CHANGELOG.md` (details for maintainers) and `RELEASE_NOTES` in `app.js` (short Traditional Chinese note shown to members: one line, two at most, 40 characters or fewer each; the app shows the latest 5). Replace both TODOs. `npm test` (`tests/version.test.mjs`) fails if the numbers disagree, a TODO is left, or versions go backwards.
- Put the version in the PR title, e.g. `Fix the streak reminder time (v4.0.2)`.

### 連續紀錄提醒 (streaks, time zones and push reminders)

- Lockspace runs on Taipei time (UTC+8) for every member. Streaks live in `memberStreaks/{uid}` (helpers in `streak.js`); the `timeZone` field is fixed to `Asia/Taipei` by the rules. Until the new `firestore.rules` are deployed the streak card stays hidden.
- Rules publish automatically when `firestore.rules` changes on main (`.github/workflows/firestore-rules.yml`, same `FIREBASE_SERVICE_ACCOUNT` secret); run it by hand with "Run workflow", or use Firebase console → Firestore → Rules.
- Push reminders are off until configured:
  1. `npx web-push generate-vapid-keys`.
  2. Put the public key in `PUSH_PUBLIC_KEY` in `index.html`.
  3. In GitHub → Settings → Secrets and variables → Actions add secrets `FIREBASE_SERVICE_ACCOUNT` (service-account JSON) and `VAPID_PRIVATE_KEY`, and variables `VAPID_PUBLIC_KEY`, `VAPID_SUBJECT` (e.g. `mailto:you@example.com`) and `REMINDERS_ENABLED=true`.
  4. The reminder is sent by a step of `.github/workflows/password-resets.yml`, which cron-job.org starts every 5 minutes (GitHub schedules never fired here). Before 21:00 Taipei the step exits without reading Firestore; from 21:00 it notifies members (once per day) when today's task is not submitted, so it arrives at 21:00: the 20:55 run waits in that step and sends at 21:00:00 (the 21:00 run is the fallback). `.github/workflows/streak-reminders.yml` runs the same sender by hand ("Run workflow"); it shares a concurrency group with password resets so the two never double-send.
- On iPhone/iPad, Web Push only works after "Add to Home Screen" (iOS 16.4+).

### 後台 App (admin app on its own origin)

- Android Chrome counts every page under `lockspace-app.github.io` as the member app, so the admin console is also deployed to Firebase Hosting at https://lockspace-19edc.web.app (free on Spark) by `.github/workflows/admin-hosting.yml` (uses the `FIREBASE_SERVICE_ACCOUNT` secret). `scripts/build-admin-site.mjs` copies the admin files into `admin-site/` and gives the manifest the whole origin as scope. Install the admin app from that address.

### 忘記密碼 (password recovery)

- Members create a recovery code under 我的帳號 → 救援碼 (only its SHA-256 hash is stored in `recoveryKeys/{uid}`). On the sign-in page, 忘記密碼？ files a write-only `passwordResets/{username}` request.
- `.github/workflows/usernames-backfill.yml` (run once by hand) registers every existing account name in `usernames/{name}`, which the signup screen reads to say a name is taken.
- `.github/workflows/password-resets.yml` processes requests when started (cron-job.org every few minutes, the admin console, or "Run workflow") with the same `FIREBASE_SERVICE_ACCOUNT` secret as the streak reminders (no other setup). Without that secret, requests wait until it is added. Run it by hand with "Run workflow". It also removes deactivated members an admin chose to delete for good, and members who deleted their own account (我的帳號 → 刪除帳號: the app removes their content, marks `members/{uid}` with `deactivation.method: "self-delete"` and files `accountDeletions/{uid}`; the job sweeps any leftovers, removes the login and frees the name); the admin console can start it at once if the admin saved a fine-grained GitHub token (this repo, Actions read/write only) under 立即刪除設定 (stored only in that browser).
- `.github/workflows/push-broadcast.yml` sends an admin-written push (admin console → 發送推播) to the admin only (test) or to every member with reminders on. It uses the same secrets/vars as the streak reminders and the same Actions key as 立即刪除設定.

### 每日維護 (nightly maintenance)

- `error-report.js` (loaded first on `index.html`) catches script errors; once a member is signed in, `app.js` writes them to `clientErrors` (create-only, admins read).
- `.github/workflows/maintenance-digest.yml` is started each night (about 03:00 Taipei) by the owner's Claude maintenance task. `tools/maintenance/digest.mjs` gathers the last 26 hours of feedback, grouped script errors and open admin queues, encrypts them with `tools/maintenance/digest-public.pem` (the repository and its artifacts are public) and uploads a 3-day artifact. Decrypt with `node tools/maintenance/decrypt-digest.mjs digest.enc.json <private key>`; the private key is kept only in the owner's private project files. The job also removes `clientErrors` older than 14 days.

### Age gate

- Only members whose birth proof an admin approved (`members/{uid}.verification.status == "approved"`) can see other members' photos, profiles and votes, submit photos, vote, report or hold a keyholder link. Pending or rejected members see a status panel on the dashboard.
