(() => {
  const LANGUAGE_KEY = "lockspace-language-v1";
  const APP_OPTIONS = [
    ["zh-Hant", "繁體中文"], ["zh-Hans", "简体中文"], ["en", "English"], ["ja", "日本語"],
    ["ko", "한국어"], ["th", "ไทย"], ["vi", "Tiếng Việt"], ["ms", "Bahasa Malaysia"],
    ["id", "Bahasa Indonesia"], ["de", "Deutsch"], ["nl", "Nederlands"], ["it", "Italiano"],
    ["fr", "Français"], ["eo", "Esperanto"], ["hi", "हिन्दी"], ["bn", "বাংলা"],
    ["ur", "اردو"], ["ar", "العربية"], ["pa", "ਪੰਜਾਬੀ"], ["fil", "Filipino"],
    ["sw", "Kiswahili"], ["ha", "Hausa"], ["pt", "Português"], ["yo", "Yorùbá"],
    ["ig", "Igbo"], ["ln", "Lingála"], ["am", "አማርኛ"], ["ru", "Русский"],
    ["es", "Español"], ["pl", "Polski"], ["uk", "Українська"], ["ro", "Română"],
    ["ht", "Kreyòl ayisyen"], ["jam", "Patois"], ["qu", "Runa Simi"], ["gn", "Avañe'ẽ"],
    ["ay", "Aymar aru"], ["tpi", "Tok Pisin"], ["sm", "Gagana Samoa"], ["fj", "Vakaviti"],
    ["hif", "Fiji Hindi"], ["mi", "Te Reo Māori"]
  ];
  const APP_LANGUAGE_NAMES = {
    "zh-Hant": "語言", "zh-Hans": "语言", en: "Language", ja: "言語", ko: "언어",
    th: "ภาษา", vi: "Ngôn ngữ", ms: "Bahasa", id: "Bahasa", de: "Sprache",
    nl: "Taal", it: "Lingua", fr: "Langue", eo: "Lingvo"
  };

  window.LOCKSPACE_UI_TRANSLATIONS = window.LOCKSPACE_UI_TRANSLATIONS || {};
  const loadedLocales = new Map();

  function detectLanguage() {
    let saved = null;
    try { saved = localStorage.getItem(LANGUAGE_KEY); } catch {}
    const supported = APP_OPTIONS.map(([value]) => value);
    const browser = navigator.language === "zh-TW" || navigator.language === "zh-HK"
      ? "zh-Hant"
      : (navigator.language || "").split("-")[0];
    return supported.includes(saved) ? saved : supported.includes(browser) ? browser : "zh-Hant";
  }

  function ensureLocale(language) {
    if (!language || language === "zh-Hant") return Promise.resolve({});
    if (!loadedLocales.has(language)) {
      const version = document.querySelector('meta[name="application-version"]')?.content || "0.27.2";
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

  window.initPolicyI18n = page => {
    const control = document.createElement("label");
    control.className = "language-control";
    control.innerHTML = '<span>語言</span><select aria-label="介面語言">' +
      APP_OPTIONS.map(([value, label]) => `<option value="${value}">${label}</option>`).join("") +
      "</select>";
    document.body.prepend(control);
    const select = control.querySelector("select");
    select.value = detectLanguage();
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
          dictionary = data?.policies?.[page] || {};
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
    language: appLanguage
  };
})();
