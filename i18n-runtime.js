(() => {
  const LANGUAGE_KEY = "lockspace-language-v1";
  const APP_OPTIONS = [
    ["zh-Hant", "繁體中文"], ["en", "English"], ["ja", "日本語"], ["ko", "한국어"],
    ["vi", "Tiếng Việt"], ["ms", "Bahasa Malaysia"], ["fil", "Filipino"]
  ];
  const APP_LANGUAGE_NAMES = {
    "zh-Hant": "語言", en: "Language", ja: "言語", ko: "언어", vi: "Ngôn ngữ", ms: "Bahasa", fil: "Wika"
  };

  window.LOCKSPACE_UI_TRANSLATIONS = window.LOCKSPACE_UI_TRANSLATIONS || {};
  const loadedLocales = new Map();

  function detectLanguage() {
    let saved = null;
    try { saved = localStorage.getItem(LANGUAGE_KEY); } catch {}
    const supported = APP_OPTIONS.map(([value]) => value);
    if (supported.includes(saved)) return saved;
    const list = (navigator.languages?.length ? navigator.languages : [navigator.language]).filter(Boolean).map(tag => String(tag).replace("_", "-"));
    const first = value => value.split("-")[0].toLowerCase();
    // Most members use Traditional Chinese: any Chinese or Taiwan/Hong Kong/Macau locale on the device wins.
    if (list.some(tag => first(tag) === "zh" || /-(tw|hk|mo)$/i.test(tag) || /-hant/i.test(tag))) return "zh-Hant";
    for (const tag of list) {
      const code = first(tag) === "tl" ? "fil" : first(tag);
      if (supported.includes(code)) return code;
    }
    return "zh-Hant";
  }

  function ensureLocale(language) {
    if (!language || language === "zh-Hant") return Promise.resolve({});
    if (!loadedLocales.has(language)) {
      const version = (document.querySelector('meta[name="translations-version"]') || document.querySelector('meta[name="application-version"]'))?.content || "0.27.2";
      const promise = fetch(`locales/${encodeURIComponent(language)}.json?v=${encodeURIComponent(version)}`, {
        signal: AbortSignal.timeout(10000)
      })
        .then(res => {
          if (!res.ok) throw new Error("locale-load-failed");
          return res.json();
        })
        .then(data => {
          if (data?.ui) {
            window.LOCKSPACE_UI_TRANSLATIONS[language] = Object.assign(
              {},
              data.ui,
              window.LOCKSPACE_UI_TRANSLATIONS[language] || {}
            );
          }
          return data;
        })
        .catch(err => {
          loadedLocales.delete(language);
          throw err;
        });
      loadedLocales.set(language, promise);
    }
    return loadedLocales.get(language);
  }


  // Same language button and sheet as the member home (globe icon → list of languages), for every other page.
  // The page's own <select> stays as the source of truth: picking a language sets it and fires "change".
  const FLAGS = { "zh-Hant": "🇹🇼", en: "🌐", ja: "🇯🇵", ko: "🇰🇷", vi: "🇻🇳", ms: "🇲🇾", fil: "🇵🇭" };
  const PICKER_TITLE = { "zh-Hant": "選擇語言", en: "Choose language", ja: "言語を選択", ko: "언어 선택", vi: "Chọn ngôn ngữ", ms: "Pilih bahasa", fil: "Pumili ng wika" };
  const PICKER_CLOSE = { "zh-Hant": "關閉", en: "Close", ja: "閉じる", ko: "닫기", vi: "Đóng", ms: "Tutup", fil: "Isara" };
  const PICKER_CSS = '.ls-globe{display:inline-grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:1px solid #ffffff1f;border-radius:8px;background:#121412d9;color:#d9d6e1;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.ls-globe:active{transform:scale(.97);filter:brightness(1.18)}.ls-globe i{position:relative;display:block;width:20px;height:20px;border:1.5px solid currentColor;border-radius:50%}.ls-globe i::before{position:absolute;inset:2px 5.5px;border-inline:1.25px solid currentColor;border-radius:50%;content:""}.ls-globe i::after{position:absolute;right:2px;left:2px;top:8px;border-top:1.25px solid currentColor;content:""}'
    + '.ls-hidden-select{position:absolute!important;width:1px!important;height:1px!important;margin:-1px!important;padding:0!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;border:0!important}'
    + '.ls-sheet{width:min(480px,calc(100% - 28px));padding:0;border:1px solid #ffffff1f;border-radius:16px;background:#121412;color:#f5f4f7;box-shadow:0 24px 80px #000a;overscroll-behavior:contain}.ls-sheet::backdrop{background:#000c}.ls-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px;padding:10px 10px 10px 18px;border-bottom:1px solid #ffffff16}.ls-sheet-head strong{font-size:17px}.ls-sheet-close{position:relative;width:44px;height:44px;padding:0;border:1px solid #ffffff1c;border-radius:50%;background:#ffffff0a;color:#f5f4f7;font:22px/1 system-ui;cursor:pointer}.ls-sheet-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:16px 18px 20px}.ls-sheet-list button{display:flex;align-items:center;gap:9px;min-height:48px;padding:8px 12px;border:1px solid #ffffff16;border-radius:8px;background:#ffffff06;color:#f5f4f7;font:15px system-ui;text-align:left;cursor:pointer;touch-action:manipulation}.ls-sheet-list button[aria-current=true]{border-color:#b6ff70;background:#b6ff7014;color:#b6ff70}.ls-sheet :focus:not(:focus-visible){outline:none}'
    + '@media(max-width:640px){.ls-sheet{width:100%;max-width:100%;margin:auto 0 0;border-width:1px 0 0;border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom)}.ls-sheet[open]{animation:ls-up .18s cubic-bezier(.2,.8,.2,1)}.ls-sheet-list{grid-template-columns:1fr}}@keyframes ls-up{from{transform:translateY(28px);opacity:.4}to{transform:none;opacity:1}}@media(prefers-reduced-motion:reduce){.ls-sheet[open]{animation:none}}';
  function languagePicker(select, mount, options = APP_OPTIONS) {
    if (!document.getElementById("ls-picker-css")) {
      const style = document.createElement("style");
      style.id = "ls-picker-css";
      style.textContent = PICKER_CSS;
      document.head.append(style);
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ls-globe";
    button.setAttribute("data-no-translate", "");
    button.innerHTML = '<i aria-hidden="true"></i>';
    const sheet = document.createElement("dialog");
    sheet.className = "ls-sheet";
    sheet.setAttribute("data-no-translate", "");
    sheet.innerHTML = '<div class="ls-sheet-head"><strong></strong><button type="button" class="ls-sheet-close">×</button></div><div class="ls-sheet-list"></div>';
    const list = sheet.querySelector(".ls-sheet-list");
    options.forEach(([value, label]) => {
      const option = document.createElement("button");
      option.type = "button";
      option.dataset.value = value;
      option.innerHTML = `<span aria-hidden="true">${FLAGS[value] || "🌐"}</span>`;
      option.append(label);
      option.addEventListener("click", () => {
        sheet.close();
        if (select.value === value) return;
        select.value = value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });
      list.append(option);
    });
    const label = () => {
      const language = select.value;
      button.setAttribute("aria-label", PICKER_TITLE[language] || "Language");
      button.title = button.getAttribute("aria-label");
      sheet.querySelector("strong").textContent = PICKER_TITLE[language] || "Language";
      sheet.querySelector(".ls-sheet-close").setAttribute("aria-label", PICKER_CLOSE[language] || "Close");
      list.querySelectorAll("button").forEach(option => option.setAttribute("aria-current", String(option.dataset.value === language)));
    };
    button.addEventListener("click", () => { label(); sheet.showModal(); });
    sheet.querySelector(".ls-sheet-close").addEventListener("click", () => sheet.close());
    sheet.addEventListener("click", event => {
      if (event.target !== sheet) return;
      const box = sheet.getBoundingClientRect();
      if (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right) sheet.close();
    });
    select.addEventListener("change", label);
    // The globe button is the visible, accessible control; keep the native select
    // working for scripts but out of the tab order and the accessibility tree.
    const hiddenBox = select.closest("label") || select;
    hiddenBox.classList.add("ls-hidden-select");
    hiddenBox.setAttribute("aria-hidden", "true");
    select.tabIndex = -1;
    const brand = mount?.querySelector(".brand");
    if (brand && brand.parentElement === mount) brand.after(button);
    else if (mount) mount.append(button);
    else { button.style.cssText = "position:fixed;top:12px;right:12px;z-index:20"; document.body.append(button); }
    document.body.append(sheet);
    label();
    return button;
  }

  window.initPolicyI18n = page => {
    const control = document.createElement("label");
    control.className = "language-control";
    control.innerHTML = '<span>語言</span><select aria-label="介面語言">' +
      APP_OPTIONS.map(([value, label]) => `<option value="${value}">${label}</option>`).join("") +
      "</select>";
    (document.querySelector("main") || document.body).prepend(control);
    const select = control.querySelector("select");
    select.value = detectLanguage();
    languagePicker(select, document.querySelector(".top"));
    const originals = new Map();
    document.querySelectorAll(".top .button, .policy h1, .policy h2, .policy h3, .policy p, .policy li")
      .forEach(block => {
        const node = block.querySelector("a") || block;
        originals.set(node, {source:node.textContent.trim(), children:[...node.childNodes]});
      });

    let renderRevision = 0;
    const render = async () => {
      const revision = ++renderRevision;
      const language = select.value;
      let dictionary = {};
      if (language !== "zh-Hant") {
        try {
          const data = await ensureLocale(language);
          if (revision !== renderRevision) return;
          // Policies are written in Traditional Chinese and English; other languages use English.
          const english = language === "en" ? data : await ensureLocale("en").catch(() => null);
          if (revision !== renderRevision) return;
          dictionary = { ...(english?.policies?.[page] || {}), ...(data?.policies?.[page] || {}) };
        } catch {
          if (revision !== renderRevision) return;
        }
      }
      document.documentElement.lang = language;
      originals.forEach(({source, children}, node) => {
        if (dictionary[source] && dictionary[source] !== source) node.textContent = dictionary[source];
        else node.replaceChildren(...children);
      });
      control.querySelector("span").textContent = APP_LANGUAGE_NAMES[language] || "Language";
      document.title = "lockspace. " + document.querySelector(".policy h1").textContent;
    };

    select.addEventListener("change", () => {
      try { localStorage.setItem(LANGUAGE_KEY, select.value); } catch {}
      void render();
    });
    void render();
  };

  const appOriginalText = new WeakMap();
  const appOriginalAttributes = new WeakMap();
  let activeAppLanguage = detectLanguage();

  function appLanguage() {
    return activeAppLanguage || detectLanguage();
  }

  function appTranslate(source, language = appLanguage()) {
    if (!source || language === "zh-Hant") return source;
    return window.LOCKSPACE_UI_TRANSLATIONS?.[language]?.[source.trim()] || source;
  }

  function translateAppDocument(root = document, language = appLanguage()) {
    document.documentElement.lang = language;
    const walker = document.createTreeWalker(root.body || root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement?.closest("script,style,.notranslate,[data-no-translate]")) continue;
      if (!appOriginalText.has(node)) appOriginalText.set(node, node.nodeValue);
      const source = appOriginalText.get(node);
      const key = source.trim();
      const translated = appTranslate(key, language);
      node.nodeValue = key && translated !== key ? source.replace(key, translated) : source;
    }
    root.querySelectorAll?.("[placeholder], [title], [aria-label]").forEach(element => {
      if (!appOriginalAttributes.has(element)) {
        appOriginalAttributes.set(
          element,
          Object.fromEntries(["placeholder", "title", "aria-label"].map(name => [name, element.getAttribute(name)]))
        );
      }
      Object.entries(appOriginalAttributes.get(element)).forEach(([name, source]) => {
        if (source) element.setAttribute(name, appTranslate(source, language));
      });
    });
  }

  function initAppI18n() {
    if (document.querySelector("[data-global-language]")) return;
    const style = document.createElement("style");
    style.textContent = '.global-language{position:relative;display:flex;align-items:center;justify-content:flex-end;gap:8px;width:min(1120px,calc(100% - 30px));min-height:48px;margin:12px auto 0;padding:6px 8px 6px 10px;border:1px solid #30352f;border-radius:6px;background:#121412;color:#afacba;font:12px/1.4 system-ui}.global-language select{width:auto;min-height:34px;margin:0;padding:5px 30px 5px 8px;border:1px solid #30352f;border-radius:5px;background:#101017;color:#f5f4f7;font:14px system-ui}@media(max-width:560px){.global-language{justify-content:space-between}.global-language select{width:min(210px,60vw)}}';
    document.head.append(style);
    const control = document.createElement("label");
    control.className = "global-language";
    control.dataset.globalLanguage = "";
    control.innerHTML = '<span></span><select aria-label="介面語言" data-no-translate>' +
      APP_OPTIONS.map(([value, label]) => `<option value="${value}">${label}</option>`).join("") +
      "</select>";
    document.body.prepend(control);
    const select = control.querySelector("select");
    select.value = detectLanguage();
    activeAppLanguage = select.value;
    languagePicker(select, document.querySelector(".page-top, .top"));

    let renderRevision = 0;
    const render = async (notify = false) => {
      const revision = ++renderRevision;
      const language = select.value;
      activeAppLanguage = language;
      try { localStorage.setItem(LANGUAGE_KEY, language); } catch {}
      control.querySelector("span").textContent = APP_LANGUAGE_NAMES[language] || "Language";
      if (language !== "zh-Hant") {
        try { await ensureLocale(language); } catch {}
        if (revision !== renderRevision) return;
      }
      translateAppDocument(document, language);
      if (notify) document.dispatchEvent(new CustomEvent("lockspace-language-updated"));
    };

    select.addEventListener("change", () => { void render(true); });
    void render(true);
    new MutationObserver(records => {
      if (records.some(record => record.addedNodes.length)) {
        requestAnimationFrame(() => translateAppDocument(document, activeAppLanguage));
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  window.LockspaceI18n = {
    init: initAppI18n,
    translate: appTranslate,
    translateDocument: translateAppDocument,
    language: appLanguage,
    picker: languagePicker
  };
})();
