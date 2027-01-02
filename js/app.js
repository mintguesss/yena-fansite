/* =========================================================
   YENA 非官方粉絲站 — 主程式
   單頁式網站，以網址 #頁面?d=詳細 切換。
   人工資料：js/data.js　自動資料：data/auto.json（GitHub Actions 定時更新）
   ========================================================= */
(() => {
  "use strict";
  const D = window.YENA_DATA;
  const I18N = window.YENA_I18N || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $("#app");
  const DAY = 86400000;
  let A = {}; // 自動資料
  const M = {}; // 合併後資料

  /* ---------------- 語言 ---------------- */
  const LANGS = { zh: "中文", en: "EN", ko: "한국어" };
  let LANG = (() => {
    try { const s = localStorage.getItem("yena-lang"); if (LANGS[s]) return s; } catch (e) {}
    const n = (navigator.language || "").toLowerCase();
    return n.startsWith("ko") ? "ko" : n.startsWith("en") ? "en" : "zh";
  })();
  const t = (s, v) => {
    let r = LANG === "zh" ? s : (I18N[LANG] && I18N[LANG][s]) || s;
    if (v) r = r.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ""));
    return r;
  };
  const P_L = (k) => (D.profile.i18n && D.profile.i18n[LANG] && D.profile.i18n[LANG][k]) || null;
  const locale = () => ({ zh: "zh-TW", en: "en-US", ko: "ko-KR" }[LANG]);

  /* ---------------- 工具函式 ---------------- */
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  const pad = (n) => String(n).padStart(2, "0");
  const hid = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const kst = (date, time) => { const d = date.length === 7 ? date + "-01" : date; return new Date(`${d}T${time || "00:00"}:00+09:00`); };
  const fmtDate = (s = "") => s.slice(0, 10).replace(/-/g, ".");
  const kstYmd = (d) => { const k = new Date(d.getTime() + 9 * 3600000); return `${k.getUTCFullYear()}-${pad(k.getUTCMonth() + 1)}-${pad(k.getUTCDate())}`; };
  const todayStr = () => kstYmd(new Date());
  const localTime = (d) => d.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit", hour12: false });
  const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const isKstUser = /Seoul/.test(userTz);
  const WD = { zh: "日一二三四五六".split(""), en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], ko: "일월화수목금토".split("") };
  const weekday = (s) => WD[LANG][new Date(kst(s).getTime() + 9 * 3600000).getUTCDay()];
  const ym = (y, m) => (LANG === "en" ? new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" }) : t("{y} 年 {m} 月", { y, m }));
  const daysFrom = (a, b) => Math.round((kst(b) - kst(a)) / DAY);
  const verifiedTag = (v) => (v === false ? ` <span class="tag gray" title="${esc(t("資料尚未經官方來源確認"))}">${t("待確認")}</span>` : "");
  const sortKey = (x) => x.iso || (x.date ? (x.date.length === 7 ? x.date + "-01" : x.date) + "T12:00:00+09:00" : "");
  const byNew = (a, b) => (sortKey(a) < sortKey(b) ? 1 : -1);
  const ago = (iso) => {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (!(m >= 0)) return fmtDate(iso);
    if (m < 60) return t("{n} 分鐘前", { n: Math.max(1, m) });
    if (m < 1440) return t("{n} 小時前", { n: Math.round(m / 60) });
    if (m < 1440 * 7) return t("{n} 天前", { n: Math.round(m / 1440) });
    return fmtDate(iso);
  };
  const norm = (s) => (s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

  const toast = (msg, ms = 2200) => {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), ms);
  };

  window.__imgErr = (el) => {
    const fb = el.dataset.fb;
    // 只退回一次，避免同一張壞圖無限重試
    if (fb && !el.dataset.tried && el.getAttribute("src") !== fb) { el.dataset.tried = "1"; el.src = fb; return; }
    el.onerror = null;
    el.classList.add("img-broken");
    el.closest("[data-imgbox]")?.classList.add("no-img");
  };
  const img = (u, alt = "", { fb = "", cls = "", attrs = "", lazy = true } = {}) =>
    u ? `<img src="${esc(u)}" ${fb ? `data-fb="${esc(fb)}"` : ""} alt="${esc(alt)}" ${lazy ? 'loading="lazy"' : ""} referrerpolicy="no-referrer" onerror="__imgErr(this)" ${cls ? `class="${cls}"` : ""} ${attrs}>` : "";

  const CATS = {
    release: { label: "發行", color: "#ff7eb6" },
    show: { label: "音樂節目", color: "#7cc8ff" },
    award: { label: "頒獎典禮", color: "#f5b700" },
    variety: { label: "綜藝 / 廣播", color: "#3bbf86" },
    concert: { label: "演唱會 / 見面會", color: "#b18cff" },
    goods: { label: "周邊", color: "#ff9f43" },
    live: { label: "直播", color: "#ff6b6b" },
    fan: { label: "應援活動", color: "#ff4f9a" },
    etc: { label: "其他", color: "#9a8e72" },
    anniv: { label: "紀念日", color: "#ff4f7b" },
  };
  const TYPES = { mini: "迷你專輯", single: "單曲專輯", digital: "數位單曲", japan: "日本作品", collab: "合作 / 客串", version: "其他版本" };
  const GOODS_STATUS = {
    preorder: { label: "預購中", cls: "pink" },
    onsale: { label: "販售中", cls: "green" },
    upcoming: { label: "即將開賣", cls: "yellow" },
    soldout: { label: "已售完", cls: "gray" },
    ended: { label: "已結束", cls: "gray" },
  };
  const GCATS = { promo: "宣傳照", award: "頒獎典禮", pictorial: "畫報", sns: "日常 SNS", stage: "舞台活動", throwback: "經典回顧", news: "新聞照片", video: "官方影片", cc: "CC 授權" };
  const NEWS_LANGS = { zh: "中文", ko: "한국어", en: "English" };

  /* ---------------- SVG 圖示 ---------------- */
  const ICONS = {
    x: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>`,
    youtube: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.75 15.02V8.98L15.5 12z"/></svg>`,
    tiktok: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 2h-3.4v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.4 6.4 0 1 0 5.4 6.3V8.6a8.3 8.3 0 0 0 4.9 1.6V6.8a4.9 4.9 0 0 1-4.9-4.8z"/></svg>`,
    weibo: `<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17" text-anchor="middle" font-size="14" font-weight="900" fill="currentColor" font-family="sans-serif">微</text></svg>`,
    douyin: `<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17" text-anchor="middle" font-size="14" font-weight="900" fill="currentColor" font-family="sans-serif">抖</text></svg>`,
    facebook: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.7 22v-8.2h2.8l.5-3.4h-3.3V8.3c0-1 .4-1.7 1.8-1.7H17V3.6c-.3 0-1.3-.1-2.4-.1-2.5 0-4.2 1.5-4.2 4.3v2.6H7.5v3.4h2.9V22z"/></svg>`,
    berriz: `<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17.5" text-anchor="middle" font-size="15" font-weight="900" fill="currentColor" font-family="sans-serif">B</text></svg>`,
    bilibili: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2.5" y="6" width="19" height="14" rx="3"/><path d="M7 2.5 9.5 6M17 2.5 14.5 6M8.5 12v2M15.5 12v2" stroke-linecap="round"/></svg>`,
  };
  const SNS_BG = { x: "#111", instagram: "linear-gradient(45deg,#f9a825,#e91e63,#7b1fa2)", youtube: "#ff0033", tiktok: "#111", weibo: "#e6162d", bilibili: "#00a1d6", douyin: "#111", facebook: "#1877f2", berriz: "#7a4dff" };
  const snsIcon = (p) => `<span class="sns-icon" style="background:${SNS_BG[p] || "#999"}">${ICONS[p] || ""}</span>`;

  /* =========================================================
     資料合併（人工 data.js ＋ 自動 auto.json）
     ========================================================= */
  const kpThumb = (u) => (/cdn\.kpopping\.com/.test(u) ? `https://kpopping.com/api/kpics-image?url=${encodeURIComponent(u)}&size=medium&v=3` : /image\.starnewskorea\.com\/21\//.test(u) ? u.replace("starnewskorea.com/21/", "starnewskorea.com/i/o-640/21/") : u);
  const ytThumb = (v, big) => (v.short ? `https://i.ytimg.com/vi/${v.id}/oar2.jpg` : `https://i.ytimg.com/vi/${v.id}/${big ? "maxresdefault" : "hqdefault"}.jpg`);
  const ytFb = (v) => `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;

  function autoType(a) {
    if (/japanese|日本|[ぁ-んァ-ン]/i.test(a.title)) return "japan";
    if (/chinese|sped up|remix|ver\.|version|instrumental/i.test(a.title)) return "version";
    if (a.kind === "EP") return "mini";
    if (a.kind === "Single" && a.trackCount >= 3) return "single";
    return "digital";
  }
  function buildReleases() {
    const it = (A.releases || []).map((a) => ({ ...a, used: false }));
    const nm = (s) => norm((s || "").replace(/\(.*?\)/g, ""));
    const out = D.releases.map((r) => {
      const names = [nm(r.title), norm((r.title.match(/\(([^)]+)\)/) || [])[1]), nm(r.titleTrack)].filter((x) => x && x.length > 1);
      const itn = (a) => [nm(a.title), norm(a.title)];
      const mid = r.date.length === 7 ? new Date(r.date + "-15") : new Date(r.date);
      const dateHit = (a) => (r.date.length === 7 ? a.date.startsWith(r.date) : Math.abs(new Date(a.date) - mid) <= DAY * 1.5);
      const nameHit = (a) => names.some((n) => itn(a).some((m) => m && (m.includes(n) || n.includes(m))));
      const a = it.find((a) => !a.used && dateHit(a) && nameHit(a)) || it.find((a) => !a.used && dateHit(a)) || it.find((a) => !a.used && nameHit(a) && Math.abs(new Date(a.date) - mid) < DAY * 45);
      if (a) a.used = true;
      const tt = nm(r.titleTrack);
      let tracks = (r.tracks || []).map((name, i) => ({ n: i + 1, name, title: i === 0 }));
      if (a && a.tracks && a.tracks.length) {
        const ti = Math.max(0, a.tracks.findIndex((x) => !/instrumental|inst\.|mr\b/i.test(x.name) && tt && (nm(x.name) === tt || nm(x.name).includes(tt) || tt.includes(nm(x.name)))));
        tracks = a.tracks.map((x, i) => ({ ...x, title: i === ti }));
      }
      return { ...r, id: "r" + hid(r.title), date: r.date.length === 7 && a ? a.date : r.date, cover: r.cover || (a && a.cover) || "", tracks, apple: a && a.url, it: a || null };
    });
    for (const a of it.filter((a) => !a.used)) {
      out.push({ id: "r" + hid("it" + a.id), title: a.title, type: autoType(a), date: a.date, titleTrack: (a.tracks && a.tracks[0] && a.tracks[0].name) || a.title, note: "", colors: ["#ff7eb6", "#ffd23f"], emoji: "🎵", cover: a.cover, tracks: (a.tracks || []).map((x, i) => ({ ...x, title: i === 0 })), apple: a.url, it: a, auto: true });
    }
    return out.sort(byNew);
  }

  function buildNews() {
    const og = A.og || {};
    const manual = D.news.map((n) => ({ id: "n" + hid(n.url || n.title), title: n.title, date: n.date, desc: n.summary, url: n.url, source: n.source, tags: n.tags || [], image: (og[n.url] && og[n.url].image) || "", lang: "zh", curated: true }));
    const urls = new Set(manual.map((n) => n.url));
    const abs = (u) => (u && u.startsWith("/") ? "https://www.bing.com" + u : safeUrl(u));
    // 人工審核：js/data.js 的 newsHide（整則不顯示）、newsNoImg（配圖不是 YENA，不顯示圖）；網址片段比對
    const hit = (list, u) => (list || []).some((k) => k && (u || "").includes(k));
    const auto = Object.keys(NEWS_LANGS).flatMap((l) => ((A.news && A.news[l]) || []).filter((n) => !urls.has(n.url) && !hit(D.newsHide, n.url)).map((n) => {
      // 縮圖只放確定是 YENA 的：標題以 YENA 開頭，或圖說一開頭就是 YENA（跨年卡司、頒獎典禮等多人新聞的封面常是別人）
      const yenaLead = /^\s*(\[[^\]]*\]\s*|【[^】]*】\s*)?(최예나|예나|YENA|崔叡娜|Choi Ye-?na)/i.test(n.title);
      const off = n.imgOff || hit(D.newsNoImg, n.url) || !(yenaLead || n.imgYena === 2) || /default-user|placeholder|no[-_]?image|logo/i.test(n.image || "");
      return { id: "n" + hid(n.url), title: n.title, date: (n.date || "").slice(0, 10), iso: n.date, desc: n.desc, url: n.url, source: n.source, tags: [], image: off ? "" : abs(n.image) || abs(n.thumb) || "", fb: off ? "" : abs(n.thumb) || "", lang: l, yimg: off ? 0 : n.imgYena || 0 };
    }));
    // 標題機器翻譯（自動更新時用 MyMemory 翻好存在 auto.json 的 tr）
    const tr = A.tr || {};
    for (const n of [...manual, ...auto]) n.tl = n.lang !== LANG && tr[n.title] && tr[n.title][LANG] ? tr[n.title][LANG] : "";
    M.newsAll = [...manual, ...auto].sort(byNew);
    return storyGroups(M.newsAll);
  }
  /* 同一件事常有十幾家媒體報導：3 天內、標題用字很像的歸成一組，只顯示一則（有圖、YENA 在標題前面的優先），其他收在「相同報導」 */
  const NAME_RE = /최예나|예나|yena|choi|ye-na|崔叡娜|叡娜/gi;
  const grams = (s) => {
    s = s.toLowerCase().replace(/\[[^\]]*\]|【[^】]*】/g, " ").replace(NAME_RE, " ");
    const g = new Set();
    for (const w of s.match(/[a-z0-9]+/g) || []) if (w.length > 1) g.add(w);
    for (const run of s.match(/[\p{Script=Han}\p{Script=Hangul}]+/gu) || []) for (let i = 0; i < run.length - 1; i++) g.add(run.slice(i, i + 2));
    return g;
  };
  const gsim = (a, b) => { let k = 0; for (const x of a) if (b.has(x)) k++; return k / Math.max(1, Math.min(a.size, b.size)); };
  function storyGroups(list) {
    const groups = [];
    for (const n of list) {
      const g = grams(n.title), tm = new Date(n.date).getTime();
      const G = groups.find((G) => G.lang === n.lang && G.items.some((m) => Math.abs(m.tm - tm) < 3 * 864e5 && gsim(m.g, g) >= 0.3));
      if (G) G.items.push({ n, g, tm }); else groups.push({ lang: n.lang, items: [{ n, g, tm }] });
    }
    const score = (n) => (n.curated ? 100 : 0) + (n.image ? 10 : 0) + (n.yimg || 0) * 4 -Math.min(9, Math.max(0, n.title.search(/최예나|예나|yena|ye-na|崔叡娜|叡娜/i)) / 4);
    return groups.map((G) => {
      const items = G.items.map((x) => x.n);
      const rep = items.reduce((a, b) => (score(b) > score(a) ? b : a));
      rep.dup = items.filter((x) => x !== rep);
      return { rep, top: items[0] };
    }).sort((a, b) => byNew(a.top, b.top)).map((x) => x.rep);
  }
  const ntitle = (n) => n.tl || n.title;
  // 影片標題與社群動態的翻譯（拿掉 #hashtag 後查表；與 scripts/update.mjs 的 trKey 相同）
  const trKey = (s) => (s || "").replace(/(\s*#[^\s#]+)+\s*$/u, "").replace(/#([^\s#]+)/g, "$1").replace(/\s+/g, " ").trim();
  const trSrc = (s) => (/[가-힯]/.test(s) ? "ko" : /[぀-ヿ]/.test(s) ? "ja" : /[一-鿿]/.test(s) ? "zh" : "en");
  const trOf = (s) => { const k = trKey(s); if (!k || trSrc(k) === LANG) return ""; const r = A.tr && A.tr[k] && A.tr[k][LANG]; return r && r !== k ? r : ""; };
  const trLine = (s) => { const r = trOf(s); return r ? `<span class="tr-line" title="${esc(t("機器翻譯"))}">🌐 ${esc(r)}</span>` : ""; };
  const mtTag = (n) => (n.tl ? `<span class="tag gray" title="${esc(n.title)}">🌐 ${t("機器翻譯")}</span>` : "");

  function buildAlbums() {
    const al = D.gallery.map((g) => ({ ...g, id: "a" + hid(g.url || g.title), images: g.images.map((u) => { const f = (g.from || []).find(([k]) => u.includes(k)); return { u, th: kpThumb(u), link: f ? f[2] : g.url, src: f ? f[1] : g.credit, cors: true }; }) }));
    // 新聞照片：依月份成冊
    const months = new Map();
    const seen = new Set();
    for (const n of M.news) {
      // 畫報新聞：整篇照片自成一本
      if (n.images && n.images.length >= 2 && !seen.has("p:" + n.url)) {
        seen.add("p:" + n.url);
        n.images.forEach((u) => seen.add(u));
        al.push({ id: "ap" + hid(n.url), title: ntitle(n), date: n.date.slice(0, 10), cat: "pictorial", credit: n.source, url: n.url, auto: true,
          images: n.images.map((u) => ({ u, th: u, cap: ntitle(n), link: n.url, src: n.source, date: n.date })) });
        continue;
      }
      if (!n.image || n.curated || seen.has(n.image)) continue;
      // 只收確定是 YENA 的：標題以 YENA 開頭（主角是她），或圖說一開頭就是 YENA；
      // 跨年卡司、頒獎典禮這類多人新聞的封面常是別人。預設頭像、logo 也不收
      const yenaLead = /^\s*(\[[^\]]*\]\s*|【[^】]*】\s*)?(최예나|예나|YENA|崔叡娜|Choi Ye-?na)/i.test(n.title);
      if (!(yenaLead || n.yimg === 2) || /default-user|placeholder|no[-_]?image|logo/i.test(n.image)) continue;
      seen.add(n.image);
      const k = n.date.slice(0, 7);
      if (!months.has(k)) months.set(k, []);
      months.get(k).push({ u: n.image, th: n.image, fb: n.fb, cap: n.title, link: n.url, src: n.source, date: n.date, news: n.id });
    }
    for (const [k, imgs] of months) {
      al.push({ id: "an" + k, title: t("{m} 新聞照片", { m: ym(+k.slice(0, 4), +k.slice(5)) }), date: imgs[0].date, cat: "news", credit: t("各家媒體"), url: "", images: imgs.slice(0, 80), auto: true });
    }
    // IG／SNS 更新（Bluesky 粉絲帳號轉貼，原圖）
    const bm = new Map();
    for (const p of A.bsky || []) {
      const k = p.date.slice(0, 7);
      if (!bm.has(k)) bm.set(k, []);
      for (const im of p.images) bm.get(k).push({ u: im.u, th: im.th, cap: im.alt || t("IG／SNS 更新"), link: p.url, src: `@${p.author}（Bluesky）`, date: p.date.slice(0, 10) });
    }
    for (const [k, imgs] of bm) al.push({ id: "ab" + k, title: t("{m} IG／SNS 更新", { m: ym(+k.slice(0, 4), +k.slice(5)) }), date: imgs[0].date, cat: "sns", credit: t("YENA IG（經 Bluesky 粉絲轉貼）"), url: "https://www.instagram.com/yena.jigumina/", images: imgs, auto: true });
    // YENA 官方 X 的照片
    const xm = new Map();
    for (const p of A.x || []) {
      const k = p.date.slice(0, 7);
      if (!xm.has(k)) xm.set(k, []);
      // 又扁又長的（寬/高 > 2）是投票教學截圖，不是照片
      for (const im of p.images) if (!(im.w && im.h && im.w / im.h > 2) && !(D.xSkip || []).some((s) => im.u.includes(s))) xm.get(k).push({ u: im.u, th: im.th, cap: p.text || "YENA X", link: p.url, src: "@YENA_OFFICIAL", date: p.date.slice(0, 10) });
    }
    for (const [k, imgs] of xm) al.push({ id: "ax" + k, title: t("{m} 官方 X", { m: ym(+k.slice(0, 4), +k.slice(5)) }), date: imgs[0].date, cat: "sns", credit: t("YENA 官方 X"), url: "https://x.com/YENA_OFFICIAL", images: imgs, auto: true });
    // 官方 YouTube
    const vm = new Map();
    for (const v of (A.youtube && A.youtube.videos) || []) {
      const k = v.date.slice(0, 7);
      if (!vm.has(k)) vm.set(k, []);
      vm.get(k).push({ u: ytThumb(v, true), th: ytThumb(v), fb: ytFb(v), cap: v.title, link: `https://www.youtube.com/watch?v=${v.id}`, src: "YENA OFFICIAL", date: v.date.slice(0, 10), video: v.id });
    }
    for (const [k, imgs] of vm) al.push({ id: "ay" + k, title: t("{m} 官方 YouTube", { m: ym(+k.slice(0, 4), +k.slice(5)) }), date: imgs[0].date, cat: "video", credit: "YouTube @YENA_OFFICIAL", url: "https://www.youtube.com/@YENA_OFFICIAL", images: imgs, auto: true });
    // Wikimedia Commons（CC 授權）：一年一本
    const cy = new Map();
    for (const c of A.commons || []) { const y = (c.date || "").slice(0, 4); if (!y) continue; if (!cy.has(y)) cy.set(y, []); cy.get(y).push(c); }
    for (const [y, list] of cy) {
      list.sort((a, b) => (a.date < b.date ? 1 : -1));
      al.push({ id: "acc" + y, title: t("{y} 年 CC 授權照片", { y }), date: list[0].date, cat: "cc", credit: "Wikimedia Commons", url: `https://commons.wikimedia.org/wiki/Category:Choi_Ye-na_in_${y}`, auto: true,
        images: list.map((c) => ({ u: c.u, th: c.u, cap: `${c.title} · © ${c.artist} · ${c.license}`, link: c.page, src: `${c.artist} (${c.license})`, date: c.date, cors: true })) });
    }
    // K-pop Fandom wiki 整理的宣傳照、畫報、SNS：一個專輯／活動一本
    const fm = new Map();
    for (const f of A.fandom || []) { const k = f.section + "|" + f.album; if (!fm.has(k)) fm.set(k, []); fm.get(k).push(f); }
    const FCAT = { Promotional: "promo", Pictorial: "pictorial", SNS: "sns" };
    const FSUF = { Promotional: "宣傳照", Pictorial: "畫報", SNS: "SNS" };
    // Fandom 的英文標題整理成好讀的名稱（出道紀念日、生日、個人照）
    const fandomTitle = (a, sec) => {
      a = a.replace(/Anniversarry/g, "Anniversary");
      let m;
      if ((m = a.match(/^(\d+) Days Debut Anniversary/i))) return t("出道 {n} 天紀念", { n: m[1] });
      if ((m = a.match(/^(\d+)(?:st|nd|rd|th) Debut Anniversary/i))) return t("出道 {n} 週年", { n: m[1] });
      if (/^Happy Birthday/i.test(a)) return t("生日應援照");
      if ((m = a.match(/^Profile photo \((.+)\)$/i))) return `${m[1] === "Yue Hua Entertainment" ? "Yuehua" : m[1]} ${t("個人照")}`;
      return `${a} ${t(FSUF[sec] || "")}`.trim();
    };
    for (const [k, list] of fm) {
      const f = list[0];
      al.push({ id: "af" + hid(k), title: fandomTitle(f.album, f.section), date: list.map((x) => x.date).sort()[0], cat: FCAT[f.section] || "throwback", credit: "K-pop Fandom wiki", url: "https://kpop.fandom.com/wiki/Yena_(singer)/Gallery", auto: true,
        images: list.map((x) => ({ u: x.u, th: x.th, cap: x.cap, link: "https://kpop.fandom.com/wiki/Yena_(singer)/Gallery", src: "K-pop Fandom wiki", date: x.date })) });
    }
    return al;
  }

  function buildGoods() {
    const list = D.goods.map((g) => ({ ...g }));
    for (const g of (A.community && A.community.goods) || []) list.push({ ...g, emoji: "🎁", community: true });
    // iTunes 新的 EP / 單曲專輯 → 自動加入（實體版請以通路為準）
    for (const r of M.releases) {
      if (!r.auto || !["mini", "single"].includes(r.type)) continue;
      if (list.some((g) => g.release === r.date)) continue;
      const q = encodeURIComponent("최예나 " + r.title);
      list.push({ name: r.title, type: TYPES[r.type], emoji: "💿", status: r.date > todayStr() ? "preorder" : "onsale", release: r.date, note: t("自動從 iTunes 新作品加入，實體專輯版本請以各通路為準。"), stores: [{ name: "YES24", url: `https://www.yes24.com/Product/Search?domain=ALL&query=${q}` }, { name: "Aladin", url: `https://www.aladin.co.kr/search/wsearchresult.aspx?SearchTarget=All&SearchWord=${q}` }], auto: true });
    }
    for (const g of list) {
      g.id = "g" + hid(g.name);
      g.img = g.image || goodsImage(g);
    }
    return list;
  }
  function goodsImage(g) {
    const r = g.release && M.releases.find((r) => r.date === g.release && r.cover);
    if (r) return r.cover;
    if (g.keywords && g.keywords.length) {
      const re = new RegExp(g.keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "i");
      const v = ((A.youtube && A.youtube.videos) || []).find((v) => re.test(v.title + " " + v.desc));
      if (v) return ytThumb(v, true);
      const n = M.news.find((n) => n.image && re.test(n.title));
      if (n) return n.image;
    }
    return "";
  }

  function buildFanEvents() {
    return [...(D.fanEvents || []), ...((A.community && A.community.events) || []).map((e) => ({ ...e, community: true }))]
      .map((e) => ({ ...e, id: "f" + hid(e.date + e.title) })).sort((a, b) => (a.date < b.date ? 1 : -1));
  }

  function buildAwards() {
    const manual = D.awards.map((a) => ({ date: a.date, year: a.date.slice(0, 4), event: a.event, award: a.award, work: a.work, result: "Won" }));
    const mk = (s) => norm(s.replace(/\d{4}/g, ""));
    const wiki = (A.awards || []).filter((w) => !manual.some((m) => m.year === w.year && (mk(m.event).includes(mk(w.ceremony)) || mk(w.ceremony).includes(mk(m.event))) && w.result === "Won"))
      .map((w) => ({ date: "", year: w.year, event: w.ceremony, award: w.category, work: /ye-?na/i.test(w.work) ? "" : w.work, result: w.result }));
    return [...manual, ...wiki].sort((a, b) => ((a.date || a.year + "-00") < (b.date || b.year + "-00") ? 1 : -1));
  }

  function mergeAll() {
    M.releases = buildReleases();
    M.news = buildNews();
    M.albums = buildAlbums();
    M.goods = buildGoods();
    M.fanEvents = buildFanEvents();
    M.awards = buildAwards();
    M.wins = A.wins || [];
    M.videos = ((A.youtube && A.youtube.videos) || []).slice();
    for (const v of D.videos) if (!M.videos.some((x) => x.id === v.id)) M.videos.push({ ...v, desc: "", short: false });
    M.videos.sort(byNew);
  }

  /* ---------------- 行程資料整合 ---------------- */
  function extraEvents() {
    const ev = [];
    for (const r of M.releases) {
      if (!r.it || D.schedule.some((e) => e.category === "release" && e.date === r.date)) continue;
      ev.push({ key: "rel" + r.id, date: r.date, time: "", title: t("發行：{x}", { x: r.title }), category: "release", place: t("各大音源平台"), note: "", rel: r.id, auto: true });
    }
    for (const w of M.wins) ev.push({ key: "win" + w.show + w.date, date: w.date, time: "", title: t("🏆 {show} 一位〈{song}〉", { show: w.show, song: w.song }), category: "show", place: "", note: w.episode ? `EP.${w.episode}` : "", auto: true });
    for (const e of (A.community && A.community.schedule) || []) ev.push({ ...e, community: true });
    // 從新聞偵測到的行程（同一天已有人工行程就不重複）
    for (const e of A.newsEvents || []) {
      if (D.schedule.some((s) => s.date === e.date) || ev.some((x) => x.date === e.date && x.category === e.category)) continue;
      ev.push({ key: "nev" + e.date + e.category, date: e.date, time: "", title: e.title, category: e.category, place: "", note: t("從 {n} 則新聞自動偵測，日期與內容請以官方公告為準。", { n: e.refs }), link: e.url, detected: true });
    }
    for (const f of M.fanEvents) ev.push({ key: "fan" + f.id, date: f.date, time: "", title: "💛 " + f.title, category: "fan", place: f.place, note: f.note, link: f.link, fe: f.id });
    return ev;
  }
  function allEvents(years) {
    const list = [...D.schedule.map((e) => ({ ...e })), ...extraEvents()];
    for (const y of years) {
      for (const a of D.anniversaries) {
        const n = y - a.since;
        if (n <= 0) continue;
        list.push({ key: `anniv${a.md}${y}`, date: `${y}-${a.md}`, time: "", title: `${t(a.title)}（${t("{n} " + a.unit, { n })}）`, category: "anniv", place: "", note: "" });
      }
    }
    for (const e of list) e.id = "e" + hid(e.key || e.date + e.title);
    return list.sort((a, b) => kst(a.date, a.time) - kst(b.date, b.time));
  }
  const yearsAround = (y) => [y - 1, y, y + 1];
  function eventRange(e) {
    if (e.time) { const s = kst(e.date, e.time); return { start: s, end: new Date(s.getTime() + 3600000), allDay: false }; }
    return { start: kst(e.date), end: new Date(kst(e.date).getTime() + DAY), allDay: true };
  }
  const nextEvents = (n = 3) => { const now = new Date(); return allEvents(yearsAround(now.getFullYear())).filter((e) => eventRange(e).end > now).slice(0, n); };
  const findEvent = (id) => { const y = new Date().getFullYear(); return allEvents([y - 2, ...yearsAround(y)]).find((e) => e.id === id); };
  function timeLabel(e) {
    if (!e.time) return t("全天");
    const d = kst(e.date, e.time);
    return isKstUser ? `${e.time} KST` : `${e.time} KST<br><small>${t("當地")} ${localTime(d)}</small>`;
  }

  /* 加入行事曆 */
  const icsStamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  function gcalUrl(e) {
    const r = eventRange(e);
    const dates = r.allDay ? `${e.date.replace(/-/g, "")}/${kstYmd(r.end).replace(/-/g, "")}` : `${icsStamp(r.start)}/${icsStamp(r.end)}`;
    const p = new URLSearchParams({ action: "TEMPLATE", text: `[YENA] ${e.title}`, dates, details: e.note || "", location: e.place || "" });
    return `https://calendar.google.com/calendar/render?${p}`;
  }
  function buildIcs(events) {
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//YENA FANS//ZH-TW", "CALSCALE:GREGORIAN"];
    const icsEsc = (s = "") => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    events.forEach((e) => {
      const r = eventRange(e);
      lines.push("BEGIN:VEVENT", `UID:${e.id}@yena-fans`, `DTSTAMP:${icsStamp(new Date())}`);
      if (r.allDay) lines.push(`DTSTART;VALUE=DATE:${e.date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${kstYmd(r.end).replace(/-/g, "")}`);
      else lines.push(`DTSTART:${icsStamp(r.start)}`, `DTEND:${icsStamp(r.end)}`);
      lines.push(`SUMMARY:${icsEsc("[YENA] " + e.title)}`);
      if (e.place) lines.push(`LOCATION:${icsEsc(e.place)}`);
      if (e.note) lines.push(`DESCRIPTION:${icsEsc(e.note)}`);
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }
  function downloadIcs(events, name) {
    saveBlob(new Blob([buildIcs(events)], { type: "text/calendar;charset=utf-8" }), name);
    toast(t("已下載行事曆檔，可匯入 Google / Apple 行事曆"));
  }

  /* ---------------- 共用元件 ---------------- */
  const duck = (cls = "duck-big") => `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true"><use href="#duck"/></svg>`;
  const q = (s) => encodeURIComponent(s);
  const catTag = (k) => { const c = CATS[k] || CATS.etc; return `<span class="tag" style="background:${c.color}22;color:${c.color}">${t(c.label)}</span>`; };
  const autoBadge = (x) => (x.detected ? `<span class="tag gray" title="${esc(t("從新聞自動偵測，尚未經官方確認"))}">📰 ${t("新聞偵測")}</span>` : x.community ? `<span class="tag yellow" title="${esc(t("粉絲投稿，經審核後刊登"))}">${t("投稿")}</span>` : x.auto ? `<span class="tag gray" title="${esc(t("由自動更新程式整理"))}">${t("自動")}</span>` : "");

  function eventHtml(e) {
    const past = eventRange(e).end < new Date();
    return `<div class="event clickable${past ? " past" : ""}" style="border-left-color:${(CATS[e.category] || CATS.etc).color}" data-open="e.${e.id}" tabindex="0" role="button">
      <div class="when"><b>${e.date.slice(5).replace("-", "/")}</b>(${weekday(e.date)}) ${timeLabel(e)}</div>
      <div style="min-width:0;flex:1">
        ${catTag(e.category)} ${autoBadge(e)}
        <h4>${esc(e.title)}</h4>
        ${e.place ? `<p>📍 ${esc(e.place)}</p>` : ""}
        ${e.note ? `<p>${esc(e.note)}</p>` : ""}
      </div>
      <span class="chev" aria-hidden="true">›</span>
    </div>`;
  }

  const coverBox = (r, big) => r.cover
    ? `<div class="cover img" data-imgbox>${img(r.cover.replace("600x600", big ? "1000x1000" : "600x600"), r.title, { fb: r.cover })}<span class="cy">${fmtDate(r.date)} · ${t(TYPES[r.type] || "")}</span></div>`
    : `<div class="cover" style="background:linear-gradient(135deg,${r.colors[0]},${r.colors[1]})"><span class="deco">${r.emoji || "🎵"}</span><span class="cy">${fmtDate(r.date)} · ${t(TYPES[r.type] || "")}</span><span class="ct">${esc(r.title)}</span></div>`;
  const albumCard = (r) => `<article class="card album clickable" data-open="r.${r.id}" tabindex="0" role="button">
      ${coverBox(r)}
      <div class="album-body">
        <h4>${esc(r.title)}${verifiedTag(r.verified)} ${autoBadge(r)}</h4>
        <div class="tt">${t("主打")}：${esc(r.titleTrack)}</div>
        ${r.note ? `<div class="note">${esc(r.note)}</div>` : ""}
        <div class="album-foot"><span>🎵 ${t("{n} 首", { n: r.tracks.length || 1 })}</span>${r.tracks.some((x) => x.preview) ? `<span>▶ ${t("可試聽")}</span>` : ""}<span class="more-link">${t("詳細")} ›</span></div>
      </div>
    </article>`;
  const musicLinks = (r) => {
    const song = (r.titleTrack || r.title).replace(/\s*\((Feat|feat)\..*?\)/, "");
    return `${r.apple ? `<a class="btn sm" href="${esc(r.apple)}" target="_blank" rel="noopener">Apple Music</a>` : ""}
      <a class="btn ghost sm" href="https://www.youtube.com/results?search_query=${q("YENA " + song + " MV")}" target="_blank" rel="noopener">▶ MV</a>
      <a class="btn ghost sm" href="https://open.spotify.com/search/${q("YENA " + song)}" target="_blank" rel="noopener">Spotify</a>
      <a class="btn ghost sm" href="https://www.melon.com/search/total/index.htm?q=${q("최예나 " + song)}" target="_blank" rel="noopener">Melon</a>`;
  };
  const videoCard = (v) => `<button class="card video-card clickable" data-open="v.${esc(v.id)}">
      <div class="vthumb${v.short ? " short" : ""}" data-imgbox>${img(ytThumb(v), v.title, { fb: ytFb(v) })}<span class="play">▶</span>${v.short ? `<span class="vbadge">Shorts</span>` : ""}</div>
      <p class="vt">${esc(v.title)}</p>${trOf(v.title) ? `<p class="vtr">🌐 ${esc(trOf(v.title))}</p>` : ""}<p class="note">${fmtDate(v.date)}${v.views ? ` · 👀 ${v.views.toLocaleString()}` : ""}</p>
    </button>`;
  const langTag = (l) => (l && l !== "zh" ? `<span class="tag gray">${NEWS_LANGS[l]}</span>` : "");
  const dupTag = (n) => (n.dup && n.dup.length ? `<span class="tag gray">${t("另有 {n} 則相同報導", { n: n.dup.length })}</span>` : "");
  const newsItem = (n) => {
    const [y, m, d] = n.date.split("-");
    return `<div class="news-item clickable" data-open="n.${n.id}" tabindex="0" role="button">
      <div class="news-date"><b>${d}</b><span>${y}.${m}</span></div>
      <div class="news-body">
        <h4>${esc(ntitle(n))}</h4>
        ${n.desc ? `<p class="clamp2">${esc(n.desc)}</p>` : ""}
        <div class="news-meta">${n.curated ? `<span class="tag pink">${t("精選")}</span>` : ""}${langTag(n.lang)}${mtTag(n)}${n.tags.map((x) => `<span class="tag">#${esc(t(x))}</span>`).join("")}<span>${esc(n.source)}</span>${n.iso ? `<span>· ${ago(n.iso)}</span>` : ""}${dupTag(n)}</div>
      </div>
      ${n.image ? `<div class="news-thumb" data-imgbox>${img(n.image, "", { fb: n.fb })}</div>` : ""}
    </div>`;
  };
  const newsCard = (n) => `<article class="card news-card clickable" data-open="n.${n.id}" tabindex="0" role="button">
      <div class="nc-img" data-imgbox>${n.image ? img(n.image, "", { fb: n.fb }) : ""}<span class="nc-src">${esc(n.source)}</span></div>
      <div class="nc-body"><div class="news-meta">${n.curated ? `<span class="tag pink">${t("精選")}</span>` : ""}${langTag(n.lang)}<span>${n.iso ? ago(n.iso) : fmtDate(n.date)}</span></div><h4 class="clamp3">${esc(ntitle(n))}</h4></div>
    </article>`;
  function snsCard(s) {
    return `<a class="card sns-card" href="${esc(s.url)}" target="_blank" rel="noopener">
      ${snsIcon(s.platform)}
      <div style="min-width:0"><h4>${esc(t(s.name))}${verifiedTag(s.verified)}</h4><div class="handle">${esc(s.handle)}</div><p>${esc(t(s.desc))}</p>${s.platform === "youtube" && A.youtube && A.youtube.subscribers ? `<p><b>${esc(A.youtube.subscribers)}</b> ${t("訂閱")}</p>` : ""}</div>
    </a>`;
  }
  const submitUrl = (tpl) => `https://github.com/${D.meta.repo}/issues/new?template=${tpl}.yml`;
  const submitBtn = (tpl, label) => D.meta.form
    ? `<a class="btn yellow sm" href="#report" data-rp="${tpl}">✍️ ${label}</a>`
    : `<a class="btn yellow sm" href="${submitUrl(tpl)}" target="_blank" rel="noopener">✍️ ${label}</a>`;
  // 長篇內容（js/content.js）：目前語言沒有時退回中文
  const CT = (k) => { const c = window.YENA_CONTENT || {}; return (c[LANG] && c[LANG][k]) || (c.zh && c.zh[k]) || []; };
  const quizItem = (i) => { const tr = LANG !== "zh" && CT("quiz")[i]; return tr ? { ...D.quiz[i], ...tr } : D.quiz[i]; };
  const glossary = () => (LANG !== "zh" && CT("glossary").length ? CT("glossary") : D.glossary);
  const tipCards = (list) => `<div class="grid grid-3">${list.map(([h, p]) => `<div class="card"><h4 style="margin-top:0">${esc(h)}</h4><p class="note">${esc(p)}</p></div>`).join("")}</div>`;
  const steps = (list) => `<ol class="guide-steps">${list.map(([h, p]) => `<li><div><b>${esc(h)}</b>${p ? `<br><span class="note">${esc(p)}</span>` : ""}</div></li>`).join("")}</ol>`;

  /* =========================================================
     特別日：生日、出道紀念日、發行日（網址加 ?today=2026-09-29 可預覽）
     ========================================================= */
  function specialDay() {
    const ov = new URLSearchParams(location.search).get("today");
    const td = /^\d{4}-\d{2}-\d{2}$/.test(ov || "") ? ov : todayStr();
    const md = td.slice(5), y = +td.slice(0, 4);
    const P = D.profile;
    if (md === P.birth.slice(5)) return { kind: "bday", td, emoji: ["🎂", "🎉", "🐥", "💛", "🎈", "⭐", "💖"], text: t("🎂 HAPPY YENA DAY！今天是 YENA 的 {n} 歲生日", { n: y - +P.birth.slice(0, 4) }), sub: t("和 지구미 一起說生日快樂 💛") };
    if (md === P.soloDebut.slice(5)) return { kind: "solo", td, emoji: ["🎉", "💜", "🐥", "✨", "💖", "😆"], text: t("🎉 Solo 出道 {n} 週年 & 지구미 誕生日！", { n: y - +P.soloDebut.slice(0, 4) }), sub: t("謝謝 YENA，也謝謝每一位 지구미") };
    if (md === P.izoneDebut.slice(5)) return { kind: "izone", td, emoji: ["🌹", "💖", "✨", "🌸", "💜"], text: t("🌹 IZ*ONE 出道 {n} 週年", { n: y - +P.izoneDebut.slice(0, 4) }), sub: t("La Vie en Rose 🌹 永遠記得那一天") };
    const rel = M.releases.find((r) => r.date === td);
    if (rel) return { kind: "release", td, emoji: ["💿", "🎵", "💖", "🍒", "✨"], text: t("💿 今天發行〈{x}〉！", { x: rel.title }), sub: t("一起串流支持 YENA 🎧"), action: `<button class="btn yellow sm" data-open="r.${rel.id}">🎵 ${t("立刻聽")}</button>` };
    const left = daysFrom(td, `${y}-${P.birth.slice(5)}`);
    if (left > 0 && left <= 7) return { kind: "soon", td, quiet: true, text: t("🎂 YENA 生日倒數 D-{n}", { n: left }), sub: t("9/29 一起應援吧！") };
    return null;
  }
  let SP = null;
  function confetti(emoji) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = document.createElement("div");
    box.className = "confetti";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = Array.from({ length: 46 }, () => {
      const e = emoji[Math.floor(Math.random() * emoji.length)];
      return `<span style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 2.2).toFixed(2)}s;animation-duration:${(3.2 + Math.random() * 2.6).toFixed(2)}s;font-size:${(1.1 + Math.random() * 1.4).toFixed(2)}rem;--dx:${Math.round(Math.random() * 160 - 80)}px">${e}</span>`;
    }).join("");
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 8000);
  }
  function renderSpecial() {
    SP = specialDay();
    const el = $("#special");
    document.body.dataset.special = SP ? SP.kind : "";
    if (!SP) { el.innerHTML = ""; return; }
    el.innerHTML = `<div class="special-banner sb-${SP.kind}"><div class="container sb-inner">
      <div class="sb-text"><b>${esc(SP.text)}</b><span>${esc(SP.sub || "")}</span></div>
      <div class="sb-acts">${SP.action || ""}${SP.quiet ? "" : `<button class="btn ghost sm" data-confetti>🎉 ${t("再撒一次")}</button>`}</div>
    </div></div>`;
    let shown = false;
    try { shown = sessionStorage.getItem("yena-confetti") === SP.td + SP.kind; sessionStorage.setItem("yena-confetti", SP.td + SP.kind); } catch (e) {}
    if (!SP.quiet && !shown) setTimeout(() => confetti(SP.emoji), 400);
  }

  /* =========================================================
     頁面
     ========================================================= */
  const pages = {};

  /* ---------- 首頁 ---------- */
  pages.home = () => {
    const P = D.profile;
    const today = todayStr();
    const soloDays = daysFrom(P.soloDebut, today) + 1;
    const now = new Date();
    let bday = `${now.getFullYear()}-${P.birth.slice(5)}`;
    if (bday < today) bday = `${now.getFullYear() + 1}-${P.birth.slice(5)}`;
    const toBday = daysFrom(today, bday);
    const latest = M.releases.filter((r) => r.date <= today)[0] || M.releases[0];
    const next = nextEvents(4);
    const target = next[0];
    const wonCount = M.awards.filter((a) => a.result === "Won").length;
    const vid = M.videos.find((v) => !v.short) || M.videos[0];
    const photoAlbums = [...M.albums].sort(byNew).filter((a) => a.cat !== "video").slice(0, 4);

    return `
    <section class="hero">
      <div class="float-hearts" aria-hidden="true">${(SP && !SP.quiet ? [...SP.emoji, SP.emoji[0]].slice(0, 7) : ["♥", "★", "♥", "✦", "♥", "★", "♥"]).map((h, i) => `<span style="left:${6 + i * 14}%;animation-delay:${i * 1.3}s;font-size:${1 + (i % 3) * 0.4}rem">${h}</span>`).join("")}</div>
      <div class="container hero-inner">
        <div>
          <span class="hero-badge">${SP && !SP.quiet ? esc(SP.text) : "🐥 Unofficial Fan Site · 지구미"}</span>
          <h1>YENA<br><span class="ko">최예나 · 崔叡娜</span></h1>
          <p class="lead">${esc((P_L("intro") || P.intro).split(/[。.]\s?/)[0])}${LANG === "zh" ? "。" : ". "}${t("行程、作品、照片、周邊與社群動態，和 지구미 一起追星 ♥")}</p>
          <div class="hero-actions">
            <a class="btn yellow" href="#schedule">📅 ${t("看行程")}</a>
            <a class="btn ghost" href="#gallery">📸 ${t("相簿")}</a>
            <a class="btn ghost" href="#music">🎵 ${t("作品集")}</a>
          </div>
        </div>
        <div class="collage">
          ${(D.heroPhotos || []).map(([a, i]) => {
            // a：相簿 id（如 ax2026-12＝12 月官方 X）或相簿名稱開頭；舊寫法的數字序號也還能用
            const g = typeof a === "number" ? M.albums[a] : M.albums.find((x) => x.id === a) || M.albums.find((x) => x.title.startsWith(a));
            if (!g || !g.images[i]) return "";
            return `<figure class="polaroid" data-photo="${g.id},${i}" style="margin:0">${img(g.images[i].th, g.title, { fb: g.images[i].u })}<figcaption>${esc(((c) => (c.length > 16 ? c.slice(0, 16).replace(/\s+\S*$/, "") : c))(g.title.replace(/^[^\w가-힣一-鿿]+/, "")))}</figcaption></figure>`;
          }).join("")}
          ${duck()}
          <span class="sticker" style="top:-6px;left:2%">💖</span>
          <span class="sticker" style="bottom:28px;right:4%;animation-delay:.9s">⭐</span>
          <span class="sticker" style="top:4px;right:18%;animation-delay:1.6s">🍒</span>
        </div>
      </div>
      <svg class="hero-wave" viewBox="0 0 1440 46" preserveAspectRatio="none" aria-hidden="true"><path d="M0 46V24c120-20 240-20 360 0s240 20 360 0 240-20 360 0 240 20 360 0v22z" fill="var(--bg)"/></svg>
    </section>

    <div class="container">
      <div class="stat-row">
        <div class="card stat"><div class="num">${soloDays.toLocaleString()}<small> ${t("天")}</small></div><div class="label">${t("Solo 出道第幾天")}</div></div>
        <div class="card stat"><div class="num">${toBday === 0 ? "🎂" : "D-" + toBday}</div><div class="label">${toBday === 0 ? t("今天是 YENA 生日！") : t("距離 9/29 生日")}</div></div>
        <a class="card stat" href="#music"><div class="num">${M.releases.length}</div><div class="label">${t("收錄作品")}</div></a>
        <a class="card stat" href="#records"><div class="num">${wonCount}<small> ${t("座")}</small></div><div class="label">${t("得獎紀錄")}</div></a>
      </div>

      ${target ? `
      <h2 class="section-title">${t("下一個行程")} <a class="more" href="#schedule">${t("完整行程")} →</a></h2>
      <div class="card countdown-card clickable" data-open="e.${target.id}" tabindex="0" role="button">
        <div class="info">
          ${catTag(target.category)}
          <h3>${esc(target.title)}</h3>
          <div class="note">${fmtDate(target.date)}（${weekday(target.date)}）${target.time ? target.time + " KST" : ""} ${target.place ? "· " + esc(target.place) : ""}</div>
        </div>
        <div class="cd" data-countdown="${eventRange(target).start.toISOString()}">
          <div><b data-u="d">0</b><span>${t("天")}</span></div><div><b data-u="h">0</b><span>${t("時")}</span></div>
          <div><b data-u="m">0</b><span>${t("分")}</span></div><div><b data-u="s">0</b><span>${t("秒")}</span></div>
        </div>
      </div>` : ""}

      <h2 class="section-title">${t("最新消息")} <a class="more" href="#news">${t("更多消息")} →</a></h2>
      <div class="grid news-grid home-news">${M.news.filter((n) => n.image).slice(0, 4).map(newsCard).join("")}</div>

      <h2 class="section-title">${t("最新作品")} <a class="more" href="#music">${t("全部作品")} →</a></h2>
      <div class="grid home-works">${M.releases.slice().sort(byNew).slice(0, 2).map(albumCard).join("")}</div>

      <h2 class="section-title">${t("最新照片")} <a class="more" href="#gallery">${t("進入相簿")} →</a></h2>
      <div class="photo-strip">${photoAlbums.flatMap((g) => g.images.slice(0, 4).map((p, i) => img(p.th, p.cap || g.title, { fb: p.fb || p.u, attrs: `data-photo="${g.id},${i}"` }))).join("")}</div>

      <h2 class="section-title">${t("追蹤 YENA")}</h2>
      <div class="grid grid-3 home-follow">${D.socials.slice(0, 3).map(snsCard).join("")}</div>
    </div>`;
  };

  /* ---------- 簡介 ---------- */
  pages.profile = () => {
    const P = D.profile;
    const age = (() => { const tt = todayStr(); let a = +tt.slice(0, 4) - +P.birth.slice(0, 4); if (tt.slice(5) < P.birth.slice(5)) a--; return a; })();
    const facts = P_L("facts") || P.facts;
    const tl = P_L("timeline");
    const rows = [
      [t("本名"), `${P.nameKo}（${P.nameEn}）`],
      [t("藝名"), P.stageName],
      [t("中文名"), P.nameZh],
      [t("生日"), `${fmtDate(P.birth)}（${t("{n} 歲", { n: age })}）`],
      [t("出生地"), P_L("birthplace") || P.birthplace],
      [t("學歷"), P_L("school") || P.school],
      [t("經紀公司"), P_L("agency") || P.agency],
      [t("日本廠牌"), P_L("jpLabel") || P.jpLabel],
      [t("身份"), P_L("occupation") || P.occupation],
      [t("家人"), P_L("family") || P.family],
      [t("IZ*ONE 出道"), fmtDate(P.izoneDebut)],
      [t("Solo 出道"), fmtDate(P.soloDebut)],
      [t("粉絲名"), `${P.fandom.name}（${P.fandom.roman}）`],
    ];
    const [pa, pi] = D.profilePhoto;
    const pg = M.albums[pa];
    return `<section class="page container">
      <h1 class="page-title">🐥 ${t("YENA 簡介")}</h1>
      <p class="page-sub">${t("基本資料、經歷年表與獲獎紀錄")}</p>
      <div class="profile-top">
        <div class="avatar"><img class="photo" src="${esc(pg.images[pi].u)}" alt="YENA" referrerpolicy="no-referrer" data-photo="${pg.id},${pi}" style="cursor:zoom-in"><span class="cap">YENA ♥ 최예나</span></div>
        <div class="card">
          <p style="margin-top:0">${esc(P_L("intro") || P.intro)}</p>
          <table class="info-table">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join("")}</table>
        </div>
      </div>

      <div class="grid grid-2">
        <div>
          <h2 class="section-title">${t("經歷年表")}</h2>
          <div class="card"><div class="timeline" data-clip="5">${P.timeline.map((x, i) => `<div class="tl-item"><div class="d">${fmtDate(x.date)}</div><h4>${esc(tl && tl[i] ? tl[i][0] : x.title)}</h4><p>${esc(tl && tl[i] ? tl[i][1] : x.desc)}</p></div>`).join("")}</div></div>
        </div>
        <div>
          <h2 class="section-title">${t("YENA 小知識 TMI")}</h2>
          <div class="card"><ul class="fact-list">${facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>
          <h2 class="section-title">${t("獲獎紀錄")} <a class="more" href="#records">${t("完整成績")} →</a></h2>
          <div class="card table-wrap"><table class="tbl" style="min-width:0">
            <tr><th>${t("日期")}</th><th>${t("典禮")}</th><th>${t("獎項")}</th></tr>
            ${M.awards.filter((a) => a.result === "Won").slice(0, 8).map((a) => `<tr><td>${a.date ? fmtDate(a.date) : a.year}</td><td>${esc(a.event)}</td><td><b>${esc(t(a.award))}</b>${a.work ? `<br><span class="note">${esc(a.work)}</span>` : ""}</td></tr>`).join("")}
          </table></div>
        </div>
      </div>

      <h2 class="section-title">${t("綜藝 / 戲劇 / 主持")}</h2>
      <div class="card table-wrap"><table class="tbl">
        <tr><th>${t("年份")}</th><th>${t("作品")}</th><th>${t("類型")}</th><th>${t("角色")}</th></tr>
        ${D.appearances.map((a) => `<tr><td>${esc(a.year)}</td><td>${esc(a.title)}</td><td><span class="tag">${esc(t(a.type))}</span></td><td>${esc(t(a.role))}</td></tr>`).join("")}
      </table></div>

      <h2 class="section-title">${t("綜藝來賓")}</h2>
      <div class="card table-wrap"><table class="tbl">
        <tr><th>${t("日期")}</th><th>${t("節目")}</th><th>${t("頻道")}</th></tr>
        ${D.guestShows.map((g) => `<tr><td>${fmtDate(g.date)}</td><td>${esc(g.title)}${g.note ? `<br><span class="note">${esc(t(g.note))}</span>` : ""}</td><td>${esc(g.channel)}</td></tr>`).join("")}
      </table></div>
    </section>`;
  };

  /* ---------- 作品 ---------- */
  const musicState = { type: "all", order: "new" };
  pages.music = () => {
    const chips = [["all", "全部"], ...Object.entries(TYPES)];
    let list = M.releases.filter((r) => musicState.type === "all" || r.type === musicState.type);
    list = list.slice().sort((a, b) => (musicState.order === "new" ? byNew(a, b) : -byNew(a, b)));
    return `<section class="page container">
      <h1 class="page-title">🎵 ${t("作品集 Discography")}</h1>
      <p class="page-sub">${t("點擊專輯可看曲目、試聽 30 秒與各平台連結。封面與曲目由 iTunes 自動更新。")}</p>
      <div class="toggle-row">
        <div class="chips" style="margin:0">${chips.map(([k, v]) => `<button class="chip${musicState.type === k ? " active" : ""}" data-mtype="${k}">${t(v)}</button>`).join("")}</div>
        <button class="chip" data-morder style="margin-left:auto">${musicState.order === "new" ? "⬇ " + t("由新到舊") : "⬆ " + t("由舊到新")}</button>
      </div>
      <div class="grid grid-auto" data-clip="6">${list.map(albumCard).join("") || `<div class="empty">${t("沒有符合的作品")}</div>`}</div>

      <h2 class="section-title">${t("官方最新影片")} <a class="more" href="https://www.youtube.com/@YENA_OFFICIAL" target="_blank" rel="noopener">YouTube ↗</a></h2>
      <div class="grid video-grid" data-clip="4">${M.videos.slice(0, 8).map(videoCard).join("")}</div>

      <h2 class="section-title">${t("新手入坑推薦 6 首")}</h2>
      <div class="card table-wrap"><table class="tbl">
        <tr><th>#</th><th>${t("歌曲")}</th><th>${t("推薦原因")}</th><th></th></tr>
        ${D.starter.map((s, i) => `<tr><td>${i + 1}</td><td><b>${esc(s.song)}</b></td><td>${esc((LANG !== "zh" && CT("starterWhy")[i]) || s.why)}</td><td><a class="btn ghost sm" href="https://www.youtube.com/results?search_query=${q("YENA " + s.song)}" target="_blank" rel="noopener">▶ ${t("聽")}</a></td></tr>`).join("")}
      </table></div>
    </section>`;
  };

  /* ---------- 行程 ---------- */
  const schedState = { y: null, m: null, sel: null, cat: "all", view: "upcoming" };
  pages.schedule = () => {
    const now = new Date();
    const td = todayStr();
    if (schedState.y === null) { schedState.y = +td.slice(0, 4); schedState.m = +td.slice(5, 7); }
    const { y, m } = schedState;
    const evs = allEvents(yearsAround(y)).filter((e) => schedState.cat === "all" || e.category === schedState.cat);
    const byDay = {};
    evs.forEach((e) => (byDay[e.date] = byDay[e.date] || []).push(e));
    const first = new Date(Date.UTC(y, m - 1, 1));
    const startDow = first.getUTCDay();
    const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(Date.UTC(y, m - 1, 1 - startDow + i));
      const ds = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
      const es = byDay[ds] || [];
      cells.push(`<button class="cal-day${d.getUTCMonth() !== m - 1 ? " other" : ""}${ds === td ? " today" : ""}${es.length ? " has" : ""}${schedState.sel === ds ? " selected" : ""}" data-day="${ds}" aria-label="${ds}${es.length ? ` (${es.length})` : ""}">
        ${d.getUTCDate()}<span class="cal-dots">${es.slice(0, 4).map((e) => `<i style="background:${(CATS[e.category] || CATS.etc).color}"></i>`).join("")}</span></button>`);
      if (i >= 34 && i % 7 === 6 && 1 - startDow + i >= daysIn) break;
    }
    let listTitle, list;
    if (schedState.sel) { listTitle = `${fmtDate(schedState.sel)}（${weekday(schedState.sel)}）`; list = byDay[schedState.sel] || []; }
    else if (schedState.view === "upcoming") { listTitle = t("即將到來"); list = evs.filter((e) => eventRange(e).end > now).slice(0, 12); }
    else if (schedState.view === "past") { listTitle = t("過去行程"); list = evs.filter((e) => eventRange(e).end <= now && e.category !== "anniv").reverse().slice(0, 30); }
    else { listTitle = ym(y, m); list = evs.filter((e) => e.date.startsWith(`${y}-${pad(m)}`)); }

    return `<section class="page container">
      <h1 class="page-title">📅 ${t("行程表 Schedule")}</h1>
      <p class="page-sub">${t("時間以韓國時間（KST）標示")}${isKstUser ? "" : t("，並自動換算為你所在地區的時間")}。${t("點擊行程可看詳細資訊、地圖與相關新聞。")}</p>
      <div class="chips">
        <button class="chip${schedState.cat === "all" ? " active" : ""}" data-cat="all">${t("全部")}</button>
        ${Object.entries(CATS).map(([k, c]) => `<button class="chip${schedState.cat === k ? " active" : ""}" data-cat="${k}"><span style="color:${c.color}">●</span> ${t(c.label)}</button>`).join("")}
      </div>
      <div class="sched-layout">
        <div class="card">
          <div class="cal-head">
            <button class="icon-btn" data-mon="-1" aria-label="${t("上個月")}">‹</button>
            <h3>${ym(y, m)}</h3>
            <button class="icon-btn" data-mon="1" aria-label="${t("下個月")}">›</button>
          </div>
          <div class="cal-grid">${WD[LANG].map((w) => `<div class="cal-dow">${w}</div>`).join("")}${cells.join("")}</div>
          <div class="cal-legend">${Object.values(CATS).map((c) => `<span><i style="background:${c.color}"></i>${t(c.label)}</span>`).join("")}</div>
          <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
            <button class="btn sm" data-today>${t("回到今天")}</button>
            <button class="btn ghost sm" data-ics-all>📥 ${t("下載所有未來行程 (.ics)")}</button>
            ${submitBtn("schedule", t("投稿行程"))}
          </div>
        </div>
        <div>
          <div class="toggle-row">
            ${[["upcoming", "即將到來"], ["month", "本月"], ["past", "過去"]].map(([k, v]) => `<button class="chip${!schedState.sel && schedState.view === k ? " active" : ""}" data-view="${k}">${t(v)}</button>`).join("")}
          </div>
          <h3 style="margin:4px 0 12px">${listTitle}</h3>
          ${list.length ? list.map(eventHtml).join("") : `<div class="card empty">${t("這段時間沒有行程")} 🐥</div>`}
        </div>
      </div>
      <p class="note-box" style="margin-top:24px">${t("行程依官方公告與新聞整理；新作品發行、音樂節目一位會自動加入，粉絲投稿經審核後也會自動出現。臨時變動請以 YENA 官方 X（@YENA_OFFICIAL）公告為準。")}</p>
    </section>`;
  };

  /* ---------- 消息 ---------- */
  // 手機上列表先少顯示一點，按「顯示更多」再展開
  const MOBILE = () => matchMedia("(max-width: 640px)").matches;
  const PAGE_N = () => (MOBILE() ? 12 : 30);
  const newsState = { lang: "all", kw: "", n: PAGE_N() };
  const newsFilter = () => {
    const kw = newsState.kw.trim().toLowerCase();
    return M.news.filter((n) => (newsState.lang === "all" || (newsState.lang === "curated" ? n.curated : n.lang === newsState.lang)) && (!kw || (n.title + " " + n.tl + " " + n.desc + " " + n.source).toLowerCase().includes(kw)));
  };
  const newsListHtml = () => { const l = newsFilter(); return (l.slice(0, newsState.n).map(newsItem).join("") || `<div class="empty">${t("找不到符合的消息")}</div>`) + (l.length > newsState.n ? `<div style="text-align:center;margin-top:14px"><button class="btn ghost" data-news-more>${t("載入更多")}（${l.length - newsState.n}）</button></div>` : ""); };
  pages.news = () => `<section class="page container">
      <h1 class="page-title">📰 ${t("最新消息")}</h1>
      <p class="page-sub">${t("每天自動收集韓、英、中文新聞；點擊可看配圖、摘要與原文連結。")}${A.updatedAt ? ` ${t("最後更新")}：${ago(A.updatedAt)}` : ""}</p>
      <input class="input" type="search" placeholder="🔍 ${t("搜尋消息…")}" value="${esc(newsState.kw)}" data-newskw style="margin-bottom:14px">
      <div class="chips">
        ${[["all", "全部"], ["curated", "精選"], ["zh", "中文"], ["ko", "한국어"], ["en", "English"]].map(([k, v]) => `<button class="chip${newsState.lang === k ? " active" : ""}" data-nlang="${k}">${t(v)}</button>`).join("")}
      </div>
      <div class="card" data-newslist>${newsListHtml()}</div>
      <p class="note">${t("自動收集的新聞僅顯示標題、媒體提供的摘要與配圖，完整內容請至原文閱讀；版權屬各媒體所有。")}</p>
    </section>`;

  /* ---------- 周邊 ---------- */
  const goodsState = { st: "all" };
  const goodsCard = (g) => {
    const s = GOODS_STATUS[g.status] || GOODS_STATUS.onsale;
    const left = g.preorderEnd ? daysFrom(todayStr(), g.preorderEnd) : null;
    return `<article class="card goods-card clickable" data-open="g.${g.id}" tabindex="0" role="button">
      <div class="gimg${g.img ? " has" : ""}" data-imgbox>${g.img ? img(g.img, g.name) : ""}<span class="gemoji">${g.emoji || "🎁"}</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag ${s.cls}">${t(s.label)}</span><span class="tag">${esc(t(g.type || ""))}</span>${autoBadge(g)}</div>
      <h4>${esc(g.name)}</h4>
      <div class="meta">
        ${g.release ? `<span>${t("發售")}：${fmtDate(g.release)}</span>` : ""}
        ${g.preorderEnd ? `<span>${t("預購截止")}：${fmtDate(g.preorderEnd)}</span>` : ""}
      </div>
      ${left !== null && left >= 0 && g.status === "preorder" ? `<div class="deadline">⏰ ${left === 0 ? t("今天截止！") : t("剩 {n} 天截止", { n: left })}</div>` : ""}
    </article>`;
  };
  pages.goods = () => {
    const list = M.goods.filter((g) => goodsState.st === "all" || g.status === goodsState.st);
    return `<section class="page container">
      <h1 class="page-title">🛍️ ${t("周邊 & 專輯")}</h1>
      <p class="page-sub">${t("官方專輯、年曆、演唱會 MD 等販售資訊。新專輯會自動加入，點擊可看詳細資訊與購買通路。")}</p>
      <div class="toggle-row">
        <div class="chips" style="margin:0">
          <button class="chip${goodsState.st === "all" ? " active" : ""}" data-gst="all">${t("全部")}</button>
          ${Object.entries(GOODS_STATUS).map(([k, s]) => `<button class="chip${goodsState.st === k ? " active" : ""}" data-gst="${k}">${t(s.label)}</button>`).join("")}
        </div>
        <span style="margin-left:auto">${submitBtn("goods", t("投稿周邊"))}</span>
      </div>
      <div class="grid grid-auto" data-clip="6">${list.map(goodsCard).join("") || `<div class="empty">${t("沒有符合的品項")}</div>`}</div>
      <h2 class="section-title">${t("購買小提醒")}</h2>
      ${tipCards(CT("goodsTips"))}
    </section>`;
  };

  /* ---------- 成績 ---------- */
  const recState = { res: "Won" };
  pages.records = () => {
    const won = M.awards.filter((a) => a.result === "Won");
    const list = M.awards.filter((a) => recState.res === "all" || (recState.res === "Won" ? a.result === "Won" : a.result !== "Won"));
    const RES = { Won: "得獎", Nominated: "入圍", Longlisted: "初選入圍", Pending: "待公布", Shortlisted: "決選入圍" };
    return `<section class="page container">
      <h1 class="page-title">🏆 ${t("成績紀錄")}</h1>
      <p class="page-sub">${t("音樂節目一位、頒獎典禮與排行榜紀錄。獎項與一位資料自動取自維基百科，新紀錄會自動補上。")}</p>
      <div class="stat-row flat">
        <div class="card stat"><div class="num">${won.length}</div><div class="label">${t("得獎")}</div></div>
        <div class="card stat"><div class="num">${M.wins.length}</div><div class="label">${t("音樂節目一位")}</div></div>
        <div class="card stat"><div class="num">${M.releases.length}</div><div class="label">${t("發行作品")}</div></div>
        <div class="card stat"><div class="num">${esc((A.youtube && A.youtube.subscribers) || "—")}</div><div class="label">${t("YouTube 訂閱")}</div></div>
      </div>

      <div class="grid grid-2">
        <div>
          <h2 class="section-title">${t("🥇 音樂節目一位")}</h2>
          <div class="card table-wrap"><table class="tbl" style="min-width:0">
            <tr><th>${t("日期")}</th><th>${t("節目")}</th><th>${t("歌曲")}</th></tr>
            ${M.wins.map((w) => `<tr><td>${fmtDate(w.date)}</td><td>${esc(w.show)}${w.episode ? ` <span class="note">EP.${esc(w.episode)}</span>` : ""}</td><td><b>${esc(w.song)}</b></td></tr>`).join("") || `<tr><td colspan="3" class="empty">${t("尚無資料")}</td></tr>`}
          </table></div>
          <h2 class="section-title">${t("📈 排行榜與紀錄")}</h2>
          <div class="card" data-clip="4">${(D.records || []).slice().sort(byNew).map((r) => `<div class="news-item"><div class="news-date"><b>${r.date.slice(8)}</b><span>${r.date.slice(0, 7).replace("-", ".")}</span></div><div class="news-body"><h4>${esc(r.title)}</h4><p>${esc(r.detail)}</p><div class="news-meta"><a href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener">${esc(r.source)} ↗</a></div></div></div>`).join("")}</div>
        </div>
        <div>
          <h2 class="section-title">${t("🏆 頒獎典禮")}</h2>
          <div class="chips">${[["Won", "得獎"], ["nom", "入圍"], ["all", "全部"]].map(([k, v]) => `<button class="chip${recState.res === k ? " active" : ""}" data-rres="${k}">${t(v)}</button>`).join("")}</div>
          <div class="card table-wrap"><table class="tbl" style="min-width:0">
            <tr><th>${t("年份")}</th><th>${t("典禮")}</th><th>${t("獎項")}</th><th>${t("結果")}</th></tr>
            ${list.map((a) => `<tr><td>${a.date ? fmtDate(a.date) : a.year}</td><td>${esc(a.event)}</td><td>${esc(t(a.award))}${a.work ? `<br><span class="note">${esc(a.work)}</span>` : ""}</td><td><span class="tag ${a.result === "Won" ? "yellow" : "gray"}">${t(RES[a.result] || a.result)}</span></td></tr>`).join("")}
          </table></div>
          <p class="note">${t("來源：英文維基百科（{t}）與本站整理。", { t: A.updatedAt ? fmtDate(A.updatedAt) : "—" })}</p>
        </div>
      </div>
    </section>`;
  };

  /* ---------- 應援活動 ---------- */
  pages.events = () => {
    const td = todayStr();
    const up = M.fanEvents.filter((e) => (e.end || e.date) >= td).reverse();
    const past = M.fanEvents.filter((e) => (e.end || e.date) < td);
    const card = (e) => `<article class="card goods-card clickable" data-open="f.${e.id}" tabindex="0" role="button">
      <div class="gimg${e.image ? " has" : ""}" data-imgbox>${e.image ? img(e.image, e.title) : ""}<span class="gemoji">💛</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${e.kind ? `<span class="tag pink">${esc(e.kind)}</span>` : ""}${autoBadge(e)}</div>
      <h4>${esc(e.title)}</h4>
      <div class="meta"><span>📅 ${fmtDate(e.date)}${e.end ? " – " + fmtDate(e.end) : ""}</span>${e.place ? `<span>📍 ${esc(e.place)}</span>` : ""}${e.host ? `<span>🙋 ${esc(e.host)}</span>` : ""}</div>
    </article>`;
    return `<section class="page container">
      <h1 class="page-title">💛 ${t("應援活動")}</h1>
      <p class="page-sub">${t("生日咖啡廳、應援廣告、應援物發放等粉絲活動。任何人都能投稿，審核通過後自動刊登並加入行程表。")}</p>
      <div class="card submit-cta">
        <div style="flex:1 1 280px"><h3 style="margin:0 0 4px">${t("有應援活動想讓更多 지구미 知道？")}</h3><p class="note" style="margin:0">${D.meta.form ? t("直接在網站填表就好，不用註冊帳號，站長確認後刊登。") : t("透過 GitHub 表單投稿（需要 GitHub 帳號），站長審核後約數分鐘內就會出現在網站上。")}</p></div>
        ${submitBtn("fan-event", t("投稿應援活動"))}
      </div>
      <h2 class="section-title">${t("即將舉行")}</h2>
      ${up.length ? `<div class="grid grid-auto">${up.map(card).join("")}</div>` : `<div class="card empty">${t("目前沒有已登記的應援活動，歡迎投稿！")} 🐥</div>`}
      ${past.length ? `<h2 class="section-title">${t("過去的活動")}</h2><div class="grid grid-auto" data-clip="4">${past.map(card).join("")}</div>` : ""}
      <h2 class="section-title">${t("常見應援活動")}</h2>
      ${tipCards(CT("eventTypes"))}
    </section>`;
  };

  /* ---------- 投稿／回報（送進站長的 Google 表單，粉絲不用帳號） ---------- */
  // 填到一半換語言、換分頁或資料更新重畫時，內容都留在 rp 裡不會不見
  const rp = { type: "fix", v: {}, sent: false, busy: false, files: [] }; // files: [{ file, src, url }]，url 有值代表已傳好
  const RP_TYPES = [["fix", "🔧", "回報錯誤"], ["schedule", "📅", "投稿行程"], ["fan-event", "💛", "投稿應援活動"], ["goods", "🛍️", "投稿周邊"], ["photo", "📸", "投稿照片"], ["other", "💬", "建議／其他"]];
  // [欄位, 名稱, 類型, 必填, 提示, 選項]；欄位名稱和 .github/ISSUE_TEMPLATE 的 id 相同，信裡的刊登連結才帶得過去
  const RP_FIELDS = {
    fix: [["page", "哪一頁", "select", false, "", () => ["home", "schedule", "news", "music", "gallery", "goods", "profile", "records", "social", "events", "guide", "fans", "play"].map((r) => [r, TITLES[r]])], ["note", "哪裡有錯？正確的是什麼？", "area", true, "例：1/16 的地點應該是仁川，不是巴黎"], ["link", "參考連結（有的話）", "url", false, "https://"]],
    schedule: [["title", "活動名稱", "text", true, "例：第 41 屆金唱片大獎"], ["date", "日期", "date", true], ["time", "韓國時間（不知道可留空）", "time", false], ["category", "分類", "select", true, "", Object.entries(CATS).filter(([k]) => k !== "fan" && k !== "anniv").map(([k, c]) => [k, c.label])], ["place", "地點", "text", false], ["link", "官方公告或新聞連結", "url", true, "https://"], ["note", "補充說明", "area", false]],
    "fan-event": [["title", "活動名稱", "text", true, "例：YENA 生日咖啡廳 in 台北"], ["kind", "類型", "select", true, "", ["生日咖啡廳 Birthday café", "應援廣告 Support ad", "應援物發放 Freebies", "線上活動 Online", "其他 Other"].map((x) => [x, x])], ["date", "開始日期", "date", true], ["end", "結束日期", "date", false], ["place", "地點", "text", false], ["host", "主辦（粉絲站名稱或帳號）", "text", false], ["link", "活動公告連結", "url", false, "https://"], ["note", "補充說明", "area", false]],
    goods: [["name", "品名", "text", true], ["status", "狀態", "select", true, "", Object.entries(GOODS_STATUS).map(([k, s]) => [k, s.label])], ["date", "發售日期", "date", false], ["deadline", "預購截止", "date", false], ["stores", "購買連結（一行一個）", "area", true, "https://"], ["note", "補充說明", "area", false]],
    photo: [["title", "什麼場合的照片", "text", true, "例：2026 台北跨年"], ["date", "拍攝日期", "date", false], ["links", "照片連結（一行一個）", "area", false, "https://"], ["credit", "照片來源（誰拍的、要怎麼標註）", "text", true, "例：自己拍的，標註 @帳號"], ["note", "補充說明", "area", false]],
    other: [["note", "想說的話", "area", true]],
  };
  const rpOpts = (o) => (typeof o === "function" ? o() : o); // TITLES 宣告在後面，用到時才取
  const rpField = ([k, label, type, req, ph, opts]) => {
    const v = rp.v[k] || "", at = `id="rp-${k}" name="${k}"${req ? " required" : ""}`;
    const box = type === "area" ? `<textarea class="input" ${at} rows="5" maxlength="2000" placeholder="${esc(t(ph || ""))}">${esc(v)}</textarea>`
      : type === "select" ? `<select class="input" ${at}><option value="">${t("請選擇")}</option>${rpOpts(opts).map(([o, l]) => `<option value="${esc(o)}"${o === v ? " selected" : ""}>${esc(t(l))}</option>`).join("")}</select>`
      : `<input class="input" type="${type}" ${at} maxlength="300" placeholder="${esc(t(ph || ""))}" value="${esc(v)}">`;
    return `<div class="rp-f${type === "area" ? " wide" : ""}"><label for="rp-${k}">${esc(t(label))}${req ? ` <i aria-hidden="true">*</i>` : ""}</label>${box}</div>`;
  };
  const RP_MAX = 10;
  const rpPhotos = () => `<p class="note wide">${D.meta.upload ? t("直接選照片就好（一次最多 {n} 張），也可以改貼 X／IG 貼文或雲端連結。請只投稿自己拍的，或附上原作者，不要投稿私人行程的照片。", { n: RP_MAX }) : t("照片先放到 Google 相簿、雲端硬碟，或貼 X／IG 貼文網址。雲端連結記得開「知道連結的人都能看」。請只投稿自己拍的，或附上原作者，不要投稿私人行程的照片。")}</p>
        ${D.meta.upload ? `<div class="wide rp-pick"><label class="btn yellow sm" for="rpFile">📸 ${t("選照片")}</label><input type="file" id="rpFile" accept="image/*" multiple${rp.busy ? " disabled" : ""}>
          ${rp.files.length ? `<div class="rp-thumbs">${rp.files.map((f, i) => `<div class="${f.url ? "ok" : ""}"><img src="${f.src}" alt="${esc(f.file.name)}"><button type="button" data-rp-del="${i}" aria-label="${esc(t("移除這張"))}"${rp.busy ? " disabled" : ""}>✕</button></div>`).join("")}</div>` : ""}</div>` : ""}`;
  // 重新畫成 JPEG：縮到長邊 3000px，順便去掉照片裡的拍攝地點（GPS）等隱藏資訊
  async function rpShrink(file) {
    const im = new Image(), src = URL.createObjectURL(file);
    try {
      im.src = src; await im.decode();
      const k = Math.min(1, 3000 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      for (const q of [0.9, 0.8, 0.65]) { const d = c.toDataURL("image/jpeg", q).split(",")[1] || ""; if (d && d.length < 7.5e6) return d; }
      throw new Error("size");
    } finally { URL.revokeObjectURL(src); }
  }
  // 一張一張傳；重試時已傳好的不會再傳一次
  async function rpUpload(btn) {
    for (let i = 0; i < rp.files.length; i++) {
      const f = rp.files[i];
      if (f.url) continue;
      btn.textContent = "📸 " + t("上傳照片 {i}／{n}…", { i: i + 1, n: rp.files.length });
      const data = await rpShrink(f.file);
      // text/plain 才不會觸發 Apps Script 不支援的預檢請求
      const r = await fetch(D.meta.upload, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ title: rp.v.title, data }), signal: AbortSignal.timeout(90000) });
      const j = await r.json();
      if (!j.ok) { const e = new Error(j.error || "upload"); e.full = j.error === "full"; throw e; }
      f.url = j.url;
    }
  }
  const rpClearFiles = () => { rp.files.forEach((f) => URL.revokeObjectURL(f.src)); rp.files = []; };
  pages.report = () => `<section class="page container">
      <h1 class="page-title">✍️ ${t("投稿回報")}</h1>
      <p class="page-sub">${t("發現資料有錯，或有活動、周邊、照片想分享？填一填就會寄給站長，不用註冊帳號。")}</p>
      ${!D.meta.form ? `<div class="card empty"><a class="btn" href="https://github.com/${D.meta.repo}/issues/new/choose" target="_blank" rel="noopener">${t("投稿 / 回報錯誤")} ↗</a></div>`
      : rp.sent ? `<div class="card empty"><div style="font-size:3rem">🐥💌</div><h3>${t("收到了，謝謝你！")}</h3><p class="note">${t("站長確認後就會更新到網站上。")}</p><button class="btn" data-rp-again>${t("再寫一則")}</button></div>`
      : `<div class="chips" role="group" aria-label="${t("類型")}">${RP_TYPES.map(([k, e, l]) => `<button class="chip${k === rp.type ? " active" : ""}" aria-pressed="${k === rp.type}" data-rp-type="${k}">${e} ${t(l)}</button>`).join("")}</div>
      <form class="card rp-form" id="rpForm">
        ${rp.type === "photo" ? rpPhotos() : ""}
        ${RP_FIELDS[rp.type].map(rpField).join("")}
        ${rpField(["contact", "聯絡方式（選填，想收到回覆再填）", "text", false, "Email、IG 或 Threads 帳號"])}
        <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true" style="display:none">
        <p class="note wide">${t("內容會透過 Google 表單送給站長，只用來更新網站和回覆你，聯絡方式不會公開。")}</p>
        <div class="wide"><button class="btn" type="submit"${rp.busy ? " disabled" : ""}>💌 ${rp.busy ? t("送出中…") : t("送出")}</button></div>
      </form>`}
    </section>`;
  // 投稿行程／應援／周邊時，信裡附一個已填好的 GitHub 表單連結，站長確認後送出並加 approved 就會刊登
  const rpPublishUrl = () => {
    if (!["schedule", "fan-event", "goods"].includes(rp.type)) return "";
    const q = new URLSearchParams({ template: rp.type + ".yml" });
    for (const [k] of RP_FIELDS[rp.type]) if (rp.v[k]) q.set(k === "title" ? "title" : k, rp.v[k]);
    return `https://github.com/${D.meta.repo}/issues/new?${q}`;
  };
  async function rpSend(form) {
    if (rp.busy) return;
    const fd = new FormData();
    const label = RP_TYPES.find((x) => x[0] === rp.type)[2];
    const head = (rp.v.title || rp.v.name || rp.v.note || "").trim();
    // 只填空白不算有填
    const miss = RP_FIELDS[rp.type].find(([k, , , req]) => req && !(rp.v[k] || "").trim());
    if (miss) { const el = form.elements[miss[0]]; el.focus(); return toast(t("這欄還沒填：{f}", { f: t(miss[1]) })); }
    const links = (rp.v.links || "").trim(), photos = rp.type === "photo" ? rp.files : [];
    if (rp.type === "photo" && ((links && !/https?:\/\/\S+\.\S+/.test(links)) || (!links && !photos.length))) { form.elements.links.focus(); return toast(t(links || !D.meta.upload ? "請貼上 https:// 開頭的照片連結" : "請選照片，或貼上照片連結")); }
    const lines = [`【${label}】${head.replace(/\s+/g, " ").slice(0, 40)}`, ""];
    for (const [k, l, type, , , opts] of RP_FIELDS[rp.type]) if (rp.v[k]) lines.push(`${l}：${type === "select" ? (rpOpts(opts).find((o) => o[0] === rp.v[k]) || [0, rp.v[k]])[1] : rp.v[k]}`);
    const c = (rp.v.contact || "").trim();
    if (c) lines.push(`聯絡方式：${c}`);
    const pub = rpPublishUrl();
    if (pub) lines.push("", "確認後刊登：" + pub);
    rp.busy = true;
    const btn = form.querySelector("[type=submit]");
    btn.disabled = true; btn.textContent = "💌 " + t("送出中…");
    try {
      const bot = form.elements.botcheck.checked;
      if (photos.length && !bot) {
        $$("[data-rp-type], [data-rp-del], #rpFile").forEach((x) => { x.disabled = true; });
        await rpUpload(btn);
        lines.push("", "上傳的照片：", ...photos.map((f) => f.url));
        btn.textContent = "💌 " + t("送出中…");
      }
      fd.append(D.meta.form.entry, lines.join("\n"));
      // Google 表單不回應跨網域結果（no-cors），只有連不上時才知道失敗；機器人勾了隱藏欄位就不送
      if (!bot) await fetch(`https://docs.google.com/forms/d/e/${D.meta.form.id}/formResponse`, { method: "POST", mode: "no-cors", body: new URLSearchParams(fd), signal: AbortSignal.timeout(20000) });
      rp.sent = true; rp.v = {}; if (photos.length) rpClearFiles();
    } catch (e) {
      console.warn("report:", e);
      toast(t(e.full ? "今天的照片收滿了，請改貼連結或明天再試" : "沒有送出成功，內容還在，請稍後再試一次"), 4000);
    }
    rp.busy = false;
    if (curRoute === "report") { render(!rp.sent); if (rp.sent) $("#app").scrollIntoView(); }
  }
  document.addEventListener("click", (ev) => {
    const go = ev.target.closest("[data-rp]");
    if (go) { rp.type = go.dataset.rp; rp.sent = false; if (curRoute !== "report") rp.v.page = curRoute; if (curRoute === "report") render(); }
    const ty = ev.target.closest("[data-rp-type]");
    if (ty) { rp.type = ty.dataset.rpType; render(true); }
    const del = ev.target.closest("[data-rp-del]");
    if (del && !rp.busy) { const [f] = rp.files.splice(+del.dataset.rpDel, 1); URL.revokeObjectURL(f.src); render(true); }
    if (ev.target.closest("[data-rp-again]")) { rp.sent = false; render(true); }
  });
  document.addEventListener("input", (ev) => { if (ev.target.closest("#rpForm") && ev.target.name && ev.target.name !== "botcheck") rp.v[ev.target.name] = ev.target.value; });
  document.addEventListener("change", async (ev) => {
    if (ev.target.id !== "rpFile") return;
    const picked = [...ev.target.files], room = RP_MAX - rp.files.length;
    if (picked.length > room) toast(t("一次最多 {n} 張", { n: RP_MAX }));
    let bad = 0;
    for (const file of picked.slice(0, room)) {
      const src = URL.createObjectURL(file), im = new Image();
      im.src = src;
      try { await im.decode(); rp.files.push({ file, src, url: "" }); } catch (e) { URL.revokeObjectURL(src); bad++; }
    }
    if (bad) toast(t("有 {n} 張打不開，請換成 JPG 或 PNG", { n: bad }), 4000);
    if (curRoute === "report") render(true);
  });
  document.addEventListener("submit", (ev) => { if (ev.target.id === "rpForm") { ev.preventDefault(); rpSend(ev.target); } });

  /* ---------- 社群 ---------- */
  pages.social = () => {
    const feed = [
      ...M.videos.slice(0, 12).map((v) => ({ platform: "youtube", date: v.date.slice(0, 10), iso: v.date, text: v.title, open: "v." + v.id, thumb: ytThumb(v), fb: ytFb(v) })),
      ...D.feed.map((f) => ({ ...f, thumb: (A.og && A.og[f.url] && A.og[f.url].image) || "" })),
    ].sort(byNew).filter((f, i, arr) => arr.findIndex((x) => x.url && x.url === f.url) === i || !f.url);
    return `<section class="page container">
      <h1 class="page-title">💬 ${t("官方社群")}</h1>
      <p class="page-sub">${t("YENA 的官方帳號一覽；YouTube 動態會自動更新。")}</p>
      <div class="grid grid-3">${D.socials.map(snsCard).join("")}</div>
      <p class="note-box" style="margin-top:16px">${t("以上帳號都取自 YENA 官方 YouTube 頻道列出的連結，請認明這些帳號，以免追到假帳號。")}</p>
      <h2 class="section-title">${t("最新動態")}</h2>
      <div class="card" data-clip="6">${feed.slice(0, 16).map((f) => `<${f.open ? "button" : "a"} class="feed-item clickable" ${f.open ? `data-open="${esc(f.open)}"` : `href="${esc(safeUrl(f.url))}" target="_blank" rel="noopener"`}>
          ${snsIcon(f.platform)}
          <div style="min-width:0;flex:1"><span class="note">${f.iso ? ago(f.iso) : fmtDate(f.date)}</span><p>${esc(f.text)}</p>${trLine(f.text)}</div>
          ${f.thumb ? `<div class="news-thumb" data-imgbox>${img(f.thumb, "", { fb: f.fb })}</div>` : ""}
        </${f.open ? "button" : "a"}>`).join("")}</div>
    </section>`;
  };

  /* ---------- 小鴨遊樂場（js/fun.js） ---------- */
  pages.play = () => `<section class="page container">${window.YENA_FUN ? window.YENA_FUN.page() : ""}</section>`;

  /* ---------- 應援指南 ---------- */
  pages.guide = () => `<section class="page container">
      <h1 class="page-title">📣 ${t("應援指南")}</h1>
      <p class="page-sub">${t("新粉也能馬上上手：打榜、投票、追星禮儀一次看懂。")}</p>
      <div class="grid grid-2">
        <div class="card"><h2 class="section-title" style="margin-top:0">🎧 ${t("串流打榜")}</h2>${steps(CT("stream"))}</div>
        <div class="card"><h2 class="section-title" style="margin-top:0">▶ YouTube MV</h2>${steps(CT("mv"))}</div>
      </div>
      <h2 class="section-title">🗳️ ${t("音樂節目投票")}</h2>
      <div class="card table-wrap"><table class="tbl">
        <tr><th>${t("節目")}</th><th>${t("電視台")}</th><th>${t("播出（KST）")}</th><th>${t("投票方式")}</th></tr>
        ${[["THE SHOW", "SBS M", 2], ["Show Champion", "MBC M", 3], ["M Countdown", "Mnet", 4], ["Music Bank", "KBS2", 5], ["Show! Music Core", "MBC", 6], ["Inkigayo", "SBS", 0]].map(([s, ch, d], i) => `<tr><td>${s}</td><td>${ch}</td><td>${WD[LANG][d]}</td><td>${esc(CT("vote")[i] || "")}</td></tr>`).join("")}
      </table></div>
      <p class="note">${esc(CT("voteNote"))}</p>
      <h2 class="section-title">💛 ${t("追星禮儀")}</h2>
      ${tipCards(CT("etiquette"))}
    </section>`;

  /* ---------- 粉絲專區 ---------- */
  const quizState = { i: 0, score: 0, answered: false, done: false };
  function quizHtml() {
    const Q = D.quiz;
    if (quizState.done) {
      const s = quizState.score;
      const M4 = CT("quizMsg");
      const msg = esc(s === Q.length ? M4[0] : s >= Q.length * 0.7 ? M4[1] : s >= Q.length * 0.4 ? M4[2] : M4[3]);
      return `<div style="text-align:center;padding:16px 0"><div style="font-size:3rem">${s === Q.length ? "🏆" : "🐥"}</div>
        <h3 style="margin:8px 0">${s} / ${Q.length}</h3><p>${msg}</p><button class="btn" data-quiz-restart>${t("再玩一次")}</button></div>`;
    }
    const item = quizItem(quizState.i);
    return `<div class="progress"><div style="width:${(quizState.i / Q.length) * 100}%"></div></div>
      <p class="note" style="margin:10px 0 0">${quizState.i + 1} / ${Q.length} · ${t("目前 {n} 分", { n: quizState.score })}</p>
      <p class="quiz-q">${esc(item.q)}</p>
      <div class="quiz-opts">${item.options.map((o, i) => `<button class="quiz-opt" data-opt="${i}">${esc(o)}</button>`).join("")}</div>
      <p class="note" data-quiz-explain style="min-height:1.5em;margin:12px 0 0"></p>
      <button class="btn sm" data-quiz-next style="display:none;margin-top:8px">${t("下一題")} →</button>`;
  }
  pages.fans = () => {
    const P = D.profile;
    let saved = "";
    try { saved = localStorage.getItem("yena-fan-since") || ""; } catch (e) {}
    return `<section class="page container">
      <h1 class="page-title">💛 ${t("지구미 粉絲專區")}</h1>
      <p class="page-sub">${t("粉絲名由來、用語小字典、YENA 知識王測驗。")}</p>
      <div class="card fandom-banner">
        <div class="color-swatch" style="background:${P.color.hex}"></div>
        <div style="flex:1 1 280px">
          <span class="tag" style="background:rgba(255,255,255,.7)">Official Fandom Name</span>
          <h3>${esc(P.fandom.name)} · ${esc(P.fandom.roman)}</h3>
          <p style="margin:6px 0 0">${esc(P_L("fandomMeaning") || P.fandom.meaning)}</p>
        </div>
      </div>
      <div class="grid grid-2">
        <div>
          <h2 class="section-title">🎓 ${t("YENA 知識王")}</h2>
          <div class="card" data-quiz>${quizHtml()}</div>
          <h2 class="section-title">📆 ${t("我和 YENA 的第幾天")}</h2>
          <div class="card">
            <label for="fanSince" class="note">${t("你是哪一天入坑的？")}</label>
            <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap"><input type="date" id="fanSince" class="input" style="flex:1 1 180px" value="${esc(saved)}" max="${todayStr()}"></div>
            <p data-fan-days style="font-size:1.1rem;font-weight:700;margin:12px 0 0"></p>
          </div>
        </div>
        <div>
          <h2 class="section-title">📖 ${t("粉絲用語小字典")}</h2>
          <div class="card"><table class="tbl" style="min-width:0">${glossary().map((g) => `<tr><td style="white-space:nowrap"><b>${esc(g.term)}</b></td><td>${esc(g.desc)}</td></tr>`).join("")}</table></div>
          <h2 class="section-title">🎂 ${t("每年紀念日")}</h2>
          <div class="card">${D.anniversaries.map((a) => {
            const tt = todayStr();
            let next = `${tt.slice(0, 4)}-${a.md}`;
            if (next < tt) next = `${+tt.slice(0, 4) + 1}-${a.md}`;
            const left = daysFrom(tt, next);
            return `<div class="news-item"><div class="news-date"><b>${a.md.slice(3)}</b><span>${+a.md.slice(0, 2)}${LANG === "en" ? "" : t("月")}</span></div>
              <div class="news-body"><h4>${esc(t(a.title))}</h4><p>${left === 0 ? t("就是今天！🎉") : t("還有 {n} 天", { n: left })}（${t("{y} 年為第 {n} " + a.unit, { y: next.slice(0, 4), n: +next.slice(0, 4) - a.since })}）</p></div></div>`;
          }).join("")}</div>
        </div>
      </div>
    </section>`;
  };

  /* ---------- 相簿 ---------- */
  const galleryState = { cat: "all" };
  const galCard = (g) => `<button class="card gal-card" data-album="${g.id}">
        <div class="gal-thumb" data-imgbox>${img(g.images[0].th, g.title, { fb: g.images[0].fb || g.images[0].u })}<span class="gal-count">📷 ${g.images.length}</span></div>
        <div class="gb"><span class="tag pink">${t(GCATS[g.cat])}</span> ${autoBadge(g)}<h4>${esc(g.title)}</h4><span class="note">${fmtDate(g.date)} · ${esc(g.credit)}</span></div>
      </button>`;
  // 瀑布流：第 i 張放第 (i % 欄數) 欄，閱讀順序就是時間順序
  function masonry(root = app) {
    root.querySelectorAll("[data-masonry]").forEach((box) => {
      const items = box._items || (box._items = [...box.children].filter((e) => !e.classList.contains("m-col")));
      const w = (box.closest(".page") || app).clientWidth || innerWidth;
      const n = Math.max(1, Math.min(5, Math.floor((w + 18) / (innerWidth <= 640 ? 150 : 228))));
      const vis = items.filter((e) => !e.classList.contains("clip-hide"));
      const hid = items.filter((e) => e.classList.contains("clip-hide"));
      const cols = Array.from({ length: n }, () => { const c = document.createElement("div"); c.className = "m-col"; return c; });
      vis.forEach((e, i) => cols[i % n].appendChild(e));
      box.replaceChildren(...cols, ...hid);
    });
  }
  // 相簿每個年份先顯示一頁，按「顯示更多」再多一頁（電腦、手機都分段）
  const GAL_PAGE = () => (MOBILE() ? 6 : 10);
  function galClip(root = app) {
    root.querySelectorAll("[data-gclip]").forEach((box, i) => {
      const kids = [...box.children];
      const n = GAL_PAGE();
      if (kids.length <= n + 2) return;
      kids.slice(n).forEach((k) => k.classList.add("clip-hide"));
      box.dataset.gclip = "g" + i;
      box.insertAdjacentHTML("afterend", `<button class="btn ghost sm clip-more" data-gmore="g${i}">${t("顯示更多")}（+${kids.length - n}）</button>`);
    });
  }
  function galMore(btn) {
    const box = $(`[data-gclip="${btn.dataset.gmore}"]`);
    if (!box) return;
    const hidden = (box._items || [...box.children]).filter((e) => e.classList.contains("clip-hide"));
    hidden.slice(0, GAL_PAGE()).forEach((e) => e.classList.remove("clip-hide"));
    const left = hidden.length - GAL_PAGE();
    if (left > 0) btn.textContent = `${t("顯示更多")}（+${left}）`; else btn.remove();
    masonry();
  }
  let masonryT = 0;
  addEventListener("resize", () => { clearTimeout(masonryT); masonryT = setTimeout(() => masonry(), 200); });
  pages.gallery = () => {
    const list = M.albums.filter((g) => galleryState.cat === "all" || g.cat === galleryState.cat).sort(byNew);
    const total = M.albums.reduce((n, g) => n + g.images.length, 0);
    const cats = Object.keys(GCATS).filter((k) => M.albums.some((g) => g.cat === k));
    // 依年份分段；每段用瀑布流，但照時間由左到右、由上到下排
    const groups = [];
    for (const g of list) {
      const y = galleryState.cat === "all" ? (g.date || "").slice(0, 4) : "";
      if (!groups.length || groups[groups.length - 1].y !== y) groups.push({ y, items: [] });
      groups[groups.length - 1].items.push(g);
    }
    return `<section class="page container">
      <h1 class="page-title">📸 ${t("YENA 相簿")}</h1>
      <p class="page-sub">${t("{a} 本相簿、{n} 張照片。新聞照片與官方影片會自動更新；點開可下載、分享單張照片連結。", { a: M.albums.length, n: total })}</p>
      ${D.meta.form ? `<p style="margin:0 0 14px">${submitBtn("photo", t("投稿照片"))}</p>` : ""}
      <div class="chips">
        <button class="chip${galleryState.cat === "all" ? " active" : ""}" data-gcat="all">${t("全部")}</button>
        ${cats.map((k) => `<button class="chip${galleryState.cat === k ? " active" : ""}" data-gcat="${k}">${t(GCATS[k])}</button>`).join("")}
      </div>
      <div class="gal-years">${groups.map((gr) => `<section class="gal-sec">${gr.y ? `<h3 class="gal-year">${gr.y}</h3>` : ""}<div class="gal-grid" data-masonry${gr.y && gr.y !== String(new Date().getFullYear()) ? " data-gclip" : ""}>${gr.items.map(galCard).join("")}</div></section>`).join("")}</div>
      <p class="note-box" style="margin-top:20px">${t("照片版權屬原著作權人（所屬公司、媒體等）。人工相簿經 kpopping 整理，新聞照片取自各媒體報導，本站僅以連結方式顯示並標註來源；若有疑慮將立即移除。")}</p>
    </section>`;
  };

  /* =========================================================
     燈箱 & 下載
     ========================================================= */
  const lb = { al: null, i: 0 };
  const albumById = (id) => M.albums.find((a) => a.id === id);
  function lbShow() {
    const g = lb.al, p = g.images[lb.i], el = $("#lb");
    el.innerHTML = `<div class="lb-tools">
        <button class="lb-tool" data-dl-one>⬇ ${t("下載這張")}</button>
        ${g.images.length > 1 ? `<button class="lb-tool" data-dl-all>${dlBusy ? "📦 " + t("打包中…") : `📦 ${t("整本下載（{n} 張 zip）", { n: g.images.length })}`}</button>` : ""}
        <button class="lb-tool" data-share-photo>🔗 ${t("分享")}</button>
      </div>
      <button class="lb-btn lb-close" data-lb-close aria-label="${t("關閉")}">✕</button>
      ${g.images.length > 1 ? `<button class="lb-btn lb-prev" data-lb="-1" aria-label="${t("上一張")}">‹</button>` : ""}
      <img class="main" src="${esc(p.u)}" ${p.fb ? `data-fb="${esc(p.fb)}"` : ""} alt="${esc(p.cap || g.title)}" referrerpolicy="no-referrer" onerror="__imgErr(this)">
      ${g.images.length > 1 ? `<button class="lb-btn lb-next" data-lb="1" aria-label="${t("下一張")}">›</button>` : ""}
      <div class="cap"><b>${esc(p.cap || g.title)}</b>（${lb.i + 1} / ${g.images.length}）· ${fmtDate(p.date || g.date)} · ${t("來源")}：${esc(p.src || g.credit)}
        ${safeUrl(p.link) ? ` · <a href="${esc(p.link)}" target="_blank" rel="noopener">${p.video ? "YouTube" : p.news ? t("原文") : /x\.com\//.test(p.link) ? "X" : /bsky\.app\//.test(p.link) ? "Bluesky" : /instagram\.com\//.test(p.link) ? "Instagram" : /kpopping\.com/.test(p.link) ? "kpopping" : t("來源")} ↗</a>` : ""}
        ${p.news ? ` · <a href="#news?d=n.${p.news}">${t("看新聞")}</a>` : ""}</div>
      ${g.images.length > 1 ? `<div class="lb-thumbs">${g.images.map((x, k) => `<img src="${esc(x.th)}" ${x.fb ? `data-fb="${esc(x.fb)}"` : ""} data-lbi="${k}" class="${k === lb.i ? "on" : ""}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="__imgErr(this)">`).join("")}</div>` : ""}`;
    el.classList.add("open");
    document.body.style.overflow = "hidden";
    setDetail(`p.${g.id}.${lb.i}`);
    $(".lb-thumbs .on", el)?.scrollIntoView({ block: "nearest", inline: "center" });
  }
  const lbOpen = (aid, i = 0) => { const al = albumById(aid); if (!al) return false; lb.al = al; lb.i = Math.min(Math.max(0, i), al.images.length - 1); lbShow(); return true; };
  const lbMove = (d) => { const n = lb.al.images.length; lb.i = (lb.i + d + n) % n; lbShow(); };
  const lbClose = () => { $("#lb").classList.remove("open"); if (!$("#modal").classList.contains("open")) document.body.style.overflow = ""; clearDetail(); };
  addEventListener("keydown", (e) => {
    if ($("#lb").classList.contains("open")) {
      if (e.key === "Escape") lbClose();
      if (e.key === "ArrowLeft") lbMove(-1);
      if (e.key === "ArrowRight") lbMove(1);
      return;
    }
    if ($("#modal").classList.contains("open") && e.key === "Escape") return closeModal();
    if ((e.key === "/" || (e.key === "k" && (e.ctrlKey || e.metaKey))) && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
    if (e.key === "Enter" && document.activeElement.matches("[data-open][tabindex]")) document.activeElement.click();
  });
  let tx = null;
  addEventListener("touchstart", (e) => { if ($("#lb").classList.contains("open")) tx = e.touches[0].clientX; }, { passive: true });
  addEventListener("touchend", (e) => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 50) lbMove(dx < 0 ? 1 : -1); });

  const safeName = (s) => s.replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "_").slice(0, 60);
  const extOf = (u) => ((u.split("?")[0].match(/\.(jpe?g|png|webp|gif)$/i) || [, "jpg"])[1]).toLowerCase();
  const photoName = (g, k, u) => `YENA_${g.date}_${safeName(g.title)}_${pad(k + 1)}.${extOf(u)}`;
  const fetchBlob = async (u) => { const r = await fetch(u, { mode: "cors", referrerPolicy: "no-referrer" }); if (!r.ok) throw new Error(r.status); return r.blob(); };
  function saveBlob(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  let dlBusy = false;
  async function downloadOne() {
    const g = lb.al, p = g.images[lb.i];
    toast(t("下載原圖中…"));
    try { saveBlob(await fetchBlob(p.u), photoName(g, lb.i, p.u)); toast(t("已下載 💖")); }
    catch { window.open(p.u, "_blank", "noopener"); toast(t("此圖片來源不允許直接下載，已在新分頁開啟原圖，可長按或右鍵另存"), 4000); }
  }
  let jszip;
  const loadJSZip = () => jszip || (jszip = new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
    s.onload = () => ok(window.JSZip);
    s.onerror = () => { jszip = null; no(new Error("JSZip")); };
    document.head.appendChild(s);
  }));
  async function downloadAlbum() {
    if (dlBusy) return toast(t("上一個相簿還在打包中…"));
    dlBusy = true;
    const g = lb.al;
    const setBtn = (s) => { const b = $("[data-dl-all]"); if (b) b.textContent = s; };
    try {
      const JSZip = await loadJSZip();
      const zip = new JSZip();
      let done = 0, failed = 0;
      toast(t("打包中 {a} / {b}（原圖較大，請稍候）", { a: 0, b: g.images.length }));
      await Promise.all(g.images.map(async (p, k) => {
        try { zip.file(photoName(g, k, p.u), await fetchBlob(p.u)); } catch { failed++; }
        const msg = t("打包中 {a} / {b}", { a: ++done, b: g.images.length });
        toast(msg);
        setBtn("📦 " + msg);
      }));
      if (failed === g.images.length) throw new Error("all failed");
      zip.file("source.txt", `${g.title}\n${g.date}\n${g.credit}\n${g.url || ""}\n\n${g.images.map((p, k) => `${pad(k + 1)} ${p.src || ""} ${p.link || ""}`).join("\n")}\n\n照片版權屬原著作權人，僅供個人收藏，請勿商用。 / All rights belong to the original copyright holders. Personal use only.\n`);
      saveBlob(await zip.generateAsync({ type: "blob" }), `YENA_${g.date}_${safeName(g.title)}.zip`);
      toast(failed ? t("已下載，{n} 張來源不允許下載", { n: failed }) : t("已下載 {n} 張 💖", { n: g.images.length }), 3500);
    } catch { toast(t("這本相簿的來源不允許打包下載，請改用單張下載"), 3500); }
    finally { dlBusy = false; setBtn(`📦 ${t("整本下載（{n} 張 zip）", { n: g.images.length })}`); }
  }

  /* =========================================================
     詳細頁（彈出視窗）
     ========================================================= */
  let curRoute = "home";
  // 分享用連結：指向 s/<d>.html（帶有這則內容的預覽圖與標題），點開會自動轉回這裡
  const detailHref = (d) => `${location.origin}${location.pathname.replace(/[^/]*$/, "")}s/${d}.html`;
  function setDetail(d) { history.replaceState(null, "", `#${curRoute}?d=${d}`); }
  function clearDetail() { history.replaceState(null, "", `#${curRoute}`); }

  const shareRow = (d, title) => `<div class="share-row">
      <button class="btn ghost sm" data-copy="${esc(detailHref(d))}">🔗 ${t("複製連結")}</button>
      ${navigator.share ? `<button class="btn ghost sm" data-native-share="${esc(detailHref(d))}" data-title="${esc(title)}">📤 ${t("分享")}</button>` : ""}
      <a class="btn ghost sm" href="https://twitter.com/intent/tweet?text=${q(title + " #YENA #최예나")}&url=${q(detailHref(d))}" target="_blank" rel="noopener">X</a>
      <a class="btn ghost sm" href="https://social-plugins.line.me/lineit/share?url=${q(detailHref(d))}" target="_blank" rel="noopener">LINE</a>
      <a class="btn ghost sm" href="https://www.facebook.com/sharer/sharer.php?u=${q(detailHref(d))}" target="_blank" rel="noopener">Facebook</a>
    </div>`;
  const heroImg = (u, alt, fb, cls = "") => (u ? `<div class="detail-img ${cls}" data-imgbox>${img(u, alt, { fb, lazy: false })}</div>` : "");
  const relatedNews = (list, title = t("相關新聞")) => (list.length ? `<h3 class="detail-h">${title}</h3><div class="mini-list">${list.map((n) => `<button class="mini-item" data-open="n.${n.id}">${n.image ? `<span class="mi-img" data-imgbox>${img(n.image, "", { fb: n.fb })}</span>` : ""}<span><b>${esc(ntitle(n))}</b><small>${esc(n.source)} · ${fmtDate(n.date)}</small></span></button>`).join("")}</div>` : "");
  const newsMatching = (re, except, n = 4) => M.news.filter((x) => x.id !== except && re.test(x.title + " " + x.desc)).slice(0, n);
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const keyRe = (...words) => { const w = words.flatMap((s) => (s || "").replace(/\(.*?\)|〈|〉|《|》/g, " ").split(/[\/·,]/)).map((s) => s.trim()).filter((s) => s.length >= 3 && !/^(yena|최예나|崔叡娜|feat\.?)$/i.test(s)); return w.length ? new RegExp(w.map(reEsc).join("|"), "i") : null; };
  const fmtMs = (ms) => (ms ? `${Math.floor(ms / 60000)}:${pad(Math.round((ms % 60000) / 1000))}` : "");
  const mapEmbed = (place) => (!place || /線上|online|온라인|平台|platform|YouTube|各大/i.test(place) ? "" : `<div class="map-box"><iframe loading="lazy" referrerpolicy="no-referrer" src="https://www.google.com/maps?q=${q(place)}&output=embed" title="map"></iframe></div><a class="btn ghost sm" href="https://www.google.com/maps/search/?api=1&query=${q(place)}" target="_blank" rel="noopener">🗺️ ${t("在 Google 地圖開啟")}</a>`);

  const DETAIL = {
    n(id) {
      const n = (M.newsAll || M.news).find((x) => x.id === id);
      if (!n) return null;
      const re = keyRe(...n.title.split(/[\s,，、…·'"‘’“”]+/).filter((w) => w.length >= 4).slice(0, 4));
      const same = n.dup || [];
      const rel = re ? newsMatching(re, n.id).filter((x) => !same.includes(x)) : [];
      return { title: ntitle(n), html: `
        ${heroImg(n.image, n.title, n.fb)}
        <div class="news-meta" style="margin-bottom:6px">${n.curated ? `<span class="tag pink">${t("精選")}</span>` : ""}${langTag(n.lang)}${n.tags.map((x) => `<span class="tag">#${esc(t(x))}</span>`).join("")}<span>${esc(n.source)} · ${fmtDate(n.date)}${n.iso ? ` (${ago(n.iso)})` : ""}</span></div>
        <h2 class="detail-title">${esc(ntitle(n))}</h2>
        ${n.tl ? `<p class="orig-title">${mtTag(n)} ${t("原文標題")}：${esc(n.title)}</p>` : ""}
        ${n.desc ? `<p class="detail-desc">${esc(n.desc)}</p>` : ""}
        ${safeUrl(n.url) ? `<a class="btn" href="${esc(n.url)}" target="_blank" rel="noopener">📰 ${t("閱讀原文")} ↗</a>` : ""}
        ${n.lang !== LANG && safeUrl(n.url) ? ` <a class="btn ghost" href="https://translate.google.com/translate?sl=auto&tl=${{ zh: "zh-TW", en: "en", ko: "ko" }[LANG]}&u=${q(n.url)}" target="_blank" rel="noopener">🌐 ${t("翻譯原文")}</a>` : ""}
        <p class="note">${n.curated ? t("本站整理摘要，詳細內容請見原文。") : t("摘要與配圖由媒體提供，完整內容與版權屬原媒體所有。")}</p>
        ${relatedNews(same, t("相同報導（{n}）", { n: same.length }))}
        ${relatedNews(rel)}` };
    },
    r(id) {
      const r = M.releases.find((x) => x.id === id);
      if (!r) return null;
      const re = keyRe(r.title, r.titleTrack);
      const vids = re ? M.videos.filter((v) => re.test(v.title)).slice(0, 4) : [];
      return { title: r.title, html: `
        <div class="rel-head">
          ${coverBox(r, true)}
          <div>
            <span class="tag pink">${t(TYPES[r.type] || "")}</span> ${autoBadge(r)}
            <h2 class="detail-title">${esc(r.title)}${verifiedTag(r.verified)}</h2>
            <p class="note" style="margin:0">${fmtDate(r.date)}${r.it && r.it.genre ? " · " + esc(r.it.genre) : ""}${r.tracks.length ? " · " + t("{n} 首", { n: r.tracks.length }) : ""}</p>
            <p><b>${t("主打")}：</b>${esc(r.titleTrack)}</p>
            ${r.note ? `<p class="detail-desc">${esc(r.note)}</p>` : ""}
            <div class="album-links">${musicLinks(r)}</div>
          </div>
        </div>
        ${r.tracks.length ? `<h3 class="detail-h">${t("收錄曲")}</h3><ol class="track-list">${r.tracks.map((x, i) => `<li class="${x.title ? "title-track" : ""}"><span class="tn">${x.n || i + 1}</span><span class="tname">${esc(x.name)}${x.title ? ` <span class="tag pink">${t("主打")}</span>` : ""}${x.artist && !/^YENA$|^최예나$/i.test(x.artist) ? `<small>${esc(x.artist)}</small>` : ""}</span><span class="tdur">${fmtMs(x.ms)}</span>${x.preview ? `<button class="play-btn" data-preview="${esc(x.preview)}" aria-label="${t("試聽")}">▶</button>` : "<span></span>"}</li>`).join("")}</ol>
          ${r.tracks.some((x) => x.preview) ? `<p class="note">${t("試聽片段由 Apple Music 提供（30 秒）。")}</p>` : ""}` : ""}
        ${vids.length ? `<h3 class="detail-h">${t("相關影片")}</h3><div class="grid video-grid sm">${vids.map(videoCard).join("")}</div>` : ""}
        ${relatedNews(re ? newsMatching(re) : [])}
        ${r.it && r.it.copyright ? `<p class="note">${esc(r.it.copyright)}</p>` : ""}` };
    },
    e(id) {
      const e = findEvent(id);
      if (!e) return null;
      const r = eventRange(e);
      const future = r.end > new Date();
      const og = (e.link && A.og && A.og[e.link]) || {};
      const near = M.news.filter((n) => Math.abs(kst(n.date) - kst(e.date)) <= 3 * DAY);
      const re = keyRe(...e.title.split(/[\s（）()〈〉]+/).filter((w) => w.length >= 3));
      const rel = (re ? near.filter((n) => re.test(n.title + " " + n.desc)) : []).concat(near).filter((n, i, a) => a.indexOf(n) === i).slice(0, 4);
      const relImg = og.image || (rel.find((n) => n.image) || {}).image || "";
      const rel2 = e.rel && M.releases.find((x) => x.id === e.rel);
      return { title: e.title, html: `
        ${heroImg(rel2 && rel2.cover ? rel2.cover : relImg, e.title)}
        ${catTag(e.category)} ${autoBadge(e)}
        <h2 class="detail-title">${esc(e.title)}</h2>
        <div class="kv">
          <div><span>📅 ${t("日期")}</span><b>${fmtDate(e.date)}（${weekday(e.date)}）</b></div>
          <div><span>🕒 ${t("時間")}</span><b>${e.time ? `${e.time} KST${isKstUser ? "" : ` · ${t("當地")} ${localTime(r.start)}`}` : t("全天")}</b></div>
          ${e.place ? `<div><span>📍 ${t("地點")}</span><b>${esc(e.place)}</b></div>` : ""}
        </div>
        ${future ? `<div class="cd sm" data-countdown="${r.start.toISOString()}"><div><b data-u="d">0</b><span>${t("天")}</span></div><div><b data-u="h">0</b><span>${t("時")}</span></div><div><b data-u="m">0</b><span>${t("分")}</span></div><div><b data-u="s">0</b><span>${t("秒")}</span></div></div>` : ""}
        ${e.note ? `<p class="detail-desc">${esc(e.note)}</p>` : ""}
        ${og.desc ? `<blockquote class="og-quote">${esc(og.desc)}</blockquote>` : ""}
        <div class="album-links">
          ${future ? `<a class="btn sm" href="${gcalUrl(e)}" target="_blank" rel="noopener">＋ Google ${t("日曆")}</a><button class="btn ghost sm" data-ics="${e.id}">${t("下載 .ics")}</button>` : ""}
          ${safeUrl(e.link) ? `<a class="btn ghost sm" href="${esc(e.link)}" target="_blank" rel="noopener">${t("相關連結")} ↗</a>` : ""}
          ${rel2 ? `<button class="btn ghost sm" data-open="r.${rel2.id}">🎵 ${t("看作品")}</button>` : ""}
          ${e.fe ? `<button class="btn ghost sm" data-open="f.${e.fe}">💛 ${t("活動詳情")}</button>` : ""}
          ${e.issueUrl ? `<a class="btn ghost sm" href="${esc(e.issueUrl)}" target="_blank" rel="noopener">${t("投稿來源")} ↗</a>` : ""}
        </div>
        ${mapEmbed(e.place)}
        ${relatedNews(rel, t("同期新聞"))}` };
    },
    g(id) {
      const g = M.goods.find((x) => x.id === id);
      if (!g) return null;
      const s = GOODS_STATUS[g.status] || GOODS_STATUS.onsale;
      const left = g.preorderEnd ? daysFrom(todayStr(), g.preorderEnd) : null;
      const re = g.keywords ? new RegExp(g.keywords.map(reEsc).join("|"), "i") : keyRe(g.name.replace(/\d+(st|nd|rd|th)\s+Mini Album/i, ""));
      const rel = re ? newsMatching(re) : [];
      const r = g.release && M.releases.find((x) => x.date === g.release);
      return { title: g.name, html: `
        ${heroImg(g.img, g.name)}
        <span class="tag ${s.cls}">${t(s.label)}</span> <span class="tag">${esc(t(g.type || ""))}</span> ${autoBadge(g)}
        <h2 class="detail-title">${esc(g.name)}</h2>
        <div class="kv">
          ${g.release ? `<div><span>${t("發售")}</span><b>${fmtDate(g.release)}</b></div>` : ""}
          ${g.preorderEnd ? `<div><span>${t("預購截止")}</span><b>${fmtDate(g.preorderEnd)}${left !== null && left >= 0 ? ` · ${left === 0 ? t("今天截止！") : t("剩 {n} 天截止", { n: left })}` : ""}</b></div>` : ""}
        </div>
        ${g.note ? `<p class="detail-desc">${esc(g.note)}</p>` : ""}
        <h3 class="detail-h">${t("購買通路")}</h3>
        <div class="album-links">${(g.stores || []).filter((st) => safeUrl(st.url)).map((st) => `<a class="btn sm" href="${esc(st.url)}" target="_blank" rel="noopener">${esc(st.name)} ↗</a>`).join("")}${r ? `<button class="btn ghost sm" data-open="r.${r.id}">🎵 ${t("看收錄曲")}</button>` : ""}</div>
        ${relatedNews(rel)}` };
    },
    f(id) {
      const e = M.fanEvents.find((x) => x.id === id);
      if (!e) return null;
      return { title: e.title, html: `
        ${heroImg(e.image, e.title)}
        ${e.kind ? `<span class="tag pink">${esc(e.kind)}</span>` : ""} ${autoBadge(e)}
        <h2 class="detail-title">${esc(e.title)}</h2>
        <div class="kv">
          <div><span>📅 ${t("日期")}</span><b>${fmtDate(e.date)}${e.end ? " – " + fmtDate(e.end) : ""}</b></div>
          ${e.place ? `<div><span>📍 ${t("地點")}</span><b>${esc(e.place)}</b></div>` : ""}
          ${e.host ? `<div><span>🙋 ${t("主辦")}</span><b>${esc(e.host)}</b></div>` : ""}
        </div>
        ${e.note ? `<p class="detail-desc">${esc(e.note)}</p>` : ""}
        <div class="album-links">${safeUrl(e.link) ? `<a class="btn sm" href="${esc(e.link)}" target="_blank" rel="noopener">${t("活動公告")} ↗</a>` : ""}${e.issueUrl ? `<a class="btn ghost sm" href="${esc(e.issueUrl)}" target="_blank" rel="noopener">${t("投稿來源")} ↗</a>` : ""}</div>
        ${mapEmbed(e.place)}
        <p class="note">${t("應援活動由粉絲自行舉辦，與 YENA 及所屬公司無關，請以主辦公告為準。")}</p>` };
    },
    v(id) {
      const v = M.videos.find((x) => x.id === id) || { id, title: "YouTube", date: "", desc: "" };
      return { title: v.title, html: `
        <div class="video-wrap${v.short ? " short" : ""}"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1" title="YouTube" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>
        <h2 class="detail-title">${esc(v.title)}</h2>
        ${trLine(v.title)}
        <p class="note">${fmtDate(v.date)}${v.views ? ` · 👀 ${v.views.toLocaleString()}` : ""}</p>
        ${v.desc ? `<p class="detail-desc pre">${esc(v.desc)}</p>` : ""}
        <a class="btn ghost sm" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener">${t("在 YouTube 觀看")} ↗</a>` };
    },
  };

  let audio = null;
  function stopAudio() { if (audio) { audio.pause(); audio = null; } $$(".play-btn.on").forEach((b) => { b.classList.remove("on"); b.textContent = "▶"; }); }
  function openDetail(d, push = true) {
    const [type, ...rest] = d.split(".");
    if (type === "p") return lbOpen(rest[0], +rest[1] || 0);
    const fn = DETAIL[type];
    const r = fn && fn(rest.join("."));
    if (!r) return false;
    stopAudio();
    const box = $("#modal");
    box.innerHTML = `<div class="modal-box" role="document"><button class="icon-btn modal-close" data-modal-close aria-label="${t("關閉")}">✕</button><div class="modal-body">${r.html}${shareRow(d, r.title)}</div></div>`;
    box.classList.add("open");
    box.scrollTop = 0;
    document.body.style.overflow = "hidden";
    if (push) setDetail(d);
    startCountdowns();
    return true;
  }
  function closeModal() {
    stopAudio();
    const box = $("#modal");
    box.classList.remove("open");
    box.innerHTML = "";
    document.body.style.overflow = "";
    clearDetail();
  }

  /* =========================================================
     全站搜尋
     ========================================================= */
  function searchAll(qs) {
    const k = qs.trim().toLowerCase();
    if (!k) return [];
    const hit = (...s) => s.some((x) => x && String(x).toLowerCase().includes(k));
    const y = new Date().getFullYear();
    const g = [];
    const add = (title, items) => items.length && g.push({ title, items: items.slice(0, 6), more: items.length - 6 });
    add(t("頁面"), Object.entries(TITLES).filter(([key, v]) => hit(t(v), key)).map(([key, v]) => ({ href: "#" + key, t: t(v), s: "" })));
    add(t("作品"), M.releases.filter((r) => hit(r.title, r.titleTrack, r.note, ...r.tracks.map((x) => x.name))).map((r) => ({ d: "r." + r.id, route: "music", t: r.title, s: `${fmtDate(r.date)} · ${t(TYPES[r.type] || "")}`, img: r.cover })));
    add(t("行程"), allEvents([y - 2, ...yearsAround(y)]).filter((e) => e.category !== "anniv" && hit(e.title, e.place, e.note)).reverse().map((e) => ({ d: "e." + e.id, route: "schedule", t: e.title, s: fmtDate(e.date) })));
    add(t("消息"), M.news.filter((n) => hit(n.title, n.tl, n.desc, n.source)).map((n) => ({ d: "n." + n.id, route: "news", t: ntitle(n), s: `${n.source} · ${fmtDate(n.date)}`, img: n.image })));
    add(t("周邊"), M.goods.filter((x) => hit(x.name, x.note, x.type)).map((x) => ({ d: "g." + x.id, route: "goods", t: x.name, s: t((GOODS_STATUS[x.status] || {}).label || ""), img: x.img })));
    add(t("相簿"), M.albums.filter((a) => hit(a.title, a.credit) || a.images.some((p) => hit(p.cap))).map((a) => { const i = Math.max(0, a.images.findIndex((p) => hit(p.cap))); return { d: `p.${a.id}.${i}`, route: "gallery", t: a.title, s: `${fmtDate(a.date)} · ${a.images.length}`, img: a.images[i].th }; }));
    add(t("影片"), M.videos.filter((v) => hit(v.title, v.desc)).map((v) => ({ d: "v." + v.id, route: "social", t: v.title, s: fmtDate(v.date), img: ytThumb(v) })));
    add(t("成績"), [...M.awards.filter((a) => hit(a.event, a.award, a.work)).map((a) => ({ href: "#records", t: `${a.event} — ${t(a.award)}`, s: a.date ? fmtDate(a.date) : a.year })), ...M.wins.filter((w) => hit(w.show, w.song)).map((w) => ({ href: "#records", t: `${w.show} 1st — ${w.song}`, s: fmtDate(w.date) }))]);
    add(t("應援活動"), M.fanEvents.filter((e) => hit(e.title, e.place, e.host)).map((e) => ({ d: "f." + e.id, route: "events", t: e.title, s: fmtDate(e.date) })));
    add(t("用語"), glossary().filter((x) => hit(x.term, x.desc)).map((x) => ({ href: "#fans", t: x.term, s: x.desc })));
    return g;
  }
  function openSearch() {
    const box = $("#modal");
    box.innerHTML = `<div class="modal-box search-box" role="search"><button class="icon-btn modal-close" data-modal-close aria-label="${t("關閉")}">✕</button>
      <input class="input search-input" type="search" placeholder="🔍 ${t("搜尋歌曲、行程、新聞、周邊、照片…")}" data-search autofocus>
      <div class="search-results" data-search-results><p class="note">${t("提示：按 / 或 Ctrl+K 隨時開啟搜尋")}</p></div></div>`;
    box.classList.add("open");
    document.body.style.overflow = "hidden";
    setTimeout(() => $("[data-search]").focus(), 30);
  }
  function renderSearch(v) {
    const groups = searchAll(v);
    $("[data-search-results]").innerHTML = !v.trim() ? "" : groups.length ? groups.map((g) => `<h4 class="sr-h">${g.title}</h4>${g.items.map((it) => `<a class="mini-item" href="${it.href || `#${it.route}?d=${it.d}`}" data-search-go>${it.img ? `<span class="mi-img" data-imgbox>${img(it.img)}</span>` : ""}<span><b>${esc(it.t)}</b><small>${esc(it.s || "")}</small></span></a>`).join("")}${g.more > 0 ? `<p class="note">${t("還有 {n} 筆", { n: g.more })}</p>` : ""}`).join("") : `<div class="empty">${t("找不到「{q}」相關內容", { q: esc(v) })}</div>`;
  }

  /* =========================================================
     路由與事件
     ========================================================= */
  // 導覽列：「簡介」頁內用按鈕切簡介／成績（不下拉）；「粉絲」有下拉選單（原本的網址照樣能用）
  const TITLES = { home: "首頁", profile: "簡介", records: "成績", music: "作品", schedule: "行程", news: "消息", social: "社群", gallery: "相簿", goods: "周邊", events: "應援活動", guide: "應援指南", fans: "粉絲專區", play: "小鴨遊樂場", report: "投稿回報" };
  const NAV = [["profile", "簡介", ["profile", "records"], "tabs"], ["music", "作品"], ["schedule", "行程"], ["news", "消息"], ["social", "社群"], ["gallery", "相簿"], ["goods", "周邊"], ["events", "粉絲", ["events", "guide", "fans", "play", ...(D.meta.form ? ["report"] : [])]]];
  const groupOf = (r) => NAV.find((n) => (n[2] || [n[0]]).includes(r));
  const IC = (n) => (window.YENA_IC ? window.YENA_IC(n) : "");
  const navLink = (r, label, cls = "") => `<a href="#${r}"${cls ? ` class="${cls}"` : ""}>${IC(r)}<span>${label}</span></a>`;
  const BOTTOM = [["home", "首頁"], ["schedule", "行程"], ["news", "消息"], ["gallery", "相簿"], ["music", "作品"]];
  const subTabs = (route) => {
    const g = groupOf(route);
    if (!g || !g[2]) return "";
    return `<nav class="container subtabs" aria-label="${esc(t(g[1]))}">${g[2].map((r) => `<a href="#${r}" class="chip${r === route ? " active" : ""}">${t(TITLES[r])}</a>`).join("")}</nav>`;
  };
  const parseHash = () => {
    const [r, qs] = location.hash.slice(1).split("?");
    return { route: pages[r] ? r : "home", d: new URLSearchParams(qs || "").get("d") };
  };
  /* ---------- 流量統計（GoatCounter）：換分頁算一次；只在正式網址計算，本機預覽與 fork 不算 ---------- */
  const gcOn = !!D.meta.goatcounter && location.hostname === D.meta.repo.split("/")[0] + ".github.io";
  const gcQueue = [];
  let gcFirst = true;
  function trackPage(route) {
    if (!gcOn) return;
    const hit = { path: route === "home" ? "/" : "/" + route, title: TITLES[route] || "首頁", referrer: "" };
    if (gcFirst) {
      gcFirst = false;
      hit.referrer = document.referrer;
      // 從分享連結（s/…）進來的，真正的來源由轉址頁記在 sessionStorage
      try { const r = sessionStorage.getItem("yena-ref"); if (r !== null) { hit.referrer = r; sessionStorage.removeItem("yena-ref"); } } catch (e) {}
      window.goatcounter = { no_onload: true };
      const s = document.createElement("script");
      s.async = true;
      s.src = "https://gc.zgo.at/count.js";
      s.dataset.goatcounter = `https://${D.meta.goatcounter}.goatcounter.com/count`;
      s.onload = () => gcQueue.splice(0).forEach((h) => window.goatcounter.count(h));
      document.head.append(s);
    }
    if (window.goatcounter.count) window.goatcounter.count(hit); else gcQueue.push(hit);
  }
  function render(keepScroll) {
    const { route, d } = parseHash();
    const changed = route !== curRoute;
    curRoute = route;
    if (changed || gcFirst) trackPage(route);
    evRegistry = [];
    app.innerHTML = subTabs(route) + pages[route]();
    applyClip();
    galClip();
    masonry();
    document.title = route === "home" ? `${D.meta.siteName} | ${t("YENA 非官方粉絲站")}` : `${t(TITLES[route])} | ${D.meta.siteName}`;
    const g = groupOf(route);
    $$(".nav a").forEach((a) => {
      const h = a.getAttribute("href").slice(1);
      a.classList.toggle("active", a.classList.contains("nav-sub") ? h === route : !!g && h === g[0]);
    });
    $$(".nav-group").forEach((x) => x.classList.remove("open"));
    $$(".bottom-bar [data-bb]").forEach((a) => a.classList.toggle("active", a.dataset.bb === route || (a.dataset.bb === "more" && !BOTTOM.some((b) => b[0] === route))));
    $("#nav").classList.remove("open");
    if (!keepScroll && (changed || !d)) window.scrollTo({ top: 0, behavior: "instant" });
    startCountdowns();
    if (route === "report") { const c = $("[data-rp-type].active"); if (c) c.parentElement.scrollLeft = c.offsetLeft - c.parentElement.offsetLeft - 40; } // 手機版把選中的類型捲到看得見
    if (route === "fans") updateFanDays();
    if (route === "play" && window.YENA_FUN) window.YENA_FUN.mount({ albums: M.albums });
    if (d && !$("#modal").classList.contains("open") && !$("#lb").classList.contains("open")) openDetail(d, false);
  }
  let evRegistry = [];
  // 手機：有 data-clip 的列表和長表格只先顯示前幾筆
  function applyClip(root = app) {
    if (!MOBILE()) return;
    root.querySelectorAll("[data-clip], table.tbl").forEach((box, i) => {
      const isTbl = box.tagName === "TABLE";
      const n = isTbl ? 6 : +box.dataset.clip;
      const kids = isTbl ? [...box.rows].filter((r) => !r.querySelector("th")) : [...box.children];
      if (kids.length <= n + 1) return;
      kids.slice(n).forEach((k) => k.classList.add("clip-hide"));
      box.dataset.clipId = "c" + i;
      (box.closest(".table-wrap") || box).insertAdjacentHTML("afterend", `<button class="btn ghost sm clip-more" data-clip-more="c${i}">${t("顯示更多")}（+${kids.length - n}）</button>`);
    });
  }

  let cdTimer;
  function startCountdowns() {
    clearInterval(cdTimer);
    const els = $$("[data-countdown]");
    if (!els.length) return;
    const tick = () => els.forEach((el) => {
      const diff = Math.max(0, new Date(el.dataset.countdown) - new Date());
      const u = { d: Math.floor(diff / DAY), h: Math.floor((diff % DAY) / 3600000), m: Math.floor((diff % 3600000) / 60000), s: Math.floor((diff % 60000) / 1000) };
      Object.entries(u).forEach(([k, v]) => { const b = el.querySelector(`[data-u="${k}"]`); if (b) b.textContent = k === "d" ? v : pad(v); });
    });
    tick();
    cdTimer = setInterval(tick, 1000);
  }
  function updateFanDays() {
    const inp = $("#fanSince"), out = $("[data-fan-days]");
    if (!inp || !out) return;
    if (!inp.value) { out.textContent = t("選擇日期後，看看你陪伴 YENA 多久了！"); return; }
    const n = daysFrom(inp.value, todayStr()) + 1;
    out.textContent = n > 0 ? t("💛 今天是你成為 지구미 的第 {n} 天！", { n: n.toLocaleString() }) : t("日期不能是未來喔 🐥");
  }

  // 事件委派
  document.addEventListener("click", async (ev) => {
    if (ev.target.id === "lb") return lbClose();
    if (ev.target.id === "modal") return closeModal();
    if (ev.target.closest("a[href]:not([data-search-go])")) return;
    const go = ev.target.closest("[data-search-go]");
    if (go) { closeModal(); return; }
    const el = ev.target.closest("button, [data-day], [data-lbi], [data-photo], [data-open]");
    if (!el) return;
    const ds = el.dataset;

    if (ds.modalClose !== undefined) return closeModal();
    if (ds.confetti !== undefined && SP) return confetti(SP.emoji);
    if (ds.open) { if ($("#lb").classList.contains("open")) lbClose(); return openDetail(ds.open); }
    if (ds.album !== undefined) return lbOpen(ds.album, 0);
    if (ds.photo !== undefined) { const [a, i] = ds.photo.split(","); return lbOpen(a, +i); }
    if (ds.lb) return lbMove(+ds.lb);
    if (ds.lbi !== undefined) { lb.i = +ds.lbi; return lbShow(); }
    if (ds.lbClose !== undefined) return lbClose();
    if (ds.dlOne !== undefined) return downloadOne();
    if (ds.dlAll !== undefined) return downloadAlbum();
    if (ds.sharePhoto !== undefined) { const u = detailHref(`p.${lb.al.id}.${lb.i}`); if (navigator.share) { try { await navigator.share({ title: lb.al.title, url: u }); } catch (e) {} } else copyText(u); return; }
    if (ds.copy) return copyText(ds.copy);
    if (ds.nativeShare) { try { await navigator.share({ title: ds.title, url: ds.nativeShare }); } catch (e) {} return; }
    if (ds.preview) {
      const was = el.classList.contains("on");
      stopAudio();
      if (!was) { audio = new Audio(ds.preview); audio.play().catch(() => toast(t("無法播放試聽"))); audio.onended = stopAudio; el.classList.add("on"); el.textContent = "❚❚"; }
      return;
    }
    if (ds.gmore !== undefined) { galMore(el); return; }
    if (ds.clipMore !== undefined) { $$(`[data-clip-id="${ds.clipMore}"] .clip-hide`).forEach((k) => k.classList.remove("clip-hide")); el.remove(); masonry(); return; }
    if (ds.gcat) { galleryState.cat = ds.gcat; return render(true); }
    if (ds.ics) { const e = findEvent(ds.ics); if (e) downloadIcs([e], `yena-${e.date}.ics`); return; }
    if (ds.icsAll !== undefined) { const now = new Date(); downloadIcs(allEvents(yearsAround(now.getFullYear())).filter((e) => eventRange(e).end > now), "yena-schedule.ics"); return; }
    if (ds.mtype) { musicState.type = ds.mtype; return render(true); }
    if (ds.morder !== undefined) { musicState.order = musicState.order === "new" ? "old" : "new"; return render(true); }
    if (ds.cat) { schedState.cat = ds.cat; return render(true); }
    if (ds.mon) {
      let m = schedState.m + +ds.mon, y = schedState.y;
      if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
      Object.assign(schedState, { y, m, sel: null, view: "month" });
      return render(true);
    }
    if (ds.day) {
      schedState.sel = schedState.sel === ds.day ? null : ds.day;
      const [y, m] = ds.day.split("-").map(Number);
      if (m !== schedState.m) Object.assign(schedState, { y, m });
      return render(true);
    }
    if (ds.today !== undefined) { const td = todayStr(); Object.assign(schedState, { y: +td.slice(0, 4), m: +td.slice(5, 7), sel: null, view: "upcoming" }); return render(true); }
    if (ds.view) { schedState.view = ds.view; schedState.sel = null; return render(true); }
    if (ds.nlang) { newsState.lang = ds.nlang; newsState.n = PAGE_N(); return render(true); }
    if (ds.newsMore !== undefined) { newsState.n += PAGE_N(); $("[data-newslist]").innerHTML = newsListHtml(); return; }
    if (ds.gst) { goodsState.st = ds.gst; return render(true); }
    if (ds.rres) { recState.res = ds.rres; return render(true); }
    if (ds.opt !== undefined && !quizState.answered) {
      const item = quizItem(quizState.i);
      const pick = +ds.opt;
      quizState.answered = true;
      if (pick === item.answer) quizState.score++;
      $$(".quiz-opt").forEach((b, i) => { b.disabled = true; if (i === item.answer) b.classList.add("right"); else if (i === pick) b.classList.add("wrong"); });
      $("[data-quiz-explain]").textContent = (pick === item.answer ? "⭕ " : "❌ ") + item.explain;
      $("[data-quiz-next]").style.display = "";
      return;
    }
    if (ds.quizNext !== undefined) { quizState.answered = false; quizState.i++; if (quizState.i >= D.quiz.length) quizState.done = true; $("[data-quiz]").innerHTML = quizHtml(); return; }
    if (ds.quizRestart !== undefined) { Object.assign(quizState, { i: 0, score: 0, answered: false, done: false }); $("[data-quiz]").innerHTML = quizHtml(); }
  });
  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); toast(t("已複製連結 💖")); }
    catch { prompt(t("複製這個連結："), s); }
  }

  document.addEventListener("input", (ev) => {
    if (ev.target.matches("[data-newskw]")) { newsState.kw = ev.target.value; newsState.n = PAGE_N(); $("[data-newslist]").innerHTML = newsListHtml(); }
    if (ev.target.matches("[data-search]")) renderSearch(ev.target.value);
    if (ev.target.id === "fanSince") { try { localStorage.setItem("yena-fan-since", ev.target.value); } catch (e) {} updateFanDays(); }
  });

  /* ---------------- 外框 ---------------- */
  function renderShell() {
    document.documentElement.lang = { zh: "zh-Hant-TW", en: "en", ko: "ko" }[LANG];
    $("#nav").innerHTML = navLink("home", t("首頁"), "nav-home") + NAV.map(([k, v, sub, mode]) => sub && mode !== "tabs"
      ? `<div class="nav-group"><a href="#${k}" class="nav-top" aria-haspopup="true">${t(v)}<i class="caret" aria-hidden="true">▾</i></a><div class="nav-menu">${sub.map((r) => navLink(r, t(TITLES[r]), "nav-sub")).join("")}</div></div>`
      : navLink(k, t(v))).join("") +
      `<div class="nav-tools"><button class="nav-tool" data-tool="search">${IC("search")}<span>${t("搜尋")}</span></button><label class="nav-tool">${IC("globe")}<select data-tool="lang" aria-label="Language">${$("#langSel").innerHTML}</select></label><button class="nav-tool" data-tool="theme">${IC(document.documentElement.dataset.theme === "dark" ? "sun" : "moon")}<span>${t(document.documentElement.dataset.theme === "dark" ? "淺色模式" : "深色模式")}</span></button></div>`;
    $("#nav [data-tool=lang]").value = LANG;
    $("#searchBtn").innerHTML = IC("search");
    $("#menuBtn").innerHTML = IC("menu");
    $("#bottomBar").innerHTML = BOTTOM.map(([k, lb]) => `<a href="#${k}" data-bb="${k}">${IC(k)}${t(lb)}</a>`).join("");
    const latest = Object.keys(NEWS_LANGS).flatMap((l) => ((A.news && A.news[l]) || []).slice(0, 2).map((n) => ({ ...n, lang: l }))).filter((n) => n.lang === LANG || (LANG === "zh" && n.lang === "zh")).slice(0, 2);
    const items = [...latest.map((n) => `📰 ${n.title}`), ...D.ticker].map((x) => `<span>${esc(x)}</span>`).join("");
    $("#ticker").innerHTML = `<div class="ticker-track">${items}${items}</div>`;
    $("#langSel").value = LANG;
    $("#searchBtn").setAttribute("aria-label", t("搜尋"));
    $("#footer").innerHTML = `<div class="container footer-inner">
      <div>
        <h5>🐥 YENA FANS</h5>
        <p style="margin:0 0 8px">${esc(t(D.meta.disclaimer))}</p>
        <p style="margin:0 0 8px">${t("人工資料更新：{a}　·　自動資料更新：{b}", { a: fmtDate(D.meta.updated), b: A.updatedAt ? `${fmtDate(A.updatedAt)} (${ago(A.updatedAt)})` : "—" })}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn ghost sm" data-install hidden>📲 ${t("加到主畫面")}</button>
          <a class="btn ghost sm" ${D.meta.form ? `href="#report" data-rp="fix"` : `href="https://github.com/${D.meta.repo}/issues/new/choose" target="_blank" rel="noopener"`}>✍️ ${t("投稿 / 回報錯誤")}</a>
          <button class="btn ghost sm" data-duck-toggle aria-pressed="true">🐥 ${t("小鴨散步")}</button>
        </div>
      </div>
      <details class="foot-src">
        <summary><h5>${t("資料來源")}</h5></summary>
        <p style="margin:0 0 8px">${t("照片與新聞版權屬原著作權人，本站以連結方式引用並標註來源；小鴨插圖為原創。")}</p>
        ${D.meta.goatcounter ? `<p style="margin:0 0 8px">${t("本站用 GoatCounter 匿名統計瀏覽次數，不使用 cookie。")}</p>` : ""}
        <ul>${[...D.sources, { name: "Bing News RSS", url: "https://www.bing.com/news" }, { name: "iTunes / Apple Music", url: "https://music.apple.com/kr/artist/1605086668" }, { name: "YouTube @YENA_OFFICIAL", url: "https://www.youtube.com/@YENA_OFFICIAL" }, { name: "Wikimedia Commons", url: "https://commons.wikimedia.org/wiki/Category:Choi_Ye-na" }].filter((s, i, a) => a.findIndex((x) => x.name === s.name) === i).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ↗</a></li>`).join("")}</ul>
      </details>
    </div>`;
    if (installEvt) $("[data-install]").hidden = false;
    renderSpecial();
  }

  let installEvt = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; const b = $("[data-install]"); if (b) b.hidden = false; });
  document.addEventListener("click", async (e) => {
    if (!e.target.closest("[data-install]") || !installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice.catch(() => {});
    installEvt = null;
    $("[data-install]").hidden = true;
  });

  function initShell() {
    $("#menuBtn").addEventListener("click", () => $("#nav").classList.toggle("open"));
    $("#nav").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tool]");
    if (!b || b.tagName === "SELECT") return;
    $("#nav").classList.remove("open");
    if (b.dataset.tool === "search") openSearch();
    if (b.dataset.tool === "theme") $("#themeBtn").click();
  });
  $("#nav").addEventListener("change", (e) => { if (e.target.dataset.tool === "lang") { $("#langSel").value = e.target.value; $("#langSel").dispatchEvent(new Event("change")); } });
    $("#searchBtn").addEventListener("click", openSearch);
    $("#langSel").addEventListener("change", (e) => {
      LANG = e.target.value;
      try { localStorage.setItem("yena-lang", LANG); } catch (err) {}
      mergeAll();
      renderShell();
      render(true);
    });
    const root = document.documentElement;
    let theme = null;
    try { theme = (location.search.match(/theme=(dark|light)/) || [])[1] || localStorage.getItem("yena-theme"); } catch (e) {}
    if (!theme) theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const applyTheme = (th) => {
    root.dataset.theme = th;
    $("#themeBtn").innerHTML = IC(th === "dark" ? "sun" : "moon");
    const tb = $("#nav [data-tool=theme]");
    if (tb) tb.innerHTML = `${IC(th === "dark" ? "sun" : "moon")}<span>${t(th === "dark" ? "淺色模式" : "深色模式")}</span>`;
  };
    applyTheme(theme);
    $("#themeBtn").addEventListener("click", () => {
      theme = root.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(theme);
      try { localStorage.setItem("yena-theme", theme); } catch (e) {}
    });
    const top = $("#toTop");
    addEventListener("scroll", () => top.classList.toggle("show", scrollY > 600), { passive: true });
    top.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  }

  /* ---------------- 啟動 ---------------- */
  async function loadAuto() {
    try {
      const r = await fetch(`data/auto.json?t=${Math.floor(Date.now() / 600000)}`, { cache: "no-cache" });
      if (r.ok) return await r.json();
    } catch (e) {}
    return {};
  }
  initShell();
  mergeAll();
  renderShell();
  addEventListener("hashchange", () => {
    const { d } = parseHash();
    if ($("#modal").classList.contains("open")) { stopAudio(); $("#modal").classList.remove("open"); $("#modal").innerHTML = ""; document.body.style.overflow = ""; }
    if ($("#lb").classList.contains("open")) { $("#lb").classList.remove("open"); document.body.style.overflow = ""; }
    render(!!d && parseHash().route === curRoute);
  });
  const autoP = loadAuto();
  Promise.race([autoP, new Promise((r) => setTimeout(() => r(null), 2500))]).then((first) => {
    if (first) { A = first; mergeAll(); renderShell(); }
    render(false);
    if (!first) autoP.then((a) => { if (a && a.updatedAt) { A = a; mergeAll(); renderShell(); if (!$("#modal").classList.contains("open") && !$("#lb").classList.contains("open")) render(true); } });
  });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
