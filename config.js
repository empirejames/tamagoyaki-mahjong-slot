/* ==========================================================================
   玉子燒麻將拉霸機 — 活動設定檔 (GitHub Pages / Threads 專用)
   ========================================================================== */

window.TAMAGO_CONFIG = {
  // 每個 Threads ID 可遊玩的次數（預設 1 次，玩完即無法再玩）
  SPINS_PER_ID: 1,

  // 中獎機率（1 / 10 = 0.1，約 10%）
  WIN_PROBABILITY: 1 / 10,

  // 各三連對應獎項名稱（三個紅中 / 三個白板 / 三個發財）
  PRIZES: {
    zhong: "湯品一碗",
    baiban: "半熟蛋一顆",
    fa: "油豆腐一個"
  },

  // 雲端防重複 API（Google Apps Script 網頁應用程式網址）
  // 留空 "" 時：使用瀏覽器 localStorage 防重複（可直接放上 GitHub Pages 立即使用）
  // 填入網址時：會連線至您的 Google 試算表做「跨裝置全球防重複 ID」並自動紀錄中獎者！
  // 設定方式請參考專案內的 README.md 與 google-apps-script/Code.gs
  CLOUD_API_URL: "https://script.google.com/macros/s/AKfycbz0kur5hPvRIxtI6KWqofJapQXJb288IK9uG_-kzfnOjgJi1z9fNo68xwrGy0eZOMSm/exec",

  // 是否也限制同一台裝置/瀏覽器只能玩一次（false = 僅鎖重複 Threads ID；true = 同裝置換 ID 也不能玩）
  LOCK_PER_DEVICE: false,

  // localStorage 儲存鍵名（若未來辦第二波新活動，改個版本號即可重置紀錄）
  STORAGE_KEY: "tamago_mahjong_threads_v1"
};
