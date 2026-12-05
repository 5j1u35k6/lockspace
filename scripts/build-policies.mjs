// Builds the policy pages (privacy, terms, refund, cookies) from one source, in Traditional
// Chinese with English translations written into locales/en.json → policies[page].
// Other languages fall back to English on these pages (i18n-runtime.js initPolicyI18n).
// Edit the text below, then run:
//   node scripts/build-policies.mjs && node scripts/stamp-translations.mjs
// Each entry is [kind, zh, en, extra]. kind: h1 h2 h3 p muted notice warning li link (li with a link; extra = href).
// Keep links in their own `link` entry: the translator swaps whole text blocks, so a link inside a
// paragraph would lose the paragraph's translation.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Operator details shown on every policy. Fill in OPERATOR_EMAIL once the owner provides it.
export const OPERATOR = { zh: 'LockSpace營運團隊(TW)', en: 'LockSpace營運團隊(TW) (the LockSpace operations team, Taiwan)' };
export const OPERATOR_EMAIL = ''; // Owner chose not to publish an email (2026-12-04).
export const EFFECTIVE = { zh: '生效日期：2026 年 12 月 4 日', en: 'Effective: 4 December 2026' };

const contact = [
  ['li', `營運者：${OPERATOR.zh}。`, `Operator: ${OPERATOR.en}.`],
  ...(OPERATOR_EMAIL ? [['li', `電子郵件：${OPERATOR_EMAIL}`, `Email: ${OPERATOR_EMAIL}`]] : []),
  ['li', '聯絡方式：登入後使用「問題回饋」，或私訊官方 X 帳號 @LockspaceTW。', 'Contact: use Feedback after signing in, or send a direct message to our official X account @LockspaceTW.'],
  ['link', '前往問題回饋', 'Go to Feedback', 'feedback.html'],
  ['link', '官方 X：@LockspaceTW', 'Official X: @LockspaceTW', 'https://x.com/LockspaceTW']
];
const related = [
  ['h2', '相關政策', 'Related policies'],
  ['link', '服務條款與社群規範', 'Terms of Service and Community Rules', 'terms.html'],
  ['link', '隱私權政策', 'Privacy Policy', 'privacy.html'],
  ['link', 'Cookie 與本機儲存政策', 'Cookie and Local Storage Policy', 'cookies.html'],
  ['link', '退款政策', 'Refund Policy', 'refund.html']
];
const back = ['回到平台', 'Back to Lockspace'];

export const POLICIES = {
  'privacy.html': [
    ['h1', '隱私權政策', 'Privacy Policy'],
    ['muted', EFFECTIVE.zh, EFFECTIVE.en],
    ['notice', '本政策依台灣《個人資料保護法》的告知事項撰寫，說明 Lockspace 如何蒐集、處理、利用、顯示與保存你的資料。平台資料非常私密，請在提供前完整閱讀。', 'This policy follows the notice requirements of Taiwan\'s Personal Data Protection Act and explains how Lockspace collects, processes, uses, shows and keeps your data. Data on this platform is very private, so please read it in full before you provide anything.'],
    ['h2', '一、營運者與聯絡方式', '1. Who we are and how to reach us', { id: 'operator' }],
    ...contact,
    ['p', '本平台僅供年滿 18 歲者使用。', 'Lockspace is for people aged 18 or over only.'],

    ['h2', '二、我們蒐集的資料', '2. Data we collect'],
    ['h3', '帳號與登入', 'Account and sign-in'],
    ['li', '帳號名稱與密碼。密碼由 Firebase Authentication 加密保存，平台看不到原始密碼。', 'Your account name and password. The password is stored encrypted by Firebase Authentication; we never see it.'],
    ['li', 'Firebase Authentication 為登入安全處理的 IP 位址、裝置與瀏覽器資訊。', 'The IP address, device and browser details Firebase Authentication processes to keep sign-in secure.'],
    ['li', '設定新密碼時，瀏覽器會把密碼雜湊值的前 5 個字元送到 Have I Been Pwned（api.pwnedpasswords.com），檢查這組密碼是否曾在外洩事件中出現。密碼本身與完整雜湊值不會送出，平台也不保存檢查結果。', 'When you set a new password, your browser sends the first 5 characters of the password\'s hash to Have I Been Pwned (api.pwnedpasswords.com) to check whether it has appeared in a data breach. The password and the full hash are never sent, and we do not keep the result.'],
    ['li', '救援碼：只保存無法還原的雜湊值，用於忘記密碼時重設。', 'Recovery code: only a one-way hash is kept, used to reset a forgotten password.'],
    ['h3', '成年查驗與配戴證明', 'Age check and wearing proof'],
    ['li', '生日與查驗結果。生日私人保存，其他會員看不到。', 'Your date of birth and the check result. Your date of birth is private and other members cannot see it.'],
    ['li', '證件生日照片：只有管理員能看，查驗完成（通過或退回）後立即刪除，只保留結果。', 'ID photo showing your date of birth: only admins can see it, and it is deleted as soon as it is reviewed (approved or rejected). Only the result is kept.'],
    ['li', '配戴證明照片（含手寫日期紙條）：只有管理員能看，審核完成後立即刪除，只保留結果與日期。', 'Wearing-proof photo (with a handwritten date note): only admins can see it, and it is deleted as soon as it is reviewed. Only the result and date are kept.'],
    ['h3', '會員檔案', 'Member profile'],
    ['li', '公開顯示名稱、身高、體重、膚色與身材。', 'Public display name, height, weight, skin tone and body type.'],
    ['li', '貞操鎖資料：類型、品牌、型號、顏色、尺寸、未配戴長度與周長、合身與包皮狀態、鎖定方式、配戴頻率、經驗、持鑰狀態、上鎖與預計開鎖日期及公開備註。', 'Chastity-device details: type, brand, model, colour, size, flaccid length and girth, fit and foreskin status, locking method, how often you wear it, experience, keyholder status, lock and planned unlock dates, and your public note.'],
    ['notice', '身體與配戴資料及驗證照片屬於與性生活相關的資料，依個資法第 6 條是特種個人資料。平台只在你註冊時以勾選方式明確同意後才蒐集，並只用於本政策所列目的。你可以隨時撤回同意，方法是刪除帳號。', 'Body and wearing details and verification photos relate to your sex life, which is special-category data under Article 6 of the Act. We only collect it after you give explicit consent with a checkbox at sign-up, and only use it for the purposes in this policy. You can withdraw consent at any time by deleting your account.'],
    ['h3', '使用平台時產生的資料', 'Data created while you use Lockspace'],
    ['li', '每日任務、任務驗證照片與縮圖、提交時間、會員間的驗證投票、檢舉、任務點子、問題回饋與管理員回覆。', 'Daily tasks, verification photos and thumbnails, submission times, verification votes between members, reports, task ideas, feedback and admin replies.'],
    ['li', '持鑰者功能：持鑰者帳號資料、邀請碼、配對關係與持鑰者指派的任務。', 'Keyholder features: keyholder account details, invite codes, who is linked to whom and tasks a keyholder assigns.'],
    ['li', '連續紀錄與公開徽章：連續天數與日期。你開啟徽章分享後，拿到連結的人（包括未登入者）可看到天數與狀態。', 'Streaks and public badge: streak length and dates. If you turn on badge sharing, anyone with the link (even signed out) can see the count and status.'],
    ['li', '邀請好友：邀請碼與邀請關係紀錄。', 'Invite a friend: invite codes and who invited whom.'],
    ['li', '推播通知：裝置的推播訂閱網址與金鑰、通知語言、提醒時間，以及你關閉的通知類型。', 'Push notifications: your device\'s push subscription address and keys, notification language, reminder time and the types you switched off.'],
    ['li', '錯誤紀錄：程式錯誤訊息、頁面、瀏覽器版本與 App 版本，用來修正問題，14 天後自動刪除。', 'Error reports: script error messages, page, browser and app version, used to fix problems and deleted automatically after 14 days.'],
    ['li', '裝置上的必要設定，例如登入狀態與語言。平台不使用廣告或分析追蹤，詳見 Cookie 與本機儲存政策。', 'Settings stored on your device, such as sign-in state and language. We use no advertising or analytics tracking; see the Cookie and Local Storage Policy.'],

    ['h2', '三、蒐集目的', '3. Why we collect it'],
    ['p', '個資法特定目的：〇六九 契約、類似契約或其他法律關係事務；〇九〇 消費者、客戶管理與服務；一三五 資（通）訊服務；一三六 資（通）訊與資料庫管理；一五七 調查、統計與研究分析（只做匿名彙整統計）。', 'Specified purposes under the Act: 069 contract and similar relationships; 090 customer management and service; 135 information and communication services; 136 information and database management; 157 surveys, statistics and research (anonymous totals only).'],
    ['li', '建立與保護帳號，確認你已年滿 18 歲並實際配戴。', 'To create and protect your account and confirm that you are 18 or over and actually wear a device.'],
    ['li', '提供每日任務、會員檔案、驗證動態、投票、持鑰者、連續紀錄、徽章與推播提醒。', 'To provide daily tasks, profiles, the verification feed, voting, keyholders, streaks, badges and push reminders.'],
    ['li', '處理檢舉、申訴、問題回饋與違規處分，維護平台安全。', 'To handle reports, appeals, feedback and rule enforcement, and keep the platform safe.'],
    ['li', '以匿名彙整方式顯示社群統計，例如昨天完成驗證的數量。', 'To show anonymous community totals, such as how many verifications were completed yesterday.'],
    ['li', '履行法律義務。', 'To meet legal obligations.'],
    ['p', '平台不販售個人資料，不用於廣告，也不做跨網站追蹤。', 'We do not sell personal data, use it for advertising or track you across other sites.'],

    ['h2', '四、利用期間、地區、對象與方式', '4. When, where, by whom and how data is used'],
    ['li', '期間：帳號存續期間；刪除帳號後依第六節處理。', 'Period: while your account exists; after deletion, as described in section 6.'],
    ['li', '地區：資料存放於 Google Firebase（Cloud Firestore 與 Firebase Authentication），可能在台灣以外的地區處理，包括美國。', 'Location: data is stored with Google Firebase (Cloud Firestore and Firebase Authentication) and may be processed outside Taiwan, including in the United States.'],
    ['li', '對象：你本人、已通過查驗的會員（只限標示公開的資料與驗證照片）、你配對的持鑰者、管理員，以及受託處理資料的 Google Firebase、推播服務（Google、Apple、Mozilla 等，只收到通知內容）與執行排程工作的 GitHub Actions。', 'Recipients: you; approved members (public profile fields and verification photos only); your linked keyholder; admins; and the processors Google Firebase, push services (such as Google, Apple and Mozilla, which only receive the notification) and GitHub Actions, which runs scheduled jobs.'],
    ['li', '方式：以電子方式蒐集、儲存、顯示與傳輸，並受 Firestore 存取規則保護。', 'Method: collected, stored, shown and sent electronically, protected by Firestore access rules.'],

    ['h2', '五、誰看得到你的資料', '5. Who can see your data'],
    ['li', '已通過查驗的會員：公開會員資料、任務驗證照片、顯示名稱、提交時間與彙整後的投票結果。', 'Approved members: public profile fields, verification photos, display name, submission times and combined vote results.'],
    ['li', '你配對的持鑰者：你的每日提交與指派任務。', 'Your linked keyholder: your daily submissions and assigned tasks.'],
    ['li', '未登入者：只有你主動分享的徽章連結（天數與狀態），以及匿名社群統計。', 'Signed-out visitors: only a badge link you chose to share (count and status) and anonymous community totals.'],
    ['li', '只有管理員：生日、證件照、配戴證明照、檢舉內容、問題回饋與錯誤紀錄。', 'Admins only: date of birth, ID photo, wearing proof, reports, feedback and error reports.'],
    ['warning', '請勿在照片、回饋或任務點子中放入姓名、完整證號、住址、聯絡方式或其他可識別身分的資料。', 'Do not include names, full ID numbers, addresses, contact details or anything else that identifies a person in photos, feedback or task ideas.'],

    ['h2', '六、保存與刪除', '6. Keeping and deleting data', { id: 'delete' }],
    ['li', '證件照與配戴證明照：審核完成後立即刪除。', 'ID and wearing-proof photos: deleted as soon as they are reviewed.'],
    ['li', '錯誤紀錄：14 天後自動刪除。', 'Error reports: deleted automatically after 14 days.'],
    ['li', '帳號與會員資料：保存到你刪除帳號為止。', 'Account and profile: kept until you delete your account.'],
    ['li', '自行刪除：會員在「我的帳號 → 刪除帳號」、持鑰者在持鑰者頁面，可以永久刪除帳號。你的照片、投票、檢舉、回饋、任務點子、徽章與推播訂閱會一併移除，登入帳號與帳號名稱會在下一次排程工作時刪除並釋出。', 'Self-service deletion: members use My account → Delete account; keyholders use the keyholder page. Your photos, votes, reports, feedback, task ideas, badge and push subscription are removed, and your login and account name are deleted and released by the next scheduled job.'],
    ['li', '平台只保留最少的刪除紀錄（帳號名稱、刪除時間與方式），用來防止規避停權及處理爭議。', 'We keep only a minimal deletion record (account name, time and method) to prevent ban evasion and handle disputes.'],
    ['li', '其他會員自行截圖或下載的副本，不在平台可控制範圍。', 'Copies other members made with screenshots or downloads are outside our control.'],

    ['h2', '七、你的權利與申請方式', '7. Your rights and how to use them'],
    ['p', '依個資法第 3 條，你可以查詢或請求閱覽、請求製給複本、請求補充或更正、請求停止蒐集處理或利用，以及請求刪除。', 'Under Article 3 of the Act you may ask to see your data, get a copy, add to or correct it, stop its collection, processing or use, and delete it.'],
    ['li', '更正：直接在會員資料頁修改。', 'Correct: edit your profile directly.'],
    ['li', '刪除：直接使用刪除帳號功能，或透過問題回饋申請。', 'Delete: use Delete account, or ask through Feedback.'],
    ['li', '查詢、複本或停止利用：透過問題回饋提出。平台確認是帳號本人後，查詢、閱覽與複本於 15 日內處理，更正、停止利用與刪除於 30 日內處理；必要時可延長一次並告知原因。', 'See, copy or stop use: ask through Feedback. Once we confirm it is you, we handle requests to see or copy data within 15 days and to correct, stop or delete within 30 days, extendable once with a reason.'],
    ['li', '不提供必要資料的影響：可能無法註冊、完成成年查驗或使用相關功能。', 'If you do not provide required data, you may not be able to sign up, pass the age check or use the related feature.'],

    ['h2', '八、推播通知與取消訂閱', '8. Push notifications and unsubscribing', { id: 'unsubscribe' }],
    ['li', '推播預設關閉，必須由你主動開啟並允許瀏覽器通知。', 'Push notifications are off until you turn them on and allow them in your browser.'],
    ['li', '隨時可在「我的帳號 → 推播通知」關閉全部或部分類型，也可以在手機的系統設定關閉 Lockspace 的通知。', 'You can switch off all or some types at any time in My account → Push notifications, or turn off Lockspace notifications in your phone settings.'],
    ['li', '在支援的裝置上，每則通知都附有「通知設定」按鈕，可以直接前往關閉。', 'On supported devices every notification has a Notification settings button that takes you straight there.'],
    ['li', '平台不寄送行銷電子郵件，也不提供第三方行銷名單。', 'We send no marketing email and share no marketing lists.'],

    ['h2', '九、安全措施', '9. Security'],
    ['p', '平台使用帳號驗證、Firestore 存取規則、權限分離與傳輸加密等合理措施，但任何網路服務都無法保證絕對安全。請使用獨立的密碼，不要在共用裝置保持登入。如發現未授權存取或資料外洩，請立即透過問題回饋通知我們，平台會評估、限制影響並依法通知。', 'We use account verification, Firestore access rules, separated permissions and encrypted connections, but no online service is perfectly secure. Use a unique password and do not stay signed in on shared devices. If you notice unauthorised access or a data leak, tell us through Feedback right away; we will assess it, limit the impact and notify as the law requires.'],

    ['h2', '十、未成年人', '10. Minors'],
    ['p', '本平台只開放年滿 18 歲者，不會在知情下蒐集未成年人的資料，也不接受以父母或監護人同意取代年齡限制。註冊前須通過證件生日查驗。發現未成年人的帳號或資料時，平台會立即停用帳號並刪除資料；涉及兒少性剝削時，依法保存必要證據並通報。若你認為有未成年人使用本平台，請透過問題回饋通知我們。', 'Lockspace is only for people aged 18 or over. We do not knowingly collect data from minors, and parental or guardian consent does not replace the age requirement. Everyone must pass an ID birth-date check before using the platform. If we find a minor\'s account or data we disable the account and delete the data at once; where child sexual exploitation is involved we keep the necessary evidence and report it as the law requires. If you believe a minor is using Lockspace, tell us through Feedback.'],

    ['h2', '十一、政策更新', '11. Changes to this policy'],
    ['p', '重大變更會透過版本通知或進站提示說明，並更新上方的生效日期。', 'We announce major changes in the app\'s update notes or on entry, and update the effective date above.'],
    ['link', '個人資料保護法（全國法規資料庫）', 'Personal Data Protection Act (Laws & Regulations Database)', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=I0050021'],
    ['link', 'Firebase 隱私與安全', 'Firebase Privacy and Security', 'https://firebase.google.com/support/privacy'],
    ...related
  ],

  'terms.html': [
    ['h1', '服務條款與社群規範', 'Terms of Service and Community Rules'],
    ['muted', EFFECTIVE.zh, EFFECTIVE.en],
    ['notice', '建立帳號、登入或繼續使用 Lockspace，表示你已閱讀並同意本條款、隱私權政策及 Cookie 與本機儲存政策。如不同意，請停止使用並離開平台。', 'By creating an account, signing in or continuing to use Lockspace you confirm that you have read and agree to these terms, the Privacy Policy and the Cookie and Local Storage Policy. If you do not agree, please stop using Lockspace.'],

    ['h2', '一、服務與營運者', '1. The service and who runs it', { id: 'operator' }],
    ['p', 'Lockspace 是成人貞操鎖驗證社群，提供每日任務、照片驗證、會員互相驗證、持鑰者與連續紀錄等功能。', 'Lockspace is an adult chastity-lock verification community with daily tasks, photo verification, member-to-member checks, keyholders and streaks.'],
    ...contact,
    ['li', '費用：所有功能免費，沒有付費會員、訂閱、儲值或隱藏費用。如未來推出付費功能，會先清楚標示價格並公布退款規則，不會自動扣款。', 'Cost: every feature is free. There are no paid memberships, subscriptions, top-ups or hidden fees. If we ever add a paid feature we will show the price clearly and publish refund terms first, and never charge automatically.'],

    ['h2', '二、成年限制與帳號資格', '2. Age limit and account eligibility'],
    ['warning', '本平台僅限年滿 18 歲者註冊與瀏覽。', 'Only people aged 18 or over may register or browse Lockspace.'],
    ['li', '你必須提供屬於本人且正確的帳號與成年查驗資料，不得冒用、轉讓、出租或共用帳號。', 'You must give true details that belong to you, and may not impersonate anyone or transfer, rent out or share your account.'],
    ['li', '每人原則上只能持有一個帳號；不得建立替代帳號規避限制或停權。', 'One account per person; you may not create extra accounts to get around limits or bans.'],
    ['li', '平台的成年查驗是風險防護措施，不代表對任何會員的身分、年齡、健康或行為作出保證。', 'The age check reduces risk; it is not a guarantee of any member\'s identity, age, health or behaviour.'],
    ['li', '平台得基於安全、查驗或違規調查要求重新驗證；拒絕時可能限制功能或停用帳號。', 'We may ask you to verify again for safety or during an investigation; refusing may limit or disable your account.'],

    ['h2', '三、自願參與與安全', '3. Voluntary participation and safety'],
    ['li', '所有任務都是自願參與。你可以隨時停止、跳過或不提交，不得以任務、評分或社群壓力強迫他人。', 'Every task is voluntary. You may stop, skip or not submit at any time, and must not pressure others through tasks, votes or the community.'],
    ['li', '只在合法、私密、安全且不會被無關第三人看見的場所進行任務，不得公共裸露或妨礙他人。', 'Only do tasks somewhere legal, private and safe where others cannot see you. No public nudity or disturbing others.'],
    ['li', '不得進行影響呼吸、血液循環、意識或逃生能力的行為；不得在酒醉、藥物影響、駕駛或操作危險設備時執行。', 'Never restrict breathing, circulation, consciousness or your ability to escape, and never do tasks while drunk, under the influence, driving or operating dangerous equipment.'],
    ['li', '出現疼痛、麻木、腫脹、變色、暈眩、呼吸困難或其他不適時，應立即停止、解除器具並視情況尋求醫療協助。', 'If you feel pain, numbness, swelling, discolouration, dizziness, trouble breathing or any other discomfort, stop, remove the device and seek medical help if needed.'],
    ['li', 'Lockspace 不是醫療、法律、緊急救援或專業安全服務。你須自行評估器具、任務與分享內容的風險。', 'Lockspace is not a medical, legal, emergency or professional safety service. You are responsible for judging the risks of devices, tasks and what you share.'],

    ['h2', '四、照片、同意與隱私', '4. Photos, consent and privacy'],
    ['li', '只可上傳本人影像，或已事先取得每位入鏡成年人對拍攝及上傳本平台的明確同意。', 'Only upload images of yourself, or of adults who each gave clear consent in advance to be photographed and posted here.'],
    ['li', '不得上傳偷拍、外流、報復性、遭竊、深偽或無法確認同意來源的私密影像。', 'Never upload hidden-camera, leaked, revenge, stolen, deepfake or otherwise non-consensual intimate images.'],
    ['li', '不得揭露姓名、證號、地址、電話、帳號、工作地點、精確位置或其他可識別本人或他人的資料。', 'Do not reveal names, ID numbers, addresses, phone numbers, accounts, workplaces, exact locations or anything else that identifies you or others.'],
    ['li', '已通過查驗的會員可查看任務照片與公開會員資料。上傳前請理解其他會員可能以平台無法控制的方式截圖或保存。', 'Approved members can see verification photos and public profiles. Before uploading, understand that others may take screenshots or save copies we cannot control.'],
    ['li', '不得下載、翻拍、轉傳、販售、公開或在平台外使用其他會員的內容。', 'Do not download, re-photograph, forward, sell, publish or use other members\' content outside Lockspace.'],

    ['h2', '五、社群互動與任務規則', '5. Community and task rules'],
    ['li', '依照片與當日任務條件誠實選擇「符合」或「不符合」，不得灌票、交換票、惡意否決或操縱結果。', 'Vote honestly on whether a photo meets the day\'s task. No vote stuffing, vote trading, malicious rejections or manipulation.'],
    ['li', '任務點子須能由單張照片合理驗證，且不得要求違法、公開裸露、自傷、窒息、無法自行解除的束縛或其他高風險行為。', 'Task ideas must be checkable from one photo and must not require anything illegal, public nudity, self-harm, choking, restraints you cannot release yourself or other high-risk acts.'],
    ['li', '不得騷擾、羞辱、歧視、威脅、跟蹤、勒索、誘導自傷，或以揭露私密內容迫使他人服從。', 'No harassment, humiliation, discrimination, threats, stalking, extortion, encouraging self-harm or using private content to force compliance.'],
    ['li', '不得發送垃圾內容、廣告、交易招攬、色情服務招攬、惡意連結、詐騙或惡意程式。', 'No spam, advertising, sales pitches, solicitation of sexual services, malicious links, scams or malware.'],
    ['li', '不得未經授權測試、干擾、爬取、逆向、繞過存取控制，或利用漏洞取得、修改或刪除資料。', 'No unauthorised testing, disruption, scraping, reverse engineering, bypassing access controls or exploiting bugs to read, change or delete data.'],

    ['h2', '六、絕對禁止內容', '6. Zero-tolerance content'],
    ['p', '下列情形採零容忍原則，平台得立即移除內容、永久停權並視情況依法通報：', 'The following lead to immediate removal, a permanent ban and, where appropriate, a report to the authorities:'],
    ['li', '任何涉及、描繪、性化或疑似涉及未滿 18 歲者的內容或互動。', 'Any content or contact that involves, depicts, sexualises or appears to involve anyone under 18.'],
    ['li', '未經同意的私密影像、偷拍、性勒索、人口販運、性暴力或其他剝削內容。', 'Non-consensual intimate images, hidden-camera material, sextortion, trafficking, sexual violence or other exploitation.'],
    ['li', '真實威脅、鼓吹自殺或自傷、嚴重暴力、仇恨攻擊、公開他人個資或危及人身安全。', 'Real threats, promoting suicide or self-harm, serious violence, hate attacks, doxxing or endangering anyone\'s safety.'],
    ['li', '使用平台從事違法交易、詐欺、勒索或散布惡意程式。', 'Using Lockspace for illegal trade, fraud, extortion or spreading malware.'],

    ['h2', '七、檢舉、調查與處理', '7. Reports and investigations'],
    ['p', '會員可使用任務卡片的「檢舉此任務」或「問題回饋」提出檢舉。請提供足以辨識事件的內容與理由，勿重複散布違規影像。平台得檢視相關內容、帳號紀錄、檢舉與必要的技術資料，並可在調查期間暫時隱藏內容或限制帳號。惡意、報復性或大量虛假檢舉本身也可能構成違規。', 'Report a post with Report this task on its card or through Feedback. Give enough detail to identify what happened and do not re-share violating images. We may review the content, account history, reports and necessary technical data, and may hide content or limit accounts during an investigation. Malicious, retaliatory or mass false reports are themselves a violation.'],

    ['h2', '八、違規處分', '8. Enforcement'],
    ['p', '平台會考量行為嚴重性、是否故意、影響範圍、過往紀錄、配合程度與再次發生風險，採取一項或多項措施，不必依序執行：', 'Depending on severity, intent, impact, history, cooperation and risk of repeating, we may take one or more of these steps, in any order:'],
    ['li', '提醒或警告：要求停止行為、修正資料或重新閱讀規範。', 'Reminder or warning: asking you to stop, fix your details or reread the rules.'],
    ['li', '內容處置：隱藏、限制顯示或移除投稿、照片、任務點子、回饋或其他內容。', 'Content action: hiding, limiting or removing posts, photos, task ideas, feedback or other content.'],
    ['li', '功能限制：暫停投稿、驗證、提案、檢舉或其他部分功能。', 'Feature limits: pausing posting, voting, task ideas, reports or other features.'],
    ['li', '暫時停權：在調查或指定期間內禁止登入或使用帳號。', 'Temporary suspension: blocking sign-in or use for an investigation or a set period.'],
    ['li', '永久停權：終止帳號與使用資格，並得阻止重新註冊或規避處分。', 'Permanent ban: ending the account and blocking re-registration or evasion.'],
    ['li', '證據保全與通報：涉及未成年人、未經同意的私密影像、威脅、勒索、重大資安事件或法律要求時，得保存必要紀錄並向主管機關或執法單位通報。', 'Evidence and reporting: for minors, non-consensual images, threats, extortion, serious security incidents or legal requirements we may keep necessary records and report to the authorities.'],

    ['h2', '九、通知與申訴', '9. Notices and appeals'],
    ['p', '在不妨礙調查、安全或法律義務的前提下，平台會透過登入提示、通知或問題回饋告知處理結果。你認為處分有誤時，可透過問題回饋提出一次申訴，說明帳號、事件與理由。平台得維持、調整或撤銷處分。', 'Where it does not harm an investigation, safety or legal duties, we tell you the outcome through an in-app notice or Feedback. If you think a decision is wrong, appeal once through Feedback with your account, the event and your reasons. We may keep, change or reverse the decision.'],

    ['h2', '十、帳號刪除與內容處理', '10. Deleting your account'],
    ['p', '你可以隨時在「我的帳號 → 刪除帳號」自行永久刪除帳號，持鑰者可在持鑰者頁面刪除。刪除後，平台依隱私權政策處理資料；涉及檢舉、停權、安全事件、爭議或法律義務的必要紀錄可能在合理期間保留。', 'You can permanently delete your account at any time under My account → Delete account (keyholders on the keyholder page). We then handle your data as the Privacy Policy describes; records needed for reports, bans, security incidents, disputes or legal duties may be kept for a reasonable time.'],

    ['h2', '十一、內容權利與第三方授權', '11. Content rights and third-party licences', { id: 'licences' }],
    ['li', '你上傳的內容權利仍屬於你。你授權平台在提供服務所需範圍內，免費、非專屬地儲存、縮圖、加上浮水印並顯示給有權限的會員；刪除內容或帳號後授權即終止。', 'You keep the rights to what you upload. You give Lockspace a free, non-exclusive licence to store, resize, watermark and show it to permitted members as needed to run the service; the licence ends when you delete the content or your account.'],
    ['li', 'Lockspace 的程式、設計、標誌與任務文字屬於營運者，未經同意不得重製或商用。', 'Lockspace\'s code, design, logo and task texts belong to the operator and may not be copied or used commercially without permission.'],
    ['li', '字型：只使用你裝置內建的系統字型，平台不另外載入或散布字型檔。', 'Fonts: only your device\'s built-in system fonts are used; we do not load or distribute font files.'],
    ['li', '圖片與圖示：標誌、App 圖示與分享圖由 Lockspace 自行製作；部分線條圖示改寫自 Lucide（ISC 授權，Copyright © Lucide Contributors 2022，部分 © Cole Bemis 2013–2022 屬 Feather，MIT 授權）；國旗等表情符號由你的裝置系統顯示。', 'Images and icons: the logo, app icons and share images are made by Lockspace; some line icons are adapted from Lucide (ISC licence, Copyright © Lucide Contributors 2022, portions © Cole Bemis 2013–2022 as part of Feather, MIT licence); flags and other emoji are drawn by your device.'],
    ['li', '程式庫：Firebase JavaScript SDK（Apache License 2.0），授權聲明保留在平台載入的程式檔中。', 'Libraries: the Firebase JavaScript SDK (Apache License 2.0); its licence notices are kept in the bundled script.'],
    ['link', 'Lucide 授權條款', 'Lucide licence', 'https://lucide.dev/license'],

    ['h2', '十二、服務與責任限制', '12. Service and liability'],
    ['p', '平台可能因維護、安全、技術問題或不可抗力而中斷、調整或停止功能。平台不保證任務、會員內容、驗證結果或其他使用者陳述完全正確或安全。本條不排除依法不得限制的責任。', 'Lockspace may be interrupted, changed or stopped for maintenance, security, technical problems or events beyond our control. We do not guarantee that tasks, member content, votes or other users\' statements are accurate or safe. Nothing here limits liability that cannot be limited by law.'],

    ['h2', '十三、準據法與條款更新', '13. Governing law and changes'],
    ['p', '本條款以中華民國（台灣）法律為準據法；因本條款發生的爭議，以臺灣臺北地方法院為第一審管轄法院，但法律另有強制規定者從其規定。', 'These terms are governed by the laws of Taiwan (Republic of China). The Taipei District Court has first-instance jurisdiction over disputes, unless mandatory law says otherwise.'],
    ['p', '條款可能因服務、風險或法規需要而更新。重大變更會透過版本通知或進站提示說明，並更新上方生效日期。', 'We may update these terms for service, risk or legal reasons. Major changes are announced in the update notes or on entry, with a new effective date above.'],
    ['link', '兒童及少年福利與權益保障法', 'Protection of Children and Youths Welfare and Rights Act', 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0050001'],
    ...related
  ],

  'refund.html': [
    ['h1', '退款政策', 'Refund Policy'],
    ['muted', EFFECTIVE.zh, EFFECTIVE.en],
    ['notice', 'Lockspace 目前完全免費。沒有付費會員、訂閱、儲值、打賞或任何收費功能，因此不會向你收取費用，也沒有需要退款的交易。', 'Lockspace is currently completely free. There are no paid memberships, subscriptions, top-ups, tips or other paid features, so we never charge you and there is nothing to refund.'],
    ['h2', '一、目前不收費', '1. Nothing is charged today'],
    ['li', '註冊、每日任務、照片驗證、持鑰者、連續紀錄、徽章與推播通知全部免費。', 'Sign-up, daily tasks, photo verification, keyholders, streaks, badges and push notifications are all free.'],
    ['li', '平台不會要求你提供信用卡或任何付款資料。', 'We never ask for a credit card or any payment details.'],
    ['h2', '二、冒用收費的提醒', '2. Watch out for fake charges'],
    ['p', '如果有人以 Lockspace 名義向你收費，例如販售會員資格、代為通過審核或出售帳號，那不是平台的行為。請不要付款，並透過問題回饋或官方 X 通知我們。', 'If anyone asks you to pay in Lockspace\'s name, for example to sell membership, pass a review for you or sell an account, it is not us. Do not pay, and tell us through Feedback or our official X account.'],
    ['h2', '三、如果未來推出付費功能', '3. If paid features are added later'],
    ['li', '會先在付款頁面清楚標示價格、內容與期間，不會有隱藏費用。', 'The price, what you get and how long it lasts will be shown clearly before you pay, with no hidden fees.'],
    ['li', '不會預先勾選付費選項，也不會未經你同意自動續訂或扣款。', 'Paid options will never be pre-selected, and nothing will renew or charge without your consent.'],
    ['li', '開始收費前會公布正式退款規則，並遵守台灣《消費者保護法》等相關規定。', 'Formal refund terms will be published before any charge, following Taiwan\'s Consumer Protection Act and related rules.'],
    ['li', '本政策會先更新並在平台內通知。', 'This policy will be updated and announced in the app first.'],
    ['h2', '四、聯絡我們', '4. Contact us'],
    ...contact,
    ...related
  ],

  'cookies.html': [
    ['h1', 'Cookie 與本機儲存政策', 'Cookie and Local Storage Policy'],
    ['muted', EFFECTIVE.zh, EFFECTIVE.en],
    ['notice', 'Lockspace 不使用廣告、分析或追蹤 Cookie，也沒有第三方追蹤程式。我們只在你的裝置上保存讓平台正常運作所必需的資料。', 'Lockspace uses no advertising, analytics or tracking cookies and no third-party trackers. We only store what the platform needs to work on your device.'],
    ['h2', '一、我們在你的裝置上保存什麼', '1. What we store on your device'],
    ['li', 'Cookie：平台本身不設定任何 Cookie。', 'Cookies: Lockspace itself sets no cookies.'],
    ['li', '登入狀態：Firebase Authentication 在瀏覽器的 IndexedDB 保存登入憑證，讓你下次不用重新登入。登出即清除。', 'Sign-in: Firebase Authentication keeps your sign-in token in the browser\'s IndexedDB so you stay signed in. Signing out clears it.'],
    ['li', '本機設定（localStorage）：介面語言、已看過的版本通知與回覆、首頁提示狀態、推播詢問紀錄、救援碼提醒，以及本告知是否已關閉。', 'Settings (localStorage): interface language, update notes and replies you have seen, home-screen notice state, whether we already asked about push notifications, recovery-code reminder, and whether you closed this notice.'],
    ['li', '本次瀏覽（sessionStorage）：是否已確認 18 歲警告，關閉瀏覽器後清除。', 'This visit only (sessionStorage): whether you confirmed the 18+ warning; cleared when you close the browser.'],
    ['li', 'Service Worker：只用來接收與顯示推播通知，不快取或記錄你瀏覽的頁面。', 'Service worker: only receives and shows push notifications; it does not cache or log the pages you visit.'],
    ['h2', '二、為什麼不需要另外同意', '2. Why no extra consent is needed'],
    ['p', '以上儲存都是提供你主動要求的服務所必要的，不用於廣告、分析或建立個人檔案，因此不需要另外取得同意；我們仍會在你第一次使用時顯示告知。如果封鎖這些儲存，登入狀態和設定將無法保存。', 'All of this storage is strictly necessary for the service you ask for and is never used for ads, analytics or profiling, so no extra consent is required. We still show a notice on your first visit. If you block it, sign-in and settings cannot be saved.'],
    ['h2', '三、第三方服務', '3. Third parties'],
    ['li', 'Google Firebase：只在登入與讀寫資料時連線，用於提供服務，不用於廣告。', 'Google Firebase: contacted only to sign in and read or write data, to run the service, not for ads.'],
    ['li', 'Have I Been Pwned（api.pwnedpasswords.com）：只在你設定新密碼時連線一次，送出密碼雜湊值的前 5 個字元，檢查是否為已外洩的密碼。不會設定 Cookie。', 'Have I Been Pwned (api.pwnedpasswords.com): contacted once when you set a new password, with only the first 5 characters of the password\'s hash, to check whether it has been leaked. It sets no cookies.'],
    ['li', '平台沒有使用 Google Analytics、Meta Pixel、廣告聯播或其他追蹤 SDK。', 'We do not use Google Analytics, Meta Pixel, ad networks or any other tracking SDK.'],
    ['li', '頁面上的官方 X 連結只是一般連結，你點開前不會載入 X 的程式。', 'The link to our X account is a plain link; no X code loads unless you open it.'],
    ['h2', '四、如何清除', '4. How to clear it'],
    ['p', '你可以登出，或在瀏覽器設定中清除此網站的資料。清除後需要重新登入並重新選擇語言。', 'Sign out, or clear this site\'s data in your browser settings. You will need to sign in and choose your language again.'],
    ['h2', '五、聯絡我們', '5. Contact us'],
    ...contact,
    ...related
  ]
};

const esc = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function renderBody(entries) {
  const out = [];
  let list = false;
  for (const [kind, zh, , extra] of entries) {
    const item = kind === 'li' || kind === 'link';
    if (item && !list) { out.push('<ul>'); list = true; }
    if (!item && list) { out.push('</ul>'); list = false; }
    const id = extra && typeof extra === 'object' && extra.id ? ` id="${extra.id}"` : '';
    if (kind === 'li') out.push(`<li>${esc(zh)}</li>`);
    else if (kind === 'link') {
      const external = /^https?:/.test(extra);
      out.push(`<li><a href="${esc(extra)}"${external ? ' target="_blank" rel="noopener"' : ''}>${esc(zh)}</a></li>`);
    } else if (kind === 'muted' || kind === 'notice' || kind === 'warning') out.push(`<p class="${kind}">${esc(zh)}</p>`);
    else out.push(`<${kind}${id}>${esc(zh)}</${kind}>`);
  }
  if (list) out.push('</ul>');
  return out.join('\n');
}

export function translations(page) {
  const map = { [back[0]]: back[1] };
  for (const [, zh, en] of POLICIES[page]) map[zh] = en;
  return map;
}

function build() {
  const template = fs.readFileSync(path.join(root, 'privacy.html'), 'utf8');
  const head = template.slice(0, template.indexOf('<body>'));
  const tail = template.slice(template.indexOf('</article>'));
  for (const page of Object.keys(POLICIES)) {
    const title = POLICIES[page][0][1];
    const pageHead = head.replace(/<title>[^<]*<\/title>/, `<title>lockspace. ${esc(title)}</title>`);
    const pageTail = tail.replace(/initPolicyI18n\("[^"]+"\)/, `initPolicyI18n("${page}")`);
    const html = `${pageHead}<body><a class="skip-link" href="#policy">跳到內容</a><main class="page"><header class="top"><a class="brand" href="index.html" aria-label="Lockspace"><span class="brand-mark" aria-hidden="true">⌑</span>lockspace<b>.</b></a><a class="button" href="index.html">${back[0]}</a></header><article class="policy" id="policy">\n${renderBody(POLICIES[page])}\n${pageTail}`;
    fs.writeFileSync(path.join(root, page), html);
  }
  for (const file of fs.readdirSync(path.join(root, 'locales')).filter(name => name.endsWith('.json'))) {
    const full = path.join(root, 'locales', file);
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));
    data.policies ||= {};
    for (const page of Object.keys(POLICIES)) {
      // English is the only written translation; other languages fall back to it (stale keys removed).
      if (file === 'en.json') data.policies[page] = translations(page);
      else delete data.policies[page];
    }
    // Same one-line layout as the existing files (Python json.dumps with ensure_ascii=False).
    fs.writeFileSync(full, JSON.stringify(data).replace(/","/g, '", "').replace(/":(?=["{\[])/g, '": ').replace(/\},"/g, '}, "'));
  }
  console.log(`built ${Object.keys(POLICIES).join(', ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) build();
