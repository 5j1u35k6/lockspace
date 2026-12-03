# Daily X post

Posts are in English. Currently posts go out through Claude's browser on the owner's computer (no API cost): each post is the text from `posts.json` plus `https://lockspace-app.github.io/s/NN.html` (NN = post number, 01–30). Those share pages carry `og:image`/`twitter:card` tags, so X shows the matching card image from `s/en/NN.jpg` (moved from `s/img/` on 2026-12-03 because X had cached the old Chinese images under those URLs) (headlines in `cards.json`) as a large preview, then redirect to the site. The API workflow below is kept as an off-by-default fallback.

## API workflow (fallback)

`.github/workflows/x-daily-post.yml` posts one promo from `posts.json` to X every day from 19:00 Taipei time (once per day, even if a scheduled run is late). Posts rotate by date; edit `posts.json` to change them (each must fit 280 weighted characters; `npm test` checks this).

X has no free posting API: posting is pay-per-use (about US$0.015 per text post, about US$0.20 per post that contains a URL, as of Nov 2026). When credits run out X answers 402 and the run fails.

## Setup (owner)

1. Sign in at https://developer.x.com with the Lockspace X account, create a Project and App, and buy a small amount of credits.
2. In the App's "User authentication settings" set permissions to **Read and write**.
3. Under "Keys and tokens" copy the API Key and Secret, then generate an Access Token and Secret (generate them *after* step 2, or they stay read-only).
4. GitHub → Settings → Secrets and variables → Actions: add secrets `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_TOKEN_SECRET`.
5. Actions → "Daily X post" → Run workflow with "dry run" ticked to preview, then untick it to send a real test post.
6. Add the variable `X_POSTING_ENABLED=true` to turn on the daily schedule. Optional: `X_INCLUDE_LINK=true` appends the site URL to every post (costs much more per post).
7. On X, put https://lockspace-app.github.io/ in the profile bio and turn on Settings → Privacy and safety → "Mark media you post as having material that may be sensitive".
