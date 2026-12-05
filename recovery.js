// Password recovery without email: a member keeps a random recovery code. Only its
// SHA-256 hash is stored (recoveryKeys/{uid}). A forgotten password is reset by
// filing passwordResets/{username} with the code and the new password; a GitHub
// Actions job (tools/password-resets) checks the code with a service account,
// sets the password and writes the outcome to passwordResetStatus/{statusId}.

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const RECOVERY_CODE_LENGTH = 24; // 120 random bits

function randomChars(alphabet, length, cryptoImpl = globalThis.crypto) {
  // Rejection sampling keeps every character equally likely.
  const out = [];
  const limit = 256 - (256 % alphabet.length);
  while (out.length < length) {
    const bytes = cryptoImpl.getRandomValues(new Uint8Array(length * 2));
    for (const byte of bytes) {
      if (byte < limit && out.length < length) out.push(alphabet[byte % alphabet.length]);
    }
  }
  return out.join("");
}

export function newRecoveryCode(cryptoImpl) {
  return randomChars(BASE32, RECOVERY_CODE_LENGTH, cryptoImpl);
}

// Shown as six groups of four, e.g. ABCD-EFGH-…
export function formatRecoveryCode(code) {
  return String(code).match(/.{1,4}/g)?.join("-") || "";
}

// Accept the code however it was copied: spaces, dashes, lower case.
export function normalizeRecoveryCode(input) {
  return String(input || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
}

export function isRecoveryCode(code) {
  return new RegExp(`^[A-Z2-7]{${RECOVERY_CODE_LENGTH}}$`).test(code);
}

export async function hashRecoveryCode(code, cryptoImpl = globalThis.crypto) {
  const digest = await cryptoImpl.subtle.digest("SHA-256", new TextEncoder().encode(normalizeRecoveryCode(code)));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

export function newStatusId(cryptoImpl) {
  return randomChars("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", 32, cryptoImpl);
}

export const RECOVERY_TEXT = {
  "zh-Hant": {
    changeMenu: "修改密碼", changeTitle: "修改密碼", currentPassword: "目前密碼", changeHelp: "新密碼至少 8 個字元，須包含 1 個英文大寫字母與 1 個特殊符號。按下後立即生效，其他裝置可能需要重新登入。", changeSubmit: "修改密碼", changing: "修改中…", changed: "密碼已修改，立即生效。下次登入請使用新密碼。", wrongCurrent: "目前密碼不正確。", samePassword: "新密碼不能和目前密碼相同。", changeFailed: "修改失敗，請檢查網路後再試一次。", tooMany: "嘗試次數太多，請稍後再試。",
    menu: "救援碼", title: "密碼救援碼", close: "關閉",
    intro: "Lockspace 不收集 email，忘記密碼時只能用救援碼重設。請把救援碼存在密碼管理器或安全的地方，不要分享給任何人。",
    none: "你還沒有救援碼。", has: "你已經設定救援碼。產生新的救援碼後，舊的會立即失效。",
    generate: "產生救援碼", regenerate: "產生新的救援碼", generating: "正在產生…",
    shown: "這是你的救援碼，只會顯示這一次：", copy: "複製", copied: "已複製", saveFailed: "無法儲存救援碼，請稍後再試。",
    reminder: "設定救援碼，忘記密碼時才能自己重設。", reminderButton: "設定救援碼",
    forgot: "忘記密碼？", resetTitle: "用救援碼重設密碼", account: "帳號", code: "救援碼", newPassword: "新密碼", confirmPassword: "確認新密碼",
    resetHelp: "新密碼至少 8 個字元，須包含 1 個英文大寫字母與 1 個特殊符號。送出後約 15 分鐘內生效，救援碼用過就會失效，請登入後再產生新的。",
    submit: "送出重設", sending: "正在送出…",
    badAccount: "請輸入正確的帳號。", badCode: "救援碼是 24 個英文字母與數字，請檢查是否輸入完整。", pwned: "這組密碼曾出現在其他網站的外洩資料中，請換一組只用在 Lockspace 的密碼。", badPassword: "新密碼須至少 8 個字元，包含一個英文大寫字母與一個特殊符號。", mismatch: "兩次輸入的新密碼不一致。",
    queued: "已送出。系統約每 15 分鐘處理一次，請保持此頁開啟，或稍後再回來查看。", busy: "這個帳號已有一筆重設要求在處理中，請 15 分鐘後再試。", sendFailed: "送出失敗，請檢查網路後再試。",
    done: "密碼已重設，請用新密碼登入。", invalid: "帳號或救援碼不正確，密碼沒有變更。", check: "檢查結果", checking: "正在檢查…", stillWaiting: "還在處理中，請稍後再查看。"
  },
  en: {
    changeMenu: "Change password", changeTitle: "Change password", currentPassword: "Current password", changeHelp: "The new password needs at least 8 characters, including 1 uppercase letter and 1 special character. It works as soon as you save it; other devices may need to sign in again.", changeSubmit: "Change password", changing: "Changing…", changed: "Password changed. It works right away; use it next time you sign in.", wrongCurrent: "The current password is wrong.", samePassword: "The new password must be different from the current one.", changeFailed: "Could not change the password. Check your connection and try again.", tooMany: "Too many attempts. Try again later.",
    menu: "Recovery code", title: "Password recovery code", close: "Close",
    intro: "Lockspace does not collect email, so a recovery code is the only way to reset a forgotten password. Keep it in a password manager or another safe place and never share it.",
    none: "You don't have a recovery code yet.", has: "You already have a recovery code. Creating a new one immediately cancels the old one.",
    generate: "Create recovery code", regenerate: "Create a new recovery code", generating: "Creating…",
    shown: "This is your recovery code. It is shown only once:", copy: "Copy", copied: "Copied", saveFailed: "Could not save the recovery code. Please try again later.",
    reminder: "Set a recovery code so you can reset a forgotten password yourself.", reminderButton: "Set recovery code",
    forgot: "Forgot password?", resetTitle: "Reset password with a recovery code", account: "Username", code: "Recovery code", newPassword: "New password", confirmPassword: "Confirm new password",
    resetHelp: "At least 8 characters, including one uppercase letter and one special character. The change takes effect within about 15 minutes. The recovery code then stops working, so create a new one after you sign in.",
    submit: "Reset password", sending: "Sending…",
    badAccount: "Enter a valid username.", badCode: "The recovery code has 24 letters and digits. Check that you entered all of it.", pwned: "This password has appeared in a data breach on another site. Choose a new one that you use only for Lockspace.", badPassword: "The new password needs at least 8 characters, including one uppercase letter and one special character.", mismatch: "The new passwords do not match.",
    queued: "Sent. Requests are processed about every 15 minutes. Keep this page open or check back later.", busy: "A reset for this username is already being processed. Try again in 15 minutes.", sendFailed: "Could not send. Check your connection and try again.",
    done: "Your password was reset. Sign in with the new password.", invalid: "The username or recovery code is incorrect. Your password was not changed.", check: "Check result", checking: "Checking…", stillWaiting: "Still processing. Check again a little later."
  },
  ja: {
    changeMenu: "パスワードを変更", changeTitle: "パスワードを変更", currentPassword: "現在のパスワード", changeHelp: "新しいパスワードは大文字 1 文字と特殊記号 1 文字を含む 8 文字以上です。保存するとすぐに有効になり、他の端末では再ログインが必要になる場合があります。", changeSubmit: "パスワードを変更", changing: "変更中…", changed: "パスワードを変更しました。すぐに有効です。次回から新しいパスワードでログインしてください。", wrongCurrent: "現在のパスワードが正しくありません。", samePassword: "新しいパスワードは現在のパスワードと異なるものにしてください。", changeFailed: "変更できませんでした。接続を確認してもう一度お試しください。", tooMany: "試行回数が多すぎます。しばらくしてからお試しください。",
    menu: "リカバリーコード", title: "パスワードのリカバリーコード", close: "閉じる",
    intro: "Lockspace はメールアドレスを集めないため、パスワードを忘れたときはリカバリーコードでのみ再設定できます。パスワード管理アプリなど安全な場所に保管し、誰にも共有しないでください。",
    none: "まだリカバリーコードがありません。", has: "リカバリーコードは設定済みです。新しいコードを作成すると古いコードはすぐに無効になります。",
    generate: "リカバリーコードを作成", regenerate: "新しいリカバリーコードを作成", generating: "作成中…",
    shown: "あなたのリカバリーコードです。表示は今回のみです：", copy: "コピー", copied: "コピーしました", saveFailed: "リカバリーコードを保存できませんでした。しばらくしてからお試しください。",
    reminder: "リカバリーコードを設定すると、パスワードを忘れても自分で再設定できます。", reminderButton: "リカバリーコードを設定",
    forgot: "パスワードを忘れた場合", resetTitle: "リカバリーコードでパスワードを再設定", account: "ユーザー名", code: "リカバリーコード", newPassword: "新しいパスワード", confirmPassword: "新しいパスワード（確認）",
    resetHelp: "8 文字以上で、英大文字と記号を各 1 つ以上含めてください。約 15 分以内に反映されます。使用したリカバリーコードは無効になるため、ログイン後に新しく作成してください。",
    submit: "再設定を送信", sending: "送信中…",
    badAccount: "正しいユーザー名を入力してください。", badCode: "リカバリーコードは英数字 24 文字です。すべて入力されているか確認してください。", pwned: "このパスワードは他のサイトの情報漏えいで流出したことがあります。Lockspace 専用の新しいパスワードを設定してください。", badPassword: "新しいパスワードは 8 文字以上で、英大文字と記号を含めてください。", mismatch: "新しいパスワードが一致しません。",
    queued: "送信しました。約 15 分ごとに処理されます。このページを開いたままにするか、後で確認してください。", busy: "このユーザー名の再設定はすでに処理中です。15 分後にもう一度お試しください。", sendFailed: "送信できませんでした。接続を確認して再度お試しください。",
    done: "パスワードを再設定しました。新しいパスワードでログインしてください。", invalid: "ユーザー名またはリカバリーコードが正しくありません。パスワードは変更されていません。", check: "結果を確認", checking: "確認中…", stillWaiting: "まだ処理中です。少し後でもう一度確認してください。"
  },
  ko: {
    changeMenu: "비밀번호 변경", changeTitle: "비밀번호 변경", currentPassword: "현재 비밀번호", changeHelp: "새 비밀번호는 대문자 1개와 특수문자 1개를 포함해 8자 이상이어야 합니다. 저장하면 바로 적용되며, 다른 기기에서는 다시 로그인해야 할 수 있습니다.", changeSubmit: "비밀번호 변경", changing: "변경 중…", changed: "비밀번호를 변경했습니다. 바로 적용되며 다음 로그인부터 새 비밀번호를 사용하세요.", wrongCurrent: "현재 비밀번호가 올바르지 않습니다.", samePassword: "새 비밀번호는 현재 비밀번호와 달라야 합니다.", changeFailed: "변경하지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.", tooMany: "시도 횟수가 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    menu: "복구 코드", title: "비밀번호 복구 코드", close: "닫기",
    intro: "Lockspace는 이메일을 수집하지 않으므로 비밀번호를 잊었을 때는 복구 코드로만 재설정할 수 있습니다. 비밀번호 관리자 등 안전한 곳에 보관하고 누구와도 공유하지 마세요.",
    none: "아직 복구 코드가 없습니다.", has: "복구 코드가 설정되어 있습니다. 새 코드를 만들면 기존 코드는 즉시 무효가 됩니다.",
    generate: "복구 코드 만들기", regenerate: "새 복구 코드 만들기", generating: "만드는 중…",
    shown: "복구 코드입니다. 이번 한 번만 표시됩니다:", copy: "복사", copied: "복사됨", saveFailed: "복구 코드를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    reminder: "복구 코드를 설정하면 비밀번호를 잊어도 직접 재설정할 수 있습니다.", reminderButton: "복구 코드 설정",
    forgot: "비밀번호를 잊으셨나요?", resetTitle: "복구 코드로 비밀번호 재설정", account: "아이디", code: "복구 코드", newPassword: "새 비밀번호", confirmPassword: "새 비밀번호 확인",
    resetHelp: "8자 이상이며 영문 대문자와 특수문자를 각각 1개 이상 포함해야 합니다. 약 15분 이내에 적용됩니다. 사용한 복구 코드는 무효가 되므로 로그인 후 새로 만들어 주세요.",
    submit: "재설정 요청", sending: "보내는 중…",
    badAccount: "올바른 아이디를 입력해 주세요.", badCode: "복구 코드는 영문과 숫자 24자입니다. 모두 입력했는지 확인해 주세요.", pwned: "이 비밀번호는 다른 사이트의 정보 유출에서 발견되었습니다. Lockspace에서만 쓰는 새 비밀번호를 정해 주세요.", badPassword: "새 비밀번호는 8자 이상이며 영문 대문자와 특수문자를 포함해야 합니다.", mismatch: "새 비밀번호가 일치하지 않습니다.",
    queued: "요청을 보냈습니다. 약 15분마다 처리됩니다. 이 페이지를 열어 두거나 나중에 다시 확인해 주세요.", busy: "이 아이디의 재설정 요청이 이미 처리 중입니다. 15분 후 다시 시도해 주세요.", sendFailed: "보내지 못했습니다. 연결을 확인하고 다시 시도해 주세요.",
    done: "비밀번호가 재설정되었습니다. 새 비밀번호로 로그인해 주세요.", invalid: "아이디 또는 복구 코드가 올바르지 않습니다. 비밀번호는 변경되지 않았습니다.", check: "결과 확인", checking: "확인 중…", stillWaiting: "아직 처리 중입니다. 잠시 후 다시 확인해 주세요."
  },
  vi: {
    changeMenu: "Đổi mật khẩu", changeTitle: "Đổi mật khẩu", currentPassword: "Mật khẩu hiện tại", changeHelp: "Mật khẩu mới cần ít nhất 8 ký tự, gồm 1 chữ in hoa và 1 ký tự đặc biệt. Mật khẩu có hiệu lực ngay khi lưu; các thiết bị khác có thể phải đăng nhập lại.", changeSubmit: "Đổi mật khẩu", changing: "Đang đổi…", changed: "Đã đổi mật khẩu và có hiệu lực ngay. Hãy dùng mật khẩu mới ở lần đăng nhập sau.", wrongCurrent: "Mật khẩu hiện tại không đúng.", samePassword: "Mật khẩu mới phải khác mật khẩu hiện tại.", changeFailed: "Không đổi được mật khẩu. Hãy kiểm tra kết nối rồi thử lại.", tooMany: "Thử quá nhiều lần. Hãy thử lại sau.",
    menu: "Mã khôi phục", title: "Mã khôi phục mật khẩu", close: "Đóng",
    intro: "Lockspace không thu thập email, nên mã khôi phục là cách duy nhất để đặt lại mật khẩu đã quên. Hãy lưu mã trong trình quản lý mật khẩu hoặc nơi an toàn và không chia sẻ với ai.",
    none: "Bạn chưa có mã khôi phục.", has: "Bạn đã có mã khôi phục. Tạo mã mới sẽ hủy mã cũ ngay lập tức.",
    generate: "Tạo mã khôi phục", regenerate: "Tạo mã khôi phục mới", generating: "Đang tạo…",
    shown: "Đây là mã khôi phục của bạn, chỉ hiển thị một lần:", copy: "Sao chép", copied: "Đã sao chép", saveFailed: "Không thể lưu mã khôi phục. Vui lòng thử lại sau.",
    reminder: "Đặt mã khôi phục để tự đặt lại mật khẩu khi quên.", reminderButton: "Đặt mã khôi phục",
    forgot: "Quên mật khẩu?", resetTitle: "Đặt lại mật khẩu bằng mã khôi phục", account: "Tên đăng nhập", code: "Mã khôi phục", newPassword: "Mật khẩu mới", confirmPassword: "Xác nhận mật khẩu mới",
    resetHelp: "Ít nhất 8 ký tự, gồm 1 chữ in hoa và 1 ký tự đặc biệt. Thay đổi có hiệu lực trong khoảng 15 phút. Mã khôi phục sau đó sẽ hết hiệu lực, hãy tạo mã mới sau khi đăng nhập.",
    submit: "Gửi yêu cầu", sending: "Đang gửi…",
    badAccount: "Nhập tên đăng nhập hợp lệ.", badCode: "Mã khôi phục gồm 24 chữ cái và chữ số. Hãy kiểm tra đã nhập đủ chưa.", pwned: "Mật khẩu này từng bị lộ trong một vụ rò rỉ dữ liệu ở trang khác. Hãy chọn mật khẩu mới chỉ dùng cho Lockspace.", badPassword: "Mật khẩu mới cần ít nhất 8 ký tự, gồm 1 chữ in hoa và 1 ký tự đặc biệt.", mismatch: "Hai mật khẩu mới không khớp.",
    queued: "Đã gửi. Yêu cầu được xử lý khoảng mỗi 15 phút. Hãy để trang này mở hoặc quay lại kiểm tra sau.", busy: "Tên đăng nhập này đang có yêu cầu đặt lại. Hãy thử lại sau 15 phút.", sendFailed: "Không thể gửi. Kiểm tra kết nối và thử lại.",
    done: "Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.", invalid: "Tên đăng nhập hoặc mã khôi phục không đúng. Mật khẩu chưa được thay đổi.", check: "Kiểm tra kết quả", checking: "Đang kiểm tra…", stillWaiting: "Vẫn đang xử lý. Hãy kiểm tra lại sau ít phút."
  },
  ms: {
    changeMenu: "Tukar kata laluan", changeTitle: "Tukar kata laluan", currentPassword: "Kata laluan semasa", changeHelp: "Kata laluan baharu perlu sekurang-kurangnya 8 aksara, termasuk 1 huruf besar dan 1 aksara khas. Ia berkuat kuasa sebaik sahaja disimpan; peranti lain mungkin perlu log masuk semula.", changeSubmit: "Tukar kata laluan", changing: "Sedang menukar…", changed: "Kata laluan telah ditukar dan berkuat kuasa serta-merta. Gunakannya apabila log masuk seterusnya.", wrongCurrent: "Kata laluan semasa salah.", samePassword: "Kata laluan baharu mesti berbeza daripada yang semasa.", changeFailed: "Kata laluan tidak dapat ditukar. Semak sambungan dan cuba lagi.", tooMany: "Terlalu banyak percubaan. Cuba lagi kemudian.",
    menu: "Kod pemulihan", title: "Kod pemulihan kata laluan", close: "Tutup",
    intro: "Lockspace tidak mengumpul e-mel, jadi kod pemulihan ialah satu-satunya cara untuk menetapkan semula kata laluan yang dilupakan. Simpan dalam pengurus kata laluan atau tempat selamat dan jangan kongsi dengan sesiapa.",
    none: "Anda belum mempunyai kod pemulihan.", has: "Anda sudah mempunyai kod pemulihan. Kod baharu akan membatalkan kod lama serta-merta.",
    generate: "Cipta kod pemulihan", regenerate: "Cipta kod pemulihan baharu", generating: "Mencipta…",
    shown: "Ini kod pemulihan anda. Ia dipaparkan sekali sahaja:", copy: "Salin", copied: "Disalin", saveFailed: "Kod pemulihan tidak dapat disimpan. Sila cuba lagi nanti.",
    reminder: "Tetapkan kod pemulihan supaya anda boleh menetapkan semula kata laluan sendiri.", reminderButton: "Tetapkan kod pemulihan",
    forgot: "Lupa kata laluan?", resetTitle: "Tetapkan semula kata laluan dengan kod pemulihan", account: "Nama pengguna", code: "Kod pemulihan", newPassword: "Kata laluan baharu", confirmPassword: "Sahkan kata laluan baharu",
    resetHelp: "Sekurang-kurangnya 8 aksara, termasuk 1 huruf besar dan 1 aksara khas. Perubahan berkuat kuasa dalam kira-kira 15 minit. Kod pemulihan kemudian tidak lagi sah, jadi cipta yang baharu selepas log masuk.",
    submit: "Hantar permintaan", sending: "Menghantar…",
    badAccount: "Masukkan nama pengguna yang sah.", badCode: "Kod pemulihan mempunyai 24 huruf dan digit. Semak sama ada anda memasukkan semuanya.", pwned: "Kata laluan ini pernah terdedah dalam kebocoran data di laman lain. Pilih kata laluan baharu yang anda gunakan untuk Lockspace sahaja.", badPassword: "Kata laluan baharu perlu sekurang-kurangnya 8 aksara, termasuk 1 huruf besar dan 1 aksara khas.", mismatch: "Kata laluan baharu tidak sepadan.",
    queued: "Dihantar. Permintaan diproses lebih kurang setiap 15 minit. Biarkan halaman ini terbuka atau semak semula kemudian.", busy: "Permintaan untuk nama pengguna ini sedang diproses. Cuba lagi selepas 15 minit.", sendFailed: "Tidak dapat dihantar. Semak sambungan dan cuba lagi.",
    done: "Kata laluan telah ditetapkan semula. Log masuk dengan kata laluan baharu.", invalid: "Nama pengguna atau kod pemulihan salah. Kata laluan tidak diubah.", check: "Semak keputusan", checking: "Menyemak…", stillWaiting: "Masih diproses. Semak semula sebentar lagi."
  },
  fil: {
    changeMenu: "Palitan ang password", changeTitle: "Palitan ang password", currentPassword: "Kasalukuyang password", changeHelp: "Kailangang hindi bababa sa 8 character ang bagong password, may 1 malaking letra at 1 special character. Gagana ito agad pagka-save; maaaring kailangang mag-sign in ulit sa ibang device.", changeSubmit: "Palitan ang password", changing: "Pinapalitan…", changed: "Napalitan na ang password at gagana agad. Gamitin ito sa susunod na pag-sign in.", wrongCurrent: "Mali ang kasalukuyang password.", samePassword: "Dapat iba ang bagong password sa kasalukuyan.", changeFailed: "Hindi napalitan ang password. Tingnan ang koneksyon at subukan ulit.", tooMany: "Masyadong maraming subok. Subukan ulit mamaya.",
    menu: "Recovery code", title: "Recovery code ng password", close: "Isara",
    intro: "Hindi nangongolekta ng email ang Lockspace, kaya recovery code lang ang paraan para i-reset ang nakalimutang password. Itago ito sa password manager o ibang ligtas na lugar at huwag ibahagi kaninuman.",
    none: "Wala ka pang recovery code.", has: "May recovery code ka na. Kapag gumawa ka ng bago, agad na mawawalan ng bisa ang luma.",
    generate: "Gumawa ng recovery code", regenerate: "Gumawa ng bagong recovery code", generating: "Gumagawa…",
    shown: "Ito ang iyong recovery code. Isang beses lang ito ipapakita:", copy: "Kopyahin", copied: "Nakopya na", saveFailed: "Hindi ma-save ang recovery code. Pakisubukan muli mamaya.",
    reminder: "Mag-set ng recovery code para ikaw mismo ang makapag-reset ng nakalimutang password.", reminderButton: "Mag-set ng recovery code",
    forgot: "Nakalimutan ang password?", resetTitle: "I-reset ang password gamit ang recovery code", account: "Username", code: "Recovery code", newPassword: "Bagong password", confirmPassword: "Kumpirmahin ang bagong password",
    resetHelp: "Hindi bababa sa 8 character, may 1 malaking titik at 1 special character. Magkakabisa ito sa loob ng mga 15 minuto. Mawawalan na ng bisa ang recovery code, kaya gumawa ng bago pagka-sign in.",
    submit: "Ipadala ang reset", sending: "Ipinapadala…",
    badAccount: "Maglagay ng tamang username.", badCode: "May 24 na titik at numero ang recovery code. Tiyaking buo ang inilagay mo.", pwned: "Lumabas na ang password na ito sa isang data breach sa ibang site. Pumili ng bagong password na para lang sa Lockspace.", badPassword: "Kailangang hindi bababa sa 8 character ang bagong password, may 1 malaking titik at 1 special character.", mismatch: "Hindi magkatugma ang mga bagong password.",
    queued: "Naipadala na. Pinoproseso ang mga request mga bawat 15 minuto. Panatilihing bukas ang page na ito o bumalik mamaya.", busy: "May pinoprosesong reset na para sa username na ito. Subukang muli pagkalipas ng 15 minuto.", sendFailed: "Hindi naipadala. Suriin ang koneksyon at subukang muli.",
    done: "Na-reset na ang password. Mag-sign in gamit ang bagong password.", invalid: "Mali ang username o recovery code. Hindi binago ang password.", check: "Tingnan ang resulta", checking: "Tinitingnan…", stillWaiting: "Pinoproseso pa. Tingnan muli mamaya."
  }
};

export function recoveryText(language, key) {
  return (RECOVERY_TEXT[language] || RECOVERY_TEXT.en)[key] ?? RECOVERY_TEXT["zh-Hant"][key];
}
