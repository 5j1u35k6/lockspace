# Lockspace

An adult-member task verification app. Visitors must sign in with ChatGPT and complete the Lockspace member registration before seeing the task feed or member photos. A new registration includes an 18+ self-attestation and explicit consent to show filled profile fields to registered members.

## Features

- One randomly generated six-digit task code per day in Asia/Taipei.
- Public-to-members profile fields for lock brand, lock color, cage length/width, uncaged length/girth, height, weight, skin tone, and body type.
- Browser watermarking before upload; the watermarked JPEG keeps its aspect ratio and is shown without cropping.
- Server-side stripping of common JPEG EXIF, IPTC, and comment segments.
- Random object keys in a private R2 bucket. Photos are streamed only through an authenticated route to registered members; no public bucket URL is used.
- One vote per member per submission, no self-voting, report submission, deletion of one's own posts, and account deletion.
- Upload size cap and per-account upload rate limit.

## Development

Requires Node.js 22.13 or newer.

```sh
npm ci
npm run db:generate
npm run build
```

For local development, use the Sites preview workflow. The starter has a development-only mock sign-in at `/signin-with-chatgpt?return_to=/`. Mock sign-in is not included in production.

The app expects a D1 binding named `DB` and a private R2 binding named `BUCKET`, declared in `.openai/hosting.json`. Sites creates and connects those resources during publication; do not make the bucket public. D1 schema changes live in `db/schema.ts` and generated migrations in `drizzle/`.

## Image and privacy boundaries

Uploaded photos are stored in R2, not in this repository. Only registered, signed-in members can read verification photos. Members may still save or screenshot images after viewing them; the app cannot prevent that. The watermark is a deterrent and attribution aid, not access control.

ChatGPT sign-in identifies an account but does not independently verify a person's age. The current flow only has an 18+ self-attestation. Keep the hosted Site owner-restricted until an appropriate age-assurance process, operating rules, and report-review process are in place. Reports are recorded in D1 but this version does not include a moderator console or automatic takedown workflow.

Filled profile measurements are visible to signed-in registered members as requested. Do not use production data in local development or commit personal data, uploaded images, or credentials to GitHub.

## GitHub Pages member frontend

The currently deployed GitHub Pages frontend is `index.html` plus `welcome.css` (Firebase); the React/Sites application is a separate deployment. For this static frontend, translations live in `locales/<language>.json` (member pages, policies and feedback) and `inline-translations.js` (whole-sentence overrides); edit them directly, run `node scripts/stamp-translations.mjs` (updates the cache-busting version in every page), then run `node --test tests/*.test.mjs`. Supported languages are Traditional Chinese (default, no download), English, Japanese, Korean, Vietnamese, Malay and Filipino; the admin console is Traditional Chinese only. Serve the repository with a static HTTP server to preview. Member photos remain subject to the existing authorization rules and are not stored in a new browser cache.

The static Firebase SDK bundle uses the existing Firebase 12.3.0 APIs. Rebuild with `npm ci --prefix tools/firebase-bundle` then `npm run build --prefix tools/firebase-bundle`; the versioned bundle retains license notices and avoids a second asset origin. Run all static tests with `node --test tests/*.test.mjs`. Firestore rules tests (keyholder invites, links and tasks; streaks and push subscriptions) run against the emulator: `npm i --prefix tools/rules-test` then `npm test --prefix tools/rules-test` (needs Java). Public entry content renders before SDK readiness; forms become active only after initialization. Feed photos render before review reads, with voting withheld until the corresponding reviews are available. Recent feed state is memory-only (60 seconds) and clears on logout.

### 連續紀錄提醒 (streaks, time zones and push reminders)

- Lockspace runs on Taipei time (UTC+8) for every member. Streaks live in `memberStreaks/{uid}` (helpers in `streak.js`); the `timeZone` field is fixed to `Asia/Taipei` by the rules. Until the new `firestore.rules` are deployed the streak card stays hidden.
- Deploy rules after merging: `firebase deploy --only firestore:rules`.
- Push reminders are off until configured:
  1. `npx web-push generate-vapid-keys`.
  2. Put the public key in `PUSH_PUBLIC_KEY` in `index.html`.
  3. In GitHub → Settings → Secrets and variables → Actions add secrets `FIREBASE_SERVICE_ACCOUNT` (service-account JSON) and `VAPID_PRIVATE_KEY`, and variables `VAPID_PUBLIC_KEY`, `VAPID_SUBJECT` (e.g. `mailto:you@example.com`) and `REMINDERS_ENABLED=true`.
  4. `.github/workflows/streak-reminders.yml` then runs hourly and notifies members at 21:00 Taipei time when today's task is not submitted. Test with "Run workflow".
- On iPhone/iPad, Web Push only works after "Add to Home Screen" (iOS 16.4+).
