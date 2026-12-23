# 新聞守門人：罷工風暴的背後

## 這是什麼

翰林公民與社會的高中數位探究教材。學生扮演實習記者，走完四關：

1. **選台**：選 A 新聞台（勞權視角）或 B 新聞台（社會秩序視角）
2. **採訪**：在街景點人物，問問題，把證言收進採訪手札
3. **寫稿**：一次只展開一步，做完的步驟收成一行，可以點「修改」。有兩種寫法
   - **選類別組稿**（預設）：報導角度 → 2～3 個事實 → 引用一句證言（可不選）→ 署名並送出。右邊的報紙預覽會跟著長出來。採訪過的人才會出現他的事實。句子都是事先寫好的，不是 AI 生成
   - **自己打字寫**：撰寫標題、副標題、導言（旁邊是採訪手札）→ 署名並送出。選完事實後按報紙預覽下方的「改成自己打字」，會帶著組好的稿子進來；按「回到選類別」可以回去
4. **登報**：排成報紙頭版，可匯出 PDF

不會保存進度：重新整理或關掉分頁就是從頭開始。

## 怎麼打開

- **正式使用**：放到網站上，用網址開 `index.html`。
- **本機看一下**：直接雙擊 `index.html` 就能操作。
  只有「匯出 PDF」不行，因為瀏覽器不讓直接開啟的檔案把圖片存進 PDF。要測 PDF 請在這個資料夾起一個本機伺服器：

  ```
  python -m http.server 8816
  ```

  然後開 http://localhost:8816/

需要連網，因為樣式、字型、圖示和 PDF 工具都是從網路載入的（見最下面「用到的外部資源」）。

## 檔案結構

```
news_gatekeeper/
├─ index.html            頁面骨架（四關的版面、街景上每張圖的位置）
├─ css/
│  └─ style.css          自訂樣式
├─ js/
│  ├─ app.js             互動程式
│  ├─ console-filter.js  隱藏 Tailwind CDN 的提示訊息（要在 Tailwind 之前載入）
│  └─ tailwind-config.js Tailwind 的字型、顏色、陰影設定（要在 Tailwind 之後載入）
├─ data/
│  └─ content.js         內容資料：新聞台、六位受訪者、題目與回答、頭版插圖與圖說
├─ images/               插圖（9 張 WebP）＋受訪者頭貼（6 張 avatar-*.webp）
└─ _原始單檔備份/         拆檔前的單一 HTML，只做備份，網站不會用到
```

## 要改內容，改哪裡

| 想改的東西 | 改這個檔 |
| --- | --- |
| 受訪者名稱、開場白、題目、回答 | `data/content.js` 的 `hotspotsData` |
| 選類別組稿的角度、標題、導言第一句 | `data/content.js` 的 `reportAngles`（同一角度 A、B 兩台的標題不同） |
| 選類別組稿的事實句 | `data/content.js` 的 `reportSources`；內容出自受訪者的回答，改回答時要一起改 |
| 寫稿步驟的順序 | `js/app.js` 的 `WRITE_STEPS`；步驟標題在 `index.html` 的 `.wstep` |
| 新聞台名稱 | `data/content.js` 的 `stations`，以及 `index.html` 選台卡片上的文字 |
| 報紙頭版的插圖、底色、圖說 | `data/content.js` 的 `frontPageArt` |
| 採訪視窗上方的特寫圖 | `data/content.js` 每位受訪者的 `zoomImage` |
| 街景上人物的位置和大小 | `index.html` 的 `<svg id="scene-svg">`，改 `<image>` 的 `x`、`y`、`width`、`height` |
| 右上角關卡麵包屑（走過的關卡可點回去） | 樣式在 `css/style.css` 的 `.stepper`，行為在 `js/app.js` 的 `goToStage` |
| 寬螢幕街景的大小（`--scene-h`）、上方天空裁多少、提示膠囊的位置；平板以上第二關不顯示「第二關・現場採訪」標題列 | `css/style.css` 的「寬螢幕：現場圖和操作列放進同一個畫面」那一段 |
| 手機直式三段的切法 | `data/content.js` 的 `scenePanels` 和 `PANEL_W`、`PANEL_Y`、`PANEL_H` |
| 各關的說明文字、按鈕文字 | `index.html` |
| 顏色、字型 | `js/tailwind-config.js`、`css/style.css` |

注意：

- `traffic`、`police`、`labor`、`leaflet`、`delivery`、`family` 這六個英文代號是程式用的，不要改。
- 每位受訪者的題目和回答是一對一的（`q` 配 `a`）。
- 街景的座標是 1236×708。圖的 `x`、`y`、`width`、`height` 同時也是可以點的範圍，兩張圖重疊的地方會點到寫在後面的那一張。
- `width` 和 `height` 的比例要跟圖檔一樣，圖才不會變形。

## 插圖

原圖由美術提供（PNG）。網站用的是轉過的版本：裁掉四周透明留白、存成 WebP，9 張合計約 890 KB。

美術另外提供了「計程車.png」，目前街景沒有使用。

| 原圖檔名 | 網站檔名 | 用在哪裡 |
| --- | --- | --- |
| 街景圖.png | `street-background.webp` | 街景背景 |
| A新聞台.png | `station-a.webp` | 選台卡片 A |
| B新聞台.png | `station-b.webp` | 選台卡片 B |
| 公車.png | `bus.webp` | 街景、採訪特寫、B 台頭版插圖 |
| 警察.png | `police.webp` | 街景、採訪特寫 |
| 外送員.png | `delivery.webp` | 街景、採訪特寫 |
| 運動團體.png | `labor-group.webp` | 街景、採訪特寫、A 台頭版插圖 |
| 帳棚.png | `family-tent.webp` | 街景、採訪特寫 |
| 草案.png | `policy-leaflet.webp` | 街景、採訪特寫 |

對話中受訪者的圓形頭貼是 `images/avatar-*.webp`（112×112），從上面的特寫圖裁出臉部做成；對應寫在 `data/content.js` 每位受訪者的 `avatar`。換特寫圖時頭貼要另外重裁。

換圖時，新圖用同一個檔名蓋掉 `images/` 裡的檔案即可。如果新圖的長寬比例不同，要到 `index.html` 調整那張圖的 `width`、`height`。

## 用到的外部資源

都從網路載入，沒有金鑰或密碼：

- Tailwind CSS（Play CDN，`cdn.tailwindcss.com`）
- Font Awesome 6.5.1（cdnjs）
- Google Fonts：Noto Sans TC、Noto Serif TC
- html2canvas 1.4.1、jsPDF 2.5.1（cdnjs，按「匯出 PDF」時才載入）

## 已知狀況

- `js/app.js` 裡留有一段呼叫 Gemini 的程式（`callGeminiChatTarget`）。目前沒有金鑰，所以不會執行，受訪者的回答一律來自 `data/content.js`。
- Tailwind 用的是 Play CDN，官方說明它是給開發和示範用的。正式上線前可請工程師評估是否改成預先編譯。
