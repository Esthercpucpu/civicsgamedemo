/* 新聞守門人｜內容資料
   要改文字、題目、回答、圖片，改這個檔就好，不用動 js/app.js。
   注意：traffic、police、labor、leaflet、delivery、family 這六個英文代號是程式用的，不要改。 */

/* ===== 兩家新聞台 =====
   chip  ：選台後顯示在右上角的小標籤
   paper ：印在報紙頭版上的新聞台名稱
   bg    ：右上角小標籤的底色
   key   ：新聞台代號 */
const stations = {
    labor:  { chip: 'A 新聞台・勞權', paper: '【勞權視角】A 新聞台', bg: '#f7d9d1', key: 'A' },
    public: { chip: 'B 新聞台・秩序', paper: '【社會秩序視角】B 新聞台', bg: '#dbe8ef', key: 'B' }
};

/* ===== 六位受訪者 =====
   title      ：採訪視窗的標題，也是手札與引用時的來源名稱
   badge      ：採訪視窗左上角的立場標籤
   badgeClass ：立場標籤的顏色（Tailwind 類別）
   bias       ：這位受訪者的證言算哪一邊。-1＝同理勞權，0＝中立事實，1＝大眾不便
   zoomImage  ：採訪視窗上方的特寫圖
   avatar     ：對話中受訪者說話時的圓形頭貼（從特寫圖裁出來的正方形小圖）
   greeting   ：打開採訪視窗時受訪者的第一句話
   questions  ：可以問的問題（q）和對應的回答（a），會依這裡的順序列出 */
const hotspotsData = {
    traffic: {
        title: "受阻公車司機與乘客",
        badge: "同理大眾不便",
        badgeClass: "bg-[#e0f2fe] text-blue-800 border-2 border-cozy-charcoal",
        bias: 1,
        zoomImage: "images/bus.webp",
        avatar: "images/avatar-traffic.webp",
        greeting: "「叭叭！路口封死了，整車趕著上班上學的通勤族都卡在這裡，大家真的很困擾！」",
        questions: [
            {
                q: "請問塞車耽誤了大家多久時間？",
                a: "我們這班 208 號公車卡在這裡快 40 分鐘了！車上很多要趕去考期中考的高中生跟上班族，大家真的急得像熱鍋上的螞蟻，非常無奈！"
            },
            {
                q: "理解罷工者的訴求嗎，還是覺得被無辜波及？",
                a: "我們能同理勞工過勞辛苦，但大家也要生活啊！無預警把主要幹道封死，讓我們這些無辜的通勤民眾買單受害，真的讓人很生氣也很無奈。"
            },
            {
                q: "有向公司或警方尋求其他改道協助嗎？",
                a: "剛才公車調度站傳訊說周邊路口全都回堵了，警方雖然引導改道，但公車體積大根本轉不出去，只能原地苦等抗議結束。"
            }
        ]
    },
    police: {
        title: "現場管制治安警察",
        badge: "維護社會秩序",
        badgeClass: "bg-[#fff9f0] text-cozy-charcoal border-2 border-cozy-charcoal",
        bias: 0,
        zoomImage: "images/police.webp",
        avatar: "images/avatar-police.webp",
        greeting: "「我們警方在現場排成防線，目的是維護現場治安與用路人改道安全，同時確保憲法保障的罷工表達權。」",
        questions: [
            {
                q: "警方目前的交通管制作為為何？",
                a: "我們在周邊三個主要交叉路口架設拒馬與改道告示牌，並出動 30 名警力進行現場車流疏導，確保後方車輛能及早右轉繞道。"
            },
            {
                q: "現場警民衝突情況是否獲得控制？",
                a: "目前陳抗過程理性和平，罷工民眾靜坐表達訴求。警方秉持『保障合法表達、維持社會秩序』的原則，暫未發生強烈推擠。"
            },
            {
                q: "對於受阻民眾的抱怨，警方如何處理？",
                a: "我們非常理解民眾趕時間的焦慮，因此現場派有交通警察協助計程車與機車掉頭，設法降低對大眾日常的衝擊。"
            }
        ]
    },
    labor: {
        title: "罷工代表陳大哥與群眾",
        badge: "同理勞方權益",
        badgeClass: "bg-[#fee2e2] text-red-800 border-2 border-cozy-charcoal",
        bias: -1,
        zoomImage: "images/labor-group.webp",
        avatar: "images/avatar-labor.webp",
        greeting: "「實習記者你好，我們身後有這麼多沒日沒夜過勞的夥伴。大家是真的撐不住了，才會站出來爭取生存尊嚴。」",
        questions: [
            {
                q: "請問你們集體抗爭的核心訴求是什麼？",
                a: "我們訴求非常明確：停止無限期變相加班、強制輪班間隔必須恢復為至少 11 小時！我們不是要多拿加班費，我們只要合理的休息時間！"
            },
            {
                q: "連續超時加班，對技術員身體健康造成什麼負擔？",
                a: "我們廠區已經有兩位年輕技術員因為連續大夜班心律不整送醫了！大家每天靠提神飲料硬撐，體力與精神都到了崩潰邊緣。"
            },
            {
                q: "這次靜坐導致交通癱瘓，想對受阻大眾說什麼？",
                a: "我們對於造成公車乘客與外送員的不便，感到萬分抱歉與愧疚。但如果我們不站出來，下一個倒在工作崗位上的可能就是我們！"
            }
        ]
    },
    leaflet: {
        title: "地上散落的政策傳單",
        badge: "中立政策事實",
        badgeClass: "bg-[#fef3c7] text-amber-800 border-2 border-cozy-charcoal",
        bias: 0,
        zoomImage: "images/policy-leaflet.webp",
        avatar: "images/avatar-leaflet.webp",
        greeting: "（現場散落著新舊勞動工時上限比照傳單，紀錄著淡旺季彈性調整與排班間隔條文爭議。）",
        questions: [
            {
                q: "解讀傳單上的新舊修法差異？",
                a: "傳單顯示草案擬將輪班間隔從原先嚴格的 11 小時放寬至『經工會同意得縮短為 8 小時』，並允許淡旺季工時實施季度總量調盤。"
            },
            {
                q: "資方與勞方對『彈性工時』的主要歧見何在？",
                a: "資方認為彈性工時能提升產業國際競爭力與接單彈性；勞方則指出臺灣工會覆蓋率低，『勞資協商』往往變成資方單方面強行排班。"
            },
            {
                q: "傳單上記錄的各界學者意見為何？",
                a: "勞動法學者在傳單摘要中警告：若缺乏配套監督機制，輪班間隔 8 小時除去通勤與洗漱，勞工實際睡眠可能不足 5 小時。"
            }
        ]
    },
    delivery: {
        title: "焦急的外送員",
        badge: "同理大眾不便",
        badgeClass: "bg-[#e0f2fe] text-blue-800 border-2 border-cozy-charcoal",
        bias: 1,
        zoomImage: "images/delivery.webp",
        avatar: "images/avatar-delivery.webp",
        greeting: "「道路全被封死，我這單快超時了！被系統停權扣款的話，我今天一天就白跑了啊...」",
        questions: [
            {
                q: "封路對你們自僱外送員的生計衝擊有多大？",
                a: "我這趟外送已經延誤 25 分鐘了！平臺系統只要超時就會判定違規並扣減本單報酬，甚至可能被停權一整天，我們一整天的飯錢就泡湯了！"
            },
            {
                q: "有什麼想對抗議群眾發聲的嗎？",
                a: "大家都是基層勞工，我理解你們過勞的痛苦。但能不能留出一條機車通道？不要讓另一群同樣在底層奔波賺辛苦錢的人受牽連！"
            },
            {
                q: "目前打算如何處理這張延誤的訂單？",
                a: "我現在只能徒步跑過拒馬送餐，但箱子裡的熱湯都快放涼了。顧客剛才發訊息威脅給負評，真的讓人好心酸。"
            }
        ]
    },
    family: {
        title: "小帳篷與罷工家屬媽媽",
        badge: "同理勞方權益",
        badgeClass: "bg-[#fee2e2] text-red-800 border-2 border-cozy-charcoal",
        bias: -1,
        zoomImage: "images/family-tent.webp",
        avatar: "images/avatar-family.webp",
        greeting: "「孩子在帳篷裡剛睡著...我們想要的真的很卑微，就是懇求丈夫今晚能健全、提早回家睡上一覺。」",
        questions: [
            {
                q: "家人默默陪著在街頭抗爭的心情是什麼？",
                a: "看著丈夫每天回家累到連飯都吃不下就倒在沙發上，我真的很心疼。今天帶著孩子來，就是想給他力量，讓他知道家裡永遠支持他。"
            },
            {
                q: "希望資方與社會給予什麼樣的體諒？",
                a: "我們想要的真的很卑微...不是要發大財，只是希望爸爸能每天平安、健全地回家，陪孩子講講睡前故事，擁有一個正常的家庭生活。"
            },
            {
                q: "夜晚在帳篷裡過夜情況還好嗎？",
                a: "街頭夜風很冷，但我給北鼻包了厚睡袋。身邊許多工會家屬也互相分享熱水與薑湯，大家的這份凝聚力讓我們備感溫暖。"
            }
        ]
    }
};

/* ===== 報紙頭版插圖 =====
   image   ：頭版上的插圖檔
   bg      ：插圖後面的底色
   caption ：插圖下方的圖說
   labor 給 A 新聞台用，public 給 B 新聞台用。 */
const frontPageArt = {
    labor:  { image: "images/labor-group.webp", bg: "#fee2e2", caption: "【頭條現場特寫】連續夜班迫近生理極限，技術員集體靜坐捍衛尊嚴" },
    public: { image: "images/bus.webp",         bg: "#e0f2fe", caption: "【頭條現場特寫】無預警封鎖癱瘓通勤巴士，市民生計遭連帶中斷" }
};

/* ===== 寫稿頁「選類別組稿」：報導角度 =====
   label    ：角度名稱
   desc     ：角度的一句說明
   headline ：選了這個角度後的主標題。labor 給 A 新聞台、public 給 B 新聞台，同一個角度兩台下標不同
   opening  ：導言的第一句。只寫現場看得到的事，不需要採訪誰就能用 */
const reportAngles = [
    {
        id: 'health', label: '勞工健康', desc: '過勞與休息時間',
        headline: { labor: '輪班過勞撐不住，技術員靜坐要求休息權', public: '技術員控訴過勞上街頭，勞資爭議待解' },
        opening: '技術員走上街頭靜坐罷工，控訴長期輪班過勞，要求合理的休息時間。'
    },
    {
        id: 'commute', label: '通勤影響', desc: '封路對民眾的衝擊',
        headline: { labor: '過勞逼上街頭，罷工與通勤難題同時浮現', public: '罷工封路交通受阻，通勤族與外送員受困' },
        opening: '技術員在主要幹道靜坐罷工，周邊交通受阻，通勤民眾與外送員的行程受到影響。'
    },
    {
        id: 'policy', label: '政策爭議', desc: '輪班間隔怎麼修',
        headline: { labor: '輪班間隔爭議延燒，技術員上街反對縮短休息', public: '輪班間隔修法起爭議，勞資各有主張' },
        opening: '技術員走上街頭靜坐罷工，輪班間隔與彈性工時的修法方向成為爭議焦點。'
    },
    {
        id: 'order', label: '警方處置', desc: '現場秩序怎麼維持',
        headline: { labor: '技術員靜坐表達訴求，警方到場維持秩序', public: '罷工現場設管制線，警方疏導周邊車流' },
        opening: '技術員在主要幹道靜坐罷工，警方到場管制，維持周邊交通與現場秩序。'
    }
];

/* ===== 寫稿頁「選類別組稿」：可以選的事實 =====
   每位受訪者一組，採訪過這個人才會出現。內容都出自上面 hotspotsData 的回答，改回答時這裡要跟著改。
   name  ：選單上顯示的簡稱
   says  ：引用這個人的證言時，放在引號前面的說法
   short ：按鈕上的短句，也會用來組成副標題
   text  ：寫進導言的完整句子 */
const reportSources = {
    traffic: { name: '公車司機與乘客', says: '受阻的公車司機表示', facts: [
        { id: 'bus40', short: '公車受困近 40 分鐘', text: '一班 208 號公車在現場受困近 40 分鐘，車上有許多趕考的高中生與上班族。' },
        { id: 'jam', short: '周邊路口全回堵', text: '公車司機轉述，周邊路口全都回堵，公車體積大，難以改道。' }
    ] },
    police: { name: '現場警察', says: '現場警察表示', facts: [
        { id: 'police30', short: '警方出動 30 名警力', text: '警方在周邊三個主要路口架設拒馬與改道告示牌，並出動 30 名警力疏導車流。' },
        { id: 'peace', short: '陳抗過程理性和平', text: '警方表示，目前陳抗過程理性和平，暫未發生強烈推擠。' }
    ] },
    labor: { name: '罷工代表', says: '罷工代表陳大哥表示', facts: [
        { id: 'rest11', short: '要求間隔至少 11 小時', text: '罷工代表要求停止無限期變相加班，並將輪班間隔恢復為至少 11 小時。' },
        { id: 'hospital', short: '兩名技術員送醫', text: '罷工代表指出，廠區已有兩名年輕技術員因連續大夜班心律不整送醫。' }
    ] },
    leaflet: { name: '政策傳單', says: '記者在採訪手札記下', facts: [
        { id: 'draft8', short: '間隔擬可縮短為 8 小時', text: '政策傳單顯示，草案擬將 11 小時的輪班間隔，放寬為經工會同意得縮短為 8 小時。' },
        { id: 'sleep5', short: '學者憂睡眠不足 5 小時', text: '傳單上的勞動法學者警告，間隔 8 小時若扣除通勤與洗漱，勞工實際睡眠可能不足 5 小時。' },
        { id: 'capital', short: '資方稱有助接單彈性', text: '資方認為，彈性工時能提升產業競爭力與接單彈性。' }
    ] },
    delivery: { name: '外送員', says: '受影響的外送員表示', facts: [
        { id: 'late25', short: '外送延誤 25 分鐘', text: '一名外送員的訂單已延誤 25 分鐘，可能被平臺扣減報酬，甚至停權一整天。' },
        { id: 'lane', short: '外送員盼留機車通道', text: '外送員表示理解勞工過勞的痛苦，但希望現場留出一條機車通道。' }
    ] },
    family: { name: '罷工者家屬', says: '到場陪伴的家屬表示', facts: [
        { id: 'camp', short: '家屬帶孩子到場支持', text: '有罷工者的家屬帶著孩子到場支持，孩子就睡在街頭的帳篷裡。' },
        { id: 'tired', short: '丈夫累到吃不下飯', text: '一名家屬說，丈夫每天回家累到連飯都吃不下，就倒在沙發上。' }
    ] }
};
const REPORT_FACT_MIN = 2, REPORT_FACT_MAX = 3;

/* ===== 手機直式：街景切成三段 =====
   街景圖的座標是 1236×708。手機直式一次只看其中一段，用左右箭頭切換。
   x     ：這一段從街景的哪個橫向位置開始
   label ：這一段上方顯示的名稱
   PANEL_W／PANEL_Y／PANEL_H：每一段的寬度、從上方多少開始、高度。換街景圖時要跟著調整。 */
const scenePanels = [
    { x: 0,   label: '① 受阻的公車' },
    { x: 405, label: '② 封鎖線與外送員' },
    { x: 786, label: '③ 罷工隊伍與帳篷' }
];
const PANEL_W = 450, PANEL_Y = 200, PANEL_H = 508;
