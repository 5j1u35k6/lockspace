// Activity push notifications (v4.5.0): which events exist, the settings copy shown in
// the notification settings, and the push text the sender (tools/reminders/send-events.mjs)
// puts on the lock screen. Shared by index.html, keyholder.html and the sender.
//
// Push text is shown on lock screens, so it stays discreet: no lock or device wording.

// Each type can be switched off per member in memberPreferences/{uid}.pushOff.
export const PUSH_EVENT_TYPES = [
  "wearerSubmitted", "taskDone",           // to the keyholder
  "keyholderJoined", "keyholderTask", "taskReviewed", // to the wearer
  "reportReviewed", "verificationReviewed"  // to anyone
];
export const PUSH_EVENT_GROUPS = [
  { key: "asWearer", types: ["keyholderJoined", "keyholderTask", "taskReviewed"] },
  { key: "asKeyholder", types: ["wearerSubmitted", "taskDone"] },
  { key: "account", types: ["reportReviewed", "verificationReviewed"] }
];

export const PUSH_LANGUAGES = ["zh-Hant", "en", "ja", "ko", "vi", "ms", "fil"];

// Settings copy (notification settings dialog on index.html and the panel on keyholder.html).
const SETTINGS = {
  "zh-Hant": {
    askTitle: "要開啟通知嗎？", askBody: "持鑰者給你任務、你的驗證有了結果、晚上還沒交任務時，Lockspace 會即時通知你。之後可以在「我的帳號 → 推播通知」調整。", askYes: "開啟通知", askLater: "之後再說",
    deviceTitle: "這台裝置的推播", onShort: "已開啟，通知會送到這台裝置", offShort: "尚未開啟，開啟後才收得到通知", offHint: "先開啟上方的推播，下面選的通知才會送到這台裝置。", dailyHint: "另外，晚上 9 點還沒交任務時也會提醒你。", wearerSubmittedHint: "配戴者交了今天的驗證照片時", taskDoneHint: "配戴者回報完成，等你確認", keyholderJoinedHint: "對方用邀請連結成為你的持鑰者時", keyholderTaskHint: "持鑰者給你新任務與期限時", taskReviewedHint: "你回報的任務通過或未通過時", reportReviewedHint: "管理員處理完你的檢舉時", verificationReviewedHint: "年齡查驗通過或需要重新上傳時",
    menu: "推播通知", title: "推播通知", close: "關閉",
    intro: "選擇要收到哪些通知。事件發生後約 5 分鐘內送達這個裝置。",
    off: "這個裝置還沒開啟推播通知。", on: "這個裝置已開啟推播通知。",
    enable: "開啟推播通知", disable: "關閉推播通知", working: "處理中…",
    saved: "已儲存。", saveFailed: "無法儲存，請稍後再試。",
    ios: "iPhone／iPad 請先用 Safari「加入主畫面」，再從主畫面開啟 Lockspace，才能開啟推播。",
    unsupported: "這個瀏覽器不支援推播通知。", denied: "通知權限已被封鎖，請到瀏覽器設定允許 Lockspace 發送通知。", failed: "推播設定失敗，請稍後再試。",
    asWearer: "我的持鑰者", asKeyholder: "我持有鑰匙的配戴者", account: "帳號",
    wearerSubmitted: "配戴者上傳今日驗證", taskDone: "配戴者回報任務完成",
    keyholderJoined: "持鑰者接受我的邀請", keyholderTask: "持鑰者指派新任務", taskReviewed: "持鑰者確認任務結果",
    reportReviewed: "我的檢舉處理結果", verificationReviewed: "帳號審核結果（年齡、驗證照片）"
  },
  en: {
    askTitle: "Turn on notifications?", askBody: "Lockspace will let you know when your keyholder gives you a task, when your checks get a result, and in the evening if today's task isn't in. You can change this later in My account → Notifications.", askYes: "Turn on", askLater: "Not now",
    deviceTitle: "Push on this device", onShort: "On. Notifications come to this device", offShort: "Off. Turn it on to get notifications", offHint: "Turn on push above so the notifications you pick below reach this device.", dailyHint: "You'll also get a reminder at 9 PM if today's task isn't in.", wearerSubmittedHint: "When a wearer sends today's verification photo", taskDoneHint: "A wearer finished a task and waits for you", keyholderJoinedHint: "When someone accepts your invite link", keyholderTaskHint: "When your keyholder gives you a task and due date", taskReviewedHint: "When a task you reported is approved or not", reportReviewedHint: "When an admin has handled your report", verificationReviewedHint: "When your age check passes or needs a new upload",
    menu: "Notifications", title: "Push notifications", close: "Close",
    intro: "Choose what you want to be notified about. Notifications reach this device about 5 minutes after it happens.",
    off: "Push notifications are off on this device.", on: "Push notifications are on for this device.",
    enable: "Turn on push notifications", disable: "Turn off push notifications", working: "Working…",
    saved: "Saved.", saveFailed: "Could not save. Please try again later.",
    ios: "On iPhone or iPad, add Lockspace to your Home Screen in Safari and open it from there to turn on notifications.",
    unsupported: "This browser does not support push notifications.", denied: "Notifications are blocked. Allow them for Lockspace in your browser settings.", failed: "Could not set up notifications. Please try again later.",
    asWearer: "My keyholder", asKeyholder: "Wearers whose key I hold", account: "Account",
    wearerSubmitted: "A wearer uploads today's verification", taskDone: "A wearer reports a task done",
    keyholderJoined: "My keyholder accepts my invite", keyholderTask: "My keyholder assigns a task", taskReviewed: "My keyholder reviews a task",
    reportReviewed: "Updates on my reports", verificationReviewed: "Account review results (age, verification photo)"
  },
  ja: {
    askTitle: "通知をオンにしますか？", askBody: "キーホルダーからのタスク、認証の結果、夜までに未提出のときなどをすぐにお知らせします。あとから「マイアカウント → プッシュ通知」で変更できます。", askYes: "オンにする", askLater: "あとで",
    deviceTitle: "この端末のプッシュ通知", onShort: "オン：この端末に通知が届きます", offShort: "オフ：オンにすると通知が届きます", offHint: "上のプッシュ通知をオンにすると、下で選んだ通知がこの端末に届きます。", dailyHint: "今日のタスクが未提出なら、夜9時にもお知らせします。", wearerSubmittedHint: "装着者が今日の認証写真を送ったとき", taskDoneHint: "装着者がタスク完了を報告し、確認を待っています", keyholderJoinedHint: "招待リンクから相手がキーホルダーになったとき", keyholderTaskHint: "キーホルダーから新しいタスクと期限が届いたとき", taskReviewedHint: "報告したタスクが承認・非承認されたとき", reportReviewedHint: "管理者が通報を処理したとき", verificationReviewedHint: "年齢確認が完了、または再アップロードが必要なとき",
    menu: "プッシュ通知", title: "プッシュ通知", close: "閉じる",
    intro: "受け取る通知を選んでください。出来事から約5分以内にこの端末へ届きます。",
    off: "この端末ではプッシュ通知がオフです。", on: "この端末ではプッシュ通知がオンです。",
    enable: "プッシュ通知をオン", disable: "プッシュ通知をオフ", working: "処理中…",
    saved: "保存しました。", saveFailed: "保存できませんでした。後でもう一度お試しください。",
    ios: "iPhone／iPadではSafariで「ホーム画面に追加」し、ホーム画面から開くと通知を有効にできます。",
    unsupported: "このブラウザはプッシュ通知に対応していません。", denied: "通知がブロックされています。ブラウザ設定でLockspaceの通知を許可してください。", failed: "通知を設定できませんでした。後でもう一度お試しください。",
    asWearer: "私のキーホルダー", asKeyholder: "鍵を預かっている装着者", account: "アカウント",
    wearerSubmitted: "装着者が今日の認証をアップロード", taskDone: "装着者がタスク完了を報告",
    keyholderJoined: "キーホルダーが招待を承認", keyholderTask: "キーホルダーが新しいタスクを指示", taskReviewed: "キーホルダーがタスク結果を確認",
    reportReviewed: "通報の処理結果", verificationReviewed: "アカウント審査の結果（年齢・確認写真）"
  },
  ko: {
    askTitle: "알림을 켤까요?", askBody: "키홀더가 과제를 주거나, 인증 결과가 나오거나, 밤까지 과제를 제출하지 않았을 때 바로 알려 드려요. 나중에 '내 계정 → 푸시 알림'에서 바꿀 수 있어요.", askYes: "켜기", askLater: "나중에",
    deviceTitle: "이 기기의 푸시 알림", onShort: "켜짐: 이 기기로 알림이 옵니다", offShort: "꺼짐: 켜야 알림을 받을 수 있어요", offHint: "위의 푸시 알림을 켜야 아래에서 고른 알림이 이 기기로 옵니다.", dailyHint: "오늘 과제를 제출하지 않았다면 밤 9시에도 알려 드려요.", wearerSubmittedHint: "착용자가 오늘의 인증 사진을 보냈을 때", taskDoneHint: "착용자가 과제 완료를 보고하고 확인을 기다릴 때", keyholderJoinedHint: "상대가 초대 링크로 키홀더가 되었을 때", keyholderTaskHint: "키홀더가 새 과제와 기한을 줄 때", taskReviewedHint: "보고한 과제가 승인되거나 거절될 때", reportReviewedHint: "관리자가 신고를 처리했을 때", verificationReviewedHint: "연령 확인이 통과되거나 다시 올려야 할 때",
    menu: "푸시 알림", title: "푸시 알림", close: "닫기",
    intro: "받을 알림을 선택하세요. 일이 생긴 뒤 약 5분 안에 이 기기로 전달됩니다.",
    off: "이 기기에서 푸시 알림이 꺼져 있습니다.", on: "이 기기에서 푸시 알림이 켜져 있습니다.",
    enable: "푸시 알림 켜기", disable: "푸시 알림 끄기", working: "처리 중…",
    saved: "저장했습니다.", saveFailed: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    ios: "iPhone/iPad에서는 Safari에서 '홈 화면에 추가'한 뒤 홈 화면에서 열어야 알림을 켤 수 있습니다.",
    unsupported: "이 브라우저는 푸시 알림을 지원하지 않습니다.", denied: "알림이 차단되어 있습니다. 브라우저 설정에서 Lockspace 알림을 허용해 주세요.", failed: "알림을 설정하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    asWearer: "나의 키홀더", asKeyholder: "내가 열쇠를 가진 착용자", account: "계정",
    wearerSubmitted: "착용자가 오늘의 인증을 업로드", taskDone: "착용자가 과제 완료를 보고",
    keyholderJoined: "키홀더가 초대를 수락", keyholderTask: "키홀더가 새 과제를 지정", taskReviewed: "키홀더가 과제 결과를 확인",
    reportReviewed: "내 신고 처리 결과", verificationReviewed: "계정 심사 결과 (연령, 확인 사진)"
  },
  vi: {
    askTitle: "Bật thông báo?", askBody: "Lockspace sẽ báo cho bạn khi người giữ khóa giao nhiệm vụ, khi có kết quả xác minh, và buổi tối nếu chưa nộp nhiệm vụ. Bạn có thể đổi sau trong Tài khoản → Thông báo đẩy.", askYes: "Bật", askLater: "Để sau",
    deviceTitle: "Thông báo đẩy trên thiết bị này", onShort: "Đang bật: thông báo sẽ đến thiết bị này", offShort: "Đang tắt: bật lên để nhận thông báo", offHint: "Bật thông báo đẩy ở trên để các thông báo bạn chọn bên dưới đến được thiết bị này.", dailyHint: "Bạn cũng sẽ được nhắc lúc 9 giờ tối nếu chưa nộp nhiệm vụ hôm nay.", wearerSubmittedHint: "Khi người đeo gửi ảnh xác minh hôm nay", taskDoneHint: "Người đeo báo xong nhiệm vụ, chờ bạn xác nhận", keyholderJoinedHint: "Khi ai đó nhận lời mời qua liên kết của bạn", keyholderTaskHint: "Khi người giữ khóa giao nhiệm vụ và hạn chót", taskReviewedHint: "Khi nhiệm vụ bạn báo cáo được duyệt hay không", reportReviewedHint: "Khi quản trị viên xử lý xong báo cáo của bạn", verificationReviewedHint: "Khi kiểm tra tuổi đạt hoặc cần tải lên lại",
    menu: "Thông báo đẩy", title: "Thông báo đẩy", close: "Đóng",
    intro: "Chọn những thông báo bạn muốn nhận. Thông báo đến thiết bị này khoảng 5 phút sau khi sự việc xảy ra.",
    off: "Thông báo đẩy đang tắt trên thiết bị này.", on: "Thông báo đẩy đang bật trên thiết bị này.",
    enable: "Bật thông báo đẩy", disable: "Tắt thông báo đẩy", working: "Đang xử lý…",
    saved: "Đã lưu.", saveFailed: "Không thể lưu. Vui lòng thử lại sau.",
    ios: "Trên iPhone/iPad, hãy dùng Safari để “Thêm vào Màn hình chính” rồi mở Lockspace từ đó để bật thông báo.",
    unsupported: "Trình duyệt này không hỗ trợ thông báo đẩy.", denied: "Thông báo đang bị chặn. Hãy cho phép Lockspace trong cài đặt trình duyệt.", failed: "Không thể bật thông báo. Vui lòng thử lại sau.",
    asWearer: "Người giữ khóa của tôi", asKeyholder: "Người đeo mà tôi giữ khóa", account: "Tài khoản",
    wearerSubmitted: "Người đeo tải lên xác minh hôm nay", taskDone: "Người đeo báo đã xong nhiệm vụ",
    keyholderJoined: "Người giữ khóa chấp nhận lời mời", keyholderTask: "Người giữ khóa giao nhiệm vụ mới", taskReviewed: "Người giữ khóa xem xét nhiệm vụ",
    reportReviewed: "Kết quả xử lý báo cáo của tôi", verificationReviewed: "Kết quả xét duyệt tài khoản (tuổi, ảnh xác minh)"
  },
  ms: {
    askTitle: "Hidupkan pemberitahuan?", askBody: "Lockspace akan memberitahu anda apabila pemegang kunci memberi tugasan, apabila semakan anda ada keputusan, dan pada waktu malam jika tugasan hari ini belum dihantar. Anda boleh menukarnya kemudian di Akaun saya → Pemberitahuan tolak.", askYes: "Hidupkan", askLater: "Nanti",
    deviceTitle: "Pemberitahuan tolak pada peranti ini", onShort: "Hidup: pemberitahuan sampai ke peranti ini", offShort: "Mati: hidupkan untuk menerima pemberitahuan", offHint: "Hidupkan pemberitahuan tolak di atas supaya pemberitahuan yang anda pilih di bawah sampai ke peranti ini.", dailyHint: "Anda juga akan diingatkan pada pukul 9 malam jika tugasan hari ini belum dihantar.", wearerSubmittedHint: "Apabila pemakai menghantar foto pengesahan hari ini", taskDoneHint: "Pemakai selesai tugasan dan menunggu semakan anda", keyholderJoinedHint: "Apabila seseorang menerima pautan jemputan anda", keyholderTaskHint: "Apabila pemegang kunci memberi tugasan dan tarikh akhir", taskReviewedHint: "Apabila tugasan yang dilaporkan diluluskan atau tidak", reportReviewedHint: "Apabila pentadbir selesai menyemak laporan anda", verificationReviewedHint: "Apabila semakan umur lulus atau perlu dimuat naik semula",
    menu: "Pemberitahuan tolak", title: "Pemberitahuan tolak", close: "Tutup",
    intro: "Pilih pemberitahuan yang anda mahu terima. Ia sampai ke peranti ini kira-kira 5 minit selepas sesuatu berlaku.",
    off: "Pemberitahuan tolak dimatikan pada peranti ini.", on: "Pemberitahuan tolak dihidupkan pada peranti ini.",
    enable: "Hidupkan pemberitahuan tolak", disable: "Matikan pemberitahuan tolak", working: "Sedang diproses…",
    saved: "Disimpan.", saveFailed: "Tidak dapat disimpan. Sila cuba lagi nanti.",
    ios: "Pada iPhone/iPad, tambah Lockspace ke Skrin Utama melalui Safari dan buka dari situ untuk menghidupkan pemberitahuan.",
    unsupported: "Pelayar ini tidak menyokong pemberitahuan tolak.", denied: "Pemberitahuan disekat. Benarkan Lockspace dalam tetapan pelayar.", failed: "Pemberitahuan tidak dapat disediakan. Sila cuba lagi nanti.",
    asWearer: "Pemegang kunci saya", asKeyholder: "Pemakai yang kuncinya saya pegang", account: "Akaun",
    wearerSubmitted: "Pemakai memuat naik pengesahan hari ini", taskDone: "Pemakai melaporkan tugasan selesai",
    keyholderJoined: "Pemegang kunci menerima jemputan saya", keyholderTask: "Pemegang kunci memberi tugasan baharu", taskReviewed: "Pemegang kunci menyemak tugasan",
    reportReviewed: "Keputusan laporan saya", verificationReviewed: "Keputusan semakan akaun (umur, foto pengesahan)"
  },
  fil: {
    askTitle: "I-on ang notifications?", askBody: "Sasabihan ka ng Lockspace kapag binigyan ka ng task ng keyholder, kapag may resulta ang check mo, at sa gabi kung hindi pa naipapasa ang task ngayon. Mababago mo ito sa My account → Push notification.", askYes: "I-on", askLater: "Mamaya na",
    deviceTitle: "Push sa device na ito", onShort: "Naka-on: darating ang notification dito", offShort: "Naka-off: i-on para makatanggap", offHint: "I-on ang push sa itaas para dumating sa device na ito ang mga napili mo sa ibaba.", dailyHint: "Paaalalahanan ka rin nang 9 PM kung hindi pa naipapasa ang task ngayon.", wearerSubmittedHint: "Kapag nagpadala ang wearer ng verification photo ngayon", taskDoneHint: "Tapos na ang task ng wearer at hinihintay ka", keyholderJoinedHint: "Kapag may tumanggap ng invite link mo", keyholderTaskHint: "Kapag binigyan ka ng keyholder ng task at deadline", taskReviewedHint: "Kapag naaprubahan o hindi ang iniulat mong task", reportReviewedHint: "Kapag naasikaso na ng admin ang report mo", verificationReviewedHint: "Kapag pumasa ang age check o kailangang mag-upload muli",
    menu: "Push notification", title: "Push notification", close: "Isara",
    intro: "Piliin kung aling notification ang gusto mong matanggap. Darating ito sa device na ito mga 5 minuto matapos mangyari.",
    off: "Naka-off ang push notification sa device na ito.", on: "Naka-on ang push notification sa device na ito.",
    enable: "I-on ang push notification", disable: "I-off ang push notification", working: "Pinoproseso…",
    saved: "Na-save.", saveFailed: "Hindi na-save. Pakisubukan muli mamaya.",
    ios: "Sa iPhone/iPad, idagdag ang Lockspace sa Home Screen gamit ang Safari at buksan ito mula roon para ma-on ang notification.",
    unsupported: "Hindi sinusuportahan ng browser na ito ang push notification.", denied: "Naka-block ang notifications. Payagan ang Lockspace sa settings ng browser.", failed: "Hindi na-set up ang notification. Pakisubukan muli mamaya.",
    asWearer: "Ang keyholder ko", asKeyholder: "Mga wearer na hawak ko ang susi", account: "Account",
    wearerSubmitted: "Nag-upload ang wearer ng verification ngayon", taskDone: "Iniulat ng wearer na tapos ang task",
    keyholderJoined: "Tinanggap ng keyholder ang imbitasyon ko", keyholderTask: "Nagbigay ang keyholder ng bagong task", taskReviewed: "Sinuri ng keyholder ang task",
    reportReviewed: "Resulta ng report ko", verificationReviewed: "Resulta ng pagsusuri ng account (edad, verification photo)"
  }
};

export function pushSettingsText(language, key) {
  return (SETTINGS[language] || SETTINGS["zh-Hant"])[key] ?? SETTINGS["zh-Hant"][key] ?? key;
}

// Lock-screen text. {name} is a display name, {date} a due date (YYYY-MM-DD).
const MESSAGES = {
  "zh-Hant": {
    wearerSubmitted: "{name} 剛上傳了今天的驗證。", taskDone: "{name} 回報任務已完成，等你確認。",
    keyholderJoined: "{name} 已接受你的邀請。", keyholderTask: "你收到一項新任務，期限 {date}。",
    taskApproved: "你回報的任務已確認通過。", taskRejected: "你回報的任務未通過，請查看。",
    reportAccepted: "你的檢舉已處理：已採納，謝謝你。", reportRejected: "你的檢舉已處理：未採納。",
    verificationApproved: "你的年齡查驗已通過，歡迎加入。", verificationRejected: "你的年齡查驗未通過，請重新上傳。",
    lockProofRequested: "管理員請你補上一張會員驗證照片，完成前暫時無法使用。", lockProofApproved: "你的會員驗證照片已通過。", lockProofRejected: "你的會員驗證照片未通過，請重新上傳。"
  },
  en: {
    wearerSubmitted: "{name} just uploaded today's verification.", taskDone: "{name} reported a task done. It's waiting for you.",
    keyholderJoined: "{name} accepted your invite.", keyholderTask: "You have a new task, due {date}.",
    taskApproved: "The task you reported was approved.", taskRejected: "The task you reported was not approved. Take a look.",
    reportAccepted: "Your report was reviewed and upheld. Thank you.", reportRejected: "Your report was reviewed and not upheld.",
    verificationApproved: "Your age check passed. Welcome!", verificationRejected: "Your age check did not pass. Please upload again.",
    lockProofRequested: "An admin asked you for a member verification photo. Your account is paused until you add it.", lockProofApproved: "Your member verification photo was approved.", lockProofRejected: "Your member verification photo was not approved. Please upload again."
  },
  ja: {
    wearerSubmitted: "{name}さんが今日の認証をアップロードしました。", taskDone: "{name}さんがタスク完了を報告しました。確認してください。",
    keyholderJoined: "{name}さんが招待を承認しました。", keyholderTask: "新しいタスクが届きました。期限は{date}です。",
    taskApproved: "報告したタスクが承認されました。", taskRejected: "報告したタスクは承認されませんでした。確認してください。",
    reportAccepted: "通報が処理されました：採用されました。ありがとうございます。", reportRejected: "通報が処理されました：不採用でした。",
    verificationApproved: "年齢確認が完了しました。ようこそ。", verificationRejected: "年齢確認が通りませんでした。もう一度アップロードしてください。",
    lockProofRequested: "管理者から会員確認用の写真の提出をお願いしています。提出までご利用いただけません。", lockProofApproved: "会員確認用の写真が承認されました。", lockProofRejected: "会員確認用の写真が承認されませんでした。もう一度アップロードしてください。"
  },
  ko: {
    wearerSubmitted: "{name}님이 오늘의 인증을 업로드했습니다.", taskDone: "{name}님이 과제 완료를 보고했습니다. 확인해 주세요.",
    keyholderJoined: "{name}님이 초대를 수락했습니다.", keyholderTask: "새 과제가 도착했습니다. 기한은 {date}입니다.",
    taskApproved: "보고한 과제가 승인되었습니다.", taskRejected: "보고한 과제가 승인되지 않았습니다. 확인해 주세요.",
    reportAccepted: "신고가 처리되었습니다: 채택되었습니다. 감사합니다.", reportRejected: "신고가 처리되었습니다: 채택되지 않았습니다.",
    verificationApproved: "연령 확인이 통과되었습니다. 환영합니다.", verificationRejected: "연령 확인이 통과되지 않았습니다. 다시 업로드해 주세요.",
    lockProofRequested: "관리자가 회원 확인 사진을 요청했습니다. 제출 전까지 이용이 제한됩니다.", lockProofApproved: "회원 확인 사진이 승인되었습니다.", lockProofRejected: "회원 확인 사진이 승인되지 않았습니다. 다시 업로드해 주세요."
  },
  vi: {
    wearerSubmitted: "{name} vừa tải lên xác minh hôm nay.", taskDone: "{name} báo đã xong một nhiệm vụ, đang chờ bạn xác nhận.",
    keyholderJoined: "{name} đã chấp nhận lời mời của bạn.", keyholderTask: "Bạn có nhiệm vụ mới, hạn {date}.",
    taskApproved: "Nhiệm vụ bạn báo cáo đã được duyệt.", taskRejected: "Nhiệm vụ bạn báo cáo chưa được duyệt. Hãy xem lại.",
    reportAccepted: "Báo cáo của bạn đã được xử lý và chấp nhận. Cảm ơn bạn.", reportRejected: "Báo cáo của bạn đã được xử lý và không được chấp nhận.",
    verificationApproved: "Bạn đã qua kiểm tra tuổi. Chào mừng bạn!", verificationRejected: "Bạn chưa qua kiểm tra tuổi. Vui lòng tải lên lại.",
    lockProofRequested: "Quản trị viên yêu cầu bạn gửi ảnh xác minh thành viên. Tài khoản tạm khóa cho đến khi bạn gửi.", lockProofApproved: "Ảnh xác minh thành viên của bạn đã được duyệt.", lockProofRejected: "Ảnh xác minh thành viên của bạn chưa được duyệt. Vui lòng tải lên lại."
  },
  ms: {
    wearerSubmitted: "{name} baru memuat naik pengesahan hari ini.", taskDone: "{name} melaporkan tugasan selesai dan menunggu semakan anda.",
    keyholderJoined: "{name} telah menerima jemputan anda.", keyholderTask: "Anda menerima tugasan baharu, tarikh akhir {date}.",
    taskApproved: "Tugasan yang anda laporkan telah diluluskan.", taskRejected: "Tugasan yang anda laporkan tidak diluluskan. Sila semak.",
    reportAccepted: "Laporan anda telah disemak dan diterima. Terima kasih.", reportRejected: "Laporan anda telah disemak dan tidak diterima.",
    verificationApproved: "Semakan umur anda lulus. Selamat datang!", verificationRejected: "Semakan umur anda tidak lulus. Sila muat naik semula.",
    lockProofRequested: "Pentadbir meminta foto pengesahan ahli daripada anda. Akaun digantung sehingga anda menghantarnya.", lockProofApproved: "Foto pengesahan ahli anda telah diluluskan.", lockProofRejected: "Foto pengesahan ahli anda tidak diluluskan. Sila muat naik semula."
  },
  fil: {
    wearerSubmitted: "Kaka-upload lang ni {name} ng verification ngayon.", taskDone: "Iniulat ni {name} na tapos ang task. Hinihintay ka niya.",
    keyholderJoined: "Tinanggap ni {name} ang imbitasyon mo.", keyholderTask: "May bago kang task, hanggang {date}.",
    taskApproved: "Naaprubahan ang task na iniulat mo.", taskRejected: "Hindi naaprubahan ang task na iniulat mo. Tingnan mo.",
    reportAccepted: "Nasuri at tinanggap ang report mo. Salamat.", reportRejected: "Nasuri ang report mo at hindi ito tinanggap.",
    verificationApproved: "Pumasa ang age check mo. Maligayang pagdating!", verificationRejected: "Hindi pumasa ang age check mo. Paki-upload muli.",
    lockProofRequested: "Humingi ang admin ng member verification photo. Naka-pause ang account mo hangga't hindi mo ito naidadagdag.", lockProofApproved: "Naaprubahan ang member verification photo mo.", lockProofRejected: "Hindi naaprubahan ang member verification photo mo. Paki-upload muli."
  }
};
export const PUSH_MESSAGE_KEYS = Object.keys(MESSAGES["zh-Hant"]);

// Display names come from members; keep them short and on one line.
export function cleanName(value) {
  const name = String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
  return name || "Lockspace";
}

export function pushEventMessage(language, key, vars = {}) {
  const copy = MESSAGES[language] || MESSAGES["zh-Hant"];
  const template = copy[key] ?? MESSAGES["zh-Hant"][key];
  if (!template) throw new Error(`unknown-message:${key}`);
  const body = template.replaceAll("{name}", cleanName(vars.name)).replaceAll("{date}", String(vars.date || ""));
  return body;
}

// Off-list stored in memberPreferences/{uid}.pushOff: only known types, no repeats.
export function normalizePushOff(list) {
  return [...new Set((Array.isArray(list) ? list : []).filter(type => PUSH_EVENT_TYPES.includes(type)))];
}
