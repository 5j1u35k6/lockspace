# Changelog

Versions follow Major.Minor.Patch (README → Versioning). On 2026-12-01 every earlier release was renumbered under that rule, counting the first release as 1.0.0; "(was x.y.z)" gives the number it originally shipped with, which older commit titles still use. Major releases: 2.0.0 redesigned landing page and member home; 3.0.0 enforced age gate and moved birth dates to private storage (members without an approved proof lose access); 4.0.0 one-screen member home.

## 6.8.0 — 2026-12-05

- 我的帳號 → 修改密碼 (new): a signed-in member enters the current password and a new one; the app reauthenticates and calls Firebase `updatePassword`, so the new password works immediately (the recovery-code reset still goes through the 5-minute job). Same rules as signup (8+ characters, uppercase, symbol, breached-password check), plus "must differ from the current one"; each problem pops a reminder on its field. Copy in 7 languages. The member Firebase bundle now exports `updatePassword` (rebuilt, `?v=5`).
- Recovery-code reset: the dialog checks the request status every 10 seconds instead of 30, and switches to sign-in with the account filled in once it is done.
- Push: an account has one push device. Members who turned pushes on with one device (e.g. their phone) were asked again on every other device (the 要開啟通知嗎？ dialog and the home reminder card). When `pushSubscriptions/{uid}` already points at another device, both now stay hidden; 我的帳號 → 推播通知 can still move pushes to this device.
- Tests: fixed a stale assertion from 6.7.3 (the reset dialog's breached-password message moved to `resetFieldError`).

## 6.7.3 — 2026-12-05

- Password reset dialog: a wrong account, incomplete recovery code, password that breaks the rule, mismatched confirmation or breached password now pops the browser's reminder bubble on that field, moves the cursor there and outlines it in red; the message under the form turns red (role="alert") instead of grey. Leaving the new-password field checks the rule at once; typing clears the reminder.

## 6.7.2 — 2026-12-05

- Password reset with a recovery code: the recovery code and new password used to be written to `passwordResets/{username}` in plain text and stayed there until the 5-minute job ran. The browser now seals both (`reset-seal.js`: AES-256-GCM, key wrapped with RSA-OAEP-SHA-256) and the request holds only `username`, `sealed`, `statusId`, `createdAt`. The job opens it with the new `RESET_PRIVATE_KEY` secret; without the secret, sealed requests wait instead of failing. Requests filed in plain text before this version are still processed.
- Rules: `passwordResets` accepts only the sealed shape (emulator test updated).

## 6.7.1 — 2026-12-05

- Keyholder signup now uses the member password rule (at least 8 characters with one uppercase letter and one special symbol, at most 128) and asks for the password twice. It used to accept 6 characters. Existing keyholders sign in as before.
- keyholder.html and feedback.html loaded the Firebase bundle as `?v=2` while the member app used `?v=4`, so browsers kept two copies of the same 349 KB file. All pages now use `?v=4`.
- Accessibility: the hidden native language select behind the globe button is out of the tab order and the accessibility tree (it was an invisible tab stop outside any landmark on keyholder and feedback pages); the badge page has a level-one heading for screen readers. axe reports no issues on index, keyholder, badge, feedback and privacy.
- README: the vendored bundle is built from Firebase 13.4.0; its file name `firebase-12.3.0.min.js` is historical.

## 6.7.0 — 2026-12-05

- New passwords are checked against Have I Been Pwned's Pwned Passwords list (`pwned-password.js`) on member signup, password reset with a recovery code, and keyholder signup. A password that appears in a known breach is refused with 這組密碼曾出現在其他網站的外洩資料中，請換一組只用在 Lockspace 的密碼。 (7 languages). Chrome had been warning members who reused such passwords.
- Privacy: only the first 5 characters of the password's SHA-1 hash are sent (k-anonymity range API, plain GET, no cookies or referrer); the password and full hash never leave the browser.
- The check fails open: if the service is offline, blocked or takes over 4 seconds, signup and reset continue as before. Existing passwords and sign-in are not checked.
- Privacy and cookie policies list the check (Have I Been Pwned, api.pwnedpasswords.com) as a third party.

## 6.6.1 — 2026-12-05

- Policy pages (privacy, terms, refunds, cookies): on phones the header's 回到平台 / Back to Lockspace button ran past the right edge and the page scrolled sideways (English at 390px and below, both languages at 320px). The button now wraps onto two lines on screens up to 560px, and moves under the logo on screens 360px or narrower.

## 6.6.0 — 2026-12-04

Follow-up to 6.5.0, both owner decisions of 2026-12-04.
- Members who registered before 6.5.0 never gave the explicit special-category consent (PDPA Article 6). When they open the member home they now get a prompt that cannot be dismissed (`consent-prompt.js`, 7 languages): tick and 同意並繼續 records `members/{uid}.profile.consentPolicy = "2026-12-04"` (allowed by the existing member update rule, no rules change); 不同意，刪除帳號 opens the existing delete-account dialog, and closing that without deleting brings the prompt back. New members already record it at signup.
- Review times now say 3 working days instead of "usually within 24 hours" on the age-check status, the wearing-proof status and the onboarding tour, in all 7 languages.

## 6.5.0 — 2026-12-04

Legal and accessibility round (owner's 21-item compliance list). Policy text is a template, not legal advice.
- Policies: privacy.html rewritten to cover every data type the app now handles (push subscriptions, keyholders, wearing proof, recovery-code hash, badges, referrals, error reports, on-device storage) and the PDPA Article 8 notice items (operator, purposes with PDPA purpose codes, period/area/recipients/method, rights and response times, effect of not providing data). terms.html renamed 服務條款與社群規範 with new sections: service and operator, free of charge / no hidden fees, content licence and third-party licences (system fonts only, Lucide ISC, Firebase Apache-2.0), governing law (Taiwan, Taipei District Court). New refund.html (the platform is free; nothing to refund; rules for any future paid feature) and cookies.html (no cookies set by Lockspace, only strictly necessary IndexedDB/localStorage/sessionStorage, service worker only for pushes, no analytics or ad SDKs).
- The four policy pages are generated by `scripts/build-policies.mjs` (Traditional Chinese + English into locales/en.json policies); other languages show English on these pages instead of stale partial translations. Operator: LockSpace營運團隊(TW); the owner chose not to publish an email, so contact is Feedback and X @LockspaceTW.
- legal.js (member pages, keyholder, feedback, badge, policies): footer links to terms, privacy, cookies, refunds and operator details in 7 languages, plus a one-time storage notice ("知道了") on first visit; hidden behind the phone install guide.
- Consent: account creation now needs a 18+ / terms + privacy checkbox; the last signup step adds an explicit special-category consent (PDPA Article 6, sex-life data) and records `profile.consentPolicy = "2026-12-04"`. Body/lock fields stay required (owner decision 2026-12-04). When an existing member edits the profile the new consent box starts unticked unless they already gave it. Keyholder signup forms show the policy links under their consent box.
- Unsubscribe: member pushes carry a 通知設定 action that opens the push settings (index.html#notifications or keyholder.html#notifications, or the already open page).
- Accessibility: sign-in tabs on index.html and keyholder.html get role="tab" (axe critical issues); policy pages get a skip link, a visible focus ring and the language picker inside the main landmark.

## 6.4.5 — 2026-12-04

Cleanup round (owner picked every item of the 2026-12-04 list).
- The member app's 後台管理 button now opens the admin app at lockspace-19edc.web.app, and the old admin.html on lockspace-app.github.io forwards there, so there is only one admin console.
- The 提出任務點子 chips use the platform's line icons (pin, hash, new hand and dice icons) instead of emoji.
- Every own .js/.css ?v= stamp in every page and module now follows the app version (bump-version.mjs stamps them all). keyholder.html, badge, feedback, policy pages and push-settings.js were still loading copies stamped 0.28–4.11, and push-events.js was loaded twice under two stamps.
- The 5-minute workflow is now named "Every 5 minutes (password resets, account deletions, pushes, daily reminder)"; the file name stays so cron-job.org and the admin console keep working.
- Removed: the manual Streak reminders workflow (the reminder runs in the 5-minute job), the one-time username backfill workflow and tool (ran 2026-12-01), the never-enabled X API posting workflow and script (daily posts are made in Chrome; posts.json/cards.json stay), the birth-date move code in the member app and admin console (no profile still holds a birth date, checked 2026-12-04), the admin 舊版已處理 report filter (no such reports), and about 60 CSS selectors for the old home hero/action tiles, guide actions and streak buttons that no page uses.

## 6.4.4 — 2026-12-04

- The daily reminder now goes out at 21:00:00 Taipei: the 20:55 five-minute run waits inside the reminder step until the hour, instead of the 21:00 run sending it about a minute late. The 21:00 run remains the fallback (once per day).

## 6.4.3 — 2026-12-04

- The daily reminder's sent date is now also kept server-side in `pushReminderState/{uid}`. Turning push off and on again after 21:00 rewrote `pushSubscriptions/{uid}` with an empty `lastSentDate`, which could send the same day's reminder a second time.

## 6.4.2 — 2026-12-03

- The 21:00 reminder push is now sent by the 5-minute password-resets run (cron-job.org), so it arrives within about 5 minutes of 21:00. On 2026-12-03 the separate once-a-day trigger for streak-reminders.yml never fired, so no reminder was sent. Runs before 21:00 Taipei exit without reading Firestore; streak-reminders.yml stays for manual runs and shares the concurrency group so the two never double-send.

## 6.4.1 — 2026-12-03

- Fix: X kept showing the old Chinese share-card images for the daily posts because it caches images by URL. The 30 English cards moved from `s/img/NN.jpg` to `s/en/NN.jpg` and the share pages and home page now point there.

## 6.4.0 — 2026-12-03

- Admin member detail: 驗證紀錄（可刪除） lists the member's latest 30 submissions with previews; each can be deleted (photo and votes too) and is logged as 刪除驗證任務.
- Admin keyholder detail: 修改顯示名稱.
- Admin task ideas and feedback: 刪除目前列表全部 deletes every item in the list as currently filtered, after a confirmation that shows the count.

## 6.3.0 — 2026-12-03

- Keyholder page: the keyholder can reword an open task (編輯), and either side can delete a cancelled, approved or rejected task (刪除). Copy added in all 7 languages.
- Rules: the keyholder may change instruction/dueDate of an assigned task only (2–300 characters); emulator test extended.

## 6.2.0 — 2026-12-03

- Members: a report that is still open can be withdrawn from the report sheet (撤回檢舉). Reports sent on an earlier visit are found when the sheet opens.
- Members: each admin reply under 通知 → 問題回饋 has 刪除, which removes that feedback (message and reply).
- Admin: feedback without a reply can be marked 標為已處理 (and 改回待處理); push history entries can be deleted (刪除紀錄, does not recall the push).
- Rules: admins may delete broadcastLog entries.

## 6.1.0 — 2026-12-03

- Members: a pending task idea can be edited (編輯 loads it into the form, which switches to 儲存修改) and any of your own ideas can be deleted, from 我的提案.
- Members: the ⋯ button on your own feed post deletes it after a confirmation, together with its full photo and the votes on it. Deleting today's post lets you submit that task again.
- Members: 改選 next to "你已選擇…" withdraws your vote so the 符合／不符合 buttons come back.
- Admin: member detail has 編輯公開資料 (display name, lock model, public note; only those keys change). Task ideas have 編輯 for the wording. The report review sheet can delete the reported post (photo and votes; reports are kept), and clear the reports of a post that no longer exists. Both edits and deletions go to the 操作紀錄.
- Rules: owners update their own pending task idea (content only, 6–180 characters); a submission's owner may delete the votes on it.

## 6.0.3 — 2026-12-03

- The member home's footer (18+ notice, privacy, rules, version) was hidden behind the fixed bottom tab bar: the 86px bottom padding meant to clear the bar in home.css lost to `#dashboardPage.site-shell` in welcome.css (40px desktop / 24px phone). The padding is now `calc(96px + env(safe-area-inset-bottom))` with a selector that wins, so the footer scrolls fully above the bar on desktop and phones. The keyholder page already cleared its bar.

## 6.0.2 — 2026-12-03

- The today card's ring now shows a live HH:MM:SS countdown to the Taipei-midnight rollover, ticking every second, instead of a rounded "8 小時". The ring grew from 76px to 92px (thinner stroke, tabular digits) so the timer fits, and its arc shrinks smoothly with the seconds left.
- At the rollover the streak card refreshes by itself, so a finished day flips back to "還沒提交" without reopening the app. The hours/minutes wording stays in the streak message and the ring's tooltip.

## 6.0.1 — 2026-12-03

- The home-screen app icon, favicon, Apple touch icon and the admin app's icon now show the Lockspace logo (the lime square with the dark ⌑ mark from the header) instead of the padlock. Icons are full-bleed lime so Android can mask them (maskable) and iOS rounds them itself.
- Push notifications: the Android status-bar badge is now a white silhouette of the logo (rounded tile with the mark cut out), since Android only uses the alpha channel; the manifest "monochrome" icon uses the same silhouette.
- Icon URLs carry `?v=3` so browsers fetch the new images. Installed home-screen apps may need to be removed and added again for the icon to refresh.
- Icons are generated from `tools/icons/logo.mjs` by `node tools/icons/build-icons.mjs`.

## 6.0.0 — 2026-12-03

Admin console redesign (Major: the admin's main screen is new). Proposal: https://claude.ai/artifact/HhcS1gopWrR7r6K1GbjojB — all 17 items.

- A1 Inbox home: one list of birth-date checks, lock-wearing proofs, reports, task ideas and feedback with counts and the longest wait; rows waiting over 24 hours turn amber; 「今天都處理完了」 when empty.
- A2 Tabs 待辦 / 會員 / 檢舉 / 推播 / 統計: a bottom bar on phones, a sticky bar on desktop; ideas and feedback open from the inbox (with a back button and browser history).
- A3 Member cards with status chips and horizontally scrolling filter chips (counts on the ones that need work); tapping a card opens a detail sheet with profile, ID check, lock-proof actions, history, and stop/delete at the bottom.
- B1 Header keeps three icon buttons: refresh, admin push (lime when on), and 更多 (member site, 立即刪除設定, all history, log out). 發送推播 moved to the 推播 tab.
- B2 Rejecting a birth-date check needs a reason (unclear / mismatch / underage / invalid, age-check.js), saved as verification.rejectReason; the member review page and keyholder.html show it in 7 languages.
- B3 New sheets use the same bottom-sheet style, round × and swipe-to-close as the member app.
- C1 The age is worked out on Taipei's date; under 18 (or no birth date) shows a red full-width notice and 通過 stays off (also checked inside the transaction).
- C2 Review sheets: photo first, then what to compare (large 紙條應寫 date for lock proofs), with the buttons fixed at the bottom; double-tap zooms the photo. The report 已查看 checkbox stays.
- C3 Decisions update the list locally instead of re-reading every member; 「N 分鐘前更新」, pull down to refresh on phones, and a fresh read when the app returns after 10+ minutes.
- C4 Push tab: live lock-screen preview, 測試／全部會員 switch (test by default) and 「送給 N 位會員」 from the subscription count.
- D1 Removed 清除已查驗證件照 (the nightly maintenance job now deletes ID photos left behind after a decision); 列表全部要求補傳 moved to the member tab's ⋯ menu with the affected count; 立即刪除設定 moved to 更多.
- D2 Skin tone and body type left the list (detail sheet only). D3 「舊版已處理」 only appears while such old reports exist.
- E1 Sequential review: tapping 生日查驗 or 配戴證明 in the inbox walks through pending accounts oldest first, moves on after each decision, 略過 to skip, progress 2 / 3, and a summary at the end.
- E2 Stats tab: last 7 days of new review uploads, submissions, votes and reports with sparklines and the change from the week before (adminStats/daily, 14 days of count queries by the nightly digest), plus the current average wait.
- E3 Admin history: adminLog records every review, lock-proof request, deactivation and removal (who, when, reason); per member in the detail sheet, last 30 days under 更多.
- E4 Push history: send-broadcast.mjs writes broadcastLog (text, audience, delivered count); the push tab lists the last 20 with 再用一次.
- New rules: adminLog (admins create their own records, no edits or deletes), adminStats and broadcastLog (admin read only).

## 5.1.1 — 2026-12-03

- Task page (B1): code / location switch as two tabs at the top with a done check; the separate 「改做…」 button is gone. The safety notice is a full-width block with an alert icon and a bold one-line title. The photo picker uses platform line icons (camera, check) instead of emoji and shows the 12 MB limit.
- Keyholder page (B3): members get the same bottom tab bar as the home (links to index.html#verify / #task / #me, which open that tab); sign-out only shows for keyholder-only accounts; borderless layout on phones; key-icon empty state; invite links get a 分享 button (Web Share) next to 複製.

## 5.1.0 — 2026-12-03

- Today card shows how members judged your own photo(s) today: 「今天已有 N 人驗證・符合率 X%」, or that it is waiting (E2).
- Evening push (from the reminder hour, once a day) for members who submitted: how many members checked their verification and the eligible share. Sent by tools/reminders/send-reminders.mjs; sent-state in pushSummaryState/{uid} (server only) because clients rewrite pushSubscriptions with fixed fields.
- Member profile: the last 4 weeks of submissions as a 7×4 calendar (code task, location task, both), one query on ownerId + submittedDate in [28 dates], cached per session (E3).
- Landing page: 「Lockspace 社群現況」 with yesterday's verifications, all-time verifications and the vote eligible rate, from publicStats/summary written by the nightly maintenance digest (count queries). New rule: publicStats readable by anyone, no client writes. The 01 / DAILY style labels are now Chinese (B2).

## 5.0.0 — 2026-12-03

- Home redesign (Major): one today card replaces the two big tiles — time left, streak, both task kinds with today's status, a 選擇今天驗證方式 button and the 提出任務點子 entry inside the card. The feed now starts on the first screen.
- Bottom tab bar on the member home: 首頁, 驗證 (quick review, with the number of photos waiting), ＋ (today's task), 持鑰者, 我的 (the account menu opens as a sheet above the bar). The old 我的帳號 button is gone; the tour points at 我的.
- Quick review (驗證 tab): one photo at a time, 符合條件／不符合條件 by button or swipe (right/left), 略過, progress, and a 今天都驗完了 screen.
- Feed: 待我驗證／全部／我的紀錄 segmented control (the select stays as hidden state); opens on 待我驗證 when there is something to judge; relative times (「3 小時前」, full time on hover); photo first; equal vote buttons with icons; report moved into the ⋯ button; the code task's repeated instruction is no longer shown on every card.
- Reminders keep full width with line-icon tiles; every new icon uses the account-menu line icon set (home.css).

## 4.12.0 — 2026-12-03

- The home card 「抽選今日驗證」 is now 「選擇今天驗證方式」: tapping it opens a bottom sheet with two kinds, 驗證碼任務 (write today's code on paper next to the lock) and 指定地點任務 (photo of the lock at an assigned private location). Each shows whether it is done today; the task page has 「改選其他驗證方式」 to switch.
- The two kinds are independent: each has its own daily task and submission. The code task keeps the old ids (`dailyMemberTasks/{uid}_{date}`, `submissions/{uid}_{date}`); the location task uses `{uid}_{date}_place`. Either one counts for the daily streak; doing both is allowed.
- Firestore rules: submissions and daily tasks accept the `_place` id only for type 鎖具外觀; the streak rule accepts either submission for the day.
- A location task drawn earlier today under the plain id (before this version) is replaced by a code task when the member picks the code task, unless it was already submitted.
- Keyholder history reads both submissions per day; the evening reminder skips members who submitted either kind.
- Feed and task page label the kinds 驗證碼任務 / 指定地點任務. Onboarding tour step and task-idea note updated in all 7 languages.

## 4.11.0 — 2026-12-03

- Filter dropdowns (member feed, feedback page, admin queues) open the same bottom-sheet option list as the rest of the app (`select-sheet.js`); the real `<select>` keeps the value and change events.
- Keyholder task deadline uses a bottom-sheet month calendar with quick chips for today, tomorrow, +3 and +7 days (`date-sheet.js`, Taipei time).
- Admin member list shows compact rows on phones (account, name, status); tap a row to see the rest.
- Notifications sheet shows the latest 5 releases plus a "see earlier versions" button that lists the rest.
- Offline notice bar on member pages and admin (`net-status.js`); loading screen is centered with a spinner and a full-width retry button.
- Translations: "Welcome back", keyholder, step titles, back/next, lock section and proof-policy sentences, photo-location task text and more no longer show Chinese or mixed text in other languages.

## 4.10.0 — 2026-12-03

- Bottom sheets can be pulled down to close on phones (`sheet-swipe.js`, loaded on every page and in the admin app build). The pull only starts when the sheet is scrolled to its top and the target is not a text box; a short pull springs back. Sheets without a close button (age warning, first-open push question) cannot be swiped away.
- New shared photo picker (`photo-picker.js`, member site and keyholder page): every file input becomes one large "📷 選擇照片" box with the file name and a thumbnail (task photo keeps its own watermarked preview via `data-no-preview`). The real input stays on top, so `required` checks and existing change handlers are unchanged. Text in all 7 languages, following `<html lang>`.
- Second audit pass (signup steps 2–5, keyholder sign-in / wearer / keyholder views, install guide, admin with data): the "keyholder only?" shortcut shows on signup step 1 only; registration links use the cyan link colour; keyholder sign-in tabs use the filled lime active tab like the home; ending a held link uses the red danger button like the wearer side; admin stats use a 3-column grid on phones; feed and admin times drop the seconds; the Chinese landing no longer shows the logo twice; the duplicated "每天檢查回饋與錯誤" line above the release notes is removed (the 4.9.6 note says it).

## 4.9.7 — 2026-12-03

- UI consistency pass. Every pop-up on the member site (`.modal-dialog`, `.guide-dialog`, language and calendar dialogs) now shares one header (title + round × close that keeps its text for screen readers) and opens as a bottom sheet on phones (≤640px) with a drag handle, sticky action row and safe-area padding. Read-only sheets (`data-light-dismiss`: language, profile, photo, notifications, badge, invite, recovery code, push settings) close on a tap above them (`scroll-lock.js`). Tap focus no longer draws a ring inside dialogs.
- Keyholder, feedback, badge, privacy and terms pages: the grey "語言 [select]" bar is replaced by the same globe button + language sheet as the home (`LockspaceI18n.picker` in `i18n-runtime.js`; the page's `<select>` stays as the source of truth). `badge.html` now loads `i18n-runtime.js` and is stamped by `scripts/stamp-translations.mjs`. All pages show the lime brand mark; on phones the task, keyholder and feedback pages use one header row (back on the left, tools on the right).
- Admin: phone toolbar is a 3-column grid (no more one-character-wide buttons); admin dialogs use the same × close and bottom sheet.
- Consent checkboxes (lock proof, photo submission) sit beside their text with the lime box and a 44px tap row.
- Notifications dialog shows only the latest 5 releases and drops the technical version-numbering note. Release notes from 4.6.6 on (including 4.9.6) were shortened, with translations for the new 4.9.6/4.9.7 lines; `tests/version.test.mjs` now fails if any of the 5 shown releases has more than 2 lines or a line over 40 characters.

## 4.9.6 — 2026-12-03

- Release notes (更新內容) and the feedback page now say that feedback and error reports are checked every day and updates never interrupt the service, in all 7 languages. The nightly maintenance task runs at 03:00 Taipei time.

## 4.9.5 — 2026-12-03

- Script errors on the member site are now caught by `error-report.js` (at most 5 distinct errors per page load, extension/"Script error." noise ignored) and sent by signed-in members to the new create-only `clientErrors` collection (admins read; rules in `firestore.rules`, tests in `tools/rules-test/client-errors.rules.test.mjs`).
- New `Maintenance digest` workflow (`tools/maintenance`): collects new feedback, grouped script errors and open admin queues, encrypts them with the public key in the repo (the repo is public) and uploads a 3-day artifact for the nightly maintenance task. It also deletes `clientErrors` older than 14 days.

## 4.9.4 — 2026-12-02

- Lock-wearing proof: three signups uploaded a lock photo without the dated paper note. Both the signup step and the re-upload card now show a large yellow reminder with today's date drawn as a note and a ✅/❌ example; the re-upload card also needs the 「照片裡有手寫今天日期的紙條」 checkbox (signup already did, its wording now names the note and date).
- Admin lock-proof review: rejecting is one tap on a reason (沒有日期紙條 / 日期不是當天 / 看不出配戴 / 照片不清楚), stored as `lockProof.rejectReason` and shown to the member on the re-upload card in their language.

## 4.9.3 — 2026-12-02

- Android follow-up to 4.9.1: both manifest links carry `?v=4.9.3` so Chrome reads the new manifests instead of a cached copy (GitHub Pages caches for 10 minutes). The member manifest gains a 後台 shortcut (long-press the Lockspace icon) as a fallback way to open the admin console.

## 4.9.2 — 2026-12-02

- Home tiles ran below the screen again in the Android home-screen app (owner screenshot, also the original 4.2.3 report): the hero height used CSS `100dvh`, which there can include the status and navigation bars, so the tiles were ~90px too tall regardless of content. app.js now measures the visible height (min of `innerHeight`, `clientHeight` and an unzoomed `visualViewport`, ignoring keyboard) minus the hero's top and sets `--home-fit` in px; the hero uses it, falling back to `100svh`. Re-measured on resize, orientation change, visual-viewport resize, `pageshow`, returning to the app, font load and layout changes.

## 4.9.1 — 2026-12-02

- Android: installing the admin console replaced the member app. `admin.webmanifest` now has its own `id` (`./admin.html?app=admin`), start URL and scope (`./admin.html`), and `manifest.webmanifest` states its id (`./`, same as before) explicitly, so Chrome installs them as two apps. `admin.html` registers `sw.js` on load.

## 4.9.0 — 2026-12-02

- Admin console as a home-screen app: `admin.webmanifest` (start `admin.html`, name LS 後台) plus Apple meta tags in `admin.html`.
- Admin pushes: header button 後台推播 registers the device in `adminPushSubscriptions/{adminUid}` (rules: the admin themself only). `tools/reminders/send-events.mjs` (every 5 min) now also pushes each admin device about new age checks (members and keyholders), lock-wearing proofs, open reports, feedback, pending task ideas and members who deleted their own account. Admin queries are optional so a failure never blocks member pushes. Text is Traditional Chinese and avoids device wording.
- `sw.js`: tapping a push focuses a window on the same page first; admin pushes open `admin.html` instead of the member app.

## 4.8.0 — 2026-12-02

- Lock-wearing proof (`lock-proof.js`). Signup has a new step 配戴證明 (5 steps now): a photo of the member wearing the lock with a handwritten note showing that day's Taipei date. It is stored like the ID photo, in `lockProofs/{uid}` (`dataUrl`, `noteDate`), readable only by the member and admins, and `members/{uid}.lockProof` = `{status:"pending", noteDate, submittedAt}`.
- Admin console: each member row shows the lock-proof state and offers 要求補傳配戴證明 / 取消補傳要求 / 審核配戴證明; 列表全部要求補傳 asks every member in the current list who was never asked (admins skipped); a 配戴證明待審 stat and four filters. Approving or rejecting deletes the photo. Cancelling a request stores `{status:"approved", waived:true}` without `reviewedAt`, so no push.
- Members with `lockProof` not approved only see a review card on the home screen (upload form when requested or rejected, waiting card when pending); feed, task, ideas and invite are hidden. Members never asked (no `lockProof`) and keyholder-only accounts are not affected.
- `firestore.rules`: `memberApproved` also needs `lockProof` approved when present; member create now requires a pending `lockProof` with a `lockProofs` photo whose `noteDate` is today in Taipei; members may only set their own `lockProof` to pending with a fresh photo. Publish the rules after merging.
- Activity pushes (`tools/reminders/events.mjs`): admin requests (`lockProof.requestedAt`) and decisions (`lockProof.reviewedAt`) notify the member under the existing 帳號審核結果 setting, with discreet lock-screen text. Account deletion (member, admin and the scheduled job) also removes `lockProofs/{uid}`.

## 4.7.1 — 2026-12-02

- Removed six chastity-lock fields from signup and profile edit (index.html) and from the public member profile and required-field checks (app.js): 材質 (`lockMaterial`/`lockMaterialOther`), 籠體形式 (`cageStyle`), 環型 (`ringShape`), 固定方式 (`fixationMethod`), 環內徑 (`ringDiameterMm`), 環籠間距 (`cageGapMm`). Values already stored on member docs are left in place but no longer shown. The 尺寸與合身 rows now read 籠長／籠寬／未配戴長度／未配戴周長, then 合身狀態／包皮狀態.

## 4.7.0 — 2026-12-02

- Phones and tablets must use Lockspace from the home screen. index.html adds `install-gate` to `<html>` in a phone/tablet browser tab (not in the installed app, not on desktop, not for crawlers) and `install-gate.js` replaces the page with a full-screen guide in 7 languages: iPhone/iPad Share → 加入主畫面 steps; Android menu steps plus a one-tap 安裝 Lockspace button when the browser offers `beforeinstallprompt`; in-app browsers (LINE, Instagram, Facebook, X, WeChat, KakaoTalk, TikTok, Google app…) get “open in Safari/Chrome” with a copy-link button. keyholder.html (invite links), badge.html, policy pages and admin are not gated.
- On iPhone, a `?ref=` invite-a-friend code is carried into the installed app through a page-made manifest whose `start_url` keeps the code (the home-screen app has separate storage). Needs checking on a real iPhone.
- First open of the app (signed in, push supported, browser never asked): a 要開啟通知嗎？ dialog. 開啟通知 turns push on from that tap (`push-settings.js` `enableNow`); 之後再說 closes it. Asked once per account per device; skipped while another dialog (e.g. the tour) is open.
## 4.6.6 — 2026-12-02

- Pop-ups no longer let the page behind them scroll. New `scroll-lock.js` (index.html and keyholder.html) watches every `<dialog>` and the open account menu; while any is open the body is pinned with `position: fixed` at its current offset (works on iOS Safari home-screen apps, where `overflow: hidden` is ignored) and restored to the same spot when the last one closes. Dialogs and the account menu also get `overscroll-behavior: contain`. The onboarding tour is left out because it scrolls the page to each step.

## 4.6.5 — 2026-12-02

- 推播通知 settings redesigned: a device card with a bell and one switch (lime when on), then grouped cards where each notification has an icon, a one-line explanation of when it arrives, and an iOS-style switch. When push is off on the device the list dims with a hint to turn it on first. Copy in 7 languages; styles are injected by `push-settings.js` so the home dialog and the keyholder page look the same.

## 4.6.4 — 2026-12-02

- Keyholder page no longer shows the push settings as a panel. Members change push in 我的帳號 → 推播通知 on the home page; keyholder-only accounts (no home page) get a 推播通知 button at the top of keyholder.html that opens the same settings in a dialog.

## 4.6.3 — 2026-12-02

- 我的帳號 menu: the new 推播通知 button had no icon (an empty lime square); it now shows a ringing bell (`welcome.css`).

## 4.6.2 — 2026-12-02

- Member home on phones: the two big tiles could run past the bottom of the screen after a refresh, when the notices above them plus the tiles' own content were taller than the screen. The tiles now take only the space left (`grid-template-rows: minmax(0,1fr)`, `overflow: hidden`), and each tile is a size container: under 500px tall the idea list shrinks to the 🎲 line, under 320px the middle picture drops out. The hero top is also re-measured on resize, `pageshow` and after web fonts load.

## 4.6.1 — 2026-12-02

- Push icon showed as a square again on Android. sw.js itself still set the white-lock badge, so the likely cause is phones still running an older service worker. index.html and keyholder.html now call `registration.update()` on every visit, register with `updateViaCache: "none"`, and sw.js points to the badge and blank icon by absolute URL with `?v=2` so a cached older image is not reused.

## 4.6.0 — 2026-12-02

- Every push now follows the language the member chose on the site. The device record (`pushSubscriptions/{uid}.language`) used to keep the language from the moment push was turned on; index.html and keyholder.html now update it on load and whenever the language changes, so daily reminders and activity pushes (already written in 7 languages) arrive in the current language.
- Admin push broadcast (發送推播): new 其他語言 section with English, Japanese, Korean, Vietnamese, Malay and Filipino fields. Empty fields are machine-translated from the Chinese text when sending (Google Translate public endpoint, called from the admin's browser); 自動翻譯 fills them first for review and editing. Editing the original clears machine translations made from the old text. The workflow takes a `translations` JSON input; each device gets its language's text, Traditional Chinese devices and languages without a translation get the original.

## 4.5.0 — 2026-12-02

- Activity pushes, sent within about 5 minutes: a wearer uploads today's verification (to their keyholder), a keyholder accepts the invite, assigns a task or approves/rejects a reported task (to the wearer), a wearer reports a keyholder task done (to the keyholder), an admin decides a report (to the reporter), an admin approves or rejects an age check (to the member or keyholder). Lock-screen text stays discreet and comes in the 7 languages (`push-events.js`).
- Sender: `tools/reminders/send-events.mjs`, run as an extra step of `password-resets.yml` (already started every 5 minutes by cron-job.org; no new scheduler). Clients write nothing new: the job reads documents created or reviewed since its last run (20-minute overlap, because `createdAt` comes from the member's clock) and remembers what it sent in `pushEventState/main` (2 days). It exits quietly without the VAPID settings and never blocks password resets.
- Notification settings: 我的帳號 → 推播通知 (index.html) and a 推播通知 panel on keyholder.html (`push-settings.js`): turn this device's push on/off and switch each kind off. Switched-off kinds are stored in `memberPreferences/{uid}.pushOff`.
- Keyholder-only accounts can now turn on push (`pushSubscriptions` rule allows `keyholders/{uid}` accounts); the daily reminder sender skips accounts with no member profile. Keyholder sign-out and account deletion remove the device subscription.
- Admin console stamps `verification.reviewedAt` (server time) when approving or rejecting an age check. keyholder.html resubmits a proof with `mergeFields` so that stamp does not linger.
- `firestore.rules`: `memberPreferences` accepts `pushOff` (known types only) and no longer requires `taskProps`.

## 4.4.1 — 2026-12-02

- Keyholder page: hide 「← 回首頁」 for keyholder-only accounts. They have no member home, so index.html flashed the age gate and signup screen and then redirected straight back to keyholder.html.

## 4.4.0 — 2026-12-02

- Members can delete their own account: 我的帳號 → 刪除帳號 opens a dialog that asks for the account name, the current password (re-authentication) and an optional reason. The app removes the member's content while still signed in (`account-delete.js`, copy in 7 languages), then in one batch replaces `members/{uid}` with a deactivation record (`deactivation.method: "self-delete"`) and files `accountDeletions/{uid}`; the member is signed out. The existing `password-resets.yml` job (cron-job.org, every 5 minutes) removes the login and frees the name, as for an admin's 永久刪除. Admin accounts cannot delete themselves.
- `firestore.rules`: members may write that self-deactivation record and their own `accountDeletions` request (only together, only while active, never for admins).
- `tools/password-resets/account-deletions.mjs` now also sweeps every collection the member owns (submissions, photos, reviews, reports, feedback, tasks, ideas, badges, referral codes, keyholder invites/tasks/links) before removing the account, so nothing is left if the app was closed mid-way.
- Admin console: the 已停用 list shows 「會員自己在「我的帳號 → 刪除帳號」刪除」 as the method for self-deleted accounts, and the pending note says about 5 minutes.

## 4.3.0 — 2026-12-02

- Keyholders no longer have to go through the wearer signup. The sign-up card on the home page has a 「建立持鑰者帳號」 button and the landing page a 「只當持鑰者、不配戴？」 link, both opening `keyholder.html?signup=1` (the keyholder-only signup tab: account, password, display name and the 18+ birth-date proof, no body or lock details). Anyone who already created an account on the home page sees 「只當持鑰者、不配戴貞操鎖？」 on step 1 of the member registration, which takes them to the existing keyholder setup on `keyholder.html`. The 18+ birth-date check still applies to keyholders, since they see wearers' photos. Firestore rules unchanged.

## 4.2.8 — 2026-12-02

- No more blank home on open (4.2.7 hid the tiles until sign-in was restored). index.html now reads the last known age-verification status (`lockspace-home-status`, cleared on logout) before any script and lays out the home for it, and app.js paints the member's cached home, streak card and reminders as soon as it runs, before Firebase restores sign-in. The return cache now lasts 14 days instead of 6 hours, so returning members nearly always open on their last home.

## 4.2.7 — 2026-12-02

- The 「年齡驗證未通過」 flash could still appear for a few minutes after 4.2.6: `return-cache.js` (and `confirmed-actions.js`, `badge-streak.js`, `badge-copy.js`) were imported without a `?v=` stamp, so browsers kept the old module from HTTP cache. They now carry the app version, and app.js also ignores any cached page that has no verification status.
- Home notices no longer pop in after opening: the last-known streak card, daily-reminder banner and day ring are restored from `lockspace-home-notices-v1` (per member, cleared on logout) on first paint, and the recovery-code reminder remembers a known-missing code. A restored streak never stops the real load from Firestore.

## 4.2.6 — 2026-12-02

- Opening the app no longer flashes the 「年齡驗證未通過」 banner and the idea-only home before the real home. The return cache (now `lockspace-return-v3`) keeps the member's own verification status (`status` + `proofReady` only), older snapshots without it are dropped, and the home tiles and streak card stay hidden (`member-loading`) until the member or a cached status is known.

## 4.2.5 — 2026-12-02

- Account menu: the 「關閉推播提醒」 tile now shows a bell-off outline icon instead of a solid square (it had no `--menu-icon`), and 「救援碼」 uses a key-with-restore-arrow icon instead of the lifebuoy.

## 4.2.4 — 2026-12-02

- Member home on phones: the streak card and the push/recovery notice are roomy again (streak count and message on two lines, larger padding and icons), and the two big tiles shrink to fit the space left, still filling the screen to the bottom. 關閉推播提醒 stays in the 我的帳號 menu.

## 4.2.3 — 2026-12-02

- Member home on phones: the two big tiles (抽選今日驗證 / 提出任務點子) fill the screen again when notices show. The streak card is now a single slim line, the push/recovery notice is more compact, and 關閉推播提醒 moved from the streak card into the 我的帳號 menu.
- The tile area's height is measured from where it actually starts (`--hero-top`, set in `app.js` with a ResizeObserver on the top bar) instead of a fixed 85px guess, so tiles no longer run past the bottom of the screen on devices with a taller top bar.

## 4.2.2 — 2026-12-02

- Push notifications: Android Chrome drew a grey "L" letter circle on the right when no `icon` was given; the notification now passes a fully transparent `public/notification-blank.png` so that spot stays empty.

## 4.2.1 — 2026-12-02

- Push notifications: removed the large lock picture on the right (the `icon` option) and replaced the status-bar badge (`favicon.svg`, which Android drew as a solid white square) with `public/badge-96.png`, a white lock on transparent.
- Manifest: added a `monochrome` icon (`public/icon-monochrome-512.png`) for Android themed icons.

## 4.2.0 — 2026-12-01

- Admin console: new 發送推播 button. The admin writes a title and text and sends it either to themselves (test) or to every member with push reminders on. It starts the new `Push broadcast` workflow (`.github/workflows/push-broadcast.yml`, `tools/reminders/send-broadcast.mjs`) with the same GitHub Actions key as 立即刪除設定; the sender checks the uid is in `admins/`, removes expired subscriptions, and never logs the text (Actions logs are public). Announcements use their own notification tag so they don't replace the daily reminder. No Firestore rules change.

## 4.1.2 — 2026-12-01

- Fixed the blank button on the "age verification failed" notice: `.home-reminder .button` painted text lime, which hid the label of the lime primary button (重新上傳證件照片). Primary buttons inside home reminders now keep dark text (`welcome.css`, test `tests/reminder-button-contrast.test.mjs`). The other reminders (recovery code, push) only use secondary buttons and were not affected.

## 4.1.1 — 2026-12-01

- X posts are now in English: the 30 daily promo posts (`tools/x-poster/posts.json`) and their share-card images (`s/img/`, headlines in `cards.json`) were rewritten in English.

## 4.1.0 — 2026-12-01

- New: the signup screen checks the 帳號 as it is typed (after a short pause, and when leaving the field) and shows ✓ 可以使用這個帳號。 or ✗ 這個帳號已註冊。 right under it, in all 7 languages. 建立帳號並繼續 stops on a taken name, so visitors no longer fill the whole profile form only to learn the name is taken at the last step.
- How: new public Firestore collection `usernames/{name}` = `{ uid }` (single-name `get` only, no listing; only the signed-in owner of `name@members.lockspace.app` can claim it). Members claim their name on sign-in (once per device) and keyholder signups claim it too; deleting an account frees the name. Existing accounts are filled in by `.github/workflows/usernames-backfill.yml` (run once by hand, safe to re-run). Firebase Auth lookups can't be used because email-enumeration protection hides whether an account exists.

## 4.0.2 — 2026-12-01

- Fix: hovering the 抽選今日驗證 tile on desktop turned its lime background nearly black (an older `.member-action:hover` rule won), hiding the text and day ring. The lime tile now stays lime and brightens slightly with a small lift; the 提出任務點子 tile keeps its dark background and gets a brighter lime border. Lift is skipped under `prefers-reduced-motion`.

## 4.0.1 — 2026-12-01

- Version numbers now follow Major.Minor.Patch on purpose (rules in README → Versioning, also in CLAUDE.md/AGENTS.md): a big redesign or incompatible change bumps Major, a new feature bumps Minor, a bug fix or small tweak bumps Patch.
- Every earlier release was renumbered under that rule, here and in the in-app release notes: the first release (old 0.7.2) is 1.0.0 and the old 0.40.0 is now 4.0.0. Each heading below keeps its original number as "(was x.y.z)". The admin and feedback pages now show the same version as the member site.
- `node scripts/bump-version.mjs patch|minor|major` updates every place the version appears and adds CHANGELOG / release-note stubs; `tests/version.test.mjs` fails if the numbers disagree, a stub is left as TODO, or versions go backwards.
- Fix: the in-app release notes listed 邀請好友 under the release after the one it shipped in.

## 4.0.0 — 2026-12-01 (was 0.40.0)

- Member home is one phone screen: the single most relevant reminder on top (18+ review status, then 設定救援碼, then turning on push reminders, or the iPhone 加入主畫面 hint), the 連續紀錄 card as one compact row (count, today's message, best and badge), and two large side-by-side tiles for 抽選今日驗證 and 提出任務點子 that fill the remaining height (`100dvh`). The task tile's middle shows a ring of today's time left before the Taipei midnight rollover with 還沒提交 / 今天完成了 (✓); the idea tile shows sample idea kinds (拍攝地點, 任務碼, 驗證方式) and that accepted ideas join the daily pool (7 languages). The feed follows below. The push nudge can be dismissed for a week (`lockspace-push-nudge-{uid}`); turning reminders off stays in the streak card.
- Subtle ambient background (three slow-drifting lime glows) and a soft light sweep across the tiles, transform-only and disabled under `prefers-reduced-motion`.
- Onboarding tour steps follow the new order: review status, streak, draw task, suggest task, feed, account menu.

## 3.1.0 — 2026-12-01 (was 0.39.0)

- Onboarding (新手引導) is now a coach-mark tour on the real interface instead of a dialog of text and icons: the page dims, the actual control lights up (抽選今日驗證, 提出任務點子, streak and reminders, the feed's avatar and vote buttons, 我的帳號 and its tiles), and a short card next to it explains it. 下一步 or a tap on the lit control moves on; 略過 / Esc ends it. Controls that a member can't see yet are skipped (e.g. the daily task while the 18+ review is pending), and once that member is approved the steps they missed are shown once. Runs after signup and from 我的帳號 → 新手引導. Copy in all seven languages; progress is stored per member (`lockspace-guide-v2-{uid}`).

## 3.0.1 — 2026-12-01 (was 0.38.1)

- Account menu (我的帳號) is now a two-column grid of icon tiles (icon on top, short label below) instead of a list of full-width buttons; sign-out is a separate full-width row at the bottom. Icons are CSS masks, so the translated labels that scripts set keep working in all seven languages. Link tiles (持鑰者, 問題回饋) no longer show browser link colours.

## 3.0.0 — 2026-12-01 (was 0.38.0)

- Age gate enforced: members whose 18+ birth proof is pending or rejected can no longer read other members' profiles, the photo feed, full photos or votes, and cannot submit photos, vote, report or hold a keyholder link. The dashboard shows a "review in progress" / "not approved" panel with a re-check button (or a re-upload button) instead of the feed and the daily task. Firestore rules: new `isApproved()`.
- Private birth dates: the birth date moves from `members/{uid}.profile.birthDate` (readable by every member) to `memberPrivate/{uid}` (member and admins only). Rules refuse a profile that still contains it. Existing profiles move on the member's next sign-in, and the admin console moves any remaining ones when it loads the member list.
- Password recovery: members create a one-time recovery code (我的帳號 → 救援碼; a reminder shows until one is set). Only its SHA-256 hash is stored (`recoveryKeys/{uid}`). On the sign-in page, 忘記密碼？ files `passwordResets/{username}` with the code and new password (write-only for everyone); `.github/workflows/password-resets.yml` checks it every 15 minutes with the service account, sets the password, signs out other sessions, drops the used code and writes the outcome to `passwordResetStatus/{random id}`, which the page polls. Copy in all seven languages.
- Streak reminders now only run 21:04–23:49 Taipei time (13–15 UTC) instead of all day, since every run reads all push subscriptions.
- Home-screen icons: 192/512 px PNG (also maskable) and an Apple touch icon; notifications use the PNG icon.
- Faster loads: the member site's script and styles moved out of `index.html` (255 KB → about 50 KB) into `app.js` and `app.css`, so they are cached separately.
- Adult-content labels: RTA and `rating=adult` meta tags on every page, `robots.txt` that keeps member, keyholder and admin pages out of search (share cards stay crawlable), `noindex` on the admin page.
- Cleanup: removed the unused shadcn/Tailwind stylesheet, the stale `tools/firebase-bundle/package-lock.json`, and Next.js/Vercel/Wrangler leftovers in `.gitignore`.

## 2.8.0 — 2026-12-01 (was 0.37.0)

- Daily X post: a GitHub Actions job posts one of 30 rotating Traditional Chinese promos to X every day from 19:00 Taipei time (once per day, even if a scheduled run is late). Off until X API keys and `X_POSTING_ENABLED=true` are added; setup in `tools/x-poster/README.md`.
- Share previews: the home page now has Open Graph / X card tags, and 30 share pages `s/01.html`–`s/30.html` each show their own 1200×675 promo card (`s/img/`) when linked on X, then redirect to the site.

## 2.7.1 — 2026-11-30 (was 0.36.1)

- Fix: the 21:00 streak reminder never went out. GitHub had not run the scheduled workflow even once since it was added (only the manual test run), and the sender only sent during the exact 21:00 hour, so any late or skipped run lost that day's reminder. The workflow now runs every 15 minutes (re-registering its schedule), and a member is reminded by the first run from 21:00 Taipei time until midnight, still only once per day and only if today's task is not submitted.

## 2.7.0 — 2026-11-30 (was 0.36.0)

- Invite friends: members get a personal link (`?ref=CODE`) from 我的帳號 → 邀請好友, with copy and share buttons. A visitor who opens it sees a short invite note; if they register within 30 days, the referral is recorded with their registration. The dialog shows how many friends joined and passed the 18+ review, with milestones at 1, 3 and 10 verified friends. Copy in all seven languages.
- Firestore rules: new `referralCodes`, `memberReferrals` and `referrals` collections. A referral can only be written in the same batch that first creates the new member, with a code that belongs to the named inviter; only the inviter and invitee can read it. Account deletion (self and admin) removes these records.

## 2.6.4 — 2026-11-30 (was 0.35.0)

- The keyholder page and the public badge page (and the badge dialog) are now fully translated into all seven site languages: Traditional Chinese, English, Japanese, Korean, Vietnamese, Malay and Filipino. Keyholder copy moved to `keyholder-copy.js`; the badge page's language menu lists all seven and picks the device language like the rest of the site.

## 2.6.3 — 2026-11-30 (was 0.34.0)

- Remove the unused Next.js / Cloudflare (D1, R2, ChatGPT sign-in) app under `app/` and its config (`db/`, `drizzle/`, `lib/`, `build/`, Next/Vite/TypeScript/ESLint config, `.openai/hosting.json`, Sites install scripts) and its security review. `package.json` now only holds test scripts; there is nothing to install for the site itself.
- README now describes the live static site (GitHub Pages + Firebase).

## 2.6.2 — 2026-11-30 (was 0.33.0)

- One streak: the public badge now copies the home-page streak record (`memberStreaks`) instead of keeping its own count from when the badge was turned on. Both are written in one batch, so they can no longer disagree; existing badges resync on the member's next visit.
- Firestore rules: a badge's streak, start date and last date must equal the member's streak record after the write.

## 2.6.1 — 2026-11-30 (was 0.32.0)

- Store each verification photo twice: a small preview (max 720 px, about 50–110 KB) inside the submission, which is all the feed and keyholder history load, and the full photo (max 1280 px, at most about 380 KB, WebP where the browser supports it) in a new `submissionPhotos` document read only when someone taps the photo.
- Feed pages now download roughly 85% less, and each new photo uses about half the Firestore storage it did.
- Firestore rules: new `submissionPhotos` collection; submissions accept the preview + full-photo pair (the old single-image shape is still accepted for open tabs from before this release).

## 2.6.0 — 2026-11-30 (was 0.31.0)

- Keyholder-only accounts now pass the same 18+ check as members: a date of birth plus an ID photo showing it, reviewed by an admin (the photo is deleted right after the decision). Until approved, a keyholder cannot accept invites, see a wearer's history or assign tasks; older checkbox-only keyholder accounts are asked to submit a proof.
- Admin console lists keyholder accounts alongside members for the same review, and can delete them.
- Firestore rules: keyholder access requires an approved review; keyholders cannot approve themselves.

## 2.5.1 — 2026-11-30 (was 0.30.1)

- Make taps feel instant on phones: every button shows a pressed state on touch, and votes, today's task, the badge dialog, keyholder task updates and admin task-idea decisions update on screen first, then save in the background (undone with a retry prompt if the save fails).
- Read today's task and submission status ahead of the tap; drawing a new task no longer waits for the streak read or a second task read.
- Fewer round trips: reports are one write instead of a read plus a write; a submitted task idea or photo is added to the list locally instead of re-reading it; admin decisions refresh lists in the background.
- Feed updates reuse existing cards so photos are not decoded again on every vote or badge update, and the return cache is written when the phone is idle instead of during a tap.
- Preload the app's own modules alongside Firebase on page load.

## 2.5.0 — 2026-11-30 (was 0.30.0)

- Track daily streaks (current and best) per member and show them on the home page, with an at-risk warning when today is not submitted yet.
- Add an installable web app manifest, a reminder-only service worker, and opt-in Web Push reminders sent hourly by a GitHub Actions job (off until configured).
- Firestore rules: daily tasks and submissions must be dated today in Taipei time (UTC+8, 10-minute grace after midnight); streaks can only grow one submitted day at a time.

## 2.4.0 — 2026-11-30 (was 0.29.0)

- Split registration into four steps (basic info and ID proof, body details, lock details, confirm) with a progress bar; each step checks its required fields before moving on. Profile editing still shows every section.
- Height, weight and all lock details (including foreskin status, unworn length/girth and the public note) are now required.
- Delete the ID birth-date photo as soon as an admin approves or rejects it; the admin console can also purge photos left from earlier reviews. Only the review result is kept.
- State the ID-photo retention policy on the landing page and the registration form.
- Add keyholder accounts: a wearer creates a single-use, 7-day invite link; the keyholder (a member or a keyholder-only account) can view the wearer's recent verification history and assign tasks that the wearer reports done and the keyholder approves or rejects. Either side can end the relationship.

## 2.3.1 — 2026-11-30 (was 0.28.1)

- Show immediate registration progress and atomically save proof and member data in one request.
- Restrict admin member cleanup reads to related records; lock deletion actions and display processing, failure, and completion feedback.

## 2.3.0 — 2026-11-30 (was 0.28.0)

- Newly assigned daily tasks now choose between a random verification code and a device-only photo at a specified private location.
- Remove pose generation and proposal selection from new daily assignments; preserve existing assignments and historical submissions.

## 2.2.3 — 2026-11-30 (was 0.27.3)

- Simplify member registration and profile editing. Remove private equipment selection and preference-based task generation.
- Fix photo replacement and same-day submission feedback, admin report loading, account changes, and policy navigation.

## 2.2.2 — 2026-11-29 (was 0.27.2)

- Keep home navigation responsive during session restoration and show the publisher when a profile opens.
- Refresh verification records silently and distinguish pending report decisions from closed results.

## 2.2.1 — 2026-11-29 (was 0.27.1)

- Restore the member home on refresh, fetch the signed-in profile directly, and open daily verification immediately while the assignment loads.
- Repair admin startup and cover both shipped Firebase bundles with import checks.

## 2.2.0 — 2026-11-29 (was 0.27.0)

- Load submission cards and their review results together, avoiding an intermediate per-card “reading results” message.
- Cache only aggregate review totals with the recent feed; display those totals immediately on return and refresh them in the background.
- Add reason categories and optional report details; require a moderator to view the task image and report reasons before deciding on each report.
- Restrict new report reasons to the defined categories and allow admins to record only an open report's accepted or rejected decision.

## 2.1.0 — 2026-11-28 (was 0.26.0)

- Bind admin login before optional language downloads; bundle the admin Firebase APIs locally and expose startup, sign-in, permission-check and retry states.
- Retain admin sessions on network errors, bound database reads, and prevent duplicate in-flight sign-in requests.
- Track report and review writes through pending, slow, failed and confirmed states; retain status across feed redraws and prevent duplicate submissions.
- Add a five-step guide after registration, per-account progress on this device, skip/back/next controls, and a My Account entry for reopening it.
- Validate with 25 automated tests plus mobile browser registration, onboarding, write delay/failure/retry and admin access recovery simulations.

## 2.0.5 — 2026-11-27 (was 0.25.2)

- Replace nine remaining native profile selects with platform menus, preserving every option value and the private-field empty state.
- Synchronize displayed labels, expanded state and keyboard navigation across all profile menus.

## 2.0.4 — 2026-11-27 (was 0.25.1)

- Compact phone registration: pair short fields, reduce spacing and heading size, and keep notes full-width.
- Use two-column option menus bounded within narrow screens with 44px targets.

## 2.0.3 — 2026-11-27 (was 0.25.0)

- Restore the last five feed records and display name after Firebase restores the same account, while checking membership in the background.
- Keep the restored dashboard read-only until the member check succeeds; review controls still require fresh review results.
- Limit the on-device cache to six hours and 2 million characters; clear it on logout, account mismatch, disabled/deleted membership and invalid storage. Do not cache private profile fields, birth proof, credentials or review decisions.
- Refresh an existing feed without a blocking loading banner, including empty feeds.

## 2.0.2 — 2026-11-27 (was 0.24.0)

- Public entry renders before login initialization; first-time and returning visitors get distinct entry modes.
- Bundle only the used Firebase APIs on the same origin (182 KB to 116 KB gzip in the build comparison).
- Login and profile connection failures offer retry without treating network errors as incorrect passwords or signing members out.
- Show feed photos before reviews; keep voting unavailable until reviews arrive. Reuse the recent feed and same-day task in memory.
- Coalesce in-flight daily task requests and discard results after an account change.

## 2.0.1 — 2026-11-27 (was 0.23.0)

- 手機優先：今日任務與提案入口、帳號選單、可點擊尺寸與安全邊界。
- 會員首頁減少裝飾與重複介紹，保留黑綠品牌。
- 入口語言資料改為按需載入；動態每批五筆並阻止重複讀取。
- 修正開啟任務後按鈕圖示與文字遭覆寫的問題。

## 2.0.0 — 2026-11-03 (was 0.22.0)

### Changed

- Redesigned the public member-acquisition surface around the clearest Lockspace value proposition: daily tasks, member-submitted task ideas, and community verification activity.
- Reworked the signed-in member home into a clearer action hub with stronger hierarchy, mobile-friendly action cards, and a more visible community feed.
- Standardized Traditional Chinese member-facing terminology around common Taiwan usage, including 使用者, 帳號, 搜尋, and 回上一頁.
- Member release notifications now omit operational and administrator-only changes.

## 1.11.0 — 2026-10-31 (was 0.21.1)

- Add explicit member verification decisions to the administrator proof viewer: approve, request resubmission, or return to pending.
- Bind the viewer to the member and administrator, clear private photo context on close/sign-out, and isolate task photos from verification actions.
- Use a Firestore transaction to reject changed member/photo/status snapshots and update only the verification status, retaining proof metadata.
- Lock duplicate actions, refresh member counts and filters after acknowledged writes, and distinguish a saved decision from a failed list refresh.

## 1.10.0 — 2026-10-31 (was 0.21.0)

- Page community submissions with a 10-record Firestore cursor and query only reviews for the loaded page. Fetch member profiles on demand and defer image decoding.
- Filter loaded records by all, own, or awaiting personal review; remove self-report controls and preserve loaded pages after a review.
- Add owner-scoped proposal history with review status, submission dates, loading/retry states, and persistent submission acknowledgements.
- Add feedback history search, status filters, dates, and progressive display.
- Add administrator work summaries and cached search/status filters for reports, proposals, and feedback; pending reports take precedence over previously accepted reports.
- Prevent unchanged replies from triggering writes and notifications; distinguish acknowledged replies from failed list refreshes.
- Preserve votes acknowledged during an older pending refresh and clear private dialogs when authentication ends.

## 1.9.0 — 2026-10-30 (was 0.20.0)

- Added member search, verification-status filters, responsive table cards, and per-section reload controls to the administrator interface.
- Added visible progress, action locks, and recoverable error messages for verification-photo reads, report handling, and proposal review.
- Added member-feed loading/error/retry states, retained existing records after failed refreshes, and rejected stale responses.
- Separated feedback write acknowledgments from list refreshes; retained drafts on failed writes and surfaced whitespace validation.
- Validated proof images before account creation and preserved registration drafts when later profile writes fail.

## 1.8.0 — 2026-10-30 (was 0.19.0)

- Added a Traditional Chinese welcome introduction beside the existing member access forms, with an official X link and registration shortcut.
- Explained daily tasks, member verification, reviewed task ideas, and photo-sharing expectations without exposing member content.
- Kept member access first on narrow screens and retained the existing entry layout in other languages.

## 1.3.7 — 2026-09-25 (was 0.14.2)

- Prevent feedback and admin pages from appearing stuck when Firestore reads fail.
- Remove member preferences, daily tasks, and task ideas during administrator account cleanup.
- Reauthenticate before self-service account deletion and remove the member's private proof, posts, interactions, feedback, daily tasks, and task ideas.
- Restore task type and instruction details in the administrator task table.
- Align version labels across the public, policy, feedback, and admin pages.
- Restrict private task-prop values and cap encoded image sizes in Firestore rules.
- Restore a clean lint run for the Sites application.

## 1.2.4 — 2026-09-24 (was 0.11.0)

### Changed

- Applied 93 manual review comments to the built-in action-task system, replacing 91 tasks that were repetitive, low-challenge, impractical, or poorly matched to their category while keeping the pool at 180 tasks.
- Added an explicit clothing requirement to every built-in action task.
- Reworked obedience tasks around timed sequences, posture transitions, and exact protocols.

### Safety

- Added an 18+ / voluntary participation / private-space warning to the verification task page.
- Reminds members to stop immediately if they experience pain, dizziness, loss of balance, or other discomfort.

## 1.2.3 — 2026-09-24 (was 0.10.1)

### Changed

- Browser tab titles now follow the current Lockspace page, including member home, verification task, feedback, admin, privacy, and terms pages.
- Synchronized visible page-version metadata across the static pages.

## 1.2.2 — 2026-09-24 (was 0.10.0)

### Added

- Expanded the built-in action task pool to 180 clearly written tasks.
- Added seven internal action categories: standing, kneeling, floor poses, mirror, props, embarrassment, and obedience.

### Changed

- Reworked action-task instructions around private-space chastity-lock verification with clearer body-position and photo requirements.
- Excluded public exposure, dangerous restraint, breathing restriction, and other high-risk tasks.

## 1.2.1 — 2026-09-24 (was 0.9.1)

### Fixed

- Fixed first-time daily-task loading when the member's daily task document does not yet exist.
- Removed legacy verification-code-paper instructions from action-only tasks, including already-created daily tasks.

### Changed

- Clarified the daily task model as exactly one of three categories: verification code, built-in action, or approved member idea.
- Moved member task-idea submission to the signed-in home page.
- Expanded the built-in action task pool.

## 1.2.0 — 2026-09-24 (was 0.9.0)

- Added per-member daily task selection across verification codes, built-in actions, and approved member ideas.
- Added alphanumeric six-character codes that remain fixed for each member for the day.
- Added member task-idea submission and administrator approval, rejection, and deletion controls.
- Renamed the profile label from penile circumference to penile thickness.

Lockspace uses semantic versioning: `major.minor.patch`.

- Major: incompatible API or data-contract changes.
- Minor: backward-compatible feature additions.
- Patch: backward-compatible fixes.

## 1.1.0 — 2026-09-24 (was 0.8.0)

### Added

- Added a notification center to the signed-in navigation bar.
- Added unread indicators for releases and administrator feedback replies.
- Added release history and version-number guidance inside notifications.

### Changed

- Moved the feedback page's home link to the upper-left corner.

## 1.0.0 — 2026-09-24 (was 0.7.2)

### Added

- Added public member-profile viewing from verification task publishers.
- Added administrator feedback replies and member notifications.
- Added privacy policy and terms pages.

### Fixed

- Stabilized authentication loading to prevent login/dashboard flicker.
