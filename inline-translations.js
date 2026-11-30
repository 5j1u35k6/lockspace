// Inline translation dictionaries. Loaded on demand, only when a non-Traditional-Chinese language is selected.
window.LOCKSPACE_INLINE_TRANSLATIONS = (() => {
    const TRANSLATIONS = {
      en: {"語言":"Language","正在確認登入狀態…":"Checking sign-in status…","登入 Lockspace":"Sign in to Lockspace","私人任務與會員驗證空間。":"Private tasks and member verification.","僅限年滿 18 歲使用":"Adults 18+ only","帳號登入":"Sign in","註冊會員":"Register","帳號":"Username","密碼":"Password","登入並繼續":"Sign in and continue","基本資料":"Basic profile","貞操鎖資料":"Chastity device","鎖具識別":"Device","尺寸與合身":"Sizing and fit","配戴狀態":"Wear status","品牌":"Brand","型號":"Model","顏色":"Color","材質":"Material","鎖具類型":"Device type","籠體形式":"Cage style","環型":"Ring shape","固定方式":"Fixation","籠長":"Cage length","籠寬":"Cage width","環內徑":"Inner ring diameter","環籠間距":"Ring-to-cage gap","合身狀態":"Fit","包皮狀態（選填）":"Circumcision status (optional)","未配戴長度":"Uncaged length","未配戴周長":"Uncaged circumference","鎖定方式":"Lock type","配戴頻率":"Wear schedule","經驗程度":"Experience","持鑰狀態":"Keyholding","上鎖日期":"Lock date","預計開鎖日期":"Expected unlock date","公開備註（選填）":"Public note (optional)","請選擇":"Select","公開":"Public","私人":"Private","儲存會員資料":"Save profile","個人概況":"Overview","鎖具與配戴":"Device and wear","這位會員尚未填寫公開資料。":"This member has not added public profile details."},
      "zh-Hans": {"語言":"语言","正在確認登入狀態…":"正在确认登录状态…","登入 Lockspace":"登录 Lockspace","僅限年滿 18 歲使用":"仅限年满 18 岁使用","帳號登入":"账号登录","註冊會員":"注册会员","基本資料":"基本资料","貞操鎖資料":"贞操锁资料","鎖具識別":"锁具识别","尺寸與合身":"尺寸与合身","配戴狀態":"佩戴状态","品牌":"品牌","型號":"型号","顏色":"颜色","材質":"材质","鎖具類型":"锁具类型","籠體形式":"笼体形式","環型":"环型","固定方式":"固定方式","籠長":"笼长","籠寬":"笼宽","環內徑":"环内径","環籠間距":"环笼间距","合身狀態":"合身状态","包皮狀態（選填）":"包皮状态（选填）","未配戴長度":"未佩戴长度","未配戴周長":"未佩戴周长","鎖定方式":"锁定方式","配戴頻率":"佩戴频率","經驗程度":"经验程度","持鑰狀態":"持钥状态","上鎖日期":"上锁日期","預計開鎖日期":"预计开锁日期","公開備註（選填）":"公开备注（选填）","請選擇":"请选择","公開":"公开","私人":"私人","個人概況":"个人概况","鎖具與配戴":"锁具与佩戴"},
      ja: {"語言":"言語","正在確認登入狀態…":"ログイン状態を確認中…","登入 Lockspace":"Lockspace にログイン","僅限年滿 18 歲使用":"18歳以上限定","帳號登入":"ログイン","註冊會員":"新規登録","基本資料":"基本情報","貞操鎖資料":"貞操デバイス","鎖具識別":"デバイス情報","尺寸與合身":"サイズとフィット","配戴狀態":"装着状況","品牌":"ブランド","型號":"モデル","顏色":"色","材質":"素材","鎖具類型":"タイプ","籠體形式":"ケージ形状","環型":"リング形状","固定方式":"固定方法","籠長":"ケージ長","籠寬":"ケージ幅","環內徑":"リング内径","環籠間距":"リング間隔","合身狀態":"フィット","未配戴長度":"未装着時の長さ","未配戴周長":"未装着時の周囲","鎖定方式":"ロック方式","配戴頻率":"装着頻度","經驗程度":"経験","持鑰狀態":"鍵の管理","上鎖日期":"施錠日","預計開鎖日期":"解除予定日","請選擇":"選択","公開":"公開","私人":"非公開","個人概況":"概要","鎖具與配戴":"デバイスと装着"},
      ko: {"語言":"언어","正在確認登入狀態…":"로그인 상태 확인 중…","登入 Lockspace":"Lockspace 로그인","僅限年滿 18 歲使用":"만 18세 이상만 이용 가능","帳號登入":"로그인","註冊會員":"회원가입","基本資料":"기본 정보","貞操鎖資料":"정조 장치","鎖具識別":"장치 정보","尺寸與合身":"치수 및 착용감","配戴狀態":"착용 상태","品牌":"브랜드","型號":"모델","顏色":"색상","材質":"소재","鎖具類型":"장치 유형","籠體形式":"케이지 형태","環型":"링 형태","固定方式":"고정 방식","籠長":"케이지 길이","籠寬":"케이지 너비","環內徑":"링 내경","環籠間距":"링 간격","合身狀態":"착용감","未配戴長度":"미착용 길이","未配戴周長":"미착용 둘레","鎖定方式":"잠금 방식","配戴頻率":"착용 빈도","經驗程度":"경험","持鑰狀態":"키 관리","上鎖日期":"잠금 날짜","預計開鎖日期":"예상 해제일","請選擇":"선택","公開":"공개","私人":"비공개","個人概況":"개요","鎖具與配戴":"장치 및 착용"},
      th: {"語言":"ภาษา","登入 Lockspace":"เข้าสู่ระบบ Lockspace","僅限年滿 18 歲使用":"สำหรับผู้มีอายุ 18 ปีขึ้นไป","基本資料":"ข้อมูลพื้นฐาน","貞操鎖資料":"อุปกรณ์พรหมจรรย์","鎖具識別":"ข้อมูลอุปกรณ์","尺寸與合身":"ขนาดและความพอดี","配戴狀態":"สถานะการสวมใส่","品牌":"แบรนด์","型號":"รุ่น","材質":"วัสดุ","請選擇":"เลือก","公開":"สาธารณะ","私人":"ส่วนตัว"},
      vi: {"語言":"Ngôn ngữ","登入 Lockspace":"Đăng nhập Lockspace","僅限年滿 18 歲使用":"Chỉ dành cho người từ 18 tuổi","基本資料":"Thông tin cơ bản","貞操鎖資料":"Thiết bị khóa trinh tiết","鎖具識別":"Thiết bị","尺寸與合身":"Kích thước và độ vừa","配戴狀態":"Tình trạng đeo","品牌":"Thương hiệu","型號":"Mẫu","材質":"Chất liệu","請選擇":"Chọn","公開":"Công khai","私人":"Riêng tư"},
      id: {"語言":"Bahasa","登入 Lockspace":"Masuk ke Lockspace","僅限年滿 18 歲使用":"Khusus usia 18+","基本資料":"Profil dasar","貞操鎖資料":"Perangkat chastity","鎖具識別":"Perangkat","尺寸與合身":"Ukuran dan kecocokan","配戴狀態":"Status pemakaian","品牌":"Merek","型號":"Model","材質":"Bahan","請選擇":"Pilih","公開":"Publik","私人":"Privat"},
      ms: {},
      de: {},
      nl: {},
      it: {},
      fr: {},
      eo: {"語言":"Lingvo","正在確認登入狀態…":"Kontrolante ensaluton…","登入 Lockspace":"Ensaluti en Lockspace","僅限年滿 18 歲使用":"Nur por plenkreskuloj 18+","帳號登入":"Ensaluti","註冊會員":"Registriĝi","基本資料":"Bazaj informoj","貞操鎖資料":"Ĉasteca aparato","鎖具識別":"Aparato","尺寸與合身":"Grandeco kaj konveno","配戴狀態":"Portostato","品牌":"Marko","型號":"Modelo","顏色":"Koloro","材質":"Materialo","鎖具類型":"Aparattipo","籠體形式":"Kaĝa formo","環型":"Ringa formo","固定方式":"Fiksado","籠長":"Kaĝa longo","籠寬":"Kaĝa larĝo","環內徑":"Interna ringa diametro","環籠間距":"Ringa interspaco","合身狀態":"Konveno","未配戴長度":"Longo sen aparato","未配戴周長":"Cirkonferenco sen aparato","鎖定方式":"Ŝlosa metodo","配戴頻率":"Portofteco","經驗程度":"Sperto","持鑰狀態":"Ŝlosiltenado","上鎖日期":"Ŝlosdato","預計開鎖日期":"Planita malŝlosdato","請選擇":"Elektu","公開":"Publika","私人":"Privata","個人概況":"Superrigardo","鎖具與配戴":"Aparato kaj portado"}
    };
    const COMPLETE_EN = {
      "繁體中文":"Traditional Chinese","简体中文":"Simplified Chinese","日本語":"Japanese",
      "私人任務與會員驗證空間。":"Private tasks and member verification.","隱私權政策":"Privacy Policy","平台使用須知、條款與懲處規範":"Platform Rules, Terms and Penalties",
      "至少 8 個字元，須包含 1 個英文大寫字母與 1 個特殊符號。":"At least 8 characters, including one uppercase letter and one special character.",
      "確認密碼":"Confirm password","下一步：填寫個人資料":"Next: complete profile","← 回上一頁":"← Back","完成會員註冊資料":"Complete member registration",
      "建立你的會員檔案。":"Create your member profile.","公開顯示名稱":"Public display name","生日":"Date of birth","選擇出生日期":"Select date of birth",
      "日曆":"Calendar","僅開放年滿 18 歲的出生日期。":"Only dates of birth for adults aged 18 or older are accepted.","身高":"Height","體重":"Weight",
      "膚色":"Skin tone","白皙":"Fair","偏白":"Light","自然":"Medium","小麥":"Tan","棕色":"Brown","深色":"Dark","其他":"Other",
      "身材":"Body type","纖細":"Slim","精實":"Athletic","標準":"Average","壯碩":"Muscular","微肉":"Stocky","豐滿":"Full",
      "生日查驗":"Age verification","上傳只露出生日的證件照片。請遮住姓名、證號、地址、照片與其他資料。":"Upload an ID image showing only your date of birth. Cover your name, ID number, address, portrait and all other details.",
      "證件生日照片":"Date-of-birth proof","我已遮住生日以外的所有個人資料。":"I have covered all personal information except my date of birth.",
      "以實際配戴與合身資訊為主；不確定的欄位可以留白。公開資料不包含持鑰者姓名或聯絡方式。":"Enter practical wear and fit details. Leave uncertain fields blank. Public data never includes a keyholder's name or contact details.",
      "球環式":"Ball-trap","全腰帶式":"Full belt","穿刺固定式":"Piercing-secured","客製式":"Custom","無品牌／通用款":"Unbranded / generic","客製製作":"Custom-made",
      "樹脂／尼龍":"Resin / nylon","不鏽鋼":"Stainless steel","鈦":"Titanium","矽膠":"Silicone","封閉式":"Closed","開放式":"Open",
      "極短／平面式":"Ultra-short / flat","解剖曲線式":"Anatomical curve","圓環":"Round ring","人體工學環":"Ergonomic ring","雙環":"Double ring","鉸鏈環":"Hinged ring","客製":"Custom",
      "球環固定":"Ball-trap","腰帶固定":"Belt-secured","穿刺固定":"Piercing-secured","合身":"Good fit","偏緊":"Tight","偏鬆":"Loose","尚在調整":"Still adjusting",
      "不公開":"Not public","已割包皮":"Circumcised","未割包皮":"Uncircumcised","掛鎖":"Padlock","內嵌鎖":"Integrated lock","一次性編號鎖":"Numbered security seal",
      "偶爾配戴":"Occasional","白天配戴":"Daytime","夜間配戴":"Nighttime","長時間配戴":"Extended wear","初次嘗試":"First time","入門":"Beginner","有經驗":"Experienced","長期配戴":"Long-term wearer",
      "自主管理":"Self-managed","有固定持鑰者":"Regular keyholder","遠端持鑰":"Remote keyholder","共同管理":"Shared management","選擇上鎖日期":"Select lock date",
      "選擇預計開鎖日期":"Select expected unlock date","無期限":"Indefinite","私人":"Private",

      "頸部／身份":"Neck / identity","項圈":"Collar","皮革項圈":"Leather collar","金屬項圈":"Metal collar","犬牌":"Dog tag","項圈＋犬牌":"Collar + dog tag","項圈＋牽繩":"Collar + leash",
      "手部／束縛":"Hands / restraints","手銬":"Handcuffs","皮革手銬":"Leather cuffs","軟式束縛帶":"Soft restraints","腳銬":"Ankle cuffs","手腕束帶":"Wrist cuffs",
      "胸部":"Chest","乳夾":"Nipple clamps","鏈式乳夾":"Chain nipple clamps","可調式乳夾":"Adjustable nipple clamps","乳環／裝飾夾":"Decorative nipple clips",
      "小型肛塞":"Small plug","一般肛塞":"Standard plug","尾巴肛塞":"Tail plug","感官":"Sensory","眼罩":"Blindfold","耳罩":"Earmuffs","嘴部配件／口枷":"Mouth accessory / gag",
      "BDSM 展示":"BDSM display","拍板":"Clapperboard","鞭子":"Whip","藤條":"Cane","教鞭":"Pointer","拍打器":"Paddle","羽毛棒":"Feather wand","角色":"Roleplay","犬耳":"Dog ears","外掛式犬尾":"Wearable dog tail",
      "標示公開的資料會顯示給已登入會員。":"Fields marked public are visible to signed-in members.","我已年滿 18 歲，並確認會員帳號由我本人使用。":"I am at least 18 and confirm this account is for my own use.",
      "我已閱讀並同意":"I have read and agree to","及":"and","；我同意標示為「公開」的已填資料顯示給平台會員。":"; I agree that completed fields marked Public may be shown to members.",
      "完成註冊並進入任務":"Complete registration","已登入":"Signed in","後台管理":"Admin","通知":"Notifications","問題回饋":"Feedback","編輯公開檔案":"Edit public profile","登出":"Sign out",
      "上傳驗證任務":"Upload verification task","提供任務想法":"Suggest a task","大家的驗證紀錄":"Community verification records","包含你的提交，最新紀錄優先。":"Includes your submissions, newest first.",
      "僅限年滿 18 歲":"Adults 18+ only","平台使用須知與懲處規範":"Platform rules and penalties","驗證任務碼":"Verification code task","載入今日任務中…":"Loading today's task…",
      "🔞 僅限年滿 18 歲且自願參與":"🔞 Adults 18+ and voluntary participation only","請只在私密、安全、無第三者可見的空間執行。若出現疼痛、暈眩、失去平衡或任何不適，請立即停止並放棄本次任務。":"Perform tasks only in a private, safe space unseen by others. Tasks may involve nudity. Stop immediately if you feel pain, dizziness, loss of balance or any discomfort.",
      "提交照片":"Submit photo","登入會員可見":"Visible to signed-in members","選擇圖片（JPEG、PNG、WebP，12 MB 以內）":"Choose an image (JPEG, PNG or WebP, up to 12 MB)",
      "LOCKSPACE · 任務驗證浮水印已嵌入":"LOCKSPACE · Verification watermark embedded","我已年滿 18 歲，是照片中的本人或取得所有入鏡成年人的明確同意，並同意將照片提供給已註冊會員驗證。":"I am at least 18, am the person shown or have explicit consent from every adult shown, and agree to share the image with registered members for verification.",
      "送出驗證紀錄":"Submit verification","限制級內容警告":"Adult content warning","本平台僅限年滿 18 歲者使用。":"This platform is for adults aged 18 or older only.",
      "內容可能包含成人性主題、裸露、私密影像及 BDSM／貞操鎖相關資訊，不適合兒童或少年瀏覽。":"Content may include adult themes, nudity, intimate images, BDSM and chastity-device information. It is not suitable for minors.",
      "使用者必須自願參與、尊重同意與隱私，且不得上傳未成年人、未經同意影像或可識別他人的個人資料。違規內容可能被移除，帳號可能受到限制、暫停或永久停權。":"Participation must be voluntary and respect consent and privacy. Never upload minors, non-consensual images or identifying personal data. Violations may lead to removal, restriction, suspension or a permanent ban.",
      "選擇繼續即表示你確認已年滿 18 歲，並同意遵守上述政策與規範。":"By continuing, you confirm that you are at least 18 and agree to follow these policies and rules.","離開":"Leave","我已年滿 18 歲並同意":"I am 18+ and agree",
      "會員資料":"Member profile","關閉":"Close","通知與版本更新":"Notifications and updates","版本更新":"Release notes","版本編號規則":"Version numbering","主版本號":"Major","次版本號":"Minor","修訂號":"Patch",
      "：不相容的 API 或資料契約修改。":": incompatible API or data-contract changes.","：向下相容的新功能。":": backward-compatible features.","：向下相容的問題修正。":": backward-compatible fixes.",
      "歡迎提出拍攝地點或驗證方式建議，管理員會查看與評估。每日抽選為驗證碼或鎖具外觀兩種。":"After administrator approval, this may enter the user-submitted daily-task pool.","任務內容":"Task details","送出想法":"Submit idea",
      "日":"Sun","一":"Mon","二":"Tue","三":"Wed","四":"Thu","五":"Fri","六":"Sat","取消":"Cancel","這位會員的資料目前無法查看。":"This member's profile is unavailable.","會員":"Member",
      "鎖具品牌":"Device brand","籠體尺寸":"Cage dimensions","包皮狀態":"Circumcision status","公開備註":"Public note","這位會員尚未填寫公開資料。":"This member has not added public profile details.",
      "無法讀取會員資料，請檢查網路後再試。":"Unable to load member data. Check your connection and try again.","此會員帳號已停用。":"This member account has been disabled.",
      "註冊者必須年滿 18 歲。":"You must be at least 18 to register.","請選擇膚色與身材。":"Select a skin tone and body type.","預計開鎖日期不能早於上鎖日期。":"The expected unlock date cannot be earlier than the lock date.",
      "無法送出審核，請稍後再試。":"Unable to submit the review. Try again later.","已送出檢舉":"Report submitted","檢舉失敗，請重試":"Report failed. Try again.","檢舉此任務":"Report this task"
    };
    const TASK_EN = {
      "站直":"stand upright","自然站好":"stand naturally","雙腿併攏站好":"stand with your legs together","雙腿分開站好":"stand with your legs apart","背靠牆站好":"stand with your back against a wall","面向牆壁站好":"stand facing a wall","保持彎腰站姿":"hold a bent-over standing pose","保持半蹲姿勢":"hold a half-squat","保持深蹲姿勢":"hold a deep squat","單膝跪下":"kneel on one knee","雙膝跪好":"kneel on both knees","以正坐跪姿坐好":"sit upright in a kneeling pose","雙膝分開跪好":"kneel with your knees apart","在床邊雙膝跪好":"kneel beside the bed","面向牆壁跪好":"kneel facing a wall","坐在椅子上":"sit on a chair","坐在床沿":"sit on the edge of the bed","坐在地板上":"sit on the floor","盤腿坐好":"sit cross-legged","坐好並將雙腿向前伸直":"sit with both legs extended forward","趴好":"lie face down","仰躺":"lie on your back","以雙手雙膝撐地":"support yourself on your hands and knees",
      "雙手自然垂下":"let both hands hang naturally","雙手放在大腿上":"place both hands on your thighs","雙手放在膝蓋上":"place both hands on your knees","雙手放在腰間":"place both hands at your waist","雙手叉腰":"put both hands on your hips","雙手交叉放在胸前":"cross both arms over your chest","雙手放在頭頂":"place both hands on top of your head","雙手交扣放在後腦":"interlace both hands behind your head","雙手高舉":"raise both hands","雙手放到身後":"place both hands behind your back","雙手在背後交扣":"interlace both hands behind your back","雙手貼牆":"place both hands against the wall","單手放在後腦":"place one hand behind your head","雙手扶床":"hold the bed with both hands","雙手扶椅背":"hold the chair back with both hands","雙手撐地":"place both hands on the floor","雙手向前伸直":"extend both hands forward",
      "正面面向鏡頭":"face the camera","背對鏡頭":"turn your back to the camera","左側身面向鏡頭":"show your left side to the camera","右側身面向鏡頭":"show your right side to the camera","以四十五度斜側角度面向鏡頭":"face the camera at a 45-degree angle","面向鏡子":"face a mirror","背對鏡子並讓鏡面入鏡":"turn your back to a mirror and include the reflection","面向牆壁":"face the wall","直視鏡頭":"look directly at the camera","看向左側":"look to the left","看向右側":"look to the right",
      "全裸，只保留貞操鎖":"be nude except for the chastity device","只穿短襪":"wear only ankle socks","只穿長襪":"wear only long socks","只穿四角褲":"wear only boxer briefs","只穿三角褲":"wear only briefs","只穿後空內褲":"wear only open-back underwear","只圍浴巾或毛巾":"wear only a bath towel","指定動作":"Assigned action","程序生成":"Generated","佩戴":"wear ","讓":"keep ","清楚入鏡":" clearly visible in the frame","今日指定動作":"Today's assigned action",
      "將今日隨機任務碼寫在紙條上，與鎖具外觀同框拍照。":"Write today's random task code on paper and photograph it in the same frame as the device."
    };
    Object.assign(COMPLETE_EN, TASK_EN);
    Object.assign(TRANSLATIONS.en, COMPLETE_EN, {
      "我的帳號": "My account",
      "抽選今日驗證": "Draw today’s verification task",
      "鎖具外觀":"Device photo",
      "今天的 Lockspace": "Today on Lockspace",
      "今天的任務，從這裡開始": "Start with today's task",
      "先看看今日任務，或分享你的新點子。": "See today's task or share a new idea."
    });
    Object.assign(TRANSLATIONS.ja, {
      "身高":"身長", "體重":"体重", "身材":"体型", "精實":"引き締まった", "壯碩":"がっしり",
      "微肉":"ややふっくら", "豐滿":"ふくよか", "小麥":"小麦色", "偏白":"やや色白",
      "穿刺固定式":"ピアス固定式", "穿刺固定":"ピアス固定", "球環式":"ボールトラップ式",
      "球環固定":"ボールリング固定", "無品牌／通用款":"ノーブランド／汎用品",
      "客製製作":"オーダーメイド", "封閉式":"クローズド型", "開放式":"オープン型",
      "圓環":"円形リング", "合身":"適合", "公開備註":"公開メモ", "共同管理":"共同管理",
      "有固定持鑰者":"固定の鍵管理者あり", "遠端持鑰":"遠隔の鍵管理者",
      "上傳只露出生日的證件照片。請遮住姓名、證號、地址、照片與其他資料。":"生年月日だけが見える本人確認書類の写真をアップロードしてください。氏名、番号、住所、顔写真、その他の情報は隠してください。",
      "我已遮住生日以外的所有個人資料。":"生年月日以外の個人情報をすべて隠しました。",
      "背靠牆站好":"壁に背中をつけて立つ", "趴好":"うつ伏せになる",
      "雙手自然垂下":"両腕を自然に下ろす", "雙手高舉":"両手を上げる",
      "將今日隨機任務碼寫在紙條上，與鎖具外觀同框拍照。":"今日のランダムなタスクコードを紙に書き、装着中のデバイスと同じ画面に収めて撮影してください。"
    });
    const LOCALIZED_CORE = {
      "zh-Hans":{"私人任務與會員驗證空間。":"私人任务与会员验证空间。","帳號":"账号","密碼":"密码","確認密碼":"确认密码","登入並繼續":"登录并继续","下一步：填寫個人資料":"下一步：填写个人资料","完成會員註冊資料":"完成会员注册资料","建立你的會員檔案。":"建立你的会员档案。","公開顯示名稱":"公开显示名称","生日":"生日","生日查驗":"生日查验","證件生日照片":"证件生日照片","上傳驗證任務":"上传验证任务","提供任務想法":"提供任务想法","大家的驗證紀錄":"大家的验证记录","會員資料":"会员资料","版本更新":"版本更新","儲存會員資料":"保存会员资料","提交照片":"提交照片","送出驗證紀錄":"提交验证记录","尺寸與合身":"尺寸与合身","配戴狀態":"佩戴状态","通知與版本更新":"通知与版本更新"},
      ja:{"私人任務與會員驗證空間。":"非公開タスクと会員認証のスペース。","帳號":"ユーザー名","密碼":"パスワード","確認密碼":"パスワード確認","登入並繼續":"ログインして続行","下一步：填寫個人資料":"次へ：プロフィール入力","完成會員註冊資料":"会員プロフィールを完成","建立你的會員檔案。":"会員プロフィールを作成します。","公開顯示名稱":"公開表示名","生日":"生年月日","生日查驗":"年齢確認","證件生日照片":"生年月日の証明","上傳驗證任務":"認証タスクをアップロード","提供任務想法":"タスクを提案","大家的驗證紀錄":"みんなの認証記録","會員資料":"会員プロフィール","版本更新":"更新履歴","儲存會員資料":"プロフィールを保存","提交照片":"写真を送信","送出驗證紀錄":"認証記録を送信","通知與版本更新":"通知と更新","上鎖日期":"施錠日","預計開鎖日期":"解除予定日","提交照片":"写真を提出"},
      ko:{"私人任務與會員驗證空間。":"비공개 과제와 회원 인증 공간입니다.","帳號":"사용자 이름","密碼":"비밀번호","確認密碼":"비밀번호 확인","登入並繼續":"로그인하고 계속","下一步：填寫個人資料":"다음: 프로필 작성","完成會員註冊資料":"회원 프로필 완성","建立你的會員檔案。":"회원 프로필을 만드세요.","公開顯示名稱":"공개 표시 이름","生日":"생년월일","生日查驗":"나이 확인","證件生日照片":"생년월일 증명","上傳驗證任務":"인증 과제 업로드","提供任務想法":"과제 제안","大家的驗證紀錄":"회원 인증 기록","會員資料":"회원 프로필","版本更新":"업데이트","儲存會員資料":"프로필 저장","提交照片":"사진 제출","送出驗證紀錄":"인증 기록 제출","通知與版本更新":"알림 및 업데이트"},
      th:{"正在確認登入狀態…":"กำลังตรวจสอบสถานะการเข้าสู่ระบบ…","私人任務與會員驗證空間。":"พื้นที่งานส่วนตัวและการยืนยันสมาชิก","帳號登入":"เข้าสู่ระบบ","註冊會員":"สมัครสมาชิก","帳號":"ชื่อผู้ใช้","密碼":"รหัสผ่าน","確認密碼":"ยืนยันรหัสผ่าน","登入並繼續":"เข้าสู่ระบบและดำเนินการต่อ","下一步：填寫個人資料":"ถัดไป: กรอกโปรไฟล์","完成會員註冊資料":"กรอกข้อมูลสมาชิกให้ครบ","建立你的會員檔案。":"สร้างโปรไฟล์สมาชิกของคุณ","公開顯示名稱":"ชื่อที่แสดงสาธารณะ","生日":"วันเกิด","生日查驗":"ยืนยันอายุ","證件生日照片":"หลักฐานวันเกิด","上傳驗證任務":"อัปโหลดงานยืนยัน","提供任務想法":"เสนอไอเดียงาน","大家的驗證紀錄":"บันทึกการยืนยันของสมาชิก","會員資料":"โปรไฟล์สมาชิก","版本更新":"บันทึกการอัปเดต","儲存會員資料":"บันทึกโปรไฟล์","提交照片":"ส่งรูปภาพ","送出驗證紀錄":"ส่งบันทึกการยืนยัน","通知與版本更新":"การแจ้งเตือนและอัปเดต","尺寸與合身":"ขนาดและความพอดี","配戴狀態":"สถานะการสวมใส่"},
      vi:{"正在確認登入狀態…":"Đang kiểm tra trạng thái đăng nhập…","私人任務與會員驗證空間。":"Không gian nhiệm vụ riêng tư và xác minh thành viên.","帳號登入":"Đăng nhập","註冊會員":"Đăng ký","帳號":"Tên người dùng","密碼":"Mật khẩu","確認密碼":"Xác nhận mật khẩu","登入並繼續":"Đăng nhập và tiếp tục","下一步：填寫個人資料":"Tiếp theo: hoàn tất hồ sơ","完成會員註冊資料":"Hoàn tất hồ sơ thành viên","建立你的會員檔案。":"Tạo hồ sơ thành viên của bạn.","公開顯示名稱":"Tên hiển thị công khai","生日":"Ngày sinh","生日查驗":"Xác minh tuổi","證件生日照片":"Bằng chứng ngày sinh","上傳驗證任務":"Tải lên nhiệm vụ xác minh","提供任務想法":"Đề xuất nhiệm vụ","大家的驗證紀錄":"Hồ sơ xác minh cộng đồng","會員資料":"Hồ sơ thành viên","版本更新":"Bản cập nhật","儲存會員資料":"Lưu hồ sơ","提交照片":"Gửi ảnh","送出驗證紀錄":"Gửi hồ sơ xác minh","通知與版本更新":"Thông báo và cập nhật"},
      id:{"正在確認登入狀態…":"Memeriksa status masuk…","私人任務與會員驗證空間。":"Ruang tugas pribadi dan verifikasi anggota.","帳號登入":"Masuk","註冊會員":"Daftar","帳號":"Nama pengguna","密碼":"Kata sandi","確認密碼":"Konfirmasi kata sandi","登入並繼續":"Masuk dan lanjutkan","下一步：填寫個人資料":"Berikutnya: lengkapi profil","完成會員註冊資料":"Lengkapi profil anggota","建立你的會員檔案。":"Buat profil anggota Anda.","公開顯示名稱":"Nama tampilan publik","生日":"Tanggal lahir","生日查驗":"Verifikasi usia","證件生日照片":"Bukti tanggal lahir","上傳驗證任務":"Unggah tugas verifikasi","提供任務想法":"Sarankan tugas","大家的驗證紀錄":"Catatan verifikasi komunitas","會員資料":"Profil anggota","版本更新":"Pembaruan","儲存會員資料":"Simpan profil","提交照片":"Kirim foto","送出驗證紀錄":"Kirim catatan verifikasi","通知與版本更新":"Notifikasi dan pembaruan"},
      eo:{"私人任務與會員驗證空間。":"Privata spaco por taskoj kaj membra konfirmo.","帳號":"Uzantnomo","密碼":"Pasvorto","確認密碼":"Konfirmu pasvorton","登入並繼續":"Ensalutu kaj daŭrigu","下一步：填寫個人資料":"Sekva: kompletigu profilon","完成會員註冊資料":"Kompletigu membran profilon","建立你的會員檔案。":"Kreu vian membran profilon.","公開顯示名稱":"Publika montronomo","生日":"Naskiĝdato","生日查驗":"Aĝkonfirmo","證件生日照片":"Pruvo de naskiĝdato","上傳驗證任務":"Alŝutu konfirman taskon","提供任務想法":"Proponu taskon","大家的驗證紀錄":"Komunumaj konfirmoj","會員資料":"Membra profilo","版本更新":"Eldonaj notoj","儲存會員資料":"Konservu profilon","提交照片":"Sendu foton","送出驗證紀錄":"Sendu konfirman registron","通知與版本更新":"Sciigoj kaj ĝisdatigoj"}
    };
    Object.entries(LOCALIZED_CORE).forEach(([language, values]) => Object.assign(TRANSLATIONS[language], values));
    const EXTRA_LOCALIZED = {
      "zh-Hans":{"限制級內容警告":"成人内容警告","隱私權政策":"隐私权政策","平台使用須知、條款與懲處規範":"平台使用须知、条款与处罚规范","後台管理":"后台管理","通知":"通知","問題回饋":"问题反馈","登出":"退出登录","關閉":"关闭","取消":"取消"},
      ja:{"限制級內容警告":"成人向けコンテンツの警告","隱私權政策":"プライバシーポリシー","平台使用須知、條款與懲處規範":"利用規約・コミュニティルール・処分","後台管理":"管理","通知":"通知","問題回饋":"フィードバック","登出":"ログアウト","關閉":"閉じる","取消":"キャンセル"},
      ko:{"限制級內容警告":"성인 콘텐츠 경고","隱私權政策":"개인정보 처리방침","平台使用須知、條款與懲處規範":"이용약관, 커뮤니티 규칙 및 제재","後台管理":"관리","通知":"알림","問題回饋":"피드백","登出":"로그아웃","關閉":"닫기","取消":"취소"},
      th:{"限制級內容警告":"คำเตือนเนื้อหาสำหรับผู้ใหญ่","隱私權政策":"นโยบายความเป็นส่วนตัว","平台使用須知、條款與懲處規範":"ข้อกำหนด กฎชุมชน และบทลงโทษ","後台管理":"ผู้ดูแลระบบ","通知":"การแจ้งเตือน","問題回饋":"ข้อเสนอแนะ","登出":"ออกจากระบบ","關閉":"ปิด","取消":"ยกเลิก"},
      vi:{"限制級內容警告":"Cảnh báo nội dung người lớn","隱私權政策":"Chính sách quyền riêng tư","平台使用須知、條款與懲處規範":"Điều khoản, quy tắc cộng đồng và hình phạt","後台管理":"Quản trị","通知":"Thông báo","問題回饋":"Phản hồi","登出":"Đăng xuất","關閉":"Đóng","取消":"Hủy"},
      id:{"限制級內容警告":"Peringatan konten dewasa","隱私權政策":"Kebijakan Privasi","平台使用須知、條款與懲處規範":"Ketentuan, aturan komunitas, dan sanksi","後台管理":"Admin","通知":"Notifikasi","問題回饋":"Masukan","登出":"Keluar","關閉":"Tutup","取消":"Batal"},
      eo:{"限制級內容警告":"Averto pri plenkreska enhavo","隱私權政策":"Privateca Politiko","平台使用須知、條款與懲處規範":"Kondiĉoj, komunumaj reguloj kaj punoj","後台管理":"Administrado","通知":"Sciigoj","問題回饋":"Reago","登出":"Elsaluti","關閉":"Fermi","取消":"Nuligi"}
    };
    Object.entries(EXTRA_LOCALIZED).forEach(([language, values]) => Object.assign(TRANSLATIONS[language], values));
    Object.assign(TRANSLATIONS.en, {
      "重新設計登入入口與會員首頁，讓每日任務、任務提案與最新驗證動態更容易找到。":"Redesigned member access and home so daily tasks, task ideas, and recent verification activity are easier to find.",
      "加入更清楚的功能亮點與加入引導，新會員可以更快了解 Lockspace 的玩法。":"Added clearer feature highlights and onboarding so new members can understand Lockspace faster.",
      "繁體中文介面改用台灣常用詞彙，並統一會員可見的操作文字。":"Updated Traditional Chinese wording to common Taiwan usage and standardized member-facing labels."
    });
    return TRANSLATIONS;
})();
