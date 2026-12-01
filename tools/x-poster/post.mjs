// Posts today's Lockspace promo to X once per Taipei day, from 19:00 Taipei time.
// Run by .github/workflows/x-daily-post.yml. No dependencies (Node 22+).
//
// Env:
//   X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_TOKEN_SECRET  OAuth 1.0a user credentials
//   X_INCLUDE_LINK=true   append SITE_URL to the post (X bills link posts much higher)
//   DRY_RUN=true          print the post instead of sending it
//   FORCE=true            ignore the 19:00 window and the once-per-day check
import { createHmac, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const SITE_URL = "https://lockspace-app.github.io/";
export const POST_HOUR = 19;
const DIR = fileURLToPath(new URL(".", import.meta.url));
const STATE_FILE = `${DIR}last-posted.txt`;

// Taipei is UTC+8 with no daylight saving.
export function taipeiNow(now = new Date()) {
  const t = new Date(now.getTime() + 8 * 3600 * 1000);
  return { date: t.toISOString().slice(0, 10), hour: t.getUTCHours() };
}

export function pickPost(posts, date) {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
  return posts[((day % posts.length) + posts.length) % posts.length];
}

// X counts most CJK characters and emoji as 2, and any URL as 23.
export function weightedLength(text) {
  let n = 0;
  const withoutUrls = text.replace(/https?:\/\/\S+/g, (url) => { n += 23; return ""; });
  for (const ch of withoutUrls) {
    const c = ch.codePointAt(0);
    const light = c <= 0x10ff || (c >= 0x2000 && c <= 0x200d) || (c >= 0x2010 && c <= 0x201f) || (c >= 0x2032 && c <= 0x2037);
    n += light ? 1 : 2;
  }
  return n;
}

export function composePost(posts, date, includeLink) {
  const text = pickPost(posts, date);
  return includeLink ? `${text}\n${SITE_URL}` : text;
}

const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

export function oauthHeader(method, url, creds, nonce = randomBytes(16).toString("hex"), timestamp = Math.floor(Date.now() / 1000).toString()) {
  const params = {
    oauth_consumer_key: creds.apiKey,
    oauth_nonce: nonce,
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: timestamp,
    oauth_token: creds.accessToken,
    oauth_version: "1.0",
  };
  const paramString = Object.keys(params).sort().map((k) => `${enc(k)}=${enc(params[k])}`).join("&");
  const base = [method.toUpperCase(), enc(url), enc(paramString)].join("&");
  const key = `${enc(creds.apiSecret)}&${enc(creds.accessSecret)}`;
  params.oauth_signature = createHmac("sha1", key).update(base).digest("base64");
  return "OAuth " + Object.keys(params).sort().map((k) => `${enc(k)}="${enc(params[k])}"`).join(", ");
}

async function main() {
  const env = process.env;
  const { date, hour } = taipeiNow();
  const force = env.FORCE === "true";
  const last = existsSync(STATE_FILE) ? readFileSync(STATE_FILE, "utf8").trim() : "";
  if (!force && hour < POST_HOUR) return console.log(`Taipei ${date} ${hour}:xx is before ${POST_HOUR}:00; nothing to do.`);
  if (!force && last === date) return console.log(`Already posted for ${date}.`);

  const posts = JSON.parse(readFileSync(`${DIR}posts.json`, "utf8"));
  const text = composePost(posts, date, env.X_INCLUDE_LINK === "true");
  if (weightedLength(text) > 280) throw new Error(`Post for ${date} is too long (${weightedLength(text)}/280).`);

  if (env.DRY_RUN === "true") return console.log(`[dry run] ${date}:\n${text}`);

  const url = "https://api.x.com/2/tweets";
  const creds = { apiKey: env.X_API_KEY, apiSecret: env.X_API_SECRET, accessToken: env.X_ACCESS_TOKEN, accessSecret: env.X_ACCESS_TOKEN_SECRET };
  for (const [k, v] of Object.entries(creds)) if (!v) throw new Error(`Missing credential ${k}.`);
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: oauthHeader("POST", url, creds), "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`X API ${res.status}: ${body}${res.status === 402 ? " (out of API credits: top up in the X developer console)" : ""}`);
  console.log(`Posted for ${date}: ${body}`);
  writeFileSync(STATE_FILE, `${date}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err.message); process.exit(1); });
}
