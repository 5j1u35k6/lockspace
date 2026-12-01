# Notes for coding agents

- Read README.md first; it describes the static site, tests and Firebase setup.
- Versioning is Major.Minor.Patch and is decided per merged PR. Follow README → "Versioning (版本號規則)" exactly:
  - Major: big redesign / architecture change / incompatible change. Stays 0 until the formal launch (1.0.0).
  - Minor: new feature, still compatible (resets Patch to 0).
  - Patch: bug fix or small tweak only (layout, copy, translation, speed), no new feature.
  - A complete redesign of a main screen counts as Minor while Major is 0.
  - No bump for PRs that change nothing members see (docs, tests, CI, scripts).
- Bump with `node scripts/bump-version.mjs patch|minor|major`, then replace the TODOs in CHANGELOG.md and RELEASE_NOTES (app.js).
- Run `npm test` before pushing.
