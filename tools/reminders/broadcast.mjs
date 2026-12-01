// Validates an admin push broadcast (shared by the sender and its tests).
export const BROADCAST_LIMITS = { title: 60, body: 240 };
const UID = /^[A-Za-z0-9]{10,64}$/;

export function broadcastRequest({ title, body, audience, uid } = {}) {
  const cleanTitle = String(title || "").trim() || "Lockspace";
  const cleanBody = String(body || "").trim();
  if (!cleanBody) throw new Error("empty-body");
  if (cleanTitle.length > BROADCAST_LIMITS.title) throw new Error("title-too-long");
  if (cleanBody.length > BROADCAST_LIMITS.body) throw new Error("body-too-long");
  if (audience !== "all" && audience !== "self") throw new Error("bad-audience");
  // The sending admin's uid: checked against admins/, and the only recipient when audience is "self".
  if (!UID.test(String(uid || ""))) throw new Error("bad-uid");
  return { title: cleanTitle, body: cleanBody, audience, uid: String(uid) };
}

// Each broadcast gets its own tag so it does not replace the daily reminder on the lock screen.
export function broadcastPayload(request, now = new Date()) {
  return { title: request.title, body: request.body, url: "./", tag: `lockspace-broadcast-${now.getTime()}` };
}
