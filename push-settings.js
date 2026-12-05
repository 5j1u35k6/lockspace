// Notification settings shared by index.html (我的帳號 → 推播通知) and keyholder.html:
// turn this device's push on or off, and choose which activity pushes to get.
// The device subscription is pushSubscriptions/{uid} (one device per account, same doc
// as the daily reminder); switched-off types are memberPreferences/{uid}.pushOff.
import { PUSH_EVENT_GROUPS, pushSettingsText, normalizePushOff } from "./push-events.js?v=6.7.2";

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


const svg = body => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICONS = {
  bell: svg('<path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M22 8c0-2.3-.8-4.3-2-6"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>'),
  wearerSubmitted: svg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>'),
  taskDone: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>'),
  keyholderJoined: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>'),
  keyholderTask: svg('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>'),
  taskReviewed: svg('<path d="M12 2l2.4 1.8 3-.2.9 2.8 2.5 1.7-1 2.9 1 2.9-2.5 1.7-.9 2.8-3-.2L12 22l-2.4-1.8-3 .2-.9-2.8-2.5-1.7 1-2.9-1-2.9 2.5-1.7.9-2.8 3 .2z"/><path d="m9 12 2 2 4-4"/>'),
  reportReviewed: svg('<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.3 2A6 6 0 0 0 20 3v11a6 6 0 0 1-4.7 1c-2.3 0-4.3-2-7.3-2a6 6 0 0 0-4 1.3"/>'),
  verificationReviewed: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>')
};
// One stylesheet for both pages (index.html dialog and keyholder.html dialog).
function injectStyles() {
  if (document.getElementById("ps-styles")) return;
  const style = document.createElement("style");
  style.id = "ps-styles";
  style.textContent = `
.ps{--ps-lime:var(--lime,#b6ff70);--ps-muted:var(--muted,#a9a6b2);display:grid;gap:14px;padding-top:4px}
.ps-device{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid #ffffff1c;border-radius:14px;background:#ffffff08;transition:border-color .2s,background .2s}
.ps-device.is-on{border-color:color-mix(in srgb,var(--ps-lime) 45%,transparent);background:color-mix(in srgb,var(--ps-lime) 8%,transparent)}
.ps-device-icon{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#ffffff10;color:var(--ps-muted)}
.ps-device.is-on .ps-device-icon{background:var(--ps-lime);color:#111410}
.ps-device-icon svg,.ps-row-icon svg{width:22px;height:22px}
.ps-device-text{flex:1;min-width:0;display:grid;gap:2px}.ps-device-text strong{font-size:15px}.ps-device-text span{color:var(--ps-muted);font-size:13px;line-height:1.4}
.ps-hint{margin:-4px 2px 0;color:var(--ps-muted);font-size:12.5px;line-height:1.5}.ps-warn{color:#ffd88a}
.ps-groups{display:grid;gap:14px;transition:opacity .2s}.ps-groups.is-dim{opacity:.5}
.ps-group h3{margin:0 0 6px 2px;color:var(--ps-muted);font-size:12px;font-weight:700;letter-spacing:.04em}
.ps-list{border:1px solid #ffffff16;border-radius:14px;background:#ffffff05;overflow:hidden}
.ps label.ps-row{display:flex;align-items:center;gap:12px;margin:0;padding:12px 14px;cursor:pointer;font-weight:400}
.ps .ps-row+.ps-row{border-top:1px solid #ffffff10}
.ps-row-icon{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:color-mix(in srgb,var(--ps-lime) 14%,transparent);color:var(--ps-lime);transition:filter .2s,opacity .2s}
.ps-row.is-off .ps-row-icon{filter:grayscale(1);opacity:.55}
.ps-row-text{flex:1;min-width:0;display:grid;gap:2px}.ps-row-text strong{font-size:14px;font-weight:650;color:var(--text,#f2f0f5)}.ps-row-text small{color:var(--ps-muted);font-size:12px;line-height:1.4}
.ps-switch{position:relative;flex:none;width:48px;height:28px}
.ps-switch input{position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;opacity:0;cursor:pointer;z-index:1}
.ps-track{position:absolute;inset:0;border-radius:999px;background:#ffffff24;transition:background .2s}
.ps-track::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0006;transition:transform .2s}
.ps-switch input:checked+.ps-track{background:var(--ps-lime)}.ps-switch input:checked+.ps-track::after{transform:translateX(20px);background:#111410}
.ps-switch input:focus-visible+.ps-track{outline:2px solid var(--ps-lime);outline-offset:2px}
.ps-switch input:disabled+.ps-track{opacity:.5}
.ps-note{margin:0;text-align:center;color:#ffb0bf;font-size:12.5px}.ps-note.ok{color:var(--ps-lime)}
@media (prefers-reduced-motion:reduce){.ps *{transition:none!important}}`;
  document.head.appendChild(style);
}

// fs: { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from the page's Firebase bundle.
export function createPushSettings({ root, db, fs, publicKey, language, groups = () => PUSH_EVENT_GROUPS, showDaily = () => true, onDeviceChange = () => {} }) {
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
    injectStyles();
    const support = devicePushSupport(publicKey);
    const ready = support === "ok" && state.checked;
    const on = ready && state.enabled;
    const deviceNote = support === "ios" ? t("ios") : support !== "ok" ? t("unsupported") : "";
    const sw = (attrs, checked, disabled, label) =>
      `<span class="ps-switch"><input type="checkbox" role="switch" ${attrs} ${checked ? "checked" : ""} ${disabled ? "disabled" : ""} aria-label="${esc(label)}"><span class="ps-track" aria-hidden="true"></span></span>`;
    const device = `<div class="ps-device${on ? " is-on" : ""}">
        <span class="ps-device-icon" aria-hidden="true">${ICONS.bell}</span>
        <div class="ps-device-text"><strong>${esc(t("deviceTitle"))}</strong><span>${esc(state.busy ? t("working") : !ready ? deviceNote || t("working") : t(on ? "onShort" : "offShort"))}</span></div>
        ${ready ? sw("data-push-device", on, state.busy, t(on ? "disable" : "enable")) : ""}
      </div>
      ${ready && deviceNote ? `<p class="ps-hint">${esc(deviceNote)}</p>` : ""}
      ${on && showDaily() ? `<p class="ps-hint">${esc(t("dailyHint"))}</p>` : ""}`;
    const lists = groups().map(group => `<section class="ps-group"><h3>${esc(t(group.key))}</h3><div class="ps-list">${group.types.map(type => {
      const checked = !state.off.includes(type);
      return `<label class="ps-row${checked ? "" : " is-off"}"><span class="ps-row-icon" aria-hidden="true">${ICONS[type] || ICONS.bell}</span>
        <span class="ps-row-text"><strong>${esc(t(type))}</strong><small>${esc(t(type + "Hint"))}</small></span>
        ${sw(`data-push-type="${esc(type)}"`, checked, false, t(type))}</label>`;
    }).join("")}</div></section>`).join("");
    root.innerHTML = `<div class="ps">${device}
      ${ready && !on ? `<p class="ps-hint ps-warn">${esc(t("offHint"))}</p>` : ""}
      <div class="ps-groups${ready && !on ? " is-dim" : ""}">${lists}</div>
      <p class="ps-note${state.note ? "" : " hidden"}${state.note === "saved" ? " ok" : ""}" role="status">${esc(state.note ? t(state.note) : "")}</p></div>`;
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

  root?.addEventListener("change", async event => {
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
    // Turn push on right away (the first-open question). Must run from a tap: the browser prompt needs it.
    async enableNow(uid) {
      state.uid = uid;
      const result = await enableDevice(uid);
      if (result === "ok") { state.enabled = true; state.checked = true; onDeviceChange(uid, true); }
      return result;
    },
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
