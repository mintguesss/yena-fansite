/* 小鴨遊樂場：每日簽到（集章解鎖小鴨衣服與桌布）、小鴨衣櫥、應援棒、照片拼圖、彩蛋提示。
   資料只存在訪客自己的瀏覽器（localStorage）。 */
(function () {
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const lang = () => (document.documentElement.lang || "zh").slice(0, 2);
  const L = (zh, en, ko) => ({ en, ko }[lang()] || zh);
  const IC = (n) => (window.YENA_IC ? window.YENA_IC(n) : "");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = (s, r = document) => r.querySelector(s);
  const DUCK = () => window.YENA_DUCK;
  const say = (row) => DUCK() && DUCK().speak(row);

  /* ---------- 每日簽到 ---------- */
  const KEY_ST = "yena-stamps";
  const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const stamps = () => { try { return JSON.parse(store.get(KEY_ST) || "[]"); } catch (e) { return []; } };
  const stamped = () => stamps().includes(ymd());
  function streak() {
    const s = new Set(stamps());
    const d = new Date();
    if (!s.has(ymd(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (s.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  const REWARDS = [
    { n: 1, kind: "outfit", id: "bow" },
    { n: 3, kind: "outfit", id: "cherry" },
    { n: 5, kind: "wall", id: "check" },
    { n: 7, kind: "outfit", id: "cat" },
    { n: 10, kind: "wall", id: "cherry" },
    { n: 14, kind: "outfit", id: "crown" },
    { n: 21, kind: "wall", id: "night" },
    { n: 30, kind: "outfit", id: "shades" },
  ];
  const WALLS = { check: ["粉紅格紋", "Pink check", "핑크 체크"], cherry: ["櫻桃小鴨", "Cherry duck", "체리 오리"], night: ["星空皇冠", "Starry crown", "별밤 왕관"] };
  const outfitName = (id) => { const o = DUCK() && DUCK().outfits[id]; return o ? L(o.zh, o.en, o.ko) : id; };
  const rewardName = (r) => (r.kind === "outfit" ? L("小鴨衣服：", "Duck outfit: ", "오리 옷: ") + outfitName(r.id) : L("桌布：", "Wallpaper: ", "배경화면: ") + L(...WALLS[r.id]));

  function stampHtml() {
    const n = stamps().length, st = streak(), done = stamped();
    const next = REWARDS.find((r) => r.n > n);
    const cells = Math.max(30, Math.ceil((n + 1) / 10) * 10);
    return `<div class="stamp-top">
        <div><b class="stamp-num">${n}</b> ${L("個章", "stamps", "개")}<span class="note"> · ${L("連續", "Streak", "연속")} ${st} ${L("天", "days", "일")}</span></div>
        <button class="btn ${done ? "ghost" : "yellow"}" data-fun="stamp"${done ? " disabled" : ""}>${done ? L("今天已蓋章", "Stamped today", "오늘 도장 완료") : L("蓋今天的章", "Stamp today", "오늘 도장 찍기")}</button>
      </div>
      <div class="stamp-grid">${Array.from({ length: cells }, (_, i) => {
        const r = REWARDS.find((x) => x.n === i + 1);
        return `<span class="stamp${i < n ? " on" : ""}${r ? " gift" : ""}" title="${r ? esc(rewardName(r)) : ""}">${i < n ? `<svg viewBox="0 0 200 200" aria-hidden="true"><use href="#duck"/></svg>` : r ? IC("gift") : i + 1}</span>`;
      }).join("")}</div>
      <p class="note" style="margin:10px 0 0">${next ? L(`再集 ${next.n - n} 個章解鎖「${rewardName(next)}」`, `${next.n - n} more to unlock "${rewardName(next)}"`, `${next.n - n}개 더 모으면 「${rewardName(next)}」 해금`) : L("全部獎勵都解鎖了！你是最強지구미", "Everything unlocked!", "모두 해금!")}</p>`;
  }
  function doStamp() {
    if (stamped()) return;
    const s = stamps(); s.push(ymd()); store.set(KEY_ST, JSON.stringify(s));
    const got = REWARDS.find((r) => r.n === s.length);
    refresh();
    if (DUCK()) {
      DUCK().rain(["heart", "star"]);
      if (got) DUCK().pop("dance", [`선물이야! ${rewardName(got)}`, `送你禮物！${rewardName(got)}`, `A gift for you! ${rewardName(got)}`]);
      else say(["출석 체크 완료! 내일도 와요~", "簽到完成！明天也要來喔～", "Checked in! Come back tomorrow~"]);
    }
  }

  /* ---------- 小鴨衣櫥 ---------- */
  function wardrobeHtml() {
    const D = DUCK();
    if (!D) return "";
    const n = stamps().length, cur = D.outfit(), sea = D.season();
    return `<div class="wardrobe">${Object.entries(D.outfits).map(([id, o]) => {
      const seasonal = o.need < 0, lock = seasonal ? sea !== id : n < o.need;
      const label = L(o.zh, o.en, o.ko);
      const hint = seasonal ? (id === "party" ? L("9/29 限定", "9/29 only", "9/29 한정") : L("聖誕節限定", "Christmas only", "크리스마스 한정")) : lock ? L(`${o.need} 個章解鎖`, `${o.need} stamps`, `도장 ${o.need}개`) : "";
      return `<button class="outfit${cur === id ? " on" : ""}${lock ? " locked" : ""}" data-fun="outfit" data-id="${id}"${lock ? " disabled" : ""}>
        <span class="outfit-duck">${D.svg(id)}${lock ? `<i class="outfit-lock">${IC("lock")}</i>` : ""}</span><b>${esc(label)}</b>${hint ? `<small>${esc(hint)}</small>` : ""}</button>`;
    }).join("")}</div>${sea ? `<p class="note">${L("今天是特別的日子，小鴨自動換上限定裝扮！", "Special day — the duck wears a limited outfit today!", "오늘은 특별한 날이라 한정 의상을 입었어요!")}</p>` : ""}`;
  }

  /* ---------- 桌布（原創圖：格紋、櫻桃、星空＋小鴨） ---------- */
  const cssIcon = (n) => { const v = getComputedStyle(document.documentElement).getPropertyValue(`--ic-${n}`).trim(); const m = v.match(/^url\("(.*)"\)$/); return m ? m[1] : ""; };
  const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function duckDataUrl(outfit) {
    const sym = document.getElementById("duck");
    const acc = (DUCK() && DUCK().outfits[outfit] && DUCK().outfits[outfit].svg) || "";
    return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -40 200 240">${sym ? sym.innerHTML : ""}${acc}</svg>`);
  }
  async function wallpaper(id, wide) {
    const W = wide ? 2560 : 1170, H = wide ? 1440 : 2532;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    try { await document.fonts.load("200px 'Bagel Fat One'"); } catch (e) {}
    const night = id === "night";
    if (id === "check") {
      const s = Math.round(Math.min(W, H) / 9);
      for (let yy = 0; yy < H; yy += s) for (let xx = 0; xx < W; xx += s) { g.fillStyle = ((xx + yy) / s) % 2 ? "#ffb3d1" : "#ff8fbf"; g.fillRect(xx, yy, s, s); }
    } else if (id === "cherry") {
      g.fillStyle = "#fff0f6"; g.fillRect(0, 0, W, H);
    } else {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#2a1340"); gr.addColorStop(1, "#7a3b8f"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    const deco = id === "cherry" ? ["cherry", "heart"] : night ? ["sparkle", "star"] : ["heart", "sparkle"];
    const imgs = await Promise.all(deco.map((n) => loadImg(cssIcon(n)).catch(() => null)));
    const rnd = (k) => { const v = Math.sin(k * 99.7) * 10000; return v - Math.floor(v); };
    for (let i = 0; i < 46; i++) {
      const im = imgs[i % imgs.length]; if (!im) continue;
      const sz = Math.min(W, H) * (0.05 + rnd(i) * 0.06);
      g.globalAlpha = night ? 0.9 : 0.75;
      g.drawImage(im, rnd(i + 3) * W - sz / 2, rnd(i + 7) * H - sz / 2, sz, sz);
    }
    g.globalAlpha = 1;
    const duck = await loadImg(duckDataUrl(id === "cherry" ? "cherry" : night ? "crown" : "bow")).catch(() => null);
    const ds = Math.min(W, H) * (wide ? 0.42 : 0.62);
    if (duck) g.drawImage(duck, W / 2 - ds / 2, H * (wide ? 0.12 : 0.3), ds, ds * 1.2);
    const fs = Math.min(W, H) * (wide ? 0.2 : 0.26);
    g.font = `${fs}px 'Bagel Fat One', sans-serif`; g.textAlign = "center"; g.lineJoin = "round";
    const ty = wide ? H * 0.82 : H * 0.76;
    g.lineWidth = fs * 0.1; g.strokeStyle = "#2d1020"; g.fillStyle = night ? "#ffd23f" : "#fff";
    g.strokeText("YENA", W / 2, ty); g.fillText("YENA", W / 2, ty);
    g.font = `800 ${fs * 0.22}px 'Noto Sans KR', sans-serif`; g.fillStyle = night ? "#fff" : "#2d1020";
    g.fillText("지구미 ♥ 최예나", W / 2, ty + fs * 0.42);
    c.toBlob((b) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = `yena-${id}-${wide ? "desktop" : "phone"}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, "image/png");
  }
  function wallHtml() {
    const n = stamps().length;
    return `<div class="walls">${REWARDS.filter((r) => r.kind === "wall").map((r) => {
      const lock = n < r.n;
      return `<div class="wall wall-${r.id}${lock ? " locked" : ""}"><div class="wall-prev">${lock ? IC("lock") : `<svg viewBox="0 0 200 200" aria-hidden="true"><use href="#duck"/></svg>`}</div><b>${esc(L(...WALLS[r.id]))}</b>
        ${lock ? `<small>${L(`${r.n} 個章解鎖`, `${r.n} stamps`, `도장 ${r.n}개`)}</small>` : `<span class="wall-btns"><button class="btn ghost sm" data-fun="wall" data-id="${r.id}">${IC("phone")} ${L("手機", "Phone", "폰")}</button><button class="btn ghost sm" data-fun="wall" data-id="${r.id}" data-wide="1">${IC("download")} ${L("電腦", "Desktop", "PC")}</button></span>`}</div>`;
    }).join("")}</div>`;
  }

  /* ---------- 應援棒 ---------- */
  const LS_COLORS = ["#ff4f9a", "#ffd23f", "#c7a6ff", "#8fd3ff", "#ffffff"];
  const KEY_LS = "yena-ls-text";
  let ls = null, wake = null;
  function lightstick() {
    if (ls) return;
    ls = document.createElement("div");
    ls.className = "ls-overlay";
    ls.dataset.mode = "steady";
    ls.style.setProperty("--c", LS_COLORS[0]);
    const txt = store.get(KEY_LS) || "YENA ♥ 지구미";
    ls.innerHTML = `<button class="ls-close" data-ls="close" aria-label="${L("關閉", "Close", "닫기")}">✕</button>
      <div class="ls-marquee"><span>${esc(txt)}　${esc(txt)}　${esc(txt)}　</span></div>
      <div class="ls-stage" data-ls="tap"><div class="ls-glow"></div>
        <svg class="ls-stick" viewBox="0 0 200 420" aria-hidden="true">
          <rect x="84" y="200" width="32" height="200" rx="16" fill="#fff" stroke="#2d1020" stroke-width="6"/>
          <rect x="84" y="250" width="32" height="18" fill="#ff4f9a"/><circle cx="100" cy="330" r="9" fill="#ffd23f" stroke="#2d1020" stroke-width="4"/>
          <path class="ls-head" d="M100 210S14 158 14 92a46 46 0 0 1 86-22 46 46 0 0 1 86 22c0 66-86 118-86 118z" stroke="#2d1020" stroke-width="7"/>
          <g transform="translate(60 62) scale(.4)" opacity=".9"><use href="#duck"/></g>
        </svg></div>
      <div class="ls-bar">
        <div class="ls-colors">${LS_COLORS.map((c, i) => `<button data-ls="color" data-c="${c}" style="background:${c}" aria-label="color ${i + 1}"></button>`).join("")}<button data-ls="color" data-c="rainbow" class="rb" aria-label="rainbow"></button></div>
        <div class="ls-modes">${[["steady", L("常亮", "Steady", "켜짐")], ["blink", L("閃爍", "Blink", "깜빡")], ["pulse", L("呼吸", "Pulse", "숨쉬기")], ["wave", L("揮動", "Wave", "흔들기")]].map(([k, v], i) => `<button data-ls="mode" data-m="${k}" class="${i ? "" : "on"}">${v}</button>`).join("")}</div>
        <label class="ls-text">${IC("pencil")}<input data-ls="text" value="${esc(txt)}" maxlength="30" aria-label="${L("應援文字", "Cheer text", "응원 문구")}"></label>
        <p class="ls-tip">${L("搖一搖手機會閃光～ 點畫面也可以", "Shake your phone or tap to flash", "폰을 흔들거나 화면을 눌러 반짝!")}</p>
      </div>`;
    document.body.appendChild(ls);
    document.body.style.overflow = "hidden";
    try { ls.requestFullscreen && ls.requestFullscreen().catch(() => {}); } catch (e) {}
    try { navigator.wakeLock && navigator.wakeLock.request("screen").then((w) => (wake = w)).catch(() => {}); } catch (e) {}
    try { if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => {}); } catch (e) {}
    addEventListener("devicemotion", onShake);
  }
  let lastFlash = 0;
  function flash() { if (!ls) return; const n = Date.now(); if (n - lastFlash < 180) return; lastFlash = n; ls.classList.remove("flash"); void ls.offsetWidth; ls.classList.add("flash"); }
  function onShake(e) { const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return; if (Math.hypot(a.x || 0, a.y || 0, a.z || 0) > 22) flash(); }
  function closeLs() {
    if (!ls) return;
    removeEventListener("devicemotion", onShake);
    try { document.fullscreenElement && document.exitFullscreen(); } catch (e) {}
    try { wake && wake.release(); } catch (e) {}
    ls.remove(); ls = null; wake = null;
    document.body.style.overflow = "";
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ls]");
    if (!b || !ls) return;
    const k = b.dataset.ls;
    if (k === "close") closeLs();
    if (k === "tap") flash();
    if (k === "color") { ls.classList.toggle("rainbow", b.dataset.c === "rainbow"); if (b.dataset.c !== "rainbow") ls.style.setProperty("--c", b.dataset.c); }
    if (k === "mode") { ls.dataset.mode = b.dataset.m; ls.querySelectorAll("[data-ls=mode]").forEach((x) => x.classList.toggle("on", x === b)); }
  });
  document.addEventListener("input", (e) => {
    if (!ls || e.target.dataset.ls !== "text") return;
    const v = e.target.value || "YENA";
    store.set(KEY_LS, v);
    ls.querySelector(".ls-marquee span").textContent = `${v}　${v}　${v}　`;
  });
  document.addEventListener("keydown", (e) => { if (ls && e.key === "Escape") closeLs(); });

  /* ---------- 照片拼圖（3×3 滑塊） ---------- */
  let pz = { photos: [], img: "", order: [], moves: 0, won: false };
  const solved = () => pz.order.every((v, i) => v === i);
  function newPuzzle(pickNew) {
    if (pickNew || !pz.img) { const p = pz.photos[Math.floor(Math.random() * pz.photos.length)]; pz.img = p ? p.u || p.th : ""; }
    pz.order = [...Array(9).keys()];
    let blank = 8, prev = -1;
    for (let i = 0; i < 160; i++) {
      const nb = [blank - 3, blank + 3, blank % 3 ? blank - 1 : -1, blank % 3 < 2 ? blank + 1 : -1].filter((v) => v >= 0 && v < 9 && v !== prev);
      const t = nb[Math.floor(Math.random() * nb.length)];
      [pz.order[blank], pz.order[t]] = [pz.order[t], pz.order[blank]];
      prev = blank; blank = t;
    }
    if (solved()) return newPuzzle(false);
    pz.moves = 0; pz.won = false;
    drawPuzzle();
  }
  function drawPuzzle() {
    const b = $("[data-puzzle]");
    if (!b) return;
    b.classList.toggle("won", pz.won);
    b.innerHTML = pz.order.map((v, i) => v === 8 && !pz.won ? `<span class="pz-tile blank"></span>`
      : `<button class="pz-tile" data-fun="tile" data-i="${i}" style="background-image:url('${esc(pz.img)}');background-position:${(v % 3) * 50}% ${Math.floor(v / 3) * 50}%" aria-label="${v + 1}"></button>`).join("");
    const m = $("[data-pz-moves]"); if (m) m.textContent = pz.moves;
  }
  function moveTile(i) {
    if (pz.won) return;
    const blank = pz.order.indexOf(8);
    const ok = (Math.abs(i - blank) === 3) || (Math.abs(i - blank) === 1 && Math.floor(i / 3) === Math.floor(blank / 3));
    if (!ok) return;
    [pz.order[blank], pz.order[i]] = [pz.order[i], pz.order[blank]];
    pz.moves++;
    if (solved()) {
      pz.won = true;
      if (DUCK()) { DUCK().rain(["heart", "star", "sparkle"]); DUCK().pop("dance", [`${pz.moves}번 만에 완성! 대단해~`, `${pz.moves} 步完成！好厲害～`, `Solved in ${pz.moves} moves! Amazing~`]); }
    }
    drawPuzzle();
  }

  /* ---------- 頁面 ---------- */
  const EGGS = [
    ["長按小鴨 5 秒可以把牠抓起來，丟到左上角牠就會乖乖待著，點一下再出發", "Hold the duck for 5 s to pick it up; drop it top-left to park it, tap to set it free", "오리를 5초 누르면 잡을 수 있어요. 왼쪽 위에 두면 얌전히 기다리고, 누르면 다시 출발"],
    ["連點小鴨 5 下", "Tap the duck 5 times fast", "오리를 5번 연속 탭"],
    ["連點左上角的 LOGO 3 下", "Tap the logo 3 times", "왼쪽 위 로고를 3번 탭"],
    ["在首頁連點大大的「YENA」5 下", "Tap the big YENA on the home page 5 times", "홈의 큰 YENA를 5번 탭"],
    ["深夜小鴨睡著時，戳戳牠", "Poke the duck while it sleeps at night", "밤에 자는 오리를 콕"],
    ["一直戳小鴨…可能會有人生氣", "Keep poking the duck… someone may get mad", "오리를 계속 누르면… 누가 삐질지도"],
    ["摸小鴨累積到 117 次、929 次", "Pat the duck 117 or 929 times in total", "오리를 총 117번, 929번 쓰다듬기"],
  ];
  function refresh() {
    const a = $("[data-stamps]"); if (a) a.innerHTML = stampHtml();
    const w = $("[data-wardrobe]"); if (w) w.innerHTML = wardrobeHtml();
    const p = $("[data-walls]"); if (p) p.innerHTML = wallHtml();
  }
  window.YENA_FUN = {
    page: () => `<h1 class="page-title">${IC("play")} ${L("小鴨遊樂場", "Duck Playground", "오리 놀이터")}</h1>
      <p class="page-sub">${L("每天來蓋章、幫小鴨換衣服、拿出應援棒，或玩一局 YENA 拼圖。紀錄只存在你的瀏覽器裡。", "Check in daily, dress up the duck, wave a lightstick or play a YENA puzzle. Progress stays in your browser.", "매일 출석 도장, 오리 옷 입히기, 응원봉, 예나 퍼즐까지! 기록은 내 브라우저에만 저장돼요.")}</p>
      <div class="play-grid">
        <section class="card"><h2 class="section-title" style="margin-top:0">${IC("schedule")} ${L("每日簽到", "Daily check-in", "출석 체크")}</h2><div data-stamps>${stampHtml()}</div></section>
        <section class="card"><h2 class="section-title" style="margin-top:0">${IC("sparkle")} ${L("小鴨衣櫥", "Duck wardrobe", "오리 옷장")}</h2><div data-wardrobe>${wardrobeHtml()}</div>
          <h3 class="play-h3">${IC("gallery")} ${L("簽到桌布", "Check-in wallpapers", "출석 배경화면")}</h3><div data-walls>${wallHtml()}</div></section>
        <section class="card ls-card"><h2 class="section-title" style="margin-top:0">${IC("heart")} ${L("手機應援棒", "Phone lightstick", "폰 응원봉")}</h2>
          <p class="note">${L("演唱會、看直播都能用：五種顏色＋彩虹、閃爍／呼吸／揮動模式、自訂跑馬燈文字，搖手機會閃光。", "For concerts and streams: 5 colors + rainbow, blink / pulse / wave, custom marquee, shake to flash.", "콘서트·라이브용: 5색+무지개, 깜빡/숨쉬기/흔들기, 문구 설정, 흔들면 반짝!")}</p>
          <button class="btn yellow" data-fun="ls">${IC("sparkle")} ${L("開啟應援棒", "Open lightstick", "응원봉 켜기")}</button></section>
        <section class="card"><h2 class="section-title" style="margin-top:0">${IC("gallery")} ${L("YENA 拼圖", "YENA puzzle", "예나 퍼즐")}</h2>
          <div class="pz-wrap"><div class="pz-board" data-puzzle></div>
          <div class="pz-bar"><span>${L("步數", "Moves", "이동")} <b data-pz-moves>0</b></span><button class="btn ghost sm" data-fun="pz-shuffle">${L("重新洗牌", "Shuffle", "섞기")}</button><button class="btn ghost sm" data-fun="pz-new">${L("換一張", "New photo", "다른 사진")}</button></div></div></section>
      </div>
      <details class="card eggs"><summary><h2 class="section-title" style="margin:0">${IC("gift")} ${L("彩蛋提示", "Easter egg hints", "이스터에그 힌트")}</h2></summary>
        <ul>${EGGS.map((e) => `<li>${esc(L(...e))}</li>`).join("")}</ul></details>`,
    mount(ctx) {
      pz.photos = (ctx.albums || []).filter((a) => a.cat !== "video").flatMap((a) => a.images).filter((p) => p.u || p.th);
      if (!pz.img || !pz.order.length) newPuzzle(true); else drawPuzzle();
    },
    lightstick,
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fun]");
    if (!b) return;
    const k = b.dataset.fun;
    if (k === "stamp") doStamp();
    if (k === "outfit" && DUCK()) { DUCK().setOutfit(b.dataset.id); refresh(); }
    if (k === "wall") wallpaper(b.dataset.id, !!b.dataset.wide);
    if (k === "ls") lightstick();
    if (k === "tile") moveTile(+b.dataset.i);
    if (k === "pz-shuffle") newPuzzle(false);
    if (k === "pz-new") newPuzzle(true);
  });
})();
