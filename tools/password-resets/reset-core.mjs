// Decides one password-reset request. Kept free of Firebase so it can be unit tested.
import crypto from "node:crypto";

export const MAX_REQUEST_AGE_MS = 24 * 3600 * 1000;

export function accountEmail(username) {
  return `${String(username).trim().toLowerCase()}@members.lockspace.app`;
}

export function hashCode(code) {
  return crypto.createHash("sha256").update(String(code)).digest("hex");
}

function sameHash(a, b) {
  const left = Buffer.from(String(a), "hex"), right = Buffer.from(String(b), "hex");
  return left.length === 32 && right.length === 32 && crypto.timingSafeEqual(left, right);
}

export function validPassword(password) {
  return typeof password === "string" && password.length <= 128 && /(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}/.test(password);
}

// deps: findUid(email) -> uid|null, readHash(uid) -> hex|null, setPassword(uid, password), dropKey(uid)
// Returns "done" or "invalid". Every failure looks the same to the requester.
export async function decideReset(request, deps, now = Date.now()) {
  const { username, code, newPassword, createdAtMs } = request || {};
  if (typeof username !== "string" || typeof code !== "string" || !validPassword(newPassword)) return "invalid";
  if (Number.isFinite(createdAtMs) && now - createdAtMs > MAX_REQUEST_AGE_MS) return "invalid";
  const uid = await deps.findUid(accountEmail(username));
  if (!uid) return "invalid";
  const stored = await deps.readHash(uid);
  if (!stored || !sameHash(stored, hashCode(code))) return "invalid";
  await deps.setPassword(uid, newPassword);
  // A recovery code works once; the member creates a new one after signing in.
  await deps.dropKey(uid);
  return "done";
}
