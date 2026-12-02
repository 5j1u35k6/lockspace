// Lock-wearing proof (v4.8.0). New wearers upload, besides the 18+ ID photo, a photo of
// themselves wearing the lock with a handwritten note showing that day's date. Admins can
// also ask existing members for one. The state lives in members/{uid}.lockProof:
//   { status: "requested" | "pending" | "approved" | "rejected", noteDate, submittedAt, requestedAt, reviewedAt }
// and the photo in lockProofs/{uid} (admin-only, deleted after review). A member without
// lockProof (never asked) keeps normal access; firestore.rules enforce the same thing.

export const LOCK_PROOF_MAX_BYTES = 8 * 1024 * 1024;
export const LOCK_PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Lockspace runs on Taipei time (UTC+8, no daylight saving).
export function taipeiDate(now = new Date()) {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function lockProofStatus(member) {
  const status = member?.lockProof?.status;
  return ["requested", "pending", "approved", "rejected"].includes(status) ? status : "";
}

// True when nothing about the lock proof blocks the member (never asked, or approved).
export function lockProofCleared(member) {
  if (!member?.lockProof) return true;
  return lockProofStatus(member) === "approved";
}

// What the home gate shows: null (no gate), "upload" (asked, nothing sent yet),
// "rejected" (upload again) or "pending" (waiting for an admin).
export function lockProofGate(member) {
  if (lockProofCleared(member)) return null;
  const status = lockProofStatus(member);
  if (status === "pending") return "pending";
  if (status === "rejected") return "rejected";
  return "upload";
}

export function validLockProofFile(file) {
  return Boolean(file) && file.size <= LOCK_PROOF_MAX_BYTES && LOCK_PROOF_TYPES.includes(file.type);
}

// The members/{uid}.lockProof value written with an upload.
export function lockProofSubmission(now = new Date()) {
  return { status: "pending", noteDate: taipeiDate(now), submittedAt: now.toISOString() };
}

const COPY = {
  "zh-Hant": {
    stepTitle: "配戴證明",
    intro: "上傳一張你正在配戴貞操鎖的照片，畫面中要同時看到一張手寫今天日期的紙條。",
    note: "紙條上請寫今天的日期：{date}（台北時間）",
    privacy: "🔒 這張照片只有管理員能查看，其他會員看不到。管理員審核（通過或退回）後，照片會立即刪除。",
    fileLabel: "配戴照片（含當天日期紙條）",
    confirm: "照片中看得到我正在配戴的貞操鎖，以及寫有今天日期的手寫紙條。",
    missing: "請上傳配戴照片（含今天日期的手寫紙條）。",
    uploadTitle: "請補上配戴證明",
    uploadBody: "為了確認每位會員都有實際配戴，管理員請你補上一張配戴證明。上傳並通過審核前，暫時無法使用首頁功能。",
    rejectedTitle: "配戴證明未通過",
    rejectedBody: "管理員無法從照片確認你正在配戴，或紙條上的日期不是上傳當天。請重新拍一張清楚的照片再上傳。",
    pendingTitle: "配戴證明審核中",
    pendingBody: "管理員正在確認你的配戴照片。通過後就能回到首頁，通常 24 小時內完成。",
    upload: "上傳配戴證明", uploading: "正在上傳…", uploaded: "已送出，等待管理員審核。",
    noFile: "請先選擇照片。", invalid: "請選擇 8 MB 以內的 JPG、PNG 或 WebP 圖片。", failed: "上傳失敗，請檢查連線後再試一次。",
    check: "重新檢查審核狀態", checking: "正在檢查…"
  },
  en: {
    stepTitle: "Wearing proof",
    intro: "Upload a photo of yourself wearing your chastity device, with a handwritten note showing today's date in the same shot.",
    note: "Write today's date on the note: {date} (Taipei time)",
    privacy: "🔒 Only admins can see this photo; other members never do. It is deleted as soon as an admin approves or rejects it.",
    fileLabel: "Wearing photo (with today's dated note)",
    confirm: "The photo shows the device I'm wearing and a handwritten note with today's date.",
    missing: "Please upload a wearing photo with a handwritten note showing today's date.",
    uploadTitle: "Please add a wearing proof",
    uploadBody: "To make sure every member really wears a device, an admin has asked you for a wearing proof. Until you upload one and it is approved, the home screen stays locked.",
    rejectedTitle: "Wearing proof not approved",
    rejectedBody: "The admin could not see that you are wearing the device, or the note's date was not the upload day. Please take a clear new photo and upload it again.",
    pendingTitle: "Wearing proof in review",
    pendingBody: "An admin is checking your wearing photo. Once approved you're back on the home screen. This usually takes less than 24 hours.",
    upload: "Upload wearing proof", uploading: "Uploading…", uploaded: "Sent. Waiting for an admin to review it.",
    noFile: "Choose a photo first.", invalid: "Choose a JPG, PNG or WebP image up to 8 MB.", failed: "Upload failed. Check your connection and try again.",
    check: "Check review status again", checking: "Checking…"
  },
  ja: {
    stepTitle: "装着証明",
    intro: "貞操デバイスを装着している写真をアップロードしてください。今日の日付を手書きしたメモが同じ写真に写っている必要があります。",
    note: "メモには今日の日付を書いてください：{date}（台北時間）",
    privacy: "🔒 この写真は管理者だけが見られ、他のメンバーには見えません。承認または却下された時点ですぐに削除されます。",
    fileLabel: "装着写真（当日の日付メモ入り）",
    confirm: "装着中のデバイスと、今日の日付を手書きしたメモが写っています。",
    missing: "今日の日付を手書きしたメモ入りの装着写真をアップロードしてください。",
    uploadTitle: "装着証明を提出してください",
    uploadBody: "全員が実際に装着していることを確認するため、管理者が装着証明の提出をお願いしています。提出して承認されるまで、ホーム画面は使えません。",
    rejectedTitle: "装着証明が承認されませんでした",
    rejectedBody: "写真から装着を確認できなかったか、メモの日付がアップロード当日ではありませんでした。鮮明な写真を撮り直して再度アップロードしてください。",
    pendingTitle: "装着証明の審査中",
    pendingBody: "管理者が装着写真を確認しています。承認されるとホームに戻れます。通常 24 時間以内に完了します。",
    upload: "装着証明をアップロード", uploading: "アップロード中…", uploaded: "送信しました。管理者の審査をお待ちください。",
    noFile: "先に写真を選んでください。", invalid: "8 MB 以内の JPG・PNG・WebP 画像を選んでください。", failed: "アップロードに失敗しました。接続を確認してもう一度お試しください。",
    check: "審査状況を再確認", checking: "確認中…"
  },
  ko: {
    stepTitle: "착용 인증",
    intro: "정조대를 착용한 사진을 올려 주세요. 오늘 날짜를 손으로 쓴 메모가 같은 사진에 보여야 합니다.",
    note: "메모에 오늘 날짜를 적어 주세요: {date} (타이베이 시간)",
    privacy: "🔒 이 사진은 관리자만 볼 수 있으며 다른 회원에게는 보이지 않습니다. 승인 또는 반려되면 바로 삭제됩니다.",
    fileLabel: "착용 사진 (오늘 날짜 메모 포함)",
    confirm: "사진에 착용 중인 장치와 오늘 날짜를 손으로 쓴 메모가 보입니다.",
    missing: "오늘 날짜를 손으로 쓴 메모가 보이는 착용 사진을 올려 주세요.",
    uploadTitle: "착용 인증을 올려 주세요",
    uploadBody: "모든 회원이 실제로 착용하는지 확인하기 위해 관리자가 착용 인증을 요청했습니다. 올리고 승인되기 전까지 홈 화면을 이용할 수 없습니다.",
    rejectedTitle: "착용 인증이 승인되지 않았습니다",
    rejectedBody: "사진에서 착용을 확인할 수 없거나 메모의 날짜가 업로드 당일이 아니었습니다. 선명한 사진을 다시 찍어 올려 주세요.",
    pendingTitle: "착용 인증 검토 중",
    pendingBody: "관리자가 착용 사진을 확인하고 있습니다. 승인되면 홈으로 돌아갈 수 있으며 보통 24시간 이내에 완료됩니다.",
    upload: "착용 인증 올리기", uploading: "업로드 중…", uploaded: "제출했습니다. 관리자 검토를 기다려 주세요.",
    noFile: "먼저 사진을 선택해 주세요.", invalid: "8MB 이하의 JPG, PNG 또는 WebP 이미지를 선택해 주세요.", failed: "업로드에 실패했습니다. 연결을 확인하고 다시 시도해 주세요.",
    check: "검토 상태 다시 확인", checking: "확인 중…"
  },
  vi: {
    stepTitle: "Bằng chứng đang đeo",
    intro: "Tải lên ảnh bạn đang đeo thiết bị khóa, trong cùng khung hình có một mảnh giấy viết tay ghi ngày hôm nay.",
    note: "Ghi ngày hôm nay lên giấy: {date} (giờ Đài Bắc)",
    privacy: "🔒 Chỉ quản trị viên xem được ảnh này, thành viên khác không thấy. Ảnh bị xóa ngay khi được duyệt hoặc từ chối.",
    fileLabel: "Ảnh đang đeo (kèm giấy ghi ngày hôm nay)",
    confirm: "Ảnh cho thấy thiết bị tôi đang đeo và mảnh giấy viết tay ghi ngày hôm nay.",
    missing: "Vui lòng tải lên ảnh đang đeo kèm giấy viết tay ghi ngày hôm nay.",
    uploadTitle: "Vui lòng bổ sung bằng chứng đang đeo",
    uploadBody: "Để chắc chắn mọi thành viên thật sự đeo thiết bị, quản trị viên đã yêu cầu bạn gửi bằng chứng. Trước khi gửi và được duyệt, màn hình chính tạm thời bị khóa.",
    rejectedTitle: "Bằng chứng đang đeo chưa được duyệt",
    rejectedBody: "Quản trị viên không thấy rõ bạn đang đeo, hoặc ngày trên giấy không phải ngày tải lên. Hãy chụp lại ảnh rõ nét và tải lên lần nữa.",
    pendingTitle: "Đang xét duyệt bằng chứng đang đeo",
    pendingBody: "Quản trị viên đang kiểm tra ảnh của bạn. Sau khi được duyệt bạn sẽ quay lại màn hình chính, thường mất dưới 24 giờ.",
    upload: "Tải lên bằng chứng", uploading: "Đang tải lên…", uploaded: "Đã gửi. Đang chờ quản trị viên xét duyệt.",
    noFile: "Hãy chọn ảnh trước.", invalid: "Hãy chọn ảnh JPG, PNG hoặc WebP tối đa 8 MB.", failed: "Tải lên thất bại. Kiểm tra kết nối và thử lại.",
    check: "Kiểm tra lại trạng thái", checking: "Đang kiểm tra…"
  },
  ms: {
    stepTitle: "Bukti pemakaian",
    intro: "Muat naik foto anda sedang memakai peranti kesucian, dengan nota tulisan tangan yang menunjukkan tarikh hari ini dalam foto yang sama.",
    note: "Tulis tarikh hari ini pada nota: {date} (waktu Taipei)",
    privacy: "🔒 Hanya pentadbir boleh melihat foto ini; ahli lain tidak. Foto dipadam sebaik sahaja diluluskan atau ditolak.",
    fileLabel: "Foto pemakaian (dengan nota tarikh hari ini)",
    confirm: "Foto menunjukkan peranti yang saya pakai dan nota tulisan tangan dengan tarikh hari ini.",
    missing: "Sila muat naik foto pemakaian dengan nota tulisan tangan bertarikh hari ini.",
    uploadTitle: "Sila tambah bukti pemakaian",
    uploadBody: "Untuk memastikan setiap ahli benar-benar memakai peranti, pentadbir meminta bukti pemakaian daripada anda. Sehingga anda memuat naik dan ia diluluskan, skrin utama dikunci.",
    rejectedTitle: "Bukti pemakaian tidak diluluskan",
    rejectedBody: "Pentadbir tidak dapat melihat anda memakai peranti, atau tarikh pada nota bukan hari muat naik. Sila ambil foto baharu yang jelas dan muat naik semula.",
    pendingTitle: "Bukti pemakaian sedang disemak",
    pendingBody: "Pentadbir sedang menyemak foto anda. Selepas diluluskan anda kembali ke skrin utama. Biasanya kurang daripada 24 jam.",
    upload: "Muat naik bukti", uploading: "Memuat naik…", uploaded: "Dihantar. Menunggu semakan pentadbir.",
    noFile: "Pilih foto dahulu.", invalid: "Pilih imej JPG, PNG atau WebP sehingga 8 MB.", failed: "Muat naik gagal. Semak sambungan dan cuba lagi.",
    check: "Semak status sekali lagi", checking: "Menyemak…"
  },
  fil: {
    stepTitle: "Patunay ng pagsusuot",
    intro: "Mag-upload ng larawan mo habang suot ang chastity device, na may sulat-kamay na papel na nagpapakita ng petsa ngayon sa parehong larawan.",
    note: "Isulat sa papel ang petsa ngayon: {date} (oras ng Taipei)",
    privacy: "🔒 Admin lang ang makakakita ng larawang ito; hindi ito makikita ng ibang miyembro. Buburahin ito agad kapag naaprubahan o tinanggihan.",
    fileLabel: "Larawan ng pagsusuot (may papel na may petsa ngayon)",
    confirm: "Makikita sa larawan ang device na suot ko at ang sulat-kamay na papel na may petsa ngayon.",
    missing: "Paki-upload ang larawan ng pagsusuot na may sulat-kamay na papel na may petsa ngayon.",
    uploadTitle: "Pakidagdag ang patunay ng pagsusuot",
    uploadBody: "Para matiyak na talagang nagsusuot ang bawat miyembro, humingi ang admin ng patunay ng pagsusuot. Hangga't hindi ka nakakapag-upload at naaaprubahan, naka-lock ang home screen.",
    rejectedTitle: "Hindi naaprubahan ang patunay ng pagsusuot",
    rejectedBody: "Hindi makita ng admin na suot mo ang device, o hindi araw ng upload ang petsa sa papel. Kumuha ng bagong malinaw na larawan at i-upload muli.",
    pendingTitle: "Sinusuri ang patunay ng pagsusuot",
    pendingBody: "Tinitingnan ng admin ang larawan mo. Kapag naaprubahan, babalik ka sa home screen. Karaniwang wala pang 24 oras.",
    upload: "I-upload ang patunay", uploading: "Ina-upload…", uploaded: "Naipadala. Hinihintay ang pagsusuri ng admin.",
    noFile: "Pumili muna ng larawan.", invalid: "Pumili ng JPG, PNG o WebP na larawan hanggang 8 MB.", failed: "Hindi na-upload. Tingnan ang koneksyon at subukan muli.",
    check: "Suriin muli ang status", checking: "Sinusuri…"
  }
};
export const LOCK_PROOF_LANGUAGES = Object.keys(COPY);

export function lockProofText(language, key, vars = {}) {
  const copy = COPY[language] || COPY.en;
  const template = copy[key] ?? COPY["zh-Hant"][key] ?? key;
  return template.replaceAll("{date}", String(vars.date || ""));
}
