# Notes for coding agents

- Read README.md first; it describes the static site, tests and Firebase setup.
- Versioning is Major.Minor.Patch and is decided per merged PR. Follow README → "Versioning (版本號規則)" exactly:
  - Major: big redesign / architecture change / incompatible change. The first release was 1.0.0.
  - Minor: new feature, still compatible (resets Patch to 0).
  - Patch: bug fix or small tweak only (layout, copy, translation, speed), no new feature.
  - A complete redesign of a main screen is Major.
  - No bump for PRs that change nothing members see (docs, tests, CI, scripts).
- Bump with `node scripts/bump-version.mjs patch|minor|major`, then replace the TODOs in CHANGELOG.md and RELEASE_NOTES (app.js).
- RELEASE_NOTES (shown to members) must be short: one line (two at most), 40 characters or fewer each. Details go in CHANGELOG.md.
- Run `npm test` before pushing.
