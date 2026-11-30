// Member clock and streak helpers shared by the member site and the reminder sender.
// Dates are "YYYY-MM-DD" strings in the member's own time zone; day numbers count
// whole days since 1970-01-01 so consecutive dates differ by exactly one.

export const DEFAULT_TIME_ZONE = "Asia/Taipei";
export const DEFAULT_REMINDER_HOUR = 21;
const DAY_MS = 86400000;

export function isValidTimeZone(value) {
  if (typeof value !== "string" || !value || value.length > 64) return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: value }); return true; } catch { return false; }
}

export function deviceTimeZone() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isValidTimeZone(zone) ? zone : DEFAULT_TIME_ZONE;
  } catch { return DEFAULT_TIME_ZONE; }
}

function parts(timeZone, now) {
  const zone = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
  const values = {};
  for (const part of new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now)) values[part.type] = part.value;
  return values;
}

export function localDate(timeZone, now = new Date()) {
  const p = parts(timeZone, now);
  return `${p.year}-${p.month}-${p.day}`;
}

export function localHour(timeZone, now = new Date()) {
  return Number(parts(timeZone, now).hour) % 24;
}

// Minutes left until local midnight, for "your streak ends in …" copy.
export function minutesUntilMidnight(timeZone, now = new Date()) {
  const p = parts(timeZone, now);
  return Math.max(0, 24 * 60 - (Number(p.hour) % 24) * 60 - Number(p.minute));
}

export function dayNumber(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ""));
  if (!match) return NaN;
  return Math.round(Date.UTC(+match[1], +match[2] - 1, +match[3]) / DAY_MS);
}

export function emptyStreak(timeZone) {
  return { timeZone, current: 0, best: 0, lastDate: "", lastDay: 0 };
}

// The stored record after a verification is submitted on `date`.
export function recordSubmission(streak, date) {
  const day = dayNumber(date);
  if (!Number.isFinite(day)) return streak;
  const previous = streak || emptyStreak(DEFAULT_TIME_ZONE);
  if (previous.lastDate && previous.lastDay >= day) return previous;
  const continues = previous.current > 0 && previous.lastDate && previous.lastDay === day - 1;
  const current = continues ? previous.current + 1 : 1;
  return { ...previous, current, best: Math.max(previous.best || 0, current), lastDate: date, lastDay: day };
}

// What the member should see today: done, at risk (yesterday counted, today not yet), or broken.
export function streakStatus(streak, today) {
  const best = streak?.best || 0;
  if (!streak || !streak.current || !streak.lastDate) return { state: "none", current: 0, best };
  const gap = dayNumber(today) - streak.lastDay;
  if (gap <= 0) return { state: "done", current: streak.current, best };
  if (gap === 1) return { state: "at-risk", current: streak.current, best };
  return { state: "broken", current: 0, best, lost: streak.current };
}

// Whether a push reminder should be sent for this subscription at `now`.
export function reminderDue(subscription, streak, now = new Date()) {
  const zone = isValidTimeZone(subscription?.timeZone) ? subscription.timeZone : DEFAULT_TIME_ZONE;
  const hour = Number.isInteger(subscription?.reminderHour) ? subscription.reminderHour : DEFAULT_REMINDER_HOUR;
  // Due from the reminder hour until midnight, so a late or skipped scheduled run still sends it once.
  if (localHour(zone, now) < hour) return null;
  const today = localDate(zone, now);
  if (subscription.lastSentDate === today) return null;
  const status = streakStatus(streak, today);
  if (status.state === "done") return null;
  return { today, status };
}
