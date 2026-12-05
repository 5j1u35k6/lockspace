import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recoveryText } from "../recovery.js";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const bundle = readFileSync(new URL("../vendor/firebase-12.3.0.min.js", import.meta.url), "utf8");

test("signed-in members change the password directly, so it works at once", () => {
  assert.match(html, /id="changePasswordButton"[^>]*data-recovery="changeMenu"/);
  assert.match(html, /<dialog id="passwordChangeDialog"/);
  assert.match(html, /name="current" type="password" autocomplete="current-password"/);
  assert.match(app, /import \{ getAuth,[^}]*updatePassword[^}]*\} from "\.\/vendor\/firebase-12\.3\.0\.min\.js\?v=5"/);
  assert.match(app, /await reauthenticateWithCredential\(user, EmailAuthProvider\.credential\(user\.email, current\)\);\s+\} catch/);
  assert.match(app, /await updatePassword\(user, next\);/);
  const exports = bundle.match(/export\{[^}]*\}/g).at(-1);
  assert.match(exports, /as updatePassword\b|\bupdatePassword\b/);
});

test("the change form checks the rules before asking Firebase", () => {
  const order = ["wrongCurrent", "badPassword", "samePassword", "mismatch"].map(key => app.indexOf(`fieldError(form.elements.${key === "wrongCurrent" ? "current" : key === "mismatch" ? "confirm" : "password"}, "${key}")`));
  assert.ok(order.every(i => i > 0), order.join());
  assert.ok(order.every((i, n) => n === 0 || i > order[n - 1]));
  assert.ok(app.indexOf('if (!user) return setChangeMessage("changeFailed")') > order.at(-1));
});

test("change-password copy exists in every language", () => {
  for (const lang of ["zh-Hant", "en", "ja", "ko", "vi", "ms", "fil"])
    for (const key of ["changeMenu", "changeTitle", "currentPassword", "changeHelp", "changeSubmit", "changing", "changed", "wrongCurrent", "samePassword", "changeFailed", "tooMany"])
      assert.ok(recoveryText(lang, key), `${lang} ${key}`);
});

test("recovery-code resets are checked every 10 seconds", () => {
  assert.match(app, /void checkResetStatus\(\); \}, 10000\);/);
});

test("push prompts stay quiet when the account already gets pushes on another device", () => {
  assert.match(app, /streakUi\.pushElsewhere = !enabled && Boolean\(storedEndpoint\);/);
  assert.match(app, /if \(!enabled && !streakUi\.pushElsewhere\) maybeAskForPush\(uid\);/);
  assert.match(app, /const show = Boolean\(uid && clock && !clock\.unavailable\) && !streakUi\.pushElsewhere/);
  assert.match(app, /pushEnabled: streakUi\.pushEnabled, pushElsewhere: streakUi\.pushElsewhere/);
});
