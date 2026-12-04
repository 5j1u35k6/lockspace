// One-time consent prompt (v6.6.0). Members who registered before the explicit special-category
// consent existed (v6.5.0, PDPA Article 6) are asked once to give it. Agreeing records
// members/{uid}.profile.consentPolicy; not agreeing leaves the choice to delete the account.
export const POLICY_VERSION = "2026-12-04";

export function needsConsent(member) {
  return Boolean(member?.profile) && member.profile.consentPolicy !== POLICY_VERSION;
}

export const CONSENT_COPY = {
  "zh-Hant": { title: "請確認個人資料同意", body: "依個資法第 6 條，身體資料、貞操鎖配戴資料與驗證照片屬於特種個人資料，需要你明確同意才能繼續使用。如果不同意，可以刪除帳號，平台會移除這些資料。",
    check: "我明確同意 Lockspace 蒐集、處理及利用我主動提供的身體資料、貞操鎖配戴資料與驗證照片；我了解這些屬於與性生活相關的特種個人資料，只會用於隱私權政策所列目的，我可以隨時刪除帳號撤回同意。",
    agree: "同意並繼續", remove: "不同意，刪除帳號", policy: "閱讀隱私權政策", saving: "正在儲存…", failed: "儲存失敗，請檢查網路後再試一次。", tick: "請先勾選同意。" },
  en: { title: "Please confirm your data consent", body: "Under Taiwan's data protection law, body details, chastity-device details and verification photos are special-category data, so we need your explicit consent to continue. If you don't agree, you can delete your account and we will remove this data.",
    check: "I explicitly consent to Lockspace collecting, processing and using the body details, chastity-device details and verification photos I provide. I understand this is special-category data about my sex life, used only for the purposes in the privacy policy, and that I can withdraw consent at any time by deleting my account.",
    agree: "Agree and continue", remove: "I don't agree – delete my account", policy: "Read the privacy policy", saving: "Saving…", failed: "Couldn't save. Check your connection and try again.", tick: "Please tick the box first." },
  ja: { title: "個人情報の同意を確認してください", body: "台湾の個人情報保護法により、身体情報、貞操具の装着情報、認証写真は特別な個人情報にあたるため、続けるには明示的な同意が必要です。同意しない場合はアカウントを削除でき、これらのデータは削除されます。",
    check: "私が提供する身体情報、貞操具の装着情報、認証写真を Lockspace が収集・処理・利用することに明示的に同意します。これらは性生活に関する特別な個人情報であり、プライバシーポリシーに記載された目的にのみ使われること、アカウント削除によりいつでも同意を撤回できることを理解しています。",
    agree: "同意して続ける", remove: "同意しない（アカウントを削除）", policy: "プライバシーポリシーを読む", saving: "保存中…", failed: "保存できませんでした。接続を確認してもう一度お試しください。", tick: "先にチェックを入れてください。" },
  ko: { title: "개인정보 동의를 확인해 주세요", body: "대만 개인정보보호법에 따라 신체 정보, 정조대 착용 정보, 인증 사진은 민감한 개인정보이므로 계속 이용하려면 명시적인 동의가 필요합니다. 동의하지 않으면 계정을 삭제할 수 있으며 이 데이터는 삭제됩니다.",
    check: "제가 제공하는 신체 정보, 정조대 착용 정보, 인증 사진을 Lockspace가 수집·처리·이용하는 것에 명시적으로 동의합니다. 이는 성생활과 관련된 민감한 개인정보이며 개인정보 처리방침에 적힌 목적으로만 사용되고, 계정을 삭제해 언제든지 동의를 철회할 수 있음을 이해합니다.",
    agree: "동의하고 계속", remove: "동의하지 않음 – 계정 삭제", policy: "개인정보 처리방침 읽기", saving: "저장 중…", failed: "저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.", tick: "먼저 체크해 주세요." },
  vi: { title: "Vui lòng xác nhận đồng ý dữ liệu", body: "Theo luật bảo vệ dữ liệu của Đài Loan, thông tin cơ thể, thông tin đeo khóa và ảnh xác minh là dữ liệu nhạy cảm, nên cần bạn đồng ý rõ ràng để tiếp tục. Nếu không đồng ý, bạn có thể xóa tài khoản và chúng tôi sẽ xóa dữ liệu này.",
    check: "Tôi đồng ý rõ ràng để Lockspace thu thập, xử lý và sử dụng thông tin cơ thể, thông tin đeo khóa trinh tiết và ảnh xác minh mà tôi cung cấp. Tôi hiểu đây là dữ liệu nhạy cảm liên quan đến đời sống tình dục, chỉ được dùng cho các mục đích trong chính sách quyền riêng tư, và tôi có thể rút lại sự đồng ý bất cứ lúc nào bằng cách xóa tài khoản.",
    agree: "Đồng ý và tiếp tục", remove: "Không đồng ý – xóa tài khoản", policy: "Đọc chính sách quyền riêng tư", saving: "Đang lưu…", failed: "Không lưu được. Hãy kiểm tra kết nối và thử lại.", tick: "Vui lòng đánh dấu trước." },
  ms: { title: "Sila sahkan persetujuan data", body: "Di bawah undang-undang perlindungan data Taiwan, butiran badan, butiran peranti kesucian dan foto pengesahan ialah data sensitif, jadi kami perlukan persetujuan nyata anda untuk meneruskan. Jika tidak bersetuju, anda boleh memadam akaun dan data ini akan dibuang.",
    check: "Saya memberi persetujuan nyata kepada Lockspace untuk mengumpul, memproses dan menggunakan butiran badan, butiran peranti kesucian dan foto pengesahan yang saya berikan. Saya faham ini data sensitif berkaitan kehidupan seks saya, hanya digunakan untuk tujuan dalam dasar privasi, dan saya boleh menarik balik persetujuan pada bila-bila masa dengan memadam akaun.",
    agree: "Setuju dan teruskan", remove: "Tidak setuju – padam akaun", policy: "Baca dasar privasi", saving: "Menyimpan…", failed: "Gagal menyimpan. Semak sambungan dan cuba lagi.", tick: "Sila tandakan kotak dahulu." },
  fil: { title: "Pakikumpirma ang pahintulot sa datos", body: "Ayon sa batas ng Taiwan sa proteksyon ng datos, sensitibong datos ang mga detalye ng katawan, detalye ng chastity device at mga larawan ng beripikasyon, kaya kailangan namin ang malinaw mong pahintulot para magpatuloy. Kung hindi ka sang-ayon, puwede mong burahin ang account at aalisin namin ang datos na ito.",
    check: "Malinaw akong pumapayag na kolektahin, iproseso at gamitin ng Lockspace ang mga detalye ng katawan, detalye ng chastity device at mga larawan ng beripikasyon na ibinibigay ko. Nauunawaan kong sensitibong datos ito tungkol sa aking sekswal na buhay, gagamitin lang para sa mga layunin sa privacy policy, at maaari kong bawiin ang pahintulot anumang oras sa pagbura ng aking account.",
    agree: "Sumang-ayon at magpatuloy", remove: "Hindi sang-ayon – burahin ang account", policy: "Basahin ang privacy policy", saving: "Sine-save…", failed: "Hindi na-save. Tingnan ang koneksyon at subukang muli.", tick: "Pakilagyan muna ng tsek." }
};

export function consentCopy(language) {
  return CONSENT_COPY[language] || CONSENT_COPY.en;
}
