/**
 * 玉子燒麻將拉霸機 — Google Apps Script 跨裝置防重複 ID 後端
 *
 * 使用方式（完全免費，搭配 GitHub Pages 使用）：
 * 1. 建立一個新的 Google 試算表，將第一個工作表命名為「紀錄」（或保留預設工作表皆可）。
 * 2. 點選試算表上方選單「擴充功能」→「Apps Script」。
 * 3. 將本檔案所有程式碼貼上並儲存。
 * 4. 點選右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」：
 *    - 執行身分：我
 *    - 誰可以存取：所有人
 * 5. 部署完成後，複製產生的「網頁應用程式網址」，貼到 config.js 的 CLOUD_API_URL 即可！
 */

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["時間", "Threads ID", "狀態", "開獎結果", "是否中獎", "核對碼"]);
  }
  return sheet;
}

function normalizeId_(raw) {
  return String(raw || "").trim().replace(/^@+/, "").toLowerCase();
}

function findRowById_(sheet, normalizedId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;
  var values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  for (var i = 0; i < values.length; i++) {
    if (normalizeId_(values[i][1]) === normalizedId) {
      return {
        rowIndex: i + 2,
        timestamp: values[i][0],
        threadsId: values[i][1],
        status: values[i][2],
        resultTiles: values[i][3],
        isWin: values[i][4] === "中獎",
        verifyCode: values[i][5] || ""
      };
    }
  }
  return null;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * GET ?action=check&id=xxx  -> 檢查該 Threads ID 是否已玩過
 * GET ?action=claim&id=xxx  -> 鎖定並佔用該 Threads ID 的遊玩資格（防同時重整作弊）
 * GET ?action=record&id=xxx&tiles=...&win=1&code=... -> 寫入最終轉盤結果
 */
function doGet(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var params = (e && e.parameter) || {};
    var action = String(params.action || "check");
    var id = normalizeId_(params.id);

    if (!id) {
      return jsonResponse_({ ok: false, error: "MISSING_ID" });
    }

    var sheet = getSheet_();
    var existing = findRowById_(sheet, id);

    if (action === "check") {
      return jsonResponse_({
        ok: true,
        played: Boolean(existing),
        record: existing
      });
    }

    if (action === "claim") {
      if (existing) {
        return jsonResponse_({
          ok: true,
          allowed: false,
          played: true,
          record: existing
        });
      }
      var now = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd HH:mm:ss");
      sheet.appendRow([now, id, "遊玩中", "", "未完成", ""]);
      return jsonResponse_({
        ok: true,
        allowed: true,
        played: false
      });
    }

    if (action === "record") {
      var tiles = String(params.tiles || "");
      var isWin = String(params.win) === "1";
      var code = String(params.code || "");
      var nowStr = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd HH:mm:ss");

      if (existing) {
        sheet.getRange(existing.rowIndex, 1, 1, 6).setValues([[
          nowStr,
          id,
          "已完成",
          tiles,
          isWin ? "中獎" : "未中獎",
          code
        ]]);
      } else {
        sheet.appendRow([nowStr, id, "已完成", tiles, isWin ? "中獎" : "未中獎", code]);
      }
      return jsonResponse_({ ok: true, saved: true });
    }

    return jsonResponse_({ ok: false, error: "UNKNOWN_ACTION" });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
