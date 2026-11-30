// Shared logic for the public verification badge (index.html writes it, badge.html reads it).
// A "verified day" is a Taipei calendar day on which the member submitted that day's task photo.
// The badge copies the home-page streak (memberStreaks), so both always show the same number.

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

// The public badge mirrors the member's streak record (memberStreaks), the
// single source of truth; firestore.rules require the badge to equal it.
export function badgeFromStreak(streak) {
  const current = Number.isInteger(streak?.current) ? streak.current : 0;
  if (current <= 0 || !isIsoDate(streak.lastDate)) return { streak: 0, startDate: "", lastDate: "" };
  return { streak: current, startDate: addDays(streak.lastDate, 1 - current), lastDate: streak.lastDate };
}

export function badgeMatches(badge, fields) {
  return Boolean(badge) && badge.streak === fields.streak && (badge.startDate || "") === fields.startDate && (badge.lastDate || "") === fields.lastDate;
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
