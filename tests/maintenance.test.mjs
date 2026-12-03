import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { encryptDigest, decryptDigest } from "../tools/maintenance/crypto.mjs";

test("digest round-trips through hybrid encryption", () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
  const text = JSON.stringify({ feedback: [{ content: "按鈕沒反應" }] });
  const box = encryptDigest(text, publicKey);
  assert.ok(!JSON.stringify(box).includes("按鈕"));
  assert.equal(decryptDigest(box, privateKey), text);
});

test("only the public key is in the repository", () => {
  const pem = fs.readFileSync(new URL("../tools/maintenance/digest-public.pem", import.meta.url), "utf8");
  assert.match(pem, /BEGIN PUBLIC KEY/);
  assert.doesNotMatch(pem, /PRIVATE/);
});

test("member page loads the error reporter before the app", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const reporter = html.indexOf("error-report.js");
  assert.ok(reporter > 0 && reporter < html.indexOf(`<script type="module" src="app.js`));
  const app = fs.readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /collection\(db, "clientErrors"\)/);
});

test("error reporter keeps at most five distinct errors and ignores noise", () => {
  const listeners = {};
  const sandbox = { window: { addEventListener: (type, fn) => { listeners[type] = fn; } }, location: { pathname: "/", hash: "" }, navigator: { userAgent: "UA" }, ErrorEvent: class {} };
  sandbox.window.ErrorEvent = sandbox.ErrorEvent;
  new Function("window", "location", "navigator", "ErrorEvent", fs.readFileSync(new URL("../error-report.js", import.meta.url), "utf8"))(sandbox.window, sandbox.location, sandbox.navigator, sandbox.ErrorEvent);
  const reporter = sandbox.window.LockspaceErrors;
  reporter.add("Script error.", "", 0, 0, "");
  reporter.add("ResizeObserver loop limit exceeded", "", 0, 0, "");
  for (let i = 0; i < 8; i++) reporter.add(`TypeError ${i}`, "app.js", i, 1, "");
  reporter.add("TypeError 0", "app.js", 0, 1, "");
  const sent = [];
  reporter.attach(entry => sent.push(entry));
  assert.equal(sent.length, 5);
  assert.equal(sent[0].message, "TypeError 0");
});
