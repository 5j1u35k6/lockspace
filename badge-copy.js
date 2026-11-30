// Copy for the verification badge (member dialog in index.html and public badge.html).
// First version ships Traditional Chinese and English; other languages fall back to English.
export const BADGE_TEXT = {
  "zh-Hant": {
    pageTitle: "Lockspace 驗證徽章",
    kicker: "LOCKSPACE 驗證徽章",
    days: "連續驗證天數",
    dayUnit: "天",
    active: "今日已驗證",
    pending: "連續中 · 今日尚未驗證",
    ended: "連續紀錄已中斷",
    none: "尚無驗證紀錄",
    started: "開始日期",
    latest: "最近驗證",
    lastRun: "上一段連續紀錄",
    approvedNote: "此會員已通過 Lockspace 成年查驗。",
    howNote: "每天需提交當天隨機抽出的任務照片才算一天，日期以台灣時間計算；天數自會員啟用徽章後開始累計。",
    privacyNote: "此頁只公開天數與日期。驗證照片僅限已登入會員查看。",
    join: "了解 Lockspace",
    loading: "正在讀取徽章…",
    missing: "找不到這個徽章，連結可能已停用。",
    failed: "暫時無法讀取徽章，請稍後再試。",
    menu: "分享驗證徽章",
    dialogTitle: "公開驗證徽章",
    intro: "建立一個任何人都能開啟的連結，顯示你連續完成每日驗證的天數與日期。不會顯示照片、帳號、顯示名稱或個人資料。",
    enable: "建立分享連結",
    enabling: "正在建立連結…",
    copy: "複製連結",
    copied: "已複製連結。",
    share: "分享",
    preview: "預覽",
    revoke: "停用並作廢連結",
    revokeConfirm: "停用後這個連結會立即失效，連續天數也會歸零。要繼續嗎？",
    revoking: "正在停用…",
    revoked: "徽章已停用，舊連結已失效。",
    needApproval: "通過成年查驗後才能建立公開徽章。",
    loadFailed: "無法讀取徽章設定，請稍後再試。",
    writeFailed: "操作未完成，請確認連線後再試。",
    syncFailed: "今天的驗證已送出，但徽章天數暫時未能更新；下次開啟此視窗時會再試一次。",
    linkLabel: "分享連結",
    chip: "連續驗證 {n} 天",
    chipTitle: "開啟公開驗證徽章",
    current: "目前狀態"
  },
  en: {
    pageTitle: "Lockspace verification badge",
    kicker: "LOCKSPACE VERIFICATION BADGE",
    days: "Consecutive verified days",
    dayUnit: "days",
    active: "Verified today",
    pending: "Streak running · not yet verified today",
    ended: "Streak ended",
    none: "No verifications yet",
    started: "Started",
    latest: "Last verified",
    lastRun: "Previous streak",
    approvedNote: "This member has passed Lockspace's adult verification.",
    howNote: "A day counts only when the member submits a photo of that day's randomly drawn task. Days follow Taiwan time and are counted from when the member turned this badge on.",
    privacyNote: "This page shows only the day count and dates. Verification photos are visible to signed-in members only.",
    join: "About Lockspace",
    loading: "Loading badge…",
    missing: "This badge was not found. The link may have been turned off.",
    failed: "The badge could not be loaded. Please try again later.",
    menu: "Share verification badge",
    dialogTitle: "Public verification badge",
    intro: "Create a link anyone can open that shows how many days in a row you completed the daily verification, with dates. It never shows photos, your account, display name or profile.",
    enable: "Create share link",
    enabling: "Creating link…",
    copy: "Copy link",
    copied: "Link copied.",
    share: "Share",
    preview: "Preview",
    revoke: "Turn off and invalidate link",
    revokeConfirm: "Turning the badge off breaks this link immediately and resets the day count. Continue?",
    revoking: "Turning off…",
    revoked: "Badge turned off. The old link no longer works.",
    needApproval: "You can create a public badge once your adult verification is approved.",
    loadFailed: "Could not load your badge settings. Please try again later.",
    writeFailed: "That did not go through. Check your connection and try again.",
    syncFailed: "Today's verification was submitted, but the badge count could not be updated yet. It will retry next time you open this window.",
    linkLabel: "Share link",
    chip: "{n}-day verified streak",
    chipTitle: "Open public verification badge",
    current: "Current status"
  }
};

export function badgeCopy(language, key) {
  return BADGE_TEXT[language]?.[key] ?? BADGE_TEXT.en[key] ?? BADGE_TEXT["zh-Hant"][key] ?? key;
}

export function badgeLocale(language) {
  return { "zh-Hant": "zh-TW", en: "en", ja: "ja-JP", ko: "ko-KR", vi: "vi-VN", ms: "ms-MY", fil: "fil-PH" }[language] || "en";
}

export function formatBadgeDate(iso, language) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(badgeLocale(language), { timeZone: "UTC", year: "numeric", month: "short", day: "numeric" });
}
