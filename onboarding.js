// Coach-mark tour (order follows the home screen: reminder, streak, the two task tiles, feed, menu): dims the page, lights up the real control and explains it in a
// short card next to it. Tapping the lit control (or 下一步) moves on. Steps whose
// control is not on screen for this member (e.g. the daily task while the 18+
// review is pending) are skipped; once the member is approved, the steps they
// never saw are shown once.

export const STEPS = [
  { id: "gate", target: ["#verificationGate"] },
  { id: "streak", target: ["#streakCard"] },
  { id: "task", target: ["#openTaskButton"] },
  { id: "idea", target: ["#taskIdeaButton"] },
  { id: "feed", target: ["#feed .submission-card .publisher-button"], fallback: ["#feedSection .feed-heading"] },
  { id: "vote", target: ["#feed .review-actions [data-review]"], lit: ".review-actions" },
  { id: "menu", target: ["#tabMe"] },
  { id: "profile", target: ["#editProfileButton"], menu: true },
  { id: "share", target: ["#badgeButton", "#inviteButton"], menu: true },
  { id: "recovery", target: ["#recoveryButton"], menu: true },
  { id: "replay", target: ["#onboardingButton"], menu: true }
];
// Steps only an approved member can see; shown later to members who toured while pending.
const APPROVED_ONLY = ["task", "streak", "feed", "vote"];

export const TOUR_TEXT = {
  "zh-Hant": {
    label: "新手引導", skip: "略過", back: "上一步", next: "下一步", done: "開始使用", hint: "也可以直接點亮起來的地方",
    gate: ["年齡驗證審核中", "管理員確認你的證件後（3 個工作天內），就能選擇每日驗證任務、查看並驗證其他會員的紀錄。審核進度會顯示在這裡。"],
    task: ["選擇今天驗證方式", "每天從這裡選擇驗證碼或指定地點任務。兩種互不影響，可以只做一種或都完成；拍照後在任務頁送出，不想做也可以不參加。"],
    idea: ["提出任務點子", "想到有趣的拍攝地點或驗證方式？從這裡投稿，審核結果會出現在「我的提案」。"],
    streak: ["連續天數與提醒", "每天完成任務，連續天數就會累積。開啟提醒後，晚上 9 點還沒交任務會通知你。"],
    feed: ["最新驗證動態", "其他會員完成的任務都在這裡。點頭像或名字，就能看對方的公開資料。"],
    vote: ["一起驗證", "看清楚任務條件和照片，再選「符合條件」或「不符合條件」。發現違規內容可以檢舉。"],
    menu: ["我的", "個人設定都收在底部的「我的」。點一下打開看看。"],
    profile: ["編輯公開檔案", "隨時修改你的會員資料和公開內容。"],
    share: ["分享徽章・邀請好友", "分享你的驗證徽章，或用專屬連結邀請朋友加入。"],
    recovery: ["設定救援碼", "Lockspace 不收 email，忘記密碼只能靠救援碼重設。建議現在就設定一組。"],
    replay: ["再看一次導覽", "之後想再看這個導覽，隨時從這裡開啟。"]
  },
  en: {
    label: "Quick tour", skip: "Skip", back: "Back", next: "Next", done: "Let's go", hint: "You can also tap the highlighted spot",
    gate: ["Age check in review", "Once an admin checks your ID (within 3 working days) you can choose daily tasks and see and verify other members' posts. The review status shows here."],
    task: ["Choose today's verification", "Pick a code task or a location task here every day. They are independent: do one or both. Take the photo and submit it on the task page, or sit the day out."],
    idea: ["Suggest a task idea", "Got a fun photo spot or verification idea? Send it here. The admin's decision shows up in \"My ideas\"."],
    streak: ["Streak and reminders", "Every day you complete a task adds to your streak. Turn on reminders to get a nudge at 9 PM if today's task isn't in yet."],
    feed: ["Latest verifications", "Tasks other members finished appear here. Tap an avatar or name to see their public profile."],
    vote: ["Help verify", "Check the task conditions and the photo, then choose \"Meets conditions\" or \"Doesn't meet\". Report anything that breaks the rules."],
    menu: ["Me", "Your settings live under Me at the bottom. Tap to open it."],
    profile: ["Edit public profile", "Update your member details and what others can see at any time."],
    share: ["Share badge · Invite friends", "Share your verification badge, or invite friends with your personal link."],
    recovery: ["Set a recovery code", "Lockspace doesn't collect email, so a recovery code is the only way to reset a forgotten password. Set one now."],
    replay: ["Replay this tour", "Want to see this tour again? Open it from here any time."]
  },
  ja: {
    label: "ガイド", skip: "スキップ", back: "戻る", next: "次へ", done: "はじめる", hint: "光っている場所をタップしても進めます",
    gate: ["年齢確認の審査中", "管理者が身分証を確認すると（3 営業日以内）、毎日のタスクを選んだり、他のメンバーの記録を見て認証できるようになります。審査状況はここに表示されます。"],
    task: ["今日の認証方法を選ぶ", "毎日ここで認証コードか指定場所のタスクを選びます。2 つは独立しているので、片方だけでも両方でも OK。撮影してタスクページから提出します。参加しないことも選べます。"],
    idea: ["タスクのアイデアを提案", "面白い撮影場所や認証方法を思いついたらここから投稿。審査結果は「自分の提案」で確認できます。"],
    streak: ["連続日数とリマインダー", "毎日タスクを達成すると連続日数が伸びます。リマインダーをオンにすると、21 時までに未提出ならお知らせします。"],
    feed: ["最新の認証", "他のメンバーが達成したタスクがここに並びます。アイコンや名前をタップすると公開プロフィールを見られます。"],
    vote: ["一緒に認証", "タスクの条件と写真をよく見て「条件を満たす」か「満たさない」を選びます。違反を見つけたら通報できます。"],
    menu: ["マイページ", "設定は下の「マイページ」にまとまっています。タップして開いてみましょう。"],
    profile: ["公開プロフィールを編集", "会員情報や公開内容はいつでも変更できます。"],
    share: ["バッジを共有・友達を招待", "認証バッジを共有したり、専用リンクで友達を招待できます。"],
    recovery: ["リカバリーコードを設定", "Lockspace はメールを集めないため、パスワードを忘れたときはリカバリーコードでしか再設定できません。今のうちに設定しましょう。"],
    replay: ["ガイドをもう一度", "このガイドはここからいつでも見直せます。"]
  },
  ko: {
    label: "가이드", skip: "건너뛰기", back: "이전", next: "다음", done: "시작하기", hint: "밝게 표시된 곳을 눌러도 넘어갑니다",
    gate: ["연령 인증 심사 중", "관리자가 신분증을 확인하면(영업일 기준 3일 이내) 오늘의 미션을 고르고 다른 회원의 기록을 보고 인증할 수 있어요. 심사 상태는 여기에 표시됩니다."],
    task: ["오늘의 인증 방식 선택", "매일 여기서 인증 코드 미션이나 지정 장소 미션을 골라요. 두 미션은 서로 독립적이라 하나만 해도, 둘 다 해도 돼요. 사진을 찍어 미션 페이지에서 제출하세요. 참여하지 않아도 괜찮아요."],
    idea: ["미션 아이디어 제안", "재미있는 촬영 장소나 인증 방법이 떠오르면 여기서 보내 주세요. 심사 결과는 「내 제안」에서 볼 수 있어요."],
    streak: ["연속 일수와 알림", "매일 미션을 완료하면 연속 일수가 쌓여요. 알림을 켜면 밤 9시까지 제출하지 않았을 때 알려 드려요."],
    feed: ["최신 인증", "다른 회원이 완료한 미션이 여기에 올라와요. 프로필 사진이나 이름을 누르면 공개 프로필을 볼 수 있어요."],
    vote: ["함께 인증하기", "미션 조건과 사진을 잘 보고 「조건 충족」 또는 「조건 미충족」을 선택하세요. 규칙 위반은 신고할 수 있어요."],
    menu: ["내 정보", "설정은 아래 '내 정보'에 모두 있어요. 눌러서 열어 보세요."],
    profile: ["공개 프로필 편집", "회원 정보와 공개 내용을 언제든 수정할 수 있어요."],
    share: ["배지 공유 · 친구 초대", "인증 배지를 공유하거나 나만의 링크로 친구를 초대하세요."],
    recovery: ["복구 코드 설정", "Lockspace는 이메일을 받지 않아서, 비밀번호를 잊으면 복구 코드로만 재설정할 수 있어요. 지금 설정해 두세요."],
    replay: ["가이드 다시 보기", "이 가이드는 여기서 언제든 다시 볼 수 있어요."]
  },
  vi: {
    label: "Hướng dẫn", skip: "Bỏ qua", back: "Quay lại", next: "Tiếp", done: "Bắt đầu", hint: "Bạn cũng có thể chạm vào chỗ đang sáng",
    gate: ["Đang xét duyệt độ tuổi", "Khi quản trị viên kiểm tra giấy tờ của bạn (trong vòng 3 ngày làm việc), bạn có thể chọn nhiệm vụ mỗi ngày, xem và xác minh bài của thành viên khác. Trạng thái xét duyệt hiện ở đây."],
    task: ["Chọn cách xác minh hôm nay", "Mỗi ngày chọn ở đây nhiệm vụ mã xác minh hoặc nhiệm vụ địa điểm chỉ định. Hai loại độc lập: làm một hoặc cả hai. Chụp ảnh rồi gửi ở trang nhiệm vụ, hoặc chọn không tham gia."],
    idea: ["Đề xuất ý tưởng nhiệm vụ", "Có địa điểm chụp hay cách xác minh thú vị? Gửi ở đây. Kết quả duyệt sẽ hiện trong \"Đề xuất của tôi\"."],
    streak: ["Chuỗi ngày và nhắc nhở", "Hoàn thành nhiệm vụ mỗi ngày để kéo dài chuỗi. Bật nhắc nhở để được báo lúc 21 giờ nếu bạn chưa nộp nhiệm vụ hôm nay."],
    feed: ["Xác minh mới nhất", "Nhiệm vụ thành viên khác đã hoàn thành hiện ở đây. Chạm vào ảnh đại diện hoặc tên để xem hồ sơ công khai."],
    vote: ["Cùng xác minh", "Xem kỹ điều kiện và ảnh, rồi chọn \"Đạt điều kiện\" hoặc \"Không đạt\". Có thể báo cáo nội dung vi phạm."],
    menu: ["Tôi", "Mọi cài đặt nằm ở mục Tôi phía dưới. Chạm để mở."],
    profile: ["Sửa hồ sơ công khai", "Cập nhật thông tin thành viên và nội dung công khai bất cứ lúc nào."],
    share: ["Chia sẻ huy hiệu · Mời bạn bè", "Chia sẻ huy hiệu xác minh, hoặc mời bạn bè bằng đường dẫn riêng của bạn."],
    recovery: ["Đặt mã khôi phục", "Lockspace không thu thập email, nên mã khôi phục là cách duy nhất để đặt lại mật khẩu đã quên. Hãy đặt ngay."],
    replay: ["Xem lại hướng dẫn", "Muốn xem lại hướng dẫn này? Mở ở đây bất cứ lúc nào."]
  },
  ms: {
    label: "Panduan", skip: "Langkau", back: "Kembali", next: "Seterusnya", done: "Mula", hint: "Anda juga boleh ketik bahagian yang menyala",
    gate: ["Semakan umur sedang diproses", "Selepas admin menyemak ID anda (dalam 3 hari bekerja), anda boleh memilih tugasan harian serta melihat dan mengesahkan rekod ahli lain. Status semakan dipaparkan di sini."],
    task: ["Pilih cara pengesahan hari ini", "Pilih tugasan kod pengesahan atau tugasan lokasi ditetapkan di sini setiap hari. Kedua-duanya berasingan: buat satu atau kedua-duanya. Ambil gambar dan hantar di halaman tugasan, atau pilih untuk tidak menyertai."],
    idea: ["Cadangkan idea tugasan", "Ada lokasi bergambar atau cara pengesahan yang menarik? Hantar di sini. Keputusan admin akan dipaparkan dalam \"Cadangan saya\"."],
    streak: ["Rentetan dan peringatan", "Setiap hari anda selesaikan tugasan, rentetan anda bertambah. Hidupkan peringatan untuk dimaklumkan pada 9 malam jika tugasan hari ini belum dihantar."],
    feed: ["Pengesahan terkini", "Tugasan yang diselesaikan ahli lain dipaparkan di sini. Ketik avatar atau nama untuk melihat profil awam mereka."],
    vote: ["Bantu mengesahkan", "Semak syarat tugasan dan gambar, kemudian pilih \"Memenuhi syarat\" atau \"Tidak memenuhi\". Laporkan kandungan yang melanggar peraturan."],
    menu: ["Saya", "Semua tetapan anda ada di bahagian Saya di bawah. Ketik untuk membukanya."],
    profile: ["Sunting profil awam", "Kemas kini butiran ahli dan kandungan awam anda bila-bila masa."],
    share: ["Kongsi lencana · Jemput rakan", "Kongsi lencana pengesahan anda, atau jemput rakan dengan pautan peribadi anda."],
    recovery: ["Tetapkan kod pemulihan", "Lockspace tidak mengumpul e-mel, jadi kod pemulihan ialah satu-satunya cara menetapkan semula kata laluan yang terlupa. Tetapkan sekarang."],
    replay: ["Ulang panduan ini", "Mahu lihat panduan ini lagi? Buka di sini bila-bila masa."]
  },
  fil: {
    label: "Gabay", skip: "Laktawan", back: "Bumalik", next: "Susunod", done: "Simulan na", hint: "Puwede mo ring i-tap ang naka-highlight",
    gate: ["Sinusuri ang edad mo", "Kapag nasuri na ng admin ang ID mo (sa loob ng 3 araw ng trabaho), puwede ka nang pumili ng daily task at tumingin at mag-verify ng post ng ibang miyembro. Makikita rito ang status ng pagsusuri."],
    task: ["Piliin ang verification ngayon", "Pumili dito araw-araw ng code task o location task. Magkahiwalay ang dalawa: gawin ang isa o pareho. Kumuha ng litrato at ipasa sa task page, o huwag munang sumali."],
    idea: ["Magmungkahi ng task", "May magandang photo spot o paraan ng pag-verify? Ipadala dito. Lalabas sa \"Aking mga mungkahi\" ang desisyon ng admin."],
    streak: ["Streak at paalala", "Bawat araw na natapos mo ang task, humahaba ang streak mo. I-on ang paalala para maabisuhan ka nang 9 PM kung hindi pa naipapasa ang task ngayon."],
    feed: ["Pinakabagong verification", "Dito lumalabas ang mga task na natapos ng ibang miyembro. I-tap ang avatar o pangalan para makita ang public profile nila."],
    vote: ["Tumulong mag-verify", "Tingnang mabuti ang kondisyon at litrato, saka piliin ang \"Pasado\" o \"Hindi pasado\". I-report ang lumalabag sa patakaran."],
    menu: ["Ako", "Nasa Ako sa ibaba ang lahat ng setting mo. I-tap para buksan."],
    profile: ["I-edit ang public profile", "Baguhin ang detalye mo bilang miyembro at ang nakikita ng iba anumang oras."],
    share: ["Ibahagi ang badge · Mag-imbita", "Ibahagi ang verification badge mo, o mag-imbita ng kaibigan gamit ang sarili mong link."],
    recovery: ["Mag-set ng recovery code", "Walang email ang Lockspace, kaya recovery code lang ang paraan para ma-reset ang nakalimutang password. Mag-set na ngayon."],
    replay: ["Ulitin ang gabay", "Gusto mong makita ulit ang gabay na ito? Buksan dito anumang oras."]
  }
};

export function tourText(language, key) {
  return (TOUR_TEXT[language] || TOUR_TEXT.en)[key] ?? TOUR_TEXT["zh-Hant"][key];
}

// Where the card goes: below the lit area if it fits, else above, else pinned to the bottom.
export function placeCard(spot, card, viewport, gap = 14, margin = 12) {
  let top;
  if (spot.bottom + gap + card.height <= viewport.height - margin) top = spot.bottom + gap;
  else if (spot.top - gap - card.height >= margin) top = spot.top - gap - card.height;
  else top = Math.max(margin, viewport.height - card.height - margin);
  const side = 16, center = spot.left + spot.width / 2;
  const left = Math.min(Math.max(center - card.width / 2, side), Math.max(side, viewport.width - card.width - side));
  const arrow = top >= spot.bottom ? "up" : top + card.height <= spot.top ? "down" : "none";
  return { top: Math.round(top), left: Math.round(left), arrow, arrowX: Math.round(Math.min(Math.max(center - left, 18), card.width - 18)) };
}

export function unionRect(rects) {
  const list = rects.filter(rect => rect && (rect.width || rect.height));
  if (!list.length) return null;
  const left = Math.min(...list.map(r => r.left)), top = Math.min(...list.map(r => r.top));
  const right = Math.max(...list.map(r => r.right)), bottom = Math.max(...list.map(r => r.bottom));
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

export function createOnboarding({ getUid, getLanguage = () => "zh-Hant", isLocked = () => false, root = document, storage = localStorage }) {
  const key = value => `lockspace-guide-v2-${value}`;
  const read = value => { try { return JSON.parse(storage.getItem(key(value))) || null; } catch { return null; } };
  let uid = null, currentId = null, only = null, seen = new Set(), layer = null, frame = 0, run = 0;
  const menu = () => root.querySelector(".account-menu");
  const save = status => { try { storage.setItem(key(uid), JSON.stringify({ status, step: currentId, seen: [...seen], locked: isLocked() })); } catch {} };

  function shown(element, inMenu) {
    if (!element || element.closest(".hidden")) return false;
    if (inMenu) return getComputedStyle(element).display !== "none";
    return element.getClientRects().length > 0;
  }
  function elementsFor(step) {
    const pick = selectors => selectors.map(selector => root.querySelector(selector)).filter(element => shown(element, step.menu));
    let found = pick(step.target);
    if (!found.length && step.fallback) found = pick(step.fallback);
    if (step.lit) found = found.map(element => element.closest(step.lit) || element);
    return found;
  }
  const available = () => STEPS.filter(step => (!only || only.has(step.id)) && elementsFor(step).length);

  function build() {
    layer = root.createElement("div");
    layer.className = "tour-layer";
    layer.setAttribute("data-no-translate", "");
    layer.innerHTML = `<div class="tour-spot" aria-hidden="true"></div><button class="tour-hit" type="button" tabindex="-1" aria-hidden="true"></button>
      <section class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tourTitle"><span class="tour-arrow" aria-hidden="true"></span>
        <div class="tour-head"><span class="tour-progress"></span><button class="tour-skip" type="button"></button></div>
        <h2 id="tourTitle" tabindex="-1"></h2><p class="tour-body"></p><p class="tour-hint"></p>
        <div class="tour-actions"><button class="button secondary tour-back" type="button"></button><button class="button primary tour-next" type="button"></button></div>
      </section>`;
    // Keep taps on the tour from reaching the page (the account menu closes on outside clicks).
    layer.addEventListener("click", event => {
      event.stopPropagation();
      if (event.target.closest(".tour-hit, .tour-next")) move(1);
      else if (event.target.closest(".tour-back")) move(-1);
      else if (event.target.closest(".tour-skip")) finish("dismissed");
    });
    root.body.append(layer);
  }

  function render(direction = 1) {
    const steps = available();
    let index = steps.findIndex(step => step.id === currentId);
    if (index < 0) {
      // The step's control went away (feed not loaded, menu item hidden): take the nearest one.
      const order = STEPS.findIndex(step => step.id === currentId);
      const later = steps.filter(step => STEPS.indexOf(step) > order), earlier = steps.filter(step => STEPS.indexOf(step) < order);
      const fallback = direction < 0 ? earlier.at(-1) || later[0] : later[0] || earlier.at(-1);
      if (!fallback) { finish("done"); return; }
      index = steps.indexOf(fallback);
    }
    const step = steps[index];
    currentId = step.id; seen.add(step.id);
    const m = menu();
    if (m) m.open = Boolean(step.menu);
    const language = getLanguage(), [title, body] = tourText(language, step.id);
    layer.querySelector(".tour-progress").textContent = `${tourText(language, "label")} ${index + 1} / ${steps.length}`;
    layer.querySelector(".tour-skip").textContent = tourText(language, "skip");
    layer.querySelector("#tourTitle").textContent = title;
    layer.querySelector(".tour-body").textContent = body;
    layer.querySelector(".tour-hint").textContent = tourText(language, "hint");
    const back = layer.querySelector(".tour-back");
    back.textContent = tourText(language, "back"); back.disabled = index === 0;
    layer.querySelector(".tour-next").textContent = tourText(language, index === steps.length - 1 ? "done" : "next");
    layer.dataset.step = step.id;
    layer.dataset.last = String(index === steps.length - 1);
    const first = elementsFor(step)[0];
    first?.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    place();
    layer.querySelector("#tourTitle").focus({ preventScroll: true });
    save("active");
  }

  function place() {
    frame = 0;
    if (!layer) return;
    const step = STEPS.find(s => s.id === currentId);
    const rect = step && unionRect(elementsFor(step).map(element => element.getBoundingClientRect()));
    if (!rect) return;
    const pad = 6, view = { width: root.documentElement.clientWidth, height: window.innerHeight };
    const spot = { left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 };
    spot.right = spot.left + spot.width; spot.bottom = spot.top + spot.height;
    for (const name of [".tour-spot", ".tour-hit"]) Object.assign(layer.querySelector(name).style, { left: `${spot.left}px`, top: `${spot.top}px`, width: `${spot.width}px`, height: `${spot.height}px` });
    const card = layer.querySelector(".tour-card");
    const spot2 = placeCard(spot, { width: card.offsetWidth, height: card.offsetHeight }, view);
    Object.assign(card.style, { left: `${spot2.left}px`, top: `${spot2.top}px` });
    card.dataset.arrow = spot2.arrow;
    card.style.setProperty("--arrow-x", `${spot2.arrowX}px`);
  }
  const schedule = () => { if (layer && !frame) frame = requestAnimationFrame(place); };
  function keydown(event) {
    if (!layer) return;
    if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); finish("dismissed"); }
    else if (event.key === "ArrowRight") move(1);
    else if (event.key === "ArrowLeft") move(-1);
  }
  const relabel = () => { if (layer) render(); };

  function move(delta) {
    const steps = available(), index = steps.findIndex(step => step.id === currentId);
    if (delta > 0 && index === steps.length - 1) { finish("done"); return; }
    const next = steps[Math.max(0, index + delta)];
    if (next) currentId = next.id;
    render(delta);
  }

  function finish(status) {
    if (uid) save(status);
    teardown();
  }
  function teardown() {
    run++;
    if (!layer) return;
    const m = menu();
    if (m) m.open = false;
    layer.remove(); layer = null;
    if (frame) cancelAnimationFrame(frame), frame = 0;
    root.documentElement.classList.remove("touring");
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", schedule, true);
    root.removeEventListener("keydown", keydown, true);
    root.removeEventListener("lockspace-language-updated", relabel);
    root.getElementById("languageSelect")?.removeEventListener("change", relabel);
  }

  // Wait for the dashboard to be on screen and, when it can show one, for the first feed card.
  async function settle(ticket) {
    const frameWait = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
    const started = Date.now();
    while (run === ticket && Date.now() - started < 3000) {
      await frameWait();
      const dashboard = root.getElementById("dashboardPage");
      if (!dashboard || dashboard.classList.contains("hidden")) continue;
      const feed = root.getElementById("feedSection");
      const waitingFeed = shown(feed) && !root.querySelector("#feed .submission-card, #feed .panel") && Date.now() - started < 2500;
      if (!waitingFeed) return run === ticket;
    }
    return false;
  }

  async function start(value = getUid(), { resume = false, steps = null } = {}) {
    if (!value || value !== getUid()) return;
    teardown();
    const ticket = run;
    uid = value; only = steps ? new Set(steps) : null;
    const saved = read(uid);
    seen = new Set(resume || steps ? saved?.seen || [] : []);
    currentId = resume && saved?.step ? saved.step : null;
    if (!(await settle(ticket)) || getUid() !== value) return;
    const list = available();
    if (!list.length) return;
    if (!list.some(step => step.id === currentId)) currentId = list[0].id;
    build();
    root.documentElement.classList.add("touring");
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    root.addEventListener("keydown", keydown, true);
    root.addEventListener("lockspace-language-updated", relabel);
    root.getElementById("languageSelect")?.addEventListener("change", relabel);
    render();
  }

  return {
    start: value => start(value),
    resume() {
      const value = getUid(), saved = value && read(value);
      if (!saved || layer) return;
      if (saved.status === "active") { start(value, { resume: true }); return; }
      // Toured while the 18+ review was pending: once approved, show the parts they missed.
      if (saved.locked && !isLocked()) {
        const missed = APPROVED_ONLY.filter(id => !(saved.seen || []).includes(id));
        try { storage.setItem(key(value), JSON.stringify({ ...saved, locked: false })); } catch {}
        if (missed.length) start(value, { steps: missed });
      }
    },
    reset() { teardown(); uid = null; }
  };
}
