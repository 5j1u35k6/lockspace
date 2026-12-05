// Member site application, moved out of index.html so browsers can cache it separately.
    import { createWriteTracker } from "./confirmed-actions.js?v=6.8.0";
    import { createOnboarding } from "./onboarding.js?v=6.8.0";
    import { readReturnCache, peekReturnCache, writeReturnCache as saveReturnCache, clearReturnCache as dropReturnCache } from "./return-cache.js?v=6.8.0";
    import { DEFAULT_TIME_ZONE, DEFAULT_REMINDER_HOUR, localDate, localHour, minutesUntilMidnight, emptyStreak, recordSubmission, streakStatus } from "./streak.js?v=6.8.0";
    import { badgeFromStreak, badgeMatches, badgeStatus, newBadgeId } from "./badge-streak.js?v=6.8.0";
    import { badgeCopy, formatBadgeDate } from "./badge-copy.js?v=6.8.0";
    import { encodePhoto, listImage } from "./photo-encode.js?v=6.8.0";
    import { selfDeletionRecords, confirmsAccount, accountDeleteText } from "./account-delete.js?v=6.8.0";
    import { newRecoveryCode, formatRecoveryCode, normalizeRecoveryCode, isRecoveryCode, hashRecoveryCode, newStatusId, recoveryText } from "./recovery.js?v=6.8.0";
    import { createPushSettings } from "./push-settings.js?v=6.8.0";
    import { pushSettingsText } from "./push-events.js?v=6.8.0";
    import { POLICY_VERSION, needsConsent, consentCopy } from "./consent-prompt.js?v=6.8.0";
    import { ageRejectText } from "./age-check.js?v=6.8.0";
    import { isPwnedPassword, PWNED_MESSAGE } from "./pwned-password.js?v=6.8.0";
    import { sealReset } from "./reset-seal.js?v=6.8.0";
    import { LOCK_PROOF_REASONS, lockProofCleared, lockProofGate, lockProofText, lockProofSubmission, taipeiDate as lockNoteDate, validLockProofFile } from "./lock-proof.js?v=6.8.0";
    import { createReferralCode, readReferralParam, referralUrl, rememberReferral, storedReferral, forgetReferral, referralSummary, referralCopy } from "./referral.js?v=6.8.0";
    import { initializeApp, readMemberProfile } from "./vendor/firebase-12.3.0.min.js?v=5";
    import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "./vendor/firebase-12.3.0.min.js?v=5";
    import { getFirestore, collection, doc, getDoc, getDocs, setDoc, writeBatch, addDoc, deleteDoc, query, where, orderBy, limit, startAfter, serverTimestamp } from "./vendor/firebase-12.3.0.min.js?v=5";

    const LANGUAGE_KEY = "lockspace-language-v1";
    function detectInterfaceLanguage(saved, tags, supported) {
      if (supported.includes(saved)) return saved;
      const list = (tags || []).filter(Boolean).map(tag => String(tag).replace("_", "-"));
      const first = value => value.split("-")[0].toLowerCase();
      // Most members use Traditional Chinese: any Chinese or Taiwan/Hong Kong/Macau locale on the device wins.
      if (list.some(tag => first(tag) === "zh" || /-(tw|hk|mo)$/i.test(tag) || /-hant/i.test(tag))) return "zh-Hant";
      for (const tag of list) {
        const code = first(tag) === "tl" ? "fil" : first(tag);
        if (supported.includes(code)) return code;
      }
      return "zh-Hant";
    }
    // end language detection
    const TRANSLATIONS = {};
    // Built-in dictionaries live in inline-translations.js and are fetched only for non-Traditional-Chinese members.
    let inlineTranslationsLoad = null;
    function ensureInlineTranslations() {
      if (!inlineTranslationsLoad) {
        inlineTranslationsLoad = new Promise((resolve, reject) => {
          const script = document.createElement("script");
          const version = document.querySelector('meta[name="translations-version"]')?.content || document.querySelector('meta[name="application-version"]')?.content || "";
          script.src = `inline-translations.js?v=${encodeURIComponent(version)}`;
          script.onload = () => { Object.assign(TRANSLATIONS, window.LOCKSPACE_INLINE_TRANSLATIONS || {}); resolve(); };
          script.onerror = () => { script.remove(); inlineTranslationsLoad = null; reject(new Error("inline-translations-load-failed")); };
          document.head.append(script);
        });
      }
      return inlineTranslationsLoad;
    }
    // Only download the language the member actually uses.
    const languageLoads = new Map();
    function ensureLanguage(language) {
      if (language === "zh-Hant") return Promise.resolve();
      if (!languageLoads.has(language)) {
        languageLoads.set(language, (async () => {
          const localeVersion = (typeof document !== "undefined" && (document.querySelector('meta[name="translations-version"]') || document.querySelector('meta[name="application-version"]'))?.content) || "0.27.2";
          const response = await fetch(`locales/${encodeURIComponent(language)}.json?v=${encodeURIComponent(localeVersion)}`, { signal: AbortSignal.timeout(10000) });
          if (!response.ok) throw new Error("language-load-failed");
          const data = await response.json();
          const reviewed = Object.fromEntries(Object.entries(TRANSLATIONS[language] || {}).filter(([source, translated]) => source !== translated));
          TRANSLATIONS[language] = { ...data.ui, ...reviewed, ...(language === "en" ? {} : data.tasks) };
        })().catch(error => { languageLoads.delete(language); throw error; }));
      }
      return languageLoads.get(language);
    }
    // end language loader
    const originalAttributes = new WeakMap();
    const originalText = new WeakMap();
    let translatingPage = false;
    function translatePage() {
      if (translatingPage) return;
      if (document.documentElement.lang === "zh-Hant" && document.getElementById("languageSelect")?.value === "zh-Hant") return;
      translatingPage = true;
      const language = document.getElementById("languageSelect")?.value || "zh-Hant";
      const dictionary = language === "zh-Hant" ? {} : (TRANSLATIONS[language] || {});
      const translateString = source => {
        if (!source || language === "zh-Hant") return source;
        const key = source.trim();
        if (dictionary[key]) return source.replace(key, dictionary[key]);
        const translated = Object.keys(dictionary)
          .filter(part => part.length > 1 && source.includes(part))
          .sort((a, b) => b.length - a.length)
          .reduce((value, part) => value.split(part).join(dictionary[part]), source);
        return ["zh-Hant", "zh-Hans", "ja"].includes(language)
          ? translated
          : translated.replaceAll("，", ", ").replaceAll("。", ".").replaceAll("：", ": ");
      };
      document.documentElement.lang = language;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement?.closest("script, style, .notranslate, [data-no-translate]")) continue;
        if (!originalText.has(node)) originalText.set(node, node.nodeValue);
        node.nodeValue = translateString(originalText.get(node));
      }
      document.querySelectorAll("[placeholder], [title], [aria-label]").forEach(element => {
        if (!originalAttributes.has(element)) {
          originalAttributes.set(element, Object.fromEntries(["placeholder", "title", "aria-label"].map(name => [name, element.getAttribute(name)])));
        }
        const originals = originalAttributes.get(element);
        Object.entries(originals).forEach(([name, source]) => {
          if (source) element.setAttribute(name, translateString(source));
        });
      });
      const visiblePage = [...document.querySelectorAll("body > main")].find(page => !page.classList.contains("hidden"))?.id || "authPage";
      const pageNames = { authPage:"Member access", registrationPage:"Profile", dashboardPage:"Member home", taskPage:"Verification task", bootPage:"Loading" };
      const localizedPageNames = {
        "zh-Hant":{authPage:"會員登入",registrationPage:"會員資料",dashboardPage:"會員首頁",taskPage:"驗證任務",bootPage:"載入中"},
        ja:{authPage:"会員ログイン",registrationPage:"会員プロフィール",dashboardPage:"会員ホーム",taskPage:"認証タスク",bootPage:"読み込み中"},
        ko:{authPage:"회원 로그인",registrationPage:"회원 프로필",dashboardPage:"회원 홈",taskPage:"인증 과제",bootPage:"불러오는 중"},
        vi:{authPage:"Đăng nhập thành viên",registrationPage:"Hồ sơ thành viên",dashboardPage:"Trang thành viên",taskPage:"Nhiệm vụ xác minh",bootPage:"Đang tải"},
        ms:{authPage:"Log masuk ahli",registrationPage:"Profil ahli",dashboardPage:"Halaman ahli",taskPage:"Tugasan pengesahan",bootPage:"Memuatkan"},
        fil:{authPage:"Pag-login ng miyembro",registrationPage:"Profile ng miyembro",dashboardPage:"Home ng miyembro",taskPage:"Verification task",bootPage:"Naglo-load"},
      };
      document.title = `lockspace. ${localizedPageNames[language]?.[visiblePage] || pageNames[visiblePage] || "Member access"}`;
      translatingPage = false;
    }
    function setupLanguage() {
      const selector = document.getElementById("languageSelect");
      const dialog = document.getElementById("languageDialog");
      const openLanguageDialog = () => {
        document.querySelectorAll(".language-option").forEach(option => option.classList.toggle("active", option.dataset.language === selector.value));
        dialog.showModal();
      };
      let saved = null;
      try { saved = localStorage.getItem(LANGUAGE_KEY); } catch {}
      const supported = [...selector.options].map(option => option.value);
      selector.value = detectInterfaceLanguage(saved, navigator.languages?.length ? navigator.languages : [navigator.language], supported);
      let languageRevision = 0;
      const applySelectedLanguage = async () => {
        const revision = ++languageRevision;
        const selected = selector.value;
        try {
          if (selected !== "zh-Hant") await ensureInlineTranslations();
          await ensureLanguage(selected);
          if (revision !== languageRevision) return;
          localStorage.setItem(LANGUAGE_KEY, selected);
          translatePage();
          if (state.member) renderFeed();
        } catch (error) {
          if (revision !== languageRevision) return;
          console.warn("Language could not be loaded.", error);
          selector.value = document.documentElement.lang || "zh-Hant";
          alert("語言暫時無法載入，請檢查網路後再試。");
        }
      };
      selector.addEventListener("change", applySelectedLanguage);
      document.getElementById("authLanguageButton").addEventListener("click", openLanguageDialog);
      document.getElementById("dashboardLanguageButton").addEventListener("click", openLanguageDialog);
      document.getElementById("closeLanguageDialog").addEventListener("click", () => dialog.close());
      document.querySelectorAll(".language-option").forEach(option => option.addEventListener("click", () => {
        selector.value = option.dataset.language;
        selector.dispatchEvent(new Event("change"));
        dialog.close();
      }));
      dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
      void applySelectedLanguage();
      let translationFrame = 0;
      new MutationObserver(records => {
        if (!translatingPage && !translationFrame && records.some(record => record.addedNodes.length)) {
          translationFrame = requestAnimationFrame(() => { translationFrame = 0; translatePage(); });
        }
      }).observe(document.body, { childList: true, subtree: true });
    }

    const APP_VERSION = "6.8.0";
    const RELEASE_NOTES = [
      { version:"6.8.0", date:"2026-12-05", changes:["新增「修改密碼」，改完立即生效。", "已在其他裝置開推播就不再重複詢問。"] },
      { version:"6.7.3", date:"2026-12-05", changes:["重設密碼不符規則時，會在欄位旁直接提醒。"] },
      { version:"6.7.2", date:"2026-12-05", changes:["用救援碼重設密碼時，資料改為加密傳送。"] },
      { version:"6.7.1", date:"2026-12-05", changes:["持鑰者密碼規則與會員一致，並改善讀取速度。"] },
      { version:"6.7.0", date:"2026-12-05", changes:["設定密碼時會提醒避開已外洩的密碼。"] },
      { version:"6.6.1", date:"2026-12-05", changes:["修正政策頁在手機上的「回到平台」按鈕被切掉。"] },
      { version:"6.6.0", date:"2026-12-04", changes:["舊會員補勾個資同意；審核改為 3 個工作天內"] },
      { version:"6.5.0", date:"2026-12-04", changes:["更新隱私權與服務條款，新增 Cookie 與退款政策"] },
      { version:"6.4.5", date:"2026-12-04", changes:["點子卡改用線條圖示，後台按鈕直達後台 App"] },
      { version:"6.4.4", date:"2026-12-04", changes:["每日提醒準時在晚上 9:00 送出"] },
      { version:"6.4.3", date:"2026-12-04", changes:["重新開啟推播後不再重複收到當天提醒"] },
      { version:"6.4.2", date:"2026-12-03", changes:["晚上 9 點提醒推播準時送達"] },
      { version:"6.4.1", date:"2026-12-03", changes:["修正分享到 X 時預覽圖仍顯示舊的中文版，現在會顯示英文版。"] },
      { version:"6.4.0", date:"2026-12-03", changes:["後台可刪除會員的驗證紀錄並批次清理"] },
      { version:"6.3.0", date:"2026-12-03", changes:["持鑰者可編輯任務，雙方可刪除已結束的任務"] },
      { version:"6.2.0", date:"2026-12-03", changes:["可撤回自己的檢舉、刪除收到的回饋回覆"] },
      { version:"6.1.0", date:"2026-12-03", changes:["可編輯、刪除自己的提案與驗證，投票可改選"] },
      { version:"6.0.3", date:"2026-12-03", changes:["頁面最底下的文字不再被功能列擋住"] },
      { version:"6.0.2", date:"2026-12-03", changes:["首頁倒數改成即時跑秒的計時器"] },
      { version:"6.0.1", date:"2026-12-03", changes:["App 與推播圖示換成 Lockspace logo"] },
      { version:"6.0.0", date:"2026-12-03", changes:["生日查驗未通過時，會顯示原因。"] },
      { version:"5.1.1", date:"2026-12-03", changes:["任務頁可直接切換方式，持鑰者頁加入功能列"] },
      { version:"5.1.0", date:"2026-12-03", changes:["看你的照片被驗證幾次、4 週紀錄、社群數字"] },
      { version:"5.0.0", date:"2026-12-03", changes:["首頁改版：底部功能列、快速驗證、待我驗證優先"] },
      { version:"4.12.0", date:"2026-12-03", changes:["每日驗證可自選驗證碼或指定地點，兩種都能做。"] },
      { version:"4.11.0", date:"2026-12-03", changes:["日期與篩選改用底部選單，補齊各語言翻譯。"] },
      { version:"4.10.0", date:"2026-12-03", changes:["彈出視窗可往下滑關閉，選照片會顯示預覽。"] },
      { version:"4.9.7", date:"2026-12-03", changes:["所有彈出視窗與各頁介面統一，手機上更好點。"] },
      { version:"4.9.6", date:"2026-12-03", changes:["每天檢查回饋與錯誤，更新不中斷服務。"] },
      { version:"4.9.5", date:"2026-12-03", changes:["App 出錯時會自動回報，問題修得更快。"] },
      { version:"4.9.4", date:"2026-12-02", changes:["配戴證明上傳頁提醒更清楚，被退回會說明原因。"] },
      { version:"4.9.3", date:"2026-12-02", changes:["修正 Android 安裝後台 App 時讀到舊設定。"] },
      { version:"4.9.2", date:"2026-12-02", changes:["修正首頁兩張大卡片超出螢幕底部。"] },
      { version:"4.9.1", date:"2026-12-02", changes:["修正安裝後台時會蓋掉會員 App。"] },
      { version:"4.9.0", date:"2026-12-02", changes:["年齡查驗與驗證照片的審核更快完成。"] },
      { version:"4.8.0", date:"2026-12-02", changes:["註冊需上傳配戴證明（附當天日期紙條）。","管理員可請現有會員補傳配戴證明。"] },
      { version:"4.7.1", date:"2026-12-02", changes:["會員資料不再需要填寫鎖具細節。"] },
      { version:"4.7.0", date:"2026-12-02", changes:["手機改從主畫面開啟，並可開啟推播通知。"] },
      { version:"4.6.6", date:"2026-12-02", changes:["彈出視窗滑動時，背景不再跟著捲動。"] },
      { version:"4.6.5", date:"2026-12-02", changes:["推播通知設定改成開關卡片：每種通知都有圖示和說明，一眼看懂什麼時候會收到。"] },
      { version:"4.6.4", date:"2026-12-02", changes:["推播設定集中到「我的帳號 → 推播通知」，持鑰者頁面不再另外顯示。"] },
      { version:"4.6.3", date:"2026-12-02", changes:["「我的帳號」選單裡的「推播通知」補上圖示。"] },
      { version:"4.6.2", date:"2026-12-02", changes:["修正重新整理後首頁兩張大卡片偶爾超出畫面底部"] },
      { version:"4.6.1", date:"2026-12-02", changes:["修正推播通知的小圖示又變成方塊的問題：打開網站時會自動更新推播設定。"] },
      { version:"4.6.0", date:"2026-12-02", changes:["所有推播（每日提醒、活動通知、官方公告）都會依你在網站選擇的語言顯示；切換語言後，推播也會跟著改。"] },
      { version:"4.5.0", date:"2026-12-02", changes:["新增活動推播：配戴者上傳驗證、持鑰者接受邀請或指派任務、任務審核結果、檢舉處理進度、年齡查驗結果，都會在約 5 分鐘內推播通知。可在「我的帳號 → 推播通知」選擇要收到哪些通知。"] },
      { version:"4.4.1", date:"2026-12-02", changes:["持鑰者專用帳號的持鑰者頁面不再顯示「回首頁」，避免點了之後閃過年齡警告又跳回原頁。"] },
      { version:"4.4.0", date:"2026-12-02", changes:["「我的帳號」新增「刪除帳號」：輸入帳號名稱和密碼確認後，就能自己永久刪除帳號與所有資料，帳號名稱約 5 分鐘內釋出。"] },
      { version:"4.3.0", date:"2026-12-02", changes:["只當持鑰者、不配戴貞操鎖的人，可以直接建立持鑰者帳號，不用填身體與貞操鎖資料（仍需通過 18 歲生日查驗）。"] },
      { version:"4.2.8", date:"2026-12-02", changes:["打開網頁時直接顯示你上次的首頁，不再先出現空白畫面。"] },
      { version:"4.2.7", date:"2026-12-02", changes:["徹底修正打開網頁時閃過「年齡驗證未通過」畫面的問題。","打開首頁時，連續天數與提醒通知會直接出現，不再晚一步跳出來。"] },
      { version:"4.2.6", date:"2026-12-02", changes:["修正打開網頁時會先閃過「年齡驗證未通過」畫面，之後才出現你真正首頁的問題。"] },
      { version:"4.2.5", date:"2026-12-02", changes:["「我的帳號」選單的「關閉推播提醒」換成關閉鈴鐺圖示，「救援碼」換成鑰匙找回圖示"] },
      { version:"4.2.4", date:"2026-12-02", changes:["首頁上方的連續紀錄與推播通知加大，兩張大卡片縮小一些，仍填滿整個畫面"] },
      { version:"4.2.3", date:"2026-12-02", changes:["首頁的連續紀錄改成一行細條，兩張大卡片重新填滿整個畫面","「關閉推播提醒」移到「我的帳號」選單"] },
      { version:"4.2.2", date:"2026-12-02", changes:["移除推播通知右側出現的灰色「L」圓圈。"] },
      { version:"4.2.1", date:"2026-12-02", changes:["推播通知改用 Lockspace 鎖頭小圖示，並移除右側的大圖。"] },
      { version:"4.2.0", date:"2026-12-01", changes:["開啟推播提醒後，也會收到 Lockspace 偶爾發出的重要公告。"] },
      { version:"4.1.2", date:"2026-12-01", changes:["修正「年齡驗證未通過」提示中的「重新上傳證件照片」按鈕文字看不見的問題。"] },
      { version:"4.1.1", date:"2026-12-01", changes:["官方 X（@LockspaceTW）每日貼文改為英文，分享到 X 時的預覽圖也改成英文版。"] },
      { version:"4.1.0", date:"2026-12-01", changes:["註冊時輸入帳號就會馬上告訴你能不能用，已被註冊的帳號不用填完全部資料才發現。"] },
      { version:"4.0.2", date:"2026-12-01", changes:["修正電腦上滑鼠移到「抽選今日驗證」方塊時背景變黑、字看不清楚的問題。"] },
      { version:"4.0.1", date:"2026-12-01", changes:["版本號依新規則重新編排：第一次發布是 v1.0.0，重大改版加主版本號，新功能加次版本號，修正與微調加修訂號。原本的 v0.40.0 現在是 v4.0.0，之前每一版的新號碼都列在下方。"] },
      { version:"4.0.0", date:"2026-12-01", changes:["登入後的首頁改成一個手機畫面就看完：最上方是最需要處理的提醒（例如設定救援碼、開啟推播），接著是連續紀錄，下方兩個大方塊直接抽選任務或提出任務；任務方塊會顯示今天剩下的時間與完成狀態，背景加上淡淡的流動光暈。"] },
      { version:"3.1.0", date:"2026-12-01", changes:["新手引導改成直接在畫面上帶你操作：畫面變暗、真正的按鈕會亮起來並附上簡短說明，點亮起的按鈕或「下一步」就能繼續。可隨時從「我的帳號」→「新手引導」重看。"] },
      { version:"3.0.1", date:"2026-12-01", changes:["「我的帳號」選單改成一排兩個的圖示按鈕，更好找也更好點。"] },
      { version:"3.0.0", date:"2026-12-01", changes:["年齡驗證通過後才能查看與上傳驗證照片、查看會員資料和投票；審核中會顯示目前狀態。","出生日期改為只有你本人和管理員看得到。","新增「救援碼」：在「我的帳號」設定後，忘記密碼可以在登入頁自己重設。","加到主畫面時會顯示清楚的 Lockspace 圖示，頁面載入也更快。"] },
      { version:"2.7.0", date:"2026-11-30", changes:["新增「邀請好友」：在「我的帳號」取得專屬邀請連結，朋友透過連結註冊並通過查驗後會計入你的邀請紀錄。"] },
      { version:"2.6.4", date:"2026-11-30", changes:["持鑰者頁與驗證徽章頁補齊 7 種語言（日、韓、越、馬來、菲律賓文）。"] },
      { version:"2.6.3", date:"2026-11-30", changes:["整理程式碼：移除沒有在使用的舊版程式（不影響任何功能）。"] },
      { version:"2.6.2", date:"2026-11-30", changes:["連續天數統一：公開徽章直接顯示首頁的連續紀錄，兩邊不會再出現不同的數字。"] },
      { version:"2.6.1", date:"2026-11-30", changes:["照片改為「預覽圖＋原圖」分開存放：動態只載入小張預覽，點照片才讀原圖，滑動態更快、也更省免費額度。"] },
      { version:"2.6.0", date:"2026-11-30", changes:["持鑰者帳號也要通過年滿 18 歲的生日查驗（證件照片＋管理員審核，審核後照片立即刪除），通過前無法接受邀請或查看配戴者紀錄。"] },
      { version:"2.5.1", date:"2026-11-30", changes:["按鈕點下立即有反應：投票、開啟今日任務、驗證徽章與持鑰任務會先顯示結果，再在背景完成儲存。","減少每次操作的連線次數，並避免每次更新都重新解碼動態裡的照片，手機上更順。"] },
      { version:"2.5.0", date:"2026-11-30", changes:["首頁新增連續紀錄，今天尚未提交時會提醒你連續紀錄即將中斷。","每日任務固定以台北時間（UTC+8）午夜換日，無法再提交過去或未來的日期。"] },
      { version:"2.4.0", date:"2026-11-30", changes:["註冊改成分頁填寫並顯示進度條，一次只填一個部分。","身高、體重與鎖具資料改為必填。","證件照片在查驗完成後立即刪除，只保留查驗結果。"] },
      { version:"2.3.1", date:"2026-11-30", changes:["註冊與儲存會即時顯示進度，減少送出後的等待。"] },
      { version:"2.3.0", date:"2026-11-30", changes:["每日新抽選改為隨機驗證碼或指定地點的鎖具外觀照片。"] },
      { version:"2.2.3", date:"2026-11-30", changes:["簡化註冊與會員資料編輯，改善照片選取與當日完成狀態。"] },
      { version: "2.2.2", date: "2026-11-29", changes: ["重新整理後可直接操作首頁，點開頭像會先看到會員名稱。"] },
      { version: "2.2.1", date: "2026-11-29", changes: ["重新開啟驗證紀錄時先呈現上次結果摘要，再於背景更新最新驗證資料。", "檢舉可選擇原因並補充說明，協助管理員更清楚了解狀況。"] },
      { version: "2.0.5", date: "2026-11-27", changes: ["註冊與會員資料的選項統一使用平台內建選單。"] },
      { version: "2.0.4", date: "2026-11-27", changes: ["手機註冊短欄位改為兩欄，減少留白與捲動。", "選單排列更緊湊，保留容易點選的大小。"] },
      { version: "2.0.3", date: "2026-11-27", changes: ["再次開啟時先顯示最近內容，再於背景更新。", "登出會清除這台裝置的最近紀錄。"] },
      { version: "2.0.2", date: "2026-11-27", changes: ["加入前即可閱讀玩法，首次註冊與回訪登入各有清楚入口。", "照片先顯示、驗證結果接著載入；返回首頁保留已讀動態。", "連線逾時可以重試，短暫斷線不會自動登出。"] },
      { version: "2.0.1", date: "2026-11-27", changes: ["手機介面更精簡，今日任務與提案更好找。", "語言按需載入，動態每批載入 5 筆，減少等待與流量。"] },
      { version: "2.0.0", date: "2026-11-03", changes: ["重新設計登入入口與會員首頁，讓每日任務、任務提案與最新驗證動態更容易找到。", "加入更清楚的功能亮點與加入引導，新會員可以更快了解 Lockspace 的玩法。", "繁體中文介面改用台灣常用詞彙，並統一會員可見的操作文字。"] },
      { version: "1.11.0", date: "2026-10-31", changes: ["後台補上會員證件查驗操作，可通過、退回補件或改回待查驗。", "儲存時核對會員與照片版本，並同步更新列表與統計。"] },
      { version: "1.10.0", date: "2026-10-31", changes: ["驗證紀錄改為每次讀取 10 筆，並新增已載入紀錄篩選。", "會員可查看自己的提案狀態與回饋歷史。", "後台新增管理待辦摘要與三區搜尋篩選，未變更回覆不再重送通知。", "修正重新整理覆蓋剛完成驗證的情境，登出時清除私密彈窗。"] },
      { version: "1.9.0", date: "2026-10-30", changes: ["後台新增會員搜尋、查驗狀態篩選與手機卡片介面。", "會員紀錄與管理區塊新增載入狀態、錯誤提示與重試。", "回饋送出與列表更新分開處理；註冊失敗保留資料並可繼續完成。"] },
      { version: "1.8.0", date: "2026-10-30", changes: ["繁體中文登入入口新增平台介紹、註冊捷徑與常見問題。", "手機優先呈現會員登入與註冊表單，並加入官方 X 入口。"] },
      { version: "1.7.0", date: "2026-09-26", changes: ["語言選擇列改為頁面內工具列，桌面與手機皆不再遮住操作按鈕。", "參考中華航空國際網站的語言選擇，新增馬來文、德文、荷蘭文、義大利文與法文。", "新增語言已涵蓋首頁、任務、通知、回饋、後台、隱私權政策與使用條款。"] },
      { version: "1.6.2", date: "2026-09-26", changes: ["修正版本更新通知在非中文介面仍顯示繁體中文。", "版本紀錄改為依目前語言逐條取得譯文，並在缺漏時顯示本地化提示。", "補齊 v0.17.1 版本說明的九種語言翻譯。"] },
      { version: "1.6.1", date: "2026-09-25", changes: ["修正手機版語言選擇列遮住會員首頁品牌與操作按鈕。", "窄螢幕下語言列改為正常頁面流，桌面版仍維持右上角固定顯示。", "同步調整登入與註冊畫面的可視高度，避免語言列造成多餘空白。"] },
      { version: "1.6.0", date: "2026-09-25", changes: ["建立全站共用語言核心，首頁、問題回饋、通知、政策與管理頁共用相同語言偏好。", "補齊問題回饋、通知、管理狀態與版本紀錄等動態介面的九種語言翻譯。", "語言選擇跨頁保存，並採用國際網站常見的固定全站語言入口。"] },
      { version: "1.5.1", date: "2026-09-25", changes: ["移除非英文介面的英文回退機制，避免日文、韓文等頁面混入英文。", "補齊各語言缺少的靜態介面、選項、日期與短字串翻譯。", "新增逐語言 DOM 掃描驗證，非漢字語言不再殘留中文。"] },
      { version: "1.5.0", date: "2026-09-25", changes: ["補齊程序生成任務在九種介面語言中的完整內容翻譯，不再以英文替代韓文、泰文、越南文、印尼文或世界語。", "隱私權政策與平台使用條款加入全文語言切換，並與主站共用語言偏好。", "政策翻譯以靜態檔案隨網站發布，切換語言時不會把會員瀏覽內容送往外部翻譯服務。"] },
      { version: "1.4.2", date: "2026-09-25", changes: ["補齊九種語言的主要前端操作、會員、任務與警語用詞。", "動態組合文字改用句中片段翻譯，程序生成任務不再殘留中文。", "瀏覽器分頁標題會依目前畫面與所選語言更新。"] },
      { version: "1.4.1", date: "2026-09-25", changes: ["補齊登入、註冊、會員首頁、任務、通知、驗證紀錄、彈窗、日期與錯誤訊息的前端翻譯。", "非中文介面未提供個別譯文時改用完整英文翻譯，不再殘留難以理解的中文。", "語言切換同步套用提示文字、無障礙標籤與動態產生內容。"] },
      { version: "1.4.0", date: "2026-09-25", changes: ["重新整理會員資料與公開檔案，依個人概況、鎖具與配戴、尺寸與合身分組。", "新增鎖具類型、型號、環型、固定方式、環籠間距、合身狀態、配戴頻率、經驗與持鑰狀態。", "擴充可核對官方來源的貞操鎖品牌，並加入繁中、簡中、英文、日文、韓文、泰文、越南文、印尼文與世界語介面。"] },
      { version: "1.3.7", date: "2026-09-25", changes: ["修正管理與回饋頁的載入失敗狀態，避免畫面無回應。", "補齊管理員刪除會員時的私人偏好、每日任務與任務提案清理。", "同步各頁版本資訊並加強 Firestore 寫入資料限制。"] },
      { version: "1.3.6", date: "2026-09-25", changes: ["修正 iOS Safari 與 Edge 的自訂下拉選單寬度、文字排列及無法點選問題。"] },
      { version: "1.3.5", date: "2026-09-25", changes: ["恢復每個瀏覽器工作階段首次進站的限制級內容警語。", "擴充隱私權政策、平台使用須知、社群規範與分級懲處制度。"] },
      { version: "1.3.4", date: "2026-09-25", changes: ["驗證紀錄重新顯示任務類型、任務碼與任務說明，並相容缺少新版任務欄位的舊投稿。"] },
      { version: "1.3.3", date: "2026-09-24", changes: ["重新編排註冊與會員資料表單，相關欄位改為同列呈現。", "未配戴時身體尺寸移至貞操鎖資料下方。"] },
      { version: "1.3.2", date: "2026-09-24", changes: ["修正日期選擇器初始化順序造成整個登入程式停止執行的問題。"] },
      { version: "1.3.1", date: "2026-09-24", changes: ["修正登入後可能持續停在「正在確認登入狀態」的問題。", "首頁附屬資料讀取失敗或逾時時，仍可正常進入會員首頁。"] },
      { version: "1.3.0", date: "2026-09-24", changes: ["指定動作改為程序式組合生成，只產生可由單張照片確認的姿勢與穿著條件。",  "貞操鎖資料新增上鎖日期與預計開鎖日期；預計開鎖日期可設為無期限。"] },
      { version: "1.2.4", date: "2026-09-24", changes: ["依 93 則人工審核註解重整指定動作：替換 91 條無挑戰、重複、難以達成或分類不吻合的任務，並保留 180 條總數。", "所有指定動作現在都明確標示服裝要求：下半身裸露、上半身裸露（下身仍需讓鎖具可見）或全裸。", "驗證任務頁新增 18+、自願參與、私密安全空間與可隨時停止的警語。", "服從感任務改以計時、順序、姿勢轉換與明確流程增加差異與挑戰。"] },
      { version: "1.2.3", date: "2026-09-24", changes: ["瀏覽器分頁標題現在會依所在頁面顯示，例如「lockspace. 會員首頁」、「lockspace. 驗證任務」與「lockspace. 問題回饋」。", "同步整理管理後台、隱私權政策與使用條款等頁面的分頁名稱。"] },
      { version: "1.2.2", date: "2026-09-24", changes: ["將內建指定動作素材池擴充至 180 條，涵蓋站姿、跪姿、地面姿勢、鏡子等不同類型。", "每條指定動作改為更清楚的姿勢與拍攝說明，並以私人空間、鎖具外觀清楚可辨識為主要原則。", "排除公共暴露、危險束縛與影響呼吸等高風險任務。"] },
      { version: "1.2.1", date: "2026-09-24", changes: ["修正每日任務首次載入權限，避免新的一天無法建立任務。", "每日任務明確改為「驗證任務碼、指定動作、使用者提供」三種類型擇一；指定動作不再混入任務碼紙條要求。", "將「提供任務想法」移到登入後首頁，並擴充指定動作素材。", "修正已建立的舊指定動作仍顯示任務碼紙條文字。"] },
      { version: "1.2.0", date: "2026-09-24", changes: ["每日任務改為每位會員獨立抽選驗證任務碼、指定動作或使用者提供任務。", "新增大量指定動作素材，以及會員任務提案與後台審核。", "個人資料欄位「陰莖周長」更名為「陰莖粗度」。"] },
      { version: "1.1.0", date: "2026-09-24", changes: ["新增登入後功能列通知中心與未讀提示。", "新增版本更新紀錄及版本編號規則說明。", "問題回饋頁的回首頁移至左上角。"] },
      { version: "1.0.0", date: "2026-09-24", changes: ["任務發布者頭像可開啟公開會員資料。", "改善登入狀態判定，避免登入頁與首頁反覆跳轉。", "新增管理員回覆、會員通知、隱私權政策及使用條款。"] }
    ];

    const INTERNAL_RELEASE_PATTERNS = [
      /^後台/, /^儲存時核對/, /管理待辦/, /管理區塊/, /管理員刪除會員/,
      /管理與回饋頁/, /Firestore/, /後台新增/, /管理後台/
    ];
    // Members see only the latest few releases, each a short line (tests/version.test.mjs keeps them short).
    const RELEASES_SHOWN = 5;
    const PUBLIC_RELEASE_NOTES = RELEASE_NOTES
      .map(release => ({ ...release, changes: release.changes.filter(change => !INTERNAL_RELEASE_PATTERNS.some(pattern => pattern.test(change))) }))
      .filter(release => release.changes.length);

    const firebaseConfig = {
      apiKey: "AIzaSyCaM21hcPsRHxJ-YdIzWpjPu0aneRPPvOI",
      authDomain: "lockspace-19edc.firebaseapp.com",
      projectId: "lockspace-19edc",
      storageBucket: "lockspace-19edc.firebasestorage.app",
      messagingSenderId: "726438557640",
      appId: "1:726438557640:web:d0e51ec0280cd1066e32fd"
    };
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);
    // Saving the return cache serializes photos (up to ~2 MB); never do it inside a tap.
    let returnCacheTimer = 0, returnCacheArgs = null;
    function writeReturnCache(member, posts, reviews) {
      returnCacheArgs = [member, posts, reviews];
      if (returnCacheTimer) return;
      const run = () => { returnCacheTimer = 0; const args = returnCacheArgs; returnCacheArgs = null; if (args && state.member?.uid === args[0]?.uid) saveReturnCache(...args); };
      returnCacheTimer = window.requestIdleCallback ? requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 1500);
    }
    function clearReturnCache() {
      if (returnCacheTimer) (window.cancelIdleCallback && window.requestIdleCallback ? cancelIdleCallback : clearTimeout)(returnCacheTimer);
      returnCacheTimer = 0; returnCacheArgs = null;
      dropReturnCache();
    }
    const state = {
      member: null,
      pendingCredentials: null,
      registrationSaving: null,
      registrationDraftUid: null,
      authNotice: "",
      previewUrl: "",
      posts: [],
      reviews: [],
      reviewSummaryCache: new Map(),
      members: new Map(),
      feedback: [],
      dailyTask: null,
      dailyTasks: new Map(),
      taskKind: "code",
      clock: null
    };

    const CODE_TASK = { type: "驗證任務碼", instruction: "將今日隨機任務碼寫在紙條上，與鎖具外觀同框拍照。" };
    // v4.12.0: members choose the day's verification instead of drawing one. The two kinds are independent: each has its
    // own task and submission (code keeps the plain {uid}_{date} id, the location task adds "_place"), and either counts for the streak.
    const TASK_KINDS = { code: { suffix: "", type: "驗證任務碼" }, place: { suffix: "_place", type: "鎖具外觀" } };
    function taskKey(uid, date, kind = "code") {
      return `${uid}_${date}${TASK_KINDS[kind]?.suffix || ""}`;
    }
    const PHOTO_LOCATIONS = [
      "自家樓梯間",
      "私人半戶外露台",
      "自家陽台",
      "私人庭院",
      "室內窗邊",
      "自家房間桌面"
    ];

    function generateLockPhotoTask() {
      const values = new Uint32Array(1);
      crypto.getRandomValues(values);
      const location = PHOTO_LOCATIONS[values[0] % PHOTO_LOCATIONS.length];
      return {
        type: "鎖具外觀",
        instruction: `指定地點：${location}。以鎖具本身為主拍攝一張照片，帶入少量背景呈現地點，讓鎖具外觀清楚可辨識。僅限有使用權、無旁人可見的私密空間；照片只包含鎖具與背景。`
      };
    }

    const bootPage = document.getElementById("bootPage");
    const authPage = document.getElementById("authPage");
    const registrationPage = document.getElementById("registrationPage");
    const dashboardPage = document.getElementById("dashboardPage");
    const taskPage = document.getElementById("taskPage");
    const loginForm = document.getElementById("loginForm");
    const quickSignupForm = document.getElementById("quickSignupForm");
    const profileForm = document.getElementById("profileForm");
    const loginTab = document.getElementById("loginTab");
    const signupTab = document.getElementById("signupTab");
    const AGE_GATE_SESSION_KEY = "lockspace-adult-confirmed-v1";
    const adultCutoff = new Date();
    adultCutoff.setFullYear(adultCutoff.getFullYear() - 18);
    let calendarYear = adultCutoff.getFullYear();
    let calendarMonth = adultCutoff.getMonth();
    const PROFILE_DATE_FIELDS = {
      birthDate: { buttonId: "birthDateButton", placeholder: "選擇出生日期" },
      lockDate: { buttonId: "lockDateButton", placeholder: "選擇上鎖日期" },
      expectedUnlockDate: { buttonId: "expectedUnlockDateButton", placeholder: "選擇預計開鎖日期" }
    };

    setupLanguage();
    const accountMenu = document.querySelector(".account-menu");
    accountMenu.addEventListener("click", event => {
      if (event.target.closest("button, a")) accountMenu.open = false;
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && accountMenu.open) {
        accountMenu.open = false;
        document.getElementById("tabMe").focus();
      }
    });
    document.addEventListener("click", event => {
      if (!accountMenu.contains(event.target) && !event.target.closest("#tabMe")) accountMenu.open = false;
    });
    // Bottom tab bar (v5.0.0): 首頁, 驗證 (quick review), ＋ (today's task), 持鑰者, 我的 (the account sheet).
    const homeTabs = document.getElementById("homeTabs");
    function markHomeTab() {
      const active = accountMenu.open ? "me" : quickReviewDialog.open ? "verify" : "home";
      homeTabs.querySelectorAll("[data-home-tab]").forEach(tab => tab.classList.toggle("active", tab.dataset.homeTab === active));
    }
    accountMenu.addEventListener("toggle", markHomeTab);
    homeTabs.addEventListener("click", event => {
      const tab = event.target.closest("button[data-home-tab]");
      if (!tab) return;
      const name = tab.dataset.homeTab;
      if (name === "me") { accountMenu.open = !accountMenu.open; return; }
      accountMenu.open = false;
      if (name === "home") window.scrollTo({ top: 0, behavior: "smooth" });
      else if (name === "task") chooseTask();
      else if (name === "verify") void openQuickReview();
    });
    const feedWrites = createWriteTracker({ notify: (key, entry) => { updateFeedActionStates(); updateReportComposerStatus(key, entry); } });
    const onboarding = createOnboarding({ getUid: () => state.member?.uid, getLanguage: () => document.getElementById("languageSelect")?.value || "zh-Hant", isLocked: () => dashboardPage.classList.contains("verification-locked") });
    document.getElementById("onboardingButton").addEventListener("click", () => { document.querySelector(".account-menu").open = false; onboarding.start(); });
    setupCustomSelects();
    setupProfileDatePickers();

    loginTab.addEventListener("click", () => setAuthMode("login"));
    signupTab.addEventListener("click", () => setAuthMode("signup"));
    document.getElementById("welcomeSignup").addEventListener("click", () => {
      setAuthMode("signup");
      document.getElementById("memberAccess").scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
      quickSignupForm.querySelector("input[name=account]")?.focus({ preventScroll: true });
    });
    document.getElementById("welcomeLogin").addEventListener("click", () => setAuthMode("login"));
    document.getElementById("logoutButton").addEventListener("click", logout);
    document.getElementById("editProfileButton").addEventListener("click", editProfile);
    document.getElementById("openTaskButton").addEventListener("click", () => chooseTask());
    document.getElementById("streakReminderButton").addEventListener("click", toggleReminders);
    document.getElementById("languageSelect").addEventListener("change", renderStreakCard);
    document.getElementById("refreshFeedButton").addEventListener("click", () => void loadSubmissions());
    document.getElementById("loadMoreFeedButton").addEventListener("click", () => void loadSubmissions({ append: true }));
    document.getElementById("feedFilter").addEventListener("change", renderFeed);
    document.getElementById("taskIdeaButton").addEventListener("click", openTaskIdeas);
    document.getElementById("badgeButton").addEventListener("click", openBadge);
    document.getElementById("closeBadge").addEventListener("click", () => document.getElementById("badgeDialog").close());
    document.getElementById("badgeEnable").addEventListener("click", enableBadge);
    document.getElementById("badgeRevoke").addEventListener("click", revokeBadge);
    document.getElementById("badgeCopy").addEventListener("click", copyBadgeLink);
    document.getElementById("badgeShare").addEventListener("click", shareBadgeLink);
    document.getElementById("profileBackButton").addEventListener("click", renderDashboard);
    document.getElementById("taskBackButton").addEventListener("click", renderDashboard);
    document.getElementById("photoInput").addEventListener("change", event => choosePhoto(event.target.files[0]));
    document.getElementById("upload").addEventListener("submit", submitPreview);
    document.getElementById("taskIdeaForm").addEventListener("submit", submitTaskIdea);
    document.getElementById("reportForm").addEventListener("submit", submitReportComposer);
    document.getElementById("reportForm").addEventListener("change", updateReportComposerForm);
    document.getElementById("reportDetails").addEventListener("input", updateReportComposerForm);
    document.getElementById("closeReport").addEventListener("click", () => document.getElementById("reportDialog").close());
    document.getElementById("confirmAdultButton").addEventListener("click", confirmAgeGate);
    document.getElementById("ageGateDialog").addEventListener("cancel", event => event.preventDefault());
    document.getElementById("closeMemberProfile").addEventListener("click", () => document.getElementById("memberProfileDialog").close());
    document.getElementById("closeFullPhoto").addEventListener("click", () => document.getElementById("fullPhotoDialog").close());
    document.getElementById("notificationsButton").addEventListener("click", openNotifications);
    document.getElementById("closeNotifications").addEventListener("click", () => document.getElementById("notificationsDialog").close());
    document.getElementById("closeTaskIdea").addEventListener("click", () => document.getElementById("taskIdeaDialog").close());
    showAgeGateIfNeeded();

    let loginAttempt = null;
    loginForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (loginAttempt) { showError("loginError", "上一個登入要求仍在確認，請稍候或重新載入。"); return; }
      const data = Object.fromEntries(new FormData(loginForm).entries());
      const button = loginForm.querySelector('button[type="submit"]');
      hideError("loginError");
      button.disabled = true;
      button.textContent = "登入中…";
      try {
        if (!loginAttempt) {
          loginAttempt = signInWithEmailAndPassword(auth, accountEmail(data.account), data.password);
          const currentAttempt = loginAttempt;
          const clearAttempt = () => { if (loginAttempt === currentAttempt) loginAttempt = null; };
          currentAttempt.then(clearAttempt, clearAttempt);
        }
        await withTimeout(loginAttempt, 12000, "login-timeout");
      } catch (error) {
        const connection = error.message === "login-timeout" || error.code === "auth/network-request-failed";
        showError("loginError", connection ? "連線暫時不穩，尚未確認登入。請稍候再試，或重新載入頁面。" : error.code === "auth/too-many-requests" ? "嘗試次數較多，請稍候再登入。" : "帳號或密碼不正確。");
      } finally {
        button.disabled = false;
        button.textContent = "登入並繼續";
      }
    });

    // usernames/{name} is a public lookup of taken account names, so the signup
    // screen can say a name is taken before the long profile form.
    const usernameChecks = new Map();
    function usernameTaken(name) {
      const key = String(name).trim().toLowerCase();
      if (!usernameChecks.has(key)) {
        usernameChecks.set(key, getDoc(doc(db, "usernames", key)).then(snapshot => snapshot.exists(), () => {
          usernameChecks.delete(key);
          return null;
        }));
      }
      return usernameChecks.get(key);
    }
    function claimUsername(user) {
      const name = String(user.email || "").split("@")[0];
      if (!/^[a-z0-9._-]{3,24}$/.test(name) || !user.email.endsWith("@members.lockspace.app")) return;
      usernameChecks.set(name, Promise.resolve(true));
      const flag = `lockspace-username-claimed:${user.uid}`;
      try { if (localStorage.getItem(flag)) return; } catch {}
      setDoc(doc(db, "usernames", name), { uid: user.uid })
        .then(() => { try { localStorage.setItem(flag, "1"); } catch {} })
        .catch(error => console.warn("Account name could not be registered.", error));
    }
    onAuthStateChanged(auth, user => { if (user) claimUsername(user); });
    const signupAccountInput = quickSignupForm.elements.account;
    const signupAccountStatus = document.getElementById("signupAccountStatus");
    let signupAccountTimer = 0;
    function showSignupAccountStatus(kind) {
      signupAccountStatus.textContent = kind === "taken" ? "這個帳號已註冊。" : kind === "free" ? "可以使用這個帳號。" : "";
      signupAccountStatus.dataset.state = kind;
      signupAccountStatus.classList.toggle("hidden", !kind);
      signupAccountInput.toggleAttribute("aria-invalid", kind === "taken");
    }
    async function checkSignupAccount() {
      clearTimeout(signupAccountTimer);
      const name = signupAccountInput.value.trim();
      if (!/^[A-Za-z0-9._-]{3,24}$/.test(name)) { showSignupAccountStatus(""); return null; }
      const taken = await usernameTaken(name);
      if (signupAccountInput.value.trim() !== name) return null;
      showSignupAccountStatus(taken === true ? "taken" : taken === false ? "free" : "");
      return taken;
    }
    signupAccountInput.addEventListener("input", () => {
      clearTimeout(signupAccountTimer);
      showSignupAccountStatus("");
      hideError("signupError");
      signupAccountTimer = setTimeout(() => void checkSignupAccount(), 350);
    });
    signupAccountInput.addEventListener("blur", () => void checkSignupAccount());

    quickSignupForm.addEventListener("submit", async event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(quickSignupForm).entries());
      const taken = await withTimeout(checkSignupAccount(), 3000, "username-check-timeout").catch(() => null);
      if (taken === true) {
        showError("signupError", "這個帳號已註冊。");
        signupAccountInput.focus();
        return;
      }
      if (!/(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}/.test(data.password)) {
        showError("signupError", "密碼須至少 8 個字元，包含一個英文大寫字母與一個特殊符號。");
        return;
      }
      if (data.password !== data.confirmPassword) {
        showError("signupError", "兩次輸入的密碼不一致。");
        return;
      }
      if (await isPwnedPassword(data.password)) {
        showError("signupError", PWNED_MESSAGE);
        quickSignupForm.elements.password.focus();
        return;
      }
      state.pendingCredentials = { account: data.account, password: data.password };
      profileForm.reset();
      syncCustomFields();
      profileForm.elements.birthProof.required = true;
      profileForm.elements.displayName.value = String(data.account).split("@")[0];
      setProfileMode(false);
      showOnly(registrationPage);
    });

    profileForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (state.registrationSaving) return;
      const completingRegistration = !state.member;
      hideError("profileError");
      const profileFormData = new FormData(profileForm);
      const profile = Object.fromEntries(profileFormData.entries());
      if (!profile.birthDate || new Date(`${profile.birthDate}T00:00:00`) > adultCutoff) {
        alert("註冊者必須年滿 18 歲。");
        return;
      }
      const missing = missingPicker();
      if (missing) {
        showError("profileError", missing);
        return;
      }
      if (
        profile.lockDate
        && profile.expectedUnlockDate
        && profile.expectedUnlockDate !== "indefinite"
        && profile.expectedUnlockDate < profile.lockDate
      ) {
        alert("預計開鎖日期不能早於上鎖日期。");
        return;
      }
      const submitButton = profileForm.querySelector('button[type="submit"]');
      submitButton.disabled = true;
      const progress = document.getElementById("profileProgress");
      progress.classList.remove("hidden");
      const setProgress = message => { progress.textContent = message; submitButton.textContent = message; };
      setProgress(completingRegistration ? "正在建立帳號…" : "正在儲存資料…");
      const slowTimer = setTimeout(() => {
        progress.textContent = "連線較慢，仍在處理中，請稍候。";
      }, 8000);
      const attempt = { uid:auth.currentUser?.uid, email:state.pendingCredentials && accountEmail(state.pendingCredentials.account) };
      state.registrationSaving = attempt;
      const stillEditing = () => state.registrationSaving === attempt && (!attempt.uid || auth.currentUser?.uid === attempt.uid);
      profileForm.setAttribute("aria-busy", "true");
      const pendingCredentials = state.pendingCredentials;
      const account = pendingCredentials?.account || state.member?.account || auth.currentUser?.email?.split("@")[0];
      try {
        // Check and process the selected file before creating an Auth account.
        const proofFile = profileForm.elements.birthProof.files[0];
        if ((!state.member && !proofFile) || (proofFile && (proofFile.size > 8 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(proofFile.type)))) {
          throw new Error("invalid-proof");
        }
        // New wearers also upload a photo wearing the lock with today's date on a handwritten note.
        const lockFile = state.member ? null : profileForm.elements.lockProof.files[0];
        if (!state.member && (!validLockProofFile(lockFile) || !profileForm.elements.lockProofConfirmed.checked)) throw new Error("invalid-lock-proof");
        let lockDataUrl = null;
        if (lockFile) {
          try { lockDataUrl = await compressProof(lockFile); }
          catch { throw new Error("invalid-lock-proof"); }
        }
        let proofDataUrl = null;
        if (proofFile) {
          try {
            setProgress("正在處理圖片…");
            proofDataUrl = await compressProof(proofFile);
          } catch {
            throw new Error("invalid-proof");
          }
        }
        if (!stillEditing()) return;
        let user = auth.currentUser;
        if (pendingCredentials) {
          setProgress("正在建立帳號…");
          const credential = await createUserWithEmailAndPassword(auth, accountEmail(pendingCredentials.account), pendingCredentials.password);
          user = credential.user;
          attempt.uid = user.uid;
          if (!stillEditing()) return;
          // A later Firestore failure must resume this account, not create it again.
          state.pendingCredentials = null;
        }
        if (!user) throw new Error("not-authenticated");
        if (!state.member) state.registrationDraftUid = user.uid;
        const proofReady = Boolean(proofFile || state.member?.verification?.proofReady);
        setProgress("正在儲存資料…");
        delete profile.birthProof;
        delete profile.proofRedacted;
        delete profile.lockProof;
        delete profile.lockProofConfirmed;
        // Which policy version the member agreed to (explicit special-category consent, v6.5.0).
        profile.consentPolicy = POLICY_VERSION;
        const lockProof = lockFile ? lockProofSubmission() : null;
        // The birth date is private: it goes to memberPrivate, never into the profile other members read.
        const birthDate = profile.birthDate;
        delete profile.birthDate;
        // A friend's invite link is recorded with the first registration only.
        const referral = !state.member && proofFile ? await inviterFor(user.uid) : null;
        const saveRegistration = withReferral => {
          const batch = writeBatch(db);
          if (proofFile) batch.set(doc(db, "birthProofs", user.uid), { dataUrl:proofDataUrl, updatedAt:serverTimestamp() });
          if (lockProof) batch.set(doc(db, "lockProofs", user.uid), { dataUrl:lockDataUrl, noteDate:lockProof.noteDate, updatedAt:serverTimestamp() });
          batch.set(doc(db, "memberPrivate", user.uid), { birthDate, updatedAt:serverTimestamp() });
          // mergeFields replaces the whole profile map, so a legacy profile.birthDate is dropped too.
          batch.set(doc(db, "members", user.uid), {
            username: account,
            profile,
            ...(proofFile && { verification: { status: "pending", proofReady, submittedAt: new Date().toISOString() } }),
            ...(lockProof && { lockProof }),
            updatedAt: serverTimestamp()
          }, { mergeFields: ["username", "profile", "updatedAt", ...(proofFile ? ["verification"] : []), ...(lockProof ? ["lockProof"] : [])] });
          if (withReferral) batch.set(doc(db, "referrals", user.uid), { ...withReferral, createdAt: serverTimestamp() });
          return batch.commit();
        };
        try { await saveRegistration(referral); }
        catch (error) {
          // Never let an invite record block the registration itself.
          if (!referral || error?.code !== "permission-denied") throw error;
          await saveRegistration(null);
        }
        if (referral) forgetReferral();
        if (!stillEditing()) return;
        state.member = { uid:user.uid, account, profile,
          verification:proofFile ? { status:"pending", proofReady } : state.member?.verification,
          ...((lockProof || state.member?.lockProof) && { lockProof: lockProof || state.member.lockProof }) };
        state.memberBirthDate = { uid:user.uid, value:birthDate };
        quickSignupForm.reset();
        profileForm.reset();
        state.pendingCredentials = null;
        state.registrationDraftUid = null;
        renderDashboard();
        if (completingRegistration) onboarding.start(user.uid);
      } catch (error) {
        if (!stillEditing()) return;
        const message = error?.code === "auth/email-already-in-use" ? "這個帳號已註冊。" : error?.message === "invalid-proof" ? "請上傳 8 MB 以內的 JPG、PNG 或 WebP 圖片。" : error?.message === "invalid-lock-proof" ? lockProofText(currentLanguage(), "missing") : completingRegistration ? "註冊尚未完成，請再試一次。" : "會員資料尚未完整儲存，請再試一次。";
        if (error?.code === "auth/email-already-in-use") {
          if (account) usernameChecks.set(String(account).trim().toLowerCase(), Promise.resolve(true));
          // No new account was created; let the visitor correct account details.
          showOnly(authPage);
          setAuthMode("signup");
          showError("signupError", message);
        } else {
          // Keep entered profile fields and the selected file available for retry.
          showOnly(registrationPage);
          showError("profileError", message);
          document.getElementById("profileError").focus();
        }
      } finally {
        clearTimeout(slowTimer);
        if (state.registrationSaving === attempt) state.registrationSaving = null;
        if (!state.registrationSaving) {
          profileForm.removeAttribute("aria-busy");
          submitButton.disabled = false;
          progress.classList.add("hidden");
          submitButton.textContent = completingRegistration ? "完成註冊並進入任務" : "儲存";
        }
      }
    });

    function setAuthMode(mode) {
      const signup = mode === "signup";
      document.getElementById("memberAccessTitle").textContent = signup ? "加入 Lockspace" : "歡迎回來";
      loginTab.setAttribute("aria-selected", String(!signup));
      signupTab.setAttribute("aria-selected", String(signup));
      loginTab.classList.toggle("active", !signup);
      signupTab.classList.toggle("active", signup);
      loginForm.classList.toggle("hidden", signup);
      quickSignupForm.classList.toggle("hidden", !signup);
      hideError("loginError");
      hideError("signupError");
    }

    // keyholder.html's tab bar links to index.html#verify / #task / #me; open that tab once the home is up.
    var startTab = /^#(verify|task|me|notifications)$/.exec(location.hash)?.[1] || "";
    function openStartTab() {
      if (!startTab) return;
      const name = startTab;
      startTab = "";
      history.replaceState(null, "", location.pathname + location.search);
      setTimeout(() => {
        if (dashboardPage.classList.contains("hidden") || dashboardPage.classList.contains("verification-locked")) return;
        if (name === "notifications") document.getElementById("pushSettingsButton").click();
        else document.querySelector(`#homeTabs [data-home-tab="${name}"]`)?.click();
      }, 350);
    }
    // The "Notification settings" button on a push (sw.js) asks an already open app to show the push settings.
    navigator.serviceWorker?.addEventListener("message", event => {
      if (event.data?.type !== "lockspace-open-push-settings" || dashboardPage.classList.contains("hidden")) return;
      document.getElementById("pushSettingsButton").click();
    });

    function showOnly(page) {
      document.documentElement.classList.remove("restoring-session");
      bootPage.classList.add("hidden");
      authPage.classList.add("hidden");
      registrationPage.classList.add("hidden");
      dashboardPage.classList.add("hidden");
      taskPage.classList.add("hidden");
      page.classList.remove("hidden");
      document.body.classList.toggle("dashboard-active", page === dashboardPage);
      if (page === dashboardPage) openStartTab();

      const pageTitles = {
        bootPage: "lockspace. 載入中",
        authPage: "lockspace. 會員登入",
        dashboardPage: "lockspace. 會員首頁",
        taskPage: "lockspace. 驗證任務"
      };
      document.title = page === registrationPage
        ? `lockspace. ${document.getElementById("profilePageTitle").textContent || "會員資料"}`
        : pageTitles[page.id] || "lockspace.";
    }

    function showLoginPage() {
      showOnly(authPage);
      let returning = false;
      try { returning = localStorage.getItem("lockspace-returning-member") === "true"; } catch {}
      setAuthMode(returning ? "login" : "signup");
      showAgeGateIfNeeded();
    }

    function showAgeGateIfNeeded() {
      const dialog = document.getElementById("ageGateDialog");
      let confirmed = false;
      try {
        confirmed = sessionStorage.getItem(AGE_GATE_SESSION_KEY) === "true";
      } catch {}
      if (!confirmed && !dialog.open) {
        dialog.showModal();
        dialog.focus({ preventScroll: true });
      }
    }

    function confirmAgeGate() {
      try {
        sessionStorage.setItem(AGE_GATE_SESSION_KEY, "true");
      } catch {}
      document.getElementById("ageGateDialog").close();
    }

    function showError(id, message) {
      const element = document.getElementById(id);
      element.textContent = message;
      element.classList.remove("hidden");
    }

    function hideError(id) {
      document.getElementById(id).classList.add("hidden");
    }

    // Until an admin approves the 18+ birth proof, members cannot see or post photos
    // (the Firestore rules enforce the same thing).
    const VERIFICATION_GATE_TEXT = {
      "zh-Hant":{pendingTitle:"年齡驗證審核中",pendingBody:"管理員正在確認你上傳的證件生日。通過後就能抽選每日任務、查看大家的驗證動態並參與投票。審核會在 3 個工作天內完成。",rejectedTitle:"年齡驗證未通過",rejectedBody:"你上傳的證件照片無法確認你已年滿 18 歲。請到「編輯公開檔案」重新上傳清楚、只露出生日的證件照片。",check:"重新檢查審核狀態",checking:"正在檢查…",edit:"重新上傳證件照片"},
      en:{pendingTitle:"Age verification in review",pendingBody:"An admin is checking the date of birth on your ID. Once approved you can draw daily tasks, see members' verifications and vote. This takes up to 3 working days.",rejectedTitle:"Age verification not approved",rejectedBody:"Your ID photo did not show that you are 18 or older. Open \"Edit public profile\" and upload a clear ID photo showing only your date of birth.",check:"Check review status again",checking:"Checking…",edit:"Upload a new ID photo"},
      ja:{pendingTitle:"年齢確認の審査中",pendingBody:"管理者が身分証の生年月日を確認しています。承認されると、毎日のタスク、メンバーの認証フィード、投票が使えるようになります。3 営業日以内に完了します。",rejectedTitle:"年齢確認が承認されませんでした",rejectedBody:"アップロードされた身分証では 18 歳以上であることを確認できませんでした。「公開プロフィールを編集」から、生年月日だけが見える鮮明な写真を再アップロードしてください。",check:"審査状況を再確認",checking:"確認中…",edit:"身分証写真を再アップロード"},
      ko:{pendingTitle:"연령 인증 검토 중",pendingBody:"관리자가 신분증의 생년월일을 확인하고 있습니다. 승인되면 오늘의 과제, 회원 인증 피드, 투표를 이용할 수 있습니다. 영업일 기준 3일 이내에 완료됩니다.",rejectedTitle:"연령 인증이 승인되지 않았습니다",rejectedBody:"업로드한 신분증으로 만 18세 이상임을 확인할 수 없습니다. '공개 프로필 편집'에서 생년월일만 보이는 선명한 사진을 다시 올려 주세요.",check:"검토 상태 다시 확인",checking:"확인 중…",edit:"신분증 사진 다시 올리기"},
      vi:{pendingTitle:"Đang xét duyệt xác minh tuổi",pendingBody:"Quản trị viên đang kiểm tra ngày sinh trên giấy tờ của bạn. Sau khi được duyệt, bạn có thể bốc nhiệm vụ hằng ngày, xem bảng xác minh và bỏ phiếu. Mất tối đa 3 ngày làm việc.",rejectedTitle:"Xác minh tuổi chưa được duyệt",rejectedBody:"Ảnh giấy tờ chưa cho thấy bạn đủ 18 tuổi. Mở \"Chỉnh sửa hồ sơ công khai\" và tải lên ảnh rõ nét chỉ hiện ngày sinh.",check:"Kiểm tra lại trạng thái",checking:"Đang kiểm tra…",edit:"Tải lại ảnh giấy tờ"},
      ms:{pendingTitle:"Pengesahan umur sedang disemak",pendingBody:"Pentadbir sedang menyemak tarikh lahir pada ID anda. Selepas diluluskan, anda boleh mencabut tugasan harian, melihat suapan pengesahan dan mengundi. Ini mengambil masa sehingga 3 hari bekerja.",rejectedTitle:"Pengesahan umur tidak diluluskan",rejectedBody:"Foto ID anda tidak menunjukkan bahawa anda berumur 18 tahun ke atas. Buka \"Sunting profil awam\" dan muat naik foto jelas yang hanya menunjukkan tarikh lahir.",check:"Semak status sekali lagi",checking:"Menyemak…",edit:"Muat naik foto ID baharu"},
      fil:{pendingTitle:"Sinusuri ang age verification",pendingBody:"Tinitingnan ng admin ang petsa ng kapanganakan sa iyong ID. Kapag naaprubahan, puwede ka nang kumuha ng daily task, makita ang verification feed at bumoto. Aabot ito nang hanggang 3 araw ng trabaho.",rejectedTitle:"Hindi naaprubahan ang age verification",rejectedBody:"Hindi naipakita ng iyong ID photo na ikaw ay 18 pataas. Buksan ang \"I-edit ang public profile\" at mag-upload ng malinaw na larawang petsa ng kapanganakan lang ang kita.",check:"Suriin muli ang status",checking:"Sinusuri…",edit:"Mag-upload ng bagong ID photo"}
    };
    function verificationGateText(key) {
      const language = document.getElementById("languageSelect")?.value || "zh-Hant";
      return (VERIFICATION_GATE_TEXT[language] || VERIFICATION_GATE_TEXT.en)[key];
    }
    const HOME_STATUS_KEY = "lockspace-home-status";
    function memberVerified(member = state.member) { return member?.verification?.status === "approved" && lockProofCleared(member); }
    function renderVerificationGate() {
      const locked = Boolean(state.member) && !memberVerified();
      if (state.member) {
        // index.html reads this before any script loads to lay out the home for the right status.
        const status = memberVerified() ? "approved" : state.member.verification?.status === "approved" && lockProofGate(state.member) ? "lockproof" : "locked";
        try { if (localStorage.getItem(HOME_STATUS_KEY) !== status) localStorage.setItem(HOME_STATUS_KEY, status); } catch {}
        document.documentElement.classList.remove("verification-locked", "lockproof-locked");
      }
      // Until the member (or a cached status) is known, keep the status-dependent tiles hidden.
      dashboardPage.classList.toggle("member-loading", !state.member);
      dashboardPage.classList.toggle("verification-locked", locked);
      const gate = document.getElementById("verificationGate");
      gate.classList.toggle("hidden", !locked);
      // The 18+ review comes first; after it, a lock-wearing proof an admin asked for (or filed at signup).
      const lockGate = locked && state.member.verification?.status === "approved" ? lockProofGate(state.member) : null;
      dashboardPage.classList.toggle("lockproof-locked", Boolean(lockGate));
      document.getElementById("lockProofUpload").classList.toggle("hidden", !lockGate || lockGate === "pending");
      if (!locked) return;
      if (lockGate) { renderLockProofGate(gate, lockGate); return; }
      const rejected = state.member.verification?.status === "rejected" || !state.member.verification?.proofReady;
      gate.querySelector(".verification-gate-icon").textContent = rejected ? "⚠️" : "⏳";
      document.getElementById("verificationGateTitle").textContent = verificationGateText(rejected ? "rejectedTitle" : "pendingTitle");
      // v6.0.0: the admin picks why an 18+ review was rejected (age-check.js); show it before the general text.
      const ageReason = state.member.verification?.status === "rejected" ? ageRejectText(currentLanguage(), state.member.verification?.rejectReason) : "";
      document.getElementById("verificationGateBody").textContent = (ageReason ? `${ageReason} ` : "") + verificationGateText(rejected ? "rejectedBody" : "pendingBody");
      const check = document.getElementById("verificationGateCheck");
      if (!check.disabled) check.textContent = verificationGateText("check");
      check.classList.toggle("hidden", rejected);
      const edit = document.getElementById("verificationGateEdit");
      edit.textContent = verificationGateText("edit");
      edit.classList.toggle("hidden", !rejected);
    }
    document.getElementById("languageSelect").addEventListener("change", renderVerificationGate);
    function currentLanguage() { return document.getElementById("languageSelect")?.value || "zh-Hant"; }
    // Lock-wearing proof (lock-proof.js): the signup step and the home gate for members an admin asked.
    const lpt = (key, vars) => lockProofText(currentLanguage(), key, vars);
    function renderLockProofCopy() {
      const date = lockNoteDate();
      profileForm.querySelectorAll("[data-lock-proof]").forEach(node => { node.textContent = lpt(node.dataset.lockProof, { date }); });
      document.getElementById("lockProofStep").dataset.stepTitle = lpt("stepTitle");
      // The dated paper note is the part people miss: a large reminder with the exact date and a right/wrong example.
      document.querySelectorAll("[data-lock-warning]").forEach(box => {
        const node = (tag, className, text) => { const element = document.createElement(tag); if (className) element.className = className; if (text) element.textContent = text; return element; };
        const good = node("div", "lock-proof-example good"); good.append(node("b", "", "✅"), lpt("good"));
        const bad = node("div", "lock-proof-example bad"); bad.append(node("b", "", "❌"), lpt("bad"));
        const examples = node("div", "lock-proof-examples"); examples.append(good, bad);
        box.replaceChildren(node("strong", "", lpt("warnTitle")), node("p", "", lpt("warnWrite")), node("span", "lock-proof-note-date", date), examples);
      });
      document.getElementById("lockProofGateConfirmText").textContent = lpt("confirm", { date });
      document.getElementById("lockProofGatePrivacy").textContent = lpt("privacy");
      document.getElementById("lockProofGateLabel").textContent = lpt("fileLabel");
      const submit = document.getElementById("lockProofGateSubmit");
      if (!submit.disabled) submit.textContent = lpt("upload");
    }
    function renderLockProofGate(gate, lockGate) {
      renderLockProofCopy();
      const key = lockGate === "pending" ? "pending" : lockGate === "rejected" ? "rejected" : "upload";
      gate.querySelector(".verification-gate-icon").textContent = lockGate === "pending" ? "⏳" : "📷";
      document.getElementById("verificationGateTitle").textContent = lpt(`${key}Title`);
      const reason = lockGate === "rejected" && LOCK_PROOF_REASONS.includes(state.member.lockProof?.rejectReason) ? `${lpt("reasonLabel")}${lpt(`reason_${state.member.lockProof.rejectReason}`)} ` : "";
      document.getElementById("verificationGateBody").textContent = reason + lpt(`${key}Body`);
      const check = document.getElementById("verificationGateCheck");
      if (!check.disabled) check.textContent = lpt("check");
      check.classList.toggle("hidden", lockGate !== "pending");
      document.getElementById("verificationGateEdit").classList.add("hidden");
    }
    document.getElementById("languageSelect").addEventListener("change", () => { renderLockProofCopy(); if (profileForm.classList.contains("stepped")) showProfileStep(profileStep); });
    renderLockProofCopy();
    document.getElementById("lockProofGateSubmit").addEventListener("click", async event => {
      const button = event.currentTarget, uid = state.member?.uid;
      const input = document.getElementById("lockProofGateFile"), status = document.getElementById("lockProofGateStatus");
      if (!uid || button.disabled || uid !== auth.currentUser?.uid) return;
      const say = key => { status.textContent = lpt(key); status.classList.remove("hidden"); };
      const file = input.files[0];
      if (!file) { say("noFile"); return; }
      if (!validLockProofFile(file)) { say("invalid"); return; }
      const confirmBox = document.getElementById("lockProofGateConfirm");
      if (!confirmBox.checked) { say("noConfirm"); confirmBox.focus(); return; }
      button.disabled = true;
      button.textContent = lpt("uploading");
      status.classList.add("hidden");
      try {
        let dataUrl;
        try { dataUrl = await compressProof(file); } catch { say("invalid"); return; }
        const lockProof = lockProofSubmission();
        const batch = writeBatch(db);
        batch.set(doc(db, "lockProofs", uid), { dataUrl, noteDate:lockProof.noteDate, updatedAt:serverTimestamp() });
        batch.update(doc(db, "members", uid), { lockProof, updatedAt:serverTimestamp() });
        await withTimeout(batch.commit(), 20000, "lock-proof-timeout");
        if (state.member?.uid !== uid) return;
        state.member = { ...state.member, lockProof };
        input.value = "";
        window.LockspacePhotoPicker?.refresh();
        confirmBox.checked = false;
        say("uploaded");
      } catch (error) {
        console.warn("Lock proof upload failed.", error);
        say("failed");
      } finally {
        button.disabled = false;
        button.textContent = lpt("upload");
        renderVerificationGate();
      }
    });
    document.getElementById("verificationGateEdit").addEventListener("click", () => editProfile());
    document.getElementById("verificationGateCheck").addEventListener("click", async event => {
      const button = event.currentTarget, uid = state.member?.uid;
      if (!uid || button.disabled) return;
      button.disabled = true;
      button.textContent = verificationGateText("checking");
      try {
        const snapshot = await withTimeout(getDoc(doc(db, "members", uid)), 12000, "member-load-timeout");
        if (state.member?.uid === uid && snapshot.exists()) {
          state.member = { ...state.member, ...snapshot.data() };
          if (memberVerified()) { renderDashboard().catch(error => console.warn("Dashboard initialization failed.", error)); return; }
        }
      } catch {}
      finally { button.disabled = false; button.textContent = verificationGateText("check"); renderVerificationGate(); }
    });

    // Password recovery code (recovery.js): members keep a random code; only its hash is stored.
    const recoveryLanguage = () => document.getElementById("languageSelect")?.value || "zh-Hant";
    const rt = key => recoveryText(recoveryLanguage(), key);
    const RESET_STATUS_KEY = "lockspace-password-reset-v1";
    const recoveryFlagKey = uid => `lockspace-recovery-set-${uid}`;
    const recoveryKeyState = { uid:null, exists:null, code:"" };
    function renderRecoveryCopy() {
      document.querySelectorAll("[data-recovery]").forEach(element => { if (!element.dataset.recoveryBusy) element.textContent = rt(element.dataset.recovery); });
      const generate = document.getElementById("recoveryGenerateButton");
      if (!generate.dataset.recoveryBusy) generate.textContent = rt(recoveryKeyState.exists ? "regenerate" : "generate");
      document.getElementById("recoveryKeyState").textContent = recoveryKeyState.exists === null ? "" : rt(recoveryKeyState.exists ? "has" : "none");
    }
    function rememberRecoveryKey(uid) { try { localStorage.setItem(recoveryFlagKey(uid), "1"); } catch {} }
    function recoveryKeyKnown(uid) { try { return localStorage.getItem(recoveryFlagKey(uid)) === "1"; } catch { return false; } }
    async function readRecoveryKey(uid) {
      const snapshot = await getDoc(doc(db, "recoveryKeys", uid));
      if (snapshot.exists()) rememberRecoveryKey(uid);
      return snapshot.exists();
    }
    // Last answer was "no code yet": show the reminder at once instead of popping it in after the read.
    function showKnownRecoveryReminder(uid) {
      let missing = false;
      try { missing = localStorage.getItem(recoveryFlagKey(uid)) === "0"; } catch {}
      document.getElementById("recoveryReminder").classList.toggle("hidden", !missing);
    }
    function checkRecoveryReminder() {
      const uid = state.member?.uid, reminder = document.getElementById("recoveryReminder");
      if (!uid || recoveryKeyKnown(uid)) { reminder.classList.add("hidden"); return; }
      showKnownRecoveryReminder(uid);
      readRecoveryKey(uid).then(exists => {
        if (!exists) { try { localStorage.setItem(recoveryFlagKey(uid), "0"); } catch {} }
        if (state.member?.uid === uid) reminder.classList.toggle("hidden", exists);
      }, () => {});
    }
    function openRecoveryKeyDialog() {
      const uid = state.member?.uid;
      if (!uid) return;
      document.querySelector(".account-menu").open = false;
      if (recoveryKeyState.uid !== uid) Object.assign(recoveryKeyState, { uid, exists:recoveryKeyKnown(uid) ? true : null, code:"" });
      document.getElementById("recoveryCodeBox").classList.add("hidden");
      renderRecoveryCopy();
      const dialog = document.getElementById("recoveryKeyDialog");
      if (!dialog.open) dialog.showModal();
      readRecoveryKey(uid).then(exists => { if (recoveryKeyState.uid === uid) { recoveryKeyState.exists = exists; renderRecoveryCopy(); } }, () => {});
    }
    async function generateRecoveryKey() {
      const uid = state.member?.uid, button = document.getElementById("recoveryGenerateButton");
      if (!uid || button.dataset.recoveryBusy) return;
      button.dataset.recoveryBusy = "1";
      button.disabled = true;
      button.textContent = rt("generating");
      const status = document.getElementById("recoveryKeyState");
      try {
        const code = newRecoveryCode();
        await withTimeout(setDoc(doc(db, "recoveryKeys", uid), { hash:await hashRecoveryCode(code), updatedAt:serverTimestamp() }), 12000, "recovery-timeout");
        if (state.member?.uid !== uid) return;
        Object.assign(recoveryKeyState, { uid, exists:true, code });
        rememberRecoveryKey(uid);
        document.getElementById("recoveryReminder").classList.add("hidden");
        document.getElementById("recoveryCodeValue").textContent = formatRecoveryCode(code);
        document.getElementById("recoveryCodeBox").classList.remove("hidden");
        renderRecoveryCopy();
      } catch {
        status.textContent = rt("saveFailed");
      } finally {
        delete button.dataset.recoveryBusy;
        button.disabled = false;
        button.textContent = rt(recoveryKeyState.exists ? "regenerate" : "generate");
      }
    }
    document.getElementById("recoveryButton").addEventListener("click", openRecoveryKeyDialog);
    document.getElementById("recoveryReminderButton").addEventListener("click", openRecoveryKeyDialog);
    document.getElementById("recoveryGenerateButton").addEventListener("click", generateRecoveryKey);
    document.getElementById("recoveryCopyButton").addEventListener("click", async event => {
      const button = event.currentTarget;
      try { await navigator.clipboard.writeText(formatRecoveryCode(recoveryKeyState.code)); button.dataset.recoveryBusy = "1"; button.textContent = rt("copied"); setTimeout(() => { delete button.dataset.recoveryBusy; button.textContent = rt("copy"); }, 1600); } catch {}
    });
    document.getElementById("recoveryKeyDialog").addEventListener("close", () => {
      recoveryKeyState.code = "";
      document.getElementById("recoveryCodeValue").textContent = "";
      document.getElementById("recoveryCodeBox").classList.add("hidden");
    });
    document.querySelectorAll("[data-recovery-close]").forEach(button => button.addEventListener("click", () => button.closest("dialog").close()));

    // Forgotten password: file a reset request (no sign-in needed), then poll its outcome.
    let resetPoll = null;
    function storedReset() {
      try {
        const saved = JSON.parse(localStorage.getItem(RESET_STATUS_KEY) || "null");
        return saved && Date.now() - saved.at < 2 * 3600000 ? saved : null;
      } catch { return null; }
    }
    const RESET_ERRORS = new Set(["badAccount", "badCode", "badPassword", "mismatch", "pwned", "busy", "sendFailed", "invalid"]);
    function setResetMessage(key) {
      const message = document.getElementById("passwordResetMessage");
      message.textContent = key ? rt(key) : "";
      message.dataset.key = key || "";
      message.classList.toggle("hidden", !key);
      message.classList.toggle("error", RESET_ERRORS.has(key));
      message.classList.toggle("muted", !RESET_ERRORS.has(key));
      message.setAttribute("role", RESET_ERRORS.has(key) ? "alert" : "status");
    }
    // Pops the browser's own reminder bubble on the field that needs fixing.
    function resetFieldError(input, key) {
      setResetMessage(key);
      input.setCustomValidity(rt(key));
      input.setAttribute("aria-invalid", "true");
      input.focus();
      input.reportValidity();
    }
    function clearResetFieldErrors(form) {
      for (const input of form.querySelectorAll("input")) { input.setCustomValidity(""); input.removeAttribute("aria-invalid"); }
    }
    const resetPasswordOk = password => /(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}/.test(password) && password.length <= 128;
    async function checkResetStatus() {
      const saved = storedReset();
      if (!saved) return;
      const button = document.getElementById("passwordResetCheck");
      button.disabled = true;
      try {
        const snapshot = await withTimeout(getDoc(doc(db, "passwordResetStatus", saved.statusId)), 12000, "reset-status-timeout");
        if (!snapshot.exists()) { setResetMessage("stillWaiting"); return; }
        const outcome = snapshot.data().status === "done" ? "done" : "invalid";
        try { localStorage.removeItem(RESET_STATUS_KEY); } catch {}
        clearInterval(resetPoll); resetPoll = null;
        button.classList.add("hidden");
        document.getElementById("passwordResetSubmit").classList.toggle("hidden", outcome === "done");
        setResetMessage(outcome);
        if (outcome === "done") { setAuthMode("login"); loginForm.elements.account.value = saved.username; }
      } catch { setResetMessage("stillWaiting"); }
      finally { button.disabled = false; }
    }
    function watchReset() {
      document.getElementById("passwordResetCheck").classList.remove("hidden");
      clearInterval(resetPoll);
      resetPoll = setInterval(() => { if (document.getElementById("passwordResetDialog").open) void checkResetStatus(); }, 10000);
    }
    function openPasswordResetDialog() {
      const form = document.getElementById("passwordResetForm");
      form.reset();
      clearResetFieldErrors(form);
      document.getElementById("passwordResetSubmit").classList.remove("hidden");
      document.getElementById("passwordResetCheck").classList.add("hidden");
      setResetMessage("");
      renderRecoveryCopy();
      form.elements.account.value = loginForm.elements.account.value || "";
      const saved = storedReset();
      if (saved) { form.elements.account.value = saved.username; setResetMessage("queued"); watchReset(); }
      const dialog = document.getElementById("passwordResetDialog");
      if (!dialog.open) dialog.showModal();
    }
    document.getElementById("forgotPasswordButton").addEventListener("click", openPasswordResetDialog);
    document.getElementById("passwordResetCheck").addEventListener("click", () => { setResetMessage("checking"); void checkResetStatus(); });
    document.getElementById("passwordResetDialog").addEventListener("close", () => { clearInterval(resetPoll); resetPoll = null; });
    {
      const form = document.getElementById("passwordResetForm");
      // Typing clears the reminder on that field; leaving the new-password field checks it at once.
      form.addEventListener("input", event => {
        if (!event.target.matches("input")) return;
        event.target.setCustomValidity("");
        event.target.removeAttribute("aria-invalid");
        if (document.getElementById("passwordResetMessage").classList.contains("error")) setResetMessage("");
      });
      form.elements.password.addEventListener("blur", () => {
        const value = form.elements.password.value;
        if (value && !resetPasswordOk(value)) {
          setResetMessage("badPassword");
          form.elements.password.setCustomValidity(rt("badPassword"));
          form.elements.password.setAttribute("aria-invalid", "true");
        }
      });
    }
    // 我的帳號 → 修改密碼: signed-in members change the password directly with Firebase Auth,
    // so the new password works at once (the recovery-code reset above waits for the 5-minute job).
    {
      const dialog = document.getElementById("passwordChangeDialog"), form = document.getElementById("passwordChangeForm");
      const button = document.getElementById("passwordChangeSubmit"), message = document.getElementById("passwordChangeMessage");
      const CHANGE_ERRORS = new Set(["wrongCurrent", "badPassword", "samePassword", "mismatch", "pwned", "changeFailed", "tooMany"]);
      const setChangeMessage = key => {
        message.textContent = key ? rt(key) : "";
        message.classList.toggle("hidden", !key);
        message.classList.toggle("error", CHANGE_ERRORS.has(key));
        message.classList.toggle("muted", !CHANGE_ERRORS.has(key));
        message.setAttribute("role", CHANGE_ERRORS.has(key) ? "alert" : "status");
      };
      const fieldError = (input, key) => {
        setChangeMessage(key);
        input.setCustomValidity(rt(key));
        input.setAttribute("aria-invalid", "true");
        input.focus();
        input.reportValidity();
      };
      document.getElementById("changePasswordButton").addEventListener("click", () => {
        form.reset();
        clearResetFieldErrors(form);
        setChangeMessage("");
        renderRecoveryCopy();
        form.elements.username.value = state.member?.profile?.username || auth.currentUser?.email?.split("@")[0] || "";
        if (!dialog.open) dialog.showModal();
      });
      form.addEventListener("input", event => {
        if (!event.target.matches("input")) return;
        event.target.setCustomValidity("");
        event.target.removeAttribute("aria-invalid");
        if (message.classList.contains("error")) setChangeMessage("");
      });
      form.elements.password.addEventListener("blur", () => {
        const value = form.elements.password.value;
        if (value && !resetPasswordOk(value)) {
          setChangeMessage("badPassword");
          form.elements.password.setCustomValidity(rt("badPassword"));
          form.elements.password.setAttribute("aria-invalid", "true");
        }
      });
      form.addEventListener("submit", async event => {
        event.preventDefault();
        if (button.disabled) return;
        const user = auth.currentUser;
        const current = form.elements.current.value, next = form.elements.password.value;
        clearResetFieldErrors(form);
        if (!current) return fieldError(form.elements.current, "wrongCurrent");
        if (!resetPasswordOk(next)) return fieldError(form.elements.password, "badPassword");
        if (next === current) return fieldError(form.elements.password, "samePassword");
        if (next !== form.elements.confirm.value) return fieldError(form.elements.confirm, "mismatch");
        if (!user) return setChangeMessage("changeFailed");
        button.disabled = true;
        button.dataset.recoveryBusy = "1";
        button.textContent = rt("changing");
        try {
          if (await isPwnedPassword(next)) return fieldError(form.elements.password, "pwned");
          try {
            await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
          } catch (error) {
            if (["auth/invalid-credential", "auth/wrong-password"].includes(error?.code)) return fieldError(form.elements.current, "wrongCurrent");
            return setChangeMessage(error?.code === "auth/too-many-requests" ? "tooMany" : "changeFailed");
          }
          await updatePassword(user, next);
          form.reset();
          setChangeMessage("changed");
        } catch (error) {
          console.warn("Password could not be changed.", error?.code);
          setChangeMessage(error?.code === "auth/too-many-requests" ? "tooMany" : "changeFailed");
        } finally {
          button.disabled = false;
          delete button.dataset.recoveryBusy;
          button.textContent = rt("changeSubmit");
        }
      });
    }
    document.getElementById("passwordResetForm").addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget, button = document.getElementById("passwordResetSubmit");
      if (button.disabled) return;
      const username = String(form.elements.account.value || "").trim().toLowerCase();
      const code = normalizeRecoveryCode(form.elements.code.value);
      const newPassword = form.elements.password.value;
      clearResetFieldErrors(form);
      if (!/^[a-z0-9._-]{3,24}$/.test(username)) return resetFieldError(form.elements.account, "badAccount");
      if (!isRecoveryCode(code)) return resetFieldError(form.elements.code, "badCode");
      if (!resetPasswordOk(newPassword)) return resetFieldError(form.elements.password, "badPassword");
      if (newPassword !== form.elements.confirm.value) return resetFieldError(form.elements.confirm, "mismatch");
      button.disabled = true;
      if (await isPwnedPassword(newPassword)) { button.disabled = false; return resetFieldError(form.elements.password, "pwned"); }
      button.dataset.recoveryBusy = "1";
      button.textContent = rt("sending");
      const statusId = newStatusId();
      try {
        const sealed = await sealReset({ code, newPassword });
        await withTimeout(setDoc(doc(db, "passwordResets", username), { username, sealed, statusId, createdAt:serverTimestamp() }), 12000, "reset-timeout");
        try { localStorage.setItem(RESET_STATUS_KEY, JSON.stringify({ statusId, username, at:Date.now() })); } catch {}
        form.elements.code.value = ""; form.elements.password.value = ""; form.elements.confirm.value = "";
        setResetMessage("queued");
        watchReset();
      } catch (error) {
        setResetMessage(error?.code === "permission-denied" ? "busy" : "sendFailed");
      } finally {
        button.disabled = false;
        delete button.dataset.recoveryBusy;
        button.textContent = rt("submit");
      }
    });
    document.getElementById("languageSelect").addEventListener("change", () => {
      renderRecoveryCopy();
      const message = document.getElementById("passwordResetMessage");
      if (message.dataset.key) message.textContent = rt(message.dataset.key);
    });
    renderRecoveryCopy();

    async function renderDashboard() {
      const profile = state.member.profile;
      setGreeting("memberHeroTitle", profile.displayName || state.member.account, "，今天想挑戰什麼？");
      setGreeting("memberChip", profile.displayName || state.member.account, " · 已註冊");
      showOnly(dashboardPage);
      renderVerificationGate();
      checkRecoveryReminder();
      checkConsent();
      if (!memberVerified()) {
        homeNavigation.ready();
        onboarding.resume();
        const results = await Promise.allSettled([ensureMemberClock(), checkAdmin(), loadFeedbackNotifications()]);
        results.forEach(result => {
          if (result.status === "rejected") console.warn("Optional dashboard data could not be loaded.", result.reason);
        });
        return;
      }
      renderOwnBadgeChip();
      void loadOwnerBadges([state.member.uid]);
      homeNavigation.ready();
      onboarding.resume();
      renderStreakCard();
      setTimeout(prefetchTodayTask, 0);
      const results = await Promise.allSettled([ensureMemberClock(), checkAdmin(), feedLoadedAt && Date.now() - feedLoadedAt < 60000 ? Promise.resolve(renderFeed()) : loadSubmissions(), loadFeedbackNotifications()]);
      results.forEach(result => {
        if (result.status === "rejected") console.warn("Optional dashboard data could not be loaded.", result.reason);
      });
    }

    const retryDailyTask = document.getElementById("retryDailyTask");
    retryDailyTask.addEventListener("click", () => openTask(state.taskKind));
    let taskViewRevision = 0;
    // Today's tasks and whether each was submitted, read ahead of the tap (read-only: no task is drawn early).
    const submittedToday = new Set();
    function knownSubmitted(submissionId) {
      return submittedToday.has(submissionId) || state.posts.some(post => post.id === submissionId);
    }
    function cachedTask(uid, date, kind) {
      const task = state.dailyTasks.get(taskKey(uid, date, kind));
      return task?.ownerId === uid && task.taskDate === date ? task : null;
    }
    function prefetchTodayTask() {
      const uid = state.member?.uid;
      if (!uid) return;
      const date = memberDate(), reads = [];
      for (const kind of Object.keys(TASK_KINDS)) {
        const key = taskKey(uid, date, kind);
        if (!cachedTask(uid, date, kind) && !pendingDailyTasks.has(key))
          reads.push(getDoc(doc(db, "dailyMemberTasks", key)).then(snapshot => {
            if (state.member?.uid !== uid || cachedTask(uid, date, kind)) return;
            // A location task drawn under the plain id before v4.12.0 is redrawn as the code task on open.
            if (snapshot.exists() && (kind !== "code" || snapshot.data().type === CODE_TASK.type)) state.dailyTasks.set(key, normalizeTask(snapshot.data()));
            else if (!snapshot.exists() && !pendingDailyTasks.has(key)) missingDailyTasks.add(key);
          }));
        if (!knownSubmitted(key))
          reads.push(getDoc(doc(db, "submissions", key)).then(snapshot => { if (snapshot.exists() && state.member?.uid === uid) { submittedToday.add(key); renderTaskChoice(); } }));
      }
      Promise.allSettled(reads);
    }

    // "選擇今天驗證方式": a bottom sheet with the two independent kinds and whether each is done today.
    const taskChoiceDialog = document.getElementById("taskChoiceDialog");
    function renderTaskChoice() {
      const uid = state.member?.uid;
      if (!uid) return;
      const date = memberDate();
      for (const kind of Object.keys(TASK_KINDS)) {
        const done = knownSubmitted(taskKey(uid, date, kind));
        const status = document.getElementById(`taskChoiceStatus-${kind}`);
        status.textContent = done ? "今天已完成" : "尚未完成";
        status.classList.toggle("done", done);
        document.querySelector(`[data-home-kind="${kind}"]`)?.classList.toggle("done", done);
        document.querySelector(`[data-switch-kind="${kind}"]`)?.classList.toggle("done", done);
      }
      void loadTodayReviews();
    }
    function chooseTask() {
      const viewer = state.member?.uid;
      if (!viewer || viewer !== auth.currentUser?.uid) return;
      if (!memberVerified()) { renderVerificationGate(); return; }
      prefetchTodayTask();
      renderTaskChoice();
      if (!taskChoiceDialog.open) taskChoiceDialog.showModal();
    }
    document.getElementById("closeTaskChoice").addEventListener("click", () => taskChoiceDialog.close());
    taskChoiceDialog.querySelectorAll("[data-task-kind]").forEach(button => button.addEventListener("click", () => {
      taskChoiceDialog.close();
      openTask(button.dataset.taskKind);
    }));
    // Task page (v5.1.1): the two kinds as a switch at the top instead of a 改選其他驗證方式 button.
    document.querySelectorAll("[data-switch-kind]").forEach(button => button.addEventListener("click", () => {
      if (button.dataset.switchKind !== state.taskKind || taskPage.classList.contains("hidden")) openTask(button.dataset.switchKind);
    }));
    function renderTaskKindSwitch() {
      document.querySelectorAll("[data-switch-kind]").forEach(button => {
        const active = button.dataset.switchKind === state.taskKind;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }

    const TASK_DONE_TEXT = { code: "今天的驗證碼任務已送出。", place: "今天的指定地點任務已送出。" };
    async function openTask(kind = state.taskKind) {
      const viewer = state.member?.uid;
      if (!viewer || viewer !== auth.currentUser?.uid) return;
      if (!memberVerified()) { renderVerificationGate(); return; }
      if (!TASK_KINDS[kind]) kind = "code";
      state.taskKind = kind;
      renderTaskKindSwitch();
      const revision = ++taskViewRevision;
      const upload = document.getElementById("upload");
      const date = memberDate();
      const submissionId = taskKey(viewer, date, kind);
      if (photoTaskId !== submissionId) {
        clearPhotoDraft();
        upload.reset();
        photoTaskId = submissionId;
      }
      const known = cachedTask(viewer, date, kind);
      const ready = Boolean(known);
      const submittedKnown = knownSubmitted(submissionId);
      document.getElementById("taskSubmissionStatus").textContent = TASK_DONE_TEXT[kind];
      retryDailyTask.classList.add("hidden");
      if (ready) {
        // Already known: show the task in the same frame as the tap.
        state.dailyTask = known;
        renderDailyTask();
        upload.classList.toggle("hidden", submittedKnown);
        document.getElementById("taskSubmissionStatus").classList.toggle("hidden", !submittedKnown);
      } else {
        state.dailyTask = null;
        document.getElementById("taskSubmissionStatus").classList.add("hidden");
        upload.classList.add("hidden");
        document.getElementById("taskCode").classList.add("hidden");
        document.getElementById("taskType").textContent = displayTaskType(TASK_KINDS[kind].type);
        document.getElementById("taskInstruction").textContent = "正在準備今日任務…";
      }
      showOnly(taskPage);
      // The streak card loads on its own; the task date is fixed to Taipei time and does not wait for it.
      void ensureMemberClock().catch(error => console.warn("Member time zone could not be loaded.", error));
      const current = () => revision === taskViewRevision && auth.currentUser?.uid === viewer;
      try {
        const submitted = submittedKnown
          ? true : getDoc(doc(db, "submissions", submissionId)).then(snapshot => snapshot.exists());
        const fresh = missingDailyTasks.has(submissionId);
        const drawn = loadOrCreateDailyTask(kind, { onDraw: task => {
          if (!current() || state.dailyTask?.taskDate === date) return;
          state.dailyTask = task;
          renderDailyTask();
          // No task existed a moment ago, so nothing was submitted for it either.
          if (fresh && !submittedKnown) { upload.classList.remove("hidden"); document.getElementById("taskSubmissionStatus").classList.add("hidden"); }
        } });
        const [task, alreadySubmitted] = await withTimeout(Promise.all([drawn, submitted]), 12000, "task-load-timeout");
        if (!current()) return;
        if (alreadySubmitted) submittedToday.add(submissionId);
        const shown = state.dailyTask;
        state.dailyTask = task;
        if (!ready && (shown?.taskCode !== task.taskCode || shown?.instruction !== task.instruction || shown?.taskDate !== task.taskDate)) renderDailyTask();
        upload.classList.toggle("hidden", alreadySubmitted);
        document.getElementById("taskSubmissionStatus").classList.toggle("hidden", !alreadySubmitted);
        // Repairs a streak update that failed after an earlier submission.
        if (alreadySubmitted) void recordStreak(viewer, date).catch(error => console.warn("Streak could not be updated.", error));
      } catch {
        if (!current()) return;
        if (ready) return;
        // A drawn task that could not be saved is dropped, so a retry draws and saves again.
        state.dailyTasks.delete(submissionId);
        state.dailyTask = null;
        upload.classList.add("hidden");
        document.getElementById("taskCode").classList.add("hidden");
        document.getElementById("taskInstruction").textContent = "暫時無法取得今日驗證，請再試一次。";
        retryDailyTask.classList.remove("hidden");
      }
    }

    // Lockspace runs on Taipei time (UTC+8) for every member: daily tasks roll over at Taipei midnight.
    function memberTimeZone() {
      return DEFAULT_TIME_ZONE;
    }
    function memberDate() {
      return localDate(memberTimeZone());
    }

    // Web Push public (VAPID) key. Leave empty to hide push reminders; see README "連續紀錄提醒".
    const PUSH_PUBLIC_KEY = "BGpb_zRIeD_sEEIyweB8qeMnjAFzS3c3p02iid9SDlWqy57ehS000hDEwZ9UKCA_KjDnyoGEs_safmn1teCSJ_E";
    const STREAK_TEXT = {
      "zh-Hant":{count:"連續 {n} 天",none:"還沒有連續紀錄",best:"最佳紀錄 {n} 天",done:"今天已完成，明天記得回來。",atRisk:"今天還沒提交，連續紀錄將在 {time}後中斷。",broken:"連續紀錄已中斷（之前 {n} 天），今天提交即可重新開始。",start:"提交今日驗證，開始累積連續紀錄。",hours:"{n} 小時",minutes:"{n} 分鐘",zone:"每日任務以台北時間（UTC+8）午夜換日。",remindOn:"開啟每日推播提醒",remindOff:"關閉推播提醒",remindActive:"每天 {hour}:00 若尚未提交，會推播提醒你。",remindIos:"iPhone／iPad 請先用 Safari「加入主畫面」，再從主畫面開啟 Lockspace，才能開啟推播。",remindUnsupported:"這個瀏覽器不支援推播提醒。",remindDenied:"通知權限已被封鎖，請到瀏覽器設定允許 Lockspace 發送通知。",remindFailed:"推播提醒設定失敗，請稍後再試。",remindPrompt:"開啟推播提醒，晚上 {hour}:00 還沒交任務會通知你。",remindIosShort:"加入主畫面後即可開啟每日推播提醒。",dismiss:"稍後再說",working:"處理中…"},
      en:{count:"{n}-day streak",none:"No streak yet",best:"Best: {n} days",done:"Done for today. Come back tomorrow.",atRisk:"You haven't submitted today. Your streak ends in {time}.",broken:"Your {n}-day streak ended. Submit today to start again.",start:"Submit today's verification to start a streak.",hours:"{n} h",minutes:"{n} min",zone:"Daily tasks reset at midnight Taipei time (UTC+8).",remindOn:"Turn on daily push reminder",remindOff:"Turn off push reminder",remindActive:"If you haven't submitted by {hour}:00, we'll send a reminder.",remindIos:"On iPhone or iPad, add Lockspace to your Home Screen in Safari and open it from there to enable reminders.",remindUnsupported:"This browser does not support push reminders.",remindDenied:"Notifications are blocked. Allow them for Lockspace in your browser settings.",remindFailed:"Could not set up reminders. Please try again later.",remindPrompt:"Turn on push reminders and we'll nudge you at {hour}:00 if today's task isn't in.",remindIosShort:"Add Lockspace to your Home Screen to turn on daily reminders.",dismiss:"Not now",working:"Working…"},
      ja:{count:"{n}日連続",none:"連続記録はまだありません",best:"最高記録 {n}日",done:"今日は完了です。また明日。",atRisk:"今日はまだ提出していません。あと{time}で連続記録が途切れます。",broken:"{n}日の連続記録が途切れました。今日提出すると再スタートできます。",start:"今日の認証を提出して連続記録を始めましょう。",hours:"{n}時間",minutes:"{n}分",zone:"毎日のタスクは台北時間（UTC+8）の午前0時に切り替わります。",remindOn:"毎日のプッシュ通知をオン",remindOff:"プッシュ通知をオフ",remindActive:"{hour}:00までに未提出ならお知らせします。",remindIos:"iPhone／iPadではSafariで「ホーム画面に追加」し、ホーム画面から開くと通知を有効にできます。",remindUnsupported:"このブラウザはプッシュ通知に対応していません。",remindDenied:"通知がブロックされています。ブラウザ設定でLockspaceの通知を許可してください。",remindFailed:"通知を設定できませんでした。後でもう一度お試しください。",remindPrompt:"プッシュ通知をオンにすると、{hour}:00 までに未提出ならお知らせします。",remindIosShort:"ホーム画面に追加すると毎日の通知をオンにできます。",dismiss:"あとで",working:"処理中…"},
      ko:{count:"{n}일 연속",none:"아직 연속 기록이 없습니다",best:"최고 기록 {n}일",done:"오늘은 완료했어요. 내일 또 만나요.",atRisk:"오늘 아직 제출하지 않았습니다. {time} 후 연속 기록이 끊깁니다.",broken:"{n}일 연속 기록이 끊겼습니다. 오늘 제출하면 다시 시작합니다.",start:"오늘의 인증을 제출하고 연속 기록을 시작하세요.",hours:"{n}시간",minutes:"{n}분",zone:"일일 작업은 타이베이 시간(UTC+8) 자정에 바뀝니다.",remindOn:"매일 푸시 알림 켜기",remindOff:"푸시 알림 끄기",remindActive:"{hour}:00까지 제출하지 않으면 알림을 보냅니다.",remindIos:"iPhone/iPad에서는 Safari에서 '홈 화면에 추가'한 뒤 홈 화면에서 열어야 알림을 켤 수 있습니다.",remindUnsupported:"이 브라우저는 푸시 알림을 지원하지 않습니다.",remindDenied:"알림이 차단되어 있습니다. 브라우저 설정에서 Lockspace 알림을 허용해 주세요.",remindFailed:"알림을 설정하지 못했습니다. 잠시 후 다시 시도해 주세요.",remindPrompt:"푸시 알림을 켜면 {hour}:00까지 제출하지 않았을 때 알려 드려요.",remindIosShort:"홈 화면에 추가하면 매일 알림을 켤 수 있어요.",dismiss:"나중에",working:"처리 중…"},
      vi:{count:"Chuỗi {n} ngày",none:"Chưa có chuỗi ngày",best:"Kỷ lục: {n} ngày",done:"Hôm nay đã xong. Hẹn bạn ngày mai.",atRisk:"Hôm nay bạn chưa gửi. Chuỗi sẽ kết thúc sau {time}.",broken:"Chuỗi {n} ngày đã kết thúc. Gửi hôm nay để bắt đầu lại.",start:"Gửi xác minh hôm nay để bắt đầu chuỗi.",hours:"{n} giờ",minutes:"{n} phút",zone:"Nhiệm vụ hằng ngày đổi lúc nửa đêm giờ Đài Bắc (UTC+8).",remindOn:"Bật nhắc nhở đẩy hằng ngày",remindOff:"Tắt nhắc nhở đẩy",remindActive:"Nếu đến {hour}:00 bạn chưa gửi, chúng tôi sẽ nhắc bạn.",remindIos:"Trên iPhone/iPad, hãy dùng Safari để “Thêm vào Màn hình chính” rồi mở Lockspace từ đó để bật nhắc nhở.",remindUnsupported:"Trình duyệt này không hỗ trợ nhắc nhở đẩy.",remindDenied:"Thông báo đang bị chặn. Hãy cho phép Lockspace trong cài đặt trình duyệt.",remindFailed:"Không thể bật nhắc nhở. Vui lòng thử lại sau.",remindPrompt:"Bật nhắc nhở đẩy để được báo lúc {hour}:00 nếu bạn chưa nộp nhiệm vụ hôm nay.",remindIosShort:"Thêm Lockspace vào Màn hình chính để bật nhắc nhở hằng ngày.",dismiss:"Để sau",working:"Đang xử lý…"},
      ms:{count:"Berturut-turut {n} hari",none:"Belum ada rekod berturut-turut",best:"Terbaik: {n} hari",done:"Selesai untuk hari ini. Jumpa esok.",atRisk:"Anda belum menghantar hari ini. Rekod berturut-turut tamat dalam {time}.",broken:"Rekod {n} hari anda telah tamat. Hantar hari ini untuk bermula semula.",start:"Hantar pengesahan hari ini untuk memulakan rekod berturut-turut.",hours:"{n} jam",minutes:"{n} minit",zone:"Tugasan harian bertukar pada tengah malam waktu Taipei (UTC+8).",remindOn:"Hidupkan peringatan tolak harian",remindOff:"Matikan peringatan tolak",remindActive:"Jika anda belum menghantar sebelum {hour}:00, kami akan mengingatkan anda.",remindIos:"Pada iPhone/iPad, tambah Lockspace ke Skrin Utama melalui Safari dan buka dari situ untuk menghidupkan peringatan.",remindUnsupported:"Pelayar ini tidak menyokong peringatan tolak.",remindDenied:"Pemberitahuan disekat. Benarkan Lockspace dalam tetapan pelayar.",remindFailed:"Peringatan tidak dapat disediakan. Sila cuba lagi nanti.",remindPrompt:"Hidupkan peringatan tolak dan kami akan mengingatkan anda pada {hour}:00 jika tugasan hari ini belum dihantar.",remindIosShort:"Tambah Lockspace ke Skrin Utama untuk menghidupkan peringatan harian.",dismiss:"Nanti",working:"Sedang diproses…"},
      fil:{count:"{n} araw na sunod-sunod",none:"Wala pang sunod-sunod na tala",best:"Pinakamahaba: {n} araw",done:"Tapos na para ngayong araw. Bumalik bukas.",atRisk:"Hindi ka pa nakakapagsumite ngayon. Matatapos ang streak mo sa loob ng {time}.",broken:"Natapos ang {n} araw mong streak. Magsumite ngayon para magsimula muli.",start:"Isumite ang verification ngayon para magsimula ng streak.",hours:"{n} oras",minutes:"{n} minuto",zone:"Nagre-reset ang daily task tuwing hatinggabi, oras ng Taipei (UTC+8).",remindOn:"I-on ang araw-araw na push reminder",remindOff:"I-off ang push reminder",remindActive:"Kung wala ka pang naisusumite pagsapit ng {hour}:00, padadalhan ka namin ng paalala.",remindIos:"Sa iPhone/iPad, idagdag ang Lockspace sa Home Screen gamit ang Safari at buksan ito mula roon para ma-on ang paalala.",remindUnsupported:"Hindi sinusuportahan ng browser na ito ang push reminder.",remindDenied:"Naka-block ang notifications. Payagan ang Lockspace sa settings ng browser.",remindFailed:"Hindi na-set up ang paalala. Pakisubukan muli mamaya.",remindPrompt:"I-on ang push reminder para paalalahanan ka nang {hour}:00 kung hindi pa naipapasa ang task ngayon.",remindIosShort:"Idagdag ang Lockspace sa Home Screen para ma-on ang araw-araw na paalala.",dismiss:"Mamaya na",working:"Pinoproseso…"}
    };
    function streakCopy(key, values = {}) {
      const language = document.getElementById("languageSelect").value || "zh-Hant";
      const template = STREAK_TEXT[language]?.[key] ?? STREAK_TEXT["zh-Hant"][key];
      return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ""));
    }
    // pushElsewhere: the account already gets pushes on another device (one device per account).
    const streakUi = { pushEnabled: false, pushChecked: false, pushElsewhere: false, busy: false, note: "" };
    let clockLoad = null;
    function streakRecord(streak) {
      return { timeZone: streak.timeZone, current: streak.current, best: streak.best, lastDate: streak.lastDate, lastDay: streak.lastDay, updatedAt: serverTimestamp() };
    }
    function ensureMemberClock() {
      const uid = state.member?.uid;
      if (!uid) return Promise.resolve(null);
      if (state.clock?.uid === uid && !state.clock.restored) return Promise.resolve(state.clock);
      if (clockLoad?.uid === uid) return clockLoad.promise;
      const promise = (async () => {
        const reference = doc(db, "memberStreaks", uid);
        let streak;
        try {
          const snapshot = await getDoc(reference);
          streak = snapshot.exists() ? snapshot.data() : null;
          if (!streak || streak.timeZone !== DEFAULT_TIME_ZONE) {
            streak = { ...emptyStreak(DEFAULT_TIME_ZONE), ...(streak || {}), timeZone: DEFAULT_TIME_ZONE };
            await setDoc(reference, streakRecord(streak));
          }
        } catch (error) {
          // Rules not deployed yet (or blocked): keep the previous Taipei rollover and hide the streak card.
          if (error?.code !== "permission-denied") throw error;
          streak = null;
        }
        if (state.member?.uid !== uid) throw new Error("session-changed");
        state.clock = { uid, timeZone: DEFAULT_TIME_ZONE, streak, unavailable: !streak };
        renderStreakCard();
        // Bring a public badge that still holds older numbers in line with this record.
        if (streak && memberBadgeApproved()) void syncOwnBadges(uid, streak).catch(error => console.warn("Badge could not be synced.", error));
        void refreshPushState(uid);
        return state.clock;
      })().finally(() => { if (clockLoad?.promise === promise) clockLoad = null; });
      clockLoad = { uid, promise };
      return promise;
    }
    async function recordStreak(uid, date) {
      const clock = await ensureMemberClock().catch(() => null);
      if (!clock || clock.unavailable || clock.uid !== uid || state.member?.uid !== uid) return;
      const previous = clock.streak, next = recordSubmission(previous, date);
      if (next === previous) return;
      // Show the new streak now; put the old one back if the write is refused.
      if (state.clock?.uid === uid) { state.clock.streak = next; renderStreakCard(); }
      try {
        // One streak record drives both the home page and the public badge; they are written together.
        const badges = memberBadgeApproved() ? await ownBadges(uid).catch(() => []) : [];
        const batch = writeBatch(db);
        batch.set(doc(db, "memberStreaks", uid), streakRecord(next));
        const fields = badgeFromStreak(next);
        for (const badge of badges) batch.set(badge.ref, { ...fields, updatedAt: serverTimestamp() }, { merge: true });
        await batch.commit();
        for (const badge of badges) { Object.assign(badge, fields); rememberOwnerBadge(uid, badge); }
      }
      catch (error) { if (state.clock?.uid === uid && state.clock.streak === next) { state.clock.streak = previous; renderStreakCard(); } throw error; }
    }
    function streakTimeLeft(minutes) {
      return minutes >= 60 ? streakCopy("hours", { n: Math.floor(minutes / 60) }) : streakCopy("minutes", { n: Math.max(1, minutes) });
    }
    function isIosDevice() {
      return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    }
    function isStandaloneApp() {
      return window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
    }
    function pushSupport() {
      if (!PUSH_PUBLIC_KEY) return "off";
      if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "ok";
      return isIosDevice() && !isStandaloneApp() ? "ios" : "unsupported";
    }
    // Last-known streak and reminder state, so the home notices are there on first paint instead of popping in.
    const HOME_NOTICES_KEY = "lockspace-home-notices-v1";
    function saveHomeNotices() {
      const uid = state.member?.uid, clock = state.clock;
      if (!uid || !clock || clock.uid !== uid || clock.restored) return;
      try {
        localStorage.setItem(HOME_NOTICES_KEY, JSON.stringify({ uid, savedAt: Date.now(), timeZone: clock.timeZone,
          streak: clock.unavailable ? null : { current: clock.streak.current || 0, best: clock.streak.best || 0, lastDate: clock.streak.lastDate || null, lastDay: clock.streak.lastDay ?? null },
          pushChecked: streakUi.pushChecked, pushEnabled: streakUi.pushEnabled, pushElsewhere: streakUi.pushElsewhere }));
      } catch {}
    }
    function restoreHomeNotices(uid) {
      try {
        const saved = JSON.parse(localStorage.getItem(HOME_NOTICES_KEY));
        if (!saved || saved.uid !== uid || !(Date.now() - saved.savedAt < 14 * 864e5) || saved.timeZone !== DEFAULT_TIME_ZONE) return;
        if (state.clock?.uid !== uid) state.clock = { uid, timeZone: saved.timeZone, streak: saved.streak ? { ...emptyStreak(saved.timeZone), ...saved.streak } : null, unavailable: !saved.streak, restored: true };
        if (!streakUi.pushChecked && saved.pushChecked === true) { streakUi.pushChecked = true; streakUi.pushEnabled = saved.pushEnabled === true; streakUi.pushElsewhere = saved.pushElsewhere === true; }
        renderStreakCard();
      } catch {}
    }
    function forgetHomeNotices() { try { localStorage.removeItem(HOME_NOTICES_KEY); } catch {} }
    function renderStreakCard() {
      saveHomeNotices();
      const card = document.getElementById("streakCard");
      const clock = state.clock?.uid === state.member?.uid ? state.clock : null;
      card.classList.toggle("hidden", !clock || clock.unavailable);
      if (!clock || clock.unavailable) { renderPushReminder(); renderHomeTiles(); return; }
      const zone = clock.timeZone, today = localDate(zone), status = streakStatus(clock.streak, today);
      document.getElementById("streakCount").textContent = status.current ? streakCopy("count", { n: status.current }) : streakCopy("none");
      document.getElementById("streakBest").textContent = status.best ? streakCopy("best", { n: status.best }) : "";
      const message = status.state === "done" ? streakCopy("done")
        : status.state === "at-risk" ? streakCopy("atRisk", { time: streakTimeLeft(minutesUntilMidnight(zone)) })
        : status.state === "broken" ? streakCopy("broken", { n: status.lost })
        : streakCopy("start");
      const messageElement = document.getElementById("streakMessage");
      messageElement.textContent = message;
      card.classList.toggle("at-risk", status.state === "at-risk");
      card.classList.toggle("urgent", status.state === "at-risk" && localHour(zone) >= DEFAULT_REMINDER_HOUR);
      document.getElementById("streakZone").textContent = streakCopy("zone");
      const support = pushSupport(), reminderButton = document.getElementById("streakReminderButton");
      // Turning reminders on lives in the home reminder card; the streak card only offers turning them off.
      reminderButton.classList.toggle("hidden", support !== "ok" || !streakUi.pushEnabled);
      reminderButton.disabled = streakUi.busy;
      reminderButton.textContent = streakUi.busy ? streakCopy("working") : streakCopy(streakUi.pushEnabled ? "remindOff" : "remindOn");
      const note = streakUi.note ? streakCopy(streakUi.note) : support === "ios" && !streakUi.pushElsewhere ? streakCopy("remindIos")
        : support === "ok" && streakUi.pushEnabled ? streakCopy("remindActive", { hour: DEFAULT_REMINDER_HOUR }) : "";
      const noteElement = document.getElementById("streakReminderNote");
      noteElement.textContent = note;
      noteElement.classList.toggle("hidden", !note);
      renderPushReminder(support);
      renderHomeTiles();
    }
    // Middle of the two home tiles: today's time left / status, and what kinds of ideas members send.
    const HOME_TILE_TEXT = {
      "zh-Hant":{todo:"還沒提交",done:"今天完成了",left:"{time}後換日",chip1:"拍攝地點",chip2:"任務碼",chip3:"驗證方式",pool:"採用的點子會進入每日任務池"},
      en:{todo:"Not submitted yet",done:"Done for today",left:"Resets in {time}",chip1:"Photo spot",chip2:"Task code",chip3:"Proof idea",pool:"Accepted ideas join the daily task pool"},
      ja:{todo:"まだ未提出",done:"今日は完了",left:"あと{time}で切り替え",chip1:"撮影場所",chip2:"タスクコード",chip3:"認証アイデア",pool:"採用されたアイデアは毎日のタスクに加わります"},
      ko:{todo:"아직 제출 전",done:"오늘 완료",left:"{time} 후 초기화",chip1:"촬영 장소",chip2:"미션 코드",chip3:"인증 아이디어",pool:"채택된 아이디어는 일일 미션에 추가돼요"},
      vi:{todo:"Chưa nộp",done:"Hôm nay đã xong",left:"Đổi ngày sau {time}",chip1:"Địa điểm chụp",chip2:"Mã nhiệm vụ",chip3:"Ý tưởng xác minh",pool:"Ý tưởng được chọn sẽ vào kho nhiệm vụ hằng ngày"},
      ms:{todo:"Belum dihantar",done:"Selesai hari ini",left:"Bertukar dalam {time}",chip1:"Lokasi bergambar",chip2:"Kod tugasan",chip3:"Idea pengesahan",pool:"Idea yang diterima masuk ke kumpulan tugasan harian"},
      fil:{todo:"Hindi pa naipapasa",done:"Tapos na ngayon",left:"Magre-reset sa {time}",chip1:"Photo spot",chip2:"Task code",chip3:"Ideya sa pag-verify",pool:"Napupunta sa daily task pool ang tinanggap na ideya"}
    };
    function homeTileText(key) {
      const language = document.getElementById("languageSelect")?.value || "zh-Hant";
      return (HOME_TILE_TEXT[language] || HOME_TILE_TEXT.en)[key] ?? HOME_TILE_TEXT["zh-Hant"][key];
    }
    function renderHomeTiles() {
      document.querySelectorAll("[data-tile]").forEach(element => {
        const text = homeTileText(element.dataset.tile), label = element.querySelector(":scope > span");
        // Chips keep their line icon (<i>) and only swap the label.
        if (label) label.textContent = text; else element.textContent = text;
      });
      const box = document.getElementById("taskTileStatus"), uid = state.member?.uid;
      const clock = state.clock?.uid === uid ? state.clock : null;
      box.classList.toggle("hidden", !clock || clock.unavailable);
      if (!clock || clock.unavailable) return;
      const zone = clock.timeZone, done = streakStatus(clock.streak, localDate(zone)).state === "done";
      const minutes = minutesUntilMidnight(zone);
      box.classList.toggle("done", done);
      document.getElementById("taskTileState").textContent = done ? homeTileText("done") : homeTileText("todo");
      box.title = homeTileText("left").replace("{time}", streakTimeLeft(minutes));
      tickHomeCountdown();
    }
    // The today ring counts down to the day rollover second by second (HH:MM:SS) while nothing is submitted (6.0.2).
    function secondsUntilMidnight(zone, now = new Date()) {
      // Time zones in use are whole-minute offsets, so the local second equals the UTC second.
      return Math.max(0, minutesUntilMidnight(zone, now) * 60 - now.getUTCSeconds());
    }
    function homeCountdownText(seconds) {
      const pad = value => String(value).padStart(2, "0");
      return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
    }
    var countdownDay = ""; // var: renderHomeTiles can run before this line during start-up
    function tickHomeCountdown() {
      const box = document.getElementById("taskTileStatus");
      if (!box || box.classList.contains("hidden")) return;
      const done = box.classList.contains("done"), zone = state.clock?.timeZone;
      const seconds = done ? 0 : secondsUntilMidnight(zone);
      const time = document.getElementById("taskTileTime"), text = done ? "✓" : homeCountdownText(seconds);
      if (time.textContent !== text) time.textContent = text;
      document.getElementById("taskTileRing").setAttribute("stroke-dasharray", `${done ? 100 : Math.max(0.5, seconds / 864).toFixed(2)} 100`);
      // At the rollover refresh the streak card once so "done" flips back to "to do" for the new day.
      const today = localDate(zone);
      if (countdownDay && countdownDay !== today) { countdownDay = today; renderStreakCard(); return; }
      countdownDay = today;
    }
    setInterval(() => { if (!document.hidden && state.member) tickHomeCountdown(); }, 1000);
    document.getElementById("languageSelect")?.addEventListener("change", renderHomeTiles);
    // Size the home tiles to the screen (4.9.1). CSS 100dvh is not trusted: in Android home-screen apps it can report the
    // whole screen including the status and navigation bars, which pushed the tiles below the bottom edge. Instead measure
    // the visible height and where the hero starts, and set the hero height in px. Re-measured on every layout change.
    (() => {
      const hero = document.querySelector("#dashboardPage .member-hero"), bar = document.querySelector("#dashboardPage > .topbar");
      if (!hero || !bar) return;
      const root = document.documentElement;
      let lastTop = -1, lastFit = -1, queued = false;
      const typing = () => { const el = document.activeElement; return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)); };
      const visibleHeight = () => {
        const heights = [window.innerHeight, root.clientHeight];
        const vv = window.visualViewport;
        // The visual viewport shrinks for the keyboard and pinch zoom; only trust it when neither applies.
        if (vv && Math.abs(vv.scale - 1) < 0.01 && !typing()) heights.push(vv.height);
        return Math.min(...heights.filter(h => h > 0));
      };
      const measure = () => {
        queued = false;
        const rect = hero.getBoundingClientRect();
        if (!rect.width) return; // home not on screen
        const top = Math.round(rect.top + window.scrollY), view = Math.floor(visibleHeight());
        if (top <= 0 || !view) return;
        if (top !== lastTop) { lastTop = top; root.style.setProperty("--hero-top", `${top}px`); }
        if (typing() && lastFit > 0) return; // keep the size while the keyboard is up
        const fit = view - top;
        if (fit !== lastFit) { lastFit = fit; root.style.setProperty("--home-fit", `${fit}px`); }
      };
      const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(measure); } };
      if ("ResizeObserver" in window) { const observer = new ResizeObserver(schedule); observer.observe(bar); observer.observe(root); }
      addEventListener("resize", schedule, { passive: true });
      addEventListener("orientationchange", () => setTimeout(schedule, 250));
      addEventListener("pageshow", schedule);
      window.visualViewport?.addEventListener("resize", schedule, { passive: true });
      document.addEventListener("visibilitychange", () => { if (!document.hidden) schedule(); });
      document.fonts?.ready.then(schedule);
      schedule(); setTimeout(schedule, 400); setTimeout(schedule, 1500);
    })();
    document.addEventListener("visibilitychange", () => { if (!document.hidden && state.member) renderHomeTiles(); });
    setInterval(() => { if (!document.hidden && state.member) renderHomeTiles(); }, 60000);
    renderHomeTiles();
    const pushNudgeKey = uid => `lockspace-push-nudge-${uid}`;
    function pushNudgeDismissed(uid) { try { return Number(localStorage.getItem(pushNudgeKey(uid)) || 0) > Date.now(); } catch { return false; } }
    // Home reminder card: suggest daily push reminders until they are on (or dismissed for a week).
    function renderPushReminder(support = pushSupport()) {
      const card = document.getElementById("pushReminder"), uid = state.member?.uid;
      const clock = state.clock?.uid === uid ? state.clock : null;
      const show = Boolean(uid && clock && !clock.unavailable) && !streakUi.pushElsewhere && (support === "ok" && streakUi.pushChecked && (!streakUi.pushEnabled || streakUi.busy) || support === "ios") && (streakUi.busy || Boolean(streakUi.note) || !pushNudgeDismissed(uid));
      card.classList.toggle("hidden", !show);
      if (!show) return;
      document.getElementById("pushReminderText").textContent = streakUi.note ? streakCopy(streakUi.note)
        : support === "ios" ? streakCopy("remindIosShort") : streakCopy("remindPrompt", { hour: DEFAULT_REMINDER_HOUR });
      const button = document.getElementById("pushReminderButton");
      button.classList.toggle("hidden", support !== "ok");
      button.disabled = streakUi.busy;
      button.textContent = streakUi.busy ? streakCopy("working") : streakCopy("remindOn");
      const dismiss = document.getElementById("pushReminderDismiss");
      dismiss.setAttribute("aria-label", streakCopy("dismiss"));
      dismiss.title = streakCopy("dismiss");
    }
    document.getElementById("pushReminderButton").addEventListener("click", toggleReminders);
    document.getElementById("pushReminderDismiss").addEventListener("click", () => {
      const uid = state.member?.uid;
      if (!uid) return;
      try { localStorage.setItem(pushNudgeKey(uid), String(Date.now() + 7 * 864e5)); } catch {}
      streakUi.note = "";
      renderPushReminder();
    });
    async function pushRegistration() {
      return navigator.serviceWorker.getRegistration("./");
    }
    // First time the member opens the app (signed in, push supported, never asked by the browser):
    // ask once whether to turn notifications on. The browser's own prompt needs the tap on 開啟通知.
    const pushAskKey = uid => `lockspace-push-asked-${uid}`;
    function maybeAskForPush(uid) {
      if (pushSupport() !== "ok" || Notification.permission !== "default") return;
      try { if (localStorage.getItem(pushAskKey(uid))) return; } catch { return; }
      const dialog = document.getElementById("pushAskDialog");
      // Another dialog (e.g. the onboarding tour) is up: ask on a later visit instead.
      if (dialog.open || document.querySelector("dialog[open]")) return;
      try { localStorage.setItem(pushAskKey(uid), String(Date.now())); } catch {}
      const language = currentPushLanguage();
      document.getElementById("pushAskTitle").textContent = pushSettingsText(language, "askTitle");
      document.getElementById("pushAskBody").textContent = pushSettingsText(language, "askBody");
      document.getElementById("pushAskYes").textContent = pushSettingsText(language, "askYes");
      document.getElementById("pushAskLater").textContent = pushSettingsText(language, "askLater");
      dialog.showModal();
    }
    document.getElementById("pushAskYes").addEventListener("click", () => {
      document.getElementById("pushAskDialog").close();
      const uid = state.member?.uid;
      if (uid && !streakUi.pushEnabled) pushSettings.enableNow(uid).catch(error => console.warn("Push could not be turned on.", error));
    });
    document.getElementById("pushAskLater").addEventListener("click", () => document.getElementById("pushAskDialog").close());
    function currentPushLanguage() { return document.getElementById("languageSelect").value || "zh-Hant"; }
    async function syncPushLanguage(uid) {
      try { await setDoc(doc(db, "pushSubscriptions", uid), { language: currentPushLanguage(), updatedAt: serverTimestamp() }, { merge: true }); }
      catch (error) { console.warn("Push language could not be updated.", error); }
    }
    document.getElementById("languageSelect").addEventListener("change", () => {
      const uid = state.member?.uid;
      if (uid && streakUi.pushEnabled) void syncPushLanguage(uid);
    });
    async function refreshPushState(uid) {
      const support = pushSupport();
      if (support !== "ok" && support !== "ios") return;
      try {
        // The account's device record: if it points at another device, pushes are already on
        // for this account, so neither the ask dialog nor the home reminder card should nag here.
        const stored = await getDoc(doc(db, "pushSubscriptions", uid));
        const storedEndpoint = stored.exists() ? stored.data().endpoint : "";
        if (support === "ios") {
          if (state.member?.uid !== uid) return;
          streakUi.pushElsewhere = Boolean(storedEndpoint);
          renderStreakCard();
          return;
        }
        const registration = await pushRegistration();
        // Phones keep an old service worker for a long time; check for a newer sw.js on every visit
        // so notification icons (badge) stay current.
        registration?.update().catch(() => {});
        const subscription = await registration?.pushManager.getSubscription();
        let enabled = false;
        if (subscription && Notification.permission === "granted") {
          enabled = Boolean(storedEndpoint) && storedEndpoint === subscription.endpoint;
          // Pushes are written in the language stored here: keep it in step with the site language.
          if (enabled && stored.data().language !== currentPushLanguage()) void syncPushLanguage(uid);
        }
        if (state.member?.uid !== uid) return;
        streakUi.pushEnabled = enabled;
        streakUi.pushElsewhere = !enabled && Boolean(storedEndpoint);
        streakUi.pushChecked = true;
        renderStreakCard();
        if (!enabled && !streakUi.pushElsewhere) maybeAskForPush(uid);
      } catch (error) { console.warn("Push reminder state could not be read.", error); }
    }
    function pushKeyBytes(base64) {
      const padded = (base64 + "=".repeat((4 - base64.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/");
      return Uint8Array.from(atob(padded), character => character.charCodeAt(0));
    }
    async function toggleReminders() {
      const uid = state.member?.uid, clock = state.clock;
      if (!uid || streakUi.busy || !clock || clock.uid !== uid || pushSupport() !== "ok") return;
      streakUi.busy = true; streakUi.note = ""; renderStreakCard();
      try {
        if (streakUi.pushEnabled) {
          const subscription = await (await pushRegistration())?.pushManager.getSubscription();
          await deleteDoc(doc(db, "pushSubscriptions", uid));
          await subscription?.unsubscribe().catch(() => {});
          streakUi.pushEnabled = false;
          streakUi.pushElsewhere = false;
        } else {
          const permission = await Notification.requestPermission();
          if (permission !== "granted") { streakUi.note = "remindDenied"; return; }
          await navigator.serviceWorker.register("sw.js", { scope: "./", updateViaCache: "none" });
          const registration = await navigator.serviceWorker.ready;
          const subscription = await registration.pushManager.getSubscription()
            || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKeyBytes(PUSH_PUBLIC_KEY) });
          const json = subscription.toJSON();
          if (state.member?.uid !== uid) return;
          await setDoc(doc(db, "pushSubscriptions", uid), {
            endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth,
            timeZone: clock.timeZone, reminderHour: DEFAULT_REMINDER_HOUR,
            language: document.getElementById("languageSelect").value || "zh-Hant",
            lastSentDate: "", updatedAt: serverTimestamp()
          });
          streakUi.pushEnabled = true;
          streakUi.pushElsewhere = false;
        }
      } catch (error) {
        console.warn("Push reminder could not be changed.", error);
        if (state.member?.uid === uid) streakUi.note = "remindFailed";
      } finally {
        streakUi.busy = false;
        if (state.member?.uid === uid) renderStreakCard();
      }
    }
    // 我的帳號 → 推播通知: this device's push on/off and which activity pushes to get (push-settings.js).
    const pushSettings = createPushSettings({
      root: document.getElementById("pushSettingsBody"), db, publicKey: PUSH_PUBLIC_KEY,
      fs: { doc, getDoc, setDoc, deleteDoc, serverTimestamp },
      language: () => document.getElementById("languageSelect").value || "zh-Hant",
      // Keep the home reminder card and streak card in step with a change made here.
      onDeviceChange: uid => { void refreshPushState(uid); }
    });
    function renderPushSettingsCopy() {
      const language = document.getElementById("languageSelect").value || "zh-Hant";
      document.getElementById("pushSettingsButton").textContent = pushSettingsText(language, "menu");
      document.getElementById("pushSettingsTitle").textContent = pushSettingsText(language, "title");
      document.getElementById("pushSettingsClose").textContent = pushSettingsText(language, "close");
      pushSettings.render();
    }
    document.getElementById("pushSettingsButton").addEventListener("click", () => {
      const uid = state.member?.uid;
      if (!uid) return;
      document.querySelector(".account-menu").open = false;
      renderPushSettingsCopy();
      const dialog = document.getElementById("pushSettingsDialog");
      if (!dialog.open) dialog.showModal();
      void pushSettings.load(uid);
    });
    document.getElementById("pushSettingsClose").addEventListener("click", () => document.getElementById("pushSettingsDialog").close());
    document.getElementById("languageSelect").addEventListener("change", renderPushSettingsCopy);
    renderPushSettingsCopy();
    // Stop pushes for this device before the session ends, so a shared device is not reminded for another member.
    async function removeDeviceReminders(uid) {
      if (!streakUi.pushEnabled || pushSupport() !== "ok") return;
      const subscription = await (await pushRegistration())?.pushManager.getSubscription();
      await deleteDoc(doc(db, "pushSubscriptions", uid));
      await subscription?.unsubscribe();
    }

    // Public verification badge: a signed-out page (badge.html?b=<id>) showing only the streak and dates.
    const badgeState = { uid: null, request: 0, loaded: false, badges: [], busy: "", message: "", error: false };
    function badgeLanguage() { return document.getElementById("languageSelect")?.value || "zh-Hant"; }
    function badgeText(key) { return badgeCopy(badgeLanguage(), key); }
    function badgeUrl(id) { return new URL(`badge.html?b=${encodeURIComponent(id)}`, location.href).href; }
    function memberBadgeApproved() { return memberVerified(); }
    function resetBadgeState(uid) {
      ++badgeState.request;
      Object.assign(badgeState, { uid, loaded: false, badges: [], busy: "", message: "", error: false });
    }
    async function loadBadges(uid) {
      const snapshot = await getDocs(query(collection(db, "publicBadges"), where("ownerId", "==", uid)));
      return snapshot.docs.map(item => ({ id: item.id, ref: item.ref, ...item.data() }));
    }
    // The member's own badges: from the open badge dialog if loaded, otherwise one query.
    async function ownBadges(uid) {
      if (badgeState.uid === uid && badgeState.loaded) return badgeState.badges;
      return loadBadges(uid);
    }
    // Copy the streak record onto badges that disagree with it (e.g. badges made before v0.33.0).
    async function syncOwnBadges(uid, streak, badges) {
      const fields = badgeFromStreak(streak);
      const stale = (badges || await ownBadges(uid)).filter(badge => !badgeMatches(badge, fields));
      if (!stale.length) return false;
      const batch = writeBatch(db);
      for (const badge of stale) batch.set(badge.ref, { ...fields, updatedAt: serverTimestamp() }, { merge: true });
      await batch.commit();
      for (const badge of stale) { Object.assign(badge, fields); rememberOwnerBadge(uid, badge); }
      return true;
    }
    function renderBadge() {
      const dialog = document.getElementById("badgeDialog");
      const badge = badgeState.badges[0];
      const busy = Boolean(badgeState.busy);
      document.getElementById("badgeDialogTitle").textContent = badgeText("dialogTitle");
      document.getElementById("closeBadge").textContent = badgeLanguage() === "zh-Hant" ? "關閉" : "Close";
      document.getElementById("badgeButton").textContent = badgeText("menu");
      document.getElementById("badgeIntro").textContent = badgeText("intro");
      const message = document.getElementById("badgeMessage");
      message.textContent = badgeState.busy ? badgeText(badgeState.busy) : badgeState.message || (!badgeState.loaded ? badgeText("loading") : !badge && !memberBadgeApproved() ? badgeText("needApproval") : "");
      message.classList.toggle("error", badgeState.error && !busy);
      const showBadge = badgeState.loaded && Boolean(badge);
      document.getElementById("badgeSummary").classList.toggle("hidden", !showBadge);
      document.getElementById("badgeLinkField").classList.toggle("hidden", !showBadge);
      for (const id of ["badgeRevoke", "badgePreview", "badgeCopy"]) document.getElementById(id).classList.toggle("hidden", !showBadge);
      document.getElementById("badgeShare").classList.toggle("hidden", !showBadge || typeof navigator.share !== "function");
      document.getElementById("badgeEnable").classList.toggle("hidden", !badgeState.loaded || Boolean(badge) || !memberBadgeApproved());
      document.getElementById("badgeEnable").textContent = badgeText("enable");
      document.getElementById("badgeRevoke").textContent = badgeText("revoke");
      document.getElementById("badgePreview").textContent = badgeText("preview");
      document.getElementById("badgeShare").textContent = badgeText("share");
      document.getElementById("badgeCopy").textContent = badgeText("copy");
      document.getElementById("badgeLinkLabel").textContent = badgeText("linkLabel");
      dialog.querySelectorAll(".modal-actions button").forEach(button => { button.disabled = busy; });
      if (!showBadge) return;
      const view = badgeStatus(badge, taipeiDate());
      const language = badgeLanguage();
      document.getElementById("badgeSummaryCount").textContent = String(view.streak);
      document.getElementById("badgeSummaryLabel").textContent = `${view.state === "ended" ? badgeText("lastRun") : badgeText("days")} · ${badgeText(view.state)}`;
      document.getElementById("badgeSummaryState").textContent = view.streak ? `${badgeText("started")} ${formatBadgeDate(view.startDate, language)} · ${badgeText("latest")} ${formatBadgeDate(view.lastDate, language)}` : "";
      const url = badgeUrl(badge.id);
      document.getElementById("badgeLink").value = url;
      document.getElementById("badgePreview").href = url;
    }
    async function openBadge() {
      const uid = state.member?.uid;
      if (!uid || auth.currentUser?.uid !== uid) return;
      if (badgeState.uid !== uid) resetBadgeState(uid);
      badgeState.message = ""; badgeState.error = false;
      // The dashboard already read this member's badge: show it at once, then confirm in the background.
      const known = ownerBadges.get(uid);
      if (!badgeState.loaded && known) {
        badgeState.badges = known.badge ? [{ ...known.badge, ownerId: uid, ref: doc(db, "publicBadges", known.badge.id) }] : [];
        badgeState.loaded = true;
      }
      const dialog = document.getElementById("badgeDialog");
      renderBadge();
      if (!dialog.open) dialog.showModal();
      const request = ++badgeState.request;
      try {
        const badges = await loadBadges(uid);
        if (request !== badgeState.request || badgeState.uid !== uid) return;
        badgeState.badges = badges; badgeState.loaded = true;
        rememberOwnerBadge(uid, badges[0] || null);
        renderBadge();
        // Catch up if the badge holds different numbers from the home-page streak.
        const clock = await ensureMemberClock().catch(() => null);
        if (clock?.streak && clock.uid === uid && memberBadgeApproved() && request === badgeState.request) {
          if (await syncOwnBadges(uid, clock.streak, badges).catch(() => false) && request === badgeState.request) renderBadge();
        }
      } catch (error) {
        console.warn("Badge settings could not be loaded.", error);
        if (request !== badgeState.request) return;
        badgeState.loaded = true; badgeState.message = badgeText("loadFailed"); badgeState.error = true;
        renderBadge();
      }
    }
    async function enableBadge() {
      const uid = state.member?.uid;
      if (!uid || badgeState.uid !== uid || badgeState.busy || badgeState.badges.length) return;
      badgeState.busy = "enabling"; ++badgeState.request; badgeState.message = ""; badgeState.error = false; renderBadge();
      const reference = doc(db, "publicBadges", newBadgeId());
      try {
        // The badge starts with the member's current streak, not from zero.
        const clock = await ensureMemberClock();
        if (!clock?.streak || clock.uid !== uid) throw new Error("streak-unavailable");
        const fields = badgeFromStreak(clock.streak);
        await setDoc(reference, { ownerId: uid, ...fields, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        if (badgeState.uid !== uid) return;
        badgeState.badges = [{ id: reference.id, ref: reference, ownerId: uid, ...fields }];
        rememberOwnerBadge(uid, badgeState.badges[0]);
      } catch (error) {
        console.warn("Badge could not be created.", error);
        if (badgeState.uid === uid) { badgeState.message = badgeText("writeFailed"); badgeState.error = true; }
      } finally {
        if (badgeState.uid === uid) { badgeState.busy = ""; renderBadge(); }
      }
    }
    async function revokeBadge() {
      const uid = state.member?.uid;
      if (!uid || badgeState.uid !== uid || badgeState.busy || !badgeState.badges.length) return;
      if (!confirm(badgeText("revokeConfirm"))) return;
      badgeState.busy = "revoking"; ++badgeState.request; badgeState.message = ""; badgeState.error = false; renderBadge();
      try {
        await Promise.all(badgeState.badges.map(badge => deleteDoc(badge.ref)));
        if (badgeState.uid !== uid) return;
        badgeState.badges = []; badgeState.message = badgeText("revoked");
        rememberOwnerBadge(uid, null);
      } catch (error) {
        console.warn("Badge could not be removed.", error);
        if (badgeState.uid === uid) { badgeState.message = badgeText("writeFailed"); badgeState.error = true; }
      } finally {
        if (badgeState.uid === uid) { badgeState.busy = ""; renderBadge(); }
      }
    }
    async function copyBadgeLink() {
      const input = document.getElementById("badgeLink");
      try { await navigator.clipboard.writeText(input.value); }
      catch { input.select(); document.execCommand?.("copy"); }
      badgeState.message = badgeText("copied"); badgeState.error = false; renderBadge();
    }
    async function shareBadgeLink() {
      const url = document.getElementById("badgeLink").value;
      try { await navigator.share({ title: badgeText("pageTitle"), url }); } catch {}
    }
    // Streak chips on feed cards, member profiles and the member's own dashboard.
    // Only members who turned the public badge on have one; ended streaks are not shown.
    const ownerBadges = new Map(); // uid -> { badge|null, at }
    const OWNER_BADGE_TTL = 60000;
    function rememberOwnerBadge(uid, badge) {
      ownerBadges.set(uid, { badge: badge ? { id: badge.id, streak: badge.streak, startDate: badge.startDate, lastDate: badge.lastDate } : null, at: Date.now() });
      if (uid === state.member?.uid) renderOwnBadgeChip();
      if (state.member && state.posts.some(post => post.ownerId === uid)) renderFeed();
    }
    async function loadOwnerBadges(uids, { force = false } = {}) {
      const viewer = state.member?.uid;
      const wanted = [...new Set(uids.filter(Boolean))].filter(uid => force || !ownerBadges.has(uid) || Date.now() - ownerBadges.get(uid).at > OWNER_BADGE_TTL);
      if (!viewer || !wanted.length) return;
      try {
        const found = new Map();
        for (let index = 0; index < wanted.length; index += 30) {
          const snapshot = await withTimeout(getDocs(query(collection(db, "publicBadges"), where("ownerId", "in", wanted.slice(index, index + 30)))), 12000, "badge-load-timeout");
          for (const item of snapshot.docs) {
            const data = item.data();
            const current = found.get(data.ownerId);
            if (!current || (data.lastDate || "") > (current.lastDate || "")) found.set(data.ownerId, { id: item.id, ...data });
          }
        }
        if (state.member?.uid !== viewer) return;
        const at = Date.now();
        for (const uid of wanted) ownerBadges.set(uid, { badge: found.get(uid) || null, at });
        if (wanted.includes(viewer)) renderOwnBadgeChip();
        if (state.posts.some(post => wanted.includes(post.ownerId))) renderFeed();
      } catch (error) {
        console.warn("Member badges could not be loaded.", error);
      }
    }
    function liveBadge(uid) {
      const badge = ownerBadges.get(uid)?.badge;
      if (!badge) return null;
      const view = badgeStatus(badge, taipeiDate());
      return view.state === "active" || view.state === "pending" ? { ...view, id: badge.id } : null;
    }
    function badgeChipHtml(uid) {
      const view = liveBadge(uid);
      if (!view) return "";
      return `<a class="badge-chip ${view.state}" href="${escapeHtml(badgeUrl(view.id))}" target="_blank" rel="noopener" title="${escapeHtml(badgeText("chipTitle"))}" data-no-translate>${escapeHtml(badgeText("chip").replace("{n}", String(view.streak)))}</a>`;
    }
    function renderOwnBadgeChip() {
      const chip = document.getElementById("myBadgeChip");
      const view = state.member ? liveBadge(state.member.uid) : null;
      chip.classList.toggle("hidden", !view);
      if (!view) { chip.removeAttribute("href"); chip.textContent = ""; return; }
      chip.className = `badge-chip hero-badge-chip ${view.state}`;
      chip.href = badgeUrl(view.id);
      chip.title = badgeText("chipTitle");
      chip.textContent = badgeText("chip").replace("{n}", String(view.streak));
    }
    document.getElementById("badgeButton").textContent = badgeText("menu");
    document.getElementById("languageSelect")?.addEventListener("change", () => { renderOwnBadgeChip(); if (document.getElementById("badgeDialog").open) renderBadge(); else document.getElementById("badgeButton").textContent = badgeText("menu"); });

    function taipeiDate() {
      return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
    }

    function randomTaskCode() {
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const values = new Uint32Array(6);
      crypto.getRandomValues(values);
      return Array.from(values, value => alphabet[value % alphabet.length]).join("");
    }

    function formatTaskCode(code) {
      const value = String(code || "").replace(/\s/g, "").toUpperCase();
      return `${value.slice(0, 3)} ${value.slice(3, 6)}`.trim();
    }

    function normalizeTask(task) {
      if (!task || task.type !== "指定動作") return task;
      let instruction = String(task.instruction || "").trim();

      // Clean legacy v0.9.0 action text that still mixed in code-paper instructions.
      instruction = instruction
        .replace(/[，,；;]\s*[^。！？!?]*(?:任務碼|驗證碼)[^。！？!?]*[。！？!?]?$/u, "")
        .replace(/\s*[^。！？!?]*(?:任務碼紙條|驗證碼紙條)[^。！？!?]*[。！？!?]?$/u, "")
        .trim();

      return { ...task, instruction };
    }

    const pendingDailyTasks = new Map();
    // Days for which a read just now found no task yet, so the draw can skip a second read.
    const missingDailyTasks = new Set();
    function loadOrCreateDailyTask(kind = "code", options = {}) {
      const uid = state.member.uid, date = memberDate(), key = taskKey(uid, date, kind);
      const known = cachedTask(uid, date, kind);
      if (known) return Promise.resolve(normalizeTask(known));
      if (!pendingDailyTasks.has(key)) {
        const knownMissing = missingDailyTasks.delete(key);
        pendingDailyTasks.set(key, createDailyTask(uid, date, kind, { ...options, knownMissing })
          .then(task => { if (state.member?.uid === uid) state.dailyTasks.set(key, task); return task; })
          .finally(() => pendingDailyTasks.delete(key)));
      }
      return pendingDailyTasks.get(key);
    }
    async function createDailyTask(uid, date, kind = "code", { knownMissing = false, onDraw } = {}) {
      const key = taskKey(uid, date, kind);
      const reference = doc(db, "dailyMemberTasks", key);
      if (!knownMissing) {
        const existing = await getDoc(reference);
        if (existing.exists()) {
          const data = existing.data();
          if (kind !== "code" || data.type === CODE_TASK.type) return normalizeTask(data);
          // Before v4.12.0 the plain id held one randomly drawn task. A location task drawn there today
          // and already submitted stays as it was; one not yet submitted is replaced by today's code task.
          const submitted = await getDoc(doc(db, "submissions", key));
          if (submitted.exists()) return normalizeTask(data);
          await deleteDoc(reference);
        }
      }
      const selected = kind === "place" ? generateLockPhotoTask() : CODE_TASK;
      if (state.member?.uid !== uid) throw new Error("session-changed");
      const task = { ownerId: uid, taskDate: date, taskCode: randomTaskCode(), type: selected.type, instruction: selected.instruction, sourceIdeaId: selected.sourceIdeaId || "", createdAt: new Date().toISOString() };
      // Show the task while it is being saved; a refused save means another tab created it first.
      onDraw?.(normalizeTask(task));
      try {
        await setDoc(reference, task);
      } catch (error) {
        // A second tab may have assigned today's task while this tab was drawing.
        if (error.code !== "permission-denied") throw error;
        const assigned = await getDoc(reference);
        if (!assigned.exists()) throw error;
        return normalizeTask(assigned.data());
      }
      return normalizeTask(task);
    }

    // Member names are user content: keep them out of the page translator.
    function setGreeting(id, name, suffix) {
      const label = document.createElement("span");
      label.dataset.noTranslate = "";
      label.textContent = name;
      document.getElementById(id).replaceChildren(label, document.createTextNode(suffix));
    }
    const DATE_LOCALES = { "zh-Hant":"zh-TW", en:"en", ja:"ja-JP", ko:"ko-KR", vi:"vi-VN", ms:"ms-MY", fil:"fil-PH" };
    function memberLocale() {
      return DATE_LOCALES[document.getElementById("languageSelect")?.value] || "zh-TW";
    }
    // Feed times read as "3 小時前"; older than a day shows the date. The full Taipei time is in the title.
    function relativePostTime(iso) {
      const at = new Date(iso).getTime();
      if (!Number.isFinite(at)) return "";
      const minutes = Math.round((Date.now() - at) / 60000);
      if (minutes >= 1440 || minutes < -5) return new Date(at).toLocaleDateString(memberLocale(), { timeZone: memberTimeZone(), month: "numeric", day: "numeric" });
      const format = new Intl.RelativeTimeFormat(memberLocale(), { numeric: "auto" });
      return minutes < 60 ? format.format(-Math.max(0, minutes), "minute") : format.format(-Math.floor(minutes / 60), "hour");
    }
    function fullPostTime(iso) {
      const at = new Date(iso);
      return Number.isFinite(at.getTime()) ? at.toLocaleString(memberLocale(), { timeZone: memberTimeZone(), month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) : "";
    }
    function displayTaskType(type) {
      return { "用戶提供": "使用者提供", "驗證任務碼": "驗證碼任務", "鎖具外觀": "指定地點任務" }[type] || type;
    }

    function renderDailyTask() {
      const task = normalizeTask(state.dailyTask);
      state.dailyTask = task;
      const codeElement = document.getElementById("taskCode");
      const isCodeTask = task.type === "驗證任務碼";
      document.getElementById("taskType").textContent = displayTaskType(task.type) || "今日驗證";
      document.getElementById("taskInstruction").textContent = task.instruction;
      codeElement.textContent = isCodeTask ? formatTaskCode(task.taskCode) : "";
      codeElement.classList.toggle("hidden", !isCodeTask);
    }

    const TASK_IDEA_TEXT={
      "zh-Hant":{mine:"我的提案",reload:"重新載入",loading:"正在讀取你的提案…",empty:"你還沒有送出提案。",failed:"無法讀取提案，請重新載入。",saved:"提案列表更新失敗，仍顯示先前資料。",pending:"待審核",approved:"已通過",rejected:"已退回",submitted:"提交時間",noDate:"時間未提供",submit:"送出想法",sending:"正在送出想法…",short:"請至少輸入 6 個字。",long:"提案內容不得超過 180 個字。",success:"想法已送出，管理員會查看與評估。",writeFailed:"送出失敗，請稍後再試。",edit:"編輯",remove:"刪除",saveEdit:"儲存修改",cancelEdit:"取消編輯",editing:"正在編輯提案，修改後按「儲存修改」。",removeConfirm:"確定刪除這個提案？",updated:"提案已更新。",removed:"提案已刪除。"},
      en:{mine:"My proposals",reload:"Reload",loading:"Loading your proposals…",empty:"You have not submitted any proposals yet.",failed:"Could not load your proposals. Reload to try again.",saved:"Could not refresh your proposals. Previously loaded entries remain visible.",pending:"Pending review",approved:"Approved",rejected:"Returned",submitted:"Submitted",noDate:"Time unavailable",submit:"Submit idea",sending:"Submitting idea…",short:"Enter at least 6 characters.",long:"Keep your proposal within 180 characters.",success:"Your idea was submitted for administrator review.",writeFailed:"Could not submit your idea. Please try again.",edit:"Edit",remove:"Delete",saveEdit:"Save changes",cancelEdit:"Cancel editing",editing:"Editing your proposal. Tap Save changes when done.",removeConfirm:"Delete this proposal?",updated:"Proposal updated.",removed:"Proposal deleted."},
      ja:{mine:"自分の提案",reload:"再読み込み",loading:"提案を読み込み中…",empty:"まだ提案を送信していません。",failed:"提案を読み込めませんでした。再読み込みしてください。",saved:"提案一覧を更新できませんでした。以前のデータを表示しています。",pending:"審査待ち",approved:"承認済み",rejected:"差し戻し",submitted:"送信日時",noDate:"時刻は不明です",submit:"アイデアを送信",sending:"アイデアを送信中…",short:"6文字以上入力してください。",long:"提案は180文字以内にしてください。",success:"アイデアを送信しました。管理者が確認します。",writeFailed:"送信できませんでした。しばらくしてからもう一度お試しください。",edit:"編集",remove:"削除",saveEdit:"変更を保存",cancelEdit:"編集をやめる",editing:"提案を編集中です。終わったら「変更を保存」を押してください。",removeConfirm:"この提案を削除しますか？",updated:"提案を更新しました。",removed:"提案を削除しました。"},
      ko:{mine:"내 제안",reload:"새로고침",loading:"제안을 불러오는 중…",empty:"아직 제출한 제안이 없습니다.",failed:"제안을 불러오지 못했습니다. 새로고침해 주세요.",saved:"제안 목록을 갱신하지 못했습니다. 이전 데이터를 표시합니다.",pending:"검토 대기",approved:"승인됨",rejected:"반려됨",submitted:"제출 시각",noDate:"시간 정보 없음",submit:"아이디어 제출",sending:"아이디어를 제출하는 중…",short:"6자 이상 입력해 주세요.",long:"제안은 180자 이내로 작성해 주세요.",success:"아이디어를 제출했습니다. 관리자가 확인합니다.",writeFailed:"제출하지 못했습니다. 잠시 후 다시 시도해 주세요.",edit:"편집",remove:"삭제",saveEdit:"변경 저장",cancelEdit:"편집 취소",editing:"제안을 편집 중입니다. 끝나면 변경 저장을 누르세요.",removeConfirm:"이 제안을 삭제할까요?",updated:"제안을 수정했습니다.",removed:"제안을 삭제했습니다."},
      vi:{mine:"Đề xuất của tôi",reload:"Tải lại",loading:"Đang tải đề xuất của bạn…",empty:"Bạn chưa gửi đề xuất nào.",failed:"Không thể tải đề xuất. Hãy tải lại để thử lại.",saved:"Không thể làm mới đề xuất. Dữ liệu đã tải trước đó vẫn được hiển thị.",pending:"Chờ duyệt",approved:"Đã duyệt",rejected:"Bị trả lại",submitted:"Thời gian gửi",noDate:"Không có thời gian",submit:"Gửi ý tưởng",sending:"Đang gửi ý tưởng…",short:"Nhập ít nhất 6 ký tự.",long:"Đề xuất không được vượt quá 180 ký tự.",success:"Đã gửi ý tưởng. Quản trị viên sẽ xem xét.",writeFailed:"Không thể gửi. Vui lòng thử lại sau.",edit:"Sửa",remove:"Xóa",saveEdit:"Lưu thay đổi",cancelEdit:"Hủy sửa",editing:"Đang sửa đề xuất. Nhấn Lưu thay đổi khi xong.",removeConfirm:"Xóa đề xuất này?",updated:"Đã cập nhật đề xuất.",removed:"Đã xóa đề xuất."},
      ms:{mine:"Cadangan saya",reload:"Muat semula",loading:"Memuatkan cadangan anda…",empty:"Anda belum menghantar sebarang cadangan.",failed:"Cadangan tidak dapat dimuatkan. Muat semula untuk cuba lagi.",saved:"Cadangan tidak dapat disegarkan. Data yang dimuatkan sebelum ini masih dipaparkan.",pending:"Menunggu semakan",approved:"Diluluskan",rejected:"Dikembalikan",submitted:"Masa dihantar",noDate:"Masa tidak tersedia",submit:"Hantar idea",sending:"Menghantar idea…",short:"Masukkan sekurang-kurangnya 6 aksara.",long:"Cadangan tidak boleh melebihi 180 aksara.",success:"Idea anda telah dihantar. Pentadbir akan menyemaknya.",writeFailed:"Tidak dapat dihantar. Sila cuba lagi nanti.",edit:"Sunting",remove:"Padam",saveEdit:"Simpan perubahan",cancelEdit:"Batal sunting",editing:"Sedang menyunting cadangan. Tekan Simpan perubahan apabila selesai.",removeConfirm:"Padam cadangan ini?",updated:"Cadangan dikemas kini.",removed:"Cadangan dipadam."},
      fil:{mine:"Mga mungkahi ko",reload:"I-reload",loading:"Nilo-load ang iyong mga mungkahi…",empty:"Wala ka pang naipapadalang mungkahi.",failed:"Hindi ma-load ang mga mungkahi. I-reload at subukan muli.",saved:"Hindi ma-refresh ang mga mungkahi. Ipinapakita pa rin ang mga dating na-load.",pending:"Naghihintay ng review",approved:"Naaprubahan",rejected:"Ibinalik",submitted:"Oras ng pagpapadala",noDate:"Walang available na oras",submit:"Ipadala ang ideya",sending:"Ipinapadala ang ideya…",short:"Maglagay ng hindi bababa sa 6 na character.",long:"Hanggang 180 character lang ang mungkahi.",success:"Naipadala na ang iyong ideya. Rerepasuhin ito ng administrator.",writeFailed:"Hindi naipadala. Pakisubukan muli mamaya.",edit:"I-edit",remove:"Burahin",saveEdit:"I-save ang pagbabago",cancelEdit:"Kanselahin ang pag-edit",editing:"Ine-edit ang mungkahi. I-tap ang I-save kapag tapos na.",removeConfirm:"Burahin ang mungkahing ito?",updated:"Na-update ang mungkahi.",removed:"Nabura ang mungkahi."},
    };
    const ownTaskIdeas={ownerUid:null,request:0,writeRequest:0,items:[],loaded:false,status:"idle",message:"",submitting:false,editingId:""};
    function taskIdeaCopy(key){
      const language=document.getElementById("languageSelect").value||"zh-Hant",source=TASK_IDEA_TEXT["zh-Hant"][key];
      if(language==="zh-Hant")return source;
      return TRANSLATIONS[language]?.[source]||TASK_IDEA_TEXT[language]?.[key]||TASK_IDEA_TEXT.en[key]||source;
    }
    function taskIdeaUid(){const uid=state.member?.uid;return uid&&auth.currentUser?.uid===uid?uid:null}
    function taskIdeaDate(value){
      const date=value?new Date(value):null;
      if(!date||!Number.isFinite(date.getTime()))return escapeHtml(taskIdeaCopy("noDate"));
      let label;const options={timeZone:memberTimeZone(),year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"};
      try{label=new Intl.DateTimeFormat(document.getElementById("languageSelect").value||"zh-Hant",options).format(date)}catch{label=new Intl.DateTimeFormat("en",options).format(date)}
      return `<time datetime="${date.toISOString()}">${escapeHtml(label)}</time>`;
    }
    function resetOwnTaskIdeas(uid){
      if(ownTaskIdeas.ownerUid===uid)return;
      ownTaskIdeas.ownerUid=uid;++ownTaskIdeas.request;++ownTaskIdeas.writeRequest;ownTaskIdeas.items=[];ownTaskIdeas.loaded=false;ownTaskIdeas.status="idle";ownTaskIdeas.message="";ownTaskIdeas.submitting=false;ownTaskIdeas.editingId="";
      const form=document.getElementById("taskIdeaForm");form.reset();form.setAttribute("aria-busy","false");form.querySelector('[name="content"]').readOnly=false;
      const dialog=document.getElementById("taskIdeaDialog");if(dialog.open)dialog.close();renderTaskIdeaCopy();
    }
    function renderTaskIdeaCopy(){
      document.getElementById("myTaskIdeasTitle").textContent=taskIdeaCopy("mine");
      const reload=document.getElementById("refreshTaskIdeas"),list=document.getElementById("myTaskIdeasList"),status=document.getElementById("taskIdeaHistoryStatus");
      reload.textContent=taskIdeaCopy("reload");reload.disabled=ownTaskIdeas.status==="loading"||!taskIdeaUid();list.setAttribute("aria-busy",String(ownTaskIdeas.status==="loading"));
      const statusKey=ownTaskIdeas.status==="loading"?(ownTaskIdeas.loaded?"":"loading"):ownTaskIdeas.status==="error"?(ownTaskIdeas.loaded&&ownTaskIdeas.items.length?"saved":"failed"):ownTaskIdeas.loaded&&!ownTaskIdeas.items.length?"empty":"";
      status.classList.toggle("hidden",!statusKey);status.classList.toggle("error",ownTaskIdeas.status==="error");status.textContent=statusKey?taskIdeaCopy(statusKey):"";
      list.innerHTML=ownTaskIdeas.items.map(item=>{const kind=["approved","rejected"].includes(item.status)?item.status:"pending";const busy=ownTaskIdeas.submitting,edit=kind==="pending"?`<button class="text-button" type="button" data-idea-edit="${escapeHtml(item.id)}"${busy?" disabled":""}>${escapeHtml(taskIdeaCopy(ownTaskIdeas.editingId===item.id?"cancelEdit":"edit"))}</button>`:"";return `<article class="own-task-idea${ownTaskIdeas.editingId===item.id?" editing":""}"><div class="own-task-idea-head"><span class="own-task-idea-state ${kind}">${escapeHtml(taskIdeaCopy(kind))}</span><span>${escapeHtml(taskIdeaCopy("submitted"))} · ${taskIdeaDate(item.createdAt)}</span></div><p>${escapeHtml(item.content||"")}</p><div class="own-task-idea-actions">${edit}<button class="text-button danger" type="button" data-idea-remove="${escapeHtml(item.id)}"${busy?" disabled":""}>${escapeHtml(taskIdeaCopy("remove"))}</button></div></article>`}).join("");
      const form=document.getElementById("taskIdeaForm"),submit=document.getElementById("submitTaskIdeaButton"),message=document.getElementById("taskIdeaMessage");
      submit.textContent=taskIdeaCopy(ownTaskIdeas.submitting?"sending":ownTaskIdeas.editingId?"saveEdit":"submit");submit.disabled=ownTaskIdeas.submitting||!taskIdeaUid();form.setAttribute("aria-busy",String(ownTaskIdeas.submitting));form.querySelector('[name="content"]').readOnly=ownTaskIdeas.submitting;
      message.textContent=ownTaskIdeas.message?taskIdeaCopy(ownTaskIdeas.message):ownTaskIdeas.editingId?taskIdeaCopy("editing"):"";message.classList.toggle("error",["short","long","writeFailed"].includes(ownTaskIdeas.message));
    }
    function taskIdeaRead(promise){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("task_idea_read_timeout")),12000)})]).finally(()=>clearTimeout(timer))}
    async function loadOwnTaskIdeas(){
      const uid=taskIdeaUid();if(!uid)return false;
      resetOwnTaskIdeas(uid);const request=++ownTaskIdeas.request;ownTaskIdeas.status="loading";renderTaskIdeaCopy();
      try{
        const snapshot=await taskIdeaRead(getDocs(query(collection(db,"taskIdeas"),where("ownerId","==",uid))));
        if(request!==ownTaskIdeas.request||ownTaskIdeas.ownerUid!==uid||taskIdeaUid()!==uid)return false;
        ownTaskIdeas.items=snapshot.docs.map(item=>({id:item.id,...item.data()})).filter(item=>item.ownerId===uid).sort((a,b)=>{const right=Date.parse(b.createdAt)||0,left=Date.parse(a.createdAt)||0;return right-left||String(b.id).localeCompare(String(a.id))});
        ownTaskIdeas.loaded=true;ownTaskIdeas.status="ready";renderTaskIdeaCopy();return true;
      }catch{
        if(request!==ownTaskIdeas.request||ownTaskIdeas.ownerUid!==uid||taskIdeaUid()!==uid)return false;
        ownTaskIdeas.status="error";renderTaskIdeaCopy();return false;
      }
    }
    function openTaskIdeas(){
      const uid=taskIdeaUid();if(!uid)return;
      resetOwnTaskIdeas(uid);ownTaskIdeas.message="";renderTaskIdeaCopy();const dialog=document.getElementById("taskIdeaDialog");if(!dialog.open)dialog.showModal();void loadOwnTaskIdeas();
    }
    document.getElementById("refreshTaskIdeas").addEventListener("click",()=>void loadOwnTaskIdeas());
    // v6.1.0: members edit a pending idea (the form switches to 儲存修改) and delete any of their ideas.
    document.getElementById("myTaskIdeasList").addEventListener("click",event=>{
      const editButton=event.target.closest("[data-idea-edit]"),removeButton=event.target.closest("[data-idea-remove]");
      const form=document.getElementById("taskIdeaForm"),field=form.querySelector('[name="content"]');
      if(editButton&&!ownTaskIdeas.submitting){
        const item=ownTaskIdeas.items.find(entry=>entry.id===editButton.dataset.ideaEdit);
        if(!item)return;
        if(ownTaskIdeas.editingId===item.id){ownTaskIdeas.editingId="";form.reset()}
        else{ownTaskIdeas.editingId=item.id;field.value=item.content||"";field.focus()}
        ownTaskIdeas.message="";renderTaskIdeaCopy();
      }
      if(removeButton)void removeTaskIdea(removeButton.dataset.ideaRemove);
    });
    async function removeTaskIdea(id){
      const uid=taskIdeaUid(),index=ownTaskIdeas.items.findIndex(entry=>entry.id===id);
      if(!uid||index<0||ownTaskIdeas.submitting||!confirm(taskIdeaCopy("removeConfirm")))return;
      const removed=ownTaskIdeas.items[index];
      ownTaskIdeas.items.splice(index,1);
      if(ownTaskIdeas.editingId===id){ownTaskIdeas.editingId="";document.getElementById("taskIdeaForm").reset()}
      ownTaskIdeas.message="removed";renderTaskIdeaCopy();
      try{await deleteDoc(doc(db,"taskIdeas",id))}
      catch{if(ownTaskIdeas.ownerUid===uid&&!ownTaskIdeas.items.some(entry=>entry.id===id)){ownTaskIdeas.items.splice(Math.min(index,ownTaskIdeas.items.length),0,removed);ownTaskIdeas.message="writeFailed";renderTaskIdeaCopy()}}
    }
    document.getElementById("languageSelect").addEventListener("change",renderTaskIdeaCopy);
    onAuthStateChanged(auth,user=>resetOwnTaskIdeas(user?.uid||null));
    renderTaskIdeaCopy();

    async function submitTaskIdea(event) {
      event.preventDefault();
      const uid=taskIdeaUid();if(!uid||ownTaskIdeas.submitting)return;
      resetOwnTaskIdeas(uid);
      const form=event.currentTarget||document.getElementById("taskIdeaForm"),button=event.submitter||form.querySelector('button[type="submit"]');
      const field=form.querySelector('[name="content"]'),content=String(new FormData(form).get("content")||"").trim();
      if(content.length<6||content.length>180){ownTaskIdeas.message=content.length<6?"short":"long";renderTaskIdeaCopy();field.focus();return}
      if(ownTaskIdeas.editingId){
        const item=ownTaskIdeas.items.find(entry=>entry.id===ownTaskIdeas.editingId);
        if(!item||item.status&&item.status!=="pending"){ownTaskIdeas.editingId="";form.reset();renderTaskIdeaCopy();return}
        if(content===item.content){ownTaskIdeas.editingId="";form.reset();renderTaskIdeaCopy();return}
        ownTaskIdeas.submitting=true;ownTaskIdeas.message="sending";renderTaskIdeaCopy();
        try{await setDoc(doc(db,"taskIdeas",item.id),{content,updatedAt:serverTimestamp()},{merge:true});item.content=content;ownTaskIdeas.editingId="";form.reset();ownTaskIdeas.message="updated"}
        catch{ownTaskIdeas.message="writeFailed"}
        finally{ownTaskIdeas.submitting=false;renderTaskIdeaCopy()}
        return;
      }
      const writer=state.member,writeRequest=++ownTaskIdeas.writeRequest;ownTaskIdeas.submitting=true;ownTaskIdeas.message="sending";button.disabled=true;renderTaskIdeaCopy();let saved=false;
      try{
        const idea={ownerId:uid,displayName:writer.profile?.displayName||writer.account||writer.username||"會員",content,status:"pending",createdAt:new Date().toISOString()};
        const added=await addDoc(collection(db,"taskIdeas"),{...idea,updatedAt:serverTimestamp()});
        saved=true;
        // Show the saved idea right away instead of re-reading the whole list.
        if(writeRequest===ownTaskIdeas.writeRequest&&ownTaskIdeas.ownerUid===uid)ownTaskIdeas.items=[{id:added.id,...idea},...ownTaskIdeas.items.filter(item=>item.id!==added.id)];
        if(writeRequest===ownTaskIdeas.writeRequest&&ownTaskIdeas.ownerUid===uid&&taskIdeaUid()===uid){form.reset();ownTaskIdeas.message="success"}
      }catch{
        if(writeRequest===ownTaskIdeas.writeRequest&&ownTaskIdeas.ownerUid===uid&&taskIdeaUid()===uid)ownTaskIdeas.message="writeFailed";
      }finally{
        if(writeRequest===ownTaskIdeas.writeRequest&&ownTaskIdeas.ownerUid===uid&&taskIdeaUid()===uid){ownTaskIdeas.submitting=false;renderTaskIdeaCopy()}
      }
      // The saved idea is already listed; reading the full history again is only needed if it never loaded.
      if(saved&&!ownTaskIdeas.loaded&&writeRequest===ownTaskIdeas.writeRequest&&ownTaskIdeas.ownerUid===uid&&taskIdeaUid()===uid)await loadOwnTaskIdeas();
    }

    // Birth dates are private (memberPrivate/{uid}).
    function loadMemberBirthDate() {
      const uid = state.member?.uid;
      if (!uid) return Promise.resolve("");
      return getDoc(doc(db, "memberPrivate", uid)).then(snapshot => {
        const value = snapshot.exists() ? snapshot.data().birthDate || "" : "";
        if (state.member?.uid === uid && value) state.memberBirthDate = { uid, value };
        return value;
      }, () => "");
    }
    function editProfile() {
      const profile = state.member.profile;
      profileForm.reset();
      for (const [key, value] of Object.entries(profile)) {
        if (profileForm.elements[key] && typeof value === "string") profileForm.elements[key].value = value;
      }
      const uid = state.member.uid;
      const fillBirthDate = value => {
        if (!value || state.member?.uid !== uid || profileForm.elements.birthDate.value) return;
        profileForm.elements.birthDate.value = value;
        syncCustomFields();
      };
      if (state.memberBirthDate?.uid === uid) fillBirthDate(state.memberBirthDate.value);
      else void loadMemberBirthDate().then(fillBirthDate);
      profileForm.elements.adultConfirmed.checked = true;
      profileForm.elements.publicDataConsent.checked = true;
      profileForm.elements.proofRedacted.checked = true;
      // The special-category consent is only pre-ticked for members who already gave it (v6.5.0 or later).
      profileForm.elements.sensitiveDataConsent.checked = profile.consentPolicy === POLICY_VERSION;
      profileForm.elements.birthProof.required = false;
      syncCustomFields();
      setProfileMode(true);
      showOnly(registrationPage);
    }

    function setProfileMode(editing) {
      hideError("profileError");
      document.getElementById("profileBackButton").classList.toggle("hidden", !editing);
      // New accounts that only hold someone's key can skip the wearer profile.
      document.getElementById("keyholderSwitch").classList.toggle("hidden", editing);
      document.getElementById("profilePageTitle").textContent = editing ? "修改會員資料" : "完成會員註冊資料";
      document.getElementById("profilePageDescription").textContent = editing ? "更新你的會員檔案。" : "建立你的會員檔案。";
      document.getElementById("profileSubmitButton").textContent = editing ? "儲存" : "完成註冊並進入任務";
      // Registration is a one-section-at-a-time form with a progress bar; editing shows every section.
      profileForm.classList.toggle("stepped", !editing);
      // The lock-wearing proof is filed once at signup; later uploads go through the home gate.
      const lockStep = document.getElementById("lockProofStep");
      lockStep.classList.toggle("hidden", editing);
      profileForm.elements.lockProof.required = !editing;
      profileForm.elements.lockProofConfirmed.required = !editing;
      renderLockProofCopy();
      showProfileStep(0);
    }

    const profileSteps = [...profileForm.querySelectorAll(".form-step")];
    let profileStep = 0;
    function showProfileStep(index) {
      profileStep = Math.max(0, Math.min(profileSteps.length - 1, index));
      profileSteps.forEach((step, i) => step.classList.toggle("current", i === profileStep));
      profileForm.classList.toggle("first-step", profileStep === 0);
      profileForm.classList.toggle("last-step", profileStep === profileSteps.length - 1);
      const bar = document.getElementById("profileProgressBar");
      bar.querySelector(".form-progress-track span").style.width = `${((profileStep + 1) / profileSteps.length) * 100}%`;
      bar.querySelector("[data-progress-count]").textContent = `${profileStep + 1} / ${profileSteps.length}`;
      bar.querySelector("[data-progress-title]").textContent = profileSteps[profileStep].dataset.stepTitle;
    }
    // Required picker fields (custom selects and date pickers store their value in hidden inputs).
    const REQUIRED_PICKERS = [
      ["skinTone", "膚色", "skinToneOther"], ["bodyType", "身材", "bodyTypeOther"],
      ["deviceType", "鎖具類型"], ["lockBrand", "品牌", "lockBrandOther"],
      ["fitStatus", "合身狀態"], ["foreskinStatus", "包皮狀態"],
      ["lockingMethod", "鎖定方式", "lockingMethodOther"], ["wearSchedule", "配戴頻率"], ["experienceLevel", "經驗程度"],
      ["keyholderStatus", "持鑰狀態"], ["lockDate", "上鎖日期"], ["expectedUnlockDate", "預計開鎖日期"]
    ];
    function missingPicker(scope = profileForm) {
      const fields = profileForm.elements;
      for (const [name, label, other] of REQUIRED_PICKERS) {
        if (!scope.contains(fields[name])) continue;
        if (!fields[name].value) return `請填寫「${label}」。`;
        if (other && fields[name].value === "其他" && !fields[other].value.trim()) return `請簡要填寫「${label}」。`;
      }
      return null;
    }
    // Same required checks as the final submit, run per step so mistakes surface where they are.
    function profileStepError(step) {
      const fields = profileForm.elements;
      if (step.contains(fields.birthDate) && (!fields.birthDate.value || new Date(`${fields.birthDate.value}T00:00:00`) > adultCutoff)) return "請選擇出生日期（必須年滿 18 歲）。";
      const picker = missingPicker(step);
      if (picker) return picker;
      const invalid = [...step.querySelectorAll("input, textarea, select")].find(field => field.type !== "hidden" && !field.checkValidity());
      if (invalid) { invalid.reportValidity(); return ""; }
      return null;
    }
    document.getElementById("profileStepNext").addEventListener("click", () => {
      hideError("profileError");
      const error = profileStepError(profileSteps[profileStep]);
      if (error === "") return;
      if (error) { showError("profileError", error); return; }
      showProfileStep(profileStep + 1);
      profileForm.scrollIntoView({ block: "start" });
    });
    document.getElementById("profileStepBack").addEventListener("click", () => {
      hideError("profileError");
      showProfileStep(profileStep - 1);
      profileForm.scrollIntoView({ block: "start" });
    });

    function setupCustomSelects() {
      document.querySelectorAll("[data-custom-select]").forEach(select => {
        const trigger = select.querySelector(".select-trigger");
        const menu = select.querySelector(".option-menu");
        const input = select.querySelector('input[type="hidden"]');
        const close = () => { menu.classList.add("hidden"); trigger.setAttribute("aria-expanded", "false"); };
        const options = [...menu.querySelectorAll("[data-value]")];
        const fieldLabel = select.closest("label")?.firstChild?.textContent?.trim() || select.dataset.customSelect;
        menu.id = `options-${select.dataset.customSelect}`;
        menu.setAttribute("aria-label", fieldLabel);
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-controls", menu.id);
        trigger.setAttribute("aria-label", fieldLabel);
        options.forEach(option => { option.setAttribute("role", "option"); option.tabIndex = -1; });
        select.addEventListener("focusout", event => { if (!select.contains(event.relatedTarget)) close(); });
        select.addEventListener("keydown", event => {
          if (event.key === "Escape") { event.preventDefault(); close(); trigger.focus(); return; }
          if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          if (menu.classList.contains("hidden")) trigger.click();
          const index = options.indexOf(document.activeElement);
          const next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1
            : index < 0 ? (event.key === "ArrowDown" ? 0 : options.length - 1)
            : (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
          options[next]?.focus();
        });
        trigger.addEventListener("click", event => {
          event.preventDefault();
          event.stopPropagation();
          document.querySelectorAll("[data-custom-select]").forEach(other => { if (other !== select) { other.querySelector(".option-menu").classList.add("hidden"); other.querySelector(".select-trigger").setAttribute("aria-expanded", "false"); } });
          menu.classList.toggle("hidden");
          trigger.setAttribute("aria-expanded", String(!menu.classList.contains("hidden")));
        });
        menu.querySelectorAll("[data-value]").forEach(option => option.addEventListener("click", event => {
          event.preventDefault();
          event.stopPropagation();
          input.value = option.dataset.value;
          trigger.querySelector("span").textContent = option.textContent;
          menu.querySelectorAll("[data-value]").forEach(item => item.setAttribute("aria-selected", String(item === option)));
          syncOtherField(select);
          menu.classList.add("hidden");
          trigger.setAttribute("aria-expanded", "false");
          trigger.focus();
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }));
      });
      document.addEventListener("click", () => document.querySelectorAll("[data-custom-select]").forEach(select => {
        select.querySelector(".option-menu").classList.add("hidden");
        select.querySelector(".select-trigger").setAttribute("aria-expanded", "false");
      }));
    }

    function syncCustomFields() {
      document.querySelectorAll("[data-custom-select]").forEach(select => {
        const value = select.querySelector('input[type="hidden"]').value;
        const selected = [...select.querySelectorAll("[data-value]")].find(option => option.dataset.value === value);
        select.querySelector(".select-trigger span").textContent = selected?.textContent || value || select.dataset.placeholder || "請選擇";
        select.querySelectorAll("[data-value]").forEach(item => item.setAttribute("aria-selected", String(item.dataset.value === value)));
        syncOtherField(select);
      });
      const birthDate = profileForm.elements.birthDate.value;
      document.querySelector("#birthDateButton span").textContent = birthDate || "選擇出生日期";
      const lockDate = profileForm.elements.lockDate.value;
      document.querySelector("#lockDateButton span").textContent = lockDate || "選擇上鎖日期";
      const expectedUnlockDate = profileForm.elements.expectedUnlockDate.value;
      document.querySelector("#expectedUnlockDateButton span").textContent = expectedUnlockDate === "indefinite"
        ? "無期限"
        : expectedUnlockDate || "選擇預計開鎖日期";
      updateAgeDisplay();
    }

    function syncOtherField(select) {
      const targetName = select.dataset.otherTarget;
      if (!targetName) return;
      const otherInput = profileForm.elements[targetName];
      const isOther = select.querySelector('input[type="hidden"]').value === "其他";
      otherInput.classList.toggle("hidden", !isOther);
      otherInput.required = isOther;
      if (!isOther) otherInput.value = "";
    }

    function updateAgeDisplay() {
      const output = document.getElementById("ageDisplay");
      const value = profileForm.elements.birthDate.value;
      if (!value) {
        output.textContent = "";
        output.classList.add("hidden");
        return;
      }
      const [year, month, day] = value.split("-").map(Number);
      const today = new Date();
      let age = today.getFullYear() - year;
      if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age -= 1;
      output.textContent = `目前年齡：${age} 歲`;
      output.classList.remove("hidden");
    }

    let activeCalendarField = "birthDate";

    function parseProfileDate(value) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return null;
      const date = new Date(`${value}T00:00:00`);
      return Number.isNaN(date.getTime()) ? null : date;
    }

    function calendarBounds(field) {
      if (field === "birthDate") return { min: null, max: adultCutoff };
      if (field === "lockDate") {
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        return { min: null, max: today };
      }
      const lockDate = parseProfileDate(profileForm.elements.lockDate.value);
      return { min: lockDate, max: null };
    }

    function setupProfileDatePickers() {
      const dialog = document.getElementById("birthDateDialog");
      const monthInput = document.getElementById("calendarMonth");

      Object.entries(PROFILE_DATE_FIELDS).forEach(([field, config]) => {
        document.getElementById(config.buttonId).addEventListener("click", () => {
          activeCalendarField = field;
          const selected = parseProfileDate(profileForm.elements[field].value);
          const bounds = calendarBounds(field);
          const anchor = selected || bounds.min || bounds.max || new Date();
          calendarYear = anchor.getFullYear();
          calendarMonth = anchor.getMonth();
          renderCalendar();
          dialog.showModal();
          document.getElementById(config.buttonId).setAttribute("aria-expanded", "true");
        });
      });

      document.getElementById("unlockIndefiniteButton").addEventListener("click", () => {
        profileForm.elements.expectedUnlockDate.value = "indefinite";
        document.querySelector("#expectedUnlockDateButton span").textContent = "無期限";
      });

      document.getElementById("calendarClose").addEventListener("click", () => dialog.close());
      dialog.addEventListener("close", () => Object.values(PROFILE_DATE_FIELDS).forEach(config => {
        document.getElementById(config.buttonId).setAttribute("aria-expanded", "false");
      }));
      document.getElementById("calendarPrev").addEventListener("click", () => changeMonth(-1));
      document.getElementById("calendarNext").addEventListener("click", () => changeMonth(1));
      monthInput.addEventListener("change", () => {
        const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(monthInput.value);
        if (!match) return renderCalendar();
        const nextYear = Number(match[1]), nextMonth = Number(match[2]) - 1;
        if (calendarYear === nextYear && calendarMonth === nextMonth) return;
        calendarYear = nextYear;
        calendarMonth = nextMonth;
        clampCalendarMonth();
        renderCalendar();
      });
    }

    function clampCalendarMonth() {
      const bounds = calendarBounds(activeCalendarField);
      const monthStart = new Date(calendarYear, calendarMonth, 1);
      const monthEnd = new Date(calendarYear, calendarMonth + 1, 0, 23, 59, 59, 999);
      if (bounds.max && monthStart > bounds.max) {
        calendarYear = bounds.max.getFullYear();
        calendarMonth = bounds.max.getMonth();
      }
      if (bounds.min && monthEnd < bounds.min) {
        calendarYear = bounds.min.getFullYear();
        calendarMonth = bounds.min.getMonth();
      }
    }

    function changeMonth(delta) {
      const next = new Date(calendarYear, calendarMonth + delta, 1);
      const bounds = calendarBounds(activeCalendarField);
      const nextEnd = new Date(next.getFullYear(), next.getMonth() + 1, 0, 23, 59, 59, 999);
      if (bounds.max && next > bounds.max) return;
      if (bounds.min && nextEnd < bounds.min) return;
      calendarYear = next.getFullYear();
      calendarMonth = next.getMonth();
      renderCalendar();
    }

    function renderCalendar() {
      document.getElementById("calendarMonth").value = `${calendarYear}-${String(calendarMonth + 1).padStart(2, "0")}`;
      const grid = document.getElementById("calendarGrid");
      const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
      const days = new Date(calendarYear, calendarMonth + 1, 0).getDate();
      const selected = profileForm.elements[activeCalendarField].value;
      const bounds = calendarBounds(activeCalendarField);
      grid.innerHTML = `${'<span></span>'.repeat(firstDay)}${Array.from({ length: days }, (_, index) => {
        const day = index + 1;
        const value = `${calendarYear}-${String(calendarMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const date = new Date(`${value}T00:00:00`);
        const disabled = Boolean((bounds.max && date > bounds.max) || (bounds.min && date < bounds.min));
        return `<button class="calendar-day${value === selected ? " selected" : ""}" type="button" data-date="${value}"${disabled ? " disabled" : ""}>${day}</button>`;
      }).join("")}`;
      grid.querySelectorAll("[data-date]").forEach(button => button.addEventListener("click", () => {
        profileForm.elements[activeCalendarField].value = button.dataset.date;
        const config = PROFILE_DATE_FIELDS[activeCalendarField];
        document.querySelector(`#${config.buttonId} span`).textContent = button.dataset.date;

        if (activeCalendarField === "birthDate") updateAgeDisplay();
        if (activeCalendarField === "lockDate") {
          const expected = profileForm.elements.expectedUnlockDate.value;
          if (expected !== "indefinite" && expected && expected < button.dataset.date) {
            profileForm.elements.expectedUnlockDate.value = "";
            document.querySelector("#expectedUnlockDateButton span").textContent = "選擇預計開鎖日期";
          }
        }
        document.getElementById("birthDateDialog").close();
      }));
    }

    async function logout() {
      const button = document.getElementById("logoutButton");
      if (button.disabled) return;
      button.disabled = true;
      button.textContent = "正在登出…";
      const uid = state.member?.uid;
      if (uid) await withTimeout(removeDeviceReminders(uid), 5000, "reminder-cleanup-timeout").catch(error => console.warn("Push reminder could not be removed.", error));
      try { await signOut(auth); }
      catch { alert("暫時無法登出，請檢查連線後重試。"); }
      finally { button.disabled = false; button.textContent = "登出"; }
    }

    // Delete my account (account-delete.js): remove the member's content while still
    // signed in, then mark the profile deactivated ("self-delete") and file the same
    // accountDeletions request an admin's 永久刪除 uses; password-resets.yml removes
    // the login and frees the name within a few minutes.
    const dt = key => accountDeleteText(recoveryLanguage(), key);
    function renderAccountDeleteCopy() {
      document.querySelectorAll("[data-account-delete]").forEach(element => { if (!element.dataset.deleteBusy) element.textContent = dt(element.dataset.accountDelete); });
      const message = document.getElementById("accountDeleteMessage");
      if (message.dataset.key) message.textContent = dt(message.dataset.key);
    }
    function setAccountDeleteMessage(key) {
      const message = document.getElementById("accountDeleteMessage");
      message.dataset.key = key || "";
      message.textContent = key ? dt(key) : "";
    }
    // Members who joined before v6.5.0 give the explicit special-category consent once (consent-prompt.js).
    function renderConsentCopy() {
      const copy = consentCopy(currentLanguage());
      document.getElementById("consentTitle").textContent = copy.title;
      document.getElementById("consentBody").textContent = copy.body;
      document.getElementById("consentCheckText").textContent = copy.check;
      document.getElementById("consentAgree").textContent = copy.agree;
      document.getElementById("consentDelete").textContent = copy.remove;
      document.getElementById("consentPolicyLink").textContent = copy.policy;
    }
    function checkConsent() {
      const consentDialog = document.getElementById("consentDialog");
      if (!needsConsent(state.member) || consentDialog.open) return;
      renderConsentCopy();
      document.getElementById("consentCheck").checked = false;
      document.getElementById("consentStatus").textContent = "";
      consentDialog.showModal();
    }
    // The prompt cannot be dismissed: agree, or delete the account.
    document.getElementById("consentDialog").addEventListener("cancel", event => event.preventDefault());
    document.getElementById("consentAgree").addEventListener("click", async () => {
      const copy = consentCopy(currentLanguage());
      const status = document.getElementById("consentStatus");
      if (!document.getElementById("consentCheck").checked) { status.textContent = copy.tick; return; }
      const uid = state.member?.uid;
      if (!uid) return;
      const button = document.getElementById("consentAgree");
      button.disabled = true;
      status.textContent = copy.saving;
      try {
        await setDoc(doc(db, "members", uid), { profile: { consentPolicy: POLICY_VERSION }, updatedAt: serverTimestamp() }, { merge: true });
        if (state.member?.uid === uid) state.member.profile = { ...state.member.profile, consentPolicy: POLICY_VERSION };
        document.getElementById("consentDialog").close();
      } catch (error) {
        console.warn("Consent could not be saved.", error);
        status.textContent = copy.failed;
      } finally {
        button.disabled = false;
      }
    });
    document.getElementById("consentDelete").addEventListener("click", () => {
      document.getElementById("consentDialog").close();
      openAccountDeleteDialog();
    });
    // Closing the delete dialog without deleting brings the consent prompt back.
    document.getElementById("accountDeleteDialog").addEventListener("close", () => {
      if (state.member && !dashboardPage.classList.contains("hidden")) setTimeout(checkConsent, 0);
    });

    function openAccountDeleteDialog() {
      if (!state.member?.uid) return;
      document.querySelector(".account-menu").open = false;
      document.getElementById("accountDeleteForm").reset();
      setAccountDeleteMessage("");
      renderAccountDeleteCopy();
      const dialog = document.getElementById("accountDeleteDialog");
      if (!dialog.open) dialog.showModal();
    }
    async function removeOwnContent(uid) {
      const owned = (name, field) => getDocs(query(collection(db, name), where(field, "==", uid)));
      const ownedQueries = await Promise.allSettled([
        owned("submissions", "ownerId"), owned("submissionPhotos", "ownerId"), owned("reviews", "reviewerId"),
        owned("reports", "reporterId"), owned("feedback", "userId"), owned("dailyMemberTasks", "ownerId"),
        owned("taskIdeas", "ownerId"), owned("publicBadges", "ownerId"), owned("keyholderInvites", "wearerId"),
        owned("keyholderTasks", "wearerId"), owned("keyholderLinks", "keyholderId"), owned("referrals", "inviterId")
      ]);
      const documents = ownedQueries.filter(result => result.status === "fulfilled").flatMap(result => result.value.docs);
      await Promise.allSettled(documents.map(item => deleteDoc(item.ref)));
      const myReferral = await getDoc(doc(db, "memberReferrals", uid)).catch(() => null);
      await Promise.allSettled([
        deleteDoc(doc(db, "keyholderLinks", uid)),
        ...(myReferral?.exists() ? [deleteDoc(doc(db, "referralCodes", myReferral.data().code))] : []),
        deleteDoc(doc(db, "memberReferrals", uid)), deleteDoc(doc(db, "referrals", uid)),
        deleteDoc(doc(db, "birthProofs", uid)), deleteDoc(doc(db, "lockProofs", uid)), deleteDoc(doc(db, "memberPrivate", uid)), deleteDoc(doc(db, "recoveryKeys", uid)),
        deleteDoc(doc(db, "memberPreferences", uid)), deleteDoc(doc(db, "memberStreaks", uid))
      ]);
      await removeDeviceReminders(uid).catch(() => {});
      await deleteDoc(doc(db, "pushSubscriptions", uid)).catch(() => {});
    }
    async function deleteAccount(event) {
      event.preventDefault();
      const form = event.currentTarget, button = document.getElementById("accountDeleteSubmit");
      const user = auth.currentUser, uid = state.member?.uid;
      if (!user || !uid || user.uid !== uid || button.dataset.deleteBusy) return;
      const account = state.member.account || user.email.split("@")[0];
      if (!confirmsAccount(form.elements.account.value, account)) { setAccountDeleteMessage("badAccount"); return; }
      if (!form.elements.password.value) { setAccountDeleteMessage("badPassword"); return; }
      if (!document.getElementById("adminLink").classList.contains("hidden")) { setAccountDeleteMessage("adminBlocked"); return; }
      button.dataset.deleteBusy = "1";
      button.disabled = true;
      button.textContent = dt("working");
      setAccountDeleteMessage("");
      try {
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, form.elements.password.value));
        if ((await getDoc(doc(db, "admins", uid)).catch(() => null))?.exists()) { setAccountDeleteMessage("adminBlocked"); return; }
        await removeOwnContent(uid);
        const records = selfDeletionRecords({ uid, username:state.member.username || account, reason:form.elements.reason.value });
        const batch = writeBatch(db);
        batch.set(doc(db, "members", uid), records.member);
        batch.set(doc(db, "accountDeletions", uid), { ...records.request, createdAt:serverTimestamp() });
        await batch.commit();
        document.getElementById("accountDeleteDialog").close();
        homeNavigation.reset();
        clearReturnCache();
        try { localStorage.removeItem("lockspace-active-session"); localStorage.removeItem("lockspace-returning-member"); localStorage.removeItem(recoveryFlagKey(uid)); } catch {}
        state.authNotice = dt("done");
        await signOut(auth);
      } catch (error) {
        setAccountDeleteMessage(["auth/invalid-credential", "auth/wrong-password"].includes(error?.code) ? "badPassword" : "failed");
      } finally {
        delete button.dataset.deleteBusy;
        button.disabled = false;
        button.textContent = dt("submit");
      }
    }
    document.getElementById("deleteAccountButton").addEventListener("click", openAccountDeleteDialog);
    document.getElementById("accountDeleteForm").addEventListener("submit", deleteAccount);
    document.querySelectorAll("[data-account-delete-close]").forEach(button => button.addEventListener("click", () => button.closest("dialog").close()));
    document.getElementById("languageSelect").addEventListener("change", renderAccountDeleteCopy);
    document.getElementById("languageSelect").addEventListener("change", renderConsentCopy);
    renderAccountDeleteCopy();

    let photoRevision = 0, photoTaskId = null, uploadAttempt = null;
    function clearPhotoDraft() {
      ++photoRevision;
      state.previewUrl = "";
      state.photoPreviewUrl = "";
      document.getElementById("uploadConsent").checked = false;
      document.getElementById("photoPreview").removeAttribute("src");
      document.getElementById("previewFrame").classList.add("hidden");
      hideError("uploadError");
    }
    function lockPhotoForm(busy) {
      const form = document.getElementById("upload");
      form.setAttribute("aria-busy", String(busy));
      for (const field of form.elements) field.disabled = busy;
      form.querySelector('[type="submit"]').textContent = busy ? "正在送出驗證…" : "送出驗證紀錄";
    }
    onAuthStateChanged(auth, () => {
      ++taskViewRevision;
      photoTaskId = null;
      uploadAttempt = null;
      clearPhotoDraft();
      lockPhotoForm(false);
      document.getElementById("upload").reset();
    });
    function sameViewer(uid) {
      return Boolean(uid && auth.currentUser?.uid === uid && state.member?.uid === uid);
    }
    async function choosePhoto(file) {
      clearPhotoDraft();
      const revision = photoRevision, uid = state.member?.uid;
      if (!file || !sameViewer(uid)) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 12 * 1024 * 1024) {
        showError("uploadError", "請選擇 12 MB 以內的 JPEG、PNG 或 WebP 圖片。");
        return;
      }
      try {
        const image = await watermark(file);
        if (revision !== photoRevision || !sameViewer(uid)) return;
        state.previewUrl = image.full;
        state.photoPreviewUrl = image.preview;
        document.getElementById("photoPreview").src = image.full;
        document.getElementById("previewFrame").classList.remove("hidden");
      } catch {
        if (revision === photoRevision && sameViewer(uid)) showError("uploadError", "無法處理這張圖片，請換一張再試。");
      }
    }

    async function submitPreview(event) {
      event.preventDefault();
      const uid = state.member?.uid, date = memberDate(), task = state.dailyTask, submissionId = photoTaskId;
      if (uploadAttempt || !sameViewer(uid)) return;
      if (!task || task.ownerId !== uid || task.taskDate !== date || submissionId !== taskKey(uid, date, state.taskKind)) {
        await openTask(state.taskKind);
        if (sameViewer(uid)) showError("uploadError", "驗證日期已更新，請依今天的任務重新選擇照片。");
        return;
      }
      if (!state.previewUrl || !state.photoPreviewUrl || !document.getElementById("uploadConsent").checked) {
        showError("uploadError", "請選照片並確認成年、所有權與分享同意。");
        return;
      }
      const attempt = {};
      uploadAttempt = attempt;
      lockPhotoForm(true);
      hideError("uploadError");
      const reference = doc(db, "submissions", submissionId);
      const submission = {
        ownerId: uid,
        displayName: state.member.profile.displayName || state.member.account,
        previewDataUrl: state.photoPreviewUrl,
        taskCode: formatTaskCode(task.taskCode),
        taskType: task.type,
        taskInstruction: task.instruction,
        submittedDate: date,
        createdAt: new Date().toISOString(),
      };
      try {
        // The small preview lives in the submission (what the feed loads);
        // the full photo is a separate document read only when opened.
        const batch = writeBatch(db);
        batch.set(reference, { ...submission, updatedAt: serverTimestamp() });
        batch.set(doc(db, "submissionPhotos", submissionId), { ownerId: uid, dataUrl: state.previewUrl, createdAt: submission.createdAt });
        await batch.commit();
        if (uploadAttempt !== attempt || !sameViewer(uid)) return;
        // The photo is saved. Streak and badge updates finish in the background.
        void recordStreak(uid, date).catch(error => console.warn("Streak could not be updated.", error));
        rememberOwnSubmission(submission, submissionId);
        clearPhotoDraft();
        document.getElementById("upload").reset();
        await renderDashboard();
      } catch (error) {
        if (uploadAttempt !== attempt || !sameViewer(uid)) return;
        const existing = error.code === "permission-denied" && await getDoc(reference).then(s => s.exists(), () => false);
        if (uploadAttempt !== attempt || !sameViewer(uid)) return;
        if (existing) {
          clearPhotoDraft();
          document.getElementById("upload").classList.add("hidden");
          document.getElementById("taskSubmissionStatus").classList.remove("hidden");
        } else showError("uploadError", "提交失敗，照片已保留，請稍後再試。");
      } finally {
        if (uploadAttempt === attempt) {
          uploadAttempt = null;
          lockPhotoForm(false);
        }
      }
    }

    const FEED_PAGE_SIZE = 5;
    // Put a just-saved submission at the top of the feed without downloading every photo again.
    function rememberOwnSubmission(submission, id = `${submission.ownerId}_${submission.submittedDate}`) {
      submittedToday.add(id);
      state.posts = [{ id, ...submission }, ...state.posts.filter(post => post.id !== id)];
      reviewReady.add(id);
      writeReturnCache(state.member, state.posts, state.reviews);
    }
    const reviewReady = new Set();
    const REPORT_REASON_LABELS = { code_mismatch:"驗證碼不符", action_mismatch:"動作不符", ai_generated:"疑似使用人工智慧工具", unauthorized_content:"未經同意或其他違規內容", other:"其他原因" };
    const REPORT_UI_COPY = {
      "zh-Hant":{title:"檢舉任務",close:"關閉",intro:"請選擇最符合的原因，平台會交由管理員查看任務與說明。",heading:"檢舉原因",code:"驗證碼不符",action:"動作不符",ai:"疑似使用人工智慧工具",consent:"未經同意或其他違規內容",other:"其他原因",details:"補充說明",otherRequired:"（其他原因必填，最多 400 字）",placeholder:"請簡單描述你看到的狀況",submit:"送出檢舉",sending:"正在送出檢舉…",slow:"連線較慢，檢舉仍在確認中，請稍候。",failed:"檢舉未能送出，原因已保留，請重試。",retry:"檢舉未能送出，原因已保留，請確認連線後重試。",duplicate:"你已檢舉過這個任務。",sent:"檢舉已送出，謝謝你協助維護內容。",confirmed:"檢舉已確認；同一任務不會重複建立檢舉。"},
      en:{title:"Report task",close:"Close",intro:"Choose the closest reason. A moderator will review the task and your note.",heading:"Reason for report",code:"Verification code does not match",action:"Action does not match",ai:"Suspected use of AI tools",consent:"Non-consensual or other rule violation",other:"Other",details:"Additional details",otherRequired:"(Required for Other, up to 400 characters)",placeholder:"Briefly describe what you noticed",submit:"Submit report",sending:"Sending your report…",slow:"The connection is slow. Your report is still being confirmed; please wait.",failed:"Your report could not be sent. Your reason is saved; please try again.",retry:"Your report could not be sent. Your reason is saved; check your connection and try again.",duplicate:"You have already reported this task.",sent:"Your report was sent. Thanks for helping keep the community safe.",confirmed:"Report confirmed. A task can only be reported once."},
      ja:{title:"タスクを報告",close:"閉じる",intro:"最も当てはまる理由を選んでください。管理者がタスクと説明を確認します。",heading:"報告理由",code:"認証コードが一致しない",action:"動作が一致しない",ai:"AIツールの使用が疑われる",consent:"同意のない内容、またはその他の違反",other:"その他",details:"補足説明",otherRequired:"（その他の場合は必須、400文字まで）",placeholder:"気づいた点を簡単に説明してください",submit:"報告を送信",sending:"報告を送信中…",slow:"接続が遅れています。報告を確認中です。そのままお待ちください。",failed:"報告を送信できませんでした。内容は保持されています。もう一度お試しください。",retry:"報告を送信できませんでした。内容は保持されています。接続を確認して再試行してください。",duplicate:"このタスクはすでに報告されています。",sent:"報告を送信しました。コミュニティの安全にご協力ありがとうございます。",confirmed:"報告を確認しました。同じタスクは一度だけ報告できます。"},
      ko:{title:"작업 신고",close:"닫기",intro:"가장 적합한 사유를 선택해 주세요. 관리자가 작업과 설명을 확인합니다.",heading:"신고 사유",code:"인증 코드 불일치",action:"동작 불일치",ai:"AI 도구 사용 의심",consent:"동의 없는 콘텐츠 또는 기타 규칙 위반",other:"기타",details:"추가 설명",otherRequired:"(기타 선택 시 필수, 최대 400자)",placeholder:"확인한 내용을 간단히 설명해 주세요",submit:"신고 제출",sending:"신고를 제출하는 중…",slow:"연결이 느립니다. 신고가 확인 중이니 잠시 기다려 주세요.",failed:"신고를 제출하지 못했습니다. 사유는 보존되었으니 다시 시도해 주세요.",retry:"신고를 제출하지 못했습니다. 사유는 보존되었습니다. 연결을 확인한 뒤 다시 시도해 주세요.",duplicate:"이 작업은 이미 신고했습니다.",sent:"신고를 제출했습니다. 커뮤니티를 안전하게 유지하는 데 도움을 주셔서 감사합니다.",confirmed:"신고가 확인되었습니다. 같은 작업은 한 번만 신고할 수 있습니다."},
      vi:{title:"Báo cáo nhiệm vụ",close:"Đóng",intro:"Hãy chọn lý do phù hợp nhất. Quản trị viên sẽ xem xét nhiệm vụ và ghi chú của bạn.",heading:"Lý do báo cáo",code:"Mã xác minh không khớp",action:"Động tác không khớp",ai:"Nghi ngờ dùng công cụ AI",consent:"Nội dung không có sự đồng ý hoặc vi phạm quy tắc khác",other:"Lý do khác",details:"Giải thích thêm",otherRequired:"(Bắt buộc khi chọn Lý do khác, tối đa 400 ký tự)",placeholder:"Mô tả ngắn gọn điều bạn nhận thấy",submit:"Gửi báo cáo",sending:"Đang gửi báo cáo…",slow:"Kết nối chậm. Báo cáo vẫn đang được xác nhận, vui lòng đợi.",failed:"Không thể gửi báo cáo. Lý do của bạn đã được lưu, hãy thử lại.",retry:"Không thể gửi báo cáo. Lý do của bạn đã được lưu, hãy kiểm tra kết nối rồi thử lại.",duplicate:"Bạn đã báo cáo nhiệm vụ này rồi.",sent:"Đã gửi báo cáo. Cảm ơn bạn đã giúp giữ cộng đồng an toàn.",confirmed:"Báo cáo đã được xác nhận. Mỗi nhiệm vụ chỉ được báo cáo một lần."},
      ms:{title:"Laporkan tugasan",close:"Tutup",intro:"Pilih sebab yang paling sesuai. Pentadbir akan menyemak tugasan dan nota anda.",heading:"Sebab laporan",code:"Kod pengesahan tidak sepadan",action:"Gerakan tidak sepadan",ai:"Disyaki menggunakan alat AI",consent:"Kandungan tanpa persetujuan atau pelanggaran peraturan lain",other:"Lain-lain",details:"Butiran tambahan",otherRequired:"(Wajib untuk Lain-lain, maksimum 400 aksara)",placeholder:"Terangkan secara ringkas apa yang anda perasan",submit:"Hantar laporan",sending:"Menghantar laporan…",slow:"Sambungan perlahan. Laporan anda masih disahkan, sila tunggu.",failed:"Laporan tidak dapat dihantar. Sebab anda telah disimpan, sila cuba lagi.",retry:"Laporan tidak dapat dihantar. Sebab anda telah disimpan, semak sambungan dan cuba lagi.",duplicate:"Anda sudah melaporkan tugasan ini.",sent:"Laporan dihantar. Terima kasih kerana membantu menjaga keselamatan komuniti.",confirmed:"Laporan disahkan. Satu tugasan hanya boleh dilaporkan sekali."},
      fil:{title:"I-report ang task",close:"Isara",intro:"Piliin ang pinakaangkop na dahilan. Rerepasuhin ng moderator ang task at ang iyong tala.",heading:"Dahilan ng report",code:"Hindi tugma ang verification code",action:"Hindi tugma ang galaw",ai:"Pinaghihinalaang gumamit ng AI tool",consent:"Nilalamang walang pahintulot o iba pang paglabag sa patakaran",other:"Iba pa",details:"Karagdagang detalye",otherRequired:"(Kailangan kung Iba pa ang pinili, hanggang 400 character)",placeholder:"Ilarawan nang maikli ang napansin mo",submit:"Ipadala ang report",sending:"Ipinapadala ang report…",slow:"Mabagal ang koneksyon. Kinukumpirma pa ang report mo, pakihintay.",failed:"Hindi naipadala ang report. Naka-save ang dahilan mo, subukan muli.",retry:"Hindi naipadala ang report. Naka-save ang dahilan mo, tingnan ang koneksyon at subukan muli.",duplicate:"Na-report mo na ang task na ito.",sent:"Naipadala ang report. Salamat sa pagtulong na mapanatiling ligtas ang komunidad.",confirmed:"Nakumpirma ang report. Isang beses lang maaaring i-report ang isang task."},
    };
    function reportCopy(key) {
      const language = document.getElementById("languageSelect")?.value || "zh-Hant";
      return (REPORT_UI_COPY[language] || REPORT_UI_COPY.en)[key] || REPORT_UI_COPY.en[key] || key;
    }
    function updateReportComposerLanguage() {
      const labels = { reportTitle:"title", closeReport:"close", reportIntro:"intro", reportReasonHeading:"heading", reportReasonCode:"code", reportReasonAction:"action", reportReasonAI:"ai", reportReasonConsent:"consent", reportReasonOther:"other", reportDetailsLabel:"details", reportOtherRequired:"otherRequired", submitReport:"submit" };
      Object.entries(labels).forEach(([id, key]) => { const element = document.getElementById(id); if (element) element.textContent = reportCopy(key); });
      document.getElementById("reportDetails").placeholder = reportCopy("placeholder");
      const action = reportComposer.reporterUid && reportComposer.submissionId ? feedWrites.get(`report:${reportComposer.reporterUid}:${reportComposer.submissionId}`) : null;
      const status = { pending:"sending", slow:"slow", failed:"failed", confirmed:"confirmed" }[action?.status];
      if (status) document.getElementById("reportMessage").textContent = reportCopy(status);
    }
    const reportComposer = { submissionId:null, reporterUid:null, pendingKey:null, existingKey:null };
    let feedLoadedAt = 0;
    let feedHasSnapshot = false;
    let feedLoadRevision = 0, feedCursor = null, feedHasMore = false, feedLoading = false, profileLoadRevision = 0;
    const reviewLocks = new Set(), acknowledgedReviews = new Map();
    let reviewWriteEpoch = 0;
    const FEED_TEXT = {
      "zh-Hant": { refresh: "重新整理", failed: "暫時無法載入驗證紀錄，請檢查網路後重新整理。", saved: "目前保留上次載入的紀錄。" },
      en: { refresh: "Refresh", failed: "Records could not be loaded. Check your connection and refresh.", saved: "Previously loaded records are still shown." },
      ja: { refresh: "再読み込み", failed: "記録を読み込めません。接続を確認して再読み込みしてください。", saved: "前回読み込んだ記録を表示しています。" },
      ko: { refresh: "새로고침", failed: "기록을 불러올 수 없습니다. 연결을 확인하고 새로고침하세요.", saved: "이전에 불러온 기록을 표시합니다." },
      vi: { refresh: "Tải lại", failed: "Không thể tải hồ sơ. Kiểm tra kết nối rồi tải lại.", saved: "Vẫn hiển thị hồ sơ đã tải trước đó." },
      ms:{refresh:"Muat semula",failed:"Rekod tidak dapat dimuatkan. Semak sambungan anda dan muat semula.",saved:"Rekod yang dimuatkan sebelum ini masih dipaparkan."},
      fil:{refresh:"I-refresh",failed:"Hindi ma-load ang mga record. Tingnan ang koneksyon at i-refresh.",saved:"Ipinapakita pa rin ang mga dating na-load na record."},
    };
    const FEED_BROWSE_TEXT = {
      "zh-Hant": { label:"篩選已載入紀錄", all:"全部", mine:"我的紀錄", unreviewed:"待我驗證", count:"已載入 {total} 筆，符合 {matched} 筆", more:"載入更多紀錄", empty:"已載入的紀錄中沒有符合項目。可更改篩選，或載入更多較早的紀錄。", profileFailed:"無法讀取會員資料，請稍後再開啟。" },
      en: { label:"Filter loaded records", all:"All", mine:"My records", unreviewed:"Needs my review", count:"{total} loaded · {matched} matching", more:"Load more records", empty:"No matches among loaded records. Change the filter or load earlier records.", profileFailed:"The profile could not load. Please open it again later." },
      ja:{label:"読み込み済みの記録を絞り込む",all:"すべて",mine:"自分の記録",unreviewed:"自分の確認待ち",count:"{total} 件読み込み済み · {matched} 件が該当",more:"さらに記録を読み込む",empty:"読み込み済みの記録に該当するものはありません。絞り込みを変更するか、さらに古い記録を読み込んでください。",profileFailed:"プロフィールを読み込めませんでした。後でもう一度開いてください。"},
      ko:{label:"불러온 기록 필터",all:"전체",mine:"내 기록",unreviewed:"내 확인 필요",count:"{total}건 불러옴 · {matched}건 일치",more:"기록 더 불러오기",empty:"불러온 기록 중 일치하는 항목이 없습니다. 필터를 바꾸거나 이전 기록을 더 불러오세요.",profileFailed:"프로필을 불러오지 못했습니다. 나중에 다시 열어 주세요."},
      vi:{label:"Lọc hồ sơ đã tải",all:"Tất cả",mine:"Hồ sơ của tôi",unreviewed:"Cần tôi xác minh",count:"Đã tải {total} · {matched} khớp",more:"Tải thêm hồ sơ",empty:"Không có hồ sơ khớp trong số đã tải. Hãy đổi bộ lọc hoặc tải thêm hồ sơ cũ hơn.",profileFailed:"Không thể tải hồ sơ thành viên. Vui lòng mở lại sau."},
      ms:{label:"Tapis rekod yang dimuatkan",all:"Semua",mine:"Rekod saya",unreviewed:"Perlu semakan saya",count:"{total} dimuatkan · {matched} sepadan",more:"Muat lebih banyak rekod",empty:"Tiada padanan dalam rekod yang dimuatkan. Tukar penapis atau muatkan rekod yang lebih lama.",profileFailed:"Profil tidak dapat dimuatkan. Sila buka semula nanti."},
      fil:{label:"I-filter ang mga na-load na record",all:"Lahat",mine:"Mga record ko",unreviewed:"Kailangan ng review ko",count:"{total} ang na-load · {matched} ang tugma",more:"Mag-load ng higit pang record",empty:"Walang tugma sa mga na-load na record. Palitan ang filter o mag-load ng mas lumang record.",profileFailed:"Hindi ma-load ang profile. Pakibuksan muli mamaya."},
    };
    function feedBrowseText(key) {
      const language = document.getElementById("languageSelect")?.value || "zh-Hant";
      return (FEED_BROWSE_TEXT[language] || FEED_BROWSE_TEXT.en)[key];
    }
    function filteredFeedPosts() {
      const filter = document.getElementById("feedFilter").value;
      return state.posts.filter(post => filter === "mine" ? post.ownerId === state.member?.uid : filter === "unreviewed" ? post.ownerId !== state.member?.uid && !state.reviews.some(review => review.submissionId === post.id && review.reviewerId === state.member?.uid) : true);
    }
    // Posts this member can still judge: someone else's, reviews loaded, and no vote of theirs yet.
    function pendingReviewPosts() {
      const uid = state.member?.uid;
      if (!uid) return [];
      return state.posts.filter(post => post.ownerId !== uid && reviewReady.has(post.id) && !state.reviews.some(review => review.submissionId === post.id && review.reviewerId === uid));
    }
    // 待我驗證 is picked once per load when there is something to judge; after a tap the member's choice stays.
    let feedFilterChosen = false;
    function autoPickFeedFilter() {
      if (feedFilterChosen || !state.posts.some(post => reviewReady.has(post.id))) return;
      feedFilterChosen = true;
      document.getElementById("feedFilter").value = pendingReviewPosts().length ? "unreviewed" : "all";
    }
    document.querySelectorAll("[data-feed-filter]").forEach(button => button.addEventListener("click", () => {
      feedFilterChosen = true;
      const select = document.getElementById("feedFilter");
      if (select.value === button.dataset.feedFilter) return;
      select.value = button.dataset.feedFilter;
      select.dispatchEvent(new Event("change"));
    }));
    function renderPendingCounts() {
      const pending = pendingReviewPosts().length, text = pending > 9 ? "9+" : String(pending);
      for (const id of ["feedPendingCount", "verifyTabCount"]) {
        const badge = document.getElementById(id);
        if (!badge) continue;
        badge.textContent = pending ? text : "";
        badge.classList.toggle("hidden", !pending);
      }
    }
    function renderFeedBrowser() {
      autoPickFeedFilter();
      const current = document.getElementById("feedFilter").value;
      document.querySelectorAll("[data-feed-filter]").forEach(button => {
        button.querySelector("[data-feed-tab-label]").textContent = feedBrowseText(button.dataset.feedFilter);
        button.classList.toggle("active", button.dataset.feedFilter === current);
        button.setAttribute("aria-selected", String(button.dataset.feedFilter === current));
      });
      renderPendingCounts();
      renderTaskChoice();
      document.getElementById("feedFilterLabel").textContent = feedBrowseText("label");
      const filter = document.getElementById("feedFilter");
      [...filter.options].forEach(option => { option.textContent = feedBrowseText(option.value); });
      document.getElementById("feedResultCount").textContent = !feedHasSnapshot && !state.posts.length ? "" : feedBrowseText("count").replace("{total}", state.posts.length).replace("{matched}", filteredFeedPosts().length);
      const more = document.getElementById("loadMoreFeedButton");
      more.textContent = feedBrowseText("more");
      more.classList.toggle("hidden", !feedHasMore);
      more.disabled = feedLoading;
    }
    let feedStatusKind = "";
    function renderFeedStatus() {
      const language = document.getElementById("languageSelect")?.value || "zh-Hant";
      const text = FEED_TEXT[language] || FEED_TEXT.en;
      const button = document.getElementById("refreshFeedButton");
      button.textContent = `↻ ${text.refresh}`;
      button.setAttribute("aria-label", text.refresh);
      const status = document.getElementById("feedStatus");
      status.classList.toggle("hidden", !feedStatusKind);
      status.classList.toggle("feed-status-error", feedStatusKind === "failed");
      status.textContent = feedStatusKind === "failed" ? `${text.failed}${state.posts.length ? ` ${text.saved}` : ""}` : "";
      renderFeedBrowser();
    }
    document.getElementById("languageSelect").addEventListener("change", () => { renderFeedStatus(); updateReportComposerLanguage(); if (state.member) renderFeed(); });
    renderFeedStatus();

    async function loadSubmissions({ append = false } = {}) {
      const uid = state.member?.uid;
      if (!uid || feedLoading || (append && !feedHasMore)) return false;
      const revision = ++feedLoadRevision, reviewEpochAtStart = reviewWriteEpoch;
      const feed = document.getElementById("feed");
      const button = document.getElementById("refreshFeedButton");
      feedLoading = true;
      feedStatusKind = "";
      feed.setAttribute("aria-busy", "true");
      button.disabled = true;
      renderFeedStatus();
      try {
        const constraints = [orderBy("createdAt", "desc")];
        if (append && feedCursor) constraints.push(startAfter(feedCursor));
        constraints.push(limit(FEED_PAGE_SIZE));
        const snapshot = await withTimeout(getDocs(query(collection(db, "submissions"), ...constraints)), 12000, "feed-load-timeout");
        if (revision !== feedLoadRevision || state.member?.uid !== uid) return false;
        const posts = snapshot.docs.map(item => ({ id:item.id, ...item.data() }));
        const ids = posts.map(post => post.id);
        state.posts = [...new Map([...(append ? state.posts : []), ...posts].map(post => [post.id, post])).values()];
        // Photos stay available at once; result controls remain quiet until verified counts arrive.
        renderFeed();
        void loadOwnerBadges(posts.map(post => post.ownerId), { force: !append });
        const reviewSnapshot = ids.length ? await withTimeout(getDocs(query(collection(db, "reviews"), where("submissionId", "in", ids))), 12000, "review-load-timeout") : null;
        if (revision !== feedLoadRevision || state.member?.uid !== uid) return false;
        const reviews = reviewSnapshot ? reviewSnapshot.docs.map(item => ({ id:item.id, ...item.data() })) : [];
        if (!append) { reviewReady.clear(); state.reviewSummaryCache.clear(); }
        ids.forEach(id => { reviewReady.add(id); state.reviewSummaryCache.delete(id); });
        // A read started before an acknowledged vote may still return an older snapshot.
        const loadedIds = new Set(state.posts.map(post => post.id));
        const newerVotes = [...acknowledgedReviews.values()].filter(item => item.epoch > reviewEpochAtStart && item.review.reviewerId === uid && loadedIds.has(item.review.submissionId)).map(item => item.review);
        state.reviews = [...new Map([...(append ? state.reviews : []), ...reviews, ...newerVotes].map(review => [review.id, review])).values()];
        for (const [id, item] of acknowledgedReviews) if (item.epoch <= reviewEpochAtStart && loadedIds.has(item.review.submissionId)) acknowledgedReviews.delete(id);
        feedCursor = snapshot.docs[snapshot.docs.length - 1] || (append ? feedCursor : null);
        feedHasMore = snapshot.docs.length === FEED_PAGE_SIZE;
        feedStatusKind = "";
        feedLoadedAt = Date.now();
        feedHasSnapshot = true;
        writeReturnCache(state.member, state.posts, state.reviews);
        renderFeed();
        return true;
      } catch (error) {
        if (revision !== feedLoadRevision || state.member?.uid !== uid) return false;
        console.warn("Verification records could not be loaded.", error);
        feedStatusKind = "failed";
        return false;
      } finally {
        if (revision === feedLoadRevision) {
          feedLoading = false;
          feed.setAttribute("aria-busy", "false");
          button.disabled = false;
          renderFeedStatus();
        }
      }
    }

    async function loadFeedbackNotifications() {
      const uid = state.member.uid, revision = authRevision;
      const snapshot = await getDocs(query(collection(db, "feedback"), where("userId", "==", uid)));
      if (revision !== authRevision || state.member?.uid !== uid) return;
      state.feedback = snapshot.docs.map(item => ({ id: item.id, ...item.data() })).filter(item => item.adminReply).sort((a, b) => String(b.repliedAtIso || "").localeCompare(String(a.repliedAtIso || "")));
      document.getElementById("feedbackRepliesSection").classList.toggle("hidden", state.feedback.length === 0);
      document.getElementById("notificationsList").innerHTML = state.feedback.map(item => `<article class="notification-item"><strong><span>管理員回覆：</span><span class="notranslate">${escapeHtml(item.opinion || "問題回饋")}</span></strong><p class="notranslate">${escapeHtml(item.adminReply)}</p><span class="muted">${escapeHtml(formatDate(item.repliedAtIso))}</span><button class="text-button danger notification-delete" type="button" data-feedback-delete="${escapeHtml(item.id)}" data-no-translate>${escapeHtml(uiText("刪除"))}</button></article>`).join("");
      updateNotificationBadge();
    }

    // v6.2.0: members delete a feedback thread (their message and the admin's reply).
    document.getElementById("notificationsList").addEventListener("click", async event => {
      const button = event.target.closest("[data-feedback-delete]"), uid = state.member?.uid;
      if (!button || !uid || button.disabled || !confirm(uiText("刪除這則回饋？你的意見與管理員回覆會一併刪除。"))) return;
      button.disabled = true;
      try {
        await deleteDoc(doc(db, "feedback", button.dataset.feedbackDelete));
        if (state.member?.uid !== uid) return;
        state.feedback = state.feedback.filter(item => item.id !== button.dataset.feedbackDelete);
        button.closest("article")?.remove();
        document.getElementById("feedbackRepliesSection").classList.toggle("hidden", state.feedback.length === 0);
        updateNotificationBadge();
      } catch { button.disabled = false; alert(uiText("刪除失敗，請稍後再試。")); }
    });
    function openNotifications() {
      const releaseHtml = release => `<article class="release-item"><div class="release-head"><strong>v${escapeHtml(release.version)}</strong><span class="muted">${escapeHtml(release.date)}</span></div><ul>${release.changes.map(change => `<li>${escapeHtml(localizedReleaseChange(change))}</li>`).join("")}</ul></article>`;
      const list = document.getElementById("releaseNotesList");
      list.innerHTML = PUBLIC_RELEASE_NOTES.slice(0, RELEASES_SHOWN).map(releaseHtml).join("")
        + (PUBLIC_RELEASE_NOTES.length > RELEASES_SHOWN ? `<button type="button" class="button secondary full release-more" data-release-more data-no-translate>${escapeHtml(releaseMoreText())}</button>` : "");
      // Older versions load on request so the newest stay short, but the full history can still be scrolled.
      list.querySelector("[data-release-more]")?.addEventListener("click", event => {
        event.currentTarget.insertAdjacentHTML("beforebegin", PUBLIC_RELEASE_NOTES.slice(RELEASES_SHOWN).map(release => releaseHtml(release).replace('class="release-item"', 'class="release-item release-older"')).join(""));
        event.currentTarget.remove();
      });
      localStorage.setItem(`lockspace-seen-version-${state.member.uid}`, APP_VERSION);
      localStorage.setItem(`lockspace-seen-reply-${state.member.uid}`, state.feedback[0]?.repliedAtIso || "");
      updateNotificationBadge();
      document.getElementById("notificationsDialog").showModal();
    }

    function profileLabel(name) {
      const language = document.getElementById("languageSelect").value;
      const template = { "zh-Hant": "查看 {name} 的資料", en: "View {name}'s profile", ja: "{name} のプロフィールを見る", ko: "{name}님의 프로필 보기", vi: "Xem hồ sơ của {name}", ms: "Lihat profil {name}", fil: "Tingnan ang profile ni {name}" }[language] || "View {name}'s profile";
      return template.replace("{name}", name);
    }

    function releaseMoreText() {
      const language = document.getElementById("languageSelect").value;
      return { "zh-Hant": "查看更早的版本", en: "Show earlier versions", ja: "以前のバージョンを見る", ko: "이전 버전 보기", vi: "Xem các phiên bản trước", ms: "Lihat versi terdahulu", fil: "Tingnan ang mga naunang bersyon" }[language] || "Show earlier versions";
    }

    function localizedReleaseChange(change) {
      const language = document.getElementById("languageSelect").value;
      if (language === "zh-Hant") return change;
      const translated = TRANSLATIONS[language]?.[change];
      if (translated && translated !== change) return translated;
      return TRANSLATIONS[language]?.["本次更新說明尚未提供此語言版本。"]
        || TRANSLATIONS.en?.["本次更新說明尚未提供此語言版本。"]
        || "Release details are not yet available in this language.";
    }

    function updateNotificationBadge() {
      if (!state.member) return;
      const seenVersion = localStorage.getItem(`lockspace-seen-version-${state.member.uid}`);
      const seenReply = localStorage.getItem(`lockspace-seen-reply-${state.member.uid}`) || "";
      const unreadRelease = seenVersion === APP_VERSION ? 0 : 1;
      const unreadReplies = state.feedback.filter(item => String(item.repliedAtIso || "") > seenReply).length;
      const count = unreadRelease + unreadReplies;
      const badge = document.getElementById("notificationsBadge");
      badge.textContent = String(Math.min(count, 9));
      badge.classList.toggle("hidden", count === 0);
      const tabBadge = document.getElementById("meTabCount");
      tabBadge.textContent = badge.textContent;
      tabBadge.classList.toggle("hidden", count === 0);
    }

    function renderFeed() {
      const feed = document.getElementById("feed");
      const posts = filteredFeedPosts();
      renderFeedBrowser();
      if (!posts.length) {
        if (state.posts.length && document.getElementById("feedFilter").value === "unreviewed" && state.posts.some(post => reviewReady.has(post.id))) { feed.innerHTML = reviewDoneHtml(); return; }
        if (state.posts.length) { feed.innerHTML = `<div class="panel"><p class="muted" data-no-translate>${escapeHtml(feedBrowseText("empty"))}</p></div>`; return; }
        feed.innerHTML = feedHasSnapshot ? '<div class="panel"><p class="muted">目前還沒有驗證紀錄。</p></div>' : '';
        return;
      }
      const cards = posts.map(post => {
        const isLegacyCodeTask = !post.taskType && Boolean(post.taskCode);
        const rawTaskType = post.taskType || (isLegacyCodeTask ? "驗證任務碼" : "驗證任務");
        const taskType = displayTaskType(rawTaskType);
        // The code task's instruction is the same on every card, so only other instructions (places, keyholder tasks) are shown.
        const taskInstruction = rawTaskType === CODE_TASK.type && (!post.taskInstruction || post.taskInstruction === CODE_TASK.instruction) ? "" : post.taskInstruction || "";
        const reviews = state.reviews.filter(review => review.submissionId === post.id);
        const cachedReviewSummary = !reviewReady.has(post.id) ? state.reviewSummaryCache.get(post.id) : null;
        const approved = cachedReviewSummary?.approved ?? reviews.filter(review => review.decision === "approved").length;
        const rejected = cachedReviewSummary?.rejected ?? reviews.filter(review => review.decision === "rejected").length;
        const totalReviews = approved + rejected;
        const matchRate = totalReviews ? Math.round((approved / totalReviews) * 100) : 0;
        const mine = reviews.find(review => review.reviewerId === state.member.uid);
        const reviewControls = cachedReviewSummary ? `<span class="review-result">符合率 ${matchRate}% · ${totalReviews} 人驗證（背景更新中）</span>` : !reviewReady.has(post.id) ? "" : post.ownerId === state.member.uid
          ? `<span class="review-result">符合率 ${matchRate}% · ${totalReviews} 人驗證</span>`
          : mine
            ? `<span class="review-result">你已選擇${mine.decision === "approved" ? "符合條件" : "不符合條件"} · 符合率 ${matchRate}% · ${totalReviews} 人驗證</span>${mine.optimistic ? "" : `<button class="review-undo" type="button" data-unvote="${escapeHtml(post.id)}">改選</button>`}`
            : `<button class="button primary" type="button" data-review="approved" data-submission="${escapeHtml(post.id)}"><span class="ui-icon icon-check" aria-hidden="true"></span><span class="review-label">符合條件</span></button><button class="button danger" type="button" data-review="rejected" data-submission="${escapeHtml(post.id)}"><span class="ui-icon icon-x" aria-hidden="true"></span><span class="review-label">不符合條件</span></button>`;
        const card = `<article class="submission-card">
          <div class="submission-meta">
            <button class="publisher-button" type="button" data-member-profile="${escapeHtml(post.ownerId)}" aria-label="${escapeHtml(profileLabel(post.displayName || "會員"))}"><span class="member-avatar" data-no-translate>${escapeHtml(String(post.displayName || "會").trim().charAt(0) || "會")}</span><strong data-no-translate>${escapeHtml(post.displayName || "會員")}${post.ownerId === state.member.uid ? "（我）" : ""}</strong></button>
            <time class="muted post-time" datetime="${escapeHtml(post.createdAt)}" title="${escapeHtml(fullPostTime(post.createdAt))}" data-no-translate>${escapeHtml(relativePostTime(post.createdAt))}</time>
            ${post.ownerId !== state.member.uid ? `<button class="post-more" type="button" data-report="${escapeHtml(post.id)}" aria-label="檢舉此任務" title="檢舉此任務"><span class="ui-icon icon-more" aria-hidden="true"></span></button>` : `<button class="post-more" type="button" data-delete-post="${escapeHtml(post.id)}" aria-label="刪除這筆驗證" title="刪除這筆驗證"><span class="ui-icon icon-more" aria-hidden="true"></span></button>`}
          </div>
          <figure class="preview-frame"><button class="photo-open" type="button" data-full-photo="${escapeHtml(post.id)}" aria-label="查看原圖"><img alt="${escapeHtml(post.displayName || "會員")}的任務驗證照片" loading="lazy" decoding="async"></button></figure>
          <div class="public-details">${rawTaskType === "驗證任務碼" ? `<span>任務碼 ${escapeHtml(post.taskCode || "—")}</span>` : ""}<span>${escapeHtml(taskType)}</span>${badgeChipHtml(post.ownerId)}</div>
          ${taskInstruction ? `<p class="task-summary">${escapeHtml(taskInstruction)}</p>` : ""}
          <div class="review-actions">${reviewControls}</div>
        </article>`;
        return { post, html: card };
      });
      // Reuse unchanged cards so photos are not decoded again on every vote or badge update.
      const nodes = cards.map(({ post, html }) => {
        const key = post.id + "\n" + listImage(post).length;
        const cached = feedCardCache.get(key);
        if (cached && cached.html === html) return cached.node;
        const holder = document.createElement("template");
        holder.innerHTML = html.trim();
        const node = holder.content.firstElementChild;
        const image = cached?.node.querySelector(".preview-frame img");
        const frame = node.querySelector(".preview-frame");
        if (image && image.src) frame.querySelector("img").replaceWith(image); else frame.querySelector("img").src = listImage(post);
        feedCardCache.set(key, { html, node });
        return node;
      });
      const live = new Set(nodes);
      for (const [key, entry] of feedCardCache) if (!live.has(entry.node) && !state.posts.some(post => key.startsWith(post.id + "\n"))) feedCardCache.delete(key);
      if (nodes.length !== feed.children.length || nodes.some((node, index) => feed.children[index] !== node)) feed.replaceChildren(...nodes);
      feed.querySelectorAll("[data-review]").forEach(button => { button.disabled = reviewLocks.has(button.dataset.submission); });
      updateFeedActionStates();
    }
    const feedCardCache = new Map();
    // One delegated listener, so re-rendered cards never need new handlers.
    document.getElementById("feed").addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button || !state.member) return;
      if (button.dataset.review) reviewSubmission(button);
      else if (button.dataset.report) openReportComposer(button.dataset.report);
      else if (button.dataset.unvote) void withdrawReview(button);
      else if (button.dataset.deletePost) void deleteOwnPost(button);
      else if (button.dataset.memberProfile) openMemberProfile(button.dataset.memberProfile);
      else if (button.dataset.fullPhoto) openFullPhoto(button.dataset.fullPhoto);
    });

    function uiText(source) {
      const language = document.getElementById("languageSelect")?.value || "zh-Hant";
      return language === "zh-Hant" ? source : TRANSLATIONS[language]?.[source] || source;
    }
    // v6.1.0: 改選 withdraws your own vote so the 符合／不符合 buttons come back.
    async function withdrawReview(button) {
      const submissionId = button.dataset.unvote, uid = state.member?.uid, id = `${submissionId}_${uid}`;
      if (!uid || reviewLocks.has(submissionId)) return;
      const previous = state.reviews.find(item => item.id === id);
      if (!previous) return;
      reviewLocks.add(submissionId);
      state.reviews = state.reviews.filter(item => item.id !== id);
      acknowledgedReviews.delete(id);
      renderFeed();
      try {
        await deleteDoc(doc(db, "reviews", id));
        feedWrites.forget(`review:${uid}:${submissionId}`);
        if (state.member?.uid === uid) writeReturnCache(state.member, state.posts, state.reviews);
      } catch {
        if (state.member?.uid === uid && !state.reviews.some(item => item.id === id)) state.reviews = [...state.reviews, previous];
        alert(uiText("撤回投票失敗，請稍後再試。"));
      } finally { reviewLocks.delete(submissionId); renderFeed(); }
    }
    // v6.1.0: members delete their own post: the submission, its full photo and the votes on it (one batch).
    // Deleting today's post lets the member submit that task again.
    async function deleteOwnPost(button) {
      const submissionId = button.dataset.deletePost, uid = state.member?.uid;
      const post = state.posts.find(item => item.id === submissionId);
      if (!uid || !post || post.ownerId !== uid || reviewLocks.has(submissionId)) return;
      if (!confirm(uiText("確定刪除這筆驗證？照片與收到的投票會一併刪除，無法復原。"))) return;
      reviewLocks.add(submissionId);
      button.disabled = true;
      try {
        const votes = await getDocs(query(collection(db, "reviews"), where("submissionId", "==", submissionId)));
        const batch = writeBatch(db);
        votes.docs.forEach(item => batch.delete(item.ref));
        batch.delete(doc(db, "submissionPhotos", submissionId));
        batch.delete(doc(db, "submissions", submissionId));
        await batch.commit();
        if (state.member?.uid !== uid) return;
        state.posts = state.posts.filter(item => item.id !== submissionId);
        state.reviews = state.reviews.filter(item => item.submissionId !== submissionId);
        submittedToday.delete(submissionId);
        recentDays.delete(uid);
        writeReturnCache(state.member, state.posts, state.reviews);
        renderFeed();
        renderTaskChoice();
        void loadTodayReviews(true);
      } catch {
        if (button.isConnected) button.disabled = false;
        alert(uiText("刪除失敗，請稍後再試。"));
      } finally { reviewLocks.delete(submissionId); }
    }

    // Full photos are read one document at a time, only when someone opens them.
    const fullPhotoCache = new Map();
    let fullPhotoRevision = 0;
    async function openFullPhoto(submissionId) {
      const post = state.posts.find(item => item.id === submissionId);
      if (!post) return;
      const revision = ++fullPhotoRevision, dialog = document.getElementById("fullPhotoDialog");
      const image = document.getElementById("fullPhotoImage"), status = document.getElementById("fullPhotoStatus");
      // Show the preview at once, then swap in the full image.
      image.src = listImage(post);
      status.textContent = post.previewDataUrl ? "正在載入原圖…" : "";
      if (!dialog.open) dialog.showModal();
      if (!post.previewDataUrl) return;
      try {
        let full = fullPhotoCache.get(submissionId) || (submissionId === photoTaskId && state.previewUrl) || "";
        if (!full) {
          const snapshot = await withTimeout(getDoc(doc(db, "submissionPhotos", submissionId)), 12000, "photo-load-timeout");
          full = snapshot.exists() ? snapshot.data().dataUrl : "";
          if (full) fullPhotoCache.set(submissionId, full);
          if (fullPhotoCache.size > 12) fullPhotoCache.delete(fullPhotoCache.keys().next().value);
        }
        if (revision !== fullPhotoRevision) return;
        if (full) image.src = full;
        status.textContent = full ? "" : "找不到原圖，目前顯示的是預覽圖。";
      } catch {
        if (revision === fullPhotoRevision) status.textContent = "原圖載入失敗，目前顯示的是預覽圖。";
      }
    }

    async function openMemberProfile(memberId) {
      const revision = ++profileLoadRevision, viewer = state.member?.uid;
      const dialog = document.getElementById("memberProfileDialog");
      let member = state.members.get(memberId);
      if (!member) {
        const posts = state.posts.filter(post => post.ownerId === memberId);
        document.getElementById("memberProfileTitle").textContent = posts[0]?.displayName || "會員資料";
        const latestTask = posts[0]?.taskType;
        document.getElementById("memberProfileContent").textContent = latestTask ? "最近的驗證：" + latestTask : "";
        document.getElementById("memberProfileContent").setAttribute("aria-busy", "true");
        if (!dialog.open) dialog.showModal();
        try {
          const snapshot = await withTimeout(readMemberProfile(app, memberId), 12000, "profile-load-timeout");
          if (revision !== profileLoadRevision || state.member?.uid !== viewer || !dialog.open) return;
          if (!snapshot.exists() || snapshot.data().deleted === true) throw new Error("profile-unavailable");
          member = { id:snapshot.id, ...snapshot.data() };
          state.members.set(memberId, member);
        } catch {
          if (revision === profileLoadRevision && dialog.open && state.member?.uid === viewer) document.getElementById("memberProfileContent").innerHTML = `<p class="error" data-no-translate>${escapeHtml(feedBrowseText("profileFailed"))}</p>`;
          return;
        } finally {
          if (revision === profileLoadRevision) document.getElementById("memberProfileContent").removeAttribute("aria-busy");
        }
      }
      const profile = member.profile || {};
      const displayName = profile.displayName || member.username || "會員";
      const groups = [
        ["個人概況", [
          ["身高", format(profile.heightCm, "cm")], ["體重", format(profile.weightKg, "kg")],
          ["膚色", selectedLabel(profile, "skinTone", "skinToneOther")], ["身材", selectedLabel(profile, "bodyType", "bodyTypeOther")],
          ["經驗程度", profile.experienceLevel]
        ]],
        ["鎖具與配戴", [
          ["鎖具類型", profile.deviceType], ["鎖具品牌", selectedLabel(profile, "lockBrand", "lockBrandOther")],
          ["型號", profile.lockModel], ["顏色", profile.lockColor],
          ["鎖定方式", selectedLabel(profile, "lockingMethod", "lockingMethodOther")], ["配戴頻率", profile.wearSchedule],
          ["持鑰狀態", profile.keyholderStatus], ["上鎖日期", profile.lockDate],
          ["預計開鎖日期", profile.expectedUnlockDate === "indefinite" ? "無期限" : profile.expectedUnlockDate]
        ]],
        ["尺寸與合身", [
          ["籠體尺寸", pair(profile.cageLengthCm, profile.cageWidthCm, "cm")], ["合身狀態", profile.fitStatus],
          ["包皮狀態", profile.foreskinStatus], ["未配戴長度", format(profile.bodyLengthCm, "cm")],
          ["未配戴周長", format(profile.bodyGirthCm, "cm")], ["公開備註", profile.lockProfileNote]
        ]]
      ].map(([title, fields]) => [title, fields.filter(([, value]) => value)]).filter(([, fields]) => fields.length);
      document.getElementById("memberProfileTitle").textContent = displayName;
      document.getElementById("memberProfileTitle").dataset.noTranslate = "";
      document.getElementById("memberProfileContent").innerHTML = (badgeChipHtml(memberId) ? `<p class="profile-badge">${badgeChipHtml(memberId)}</p>` : "") + (groups.length
        ? `<div class="profile-groups">${groups.map(([title, fields]) => `<section class="profile-group"><h3>${escapeHtml(title)}</h3><dl class="profile-list">${fields.map(([label, value]) => `<div class="profile-row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl></section>`).join("")}</div>`
        : '<p class="muted">這位會員尚未填寫公開資料。</p>');
      void renderProfileCalendar(memberId, document.getElementById("memberProfileContent"));
      translatePage();
      if (!ownerBadges.has(memberId)) void loadOwnerBadges([memberId]).then(() => {
        if (revision === profileLoadRevision && dialog.open && badgeChipHtml(memberId) && !document.querySelector("#memberProfileContent .profile-badge")) document.getElementById("memberProfileContent").insertAdjacentHTML("afterbegin", `<p class="profile-badge">${badgeChipHtml(memberId)}</p>`);
      });
      if (!dialog.open) dialog.showModal();
    }

    function selectedLabel(profile, key, otherKey) {
      return profile[key] === "其他" ? profile[otherKey] || "其他" : profile[key] || "";
    }

    function updateFeedActionStates() {
      const uid = state.member?.uid;
      document.querySelectorAll("[data-report]").forEach(button => {
        const action = feedWrites.get(`report:${uid}:${button.dataset.report}`);
        const status = action?.status;
        button.disabled = ["pending", "slow", "confirmed"].includes(status);
        button.setAttribute("aria-busy", String(status === "pending" || status === "slow"));
        const label = status === "pending" ? "正在送出檢舉…" : status === "slow" ? "連線較慢，仍在確認…" : status === "confirmed" ? "已送出檢舉" : status === "failed" ? "檢舉失敗，點此重試" : "檢舉此任務";
        // The report control is the "⋯" icon on the card; its state shows in its label and the report sheet.
        button.title = label;
        button.setAttribute("aria-label", label);
        button.classList.toggle("reported", status === "confirmed");
      });
      document.querySelectorAll("[data-review]").forEach(button => {
        const action = feedWrites.get(`review:${uid}:${button.dataset.submission}`);
        const busy = action && ["pending", "slow", "confirmed"].includes(action.status);
        button.disabled = Boolean(busy || reviewLocks.has(button.dataset.submission));
        const chosen = action?.meta.decision === button.dataset.review;
        button.setAttribute("aria-busy", String(Boolean(busy && action.status !== "confirmed")));
        const text = chosen && action.status === "pending" ? "正在送出…" : chosen && action.status === "slow" ? "連線較慢，仍在確認…" : chosen && action.status === "failed" ? "送出失敗，點此重試" : button.dataset.review === "approved" ? "符合條件" : "不符合條件";
        const label = button.querySelector(".review-label");
        if (label) label.textContent = text; else button.textContent = text;
      });
    }

    async function reviewSubmission(button) {
      const submissionId = button.dataset.submission, uid = state.member?.uid;
      if (!uid || reviewLocks.has(submissionId)) return;
      const revision = authRevision;
      reviewLocks.add(submissionId);
      const review = { submissionId, reviewerId: uid, decision: button.dataset.review, createdAt: new Date().toISOString() };
      const id = `${submissionId}_${uid}`;
      // Optimistic: the vote and the new totals show at once; undone below if the write fails.
      const optimistic = { id, ...review, optimistic: true };
      state.reviews = [...state.reviews.filter(item => item.id !== id), optimistic];
      renderFeed();
      const result = await feedWrites.run(`review:${uid}:${submissionId}`, () => setDoc(doc(db, "reviews", id), review), { decision: review.decision });
      if (state.member?.uid !== uid || revision !== authRevision) return;
      if (result.ok) {
        const confirmedReview = { id, ...review };
        acknowledgedReviews.set(id, { epoch: ++reviewWriteEpoch, review: confirmedReview });
        state.reviews = [...state.reviews.filter(item => item.id !== id), confirmedReview];
        writeReturnCache(state.member, state.posts, state.reviews);
      } else {
        state.reviews = state.reviews.filter(item => item !== optimistic);
      }
      reviewLocks.delete(submissionId);
      renderFeed();
    }

    // Short labels of the v5 home (tab bar, quick review). Kept out of the sentence dictionary: words like 驗證 or 我的
    // would otherwise be swapped inside longer sentences.
    const V5_TEXT = {
      "zh-Hant":{home:"首頁",verify:"驗證",keyholder:"持鑰者",me:"我的",nav:"主要功能",skip:"略過",quick:"快速驗證",yes:"符合條件",no:"不符合條件",hint:"左滑不符合・右滑符合",done:"今天都驗完了",thanks:"謝謝你，社群因此更可信。",count:"這次驗證了 {n} 張",close:"關閉",task:"選擇今天驗證方式",more:"檢舉此任務",todayLabel:"今日驗證",kindCode:"驗證碼任務",kindPlace:"指定地點任務",reviewed:"今天已有 {n} 人驗證・符合率 {rate}%",waiting:"已送出，等待其他會員驗證",calendar:"近 4 週驗證紀錄",calendarCode:"驗證碼任務",calendarBoth:"兩種都完成",calendarPlace:"指定地點任務",calendarDays:"近 4 週有 {n} 天完成"},
      en:{home:"Home",verify:"Verify",keyholder:"Keyholder",me:"Me",nav:"Main menu",skip:"Skip",quick:"Quick review",yes:"Eligible",no:"Not eligible",hint:"Swipe left: not eligible · right: eligible",done:"All reviewed for today",thanks:"Thank you. It makes the community more trustworthy.",count:"You reviewed {n} this time",close:"Close",task:"Choose today's verification",more:"Report this task",todayLabel:"Today's verification",kindCode:"Code task",kindPlace:"Location task",reviewed:"{n} members checked today · {rate}% eligible",waiting:"Sent. Waiting for other members to check",calendar:"Last 4 weeks",calendarCode:"Code task",calendarBoth:"Both tasks",calendarPlace:"Location task",calendarDays:"Done on {n} days in the last 4 weeks"},
      ja:{home:"ホーム",verify:"認証",keyholder:"キーホルダー",me:"マイページ",nav:"メインメニュー",skip:"スキップ",quick:"クイック認証",yes:"条件に合う",no:"条件に合わない",hint:"左へスワイプで合わない・右で合う",done:"今日の確認はすべて完了",thanks:"ありがとうございます。コミュニティの信頼性が高まります。",count:"今回 {n} 件を確認しました",close:"閉じる",task:"今日の認証方法を選ぶ",more:"このタスクを報告",todayLabel:"今日の認証",kindCode:"コードタスク",kindPlace:"場所タスク",reviewed:"今日 {n} 人が確認・適合率 {rate}%",waiting:"送信済み。他の会員の確認を待っています",calendar:"直近4週間の記録",calendarCode:"コードタスク",calendarBoth:"両方完了",calendarPlace:"場所タスク",calendarDays:"直近4週間で {n} 日完了"},
      ko:{home:"홈",verify:"인증",keyholder:"키홀더",me:"내 정보",nav:"주요 메뉴",skip:"건너뛰기",quick:"빠른 인증",yes:"조건 충족",no:"조건 미충족",hint:"왼쪽으로 밀면 미충족 · 오른쪽은 충족",done:"오늘 확인을 모두 마쳤어요",thanks:"감사합니다. 덕분에 커뮤니티가 더 믿을 만해져요.",count:"이번에 {n}건을 확인했어요",close:"닫기",task:"오늘의 인증 방식 선택",more:"이 과제 신고",todayLabel:"오늘의 인증",kindCode:"코드 과제",kindPlace:"장소 과제",reviewed:"오늘 {n}명이 확인 · 충족률 {rate}%",waiting:"제출 완료. 다른 회원의 확인을 기다리는 중",calendar:"최근 4주 기록",calendarCode:"코드 과제",calendarBoth:"둘 다 완료",calendarPlace:"장소 과제",calendarDays:"최근 4주 중 {n}일 완료"},
      vi:{home:"Trang chủ",verify:"Xác minh",keyholder:"Người giữ khóa",me:"Tôi",nav:"Menu chính",skip:"Bỏ qua",quick:"Xác minh nhanh",yes:"Đạt",no:"Không đạt",hint:"Vuốt trái: không đạt · phải: đạt",done:"Hôm nay đã xác minh hết",thanks:"Cảm ơn bạn. Cộng đồng nhờ đó đáng tin hơn.",count:"Lần này bạn đã xác minh {n} ảnh",close:"Đóng",task:"Chọn cách xác minh hôm nay",more:"Báo cáo nhiệm vụ này",todayLabel:"Xác minh hôm nay",kindCode:"Nhiệm vụ mã",kindPlace:"Nhiệm vụ địa điểm",reviewed:"Hôm nay {n} người đã xác minh · {rate}% đạt",waiting:"Đã gửi. Đang chờ thành viên khác xác minh",calendar:"4 tuần gần đây",calendarCode:"Nhiệm vụ mã",calendarBoth:"Cả hai",calendarPlace:"Nhiệm vụ địa điểm",calendarDays:"Hoàn thành {n} ngày trong 4 tuần gần đây"},
      ms:{home:"Utama",verify:"Sahkan",keyholder:"Pemegang kunci",me:"Saya",nav:"Menu utama",skip:"Langkau",quick:"Semakan pantas",yes:"Layak",no:"Tidak layak",hint:"Leret kiri: tidak layak · kanan: layak",done:"Semua sudah disemak hari ini",thanks:"Terima kasih. Komuniti jadi lebih dipercayai.",count:"Anda menyemak {n} kali ini",close:"Tutup",task:"Pilih pengesahan hari ini",more:"Laporkan tugasan ini",todayLabel:"Pengesahan hari ini",kindCode:"Tugasan kod",kindPlace:"Tugasan lokasi",reviewed:"{n} ahli menyemak hari ini · {rate}% layak",waiting:"Dihantar. Menunggu semakan ahli lain",calendar:"4 minggu lepas",calendarCode:"Tugasan kod",calendarBoth:"Kedua-duanya",calendarPlace:"Tugasan lokasi",calendarDays:"Selesai {n} hari dalam 4 minggu lepas"},
      fil:{home:"Home",verify:"I-verify",keyholder:"Keyholder",me:"Ako",nav:"Pangunahing menu",skip:"Laktawan",quick:"Mabilis na review",yes:"Pasok",no:"Hindi pasok",hint:"Swipe pakaliwa: hindi pasok · pakanan: pasok",done:"Na-review mo na lahat ngayon",thanks:"Salamat. Mas mapagkakatiwalaan ang komunidad dahil dito.",count:"{n} ang na-review mo ngayon",close:"Isara",task:"Piliin ang verification ngayon",more:"I-report ang task na ito",todayLabel:"Verification ngayon",kindCode:"Code task",kindPlace:"Location task",reviewed:"{n} ang nag-check ngayon · {rate}% pasok",waiting:"Naipadala. Hinihintay ang check ng ibang miyembro",calendar:"Huling 4 linggo",calendarCode:"Code task",calendarBoth:"Parehong task",calendarPlace:"Location task",calendarDays:"Natapos sa {n} araw sa huling 4 linggo"}
    };
    function v5Text(key) {
      const language = document.getElementById("languageSelect")?.value || "zh-Hant";
      return (V5_TEXT[language] || V5_TEXT.en)[key] ?? V5_TEXT["zh-Hant"][key];
    }
    function renderV5Labels() {
      document.querySelectorAll("[data-v5]").forEach(element => { element.textContent = v5Text(element.dataset.v5); });
      document.getElementById("homeTabs").setAttribute("aria-label", v5Text("nav"));
      document.querySelector('[data-home-tab="task"]').setAttribute("aria-label", v5Text("task"));
      quickReviewDialog.setAttribute("aria-label", v5Text("quick"));
      document.getElementById("closeQuickReview").setAttribute("aria-label", v5Text("close"));
    }
    document.getElementById("languageSelect")?.addEventListener("change", () => { renderV5Labels(); if (quickReviewDialog.open) renderQuickReview(); });

    // "今天都驗完了": shown in the 待我驗證 feed and at the end of quick review.
    function reviewDoneHtml() {
      return `<div class="panel review-done" data-no-translate><span class="review-done-icon" aria-hidden="true"><span class="ui-icon icon-verify"></span></span><strong>${escapeHtml(v5Text("done"))}</strong><p class="muted">${escapeHtml(v5Text("thanks"))}</p></div>`;
    }

    // Quick review (v5.0.0, the 驗證 tab): one photo at a time, 符合／不符合 by button or swipe, then the next.
    const quickReviewDialog = document.getElementById("quickReviewDialog");
    const quickReview = { ids: [], index: 0, done: 0 };
    function quickReviewPost() {
      return state.posts.find(post => post.id === quickReview.ids[quickReview.index]) || null;
    }
    function renderQuickReview() {
      const stage = document.getElementById("quickReviewStage"), total = quickReview.ids.length;
      const post = quickReview.index < total ? quickReviewPost() : null;
      document.getElementById("quickReviewProgress").textContent = post ? `${quickReview.index + 1} / ${total}` : "";
      document.getElementById("quickReviewBar").style.width = `${total ? Math.round((Math.min(quickReview.index, total) / total) * 100) : 100}%`;
      quickReviewDialog.classList.toggle("finished", !post);
      if (!post) {
        stage.innerHTML = reviewDoneHtml();
        const note = document.createElement("p");
        note.className = "quick-review-count";
        note.textContent = quickReview.done ? v5Text("count").replace("{n}", quickReview.done) : "";
        stage.firstElementChild.append(note);
        return;
      }
      const type = displayTaskType(post.taskType || (post.taskCode ? "驗證任務碼" : "驗證任務"));
      const instruction = post.taskInstruction && post.taskInstruction !== CODE_TASK.instruction ? post.taskInstruction : "";
      stage.innerHTML = `<article class="qr-card">
          <div class="qr-meta" data-no-translate><span class="member-avatar">${escapeHtml(String(post.displayName || "會").trim().charAt(0) || "會")}</span><strong>${escapeHtml(post.displayName || "會員")}</strong><time class="muted">${escapeHtml(relativePostTime(post.createdAt))}</time></div>
          <div class="qr-photo"><img alt="${escapeHtml(post.displayName || "會員")}的任務驗證照片" decoding="async"></div>
          <div class="public-details">${post.taskCode ? `<span>任務碼 ${escapeHtml(post.taskCode)}</span>` : ""}<span>${escapeHtml(type)}</span></div>
          ${instruction ? `<p class="task-summary">${escapeHtml(instruction)}</p>` : ""}
        </article>`;
      stage.querySelector("img").src = listImage(post);
    }
    async function openQuickReview() {
      if (!state.member || !memberVerified()) return;
      if (!feedHasSnapshot) await loadSubmissions().catch(() => false);
      quickReview.ids = pendingReviewPosts().map(post => post.id);
      quickReview.index = 0;
      quickReview.done = 0;
      renderQuickReview();
      if (!quickReviewDialog.open) quickReviewDialog.showModal();
      markHomeTab();
    }
    function quickReviewNext(decision) {
      const post = quickReviewPost();
      if (!post) return;
      if (decision) { quickReview.done += 1; void reviewSubmission({ dataset: { submission: post.id, review: decision } }); }
      quickReview.index += 1;
      renderQuickReview();
    }
    document.getElementById("quickReviewYes").addEventListener("click", () => quickReviewNext("approved"));
    document.getElementById("quickReviewNo").addEventListener("click", () => quickReviewNext("rejected"));
    document.getElementById("skipQuickReview").addEventListener("click", () => quickReviewNext(null));
    document.getElementById("closeQuickReview").addEventListener("click", () => quickReviewDialog.close());
    quickReviewDialog.addEventListener("close", () => { markHomeTab(); renderFeed(); });
    renderV5Labels();

    // Today card (v5.1.0): how members judged today's own photo(s). Read at most every 2 minutes.
    // var, not const: renderTaskChoice can run while the module is still loading (cached home paint).
    var todayReviews = { key: "", at: 0, text: "" };
    function renderTodayReviews() {
      const element = document.getElementById("todayReviews");
      element.textContent = todayReviews.text;
      element.classList.toggle("hidden", !todayReviews.text);
    }
    async function loadTodayReviews(force = false) {
      if (!todayReviews) return;
      const uid = state.member?.uid;
      if (!uid || !memberVerified()) return;
      const date = memberDate(), ids = Object.keys(TASK_KINDS).map(kind => taskKey(uid, date, kind)).filter(id => knownSubmitted(id));
      const key = `${uid}|${ids.join(",")}`;
      if (!ids.length) { todayReviews.key = key; todayReviews.text = ""; renderTodayReviews(); return; }
      if (!force && key === todayReviews.key && Date.now() - todayReviews.at < 120000) { renderTodayReviews(); return; }
      todayReviews.key = key; todayReviews.at = Date.now();
      try {
        const snapshot = await getDocs(query(collection(db, "reviews"), where("submissionId", "in", ids)));
        if (state.member?.uid !== uid || todayReviews.key !== key) return;
        const votes = snapshot.docs.map(item => item.data()), approved = votes.filter(vote => vote.decision === "approved").length;
        todayReviews.text = votes.length ? v5Text("reviewed").replace("{n}", votes.length).replace("{rate}", Math.round((approved / votes.length) * 100)) : v5Text("waiting");
      } catch (error) { console.warn("Today's reviews could not be loaded.", error); todayReviews.text = ""; }
      renderTodayReviews();
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden && state.member) void loadTodayReviews(); });
    document.getElementById("languageSelect")?.addEventListener("change", () => { todayReviews.at = 0; void loadTodayReviews(); });

    // Profile calendar (v5.1.0): the last 4 weeks of submissions (Taipei dates), code task, location task or both.
    // One query (owner + the 28 dates, no composite index needed); cached for the session.
    const recentDays = new Map();
    function taipeiDateOffset(days) {
      return new Date(Date.now() + 8 * 3600000 + days * 86400000).toISOString().slice(0, 10);
    }
    async function loadRecentDays(uid) {
      if (recentDays.has(uid)) return recentDays.get(uid);
      const dates = Array.from({ length: 28 }, (_, index) => taipeiDateOffset(index - 27));
      const promise = getDocs(query(collection(db, "submissions"), where("ownerId", "==", uid), where("submittedDate", "in", dates))).then(snapshot => {
        const days = new Map();
        snapshot.docs.forEach(item => {
          const date = item.data().submittedDate, kind = item.id.endsWith("_place") ? "place" : "code";
          days.set(date, days.has(date) && days.get(date) !== kind ? "both" : kind);
        });
        return { dates, days };
      });
      recentDays.set(uid, promise);
      promise.catch(() => recentDays.delete(uid));
      return promise;
    }
    async function renderProfileCalendar(uid, container) {
      const holder = document.createElement("section");
      holder.className = "profile-group profile-calendar";
      holder.dataset.noTranslate = "";
      holder.setAttribute("aria-busy", "true");
      holder.innerHTML = `<h3>${escapeHtml(v5Text("calendar"))}</h3><div class="calendar-dots" aria-hidden="true">${"<i></i>".repeat(28)}</div>`;
      container.prepend(holder);
      try {
        const { dates, days } = await loadRecentDays(uid);
        if (!holder.isConnected) return;
        const today = taipeiDateOffset(0);
        holder.querySelector(".calendar-dots").innerHTML = dates.map(date => `<i class="${days.get(date) || ""}${date === today ? " today" : ""}" title="${escapeHtml(date)}"></i>`).join("");
        holder.insertAdjacentHTML("beforeend", `<p class="calendar-summary">${escapeHtml(v5Text("calendarDays").replace("{n}", days.size))}</p><p class="calendar-legend"><span><i class="code"></i>${escapeHtml(v5Text("calendarCode"))}</span><span><i class="place"></i>${escapeHtml(v5Text("calendarPlace"))}</span><span><i class="both"></i>${escapeHtml(v5Text("calendarBoth"))}</span></p>`);
      } catch (error) {
        console.warn("Profile calendar could not be loaded.", error);
        holder.remove();
      } finally {
        holder.removeAttribute("aria-busy");
      }
    }

    // Landing page numbers (v5.1.0): publicStats/summary, written each night by the maintenance job.
    (async () => {
      try {
        const snapshot = await getDoc(doc(db, "publicStats", "summary"));
        const stats = snapshot.exists() ? snapshot.data() : null;
        if (!stats || !(stats.totalVerifications > 0)) return;
        const number = value => Number(value || 0).toLocaleString("zh-TW");
        document.getElementById("statYesterday").textContent = number(stats.yesterdayVerifications);
        document.getElementById("statTotal").textContent = number(stats.totalVerifications);
        document.getElementById("statMatch").textContent = Number.isFinite(stats.matchRate) ? `${stats.matchRate}%` : "—";
        document.getElementById("statUpdated").textContent = stats.yesterdayDate ? `統計至 ${stats.yesterdayDate}（台北時間），每天凌晨更新` : "";
        document.getElementById("communityStats").classList.remove("hidden");
      } catch (error) { console.warn("Community numbers could not be loaded.", error); }
    })();
    // Swipe the photo: right = 符合, left = 不符合 (the card follows the finger; short drags snap back).
    (() => {
      const stage = document.getElementById("quickReviewStage");
      let startX = null, dx = 0;
      stage.addEventListener("pointerdown", event => {
        if (!quickReviewPost() || event.button > 0) return;
        startX = event.clientX; dx = 0;
        stage.setPointerCapture?.(event.pointerId);
      });
      stage.addEventListener("pointermove", event => {
        if (startX === null) return;
        dx = event.clientX - startX;
        const card = stage.querySelector(".qr-card");
        if (card) { card.style.transform = `translateX(${dx}px) rotate(${dx / 30}deg)`; card.dataset.lean = dx > 40 ? "yes" : dx < -40 ? "no" : ""; }
      });
      const end = () => {
        if (startX === null) return;
        startX = null;
        const card = stage.querySelector(".qr-card");
        if (Math.abs(dx) > 90) quickReviewNext(dx > 0 ? "approved" : "rejected");
        else if (card) { card.style.transform = ""; card.dataset.lean = ""; }
        dx = 0;
      };
      stage.addEventListener("pointerup", end);
      stage.addEventListener("pointercancel", end);
    })();

    function updateReportComposerForm() {
      const form = document.getElementById("reportForm"), reason = form.elements.reason.value;
      const details = document.getElementById("reportDetails"), key = reportComposer.reporterUid && reportComposer.submissionId ? `report:${reportComposer.reporterUid}:${reportComposer.submissionId}` : "";
      const action = key ? feedWrites.get(key) : null;
      details.required = reason === "other";
      const locked = reportComposer.pendingKey === key || reportComposer.existingKey === key || ["pending", "slow", "confirmed"].includes(action?.status);
      const withdraw = document.getElementById("withdrawReport");
      withdraw.textContent = uiText("撤回檢舉");
      withdraw.classList.toggle("hidden", !key || !(reportComposer.existingKey === key || action?.status === "confirmed"));
      form.querySelectorAll("input, textarea").forEach(field => { field.disabled = locked; });
      document.getElementById("submitReport").disabled = locked || !reason || (reason === "other" && !details.value.trim());
    }

    function updateReportComposerStatus(key, entry) {
      if (!reportComposer.submissionId || key !== `report:${reportComposer.reporterUid}:${reportComposer.submissionId}`) return;
      const message = document.getElementById("reportMessage");
      if (entry.status === "pending") message.textContent = reportCopy("sending");
      else if (entry.status === "slow") message.textContent = reportCopy("slow");
      else if (entry.status === "failed") message.textContent = reportCopy("failed");
      updateReportComposerForm();
    }

    function openReportComposer(submissionId) {
      const uid = state.member?.uid, post = state.posts.find(item => item.id === submissionId);
      if (!uid || !post || post.ownerId === uid) return;
      const keepDraft = reportComposer.submissionId === submissionId && reportComposer.reporterUid === uid;
      reportComposer.submissionId = submissionId;
      reportComposer.reporterUid = uid;
      const form = document.getElementById("reportForm");
      if (!keepDraft) form.reset();
      updateReportComposerLanguage();
      const type = displayTaskType(post.taskType || (post.taskCode ? "驗證任務碼" : "驗證任務"));
      const detail = post.taskInstruction || post.taskCode || "";
      document.getElementById("reportTaskPreview").textContent = detail ? `${type}｜${detail}` : type;
      document.getElementById("reportMessage").textContent = "";
      const action = feedWrites.get(`report:${uid}:${submissionId}`);
      if (action?.status === "confirmed") document.getElementById("reportMessage").textContent = reportCopy("confirmed");
      else if (action?.status === "pending") document.getElementById("reportMessage").textContent = reportCopy("sending");
      else if (action?.status === "slow") document.getElementById("reportMessage").textContent = reportCopy("slow");
      else if (action?.status === "failed") document.getElementById("reportMessage").textContent = reportCopy("failed");
      reportComposer.existingKey = null;
      updateReportComposerForm();
      // v6.2.0: a report sent earlier (another visit) can be withdrawn while it is still open.
      if (!action) {
        const key = `report:${uid}:${submissionId}`;
        getDoc(doc(db, "reports", `${submissionId}_${uid}`)).then(snapshot => {
          if (!snapshot.exists() || snapshot.data().status !== "open" || reportComposer.submissionId !== submissionId || reportComposer.reporterUid !== uid) return;
          reportComposer.existingKey = key;
          document.getElementById("reportMessage").textContent = uiText("你已檢舉過這筆任務，管理員處理前可以撤回。");
          updateReportComposerForm();
        }, () => {});
      }
      const dialog = document.getElementById("reportDialog");
      if (!dialog.open) dialog.showModal();
      form.querySelector('input[name="reason"]')?.focus({ preventScroll:true });
    }

    async function withdrawReport() {
      const uid = state.member?.uid, submissionId = reportComposer.submissionId, key = uid && submissionId ? `report:${uid}:${submissionId}` : "";
      if (!key || uid !== reportComposer.reporterUid || reportComposer.pendingKey === key || !confirm(uiText("確定撤回這筆檢舉？"))) return;
      reportComposer.pendingKey = key;
      updateReportComposerForm();
      const message = document.getElementById("reportMessage");
      try {
        await deleteDoc(doc(db, "reports", `${submissionId}_${uid}`));
        feedWrites.forget(key);
        if (reportComposer.existingKey === key) reportComposer.existingKey = null;
        if (reportComposer.submissionId === submissionId) { document.getElementById("reportForm").reset(); message.textContent = uiText("已撤回檢舉。"); }
      } catch { message.textContent = uiText("撤回失敗，請稍後再試。"); }
      finally { if (reportComposer.pendingKey === key) reportComposer.pendingKey = null; updateReportComposerForm(); }
    }
    document.getElementById("withdrawReport").addEventListener("click", () => void withdrawReport());
    async function submitReportComposer(event) {
      event.preventDefault();
      const uid = state.member?.uid, submissionId = reportComposer.submissionId, revision = authRevision;
      const key = uid && submissionId ? `report:${uid}:${submissionId}` : "";
      if (!uid || uid !== reportComposer.reporterUid || !submissionId || reportComposer.pendingKey === key) return;
      const form = event.currentTarget, formData = new FormData(form), reason = String(formData.get("reason") || ""), details = String(formData.get("details") || "").trim();
      if (!REPORT_REASON_LABELS[reason] || (reason === "other" && !details)) { updateReportComposerForm(); return; }
      reportComposer.pendingKey = key;
      document.getElementById("reportMessage").textContent = reportCopy("sending");
      updateReportComposerForm();
      const result = await feedWrites.run(key, async () => {
        // One write instead of read-then-write: the report id is fixed per member, and rules refuse a second create.
        const reference = doc(db, "reports", `${submissionId}_${uid}`);
        try {
          await setDoc(reference, {
            submissionId, reporterId:uid, createdAt:new Date().toISOString(), status:"open",
            reason, details
          });
        } catch (error) {
          if (error?.code === "permission-denied" && await getDoc(reference).then(snapshot => snapshot.exists(), () => false)) return { duplicate:true };
          throw error;
        }
        return { duplicate:false };
      }, { reason });
      if (reportComposer.pendingKey === key) reportComposer.pendingKey = null;
      if (state.member?.uid !== uid || revision !== authRevision || reportComposer.submissionId !== submissionId) return;
      if (result.ok) document.getElementById("reportMessage").textContent = result.value?.duplicate ? reportCopy("duplicate") : reportCopy("sent");
      else document.getElementById("reportMessage").textContent = reportCopy("retry");
      updateReportComposerForm();
    }

    async function watermark(file) {
      const source = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = source;
        await image.decode();
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.round(image.naturalWidth * scale);
        canvas.height = Math.round(image.naturalHeight * scale);
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        context.save();
        context.translate(canvas.width / 2, canvas.height / 2);
        context.rotate(-Math.PI / 8);
        context.font = `700 ${Math.max(18, Math.round(canvas.width * 0.025))}px sans-serif`;
        context.fillStyle = "rgba(255,255,255,.52)";
        context.strokeStyle = "rgba(0,0,0,.55)";
        context.lineWidth = Math.max(2, Math.round(canvas.width * 0.002));
        const mark = `LOCKSPACE · ${new Date().toLocaleDateString("zh-TW")} · 任務驗證`;
        const stepX = Math.max(260, Math.round(canvas.width * 0.55));
        const stepY = Math.max(110, Math.round(canvas.width * 0.12));
        for (let y = -canvas.height; y < canvas.height * 2; y += stepY) {
          for (let x = -canvas.width; x < canvas.width * 2; x += stepX) {
            context.strokeText(mark, x, y);
            context.fillText(mark, x, y);
          }
        }
        context.restore();
        return encodePhoto(canvas);
      } finally {
        URL.revokeObjectURL(source);
      }
    }

    function format(value, unit) {
      return value ? `${value} ${unit}` : "";
    }

    function pair(a, b, unit) {
      return a || b ? `${a || "—"} × ${b || "—"} ${unit}` : "";
    }

    function formatDate(value) {
      if (!value) return "";
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString(memberLocale(), { timeZone: memberTimeZone(), year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
    }

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      })[char]);
    }

    function withTimeout(promise, timeoutMs, message) {
      let timer;
      return Promise.race([
        promise,
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), timeoutMs); })
      ]).finally(() => clearTimeout(timer));
    }

    let authRevision = 0;
    function cachedPageUsable(cached) {
      return Boolean(cached) && ["approved", "pending", "rejected"].includes(cached.member?.verification?.status);
    }
    function paintCachedHome(cached) {
      state.member = cached.member;
      state.posts = cached.posts;
      state.reviews = [];
      state.reviewSummaryCache = new Map(cached.reviewSummaries.map(summary => [summary.submissionId, summary]));
      reviewReady.clear();
      feedHasSnapshot = true;
      feedLoadedAt = 0;
      setGreeting("memberHeroTitle", cached.member.profile.displayName || cached.member.account, "，今天想挑戰什麼？");
      document.getElementById("memberChip").textContent = "上次開啟的內容 · 背景更新中";
      showOnly(dashboardPage);
      renderVerificationGate();
      restoreHomeNotices(cached.member.uid);
      showKnownRecoveryReminder(cached.member.uid);
      if (memberVerified()) renderFeed();
    }
    async function handleAuthState(user) {
      const revision = ++authRevision;
      // Auth can notify before createUser resolves or after a failed profile write.
      // Neither callback should replace an in-progress registration draft.
      const saving = state.registrationSaving;
      if (user && (saving?.uid === user.uid || (saving?.email && !saving.uid && saving.email === user.email) || state.registrationDraftUid === user.uid)) return;
      const previousUid = state.member?.uid || state.registrationDraftUid || saving?.uid;
      if (!user || (previousUid && previousUid !== user.uid)) {
        homeNavigation.reset();
        try { localStorage.removeItem("lockspace-active-session"); } catch {}
        clearReturnCache();
        feedWrites.clear();
        onboarding.reset();

        feedHasSnapshot = false;
        state.member = null;
        state.dailyTask = null;
        state.dailyTasks.clear();
        state.taskKind = "code";
        state.clock = null;
        clockLoad = null;
        state.earlyPaintUid = null;
        if (!user) forgetHomeNotices();
        try { localStorage.removeItem(HOME_STATUS_KEY); } catch {}
        document.documentElement.classList.remove("home-known", "verification-locked", "lockproof-locked");
        streakUi.pushEnabled = false; streakUi.pushChecked = false; streakUi.pushElsewhere = false; streakUi.busy = false; streakUi.note = "";
        document.getElementById("streakCard").classList.add("hidden");
        document.getElementById("pushReminder").classList.add("hidden");
        document.getElementById("taskTileStatus").classList.add("hidden");
        reviewReady.clear();
        feedLoadedAt = 0;
        state.registrationDraftUid = null;
        ++feedLoadRevision;
        ++profileLoadRevision;
        feedCursor = null; feedHasMore = false; feedLoading = false;
        reviewLocks.clear(); acknowledgedReviews.clear(); reviewWriteEpoch = 0;
        state.feedback = [];
        for (const id of ["memberProfileDialog", "notificationsDialog", "taskIdeaDialog", "reportDialog", "badgeDialog"]) { const dialog = document.getElementById(id); if (dialog.open) dialog.close(); }
        reportComposer.submissionId = null; reportComposer.reporterUid = null; reportComposer.pendingKey = null;
        resetBadgeState(null);
        ownerBadges.clear();
        renderOwnBadgeChip();
        document.getElementById("memberProfileTitle").textContent = "";
        document.getElementById("memberProfileContent").innerHTML = "";
        document.getElementById("notificationsList").innerHTML = "";
        document.getElementById("feedbackRepliesSection").classList.add("hidden");
        document.getElementById("notificationsBadge").textContent = "";
        document.getElementById("notificationsBadge").classList.add("hidden");
        document.getElementById("feedFilter").value = "all";
        feedFilterChosen = false;
        quickReviewDialog.open && quickReviewDialog.close();
        document.getElementById("meTabCount").classList.add("hidden");
        state.posts = [];
        state.reviews = [];
        state.reviewSummaryCache.clear();
        state.members = new Map();
        document.getElementById("feed").innerHTML = "";
        document.getElementById("feed").setAttribute("aria-busy", "false");
        document.getElementById("refreshFeedButton").disabled = false;
        feedStatusKind = "";
        renderFeedStatus();
        state.pendingCredentials = null;
        state.registrationSaving = null;
        state.previewUrl = "";
        loginForm.reset();
        quickSignupForm.reset();
        profileForm.reset();
        document.getElementById("profileProgress").classList.add("hidden");
        profileForm.removeAttribute("aria-busy");
        profileForm.querySelector('[type="submit"]').disabled = false;
        document.getElementById("upload").reset();
        document.getElementById("previewFrame").classList.add("hidden");
        document.getElementById("photoPreview").removeAttribute("src");
        document.getElementById("reportForm").reset();
        document.getElementById("adminLink").classList.add("hidden");
        const calendar = document.getElementById("birthDateDialog");
        if (calendar.open) calendar.close();
      }
      if (!user) {
        showLoginPage();
        if (state.authNotice) {
          showError("loginError", state.authNotice);
          state.authNotice = "";
        }
        return;
      }
      // Already painted from the cache at startup, before sign-in was restored.
      const early = state.earlyPaintUid === user.uid;
      state.earlyPaintUid = null;
      const cached = early ? null : readReturnCache(user.uid);
      if (early) {
        // nothing to repaint
      } else if (cachedPageUsable(cached)) {
        paintCachedHome(cached);
        checkRecoveryReminder();
      } else {

        document.getElementById("memberHeroTitle").textContent = "今天的任務，從這裡開始";
        document.getElementById("memberChip").textContent = "";
        document.getElementById("feed").replaceChildren();
        showOnly(dashboardPage);
        renderVerificationGate();
      }
      document.getElementById("memberLoadStatus").textContent = "正在讀取你的會員資料…";
      document.getElementById("retryMemberButton").classList.add("hidden");
      let snapshot;
      try {
        snapshot = await withTimeout(readMemberProfile(app, user.uid), 10000, "member-load-timeout");
      } catch {
        if (revision !== authRevision) return;
        homeNavigation.reset();
        showOnly(bootPage);
        document.getElementById("memberLoadStatus").textContent = "連線比平常久。你的登入仍保留，請再試一次。";
        document.getElementById("retryMemberButton").classList.remove("hidden");
        return;
      }
      if (revision !== authRevision) return;
      if (snapshot.exists() && snapshot.data().deleted === true) {
        homeNavigation.reset();
        clearReturnCache();
        state.authNotice = "此會員帳號已停用。";
        await signOut(auth);
        return;
      }
      if (!snapshot.exists()) {
        // Keyholder-only accounts have no member profile; send them to their page.
        const keyholder = await getDoc(doc(db, "keyholders", user.uid)).catch(() => null);
        if (revision !== authRevision) return;
        if (keyholder?.exists()) { location.replace("keyholder.html"); return; }
        homeNavigation.reset();
        clearReturnCache();
        state.member = null;
        state.posts = [];
        state.pendingCredentials = null;
        profileForm.reset();
        syncCustomFields();
        profileForm.elements.birthProof.required = true;
        profileForm.elements.displayName.value = user.email.split("@")[0];
        setProfileMode(false);
        showOnly(registrationPage);
        return;
      }
      try { localStorage.setItem("lockspace-active-session", "1"); localStorage.setItem("lockspace-returning-member", "true"); } catch {}
      state.member = {
        uid: user.uid,
        account: snapshot.data().username || user.email.split("@")[0],
        ...snapshot.data(),
      };
      state.pendingCredentials = null;
      loginForm.reset();
      quickSignupForm.reset();
      renderDashboard().catch(error => console.warn("Dashboard initialization failed.", error));
    }
    // Restoring sign-in takes a moment; show the member's last home right away instead of a blank page.
    (() => {
      let active = false;
      try { active = Boolean(localStorage.getItem("lockspace-active-session")); } catch {}
      const cached = active ? peekReturnCache() : null;
      if (!cachedPageUsable(cached)) return;
      try { paintCachedHome(cached); state.earlyPaintUid = cached.member.uid; }
      catch (error) { console.warn("Cached home could not be shown.", error); }
    })();
    onAuthStateChanged(auth, handleAuthState);
    // Script errors caught by error-report.js go to clientErrors for the nightly maintenance check.
    onAuthStateChanged(auth, user => {
      const reporter = window.LockspaceErrors;
      if (!reporter) return;
      if (!user) { reporter.detach(); return; }
      let sent = 0;
      reporter.attach(entry => {
        if (++sent > 5) return;
        addDoc(collection(db, "clientErrors"), { ...entry, userId: user.uid, appVersion: APP_VERSION, createdAt: serverTimestamp() }).catch(() => {});
      });
    });
    document.getElementById("retryMemberButton").addEventListener("click", () => void handleAuthState(auth.currentUser));
    homeNavigation.bind();
    window.dispatchEvent(new Event("lockspace-ready"));

    function accountEmail(username) {
      return `${String(username).trim().toLowerCase()}@members.lockspace.app`;
    }

    // Invite-a-friend: ?ref=CODE is remembered until the visitor registers.
    function referralLanguage() { return document.getElementById("languageSelect")?.value || "zh-Hant"; }
    function refText(key, values) { return referralCopy(referralLanguage(), key, values); }
    (() => {
      const code = readReferralParam(location.search);
      if (!code) return;
      rememberReferral(code);
      const url = new URL(location.href);
      url.searchParams.delete("ref");
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    })();
    function renderReferralNotice() {
      const notice = document.getElementById("referralNotice");
      const show = Boolean(storedReferral()) && !state.member;
      notice.classList.toggle("hidden", !show);
      if (show) notice.textContent = refText("landing");
    }
    renderReferralNotice();
    async function inviterFor(uid) {
      const code = storedReferral();
      if (!code) return null;
      try {
        const snapshot = await withTimeout(getDoc(doc(db, "referralCodes", code)), 8000, "referral-timeout");
        const inviterId = snapshot.exists() ? snapshot.data().ownerId : "";
        if (!inviterId || inviterId === uid) { forgetReferral(); return null; }
        return { inviterId, code };
      } catch { return null; }
    }
    const inviteState = { uid: null, code: "", invitees: null, busy: false, message: "", error: false };
    function renderInvite() {
      document.getElementById("inviteButton").textContent = refText("menu");
      const dialog = document.getElementById("inviteDialog");
      if (!dialog.open) return;
      document.getElementById("inviteDialogTitle").textContent = refText("title");
      document.getElementById("closeInvite").textContent = refText("close");
      document.getElementById("inviteIntro").textContent = refText("intro");
      const hasCode = Boolean(inviteState.code);
      const url = hasCode ? referralUrl(location, inviteState.code) : "";
      document.getElementById("inviteLinkField").classList.toggle("hidden", !hasCode);
      document.getElementById("inviteLinkLabel").textContent = refText("linkLabel");
      document.getElementById("inviteLink").value = url;
      for (const [id, key, visible] of [["inviteCopy", "copy", hasCode], ["inviteShare", "share", hasCode && typeof navigator.share === "function"], ["inviteCreate", "create", !hasCode && inviteState.invitees !== null]]) {
        const button = document.getElementById(id);
        button.textContent = refText(inviteState.busy && id === "inviteCreate" ? "creating" : key);
        button.classList.toggle("hidden", !visible);
        button.disabled = inviteState.busy;
      }
      const stats = document.getElementById("inviteStats");
      const summary = inviteState.invitees ? referralSummary(inviteState.invitees) : null;
      stats.classList.toggle("hidden", !summary || !hasCode);
      if (summary) stats.textContent = refText("stats", summary) + " — " + (summary.next ? refText("next", { n: summary.next - summary.verified, goal: summary.next }) : refText("allDone"));
      const message = document.getElementById("inviteMessage");
      message.textContent = inviteState.message || (inviteState.invitees === null ? refText("loading") : "");
      message.classList.toggle("error", inviteState.error);
    }
    async function openInvite() {
      const uid = state.member?.uid;
      if (!uid) return;
      if (inviteState.uid !== uid) Object.assign(inviteState, { uid, code: "", invitees: null });
      Object.assign(inviteState, { message: "", error: false });
      const dialog = document.getElementById("inviteDialog");
      if (!dialog.open) dialog.showModal();
      renderInvite();
      try {
        const [mine, sent] = await Promise.all([
          withTimeout(getDoc(doc(db, "memberReferrals", uid)), 12000, "referral-timeout"),
          withTimeout(getDocs(query(collection(db, "referrals"), where("inviterId", "==", uid))), 12000, "referral-timeout")
        ]);
        if (inviteState.uid !== uid) return;
        inviteState.code = mine.exists() ? mine.data().code : "";
        // Verified = the friend passed the 18+ review; read up to 30 of them.
        const ids = sent.docs.map(item => item.id).slice(0, 30);
        const members = await Promise.all(ids.map(id => getDoc(doc(db, "members", id)).then(snap => snap.exists() ? snap.data() : null, () => null)));
        if (inviteState.uid !== uid) return;
        inviteState.invitees = sent.docs.map((item, index) => ({ id: item.id, status: members[index]?.verification?.status || "" }));
      } catch (error) {
        console.warn("Invites could not be loaded.", error);
        if (inviteState.uid !== uid) return;
        inviteState.invitees = inviteState.invitees || [];
        Object.assign(inviteState, { message: refText("failed"), error: true });
      }
      renderInvite();
    }
    async function createInviteLink() {
      const uid = state.member?.uid;
      if (!uid || inviteState.busy || inviteState.code) return;
      Object.assign(inviteState, { busy: true, message: "", error: false });
      renderInvite();
      try {
        const code = createReferralCode(crypto);
        const batch = writeBatch(db);
        batch.set(doc(db, "referralCodes", code), { ownerId: uid, createdAt: serverTimestamp() });
        batch.set(doc(db, "memberReferrals", uid), { code, createdAt: serverTimestamp() });
        await batch.commit();
        if (inviteState.uid === uid) inviteState.code = code;
      } catch (error) {
        console.warn("Invite link could not be created.", error);
        Object.assign(inviteState, { message: refText("writeFailed"), error: true });
      } finally {
        inviteState.busy = false;
        renderInvite();
      }
    }
    document.getElementById("inviteButton").addEventListener("click", () => void openInvite());
    document.getElementById("closeInvite").addEventListener("click", () => document.getElementById("inviteDialog").close());
    document.getElementById("inviteCreate").addEventListener("click", () => void createInviteLink());
    document.getElementById("inviteCopy").addEventListener("click", async () => {
      const input = document.getElementById("inviteLink");
      try { await navigator.clipboard.writeText(input.value); } catch { input.select(); document.execCommand?.("copy"); }
      Object.assign(inviteState, { message: refText("copied"), error: false });
      renderInvite();
    });
    document.getElementById("inviteShare").addEventListener("click", async () => {
      try { await navigator.share({ title: "Lockspace", text: refText("shareText"), url: document.getElementById("inviteLink").value }); } catch {}
    });
    document.getElementById("languageSelect")?.addEventListener("change", () => { renderInvite(); renderReferralNotice(); });
    renderInvite();

    async function compressProof(file) {
      const image = new Image();
      const source = URL.createObjectURL(file);
      try {
        image.src = source;
        await image.decode();
        const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.naturalWidth * scale);
        canvas.height = Math.round(image.naturalHeight * scale);
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
        if (dataUrl.length > 900000) throw new Error("invalid-proof");
        return dataUrl;
      } finally {
        URL.revokeObjectURL(source);
      }
    }

    async function checkAdmin() {
      const user = auth.currentUser;
      if (!user) return;
      try {
        const admin = await getDoc(doc(db, "admins", user.uid));
        if (auth.currentUser?.uid !== user.uid) return;
        document.getElementById("adminLink").classList.toggle("hidden", !admin.exists());
      } catch {
        if (auth.currentUser?.uid === user.uid) document.getElementById("adminLink").classList.add("hidden");
      }
    }
