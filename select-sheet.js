// Lockspace select sheet (v4.11.0): <select data-select-sheet> becomes the same field as the signup pickers, and tapping it
// opens a bottom sheet listing the options instead of the phone's own dropdown. The <select> keeps the value and gets the
// usual "change" event, so page code is unchanged. Option labels are read when the sheet opens, so translations apply.
(function () {
  "use strict";
  const CLOSE = { "zh-Hant": "關閉", en: "Close", ja: "閉じる", ko: "닫기", vi: "Đóng", ms: "Tutup", fil: "Isara" };
  const CSS = ".ss-trigger{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:44px;margin-top:6px;padding:10px 11px;border:1px solid var(--line,#30352f);border-radius:5px;background:#101017;color:var(--text,#f5f4f7);font:inherit;text-align:left;cursor:pointer}.ss-trigger span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ss-trigger b{flex:none;color:#b6ff70;font-size:12px}"
    + ".ss-hidden{position:absolute!important;width:1px!important;height:1px!important;min-height:0!important;margin:-1px!important;padding:0!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;border:0!important}"
    + ".ss-sheet{width:min(440px,calc(100% - 28px));max-height:min(80dvh,640px);padding:0;border:1px solid #ffffff1f;border-radius:16px;background:#121412;color:#f5f4f7;box-shadow:0 24px 80px #000a;overflow:auto;overscroll-behavior:contain}.ss-sheet::backdrop{background:#000c}"
    + ".ss-head{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px;padding:10px 10px 10px 18px;border-bottom:1px solid #ffffff16;background:#121412}.ss-head strong{font-size:17px}.ss-head button{width:44px;height:44px;padding:0;border:1px solid #ffffff1c;border-radius:50%;background:#ffffff0a;color:#f5f4f7;font:22px/1 system-ui;cursor:pointer}"
    + ".ss-list{display:grid;gap:8px;padding:14px 18px 20px}.ss-list button{display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:8px 14px;border:1px solid #ffffff16;border-radius:8px;background:#ffffff06;color:#f5f4f7;font:15px system-ui;text-align:left;cursor:pointer}.ss-list button[aria-checked=true]{border-color:#b6ff70;background:#b6ff7014;color:#b6ff70}.ss-list button[aria-checked=true]::after{content:\"✓\"}.ss-sheet :focus:not(:focus-visible){outline:none}"
    + "@media(max-width:640px){.ss-sheet{width:100%;max-width:100%;margin:auto 0 0;border-width:1px 0 0;border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom)}.ss-sheet[open]{animation:ss-up .18s cubic-bezier(.2,.8,.2,1)}}@keyframes ss-up{from{transform:translateY(28px);opacity:.4}to{transform:none;opacity:1}}";
  let sheet = null, active = null;
  const labelFor = select => {
    const label = select.closest("label");
    const text = label ? [...label.childNodes].filter(node => node !== select && !node.classList?.contains("ss-trigger")).map(node => node.textContent).join(" ").trim() : "";
    return text || select.getAttribute("aria-label") || "";
  };
  function ensureSheet() {
    if (sheet) return sheet;
        sheet = document.createElement("dialog");
    sheet.className = "ss-sheet";
    sheet.innerHTML = '<div class="ss-head ls-sheet-head"><strong></strong><button type="button">×</button></div><div class="ss-list" role="radiogroup"></div>';
    sheet.querySelector(".ss-head button").addEventListener("click", () => sheet.close());
    sheet.addEventListener("click", event => {
      if (event.target !== sheet) return;
      const box = sheet.getBoundingClientRect();
      if (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right) sheet.close();
    });
    sheet.querySelector(".ss-list").addEventListener("click", event => {
      const option = event.target.closest("button[data-value]");
      if (!option || !active) return;
      sheet.close();
      if (active.value === option.dataset.value) return;
      active.value = option.dataset.value;
      active.dispatchEvent(new Event("input", { bubbles: true }));
      active.dispatchEvent(new Event("change", { bubbles: true }));
    });
    document.body.append(sheet);
    return sheet;
  }
  function paint(select) {
    const trigger = select._ss;
    if (trigger) trigger.querySelector("span").textContent = select.selectedOptions[0]?.textContent.trim() || "";
  }
  function enhance(select) {
    if (select._ss) return;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "ss-trigger";
    trigger.innerHTML = '<span></span><b aria-hidden="true">▾</b>';
    select.classList.add("ss-hidden");
    select.tabIndex = -1;
    select.after(trigger);
    select._ss = trigger;
    trigger.addEventListener("click", event => {
      event.preventDefault();
      ensureSheet(); active = select;
      const lang = document.documentElement.lang || "zh-Hant";
      sheet.querySelector("strong").textContent = labelFor(select);
      sheet.querySelector(".ss-head button").setAttribute("aria-label", CLOSE[lang] || CLOSE.en);
      sheet.querySelector(".ss-list").innerHTML = "";
      [...select.options].filter(option => !option.hidden && !option.disabled).forEach(option => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "radio");
        button.dataset.value = option.value;
        button.setAttribute("aria-checked", String(option.value === select.value));
        button.textContent = option.textContent.trim();
        sheet.querySelector(".ss-list").append(button);
      });
      sheet.showModal();
    });
    select.addEventListener("change", () => paint(select));
    // Pages set values and translate option labels in code; keep the field text in step.
    new MutationObserver(() => paint(select)).observe(select, { subtree: true, childList: true, characterData: true, attributes: true });
    paint(select);
  }
  function start() {
    if (!document.querySelector("select[data-select-sheet]")) return;
    const style = document.createElement("style"); style.textContent = CSS; document.head.append(style);
    document.querySelectorAll("select[data-select-sheet]").forEach(enhance);
    // A value set in code fires no event; refresh the shown text after every tap or translation pass.
    document.addEventListener("click", () => setTimeout(() => document.querySelectorAll("select[data-select-sheet]").forEach(paint)), true);
    document.addEventListener("lockspace-language-updated", () => document.querySelectorAll("select[data-select-sheet]").forEach(paint));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
