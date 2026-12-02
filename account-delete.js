// Members delete their own account from 我的帳號 → 刪除帳號.
// The app removes the member's content while still signed in, then (in one batch)
// marks members/{uid} deactivated with deactivation.method "self-delete" and files
// accountDeletions/{uid}. The password-resets.yml job (tools/password-resets/
// account-deletions.mjs) then removes the login, frees the name and keeps a
// short history in deletedAccounts/{uid}, the same as an admin's 永久刪除.

export const SELF_DELETE_METHOD = "self-delete";

// The two documents written together; firestore.rules accepts exactly these shapes.
export function selfDeletionRecords({ uid, username, reason = "", at = new Date().toISOString() }) {
  const name = String(username || "");
  return {
    member: {
      username: name, deleted: true, deletedAt: at,
      deactivation: { method: SELF_DELETE_METHOD, byUid: uid, byName: name, reason: String(reason).trim().slice(0, 300), at }
    },
    request: { username: name, requestedBy: uid }
  };
}

// The typed account name must match the signed-in account (case and spaces ignored).
export function confirmsAccount(typed, username) {
  const clean = value => String(value || "").trim().toLowerCase();
  return clean(typed) !== "" && clean(typed) === clean(username);
}

export const ACCOUNT_DELETE_TEXT = {
  "zh-Hant": {
    menu: "刪除帳號", title: "刪除我的帳號", close: "關閉",
    intro: "刪除後，你的驗證照片、投票、任務、連續紀錄、徽章、邀請與持鑰關係都會刪除，帳號名稱會在約 5 分鐘內釋出給別人註冊。這個動作無法復原。",
    account: "請輸入你的帳號名稱確認", password: "目前密碼", reason: "想告訴我們刪除的原因嗎？（可留白）",
    submit: "永久刪除我的帳號", working: "正在刪除…",
    badAccount: "帳號名稱不一致，帳號沒有刪除。", badPassword: "密碼不正確，帳號沒有刪除。", failed: "帳號刪除未完成，請檢查網路後再試。",
    adminBlocked: "管理員帳號不能自行刪除，請先請另一位管理員移除你的管理員權限。",
    done: "帳號已刪除，約 5 分鐘內完成清除。謝謝你使用 Lockspace。"
  },
  en: {
    menu: "Delete account", title: "Delete my account", close: "Close",
    intro: "Your verification photos, votes, tasks, streaks, badge, invites and keyholder links will be deleted, and your username will be freed for others within about 5 minutes. This cannot be undone.",
    account: "Type your username to confirm", password: "Current password", reason: "Want to tell us why you're leaving? (optional)",
    submit: "Delete my account for good", working: "Deleting…",
    badAccount: "The username doesn't match. Your account was not deleted.", badPassword: "Wrong password. Your account was not deleted.", failed: "The account could not be deleted. Check your connection and try again.",
    adminBlocked: "Admin accounts can't delete themselves. Ask another admin to remove your admin role first.",
    done: "Your account has been deleted and will be fully removed within about 5 minutes. Thank you for using Lockspace."
  },
  ja: {
    menu: "アカウント削除", title: "アカウントを削除", close: "閉じる",
    intro: "認証写真、投票、タスク、連続記録、バッジ、招待、キーホルダーとの連携がすべて削除され、ユーザー名は約5分以内にほかの人が登録できるようになります。元に戻すことはできません。",
    account: "確認のためユーザー名を入力してください", password: "現在のパスワード", reason: "削除の理由があれば教えてください（任意）",
    submit: "アカウントを完全に削除", working: "削除しています…",
    badAccount: "ユーザー名が一致しません。アカウントは削除されていません。", badPassword: "パスワードが正しくありません。アカウントは削除されていません。", failed: "アカウントを削除できませんでした。接続を確認してもう一度お試しください。",
    adminBlocked: "管理者アカウントは自分で削除できません。先にほかの管理者に管理者権限を外してもらってください。",
    done: "アカウントを削除しました。約5分以内に完全に消去されます。Lockspace をご利用いただきありがとうございました。"
  },
  ko: {
    menu: "계정 삭제", title: "내 계정 삭제", close: "닫기",
    intro: "인증 사진, 투표, 과제, 연속 기록, 배지, 초대, 키홀더 연결이 모두 삭제되고, 사용자 이름은 약 5분 안에 다른 사람이 가입할 수 있게 됩니다. 되돌릴 수 없습니다.",
    account: "확인을 위해 사용자 이름을 입력하세요", password: "현재 비밀번호", reason: "삭제 이유를 알려 주시겠어요? (선택)",
    submit: "계정 영구 삭제", working: "삭제하는 중…",
    badAccount: "사용자 이름이 일치하지 않습니다. 계정은 삭제되지 않았습니다.", badPassword: "비밀번호가 올바르지 않습니다. 계정은 삭제되지 않았습니다.", failed: "계정을 삭제하지 못했습니다. 연결을 확인한 뒤 다시 시도하세요.",
    adminBlocked: "관리자 계정은 직접 삭제할 수 없습니다. 먼저 다른 관리자에게 관리자 권한 해제를 요청하세요.",
    done: "계정이 삭제되었습니다. 약 5분 안에 완전히 지워집니다. Lockspace를 이용해 주셔서 감사합니다."
  },
  vi: {
    menu: "Xóa tài khoản", title: "Xóa tài khoản của tôi", close: "Đóng",
    intro: "Ảnh xác minh, lượt bình chọn, nhiệm vụ, chuỗi ngày, huy hiệu, lời mời và liên kết người giữ chìa của bạn sẽ bị xóa, và tên đăng nhập sẽ được giải phóng cho người khác trong khoảng 5 phút. Không thể hoàn tác.",
    account: "Nhập tên đăng nhập của bạn để xác nhận", password: "Mật khẩu hiện tại", reason: "Bạn có muốn cho chúng tôi biết lý do? (không bắt buộc)",
    submit: "Xóa vĩnh viễn tài khoản", working: "Đang xóa…",
    badAccount: "Tên đăng nhập không khớp. Tài khoản chưa bị xóa.", badPassword: "Sai mật khẩu. Tài khoản chưa bị xóa.", failed: "Không thể xóa tài khoản. Hãy kiểm tra kết nối và thử lại.",
    adminBlocked: "Tài khoản quản trị không thể tự xóa. Hãy nhờ một quản trị viên khác gỡ quyền quản trị của bạn trước.",
    done: "Tài khoản đã được xóa và sẽ được xóa hoàn toàn trong khoảng 5 phút. Cảm ơn bạn đã dùng Lockspace."
  },
  ms: {
    menu: "Padam akaun", title: "Padam akaun saya", close: "Tutup",
    intro: "Foto pengesahan, undian, tugasan, rekod berturut-turut, lencana, jemputan dan pautan pemegang kunci anda akan dipadam, dan nama pengguna anda akan dibebaskan untuk orang lain dalam kira-kira 5 minit. Ini tidak boleh dibatalkan.",
    account: "Taip nama pengguna anda untuk mengesahkan", password: "Kata laluan semasa", reason: "Mahu beritahu kami sebabnya? (pilihan)",
    submit: "Padam akaun saya selama-lamanya", working: "Sedang memadam…",
    badAccount: "Nama pengguna tidak sepadan. Akaun anda tidak dipadam.", badPassword: "Kata laluan salah. Akaun anda tidak dipadam.", failed: "Akaun tidak dapat dipadam. Semak sambungan dan cuba lagi.",
    adminBlocked: "Akaun pentadbir tidak boleh memadam dirinya sendiri. Minta pentadbir lain membuang peranan pentadbir anda dahulu.",
    done: "Akaun anda telah dipadam dan akan dibuang sepenuhnya dalam kira-kira 5 minit. Terima kasih kerana menggunakan Lockspace."
  },
  fil: {
    menu: "Burahin ang account", title: "Burahin ang aking account", close: "Isara",
    intro: "Mabubura ang iyong mga verification photo, boto, task, streak, badge, imbitasyon at keyholder link, at magagamit na ng iba ang iyong username sa loob ng mga 5 minuto. Hindi na ito maibabalik.",
    account: "I-type ang iyong username para kumpirmahin", password: "Kasalukuyang password", reason: "Gusto mo bang sabihin kung bakit ka aalis? (opsyonal)",
    submit: "Permanenteng burahin ang account ko", working: "Binubura…",
    badAccount: "Hindi tugma ang username. Hindi nabura ang iyong account.", badPassword: "Mali ang password. Hindi nabura ang iyong account.", failed: "Hindi nabura ang account. Suriin ang koneksyon at subukang muli.",
    adminBlocked: "Hindi kayang burahin ng admin account ang sarili nito. Hilingin muna sa ibang admin na alisin ang iyong admin role.",
    done: "Nabura na ang iyong account at tuluyang aalisin sa loob ng mga 5 minuto. Salamat sa paggamit ng Lockspace."
  }
};

export function accountDeleteText(language, key) {
  return (ACCOUNT_DELETE_TEXT[language] || ACCOUNT_DELETE_TEXT.en)[key] ?? ACCOUNT_DELETE_TEXT["zh-Hant"][key];
}
