// Invite-a-friend links. Each member has one referral code
// (referralCodes/{code} + memberReferrals/{uid}); a visitor who opens
// index.html?ref=CODE and then registers records referrals/{theirUid}.
// firestore.rules check the code belongs to the inviter and that the
// record is written together with the new member's registration.

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const REFERRAL_CODE_LENGTH = 8;
const STORE_KEY = "lockspace-referral-v1";
const STORE_DAYS = 30;
export const MILESTONES = [1, 3, 10];

export function createReferralCode(cryptoSource = globalThis.crypto) {
  const values = new Uint32Array(REFERRAL_CODE_LENGTH);
  cryptoSource.getRandomValues(values);
  return Array.from(values, value => ALPHABET[value % ALPHABET.length]).join("");
}

export function isReferralCode(value) {
  return typeof value === "string" && /^[A-Z2-9]{8}$/.test(value);
}

export function readReferralParam(search) {
  const code = String(new URLSearchParams(search).get("ref") || "").trim().toUpperCase();
  return isReferralCode(code) ? code : null;
}

export function referralUrl(location, code) {
  const url = new URL("./", location.href);
  url.search = `?ref=${encodeURIComponent(code)}`;
  url.hash = "";
  return url.toString();
}

// Remember the code from the link until the visitor registers (30 days).
export function rememberReferral(code, storage = globalThis.localStorage, now = Date.now()) {
  if (!isReferralCode(code)) return;
  try { storage.setItem(STORE_KEY, JSON.stringify({ code, at: now })); } catch {}
}

export function storedReferral(storage = globalThis.localStorage, now = Date.now()) {
  try {
    const value = JSON.parse(storage.getItem(STORE_KEY) || "null");
    if (value && isReferralCode(value.code) && Number.isFinite(value.at) && now - value.at < STORE_DAYS * 86400000 && value.at <= now) return value.code;
    storage.removeItem(STORE_KEY);
  } catch {}
  return null;
}

export function forgetReferral(storage = globalThis.localStorage) {
  try { storage.removeItem(STORE_KEY); } catch {}
}

// Joined = registered through the link; verified = passed the 18+ review.
export function referralSummary(invitees) {
  const joined = invitees.length;
  const verified = invitees.filter(item => item.status === "approved").length;
  const next = MILESTONES.find(step => verified < step) || null;
  return { joined, verified, next };
}

export const REFERRAL_TEXT = {
  "zh-Hant": {
    menu: "邀請好友", title: "邀請好友加入", intro: "把你的專屬連結傳給朋友。對方用這個連結註冊並通過成年查驗後，會計入你的邀請紀錄。連結不會透露你的帳號或照片。",
    create: "取得我的邀請連結", creating: "正在建立連結…", linkLabel: "我的邀請連結", copy: "複製連結", copied: "已複製連結。", share: "分享",
    shareText: "一起加入 Lockspace，每天完成任務驗證：", stats: "已加入 {joined} 位 · 已通過查驗 {verified} 位",
    next: "再邀請 {n} 位通過查驗，就能達成「{goal} 位好友」里程碑。", allDone: "你已達成所有邀請里程碑，謝謝你讓社群更熱鬧！",
    loading: "正在讀取邀請紀錄…", failed: "暫時無法讀取邀請紀錄，請稍後再試。", writeFailed: "操作未完成，請確認連線後再試。",
    landing: "你收到了一位 Lockspace 會員的邀請。註冊後，對方會知道你已加入。", close: "關閉"
  },
  en: {
    menu: "Invite friends", title: "Invite friends", intro: "Send your personal link to friends. When they register with it and pass the adult check, they count toward your invites. The link never reveals your account or photos.",
    create: "Get my invite link", creating: "Creating link…", linkLabel: "My invite link", copy: "Copy link", copied: "Link copied.", share: "Share",
    shareText: "Join me on Lockspace and complete a verification task every day:", stats: "{joined} joined · {verified} verified",
    next: "{n} more verified friends to reach the {goal}-friend milestone.", allDone: "You have reached every invite milestone. Thanks for growing the community!",
    loading: "Loading your invites…", failed: "Could not load your invites. Please try again later.", writeFailed: "That did not go through. Check your connection and try again.",
    landing: "A Lockspace member invited you. Once you register, they will see that you joined.", close: "Close"
  },
  ja: {
    menu: "友だちを招待", title: "友だちを招待", intro: "あなた専用のリンクを友だちに送りましょう。そのリンクから登録し、年齢確認に合格すると、あなたの招待実績になります。リンクからあなたのアカウントや写真がわかることはありません。",
    create: "招待リンクを取得", creating: "リンクを作成中…", linkLabel: "招待リンク", copy: "リンクをコピー", copied: "リンクをコピーしました。", share: "共有",
    shareText: "Lockspace で毎日のタスク認証を一緒に始めませんか：", stats: "登録 {joined} 人 · 確認済み {verified} 人",
    next: "あと {n} 人が確認に合格すると「友だち {goal} 人」を達成します。", allDone: "すべての招待目標を達成しました。コミュニティを広げてくれてありがとうございます！",
    loading: "招待実績を読み込み中…", failed: "招待実績を読み込めませんでした。しばらくしてから再試行してください。", writeFailed: "完了しませんでした。接続を確認して再試行してください。",
    landing: "Lockspace の会員から招待されています。登録すると、相手にあなたの参加が伝わります。", close: "閉じる"
  },
  ko: {
    menu: "친구 초대", title: "친구 초대", intro: "나만의 링크를 친구에게 보내세요. 친구가 그 링크로 가입하고 성인 확인을 통과하면 내 초대 기록에 반영됩니다. 링크로 내 계정이나 사진이 드러나지 않습니다.",
    create: "내 초대 링크 받기", creating: "링크 만드는 중…", linkLabel: "내 초대 링크", copy: "링크 복사", copied: "링크를 복사했습니다.", share: "공유",
    shareText: "Lockspace에서 매일 과제 인증을 함께해요:", stats: "가입 {joined}명 · 확인 완료 {verified}명",
    next: "{n}명이 더 확인을 통과하면 '친구 {goal}명' 목표를 달성합니다.", allDone: "모든 초대 목표를 달성했습니다. 커뮤니티를 키워 줘서 고마워요!",
    loading: "초대 기록 불러오는 중…", failed: "초대 기록을 불러올 수 없습니다. 잠시 후 다시 시도하세요.", writeFailed: "완료되지 않았습니다. 연결을 확인하고 다시 시도하세요.",
    landing: "Lockspace 회원이 당신을 초대했습니다. 가입하면 상대가 가입 사실을 알 수 있습니다.", close: "닫기"
  },
  vi: {
    menu: "Mời bạn bè", title: "Mời bạn bè", intro: "Gửi liên kết riêng của bạn cho bạn bè. Khi họ đăng ký bằng liên kết này và qua bước xác minh độ tuổi, họ được tính vào lượt mời của bạn. Liên kết không để lộ tài khoản hay ảnh của bạn.",
    create: "Lấy liên kết mời", creating: "Đang tạo liên kết…", linkLabel: "Liên kết mời của tôi", copy: "Sao chép liên kết", copied: "Đã sao chép liên kết.", share: "Chia sẻ",
    shareText: "Tham gia Lockspace cùng mình và hoàn thành nhiệm vụ xác minh mỗi ngày:", stats: "{joined} đã tham gia · {verified} đã xác minh",
    next: "Thêm {n} bạn được xác minh nữa để đạt mốc {goal} bạn.", allDone: "Bạn đã đạt mọi mốc mời. Cảm ơn bạn đã giúp cộng đồng lớn mạnh!",
    loading: "Đang tải lượt mời…", failed: "Không tải được lượt mời. Vui lòng thử lại sau.", writeFailed: "Chưa thực hiện được. Hãy kiểm tra kết nối và thử lại.",
    landing: "Một thành viên Lockspace đã mời bạn. Khi bạn đăng ký, họ sẽ biết bạn đã tham gia.", close: "Đóng"
  },
  ms: {
    menu: "Jemput rakan", title: "Jemput rakan", intro: "Hantar pautan peribadi anda kepada rakan. Apabila mereka mendaftar melaluinya dan lulus semakan umur dewasa, mereka dikira dalam jemputan anda. Pautan tidak mendedahkan akaun atau foto anda.",
    create: "Dapatkan pautan jemputan", creating: "Mencipta pautan…", linkLabel: "Pautan jemputan saya", copy: "Salin pautan", copied: "Pautan disalin.", share: "Kongsi",
    shareText: "Sertai saya di Lockspace dan lengkapkan tugasan pengesahan setiap hari:", stats: "{joined} menyertai · {verified} disahkan",
    next: "{n} lagi rakan disahkan untuk mencapai sasaran {goal} rakan.", allDone: "Anda telah mencapai semua sasaran jemputan. Terima kasih kerana mengembangkan komuniti!",
    loading: "Memuatkan jemputan…", failed: "Jemputan tidak dapat dimuatkan. Cuba lagi nanti.", writeFailed: "Tindakan tidak berjaya. Semak sambungan dan cuba lagi.",
    landing: "Seorang ahli Lockspace menjemput anda. Selepas anda mendaftar, mereka akan tahu anda telah menyertai.", close: "Tutup"
  },
  fil: {
    menu: "Mag-imbita ng kaibigan", title: "Mag-imbita ng kaibigan", intro: "Ipadala ang iyong personal na link sa mga kaibigan. Kapag nagparehistro sila gamit ito at pumasa sa adult check, mabibilang sila sa iyong mga imbitasyon. Hindi ipinapakita ng link ang iyong account o mga larawan.",
    create: "Kunin ang invite link ko", creating: "Gumagawa ng link…", linkLabel: "Aking invite link", copy: "Kopyahin ang link", copied: "Nakopya ang link.", share: "Ibahagi",
    shareText: "Sumali sa akin sa Lockspace at tapusin ang verification task araw-araw:", stats: "{joined} sumali · {verified} na-verify",
    next: "{n} pang na-verify na kaibigan para maabot ang {goal}-kaibigan na milestone.", allDone: "Naabot mo na ang lahat ng invite milestone. Salamat sa pagpapalago ng komunidad!",
    loading: "Nilo-load ang iyong mga imbitasyon…", failed: "Hindi ma-load ang iyong mga imbitasyon. Pakisubukang muli mamaya.", writeFailed: "Hindi ito natuloy. Suriin ang koneksyon at subukang muli.",
    landing: "Inimbitahan ka ng isang miyembro ng Lockspace. Kapag nagparehistro ka, makikita nilang sumali ka.", close: "Isara"
  }
};

export function referralCopy(language, key, values = {}) {
  const template = REFERRAL_TEXT[language]?.[key] ?? REFERRAL_TEXT.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ""));
}
