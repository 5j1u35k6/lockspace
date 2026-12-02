// Phones must use Lockspace from the home screen (v4.7.0): push notifications only work there on
// iPhone, and the app feels native. index.html's head script adds `install-gate` to <html> when the
// page runs in a phone/tablet browser tab; this script fills in the full-screen guide.
// Desktop browsers and the installed app (standalone) are never gated. keyholder.html, badge.html
// and the policy pages are not gated either, so invite and badge links keep working anywhere.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("install-gate")) return;

  const ua = navigator.userAgent || "";
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // In-app browsers (LINE, Instagram, Facebook, X, WeChat, KakaoTalk, TikTok, Google app…) cannot add to home screen.
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|\bLine\/|Twitter|MicroMessenger|KAKAOTALK|Snapchat|TikTok|musical_ly|BytedanceWebview|GSA\/|Threads/i.test(ua);
  const iosSafari = ios && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) && !inApp;

  const TEXT = {
    "zh-Hant": { title: "把 Lockspace 加入主畫面", lead: "在手機上，Lockspace 要從主畫面打開才能使用，這樣才收得到推播通知，用起來也像一般 App。",
      iosSteps: ["點瀏覽器下方（或網址列旁）的「分享」按鈕 <b>⎙</b>", "往下滑，選「加入主畫面」", "按右上角「新增」，再從主畫面的 Lockspace 圖示打開"],
      androidSteps: ["點右上角的選單 <b>⋮</b>", "選「安裝應用程式」或「加到主畫面」", "從主畫面的 Lockspace 圖示打開"],
      install: "安裝 Lockspace", inAppTitle: "請改用 Safari 或 Chrome 開啟", inApp: "你現在是在其他 App 裡的瀏覽器，這裡沒辦法加入主畫面。請複製網址，貼到 Safari（iPhone）或 Chrome（Android）打開。",
      copy: "複製網址", copied: "已複製", done: "已經加入了？請關掉這個頁面，改從主畫面的 Lockspace 圖示打開。", iosOther: "iPhone 建議用 Safari 開啟；其他瀏覽器也可以從「分享」選單加入主畫面。" },
    en: { title: "Add Lockspace to your Home Screen", lead: "On phones, Lockspace runs from the Home Screen. That's the only way to get push notifications, and it works like a regular app.",
      iosSteps: ["Tap the Share button <b>⎙</b> in the browser bar", "Scroll down and choose “Add to Home Screen”", "Tap “Add”, then open Lockspace from your Home Screen"],
      androidSteps: ["Tap the menu <b>⋮</b> at the top right", "Choose “Install app” or “Add to Home screen”", "Open Lockspace from your Home Screen"],
      install: "Install Lockspace", inAppTitle: "Open this in Safari or Chrome", inApp: "You're in another app's built-in browser, which can't add to the Home Screen. Copy the link and open it in Safari (iPhone) or Chrome (Android).",
      copy: "Copy link", copied: "Copied", done: "Already added? Close this page and open Lockspace from your Home Screen.", iosOther: "Safari works best on iPhone; other browsers can also add it from the Share menu." },
    ja: { title: "Lockspaceをホーム画面に追加", lead: "スマートフォンではホーム画面から開いて使います。プッシュ通知を受け取れるのはこの方法だけで、アプリのように使えます。",
      iosSteps: ["ブラウザの「共有」ボタン <b>⎙</b> をタップ", "下にスクロールして「ホーム画面に追加」を選ぶ", "「追加」をタップし、ホーム画面のLockspaceから開く"],
      androidSteps: ["右上のメニュー <b>⋮</b> をタップ", "「アプリをインストール」または「ホーム画面に追加」を選ぶ", "ホーム画面のLockspaceから開く"],
      install: "Lockspaceをインストール", inAppTitle: "SafariまたはChromeで開いてください", inApp: "今は他のアプリ内のブラウザで、ホーム画面に追加できません。リンクをコピーしてSafari（iPhone）またはChrome（Android）で開いてください。",
      copy: "リンクをコピー", copied: "コピーしました", done: "追加済みですか？このページを閉じて、ホーム画面のLockspaceから開いてください。", iosOther: "iPhoneではSafariがおすすめです。他のブラウザも共有メニューから追加できます。" },
    ko: { title: "Lockspace를 홈 화면에 추가하세요", lead: "휴대폰에서는 홈 화면에서 열어야 Lockspace를 사용할 수 있어요. 그래야 푸시 알림을 받을 수 있고 앱처럼 쓸 수 있습니다.",
      iosSteps: ["브라우저의 공유 버튼 <b>⎙</b>을 누르세요", "아래로 내려 '홈 화면에 추가'를 선택하세요", "'추가'를 누른 뒤 홈 화면의 Lockspace로 여세요"],
      androidSteps: ["오른쪽 위 메뉴 <b>⋮</b>를 누르세요", "'앱 설치' 또는 '홈 화면에 추가'를 선택하세요", "홈 화면의 Lockspace로 여세요"],
      install: "Lockspace 설치", inAppTitle: "Safari나 Chrome으로 열어 주세요", inApp: "지금은 다른 앱의 내장 브라우저라 홈 화면에 추가할 수 없어요. 링크를 복사해 Safari(iPhone) 또는 Chrome(Android)에서 열어 주세요.",
      copy: "링크 복사", copied: "복사됨", done: "이미 추가했나요? 이 페이지를 닫고 홈 화면의 Lockspace로 여세요.", iosOther: "iPhone에서는 Safari를 권장해요. 다른 브라우저도 공유 메뉴에서 추가할 수 있어요." },
    vi: { title: "Thêm Lockspace vào Màn hình chính", lead: "Trên điện thoại, Lockspace được mở từ Màn hình chính. Chỉ như vậy bạn mới nhận được thông báo đẩy, và dùng như một ứng dụng.",
      iosSteps: ["Nhấn nút Chia sẻ <b>⎙</b> trên thanh trình duyệt", "Cuộn xuống và chọn “Thêm vào MH chính”", "Nhấn “Thêm”, rồi mở Lockspace từ Màn hình chính"],
      androidSteps: ["Nhấn menu <b>⋮</b> ở góc trên bên phải", "Chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”", "Mở Lockspace từ Màn hình chính"],
      install: "Cài đặt Lockspace", inAppTitle: "Hãy mở bằng Safari hoặc Chrome", inApp: "Bạn đang ở trình duyệt bên trong ứng dụng khác, không thể thêm vào Màn hình chính. Hãy sao chép liên kết và mở bằng Safari (iPhone) hoặc Chrome (Android).",
      copy: "Sao chép liên kết", copied: "Đã sao chép", done: "Đã thêm rồi? Hãy đóng trang này và mở Lockspace từ Màn hình chính.", iosOther: "Trên iPhone nên dùng Safari; trình duyệt khác cũng có thể thêm từ menu Chia sẻ." },
    ms: { title: "Tambah Lockspace ke Skrin Utama", lead: "Pada telefon, Lockspace dibuka dari Skrin Utama. Hanya cara ini anda boleh menerima pemberitahuan tolak, dan ia berfungsi seperti aplikasi biasa.",
      iosSteps: ["Ketik butang Kongsi <b>⎙</b> pada bar pelayar", "Tatal ke bawah dan pilih “Tambah ke Skrin Utama”", "Ketik “Tambah”, kemudian buka Lockspace dari Skrin Utama"],
      androidSteps: ["Ketik menu <b>⋮</b> di bahagian atas kanan", "Pilih “Pasang aplikasi” atau “Tambah ke Skrin utama”", "Buka Lockspace dari Skrin Utama"],
      install: "Pasang Lockspace", inAppTitle: "Buka dengan Safari atau Chrome", inApp: "Anda berada dalam pelayar terbina dalam aplikasi lain yang tidak boleh menambah ke Skrin Utama. Salin pautan dan buka dalam Safari (iPhone) atau Chrome (Android).",
      copy: "Salin pautan", copied: "Disalin", done: "Sudah ditambah? Tutup halaman ini dan buka Lockspace dari Skrin Utama.", iosOther: "Safari paling sesuai di iPhone; pelayar lain juga boleh menambah melalui menu Kongsi." },
    fil: { title: "Idagdag ang Lockspace sa Home Screen", lead: "Sa phone, binubuksan ang Lockspace mula sa Home Screen. Ito lang ang paraan para makatanggap ng push notification, at parang regular na app ito.",
      iosSteps: ["I-tap ang Share button <b>⎙</b> sa browser bar", "Mag-scroll pababa at piliin ang “Add to Home Screen”", "I-tap ang “Add”, saka buksan ang Lockspace mula sa Home Screen"],
      androidSteps: ["I-tap ang menu <b>⋮</b> sa kanang itaas", "Piliin ang “Install app” o “Add to Home screen”", "Buksan ang Lockspace mula sa Home Screen"],
      install: "I-install ang Lockspace", inAppTitle: "Buksan ito sa Safari o Chrome", inApp: "Nasa built-in browser ka ng ibang app, na hindi makapagdagdag sa Home Screen. Kopyahin ang link at buksan sa Safari (iPhone) o Chrome (Android).",
      copy: "Kopyahin ang link", copied: "Nakopya", done: "Naidagdag mo na? Isara ang page na ito at buksan ang Lockspace mula sa Home Screen.", iosOther: "Pinakamainam ang Safari sa iPhone; puwede ring idagdag mula sa Share menu ng ibang browser." }
  };

  function language() {
    try { const saved = localStorage.getItem("lockspace-language-v1"); if (TEXT[saved]) return saved; } catch {}
    const tags = (navigator.languages?.length ? navigator.languages : [navigator.language]).filter(Boolean).map(String);
    if (tags.some(tag => /^zh/i.test(tag) || /-(tw|hk|mo)$/i.test(tag))) return "zh-Hant";
    for (const tag of tags) { const code = tag.split(/[-_]/)[0].toLowerCase(); const key = code === "tl" ? "fil" : code; if (TEXT[key]) return key; }
    return "zh-Hant";
  }

  // An invite-a-friend code in the link must survive installing. On iPhone the home-screen app has its
  // own storage and opens at the manifest's start_url, so carry ?ref= in a page-made manifest there.
  // (Android shares storage between Chrome and the installed app, so the stored code is kept anyway.)
  const ref = new URLSearchParams(location.search).get("ref");
  if (ios && ref && /^[A-Za-z2-9]{8}$/.test(ref)) {
    try {
      const base = new URL("./", location.href).href;
      const manifest = { name: "Lockspace", short_name: "Lockspace", start_url: `${base}?ref=${encodeURIComponent(ref.toUpperCase())}`, scope: base, display: "standalone",
        background_color: "#090a09", theme_color: "#090a09",
        icons: [192, 512].map(size => ({ src: new URL(`public/icon-${size}.png`, base).href, sizes: `${size}x${size}`, type: "image/png", purpose: "any" })) };
      const link = document.querySelector('link[rel="manifest"]');
      if (link) link.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: "application/manifest+json" }));
    } catch {}
  }

  let installPrompt = null;
  window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); installPrompt = event; render(); });
  window.addEventListener("appinstalled", () => { installPrompt = null; render(); });

  function render() {
    const box = document.getElementById("installGate");
    if (!box) return;
    const t = TEXT[language()];
    const esc = value => String(value).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const steps = list => `<ol class="ig-steps">${list.map((step, index) => `<li><span>${index + 1}</span><p>${step}</p></li>`).join("")}</ol>`;
    let body;
    if (inApp) {
      body = `<h1>${esc(t.inAppTitle)}</h1><p class="ig-lead">${esc(t.inApp)}</p>
        <div class="ig-link"><input readonly value="${esc(location.href)}" aria-label="URL"><button type="button" class="ig-button" data-ig-copy>${esc(t.copy)}</button></div>`;
    } else if (ios) {
      body = `<h1>${esc(t.title)}</h1><p class="ig-lead">${esc(t.lead)}</p>${steps(t.iosSteps)}${iosSafari ? "" : `<p class="ig-note">${esc(t.iosOther)}</p>`}`;
    } else {
      body = `<h1>${esc(t.title)}</h1><p class="ig-lead">${esc(t.lead)}</p>
        ${installPrompt ? `<button type="button" class="ig-button ig-primary" data-ig-install>${esc(t.install)}</button>` : ""}${steps(t.androidSteps)}`;
    }
    box.innerHTML = `<div class="ig-card"><div class="ig-logo" aria-hidden="true"><img src="public/icon-192.png" alt="" width="72" height="72"></div>${body}<p class="ig-note">${esc(t.done)}</p></div>`;
    box.lang = language();
  }

  document.addEventListener("click", async event => {
    if (event.target.closest("[data-ig-install]") && installPrompt) {
      installPrompt.prompt();
      try { await installPrompt.userChoice; } catch {}
      installPrompt = null; render();
    }
    const copy = event.target.closest("[data-ig-copy]");
    if (copy) {
      try { await navigator.clipboard.writeText(location.href); copy.textContent = TEXT[language()].copied; }
      catch { copy.previousElementSibling?.select(); }
    }
  });
  // Opened from the home screen in the meantime (Android can switch display mode live).
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", event => { if (event.matches) location.reload(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render); else render();
})();
