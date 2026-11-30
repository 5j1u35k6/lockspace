// Shared streak logic for the public verification badge (index.html writes it, badge.html reads it).
// A "verified day" is a Taipei calendar day on which the member submitted that day's task photo.
// firestore.rules enforces the same transitions, so the numbers on a badge cannot be typed in by hand.

const DAY_MS = 86400000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value) {
  return typeof value === "string" && ISO_DATE.test(value);
}

export function taipeiDate(now = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
}

export function dayNumber(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

export function addDays(iso, days) {
  return new Date((dayNumber(iso) + days) * DAY_MS).toISOString().slice(0, 10);
}

// The badge fields to write once the member has a submission for `today`, or null when nothing changes.
export function nextBadgeState(badge, today) {
  const last = badge?.lastDate || "";
  if (last === today) return null;
  if (isIsoDate(last) && addDays(last, 1) === today && Number.isInteger(badge.streak) && badge.streak > 0) {
    return { streak: badge.streak + 1, startDate: badge.startDate, lastDate: today };
  }
  return { streak: 1, startDate: today, lastDate: today };
}

// What a viewer of the badge should see on `today`.
// active: verified today. pending: verified yesterday, today still open. ended: chain broken. none: nothing yet.
export function badgeStatus(badge, today) {
  const last = badge?.lastDate || "", streak = Number(badge?.streak) || 0;
  if (!streak || !isIsoDate(last)) return { state: "none", streak: 0, startDate: "", lastDate: "" };
  const gap = dayNumber(today) - dayNumber(last);
  const state = gap <= 0 ? "active" : gap === 1 ? "pending" : "ended";
  return { state, streak, startDate: badge.startDate || last, lastDate: last };
}

export function newBadgeId(cryptoSource = globalThis.crypto) {
  const bytes = cryptoSource.getRandomValues(new Uint8Array(18));
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
