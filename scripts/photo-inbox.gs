/* 投稿照片收件匣（Google Apps Script，部署在站長自己的 Google 帳號）
   網站把壓縮過的 JPEG 一張一張傳來，存進雲端硬碟「YENA FANS 投稿照片」資料夾，只有站長看得到。
   權限只用 drive.file：這支程式只能碰它自己建立的檔案，讀不到雲端硬碟其他內容。
   appsscript.json 見 scripts/photo-inbox.appsscript.json */
const FOLDER = "YENA FANS 投稿照片";
const MAX_BYTES = 6 * 1024 * 1024; // 單張上限
const MAX_DAY = 150;               // 每天最多收幾張
const MAX_TOTAL = 1500;            // 總共最多收幾張（約 2–3 GB），滿了執行 resetTotal

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    const data = String(b.data || "");
    if (!data || data.length > MAX_BYTES * 1.4) return out({ ok: false, error: "size" });
    const bytes = Utilities.base64Decode(data);
    // 只收真的 JPEG（看檔頭，不看對方自稱的類型）
    if (bytes.length > MAX_BYTES || (bytes[0] & 255) !== 0xff || (bytes[1] & 255) !== 0xd8 || (bytes[2] & 255) !== 0xff) return out({ ok: false, error: "type" });
    const folder = takeSlot();
    if (!folder) return out({ ok: false, error: "full" });
    const title = String(b.title || "").replace(/[\\/:*?"<>|\x00-\x1f]/g, " ").trim().slice(0, 40) || "投稿";
    const name = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd HHmmss") + " " + title + ".jpg";
    const f = Drive.Files.create({ name: name, parents: [folder] }, Utilities.newBlob(bytes, "image/jpeg", name), { fields: "id" });
    return out({ ok: true, url: "https://drive.google.com/file/d/" + f.id + "/view" });
  } catch (err) {
    console.error(err);
    return out({ ok: false, error: "server" });
  }
}

// 計數與建資料夾要排隊，避免同時上傳時重複建立或超過上限
function takeSlot() {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = PropertiesService.getScriptProperties();
    const day = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd");
    const n = p.getProperty("day") === day ? Number(p.getProperty("n") || 0) : 0;
    const total = Number(p.getProperty("total") || 0);
    if (n >= MAX_DAY || total >= MAX_TOTAL) return "";
    const folder = folderId(p);
    p.setProperties({ day: day, n: String(n + 1), total: String(total + 1) });
    return folder;
  } finally { lock.releaseLock(); }
}

function folderId(p) {
  const id = p.getProperty("folder");
  if (id) { try { if (!Drive.Files.get(id, { fields: "trashed" }).trashed) return id; } catch (err) { /* 被刪掉就重建 */ } }
  const f = Drive.Files.create({ name: FOLDER, mimeType: "application/vnd.google-apps.folder" }, null, { fields: "id" });
  p.setProperty("folder", f.id);
  return f.id;
}

const out = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
function doGet() { return out({ ok: true }); }
// 第一次執行這個：授權並建立資料夾
function setup() { console.log("OK " + folderId(PropertiesService.getScriptProperties())); }
function resetTotal() { PropertiesService.getScriptProperties().deleteProperty("total"); }
