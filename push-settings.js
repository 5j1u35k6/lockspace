// Notification settings shared by index.html (我的帳號 → 推播通知) and keyholder.html:
// turn this device's push on or off, and choose which activity pushes to get.
// The device subscription is pushSubscriptions/{uid} (one device per account, same doc
// as the daily reminder); switched-off types are memberPreferences/{uid}.pushOff.
import { PUSH_EVENT_GROUPS, pushSettingsText, normalizePushOff } from "./push-events.js?v=4.6.1";

export const PUSH_TIME_ZONE = "Asia/Taipei";
export const PUSH_REMINDER_HOUR = 21;

function isIosDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isStandaloneApp() {
  return window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
}
export function devicePushSupport(publicKey) {
  if (!publicKey) return "off";
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "ok";
  return isIosDevice() && !isStandaloneApp() ? "ios" : "unsupported";
}
function keyBytes(base64) {
  const padded = (base64 + "=".repeat((4 - base64.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), character => character.charCodeAt(0));
}
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);

// fs: { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from the page's Firebase bundle.
export function createPushSettings({ root, db, fs, publicKey, language, groups = () => PUSH_EVENT_GROUPS, onDeviceChange = () => {} }) {
  const state = { uid: null, enabled: false, checked: false, busy: false, off: [], note: "" };
  const t = key => pushSettingsText(language(), key);

  async function readDevice(uid) {
    const registration = await navigator.serviceWorker.getRegistration("./");
    registration?.update().catch(() => {}); // pick up a newer sw.js (notification icons)
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription || Notification.permission !== "granted") return false;
    const stored = await fs.getDoc(fs.doc(db, "pushSubscriptions", uid));
    const enabled = stored.exists() && stored.data().endpoint === subscription.endpoint;
    // Pushes are written in the language stored here: keep it in step with the page language.
    if (enabled && stored.data().language !== (language() || "zh-Hant")) await syncLanguage(uid);
    return enabled;
  }
  async function syncLanguage(uid) {
    await fs.setDoc(fs.doc(db, "pushSubscriptions", uid), { language: language() || "zh-Hant", updatedAt: fs.serverTimestamp() }, { merge: true }).catch(() => {});
  }
  async function enableDevice(uid) {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return "denied";
    await navigator.serviceWorker.register("sw.js", { scope: "./", updateViaCache: "none" });
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription()
      || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
    const json = subscription.toJSON();
    if (state.uid !== uid) return "stale";
    await fs.setDoc(fs.doc(db, "pushSubscriptions", uid), {
      endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth,
      timeZone: PUSH_TIME_ZONE, reminderHour: PUSH_REMINDER_HOUR, language: language() || "zh-Hant",
      lastSentDate: "", updatedAt: fs.serverTimestamp()
    });
    return "ok";
  }
  async function disableDevice(uid) {
    const subscription = await (await navigator.serviceWorker.getRegistration("./"))?.pushManager.getSubscription();
    await fs.deleteDoc(fs.doc(db, "pushSubscriptions", uid));
    await subscription?.unsubscribe().catch(() => {});
  }

  function render() {
    if (!root) return;
    const support = devicePushSupport(publicKey);
    const deviceText = support === "ios" ? t("ios") : support !== "ok" ? t("unsupported") : !state.checked ? "" : t(state.enabled ? "on" : "off");
    const button = support === "ok" && state.checked
      ? `<button class="button ${state.enabled ? "secondary" : "primary"}" type="button" data-push-device ${state.busy ? "disabled" : ""}>${esc(state.busy ? t("working") : t(state.enabled ? "disable" : "enable"))}</button>` : "";
    const lists = groups().map(group => `<fieldset class="push-type-group"><legend>${esc(t(group.key))}</legend>${group.types.map(type =>
      `<label class="check-row"><input type="checkbox" data-push-type="${esc(type)}" ${state.off.includes(type) ? "" : "checked"}><span>${esc(t(type))}</span></label>`).join("")}</fieldset>`).join("");
    root.innerHTML = `<p class="muted">${esc(t("intro"))}</p>
      <div class="push-device"><p class="push-device-state">${esc(deviceText)}</p>${button}</div>
      <p class="push-settings-note${state.note ? "" : " hidden"}" role="status">${esc(state.note ? t(state.note) : "")}</p>
      ${lists}`;
  }

  async function load(uid) {
    Object.assign(state, { uid, enabled: false, checked: false, busy: false, note: "" });
    render();
    const [enabled, prefs] = await Promise.all([
      devicePushSupport(publicKey) === "ok" ? readDevice(uid).catch(() => false) : false,
      fs.getDoc(fs.doc(db, "memberPreferences", uid)).then(snap => snap.exists() ? snap.data() : {}, () => ({}))
    ]);
    if (state.uid !== uid) return;
    Object.assign(state, { enabled, checked: true, off: normalizePushOff(prefs.pushOff) });
    render();
  }

  root?.addEventListener("click", async event => {
    if (!event.target.closest("[data-push-device]") || state.busy || !state.uid) return;
    const uid = state.uid;
    state.busy = true; state.note = ""; render();
    try {
      if (state.enabled) { await disableDevice(uid); state.enabled = false; }
      else {
        const result = await enableDevice(uid);
        if (result === "denied") state.note = "denied";
        if (result === "ok") state.enabled = true;
      }
      onDeviceChange(uid, state.enabled);
    } catch (error) {
      console.warn("Push could not be changed.", error);
      if (state.uid === uid) state.note = "failed";
    } finally {
      state.busy = false;
      if (state.uid === uid) render();
    }
  });
  root?.addEventListener("change", async event => {
    const input = event.target.closest("[data-push-type]");
    if (!input || !state.uid) return;
    const uid = state.uid, before = state.off;
    state.off = normalizePushOff(input.checked ? before.filter(type => type !== input.dataset.pushType) : [...before, input.dataset.pushType]);
    try {
      await fs.setDoc(fs.doc(db, "memberPreferences", uid), { pushOff: state.off, updatedAt: fs.serverTimestamp() }, { merge: true });
      if (state.uid === uid) state.note = "saved";
    } catch (error) {
      console.warn("Push settings could not be saved.", error);
      if (state.uid === uid) { state.off = before; state.note = "saveFailed"; }
    }
    if (state.uid === uid) render();
  });

  return {
    load, render,
    reset() { Object.assign(state, { uid: null, enabled: false, checked: false, busy: false, off: [], note: "" }); if (root) root.innerHTML = ""; },
    get enabled() { return state.enabled; },
    // Call when the page language changes, so pushes follow it.
    async languageChanged() { if (state.enabled && state.uid) await syncLanguage(state.uid); },
    // Before signing out on a shared device: stop this account's pushes here.
    async signOutDevice() { if (state.enabled && state.uid) { await disableDevice(state.uid); state.enabled = false; } },
    // Removing the account: drop the device record and the preferences (keyholder-only accounts).
    async forget(uid) {
      await Promise.allSettled([fs.deleteDoc(fs.doc(db, "pushSubscriptions", uid)), fs.deleteDoc(fs.doc(db, "memberPreferences", uid))]);
      if (state.enabled) await (await navigator.serviceWorker.getRegistration("./"))?.pushManager.getSubscription().then(sub => sub?.unsubscribe()).catch(() => {});
    }
  };
}
