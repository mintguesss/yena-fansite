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
    goods: `<path d="M12 11.5V9.5a4 4 0 0 1 8 0v2" fill="none"/><path d="M6.5 11.5h19l-1.6 15.5H8.1z" fill="${P}"/>${spark(16, 19, Y)}`,
    events: `<path d="M15 27.5S3.5 20.8 3.5 12.8a5.8 5.8 0 0 1 11.5-1.9 5.8 5.8 0 0 1 11.5 1.9c0 8-11.5 14.7-11.5 14.7z" fill="${P}"/><path d="M8 12a3 3 0 0 1 2.6-2.6" fill="none" stroke="${W}" stroke-width="1.8"/>${spark(26.5, 5.5, Y)}`,
    guide: `<path d="M4.5 13v6.5H9l11.5 6.3V6.7L9 13z" fill="${Y}"/><path d="M9 19.5l2.2 6.8h3.4L13 20.6" fill="${W}"/><path d="M24.5 12.2a5 5 0 0 1 0 7.6M27 9.5a9 9 0 0 1 0 13" fill="none"/>`,
    fans: `<path d="M16 3.8l3.6 7.4 8.1 1.1-5.9 5.7 1.4 8.1L16 22.3l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.1z" fill="${Y}"/><circle cx="13.4" cy="15.2" r="1.2" fill="${K}" stroke="none"/><circle cx="18.6" cy="15.2" r="1.2" fill="${K}" stroke="none"/><path d="M14.6 18.3a2 2 0 0 0 2.8 0" fill="none" stroke-width="1.6"/>`,
    search: `<circle cx="13.5" cy="13.5" r="8.3" fill="${W}"/><path d="M19.6 19.6l6.6 6.6" stroke-width="4"/><path d="M19.6 19.6l6.6 6.6" stroke="${P}" stroke-width="1.6"/><path d="M9.5 12.5a4.2 4.2 0 0 1 3-3" fill="none" stroke="${S}" stroke-width="2"/>`,
    menu: `<rect x="4.5" y="4.5" width="10" height="10" rx="3.2" fill="${P}"/><rect x="17.5" y="4.5" width="10" height="10" rx="3.2" fill="${Y}"/><rect x="4.5" y="17.5" width="10" height="10" rx="3.2" fill="${S}"/><rect x="17.5" y="17.5" width="10" height="10" rx="3.2" fill="${L}"/>`,
    moon: `<path d="M20.5 4.5A11.5 11.5 0 1 0 27.8 21 9.3 9.3 0 0 1 20.5 4.5z" fill="${Y}"/>${spark(25, 8, L)}`,
    sun: `<circle cx="16" cy="16" r="6.3" fill="${Y}"/><path d="M16 3.5v3.3M16 25.2v3.3M3.5 16h3.3M25.2 16h3.3M7.2 7.2l2.3 2.3M22.5 22.5l2.3 2.3M7.2 24.8l2.3-2.3M22.5 9.5l2.3-2.3"/>`,
    globe: `<circle cx="16" cy="16" r="11.5" fill="${S}"/><path d="M4.5 16h23M16 4.5c-4.2 4-4.2 19 0 23M16 4.5c4.2 4 4.2 19 0 23" fill="none"/>`,
  };
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">${Object.entries(I).map(([k, v]) =>
    `<symbol id="i-${k}" viewBox="0 0 32 32"><g fill="none" stroke="${K}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${v}</g></symbol>`).join("")}</svg>`;
  const inject = () => document.body.insertAdjacentHTML("afterbegin", sprite);
  if (document.body) inject(); else document.addEventListener("DOMContentLoaded", inject);
  window.YENA_IC = (name, cls = "") => `<svg class="ic${cls ? " " + cls : ""}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
})();
