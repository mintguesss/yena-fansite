// 手動補 YENA 官方 X 照片：把在瀏覽器裡（已登入 X）收集到的貼文合併進 data/auto.json 的 x
// 用法：node scripts/manual-x.mjs <清單.json>
//   清單格式：[{ "id": "貼文 ID", "imgs": ["pbs.twimg.com/media/ 後面那串", ...], "text": "貼文文字（可省略）" }, ...]
// 會自動：用貼文 ID 推算時間、量每張圖的尺寸（網站會略過又扁又長的投票截圖）、跟現有資料去重
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "auto.json");
const list = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const snowflake = (id) => new Date(Number((BigInt(id) >> 22n) + 1288834974657n)).toISOString().slice(0, 19) + "Z";
function jpegSize(b) {
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}
const posts = [];
for (const p of list) {
  const images = [];
  for (const k of p.imgs) {
    const im = { u: `https://pbs.twimg.com/media/${k}?format=jpg&name=large`, th: `https://pbs.twimg.com/media/${k}?format=jpg&name=small`, w: 0, h: 0 };
    try { const s = jpegSize(Buffer.from(await (await fetch(im.th)).arrayBuffer())); if (s) Object.assign(im, s); } catch {}
    images.push(im);
  }
  posts.push({ id: p.id, date: snowflake(p.id), url: `https://x.com/YENA_OFFICIAL/status/${p.id}`, text: (p.text || "").slice(0, 200), images });
}
const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
const seen = new Set(posts.map((p) => p.id));
data.x = [...posts, ...(data.x || []).filter((p) => !seen.has(p.id))].sort((a, b) => (a.date < b.date ? 1 : -1));
fs.writeFileSync(FILE, JSON.stringify(data) + "\n");
const wide = posts.flatMap((p) => p.images).filter((i) => i.w && i.w / i.h > 2).length;
console.log(`合併 ${posts.length} 則（其中 ${wide} 張是投票截圖，網站會略過）；X 共 ${data.x.length} 則`);
