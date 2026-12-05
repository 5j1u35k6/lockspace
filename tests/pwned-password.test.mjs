import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { sha1Hex, countInRange, pwnedCount, isPwnedPassword, PWNED_RANGE_URL, PWNED_MESSAGE } from "../pwned-password.js";
import { recoveryText } from "../recovery.js";
import { KH_TEXT } from "../keyholder-copy.js";

// SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
const PREFIX = "5BAA6", SUFFIX = "1E4C9B93F3F0682250B6CF8331B7EE68FD8";
const fakeFetch = (body, ok = true, seen = []) => async (url, init) => { seen.push({ url, init }); return { ok, text: async () => body }; };

test("sha1Hex matches the known digest", async () => {
  assert.equal(await sha1Hex("password"), PREFIX + SUFFIX);
});

test("countInRange finds the suffix and ignores padding rows", () => {
  const body = `0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n${SUFFIX}:52256179\r\nFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF:0`;
  assert.equal(countInRange(body, SUFFIX), 52256179);
  assert.equal(countInRange(body, SUFFIX.toLowerCase()), 52256179);
  assert.equal(countInRange(body, "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF"), 0);
  assert.equal(countInRange(body, "ABC"), 0);
});

test("only the 5-character prefix is sent, as a plain request", async () => {
  const seen = [];
  const count = await pwnedCount("password", { fetchImpl: fakeFetch(`${SUFFIX}:3`, true, seen) });
  assert.equal(count, 3);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, PWNED_RANGE_URL + PREFIX);
  assert.equal(seen[0].url.slice(PWNED_RANGE_URL.length), PREFIX);
  assert.doesNotMatch(JSON.stringify(seen[0]), new RegExp(SUFFIX));
  assert.equal(seen[0].init.headers, undefined);
  assert.equal(seen[0].init.credentials, "omit");
});

test("a password not in the range is allowed", async () => {
  assert.equal(await isPwnedPassword("password", { fetchImpl: fakeFetch("0018A45C4D1DEF81644B54AB7F969B88D65:1") }), false);
  assert.equal(await isPwnedPassword("password", { fetchImpl: fakeFetch(`${SUFFIX}:1`) }), true);
});

test("the check fails open when the service cannot be reached", async () => {
  assert.equal(await pwnedCount("password", { fetchImpl: async () => { throw new TypeError("offline"); } }), null);
  assert.equal(await pwnedCount("password", { fetchImpl: fakeFetch("", false) }), null);
  assert.equal(await isPwnedPassword("password", { fetchImpl: async () => { throw new Error("blocked"); } }), false);
  assert.equal(await pwnedCount("", { fetchImpl: fakeFetch(`${SUFFIX}:1`) }), null);
});

test("the check gives up after the timeout", async () => {
  const hang = (url, init) => new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(new Error("aborted"))));
  assert.equal(await pwnedCount("password", { fetchImpl: hang, timeoutMs: 20 }), null);
});

test("member signup, password reset and keyholder signup all run the check", () => {
  const app = fs.readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const keyholder = fs.readFileSync(new URL("../keyholder.html", import.meta.url), "utf8");
  assert.match(app, /isPwnedPassword\(data\.password\)/);
  assert.match(app, /isPwnedPassword\(newPassword\)[^\n]*resetFieldError\(form\.elements\.password, "pwned"\)/);
  assert.match(app, /isPwnedPassword\(next\)\) return fieldError\(form\.elements\.password, "pwned"\)/);
  assert.match(keyholder, /isPwnedPassword\(data\.password\)[^\n]*PWNED_MESSAGE/);
});

test("the breach message is translated everywhere it is shown", () => {
  for (const lang of ["en", "ja", "ko", "vi", "ms", "fil"]) {
    const ui = JSON.parse(fs.readFileSync(new URL(`../locales/${lang}.json`, import.meta.url), "utf8")).ui;
    assert.ok(ui[PWNED_MESSAGE], `locales/${lang}.json`);
    assert.ok(KH_TEXT[lang][PWNED_MESSAGE], `keyholder-copy ${lang}`);
  }
  for (const lang of ["zh-Hant", "en", "ja", "ko", "vi", "ms", "fil"]) assert.notEqual(recoveryText(lang, "pwned"), undefined, `recovery ${lang}`);
});

test("keyholder signup uses the same password rule as members", () => {
  const keyholder = fs.readFileSync(new URL("../keyholder.html", import.meta.url), "utf8");
  const reset = fs.readFileSync(new URL("../tools/password-resets/reset-core.mjs", import.meta.url), "utf8");
  const rule = "/(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}/";
  assert.ok(keyholder.includes(rule) && reset.includes(rule));
  assert.match(keyholder, /if\(!validNewPassword\(data\.password\)\)/);
  assert.match(keyholder, /data\.password!==data\.confirmPassword/);
  assert.match(keyholder, /name="password" type="password" autocomplete="new-password" minlength="8"/);
  assert.doesNotMatch(keyholder, /至少 6 個字元/);
});
