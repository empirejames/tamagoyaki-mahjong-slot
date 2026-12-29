# 玉子燒麻將拉霸機（Threads 活動版）

以金黃烙印玉子燒為主題的麻將拉霸機網頁遊戲，專為 **Threads 抽獎互動** 與 **GitHub Pages** 靜態部署設計。

## 遊戲規則
- **5 款玉子燒麻將牌**：`發`、`中`、`白板`、`一鳥`、`花牌`
- **中獎條件與獎項**：僅限中間紅線出現三張相同時中獎，其餘組合皆為未中獎：
  - **三個紅中（中・中・中）**：湯品一碗
  - **三個白板（白板・白板・白板）**：半熟蛋一顆
  - **三個發財（發・發・發）**：油豆腐一個
- **中獎機率**：約 **1 / 10（10%）**（前台畫面不顯示機率，可在 `config.js` 自行調整）。
- **Threads ID 防重複機制**：
  - 遊玩前必須先輸入 Threads ID（會自動忽略開頭 `@` 與大小寫）。
  - 按下開轉瞬間即鎖定資格（防止轉到一半重整作弊）。
  - 每個 ID 預設限玩 **1 次**，重複輸入同一 ID 將被判定無法再次遊玩。
  - 結束後會產生**結果憑證卡**（中獎附專屬核對碼），支援一鍵複製戰績到 Threads 貼文留言！

---

## 一、放上 GitHub Pages（立即可玩）

1. 在 GitHub 建立一個新的公開 Repository（例如 `tamagoyaki-mahjong-slot`）。
2. 將此資料夾內的全部檔案上傳（Push）到 `main` 分支：
   - `index.html`
   - `styles.css`
   - `config.js`
   - `tiles.js`
   - `game.js`
3. 到 GitHub Repository 的 **Settings → Pages**：
   - **Source** 選擇 `Deploy from a branch`
   - **Branch** 選擇 `main` / `/ (root)` → 按 **Save**
4. 約 1 分鐘後即可獲得您的專屬連結（如 `https://你的帳號.github.io/tamagoyaki-mahjong-slot/`），直接貼到 Threads 即可讓大家玩！

---

## 二、（強烈建議）3 分鐘啟用「跨裝置全球防重複 ID」＋自動紀錄表單

> 由於 GitHub Pages 是純靜態網站，預設只靠瀏覽器 `localStorage` 防重複（同一支手機／瀏覽器不能用同一個 ID 重玩，但換手機或開無痕仍可能繞過）。
> 若希望 **全網跨裝置嚴格防重複 ID**，並自動把所有玩家與中獎者核對碼記到 Google 試算表，只需免費串接以下步驟：

1. 建立一個新的 **Google 試算表**。
2. 點選上方選單 **擴充功能 → Apps Script**。
3. 打開本專案的 `google-apps-script/Code.gs`，全選複製並覆蓋貼上到 Apps Script 編輯器，按儲存。
4. 點選右上角 **部署 → 新增部署作業**：
   - 類型選擇：**網頁應用程式**
   - 執行身分：**我**
   - 誰可以存取：**所有人**
   - 點擊 **部署** 並授權，複製產生的 `https://script.google.com/macros/s/.../exec` 網址。
5. 打開本專案的 `config.js`，將該網址貼進 `CLOUD_API_URL`：
   ```js
   CLOUD_API_URL: "https://script.google.com/macros/s/你的網址/exec",
   ```
6. 重新 Push 到 GitHub，頁尾狀態就會自動變成 **「雲端跨裝置防重複已啟用」**！

---

## 其他可調設定（`config.js`）
- `SPINS_PER_ID`: 每個 Threads ID 可玩次數（預設 `1`）
- `WIN_PROBABILITY`: 中獎機率（預設 `1 / 1000`）
- `LOCK_PER_DEVICE`: 設為 `true` 可額外限制同一支手機／瀏覽器換別的 ID 也不能再玩
- `STORAGE_KEY`: 辦下一波新活動時改個名稱（如 `v2`）即可重置本機紀錄
