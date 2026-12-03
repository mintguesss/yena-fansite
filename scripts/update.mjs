#!/usr/bin/env node
/* =========================================================
   YENA FANS 自動更新腳本
   由 GitHub Actions 定時執行（也可在本機 `node scripts/update.mjs`）
   產出 data/auto.json，網站載入時會和 js/data.js 的人工資料合併。

   來源（皆為公開、免金鑰的 RSS / API）：
   - 新聞：Bing News RSS（韓 / 英 / 中），並讀取原文的 og:image、og:description
   - 作品：iTunes Search API（封面、曲目、試聽）
   - 影片：YouTube 官方頻道 RSS、訂閱數
   - 獎項 / 音樂節目一位：英文維基百科 API
   - CC 授權照片：Wikimedia Commons
   - 粉絲投稿：GitHub Issues（標上 approved 標籤的投稿）
   每個來源各自獨立，失敗時保留上一次的資料。
   ========================================================= */
import fs from "node:fs/promises";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data", "auto.json");
const REPO = process.env.GITHUB_REPOSITORY || "mintguesss/yena-fansite";
const UA = `Mozilla/5.0 (compatible; YenaFansBot/1.0; +https://github.com/${REPO})`;

const ITUNES_ARTIST = "1605086668";
const YT_CHANNEL = "UCkrDEGNM3mqZXHk2MfnOjMw";
const WIKI_PAGE = "Choi_Ye-na";
const COMMONS_CAT = "Category:Choi_Ye-na";
const NEWS_FEEDS = {
  ko: { q: ["최예나", "최예나 출연", "최예나 라인업", "최예나 컴백", "최예나 방송", "최예나 팝업", "최예나 발탁", "최예나 연말", "최예나 가요대제전", "최예나 화보", "최예나 매거진", "최예나 광고"], mkt: "ko-KR", match: /최예나|예나|YENA/i },
  en: { q: ["Choi Yena", "YENA kpop", "Yena IZ*ONE"], mkt: "en-US", match: /yena|ye-na/i },
  zh: { q: ["崔叡娜", "YENA 崔叡娜", "韓星 YENA", "YENA 跨年", "YENA 台灣"], mkt: "zh-TW", match: /崔叡娜|叡娜|YENA/i },
};
const MUSIC_SHOWS = ["The Show", "Show Champion", "M Countdown", "Music Bank", "Show! Music Core", "Inkigayo"];
const FIRST_WIN_YEAR = 2022;
const KEEP_NEWS = 120;
const YENA_NAME = /최예나|예나|yena|ye-na|崔叡娜|叡娜|イェナ/i;
const OG_FETCH_LIMIT = +process.env.OG_LIMIT || 40;

const log = (...a) => console.log("[update]", ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- 基本工具 ---------------- */
async function get(url, { type = "text", timeout = 20000, headers = {}, raw = false } = {}) {
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en,ko;q=0.8,zh-TW;q=0.6", ...headers }, signal: AbortSignal.timeout(timeout), redirect: "follow" });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  if (raw) return res;
  return type === "json" ? res.json() : res.text();
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
const decode = (s = "") => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&([a-z#0-9]+);/gi, (m, k) => ENT[k.toLowerCase()] ?? m);
const strip = (s = "") => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i")); return m ? decode(m[1]).trim() : ""; };
const attr = (xml, name, a) => { const m = xml.match(new RegExp(`<${name}\\s[^>]*${a}="([^"]*)"`, "i")); return m ? decode(m[1]) : ""; };
const isoDate = (d) => { const t = new Date(d); return isNaN(t) ? "" : t.toISOString(); };
const https = (u) => (u || "").replace(/^http:\/\//i, "https://");
// 去掉 [N초점]、【獨家】、" - 媒體名" 等裝飾後再比對，避免同一則新聞重複
const normTitle = (s) => s.toLowerCase().replace(/\[[^\]]*\]|【[^】]*】|\s[-|]\s[^-|]{1,30}$/g, "").replace(/[\s\p{P}\p{S}]+/gu, "");

async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, "utf8")); } catch { return fallback; }
}

/* 讀人工資料 js/data.js（在沙盒裡執行，只取資料） */
async function loadManual() {
  const code = await fs.readFile(path.join(ROOT, "js", "data.js"), "utf8");
  const ctx = { window: {} };
  vm.runInNewContext(code, ctx, { timeout: 2000 });
  return ctx.window.YENA_DATA;
}

/* 讀網頁的 og 標籤（自動判斷 EUC-KR 等編碼） */
// 畫報新聞：把文章裡的照片都抓出來（去掉 logo、廣告、記者頭像等）
const PICTORIAL_RE = /화보|pictorial|畫報|photoshoot|cover shoot|커버/i;
const IMG_SKIP = /logo|icon|banner|[/_-]ad[s_/.-]|adv|btn|button|sprite|profile|reporter|byline|kakao|facebook|twitter|naver|google|common|blank|spacer|1x1|pixel|emoji|thumb_s|_s\.|\.gif|\.svg/i;
function articleImages(html, base, cover) {
  // 只留跟封面圖同一個資料夾的（文章照片通常放一起；相關新聞縮圖、頭像不會）
  const dir = (u) => u.replace(/[?#].*$/, "").replace(/[^/]+$/, "");
  const want = cover ? dir(cover) : "";
  const out = [];
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    const src = (tag.match(/\b(?:data-src|data-original|data-lazy-src|src)=["']([^"']+)["']/i) || [])[1];
    if (!src || src.startsWith("data:")) continue;
    let u; try { u = https(new URL(decode(src), base).href); } catch { continue; }
    if (IMG_SKIP.test(u) || !/\.(jpe?g|png|webp)(\?|$)|\/photo|\/image|\/news\/|\/data\//i.test(u)) continue;
    const w = +(tag.match(/\bwidth=["']?(\d+)/i) || [])[1] || 0;
    if (w && w < 300) continue;
    if (want && dir(u) !== want) continue;
    if (!out.includes(u)) out.push(u);
  }
  if (cover && out.length && !out.includes(cover)) out.unshift(cover);
  return want ? out.slice(0, 16) : [];
}
/* 封面圖在文章裡的圖說（alt 或緊接的 figcaption）：用來判斷封面是不是 YENA。
   例：台北跨年的新聞封面放的是盧廣仲，圖說會寫「盧廣仲…」。找不到圖說回空字串。 */
function imageCaption(html, image) {
  if (!image) return "";
  const file = image.replace(/[?#].*$/, "").split("/").pop();
  if (!file || file.length < 5) return "";
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!m[0].includes(file)) continue;
    const alt = decode((m[0].match(/\balt=["']([^"']*)["']/i) || [])[1] || "");
    const after = html.slice(m.index, m.index + 1500);
    const fig = (after.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i) || after.match(/<(?:p|span|div)[^>]*class=["'][^"']*(?:caption|photo_?desc|img_?desc|pic_?txt)[^"']*["'][^>]*>([\s\S]*?)<\/(?:p|span|div)>/i) || [])[1] || "";
    return strip(decode(fig || alt)).slice(0, 200);
  }
  return "";
}
// 圖說是不是在講別人：先去掉「사진=…／圖／…／提供／(…)」這類來源字樣；
// 剩下的只是媒體、節目名或太短 → 看不出來，照常放圖；提到卡司／陣容（合照）也照常放
const CAP_CREDIT = /(사진|圖|图|照片|photo|출처|source|영상)\s*[=:：／/|]\s*.*$|[（(【\[][^）)】\]]*[）)】\]]|제공|提供|캡처|캡쳐|翻攝自?|見出し画像|via\s.*$/gi;
const CAP_MEDIA = /MBC|KBS|SBS|JTBC|tvN|Mnet|유튜브|youtube|인스타그램|instagram|채널|뉴스|news|엔터|entertainment|觀傳局|市政府|官網|旅遊網/i;
const CAP_GROUP = /卡司|陣容|合照|lineup|line-up|라인업|출연진|단체/i;
function capNotYena(cap) {
  if (!cap || YENA_NAME.test(cap) || CAP_GROUP.test(cap)) return false;
  const c = cap.replace(CAP_CREDIT, " ").replace(/[\s\p{P}\p{S}]+/gu, " ").trim();
  if (c.length < 8) return false;
  if (CAP_MEDIA.test(c) && c.length < 25) return false;
  return true;
}
async function fetchOg(url, wantImages = false) {
  const res = await get(url, { raw: true, timeout: 12000, headers: { Accept: "text/html" } });
  const buf = Buffer.from(await res.arrayBuffer()).subarray(0, 600000);
  let cs = (res.headers.get("content-type") || "").match(/charset=([\w-]+)/i)?.[1];
  if (!cs) cs = buf.toString("latin1").match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  let html;
  try { html = new TextDecoder((cs || "utf-8").toLowerCase()).decode(buf); } catch { html = buf.toString("utf8"); }
  const meta = (k) => {
    const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*content=["']([^"']*)["']`, "i");
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${k}["']`, "i");
    return decode((html.match(re1) || html.match(re2) || [])[1] || "").trim();
  };
  let image = meta("og:image") || meta("twitter:image") || meta("twitter:image:src");
  if (image) { try { image = https(new URL(image, res.url).href); } catch { image = ""; } }
  return {
    image,
    cap: imageCaption(html, image),
    ...(wantImages ? { imgs: articleImages(html, res.url, image) } : {}),
    desc: (meta("og:description") || meta("description")).slice(0, 400),
    title: meta("og:title"),
    site: meta("og:site_name"),
  };
}

/* 併發限制 */
async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  }));
  return out;
}

/* ---------------- 維基表格解析 ---------------- */
function protectPipes(s) {
  let out = "", sq = 0, cu = 0;
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    if (two === "[[") { sq++; out += two; i++; continue; }
    if (two === "]]" && sq) { sq--; out += two; i++; continue; }
    if (two === "{{") { cu++; out += two; i++; continue; }
    if (two === "}}" && cu) { cu--; out += two; i++; continue; }
    out += s[i] === "|" && (sq || cu) ? "\u0001" : s[i];
  }
  return out;
}
const RESULT_TPL = { won: "Won", nom: "Nominated", longlisted: "Longlisted", pending: "Pending", shortlisted: "Shortlisted", yes: "Won", "n/a": "" };
function cleanWiki(s) {
  let t = s.replace(/\u0001/g, "|");
  for (let k = 0; k < 4; k++) {
    t = t.replace(/\{\{([^{}]*)\}\}/g, (_, inner) => {
      const parts = inner.split("|").map((x) => x.trim());
      const name = parts[0].toLowerCase();
      if (RESULT_TPL[name] !== undefined) return RESULT_TPL[name];
      if (name === "dts" || name === "date table sorting") return parts.slice(1).filter((p) => !p.includes("=")).join(" ");
      if (["sort", "sortname", "hs"].includes(name)) return parts[parts.length - 1];
      if (["nowrap", "nobr", "small", "lang", "korean", "transl", "nihongo", "abbr", "efn", "flagicon"].includes(name)) {
        if (name === "efn" || name === "flagicon") return "";
        const vals = parts.slice(1).filter((p) => !p.includes("="));
        return name === "lang" || name === "transl" ? vals[1] || vals[0] || "" : vals[0] || "";
      }
      return "";
    });
  }
  return t
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, "$1")
    .replace(/'{2,}/g, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function parseTables(wikitext) {
  const text = protectPipes(wikitext
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, ""));
  const tables = [];
  const re = /\{\|[\s\S]*?\n\|\}/g;
  let m;
  while ((m = re.exec(text))) {
    const lines = m[0].split("\n").slice(1, -1);
    const rows = [];
    let cur = null;
    const pushCells = (line, header) => {
      const body = line.slice(1);
      const cells = body.split(header ? /!!|\|\|/ : /\|\|/);
      for (const c of cells) {
        let attrs = "", content = c;
        const p = c.indexOf("|");
        if (p >= 0 && /=|^\s*$/.test(c.slice(0, p)) && !/\[\[/.test(c.slice(0, p))) { attrs = c.slice(0, p); content = c.slice(p + 1); }
        cur.push({
          header,
          rs: +(attrs.match(/rowspan\s*=\s*"?(\d+)/i)?.[1] || 1),
          cs: +(attrs.match(/colspan\s*=\s*"?(\d+)/i)?.[1] || 1),
          raw: content,
        });
      }
    };
    for (const line of lines) {
      if (line.startsWith("|-")) { if (cur && cur.length) rows.push(cur); cur = []; continue; }
      if (line.startsWith("|+")) continue;
      if (!cur) cur = [];
      if (line.startsWith("!")) pushCells(line, true);
      else if (line.startsWith("|")) pushCells(line, false);
      else if (cur.length) cur[cur.length - 1].raw += "\n" + line;
    }
    if (cur && cur.length) rows.push(cur);
    // 展開 rowspan / colspan
    const grid = [];
    const carry = [];
    for (const r of rows) {
      const out = [];
      let col = 0;
      const next = () => { while (carry[col] && carry[col].left > 0) { out[col] = carry[col].cell; carry[col].left--; col++; } };
      next();
      for (const c of r) {
        next();
        const cell = { header: c.header, text: cleanWiki(c.raw) };
        for (let k = 0; k < c.cs; k++) {
          out[col] = cell;
          if (c.rs > 1) carry[col] = { cell, left: c.rs - 1 };
          col++;
        }
      }
      next();
      grid.push(out);
    }
    tables.push(grid);
  }
  return tables;
}

async function wikiText(title, section) {
  const u = `https://en.wikipedia.org/w/api.php?action=parse&format=json&formatversion=2&prop=wikitext&redirects=1&page=${encodeURIComponent(title)}${section !== undefined ? `&section=${section}` : ""}`;
  const j = await get(u, { type: "json", headers: { "Api-User-Agent": UA } });
  if (j.error) { const e = new Error(j.error.info); e.code = j.error.code; throw e; }
  return j.parse.wikitext;
}

/* ---------------- 各來源 ---------------- */
async function newsFor(lang, prev) {
  const f = NEWS_FEEDS[lang];
  let xml = "";
  for (const q of [].concat(f.q)) xml += await get(`https://www.bing.com/news/search?format=rss&q=${encodeURIComponent(q)}&setlang=${f.mkt}&mkt=${f.mkt}`);
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    let link = tag(it, "link");
    try { const u = new URL(link); if (u.searchParams.get("url")) link = u.searchParams.get("url"); } catch {}
    return {
      title: strip(tag(it, "title")),
      url: link,
      desc: strip(tag(it, "description")).slice(0, 400),
      date: isoDate(tag(it, "pubDate")),
      source: strip(tag(it, "News:Source")),
      thumb: (() => { const u = tag(it, "News:Image"); return u.startsWith("/") ? "https://www.bing.com" + u : https(u); })(),
      lang,
    };
  // 標題裡要有 YENA 的名字（只有摘要提到的，多半是別人的新聞順帶一提）
  }).filter((n) => n.url && n.title && f.match.test(n.title));
  const byUrl = new Map((prev || []).map((n) => [n.url, n]));
  const seenTitle = new Set((prev || []).map((n) => normTitle(n.title)));
  for (const n of items) {
    if (byUrl.has(n.url)) { Object.assign(byUrl.get(n.url), { ...n, image: byUrl.get(n.url).image, desc: byUrl.get(n.url).desc || n.desc }); continue; }
    if (seenTitle.has(normTitle(n.title))) continue;
    seenTitle.add(normTitle(n.title));
    byUrl.set(n.url, n);
  }
  // 同標題只留一則（優先保留有圖、非 MSN 轉載的）
  const best = new Map();
  for (const n of byUrl.values()) {
    const k = normTitle(n.title);
    const o = best.get(k);
    const score = (x) => (x.image ? 2 : 0) + (/msn\.com/.test(x.url) ? 0 : 1);
    if (!o || score(n) > score(o)) best.set(k, n);
  }
  return [...best.values()].filter((n) => f.match.test(n.title)).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, KEEP_NEWS);
}

async function itunes(prev) {
  const j = await get(`https://itunes.apple.com/lookup?id=${ITUNES_ARTIST}&entity=album&country=kr&limit=200`, { type: "json" });
  const albums = j.results.filter((r) => r.wrapperType === "collection");
  const prevById = new Map((prev || []).map((a) => [a.id, a]));
  const recent = Date.now() - 90 * 86400000;
  const toTrack = (r) => ({ n: r.trackNumber, d: r.discNumber || 1, name: r.trackName, ms: r.trackTimeMillis || 0, preview: r.previewUrl || "", artist: r.artistName });
  const sortTracks = (l) => l.sort((x, y) => x.d - y.d || x.n - y.n);
  // 韓國商店不能逐張查曲目，先用歌手的全部歌曲（韓文曲名）分組
  const byAlbum = new Map();
  try {
    const s = await get(`https://itunes.apple.com/lookup?id=${ITUNES_ARTIST}&entity=song&country=kr&limit=200`, { type: "json" });
    for (const r of s.results.filter((r) => r.wrapperType === "track")) {
      if (!byAlbum.has(r.collectionId)) byAlbum.set(r.collectionId, []);
      byAlbum.get(r.collectionId).push(toTrack(r));
    }
  } catch (e) { log("itunes songs", e.message); }
  const out = await pool(albums, 3, async (a) => {
    const old = prevById.get(a.collectionId);
    let tracks = byAlbum.get(a.collectionId) || [];
    if (tracks.length < a.trackCount) {
      if (old?.tracks?.length >= a.trackCount && new Date(a.releaseDate) < recent) tracks = old.tracks;
      else {
        try {
          const t = await get(`https://itunes.apple.com/lookup?id=${a.collectionId}&entity=song&country=us`, { type: "json" });
          const more = t.results.filter((r) => r.wrapperType === "track").map(toTrack);
          const have = new Set(tracks.map((x) => `${x.d}-${x.n}`));
          tracks = tracks.concat(more.filter((x) => !have.has(`${x.d}-${x.n}`)));
        } catch (e) { log("itunes tracks", a.collectionId, e.message); if (old?.tracks?.length > tracks.length) tracks = old.tracks; }
      }
    }
    tracks = sortTracks(tracks);
    const name = a.collectionName;
    return {
      id: a.collectionId,
      title: name.replace(/\s+-\s+(Single|EP)$/i, ""),
      kind: /-\s+EP$/i.test(name) ? "EP" : /-\s+Single$/i.test(name) ? "Single" : "Album",
      date: a.releaseDate.slice(0, 10),
      cover: (a.artworkUrl100 || "").replace(/\/\d+x\d+bb\./, "/600x600bb."),
      trackCount: a.trackCount,
      genre: a.primaryGenreName,
      copyright: a.copyright || "",
      url: a.collectionViewUrl,
      tracks,
    };
  });
  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
}

async function youtube(prev) {
  const xml = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${YT_CHANNEL}`);
  const items = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
    const id = tag(e, "yt:videoId");
    const href = attr(e, "link", "href");
    return {
      id,
      title: strip(tag(e, "title")),
      date: isoDate(tag(e, "published")),
      desc: strip(tag(e, "media:description")).slice(0, 600),
      views: +attr(e, "media:statistics", "views") || 0,
      short: /\/shorts\//.test(href),
    };
  }).filter((v) => v.id);
  const map = new Map((prev?.videos || []).map((v) => [v.id, v]));
  for (const v of items) map.set(v.id, { ...map.get(v.id), ...v });
  const videos = [...map.values()].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 200);
  let subscribers = prev?.subscribers || "";
  try {
    const html = await get(`https://www.youtube.com/channel/${YT_CHANNEL}`, { headers: { "Accept-Language": "en-US,en;q=0.9" } });
    subscribers = html.match(/"(\d[\d.,]*\s?[KMB]?) subscribers"/)?.[1] || subscribers;
  } catch (e) { log("yt subscribers", e.message); }
  return { subscribers, videos };
}

async function wikiAwards() {
  const text = await wikiText(WIKI_PAGE);
  const sec = text.split(/\n==\s*Awards and nominations\s*==/i)[1]?.split(/\n==[^=]/)[0];
  if (!sec) throw new Error("找不到 Awards and nominations 段落");
  const out = [];
  for (const grid of parseTables(sec)) {
    const head = grid[0]?.map((c) => c?.text.toLowerCase() || "") || [];
    const ix = (re) => head.findIndex((h) => re.test(h));
    const ci = { ceremony: ix(/award|ceremony/), year: ix(/year/), cat: ix(/category/), work: ix(/nominee|work/), result: ix(/result/) };
    if (ci.ceremony < 0 || ci.result < 0) continue;
    for (const r of grid.slice(1)) {
      const g = (k) => (ci[k] >= 0 ? r[ci[k]]?.text || "" : "");
      if (!g("ceremony")) continue;
      out.push({ ceremony: g("ceremony"), year: g("year").match(/\d{4}/)?.[0] || "", category: g("cat"), work: g("work").replace(/^"|"$/g, ""), result: g("result") });
    }
  }
  return out;
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
function parseWinDate(s, year) {
  const t = s.toLowerCase();
  let m = t.match(/(\d{4})\s+(\d{1,2})\s+(\d{1,2})/);
  if (m) return `${m[1]}-${String(m[2]).padStart(2, "0")}-${String(m[3]).padStart(2, "0")}`;
  m = t.match(/([a-z]+)\.?\s+(\d{1,2})/);
  if (m) { const mi = MONTHS.findIndex((x) => x.startsWith(m[1].slice(0, 3))); if (mi >= 0) return `${year}-${String(mi + 1).padStart(2, "0")}-${String(m[2]).padStart(2, "0")}`; }
  m = t.match(/(\d{1,2})\s+([a-z]+)/);
  if (m) { const mi = MONTHS.findIndex((x) => x.startsWith(m[2].slice(0, 3))); if (mi >= 0) return `${year}-${String(mi + 1).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`; }
  return "";
}
async function musicShowWins(prevCache) {
  const cache = { ...(prevCache || {}) };
  const thisYear = new Date().getUTCFullYear();
  let blocked = false;
  for (const show of MUSIC_SHOWS) {
    for (let y = FIRST_WIN_YEAR; y <= thisYear; y++) {
      const page = `List of ${show} Chart winners (${y})`;
      if (blocked || (cache[page] && y < thisYear)) continue;
      try {
        const text = await wikiText(page);
        const wins = [];
        for (const grid of parseTables(text)) {
          const head = (grid.find((r) => r.every((c) => c?.header)) || grid[0] || []).map((c) => c?.text.toLowerCase() || "");
          const ix = (re) => head.findIndex((h) => re.test(h));
          const di = ix(/date/), ai = ix(/artist/), si = ix(/song|title/), ei = ix(/episode|^no/);
          if (di < 0 || ai < 0) continue;
          for (const r of grid) {
            const artist = r[ai]?.text || "";
            if (r[ai]?.header && !/ye-?na/i.test(artist)) continue;
            if (!/\bye-?na\b|최예나/i.test(artist)) continue;
            const date = parseWinDate(r[di]?.text || "", y);
            if (!date) continue;
            wins.push({ show, date, song: (r[si]?.text || "").replace(/^"|"$/g, ""), episode: ei >= 0 ? r[ei]?.text || "" : "" });
          }
        }
        cache[page] = wins;
      } catch (e) {
        if (e.code === "missingtitle") cache[page] = [];
        else { log("wins", page, e.message); if (/429|too many/i.test(e.message)) blocked = true; }
      }
      await sleep(1200);
    }
  }
  const all = Object.values(cache).flat();
  const seen = new Set();
  const wins = all.filter((w) => { const k = w.show + w.date; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => (a.date < b.date ? 1 : -1));
  return { wins, cache };
}

/* Bluesky 公開 API（免金鑰）：粉絲帳號轉貼的 YENA IG／舞台照，原圖解析度。
   只收「確定是轉貼乾淨照片」的帳號，避免新聞圖卡、粉絲繪圖、比較圖混進來；要加帳號改 BSKY_ACCOUNTS。 */
const BSKY_ACCOUNTS = [
  "milkkr.bsky.social",       // IG 原圖轉貼（最常更新）
  "bo1908.bsky.social",       // IG 轉貼
  "kpop-girls.bsky.social",   // IG 自拍
  "izoneupdates.bsky.social", // IG、簽售、演唱會
  "izonenews.bsky.social",    // 音樂節目舞台照、預告照（多成員，靠關鍵字篩）
  "cyngallery.bsky.social",   // YENA 專屬照片帳號（2024 以前的畫報、IG）
  "miegongzzu.bsky.social",
];
const BSKY_QUERIES = ["choi yena", "yena", "최예나", "예나", "yena.jigumina", "#yena", "#최예나", "#예나"];
const BSKY_RE = /choi\s*ye-?na|최예나|#?예나\b|\byena\b|崔叡娜|イェナ/i;
const BSKY_KEEP = 800;
// 排除影片連結截圖、榜單圖、粉絲繪圖／委託
const BSKY_SKIP = /youtu\.be\/|youtube\.com\/|📈|🎥|hanteo|circle chart|#charts|spotify|ko-fi|commission|fan ?art|drawing|sticker|stylist/i;
async function bluesky(prev = []) {
  const api = "https://api.bsky.app/xrpc/";
  const posts = new Map();
  const add = (p) => { if (p && p.uri && !posts.has(p.uri)) posts.set(p.uri, p); };
  for (const q of BSKY_QUERIES) {
    for (const sort of ["latest", "top"]) {
      try { const j = await get(`${api}app.bsky.feed.searchPosts?q=${encodeURIComponent(q)}&limit=100&sort=${sort}`, { type: "json" }); (j.posts || []).forEach(add); } catch (e) { log("bsky search", q, e.message); }
    }
    await sleep(300);
  }
  for (const a of BSKY_ACCOUNTS) {
    try { const j = await get(`${api}app.bsky.feed.getAuthorFeed?actor=${a}&limit=100&filter=posts_with_media`, { type: "json" }); (j.feed || []).filter((f) => !f.reason).forEach((f) => add(f.post)); } catch (e) { log("bsky feed", a, e.message); }
    // 在這個帳號裡搜 yena／예나，連舊貼文也抓得到
    for (const q of ["yena", "예나", "최예나"]) {
      try { const j = await get(`${api}app.bsky.feed.searchPosts?q=${encodeURIComponent(q)}&author=${a}&limit=100&sort=latest`, { type: "json" }); (j.posts || []).forEach(add); } catch (e) { log("bsky author search", a, q, e.message); }
    }
    await sleep(300);
  }
  const out = [];
  for (const p of posts.values()) {
    if (!BSKY_ACCOUNTS.includes(p.author?.handle)) continue;
    const text = (p.record?.text || "").normalize("NFKC");
    if (!BSKY_RE.test(text) || BSKY_SKIP.test(text)) continue;
    const imgs = (p.embed?.images || p.embed?.media?.images || []).filter((i) => i.fullsize);
    if (!imgs.length) continue;
    const rkey = p.uri.split("/").pop();
    out.push({
      uri: p.uri, url: `https://bsky.app/profile/${p.author.handle}/post/${rkey}`, author: p.author.handle,
      date: (p.record?.createdAt || p.indexedAt || "").slice(0, 19) + "Z", text: text.slice(0, 200),
      images: imgs.map((i) => ({ u: i.fullsize, th: i.thumb, w: i.aspectRatio?.width || 0, h: i.aspectRatio?.height || 0, alt: (i.alt || "").slice(0, 120) })),
    });
  }
  // 跟上次合併，舊的也留著（API 只回最近的）
  const seen = new Set(out.map((x) => x.uri));
  // 名單外或被排除的舊資料一併清掉
  for (const x of prev || []) if (!seen.has(x.uri) && BSKY_ACCOUNTS.includes(x.author) && !BSKY_SKIP.test(x.text || "")) out.push(x);
  out.sort((a, b) => (a.date < b.date ? 1 : -1));
  log(`Bluesky：${out.length} 則貼文、${out.reduce((n, x) => n + x.images.length, 0)} 張照片`);
  return out.slice(0, BSKY_KEEP);
}

/* YENA 官方 X 的照片：X 官方「嵌入時間軸」用的公開資料（免登入）。
   這裡回的是 X 挑的精選貼文，不是最新的；每次抓到的都會累積保存。只收照片，不收影片縮圖。 */
const X_USER = "YENA_OFFICIAL";
async function xPhotos(prev = []) {
  const html = await get(`https://syndication.twitter.com/srv/timeline-profile/screen-name/${X_USER}`, { headers: { Accept: "text/html" } });
  const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error("no timeline data");
  const entries = JSON.parse(m[1])?.props?.pageProps?.timeline?.entries || [];
  const out = [];
  for (const e of entries) {
    const t = e.content?.tweet;
    if (!t || t.user?.screen_name !== X_USER || t.retweeted_status) continue;
    const photos = (t.extended_entities?.media || []).filter((x) => x.type === "photo");
    if (!photos.length) continue;
    const d = new Date(t.created_at);
    out.push({
      id: t.id_str, date: isNaN(d) ? "" : d.toISOString().slice(0, 19) + "Z",
      url: `https://x.com/${X_USER}/status/${t.id_str}`,
      text: decode(t.full_text || "").replace(/https:\/\/t\.co\/\S+/g, "").trim().slice(0, 200),
      images: photos.map((x) => ({ u: x.media_url_https + "?name=large", th: x.media_url_https + "?name=small", w: x.original_info?.width || 0, h: x.original_info?.height || 0 })),
    });
  }
  const seen = new Set(out.map((x) => x.id));
  for (const x of prev || []) if (!seen.has(x.id)) out.push(x);
  out.sort((a, b) => (a.date < b.date ? 1 : -1));
  log(`X：${out.length} 則貼文、${out.reduce((n, x) => n + x.images.length, 0)} 張照片`);
  return out.slice(0, 600);
}

/* Wikimedia Commons：主分類＋「Choi Ye-na in 2018」…各年份子分類（CC 授權照片）。
   Commons 會限流，一個一個慢慢讀 */
async function commons() {
  const cats = [COMMONS_CAT];
  const sub = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&list=categorymembers&cmtitle=${encodeURIComponent("Category:Choi_Ye-na_by_year")}&cmtype=subcat&cmlimit=50`, { type: "json", headers: { "Api-User-Agent": UA } });
  for (const c of sub.query?.categorymembers || []) cats.push(c.title);
  const pages = new Map();
  for (const cat of cats) {
    await sleep(1500);
    const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=categorymembers&gcmtitle=${encodeURIComponent(cat)}&gcmtype=file&gcmlimit=200&prop=imageinfo&iiprop=url|extmetadata|timestamp&iiurlwidth=900`;
    const j = await get(u, { type: "json", headers: { "Api-User-Agent": UA } });
    for (const p of j.query?.pages || []) pages.set(p.title, p);
  }
  return [...pages.values()].map((p) => {
    const ii = p.imageinfo?.[0] || {};
    const md = ii.extmetadata || {};
    return {
      u: ii.thumburl || ii.url,
      full: ii.url,
      page: ii.descriptionurl,
      title: p.title.replace(/^File:/, "").replace(/\.\w+$/, ""),
      date: (md.DateTimeOriginal?.value || ii.timestamp || "").replace(/<[^>]+>/g, "").slice(0, 10),
      artist: strip(md.Artist?.value || ""),
      license: strip(md.LicenseShortName?.value || ""),
    };
  }).filter((p) => p.u).sort((a, b) => (a.date < b.date ? 1 : -1));
}

/* K-pop Fandom wiki 的「Yena (singer)/Gallery」：Produce 48、IZ*ONE 各專輯到 solo 的宣傳照、畫報、SNS。
   日期用上傳日；少數晚很多才上傳的，用下面的實際發行日 */
const FANDOM_DATES = { "Produce 48": "2018-06-15", "Color*IZ": "2018-10-29", "Suki to Iwasetai": "2019-02-06", "Heart*IZ": "2019-04-01", "Buenos Aires": "2019-06-26", "Vampire": "2019-09-25", "Bloom*IZ": "2020-02-17", "Oneiric Diary": "2020-06-15", "Twelve": "2020-10-21", "One-reeler / Act IV": "2020-12-07", "2023 Season's Greetings <Yena'S Fruit Store>": "2022-12-15", "2024 Season's Greetings <Tell,Re,Fa,Si>": "2023-12-01", "ˣ‿ˣ (SMiLEY)": "2022-01-17", "Smartphone": "2022-08-03", "Love War": "2023-01-16" };
async function fandom() {
  const API = "https://kpop.fandom.com/api.php";
  const page = "Yena (singer)/Gallery";
  const p = await get(`${API}?action=parse&format=json&formatversion=2&prop=wikitext&page=${encodeURIComponent(page)}`, { type: "json" });
  const items = [];
  let section = "";
  for (const line of (p.parse?.wikitext || "").split("\n")) {
    const h = line.match(/^==+\s*(.+?)\s*==+/);
    if (h) { section = h[1]; continue; }
    const m = line.match(/^([^|<{=\[][^|]*\.(?:png|jpe?g|webp))\s*\|(.*)$/i);
    if (!m || /^(Miscellaneous|Merchandise)$/i.test(section)) continue;   // 專輯 logo、跟宣傳照重複的周邊不收
    const cap = m[2].replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1").replace(/\{\{small\|([^}]*)\}\}/g, "$1").replace(/'''?|<br\s*\/?>/g, " ").replace(/^\|/, "").replace(/\s+/g, " ").trim();
    // 相簿名稱：去掉 (1)(2) 編號、(Spring ver.) 這類版本、引號
    const album = cap.replace(/\s*\((\d+|[^)]*ver\.)\)/gi, "").replace(/["“”]/g, "").replace(/\s+/g, " ").trim();
    items.push({ file: m[1].trim().replace(/_/g, " "), cap, album, section });
  }
  const info = {};
  for (let i = 0; i < items.length; i += 50) {
    const titles = items.slice(i, i + 50).map((x) => "File:" + x.file).join("|");
    const r = await get(`${API}?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url|timestamp|size&iiurlwidth=500&titles=${encodeURIComponent(titles)}`, { type: "json" });
    for (const pg of r.query?.pages || []) if (pg.imageinfo) info[pg.title.replace(/^File:/, "").replace(/_/g, " ")] = pg.imageinfo[0];
    await sleep(800);
  }
  const up1 = (s) => s.replace(/^./, (c) => c.toUpperCase());
  const out = [];
  for (const x of items) {
    const ii = info[up1(x.file)];
    if (!ii?.url) continue;
    const fixed = Object.entries(FANDOM_DATES).find(([k]) => x.album.replace(/["“”]/g, "") === k.replace(/["“”]/g, ""));
    out.push({ u: ii.url, th: ii.thumburl || ii.url, w: ii.width, h: ii.height, cap: x.cap, album: x.album, section: x.section, date: fixed ? fixed[1] : (ii.timestamp || "").slice(0, 10) });
  }
  log(`Fandom：${out.length} 張`);
  return out;
}

/* GitHub Issue Forms：### 欄位名稱\n\n內容 */
function parseIssueForm(body = "") {
  const out = {};
  for (const part of body.split(/^###\s+/m).slice(1)) {
    const [head, ...rest] = part.split("\n");
    const v = rest.join("\n").trim();
    out[head.trim()] = v === "_No response_" ? "" : v;
  }
  return out;
}
async function community() {
  const headers = { Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const issues = await get(`https://api.github.com/repos/${REPO}/issues?labels=approved&state=all&per_page=100`, { type: "json", headers });
  const out = { schedule: [], events: [], goods: [] };
  for (const is of issues) {
    if (is.pull_request) continue;
    const labels = is.labels.map((l) => l.name);
    const f = parseIssueForm(is.body);
    const base = { issue: is.number, issueUrl: is.html_url, by: is.user?.login || "" };
    const pick = (...keys) => { for (const k of keys) { const hit = Object.keys(f).find((h) => h.includes(k)); if (hit && f[hit]) return f[hit]; } return ""; };
    const date = (pick("日期", "Date").match(/\d{4}-\d{2}-\d{2}/) || [""])[0];
    if (labels.includes("schedule") && date) {
      out.schedule.push({ ...base, date, time: (pick("時間", "Time").match(/\d{1,2}:\d{2}/) || [""])[0], title: pick("標題", "Title") || is.title, category: (pick("分類", "Category").match(/\b(release|show|award|variety|concert|goods|live|etc)\b/) || ["", "etc"])[1], place: pick("地點", "Place"), note: pick("說明", "Note"), link: pick("連結", "Link") });
    } else if (labels.includes("fan-event") && date) {
      out.events.push({ ...base, date, end: (pick("結束", "End").match(/\d{4}-\d{2}-\d{2}/) || [""])[0], title: pick("活動名稱", "Title") || is.title, kind: pick("類型", "Type"), place: pick("地點", "Place"), host: pick("主辦", "Host"), note: pick("說明", "Note"), link: pick("連結", "Link"), image: pick("圖片", "Image").match(/https?:\/\/\S+?\.(?:jpe?g|png|webp|gif)/i)?.[0] || "" });
    } else if (labels.includes("goods")) {
      out.goods.push({ ...base, name: pick("品名", "Name") || is.title, type: pick("類型", "Type"), status: (pick("狀態", "Status").match(/\b(preorder|onsale|upcoming|soldout|ended)\b/) || ["", "onsale"])[1], release: date, preorderEnd: (pick("截止", "Deadline").match(/\d{4}-\d{2}-\d{2}/) || [""])[0], note: pick("說明", "Note"), stores: (pick("購買連結", "Store").match(/https?:\/\/\S+/g) || []).map((u) => ({ name: new URL(u).hostname.replace(/^www\./, ""), url: u })), image: pick("圖片", "Image").match(/https?:\/\/\S+?\.(?:jpe?g|png|webp|gif)/i)?.[0] || "" });
    }
  }
  return out;
}

/* 新聞標題翻譯：MyMemory 免費 API（免金鑰，每天約 5000 字元額度）
   只翻還沒翻過的標題，結果永久存在 auto.json 的 tr，額度用完就留到下次 */
const TR_LANGS = { zh: "zh-TW", en: "en", ko: "ko" };
const TR_SRC = { ...TR_LANGS, ja: "ja" };
const TR_BUDGET = 4000; // 每次執行最多送出的字元數
// 影片標題先拿掉 #hashtag 再翻（網站端用同樣規則查表）
// 只拿掉結尾那串 hashtag；句子中間的 #人名 保留文字、去掉 #
const trKey = (s) => s.replace(/(\s*#[^\s#]+)+\s*$/u, "").replace(/#([^\s#]+)/g, "$1").replace(/\s+/g, " ").trim();
// 機器翻譯常把 예나 翻成「藝娜」等，統一成官方中文名
const fixZh = (s) => s.replace(/崔(藝|艺|睿|禮|礼|叡)娜/g, "崔叡娜").replace(/(藝|艺|睿|禮|礼)娜/g, "叡娜");
const detectLang = (s) => (/[가-힯]/.test(s) ? "ko" : /[぀-ヿ]/.test(s) ? "ja" : /[一-鿿]/.test(s) ? "zh" : "en");
async function translateTitles(list, cache) {
  let used = 0, n = 0;
  for (const { text, from } of list) {
    if (!text || text.length < 2 || !/[\p{L}]/u.test(text)) continue;
    const have = cache[text] || {};
    for (const to of Object.keys(TR_LANGS)) {
      if (to === from || have[to]) continue;
      if (used + text.length > TR_BUDGET) return { n, used, stopped: "budget" };
      try {
        const j = await get(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${TR_SRC[from]}|${TR_LANGS[to]}`, { type: "json", timeout: 15000 });
        used += text.length;
        if (j.quotaFinished || +j.responseStatus === 429) return { n, used, stopped: "quota" };
        const out = decode(j.responseData?.translatedText || "").trim();
        if (+j.responseStatus === 200 && out && !/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(out)) { have[to] = to === "zh" ? fixZh(out) : out; n++; }
      } catch (e) { return { n, used, stopped: e.message }; }
      await sleep(300);
    }
    if (Object.keys(have).length) cache[text] = have;
  }
  return { n, used, stopped: "" };
}

/* 從新聞偵測行程：找「未來日期＋出演／發行等關鍵字」，標成待確認，附原文連結 */
const EN_MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const EVENT_WORDS = /카운트다운|countdown|跨年|연말|방송|팝업|오픈|열린다|진행|출연|출격|참석|합류|라인업|개최|컴백|발매|공개|팬미팅|팬사인회|콘서트|투어|공연|무대|시상식|어워즈|페스티벌|축제|perform|lineup|line-up|attend|comeback|release|fan ?meeting|concert|tour|festival|awards|出演|出席|陣容|回歸|發行|演唱會|見面會|頒獎/i;
// 爭議、八卦類新聞的日期通常不是行程
const NOISE_WORDS = /표절|논란|해명|의혹|사과|루머|열애|controvers|plagiar|rumou?r|爭議|抄襲|道歉/i;
const CAT_RULES = [
  [/跨年|카운트다운|countdown|new year'?s eve|송년|제야/i, "concert"],
  [/컴백|발매|comeback|release|回歸|發行/i, "release"],
  [/어워즈|시상식|awards|MAMA|AAA|MMA|頒獎/i, "award"],
  [/콘서트|투어|팬미팅|팬콘|concert|tour|fan ?meeting|演唱會|見面會/i, "concert"],
  [/뮤직뱅크|인기가요|음악중심|엠카운트다운|쇼챔피언|더쇼|music bank|inkigayo|music core|countdown/i, "show"],
  [/축제|페스티벌|festival|가요대전|가요대축제|가요대제전|카운트다운|countdown|跨年|연말 무대/i, "concert"],
  [/예능|라디오|방송|놀면 뭐하니|아는 형님|런닝맨|radio|variety|綜藝/i, "variety"],
  [/팝업|뮤즈|모델|콜라보|협업|pop-?up|collab/i, "etc"],
];
// 只有「21일」沒有月份時，用文章日期推月份（取最接近發文日的那個月）
function dayOnly(pub, d, hint) {
  const c = [-1, 0, 1].map((k) => Date.UTC(pub.getUTCFullYear(), pub.getUTCMonth() + k, d)).filter((t) => new Date(t).getUTCDate() === d);
  const pick = hint === "오는" ? c.filter((t) => t >= pub - 86400000) : hint === "지난" ? c.filter((t) => t <= +pub + 86400000) : c;
  return (pick.length ? pick : c).sort((a, b) => Math.abs(a - pub) - Math.abs(b - pub))[0];
}
function newsEvents(newsByLang) {
  const found = new Map();
  const now = Date.now();
  for (const [lang, list] of Object.entries(newsByLang || {})) {
    for (const n of list) {
      const text = `${n.title} ${n.desc || ""}`;
      if (!EVENT_WORDS.test(text) || NOISE_WORDS.test(n.title)) continue;
      const pub = new Date(n.date || now);
      const dates = [];
      for (const m of text.matchAll(/(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일/g)) dates.push([m[1], +m[2], +m[3]]);
      for (const m of text.matchAll(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日/g)) dates.push([m[1], +m[2], +m[3]]);
      for (const m of text.matchAll(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:,\s*(\d{4}))?/gi)) dates.push([m[3], EN_MON[m[1].slice(0, 3).toLowerCase()], +m[2]]);
      // 「오는 21일」「21일 방송」「21일 오후 6시」這類只寫日的韓文
      for (const m of text.matchAll(/(?<![\d월])(?:(오는|지난)\s*)?(\d{1,2})일\s*(?:\([월화수목금토일]\)\s*)?(?=(?:오후|오전|저녁|밤|\d{1,2}시|방송|첫 방송|공개|발매|개최|열리|열린|진행|출연|오픈))/g)) {
        const t = dayOnly(pub, +m[2], m[1]);
        if (t) { const x = new Date(t); dates.push([String(x.getUTCFullYear()), x.getUTCMonth() + 1, x.getUTCDate()]); }
      }
      // 「台北跨年」「New Year's Eve」這類只說跨年、沒寫日期的 → 12/31
      if (/跨年|new year'?s eve|송년|제야/i.test(text) && !dates.some(([, mo, d]) => mo === 12 && d === 31)) {
        const m = pub.getUTCMonth() + 1;
        if (m >= 10 || m === 1) dates.push([String(m === 1 ? pub.getUTCFullYear() - 1 : pub.getUTCFullYear()), 12, 31]);
      }      for (const [y0, mo, d] of dates) {
        if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
        let y = +y0 || pub.getUTCFullYear();
        let when = Date.UTC(y, mo - 1, d);
        if (!y0 && when < pub - 20 * 86400000) { y++; when = Date.UTC(y, mo - 1, d); } // 年底文章講明年 1 月
        if (when < now - 30 * 86400000 || when > now + 150 * 86400000) continue; // 最近 30 天到未來 5 個月
        const date = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const category = (CAT_RULES.find(([re]) => re.test(text)) || [, "etc"])[1];
        const key = date + category;
        if (!found.has(key)) found.set(key, { date, category, title: n.title, url: n.url, source: n.source, lang, refs: 1 });
        else found.get(key).refs++;
      }
    }
  }
  return [...found.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

/* ---------------- 主流程 ---------------- */
async function main() {
  const prev = await readJson(OUT, {});
  const manual = await loadManual();
  const data = { ...prev, errors: [] };
  const run = async (name, fn) => {
    const t = Date.now();
    try { await fn(); log(`✓ ${name} (${Date.now() - t}ms)`); }
    catch (e) { data.errors.push(`${name}: ${e.message}`); log(`✗ ${name}: ${e.message}`); }
  };

  data.news = { ...(prev.news || {}) };
  await Promise.all(Object.keys(NEWS_FEEDS).map((lang) => run(`news.${lang}`, async () => { data.news[lang] = await newsFor(lang, prev.news?.[lang]); })));
  // 人工審核：js/data.js 的 newsHide 列的網址（片段）整則拿掉
  const hide = (manual.newsHide || []).filter(Boolean);
  for (const lang of Object.keys(data.news)) data.news[lang] = (data.news[lang] || []).filter((n) => !hide.some((k) => n.url.includes(k)));
  await run("itunes", async () => { data.releases = await itunes(prev.releases); });
  await run("youtube", async () => { data.youtube = await youtube(prev.youtube); });
  await run("wiki.awards", async () => { data.awards = await wikiAwards(); });
  await run("wiki.wins", async () => { const r = await musicShowWins(prev.winsCache); data.wins = r.wins; data.winsCache = r.cache; });
  // Commons、Fandom 的舊照片很少變動，一天讀一次就好（失敗或還沒到時間就沿用上次的）
  const daily = (k) => !prev[k] || Date.now() - new Date(prev[k]) > 20 * 3600000;
  Object.assign(data, { commons: prev.commons, fandom: prev.fandom, commonsAt: prev.commonsAt, fandomAt: prev.fandomAt });
  if (daily("commonsAt") || (prev.commons || []).length < 5) await run("commons", async () => { data.commons = await commons(); data.commonsAt = new Date().toISOString(); });
  if (daily("fandomAt") || !prev.fandom) await run("fandom", async () => { data.fandom = await fandom(); data.fandomAt = new Date().toISOString(); });
  await run("bluesky", async () => { data.bsky = await bluesky(prev.bsky); });
  // X 對機房 IP 常回 429，6 小時試一次就好；失敗時保留上次的資料
  if (!prev.xTried || Date.now() - new Date(prev.xTried) > 6 * 3600000) {
    data.xTried = new Date().toISOString();
    await run("x", async () => { data.x = await xPhotos(prev.x); });
  }
  await run("community", async () => { data.community = await community(); });

  // og:image / 摘要：新聞（新的優先）＋人工資料裡的連結
  const og = { ...(prev.og || {}) };
  const want = [];
  const pictorial = new Set();
  const recent = Date.now() - 14 * 864e5;
  for (const lang of Object.keys(data.news || {})) for (const n of data.news[lang] || []) {
    // 舊的 og 資料沒有圖說：近兩週的新聞重抓一次
    if (og[n.url] && og[n.url].cap === undefined && !og[n.url].failed && new Date(n.date) > recent) delete og[n.url];
    if (PICTORIAL_RE.test(n.title)) { pictorial.add(n.url); if (og[n.url] && !og[n.url].imgs && !og[n.url].failed) delete og[n.url]; }
    if (!og[n.url]) want.push(n.url);
  }
  for (const n of manual.news || []) if (n.url && !og[n.url]) want.push(n.url);
  for (const e of manual.schedule || []) if (e.link && !og[e.link]) want.push(e.link);
  for (const f of manual.feed || []) if (f.url && !og[f.url] && !/youtube\.com/.test(f.url)) want.push(f.url);
  await run("og", async () => {
    const list = [...new Set(want)].slice(0, OG_FETCH_LIMIT);
    await pool(list, 6, async (u) => {
      try { og[u] = { ...(await fetchOg(u, pictorial.has(u))), at: new Date().toISOString().slice(0, 10) }; }
      catch (e) { og[u] = { image: "", desc: "", failed: true, at: new Date().toISOString().slice(0, 10) }; }
    });
    log(`og fetched ${list.length}, pending ${Math.max(0, new Set(want).size - list.length)}`);
  });
  // 清掉 30 天前失敗的，下次重試
  for (const [u, v] of Object.entries(og)) if (v.failed && Date.now() - new Date(v.at) > 30 * 86400000) delete og[u];
  data.og = og;
  for (const lang of Object.keys(data.news || {})) for (const n of data.news[lang]) {
    if (n.thumb && n.thumb.startsWith("/")) n.thumb = "https://www.bing.com" + n.thumb;
    const o = og[n.url];
    if (o?.image) n.image = o.image;
    if (o?.imgs && o.imgs.length >= 2) n.images = o.imgs;
    if (o?.desc && o.desc.length > (n.desc || "").length) n.desc = o.desc;
    // 封面圖說寫的是別人（沒提到 YENA）→ 網站上不放這張圖
    if (capNotYena(o?.cap)) n.imgOff = true; else delete n.imgOff;
    // 圖說一開頭就是 YENA＝2、有提到＝1：同一件事多家報導時，網站優先選這則當代表
    const yc = o?.cap ? (YENA_NAME.test(o.cap.slice(0, 14)) ? 2 : YENA_NAME.test(o.cap) ? 1 : 0) : 0;
    if (yc) n.imgYena = yc; else delete n.imgYena;
  }

  await run("newsEvents", async () => { data.newsEvents = newsEvents(data.news); log(`從新聞偵測到 ${data.newsEvents.length} 個可能的行程`); });

  // 標題翻譯（新的優先；人工精選消息是中文）
  data.tr = { ...(prev.tr || {}) };
  for (const v of Object.values(data.tr)) if (v.zh) v.zh = fixZh(v.zh);
  await run("translate", async () => {
    const list = [
      ...(manual.news || []).map((n) => ({ text: n.title, from: "zh", date: n.date })),
      ...Object.entries(data.news || {}).flatMap(([lang, l]) => l.map((n) => ({ text: n.title, from: lang, date: n.date }))),
      // 社群「最新動態」：官方影片標題與人工整理的動態
      ...((data.youtube && data.youtube.videos) || []).slice(0, 40).map((v) => { const text = trKey(v.title); return { text, from: detectLang(text), date: v.date }; }),
      ...(manual.feed || []).map((f) => ({ text: f.text, from: detectLang(f.text), date: f.date })),
    ].sort((a, b) => (a.date < b.date ? 1 : -1));
    const r = await translateTitles(list, data.tr);
    log(`翻譯 ${r.n} 個標題（${r.used} 字元）${r.stopped ? "，暫停：" + r.stopped : ""}`);
  });
  // 只保留目前還用得到的翻譯
  const alive = new Set([
    ...(manual.news || []).map((n) => n.title), ...Object.values(data.news || {}).flat().map((n) => n.title),
    ...((data.youtube && data.youtube.videos) || []).map((v) => trKey(v.title)), ...(manual.feed || []).map((f) => f.text),
  ]);
  for (const k of Object.keys(data.tr)) if (!alive.has(k)) delete data.tr[k];

  const before = JSON.stringify({ ...prev, updatedAt: 0, errors: 0 });
  data.updatedAt = new Date().toISOString();
  const after = JSON.stringify({ ...data, updatedAt: 0, errors: 0 });
  if (before === after) { log("資料沒有變化"); return; }
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(data) + "\n");
  log(`已寫入 ${path.relative(ROOT, OUT)}（${(JSON.stringify(data).length / 1024).toFixed(0)} KB）${data.errors.length ? `，${data.errors.length} 個來源失敗` : ""}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
