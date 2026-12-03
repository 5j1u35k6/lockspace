// Push text is shown on lock screens, so it stays discreet: no lock or device wording.
const COPY = {
  "zh-Hant": { streak: "你已連續 {n} 天，今天的任務還沒完成，別讓紀錄中斷。", start: "今天的任務還沒完成。" },
  en: { streak: "You're on a {n}-day streak. Today's task isn't done yet.", start: "Today's task isn't done yet." },
  ja: { streak: "{n}日連続中です。今日のタスクはまだ完了していません。", start: "今日のタスクはまだ完了していません。" },
  ko: { streak: "{n}일 연속 기록 중입니다. 오늘의 작업을 아직 완료하지 않았어요.", start: "오늘의 작업을 아직 완료하지 않았어요." },
  vi: { streak: "Bạn đang có chuỗi {n} ngày. Nhiệm vụ hôm nay chưa xong.", start: "Nhiệm vụ hôm nay chưa xong." },
  ms: { streak: "Anda sudah {n} hari berturut-turut. Tugasan hari ini belum selesai.", start: "Tugasan hari ini belum selesai." },
  fil: { streak: "{n} araw na ang streak mo. Hindi pa tapos ang task ngayong araw.", start: "Hindi pa tapos ang task ngayong araw." }
};

// Evening summary (v5.1.0) for members who submitted today: how other members judged the photo(s).
const SUMMARY = {
  "zh-Hant": "今天你的驗證有 {n} 人看過，符合率 {rate}%。",
  en: "{n} members checked your verification today. {rate}% said eligible.",
  ja: "今日のあなたの認証を {n} 人が確認しました。適合率 {rate}%。",
  ko: "오늘 {n}명이 회원님의 인증을 확인했어요. 충족률 {rate}%.",
  vi: "Hôm nay {n} người đã xem xác minh của bạn. {rate}% cho là đạt.",
  ms: "{n} ahli menyemak pengesahan anda hari ini. {rate}% kata layak.",
  fil: "{n} miyembro ang nag-check ng verification mo ngayon. {rate}% ang nagsabing pasok."
};
export function reviewSummaryMessage(language, votes, approved) {
  const template = SUMMARY[language] || SUMMARY["zh-Hant"];
  const rate = votes ? Math.round((approved / votes) * 100) : 0;
  return { title: "Lockspace", body: template.replace("{n}", String(votes)).replace("{rate}", String(rate)), url: "./" };
}

export function reminderMessage(language, status) {
  const copy = COPY[language] || COPY["zh-Hant"];
  const body = status.state === "at-risk" && status.current > 0
    ? copy.streak.replace("{n}", String(status.current))
    : copy.start;
  return { title: "Lockspace", body, url: "./" };
}
