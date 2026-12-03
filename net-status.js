// Lockspace connection notice (v4.11.0): a small bar at the top of every member page while the phone has no network,
// so a tap that seems to do nothing is explained. It goes away by itself once the connection is back.
(function () {
  "use strict";
  const TEXT = {
    "zh-Hant": ["目前沒有網路連線，恢復後會自動繼續。", "已重新連線。"],
    en: ["You're offline. We'll continue when you're back online.", "Back online."],
    ja: ["オフラインです。接続が戻ると自動で再開します。", "再接続しました。"],
    ko: ["오프라인 상태입니다. 연결되면 자동으로 이어집니다.", "다시 연결되었습니다."],
    vi: ["Bạn đang ngoại tuyến. Sẽ tự tiếp tục khi có mạng.", "Đã kết nối lại."],
    ms: ["Anda di luar talian. Akan disambung apabila talian pulih.", "Sudah bersambung semula."],
    fil: ["Offline ka. Magpapatuloy ito kapag may internet na.", "Nakakonekta na ulit."]
  };
  let bar = null, timer = 0;
  const text = index => (TEXT[document.documentElement.lang] || TEXT.en)[index];
  function show(online) {
    if (!bar) {
      const style = document.createElement("style");
      style.textContent = ".net-status{position:fixed;top:calc(10px + env(safe-area-inset-top));left:50%;z-index:2147483000;max-width:calc(100% - 28px);padding:9px 14px;border:1px solid #ffb86b66;border-radius:999px;background:#1b1610;color:#ffd7a8;font:600 14px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 10px 30px #0008;transform:translateX(-50%);pointer-events:none}.net-status.ok{border-color:#b6ff7066;background:#121a0f;color:#b6ff70}";
      document.head.append(style);
      bar = document.createElement("div");
      bar.className = "net-status";
      bar.setAttribute("role", "status");
      bar.setAttribute("data-no-translate", "");
      document.body.append(bar);
    }
    clearTimeout(timer);
    bar.hidden = false;
    bar.classList.toggle("ok", online);
    bar.textContent = text(online ? 1 : 0);
    if (online) timer = setTimeout(() => { bar.hidden = true; }, 2500);
  }
  window.addEventListener("offline", () => show(false));
  window.addEventListener("online", () => { if (bar && !bar.hidden) show(true); });
  const start = () => { if (navigator.onLine === false) show(false); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
