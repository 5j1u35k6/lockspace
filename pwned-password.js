// Checks whether a new password appears in known data breaches (Have I Been
// Pwned "Pwned Passwords", k-anonymity range API). Only the first 5 hex
// characters of the password's SHA-1 hash leave the browser; the password and
// the full hash never do. It is a plain GET with no custom headers, so the
// browser sends it without a CORS preflight.
//
// pwnedCount() resolves to the number of breaches the password was seen in
// (0 = not found), or null when the check could not run (offline, blocked,
// timeout). Callers treat null as "allow": the check must never stop someone
// from signing up just because the service is unreachable.

export const PWNED_RANGE_URL = "https://api.pwnedpasswords.com/range/";

export async function sha1Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function countInRange(body, suffix) {
  const wanted = String(suffix).toUpperCase();
  for (const line of String(body).split(/\r?\n/)) {
    const [hashSuffix, count] = line.trim().split(":");
    if (hashSuffix && hashSuffix.toUpperCase() === wanted) return Number.parseInt(count, 10) || 0;
  }
  return 0;
}

export async function pwnedCount(password, { fetchImpl = globalThis.fetch, timeoutMs = 4000 } = {}) {
  if (!password || typeof fetchImpl !== "function") return null;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = setTimeout(() => controller?.abort(), timeoutMs);
  try {
    const hash = await sha1Hex(password);
    const response = await fetchImpl(PWNED_RANGE_URL + hash.slice(0, 5), {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller?.signal
    });
    if (!response.ok) return null;
    return countInRange(await response.text(), hash.slice(5));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// True only when the service answered and the password was found.
export async function isPwnedPassword(password, options) {
  return (await pwnedCount(password, options)) > 0;
}

export const PWNED_MESSAGE = "這組密碼曾出現在其他網站的外洩資料中，請換一組只用在 Lockspace 的密碼。";
