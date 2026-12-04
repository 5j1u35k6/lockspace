// Policy links and the one-time storage notice, shared by the member pages (v6.5.0).
// - Fills every [data-legal-links] element with links to the terms, privacy, cookie and refund
//   policies and the operator details, in the page's current language (<html lang>).
// - Shows a small notice on the first visit: Lockspace only keeps strictly necessary data on the
//   device (sign-in, language, notice state) and uses no advertising or analytics cookies, so it
//   is an information notice with one "Got it" button, not a consent choice. Closing it is
//   remembered in localStorage (lockspace-storage-notice-v1).
(() => {
  const NOTICE_KEY = "lockspace-storage-notice-v1";
  const TEXT = {
    "zh-Hant": { terms: "服務條款", privacy: "隱私權政策", cookies: "Cookie 政策", refund: "退款政策", operator: "營運者資訊", label: "政策與營運者資訊",
      notice: "Lockspace 只在你的裝置保存登入與設定所必需的資料，不使用廣告或分析追蹤 Cookie。", ok: "知道了", more: "了解更多", region: "Cookie 與本機儲存告知" },
    en: { terms: "Terms", privacy: "Privacy", cookies: "Cookies", refund: "Refunds", operator: "Operator", label: "Policies and operator details",
      notice: "Lockspace only stores what sign-in and your settings need on this device. No advertising or analytics cookies.", ok: "Got it", more: "Learn more", region: "Cookie and storage notice" },
    ja: { terms: "利用規約", privacy: "プライバシー", cookies: "Cookie", refund: "返金", operator: "運営者情報", label: "ポリシーと運営者情報",
      notice: "Lockspace はログインと設定に必要なデータだけをこの端末に保存します。広告・分析用の Cookie は使いません。", ok: "了解", more: "詳しく", region: "Cookie と端末保存のお知らせ" },
    ko: { terms: "이용약관", privacy: "개인정보", cookies: "쿠키", refund: "환불", operator: "운영자 정보", label: "정책 및 운영자 정보",
      notice: "Lockspace는 로그인과 설정에 필요한 데이터만 이 기기에 저장하며, 광고·분석 쿠키는 사용하지 않습니다.", ok: "확인", more: "자세히", region: "쿠키 및 저장 안내" },
    vi: { terms: "Điều khoản", privacy: "Quyền riêng tư", cookies: "Cookie", refund: "Hoàn tiền", operator: "Nhà vận hành", label: "Chính sách và nhà vận hành",
      notice: "Lockspace chỉ lưu trên thiết bị này những dữ liệu cần cho đăng nhập và cài đặt. Không dùng cookie quảng cáo hay phân tích.", ok: "Đã hiểu", more: "Tìm hiểu thêm", region: "Thông báo cookie và lưu trữ" },
    ms: { terms: "Terma", privacy: "Privasi", cookies: "Kuki", refund: "Bayaran balik", operator: "Pengendali", label: "Dasar dan maklumat pengendali",
      notice: "Lockspace hanya menyimpan data yang diperlukan untuk log masuk dan tetapan pada peranti ini. Tiada kuki iklan atau analitik.", ok: "Faham", more: "Ketahui lanjut", region: "Notis kuki dan storan" },
    fil: { terms: "Mga Tuntunin", privacy: "Privacy", cookies: "Cookie", refund: "Refund", operator: "Operator", label: "Mga patakaran at operator",
      notice: "Ang Lockspace ay nag-iimbak lang sa device na ito ng kailangan para sa pag-sign in at mga setting. Walang cookie para sa ads o analytics.", ok: "Sige", more: "Alamin pa", region: "Abiso sa cookie at storage" }
  };
  const LINKS = [["terms", "terms.html"], ["privacy", "privacy.html"], ["cookies", "cookies.html"], ["refund", "refund.html"], ["operator", "terms.html#operator"]];

  const language = () => {
    const lang = document.documentElement.lang || "zh-Hant";
    if (TEXT[lang]) return lang;
    return /^zh/i.test(lang) ? "zh-Hant" : TEXT[lang.split("-")[0]] ? lang.split("-")[0] : "en";
  };
  const text = () => TEXT[language()];

  function injectStyles() {
    if (document.getElementById("legalStyles")) return;
    const style = document.createElement("style");
    style.id = "legalStyles";
    style.textContent = `
[data-legal-links]{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center}
[data-legal-links] a{color:inherit;text-decoration:underline;text-underline-offset:3px}
.legal-footer{width:min(820px,calc(100% - 32px));margin:28px auto 24px;color:#afacba;font-size:13px;justify-content:center}
.storage-notice{position:fixed;z-index:60;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;width:min(560px,calc(100% - 32px));padding:14px 16px;border:1px solid #30352f;border-radius:10px;background:#121412;color:#f5f4f7;box-shadow:0 12px 32px #0009;font-size:14px;line-height:1.5}
body.dashboard-active .storage-notice{bottom:calc(92px + env(safe-area-inset-bottom))}
.storage-notice p{flex:1 1 260px;margin:0}
.storage-notice a{color:#86e8ff}
.storage-notice button{min-height:40px;padding:8px 16px;border:0;border-radius:6px;background:#b6ff70;color:#151711;font:inherit;font-weight:800;cursor:pointer}
.storage-notice button:focus-visible,.storage-notice a:focus-visible,[data-legal-links] a:focus-visible{outline:2px solid #b6ff70;outline-offset:3px}`;
    document.head.append(style);
  }

  function renderLinks() {
    const copy = text();
    document.querySelectorAll("[data-legal-links]").forEach(box => {
      box.setAttribute("data-no-translate", "");
      if (box.tagName !== "FOOTER" && box.tagName !== "NAV") box.setAttribute("role", "navigation");
      box.setAttribute("aria-label", copy.label);
      box.replaceChildren(...LINKS.map(([key, href]) => {
        const link = document.createElement("a");
        link.href = href;
        link.textContent = copy[key];
        return link;
      }));
    });
  }

  let notice = null;
  function renderNotice() {
    if (!notice) return;
    const copy = text();
    notice.setAttribute("aria-label", copy.region);
    notice.querySelector("p span").textContent = copy.notice + " ";
    notice.querySelector("p a").textContent = copy.more;
    notice.querySelector("button").textContent = copy.ok;
  }
  function showNotice() {
    let seen = false;
    try { seen = localStorage.getItem(NOTICE_KEY) === "1"; } catch {}
    // The phone install guide covers the whole screen; the notice waits for the installed app.
    if (seen || document.documentElement.classList.contains("install-gate")) return;
    notice = document.createElement("section");
    notice.className = "storage-notice";
    notice.setAttribute("role", "region");
    notice.setAttribute("data-no-translate", "");
    notice.innerHTML = '<p><span></span><a href="cookies.html"></a></p><button type="button"></button>';
    notice.querySelector("button").addEventListener("click", () => {
      try { localStorage.setItem(NOTICE_KEY, "1"); } catch {}
      notice.remove();
      notice = null;
    });
    renderNotice();
    document.body.append(notice);
  }

  function render() { renderLinks(); renderNotice(); }
  function start() {
    injectStyles();
    render();
    showNotice();
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    document.addEventListener("lockspace-language-updated", render);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
