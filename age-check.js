// 18+ birth-date review helpers (v6.0.0), shared by the admin console, the member app and keyholder.html.
// The admin sees the age worked out on Taipei's date and cannot approve anyone under 18; a rejection
// carries one of AGE_REJECT_REASONS in members/{uid}.verification.rejectReason (keyholders/{uid} for
// keyholder-only accounts), and the member sees that reason on the review page.

export const AGE_REJECT_REASONS = ["unclear", "mismatch", "underage", "invalid"];
export const ADULT_AGE = 18;

// Lockspace runs on Taipei time (UTC+8, no daylight saving).
export function taipeiToday(now = new Date()) {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Whole years between an ISO birth date (YYYY-MM-DD) and today's ISO date; null if either is not a date.
export function ageOn(birthDate, today = taipeiToday()) {
  const birth = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthDate || ""));
  const now = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(today || ""));
  if (!birth || !now) return null;
  const [by, bm, bd] = birth.slice(1).map(Number), [ny, nm, nd] = now.slice(1).map(Number);
  if (bm < 1 || bm > 12 || bd < 1 || bd > 31) return null;
  let age = ny - by;
  if (nm < bm || (nm === bm && nd < bd)) age--;
  return age >= 0 && age < 150 ? age : null;
}

export const AGE_REJECT_LABELS = { unclear: "證件看不清楚", mismatch: "生日和填寫的不同", underage: "未滿 18 歲", invalid: "不是有效證件" };

const COPY = {
  "zh-Hant": { label: "未通過原因：", unclear: "證件照片看不清楚。", mismatch: "證件上的生日和你填寫的不同。", underage: "證件顯示你未滿 18 歲，無法使用 Lockspace。", invalid: "照片不是有效的身分證件。" },
  en: { label: "Reason: ", unclear: "the ID photo is not clear enough.", mismatch: "the date of birth on the ID differs from the one you entered.", underage: "the ID shows you are under 18, so you cannot use Lockspace.", invalid: "the photo is not a valid ID document." },
  ja: { label: "不承認の理由：", unclear: "身分証の写真が不鮮明です。", mismatch: "身分証の生年月日が入力された日付と異なります。", underage: "身分証から 18 歳未満と確認されたため、Lockspace は利用できません。", invalid: "写真が有効な身分証ではありません。" },
  ko: { label: "미승인 사유: ", unclear: "신분증 사진이 선명하지 않습니다.", mismatch: "신분증의 생년월일이 입력한 날짜와 다릅니다.", underage: "신분증상 만 18세 미만이므로 Lockspace를 이용할 수 없습니다.", invalid: "사진이 유효한 신분증이 아닙니다." },
  vi: { label: "Lý do: ", unclear: "ảnh giấy tờ không đủ rõ.", mismatch: "ngày sinh trên giấy tờ khác với ngày bạn đã nhập.", underage: "giấy tờ cho thấy bạn chưa đủ 18 tuổi nên không thể dùng Lockspace.", invalid: "ảnh không phải giấy tờ tùy thân hợp lệ." },
  ms: { label: "Sebab: ", unclear: "foto ID tidak cukup jelas.", mismatch: "tarikh lahir pada ID berbeza daripada yang anda masukkan.", underage: "ID menunjukkan anda di bawah 18 tahun, jadi anda tidak boleh menggunakan Lockspace.", invalid: "foto itu bukan dokumen ID yang sah." },
  fil: { label: "Dahilan: ", unclear: "malabo ang litrato ng ID.", mismatch: "iba ang petsa ng kapanganakan sa ID sa inilagay mo.", underage: "makikita sa ID na wala ka pang 18 taong gulang, kaya hindi mo magagamit ang Lockspace.", invalid: "hindi valid na ID ang litrato." }
};

// The sentence a member sees for a rejection reason, or "" for none or an unknown one.
export function ageRejectText(language, reason) {
  if (!AGE_REJECT_REASONS.includes(reason)) return "";
  const copy = COPY[language] || COPY.en;
  return `${copy.label}${copy[reason]}`;
}
