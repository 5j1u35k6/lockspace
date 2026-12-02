// Validates an admin push broadcast (shared by the sender and its tests).
export const BROADCAST_LIMITS = { title: 60, body: 240 };
// Translations of the admin's text, shown to devices set to that language (admin console → 發送推播).
export const BROADCAST_LANGUAGES = ["en", "ja", "ko", "vi", "ms", "fil"];
const TRANSLATION_LIMITS = { title: 120, body: 480 };

export function parseTranslations(raw) {
  if (!raw) return {};
  let data;
  try { data = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { throw new Error("bad-translations"); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("bad-translations");
  const out = {};
  for (const language of BROADCAST_LANGUAGES) {
    const entry = data[language];
    if (!entry) continue;
    const body = String(entry.body || "").trim(), title = String(entry.title || "").trim();
    if (!body) continue;
    if (body.length > TRANSLATION_LIMITS.body || title.length > TRANSLATION_LIMITS.title) throw new Error("translation-too-long");
    out[language] = { title: title || undefined, body };
  }
  return out;
}
const UID = /^[A-Za-z0-9]{10,64}$/;

export function broadcastRequest({ title, body, audience, uid, translations } = {}) {
  const cleanTitle = String(title || "").trim() || "Lockspace";
  const cleanBody = String(body || "").trim();
  if (!cleanBody) throw new Error("empty-body");
  if (cleanTitle.length > BROADCAST_LIMITS.title) throw new Error("title-too-long");
  if (cleanBody.length > BROADCAST_LIMITS.body) throw new Error("body-too-long");
  if (audience !== "all" && audience !== "self") throw new Error("bad-audience");
  // The sending admin's uid: checked against admins/, and the only recipient when audience is "self".
  if (!UID.test(String(uid || ""))) throw new Error("bad-uid");
  return { title: cleanTitle, body: cleanBody, audience, uid: String(uid), translations: parseTranslations(translations) };
}

// Each broadcast gets its own tag so it does not replace the daily reminder on the lock screen.
// The device's language picks the text; devices in Traditional Chinese (or without a translation) get the original.
export function broadcastPayload(request, now = new Date(), language = "zh-Hant") {
  const translated = request.translations?.[language];
  return { title: translated?.title || request.title, body: translated?.body || request.body, url: "./", tag: `lockspace-broadcast-${now.getTime()}` };
}
