// Pure helpers for the keyholder page, kept separate so they can be tested
// without Firebase or a browser.

// Same alphabet as daily task codes: no 0/O, 1/I to avoid misreading.
const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const INVITE_CODE_LENGTH = 12;

export const TASK_STATUS = {
  assigned: "待完成",
  done: "已回報完成",
  approved: "已通過",
  rejected: "未通過",
  cancelled: "已取消",
};

export function createInviteCode(cryptoSource = globalThis.crypto) {
  const values = new Uint32Array(INVITE_CODE_LENGTH);
  cryptoSource.getRandomValues(values);
  return Array.from(values, value => INVITE_ALPHABET[value % INVITE_ALPHABET.length]).join("");
}

export function isInviteCode(value) {
  return typeof value === "string" && /^[A-Z2-9]{12}$/.test(value);
}

export function readInviteCode(search) {
  const code = new URLSearchParams(search).get("invite");
  const normalized = code ? code.trim().toUpperCase() : "";
  return isInviteCode(normalized) ? normalized : null;
}

export function inviteUrl(location, code) {
  const base = new URL("keyholder.html", location.href);
  base.search = `?invite=${encodeURIComponent(code)}`;
  base.hash = "";
  return base.toString();
}

function toMillis(value) {
  if (value && typeof value.toMillis === "function") return value.toMillis();
  if (value && typeof value.toDate === "function") return value.toDate().getTime();
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

// "open" | "accepted" | "revoked" | "expired"
export function inviteState(invite, now) {
  if (invite.status === "accepted" || invite.status === "revoked") return invite.status;
  return toMillis(invite.expiresAt) > now ? "open" : "expired";
}

export function taipeiDate(date) {
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
}

// Newest first: today and the days before it, in Asia/Taipei dates, which
// is how submission ids are keyed.
export function historyDates(now, days) {
  const dates = [];
  for (let i = 0; i < days; i += 1) dates.push(taipeiDate(new Date(now.getTime() - i * 86400000)));
  return [...new Set(dates)];
}

export function safeImage(value) {
  return typeof value === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}
