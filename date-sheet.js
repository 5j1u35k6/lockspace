// Lockspace date sheet (v4.11.0): <input type="date" data-date-sheet> on pages outside the member app (keyholder page)
// becomes the same "date + 日曆" field and month calendar as signup, opened as a bottom sheet, with quick picks
// (today, tomorrow, +3, +7 days) when the field has data-date-quick. The real input keeps the value, so forms read it as before.
(function () {
  "use strict";
  const TEXT = {
    "zh-Hant": { pick: "選擇日期", cal: "日曆", close: "關閉", prev: "上個月", next: "下個月", week: "日一二三四五六", quick: ["今天", "明天", "3 天後", "7 天後"] },
    en: { pick: "Choose date", cal: "Calendar", close: "Close", prev: "Previous month", next: "Next month", week: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"], quick: ["Today", "Tomorrow", "In 3 days", "In 7 days"] },
    ja: { pick: "日付を選択", cal: "カレンダー", close: "閉じる", prev: "前の月", next: "次の月", week: "日月火水木金土", quick: ["今日", "明日", "3日後", "7日後"] },
    ko: { pick: "날짜 선택", cal: "달력", close: "닫기", prev: "이전 달", next: "다음 달", week: "일월화수목금토", quick: ["오늘", "내일", "3일 후", "7일 후"] },
    vi: { pick: "Chọn ngày", cal: "Lịch", close: "Đóng", prev: "Tháng trước", next: "Tháng sau", week: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"], quick: ["Hôm nay", "Ngày mai", "3 ngày nữa", "7 ngày nữa"] },
    ms: { pick: "Pilih tarikh", cal: "Kalendar", close: "Tutup", prev: "Bulan lepas", next: "Bulan depan", week: ["Ah", "Is", "Se", "Ra", "Kh", "Ju", "Sa"], quick: ["Hari ini", "Esok", "3 hari lagi", "7 hari lagi"] },
    fil: { pick: "Pumili ng petsa", cal: "Kalendaryo", close: "Isara", prev: "Nakaraang buwan", next: "Susunod na buwan", week: ["Li", "Lu", "Ma", "Mi", "Hu", "Bi", "Sa"], quick: ["Ngayon", "Bukas", "Sa loob ng 3 araw", "Sa loob ng 7 araw"] }
  };
  const CSS = ".ds-trigger{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;margin-top:6px;padding:10px 11px;border:1px solid var(--line,#30352f);border-radius:5px;background:#101017;color:var(--text,#f5f4f7);font:inherit;text-align:left;cursor:pointer}.ds-trigger b{color:#b6ff70;font-size:13px}"
    + ".ds-hidden{position:absolute!important;width:1px!important;height:1px!important;min-height:0!important;margin:-1px!important;padding:0!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;border:0!important}"
    + ".ds-quick{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ds-quick button{min-height:36px;padding:6px 11px;border:1px solid #ffffff1f;border-radius:999px;background:#ffffff08;color:var(--text,#f5f4f7);font:inherit;font-size:13px;font-weight:700;cursor:pointer}.ds-quick button[aria-pressed=true]{border-color:#b6ff70;background:#b6ff7014;color:#b6ff70}"
    + ".ds-sheet{width:min(420px,calc(100% - 28px));padding:0;border:1px solid #ffffff1f;border-radius:16px;background:#121412;color:#f5f4f7;box-shadow:0 24px 80px #000a}.ds-sheet::backdrop{background:#000c}"
    + ".ds-head{display:grid;grid-template-columns:44px 1fr 44px 44px;gap:8px;align-items:center;padding:10px}.ds-head strong{text-align:center;font-size:17px}.ds-head button{width:44px;height:44px;padding:0;border:1px solid #ffffff1c;border-radius:50%;background:#ffffff0a;color:#f5f4f7;font:20px/1 system-ui;cursor:pointer}"
    + ".ds-week,.ds-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;padding:0 14px}.ds-week{padding-top:4px;color:#afacba;font-size:12px;text-align:center}.ds-grid{padding-top:8px;padding-bottom:18px}"
    + ".ds-grid button{aspect-ratio:1;border:1px solid transparent;border-radius:6px;background:#ffffff08;color:#f5f4f7;font:15px system-ui;cursor:pointer}.ds-grid button.sel{border-color:#b6ff70;color:#b6ff70;background:#b6ff7014}.ds-grid button:disabled{opacity:.25;cursor:not-allowed}.ds-sheet :focus:not(:focus-visible){outline:none}"
    + "@media(max-width:640px){.ds-sheet{width:100%;max-width:100%;margin:auto 0 0;border-width:1px 0 0;border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom)}.ds-sheet[open]{animation:ds-up .18s cubic-bezier(.2,.8,.2,1)}}@keyframes ds-up{from{transform:translateY(28px);opacity:.4}to{transform:none;opacity:1}}";
  const lang = () => { const l = document.documentElement.lang || "zh-Hant"; return TEXT[l] ? l : /^zh/i.test(l) ? "zh-Hant" : "en"; };
  const t = () => TEXT[lang()];
  const iso = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const parse = value => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || ""); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  // Lockspace days follow Taipei time (UTC+8).
  const taipeiToday = () => parse(new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10));
  let sheet = null, active = null, year = 0, month = 0;

  function ensureSheet() {
    if (sheet) return sheet;
    const style = document.createElement("style"); style.textContent = CSS; document.head.append(style);
    sheet = document.createElement("dialog");
    sheet.className = "ds-sheet";
    sheet.setAttribute("data-no-translate", "");
    sheet.innerHTML = '<div class="ds-head ls-sheet-head"><button type="button" data-ds="prev">‹</button><strong></strong><button type="button" data-ds="next">›</button><button type="button" data-ds="close">×</button></div><div class="ds-week"></div><div class="ds-grid"></div>';
    sheet.querySelector('[data-ds="prev"]').addEventListener("click", () => move(-1));
    sheet.querySelector('[data-ds="next"]').addEventListener("click", () => move(1));
    sheet.querySelector('[data-ds="close"]').addEventListener("click", () => sheet.close());
    sheet.addEventListener("click", event => {
      if (event.target !== sheet) return;
      const box = sheet.getBoundingClientRect();
      if (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right) sheet.close();
    });
    sheet.querySelector(".ds-grid").addEventListener("click", event => {
      const day = event.target.closest("button[data-date]");
      if (!day || !active) return;
      set(active, day.dataset.date);
      sheet.close();
    });
    document.body.append(sheet);
    return sheet;
  }
  function set(input, value) {
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    paint(input);
  }
  function bounds(input) { return { min: parse(input.min), max: parse(input.max) }; }
  function move(delta) {
    const next = new Date(year, month + delta, 1), { min, max } = bounds(active);
    if (min && new Date(next.getFullYear(), next.getMonth() + 1, 0) < min) return;
    if (max && next > max) return;
    year = next.getFullYear(); month = next.getMonth(); render();
  }
  function render() {
    const copy = t(), { min, max } = bounds(active), selected = active.value;
    sheet.querySelector("strong").textContent = new Date(year, month, 1).toLocaleDateString(document.documentElement.lang || "zh-Hant", { year: "numeric", month: "long" });
    sheet.querySelector('[data-ds="prev"]').setAttribute("aria-label", copy.prev);
    sheet.querySelector('[data-ds="next"]').setAttribute("aria-label", copy.next);
    sheet.querySelector('[data-ds="close"]').setAttribute("aria-label", copy.close);
    sheet.querySelector(".ds-week").innerHTML = [...copy.week].map(day => `<span>${day}</span>`).join("");
    const first = new Date(year, month, 1).getDay(), days = new Date(year, month + 1, 0).getDate();
    let html = "<span></span>".repeat(first);
    for (let day = 1; day <= days; day++) {
      const date = new Date(year, month, day), value = iso(date);
      const off = (min && date < min) || (max && date > max);
      html += `<button type="button" data-date="${value}"${value === selected ? ' class="sel"' : ""}${off ? " disabled" : ""}>${day}</button>`;
    }
    sheet.querySelector(".ds-grid").innerHTML = html;
  }
  function paint(input) {
    const ui = input._ds, copy = t();
    if (!ui) return;
    const date = parse(input.value);
    ui.trigger.querySelector("span").textContent = date ? date.toLocaleDateString(document.documentElement.lang || "zh-Hant", { year: "numeric", month: "long", day: "numeric", weekday: "short" }) : copy.pick;
    ui.trigger.querySelector("b").textContent = copy.cal;
    if (ui.quick) {
      const today = taipeiToday();
      [0, 1, 3, 7].forEach((add, i) => {
        const button = ui.quick.children[i];
        const value = iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + add));
        button.textContent = copy.quick[i];
        button.dataset.value = value;
        button.setAttribute("aria-pressed", String(value === input.value));
      });
    }
  }
  function enhance(input) {
    if (input._ds) return;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "ds-trigger";
    trigger.setAttribute("data-no-translate", "");
    trigger.innerHTML = "<span></span><b></b>";
    input.classList.add("ds-hidden");
    input.after(trigger);
    let quick = null;
    if (input.hasAttribute("data-date-quick")) {
      quick = document.createElement("div");
      quick.className = "ds-quick";
      quick.setAttribute("data-no-translate", "");
      quick.innerHTML = "<button type=button></button>".repeat(4);
      quick.addEventListener("click", event => { const b = event.target.closest("button"); if (b) set(input, b.dataset.value); });
      trigger.after(quick);
    }
    input._ds = { trigger, quick };
    trigger.addEventListener("click", () => {
      ensureSheet(); active = input;
      const anchor = parse(input.value) || parse(input.min) || taipeiToday();
      year = anchor.getFullYear(); month = anchor.getMonth();
      render(); sheet.showModal();
    });
    input.addEventListener("change", () => paint(input));
    input.form?.addEventListener("reset", () => setTimeout(() => paint(input)));
    paint(input);
  }
  function scan(root = document) { root.querySelectorAll?.('input[type="date"][data-date-sheet]').forEach(enhance); }
  function start() {
    scan();
    // Keyholder forms are drawn after data loads; pick up new date fields as they appear.
    new MutationObserver(records => { for (const record of records) record.addedNodes.forEach(node => node.nodeType === 1 && (node.matches?.('input[type="date"][data-date-sheet]') ? enhance(node) : scan(node))); })
      .observe(document.body, { childList: true, subtree: true });
    new MutationObserver(() => document.querySelectorAll('input[type="date"][data-date-sheet]').forEach(paint))
      .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
