/* YENA FANS 原創圖示（貼紙風：深色粗描邊＋粉紅／鴨鴨黃／淡紫／天藍）
   用法：YENA_IC("home") 會回傳 <svg class="ic"> */
(function () {
  const P = "#ff4f9a", Y = "#ffd23f", L = "#c7a6ff", S = "#8fd3ff", W = "#fff", B = "#ffd6e8", O = "#ff9a3c", K = "#2d1020";
  const heart = (x, y, s, f) => `<path d="M${x} ${y + 4.6 * s}s${-3.6 * s}-${2.2 * s}-${3.6 * s}-${4.6 * s}a${1.8 * s} ${1.8 * s} 0 0 1 ${3.6 * s}-.7 ${1.8 * s} ${1.8 * s} 0 0 1 ${3.6 * s}.7c0 ${2.4 * s}-${3.6 * s} ${4.6 * s}-${3.6 * s} ${4.6 * s}z" fill="${f}"/>`;
  const spark = (x, y, f) => `<path d="M${x} ${y - 3}l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="${f}" stroke-width="1.3"/>`;
  const I = {
    home: `<path d="M7 14.5V25a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V14.5" fill="${W}"/><path d="M4.2 15.2 16 5.2l11.8 10z" fill="${P}"/>${heart(16, 18.6, 1, P)}`,
    profile: `<circle cx="15" cy="16.5" r="10" fill="${Y}"/><path d="M22.6 16c2.6-.7 5.2.1 5.2 1.6s-2.6 2.3-5.2 1.6" fill="${O}"/><circle cx="17.6" cy="13.6" r="1.6" fill="${K}" stroke="none"/><ellipse cx="13.2" cy="19" rx="2.3" ry="1.4" fill="#ff8fbf" stroke="none"/><path d="M12.5 6.8c.4-2.2 2.6-3.3 4.4-2.3" fill="none"/>`,
    records: `<path d="M10 7H6.6a3.4 3.4 0 0 0 4 5.6M22 7h3.4a3.4 3.4 0 0 1-4 5.6" fill="none"/><path d="M10 5h12v6.5a6 6 0 0 1-12 0z" fill="${Y}"/><path d="M16 17.5v3.5"/><rect x="10" y="21" width="12" height="6" rx="2" fill="${P}"/>${spark(16, 10, W)}`,
    music: `<path d="M12 23.5V8.5l13-3.3v15" fill="none"/><path d="M12 11.6l13-3.2" fill="none"/><ellipse cx="8.8" cy="23.5" rx="3.6" ry="3" fill="${P}"/><ellipse cx="21.8" cy="20.2" rx="3.6" ry="3" fill="${L}"/>`,
    schedule: `<rect x="4.5" y="7" width="23" height="20.5" rx="4" fill="${W}"/><path d="M8.5 7h15a4 4 0 0 1 4 4v2.5h-23V11a4 4 0 0 1 4-4z" fill="${P}"/><path d="M11 4.5v5M21 4.5v5"/>${heart(16, 17.2, 1.05, P)}`,
    news: `<path d="M23 9h3.5v14.5a3 3 0 0 1-3 3" fill="${S}"/><path d="M5.5 6.5h17.5v17a3 3 0 0 0 3 3h-17a3.5 3.5 0 0 1-3.5-3.5z" fill="${W}"/><rect x="9" y="10.5" width="6.5" height="5.5" rx="1.5" fill="${B}"/><path d="M18.5 11h1.5M18.5 15h1.5M9 19.5h11M9 23h7.5"/>`,
    social: `<path d="M7 6.5h18a3.5 3.5 0 0 1 3.5 3.5v9.5a3.5 3.5 0 0 1-3.5 3.5H15l-5.5 4.5V23H7a3.5 3.5 0 0 1-3.5-3.5V10A3.5 3.5 0 0 1 7 6.5z" fill="${L}"/>${heart(16, 11, 1, W)}`,
    gallery: `<path d="M11 10.5l2-4h6l2 4" fill="${W}"/><rect x="3.5" y="10.5" width="25" height="16" rx="4.5" fill="${S}"/><circle cx="16" cy="18.5" r="5.2" fill="${W}"/><circle cx="16" cy="18.5" r="2.2" fill="${P}"/><circle cx="24" cy="14.3" r="1.2" fill="${Y}" stroke-width="1.4"/>`,
    report: `<rect x="3.5" y="9" width="25" height="17.5" rx="4" fill="${W}"/><path d="M4.5 11.5 16 19.5l11.5-8" fill="${B}"/>${heart(16, 4.5, 1.1, P)}`,
    goods: `<path d="M12 11.5V9.5a4 4 0 0 1 8 0v2" fill="none"/><path d="M6.5 11.5h19l-1.6 15.5H8.1z" fill="${P}"/>${spark(16, 19, Y)}`,
    events: `<path d="M15 27.5S3.5 20.8 3.5 12.8a5.8 5.8 0 0 1 11.5-1.9 5.8 5.8 0 0 1 11.5 1.9c0 8-11.5 14.7-11.5 14.7z" fill="${P}"/><path d="M8 12a3 3 0 0 1 2.6-2.6" fill="none" stroke="${W}" stroke-width="1.8"/>${spark(26.5, 5.5, Y)}`,
    guide: `<path d="M4.5 13v6.5H9l11.5 6.3V6.7L9 13z" fill="${Y}"/><path d="M9 19.5l2.2 6.8h3.4L13 20.6" fill="${W}"/><path d="M24.5 12.2a5 5 0 0 1 0 7.6M27 9.5a9 9 0 0 1 0 13" fill="none"/>`,
    fans: `<path d="M16 3.8l3.6 7.4 8.1 1.1-5.9 5.7 1.4 8.1L16 22.3l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.1z" fill="${Y}"/><circle cx="13.4" cy="15.2" r="1.2" fill="${K}" stroke="none"/><circle cx="18.6" cy="15.2" r="1.2" fill="${K}" stroke="none"/><path d="M14.6 18.3a2 2 0 0 0 2.8 0" fill="none" stroke-width="1.6"/>`,
    search: `<circle cx="13.5" cy="13.5" r="8.3" fill="${W}"/><path d="M19.6 19.6l6.6 6.6" stroke-width="4"/><path d="M19.6 19.6l6.6 6.6" stroke="${P}" stroke-width="1.6"/><path d="M9.5 12.5a4.2 4.2 0 0 1 3-3" fill="none" stroke="${S}" stroke-width="2"/>`,
    menu: `<rect x="4.5" y="4.5" width="10" height="10" rx="3.2" fill="${P}"/><rect x="17.5" y="4.5" width="10" height="10" rx="3.2" fill="${Y}"/><rect x="4.5" y="17.5" width="10" height="10" rx="3.2" fill="${S}"/><rect x="17.5" y="17.5" width="10" height="10" rx="3.2" fill="${L}"/>`,
    moon: `<path d="M20.5 4.5A11.5 11.5 0 1 0 27.8 21 9.3 9.3 0 0 1 20.5 4.5z" fill="${Y}"/>${spark(25, 8, L)}`,
    sun: `<circle cx="16" cy="16" r="6.3" fill="${Y}"/><path d="M16 3.5v3.3M16 25.2v3.3M3.5 16h3.3M25.2 16h3.3M7.2 7.2l2.3 2.3M22.5 22.5l2.3 2.3M7.2 24.8l2.3-2.3M22.5 9.5l2.3-2.3"/>`,
    globe: `<circle cx="16" cy="16" r="11.5" fill="${S}"/><path d="M4.5 16h23M16 4.5c-4.2 4-4.2 19 0 23M16 4.5c4.2 4 4.2 19 0 23" fill="none"/>`,
    heart: `<path d="M16 27.5S4.5 20.8 4.5 12.8a5.8 5.8 0 0 1 11.5-1.9 5.8 5.8 0 0 1 11.5 1.9c0 8-11.5 14.7-11.5 14.7z" fill="${P}"/><path d="M9 12a3 3 0 0 1 2.6-2.6" fill="none" stroke="${W}" stroke-width="1.8"/>`,
    star: `<path d="M16 3.8l3.6 7.4 8.1 1.1-5.9 5.7 1.4 8.1L16 22.3l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.1z" fill="${Y}"/>`,
    sparkle: `<path d="M13 4l2.2 6.3L21.5 12.5l-6.3 2.2L13 21l-2.2-6.3-6.3-2.2 6.3-2.2z" fill="${Y}"/><path d="M23.5 17l1.2 3.3 3.3 1.2-3.3 1.2-1.2 3.3-1.2-3.3-3.3-1.2 3.3-1.2z" fill="${L}" stroke-width="1.6"/>`,
    disc: `<circle cx="16" cy="16" r="11.5" fill="${L}"/><circle cx="16" cy="16" r="3.6" fill="${W}"/><path d="M9.5 12a7.5 7.5 0 0 1 4-3.6" fill="none" stroke="${W}" stroke-width="1.8"/>`,
    headphones: `<path d="M6.5 19v-3a9.5 9.5 0 0 1 19 0v3" fill="none"/><rect x="4" y="17" width="6.5" height="10" rx="3.2" fill="${P}"/><rect x="21.5" y="17" width="6.5" height="10" rx="3.2" fill="${P}"/>`,
    cake: `<rect x="5" y="15" width="22" height="12" rx="3" fill="${B}"/><path d="M5 19c2 1.8 3.7 1.8 5.5 0s3.7-1.8 5.5 0 3.7 1.8 5.5 0 3.7-1.8 5.5 0v-1a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3z" fill="${W}"/><rect x="14.5" y="8.5" width="3" height="6.5" rx="1" fill="${Y}"/><path d="M16 3.8c1.6 1.6 1.6 3.2 0 3.6-1.6-.4-1.6-2 0-3.6z" fill="${O}" stroke-width="1.6"/>`,
    party: `<path d="M5 27.5l5.5-15.5 10 10z" fill="${Y}"/><path d="M8.2 21.5l3.5 3.5M9.8 16.6l6 6" stroke="${P}" stroke-width="1.8"/><path d="M17 5.5c1.6 2 .4 3.6 2 5.6M25.5 13c-2-1.5-3.6-.3-5.6-1.8" fill="none"/><circle cx="23.5" cy="6.5" r="1.6" fill="${P}" stroke-width="1.4"/><circle cx="27" cy="18" r="1.4" fill="${L}" stroke-width="1.4"/><circle cx="13" cy="5" r="1.3" fill="${S}" stroke-width="1.4"/>`,
    pin: `<path d="M16 28.5s-8.5-8.6-8.5-14.5a8.5 8.5 0 0 1 17 0c0 5.9-8.5 14.5-8.5 14.5z" fill="${P}"/><circle cx="16" cy="14" r="3.2" fill="${W}"/>`,
    box: `<path d="M4.5 11l11.5-5 11.5 5v12.5L16 28.5 4.5 23.5z" fill="#f6c88d"/><path d="M4.5 11L16 16l11.5-5M16 16v12.5" fill="none"/><path d="M10 8.6l11.5 5v4" fill="none" stroke="${P}" stroke-width="2.4"/>`,
    flower: `<circle cx="16" cy="9" r="4.5" fill="${P}"/><circle cx="22.7" cy="13.9" r="4.5" fill="${P}"/><circle cx="20.1" cy="21.8" r="4.5" fill="${P}"/><circle cx="11.9" cy="21.8" r="4.5" fill="${P}"/><circle cx="9.3" cy="13.9" r="4.5" fill="${P}"/><circle cx="16" cy="16" r="3.8" fill="${Y}"/>`,
    gift: `<rect x="5.5" y="14" width="21" height="13.5" rx="2.5" fill="${P}"/><rect x="4" y="10" width="24" height="5" rx="1.8" fill="${L}"/><path d="M16 10v17.5" stroke="${Y}" stroke-width="3.4"/><path d="M16 10c-2.5-5.5-8-4.5-6.5-1.5S16 10 16 10zm0 0c2.5-5.5 8-4.5 6.5-1.5S16 10 16 10z" fill="${Y}"/>`,
    eye: `<path d="M3 16s5-8.5 13-8.5S29 16 29 16s-5 8.5-13 8.5S3 16 3 16z" fill="${W}"/><circle cx="16" cy="16" r="4.6" fill="${S}"/><circle cx="16" cy="16" r="2" fill="${K}" stroke="none"/>`,
    pencil: `<path d="M6.5 25.5l1.6-6L20.6 7a2.9 2.9 0 0 1 4.1 4.1L12.5 23.9z" fill="${Y}"/><path d="M18.6 9l4.1 4.1" fill="none"/><path d="M6.5 25.5l1.6-6 4.4 4.4z" fill="${B}"/><path d="M20.6 7a2.9 2.9 0 0 1 4.1 4.1l-1.3 1.3-4.1-4.1z" fill="${P}"/>`,
    cherry: `<path d="M11 18c1-6 5-10.5 10.5-12.5M21.5 18.5c-1.2-5-.6-9.5 0-13" fill="none"/><path d="M21.5 5.5c2.5-2 6-1.5 7 0-2 2.2-5 2.2-7 0z" fill="#7ed68a" stroke-width="1.8"/><circle cx="10" cy="22.5" r="5.2" fill="${P}"/><circle cx="21.8" cy="23" r="5.2" fill="${P}"/><path d="M7.6 21a2.4 2.4 0 0 1 1.6-1.6M19.4 21.5a2.4 2.4 0 0 1 1.6-1.6" fill="none" stroke="${W}" stroke-width="1.6"/>`,
    link: `<path d="M14 11.5l2.4-2.4a5 5 0 0 1 7 7L21 18.5" fill="none"/><path d="M18 20.5l-2.4 2.4a5 5 0 0 1-7-7L11 13.5" fill="none"/><path d="M13 19l6-6" stroke="${P}" stroke-width="2.6"/>`,
    download: `<path d="M5 19.5v4a3.5 3.5 0 0 0 3.5 3.5h15a3.5 3.5 0 0 0 3.5-3.5v-4" fill="none"/><path d="M13 4.5h6v8.5h4.5L16 20.5 8.5 13H13z" fill="${P}"/>`,
    share: `<path d="M5 19.5v4a3.5 3.5 0 0 0 3.5 3.5h15a3.5 3.5 0 0 0 3.5-3.5v-4" fill="none"/><path d="M13 20.5h6V12h4.5L16 4.5 8.5 12H13z" fill="${S}"/>`,
    clock: `<circle cx="16" cy="16.5" r="11" fill="${W}"/><path d="M16 10.5v6l4 2.5" fill="none" stroke="${P}" stroke-width="2.4"/><path d="M6.5 6.5l3 -2M25.5 6.5l-3-2" fill="none"/>`,
    chart: `<path d="M4.5 27.5h23" fill="none"/><rect x="6.5" y="17" width="5" height="10.5" rx="1.5" fill="${S}"/><rect x="13.5" y="11" width="5" height="16.5" rx="1.5" fill="${Y}"/><rect x="20.5" y="5" width="5" height="22.5" rx="1.5" fill="${P}"/>`,
    check: `<circle cx="16" cy="16" r="11.5" fill="#9be3a8"/><path d="M10.5 16.5l4 4 7-8.5" fill="none" stroke-width="2.8"/>`,
    cross: `<circle cx="16" cy="16" r="11.5" fill="${P}"/><path d="M11.5 11.5l9 9M20.5 11.5l-9 9" fill="none" stroke="${W}" stroke-width="3"/>`,
    vote: `<rect x="10" y="4.5" width="12" height="13" rx="1.5" fill="${W}"/><path d="M13 11l2.2 2.2 4-4.4" fill="none" stroke="${P}" stroke-width="2.2"/><rect x="4.5" y="15.5" width="23" height="12" rx="2.5" fill="${L}"/><path d="M9 19.5h14" fill="none"/>`,
    book: `<path d="M16 9.5c-3-2.5-7-3-11-2v18c4-1 8-.5 11 2 3-2.5 7-3 11-2v-18c-4-1-8-.5-11 2z" fill="${W}"/><path d="M16 9.5v18" fill="none"/><path d="M8 12.5c1.8-.3 3.6 0 5 .7M8 16.5c1.8-.3 3.6 0 5 .7" fill="none" stroke="${P}" stroke-width="1.8"/>`,
    phone: `<rect x="8.5" y="3.5" width="15" height="25" rx="3.8" fill="${S}"/><rect x="11" y="7" width="10" height="15.5" rx="1.5" fill="${W}"/>${heart(16, 11.6, .9, P)}<path d="M14.5 25.3h3" fill="none"/>`,
    cup: `<path d="M6 12h16v7.5a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z" fill="${B}"/><path d="M22 14.5h1.8a3 3 0 0 1 0 6H21.6" fill="none"/>${heart(14, 15.4, .8, P)}<path d="M11 4.5c-1 1.3 1 2.2 0 3.5M16 4.5c-1 1.3 1 2.2 0 3.5" fill="none" stroke-width="1.8"/>`,
    train: `<rect x="7" y="4.5" width="18" height="19" rx="5" fill="${S}"/><rect x="10" y="8" width="12" height="6" rx="1.5" fill="${W}"/><circle cx="11.5" cy="18.5" r="1.4" fill="${Y}" stroke-width="1.4"/><circle cx="20.5" cy="18.5" r="1.4" fill="${Y}" stroke-width="1.4"/><path d="M10.5 23.5l-3 4M21.5 23.5l3 4" fill="none"/>`,
    butterfly: `<path d="M16 15C12 6 4 5.5 4.5 11s5 6.5 11.5 4z" fill="${L}"/><path d="M16 15c4-9 12-9.5 11.5-4S21 17.5 16 15z" fill="${L}"/><path d="M16 15.5c-4 1-9.5 3-8 8s6.5 0 8-8zm0 0c4 1 9.5 3 8 8s-6.5 0-8-8z" fill="${P}"/><path d="M16 9v14M14 6.5l2 2.5 2-2.5" fill="none"/>`,
    play: `<path d="M9 9.5h14a6.5 6.5 0 0 1 6.3 8.2l-1.4 5.6a3.5 3.5 0 0 1-6 1.5L19.5 22h-7l-2.4 2.8a3.5 3.5 0 0 1-6-1.5l-1.4-5.6A6.5 6.5 0 0 1 9 9.5z" fill="${L}"/><path d="M10.5 13.5v5M8 16h5" fill="none" stroke-width="2.4"/><circle cx="20.5" cy="14.5" r="1.7" fill="${P}" stroke-width="1.4"/><circle cx="23.8" cy="17.8" r="1.7" fill="${Y}" stroke-width="1.4"/>`,
    lock: `<rect x="6.5" y="14" width="19" height="14" rx="3.5" fill="${Y}"/><path d="M10.5 14v-3.5a5.5 5.5 0 0 1 11 0V14" fill="none"/><circle cx="16" cy="20.5" r="2" fill="${K}" stroke="none"/>`,
  };
  const SVG = (k, v) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><g fill="none" stroke="${K}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${v}</g></svg>`;
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">${Object.entries(I).map(([k, v]) =>
    `<symbol id="i-${k}" viewBox="0 0 32 32"><g fill="none" stroke="${K}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${v}</g></symbol>`).join("")}</svg>`;
  // CSS 也能用：background: var(--ic-profile)
  for (const [k, v] of Object.entries(I)) document.documentElement.style.setProperty(`--ic-${k}`, `url("data:image/svg+xml,${encodeURIComponent(SVG(k, v))}")`);
  window.YENA_IC = (name, cls = "") => `<svg class="ic${cls ? " " + cls : ""}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  /* 把畫面上的 emoji 自動換成同風格圖示（新加入的內容也會換） */
  const MAP = {
    "🎵": "music", "🎶": "music", "🎧": "headphones", "💿": "disc", "📀": "disc",
    "💛": "heart", "💖": "heart", "💜": "heart", "❤": "heart", "💗": "heart", "💘": "heart", "💕": "heart", "🩷": "heart",
    "🐥": "profile", "🐤": "profile", "🎂": "cake", "🎉": "party", "🎊": "party", "🎈": "party",
    "📅": "schedule", "📆": "schedule", "🗓": "schedule", "🌐": "globe", "🏆": "records", "🥇": "records", "👑": "records",
    "📰": "news", "📍": "pin", "🗺": "pin", "📦": "box", "✨": "sparkle", "⭐": "star", "🌟": "star",
    "🌹": "flower", "🌸": "flower", "💐": "flower", "🎁": "gift", "👀": "eye", "✍": "pencil", "📝": "pencil",
    "🍒": "cherry", "📸": "gallery", "📷": "gallery", "🔍": "search", "🔎": "search", "🔗": "link",
    "📥": "download", "⬇": "download", "📤": "share", "⏰": "clock", "🕒": "clock", "⏳": "clock",
    "🛍": "goods", "🛒": "goods", "📈": "chart", "📊": "chart", "💬": "social", "✔": "check", "✅": "check", "⭕": "check",
    "❌": "cross", "🚫": "cross", "📣": "guide", "📢": "guide", "🗳": "vote", "🎓": "fans", "📖": "book", "📚": "book",
    "📲": "phone", "📱": "phone", "🙋": "fans", "🏠": "home", "🎮": "play", "🔒": "lock", "🏨": "home", "🌙": "moon", "☕": "cup", "🚇": "train", "🚂": "train", "🚌": "train", "🦋": "butterfly", "🎸": "music", "🎤": "music", "🩵": "heart", "♥": "heart", "☀": "sun", "▶": "play",
  };
  delete MAP["▶"];
  const keys = Object.keys(MAP).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const RE = new RegExp(`(${keys.join("|")})\\uFE0F?`, "gu");
  const HAS = new RegExp(`(${keys.join("|")})`, "u");
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|TITLE|svg|use|INPUT)$/;
  function emojify(root) {
    if (!root) return;
    if (root.nodeType === 3) { swap(root); return; }
    if (root.nodeType !== 1 || SKIP.test(root.nodeName) || root.closest && root.closest("svg,select,textarea,[data-noemo]")) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (HAS.test(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const list = [];
    for (let n; (n = w.nextNode());) list.push(n);
    list.forEach(swap);
  }
  function swap(node) {
    const p = node.parentNode;
    if (!p || !HAS.test(node.data) || SKIP.test(p.nodeName) || (p.closest && p.closest("svg,select,textarea,[data-noemo]"))) return;
    const frag = document.createDocumentFragment();
    let last = 0;
    node.data.replace(RE, (m, e, i) => {
      if (i > last) frag.appendChild(document.createTextNode(node.data.slice(last, i)));
      const s = document.createElement("span");
      s.className = "emo";
      s.innerHTML = window.YENA_IC(MAP[e]);
      frag.appendChild(s);
      last = i + m.length;
      return m;
    });
    if (last < node.data.length) frag.appendChild(document.createTextNode(node.data.slice(last)));
    p.replaceChild(frag, node);
  }
  window.YENA_EMOJIFY = emojify;
  const start = () => {
    document.body.insertAdjacentHTML("afterbegin", sprite);
    emojify(document.body);
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === "characterData") swap(m.target); else m.addedNodes.forEach(emojify); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
