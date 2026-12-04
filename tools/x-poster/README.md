# Daily X post

Posts are in English. Currently posts go out through Claude's browser on the owner's computer (no API cost): each post is the text from `posts.json` plus `https://lockspace-app.github.io/s/NN.html` (NN = post number, 01–30). Those share pages carry `og:image`/`twitter:card` tags, so X shows the matching card image from `s/en/NN.jpg` (moved from `s/img/` on 2026-12-03 because X had cached the old Chinese images under those URLs) (headlines in `cards.json`) as a large preview, then redirect to the site.

The daily post runs from the owner's Claude scheduled task in Chrome. The old X API workflow (pay-per-use, never turned on) was removed in v6.4.5.

On X, keep https://lockspace-app.github.io/ in the profile bio and turn on Settings → Privacy and safety → "Mark media you post as having material that may be sensitive".
