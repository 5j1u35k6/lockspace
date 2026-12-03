// Lockspace photo picker (v4.10.0): every <input type="file"> becomes one big camera-icon "選擇照片" box with a thumbnail of the
// chosen photo, instead of the browser's small "選擇檔案 / 未選擇任何檔案" control. The real input stays on top of the box
// (invisible), so tapping, `required` checks and the page's own change handlers work exactly as before.
// Inputs marked data-no-preview (the task photo, which shows its own watermarked preview) get the box without a thumbnail.
(function () {
  "use strict";
  const TEXT = {
    "zh-Hant": ["選擇照片", "更換照片", "JPEG、PNG、WebP", "JPEG、PNG、WebP，12 MB 以內"],
    en: ["Choose photo", "Change photo", "JPEG, PNG, WebP", "JPEG, PNG, WebP, up to 12 MB"],
    ja: ["写真を選ぶ", "写真を変更", "JPEG・PNG・WebP", "JPEG・PNG・WebP、12 MB まで"],
    ko: ["사진 선택", "사진 변경", "JPEG, PNG, WebP", "JPEG, PNG, WebP, 12MB 이하"],
    vi: ["Chọn ảnh", "Đổi ảnh", "JPEG, PNG, WebP", "JPEG, PNG, WebP, tối đa 12 MB"],
    ms: ["Pilih foto", "Tukar foto", "JPEG, PNG, WebP", "JPEG, PNG, WebP, hingga 12 MB"],
    fil: ["Pumili ng larawan", "Palitan ang larawan", "JPEG, PNG, WebP", "JPEG, PNG, WebP, hanggang 12 MB"]
  };
  // Line icons from the platform set (v5.1.1), drawn in the dark text colour on the lime tile.
  const svg = paths => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  const CAMERA = svg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>');
  const CHECK = svg('<path d="M20 6 9 17l-5-5"/>');
  const CSS = ".photo-pick{position:relative;display:flex;align-items:center;gap:14px;min-height:72px;margin-top:8px;padding:12px 14px;border:1.5px dashed #b6ff7066;border-radius:12px;background:#b6ff700a;color:#f5f4f7;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}"
    + ".photo-pick:active{transform:scale(.99);filter:brightness(1.15)}.photo-pick.has-file{border-style:solid;border-color:#b6ff7088}"
    + ".photo-pick input[type=file]{position:absolute;inset:0;z-index:2;width:100%;height:100%;min-height:0;margin:0;padding:0;border:0;opacity:0;cursor:pointer;font-size:0}"
    + ".photo-pick-icon{display:grid;place-items:center;flex:none;width:48px;height:48px;border-radius:10px;background:#b6ff70;color:#111410;font-size:24px;overflow:hidden}"
    + ".photo-pick-icon img{width:100%;height:100%;object-fit:cover}.photo-pick-text{display:grid;gap:2px;min-width:0}"
    + ".photo-pick-text b{font-size:16px}.photo-pick-text small{overflow:hidden;color:#afacba;font-size:12px;font-weight:500;text-overflow:ellipsis;white-space:nowrap}"
    + ".photo-pick input[type=file]:focus-visible+.photo-pick-icon{outline:2px solid #b6ff70;outline-offset:3px}";
  const language = () => { const lang = document.documentElement.lang || "zh-Hant"; return TEXT[lang] ? lang : (TEXT[lang.split("-")[0]] ? lang.split("-")[0] : (/^zh/i.test(lang) ? "zh-Hant" : "en")); };
  const pickers = [];

  function render(picker) {
    const { input, box, icon, title, note } = picker;
    const [choose, change, plainTypes, sizedTypes] = TEXT[language()];
    const types = input.dataset.pickNote === "size" ? sizedTypes : plainTypes;
    const file = input.files && input.files[0];
    box.classList.toggle("has-file", Boolean(file));
    title.textContent = file ? change : choose;
    note.textContent = file ? file.name : types;
    if (picker.url) { URL.revokeObjectURL(picker.url); picker.url = ""; }
    if (file && !input.hasAttribute("data-no-preview") && /^image\//.test(file.type)) {
      picker.url = URL.createObjectURL(file);
      icon.replaceChildren(Object.assign(document.createElement("img"), { src: picker.url, alt: "" }));
    } else icon.innerHTML = file ? CHECK : CAMERA;
  }

  function enhance(input) {
    if (input.dataset.photoPicker) return;
    input.dataset.photoPicker = "1";
    const box = document.createElement("span");
    box.className = "photo-pick";
    box.setAttribute("data-no-translate", "");
    const icon = document.createElement("span");
    icon.className = "photo-pick-icon";
    icon.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.className = "photo-pick-text";
    text.setAttribute("aria-hidden", "true");
    const title = document.createElement("b"), note = document.createElement("small");
    text.append(title, note);
    input.replaceWith(box);
    box.append(input, icon, text);
    const picker = { input, box, icon, title, note, url: "" };
    pickers.push(picker);
    input.addEventListener("change", () => render(picker));
    input.form?.addEventListener("reset", () => setTimeout(() => render(picker)));
    render(picker);
  }

  function start() {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);
    document.querySelectorAll('input[type="file"]').forEach(enhance);
    // The page changes its language by setting <html lang>; follow it.
    new MutationObserver(() => pickers.forEach(render)).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    // A page that empties an input in code (after an upload) fires no event; catch up when the box is tapped again or shown.
    document.addEventListener("focusin", event => { const picker = pickers.find(item => item.input === event.target); if (picker) render(picker); });
  }
  window.LockspacePhotoPicker = { refresh: () => pickers.forEach(render) };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
