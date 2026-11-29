/* 散步小鴨（예나 오리）：在整個畫面裡走來走去，會站到卡片上面、休息、睡覺、說話。
   點牠：跳一下、冒愛心、跑更快、用 YENA 的口吻說話。
   彩蛋（都不用打字）：
   - 連點小鴨 5 下：狂熱模式，小小鴨集合，YENA 跳出來跳舞
   - 連點左上角 LOGO 3 下：YENA 從畫面邊邊探頭指著你
   - 連點首頁大標題「YENA」5 下：愛心雨＋貓耳 YENA
   - 晚上小鴨睡著時點牠：YENA 也在睡覺
   - 點小鴨偶爾會遇到嘟嘴 YENA
   - 累積點擊 10／50／100／117／929 次：紀念台詞＋YENA 跳舞
   頁尾「小鴨散步」可關閉；減少動態效果時小鴨不走動。 */
(function () {
  const KEY_OFF = "yena-duck-off", KEY_PATS = "yena-duck-pats", KEY_OUTFIT = "yena-duck-outfit", KEY_PARK = "yena-duck-park";
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const D = window.YENA_DATA || {};
  const lang = () => (document.documentElement.lang || "zh").slice(0, 2);
  const L = (zh, en, ko) => ({ en, ko }[lang()] || zh);
  const IC = (n) => (window.YENA_IC ? window.YENA_IC(n) : "♥");
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- YENA 口吻的台詞：韓文＋目前語言的翻譯 ---------- */
  const dayDiff = (a, b) => Math.round((b - a) / 86400000);
  // [韓文, 中文, 英文]
  const BASE = [
    ["안녕하세요~ 최예나입니다!", "大家好～我是崔叡娜！", "Hi~ I'm Choi Yena!"],
    ["지구미들 밥 먹었어?", "지구미們吃飯了嗎？", "Jigumi, did you eat?"],
    ["오늘도 스마일리~", "今天也要 SMiLEY～", "Stay SMiLEY today~"],
    ["Catch Catch! 잡았다~", "Catch Catch！抓到你了～", "Catch Catch! Got you~"],
    ["꽥꽥! 예나 오리 등장!", "嘎嘎！叡娜小鴨登場！", "Quack! Yena duck is here!"],
    ["지구미 사랑해요", "지구미 我愛你們", "Love you, Jigumi"],
    ["물 많이 마셔요~", "要多喝水喔～", "Drink lots of water~"],
    ["예나는 예나다!", "叡娜就是叡娜！", "Yena is Yena!"],
    ["사쿠란보 들어 봤어?", "聽過〈사쿠란보〉了嗎？", "Have you heard Sakuranbo?"],
    ["네모네모~ 귀엽죠?", "〈네모네모〉很可愛吧？", "NEMONEMO~ cute, right?"],
    ["오늘 하루도 고생했어요", "今天也辛苦了", "You did great today"],
    ["우리 오래오래 보자!", "我們要一直一直見面喔！", "Let's stay together for a long time!"],
    ["나 찾았어? 히히", "你找到我了？嘻嘻", "You found me? Hehe"],
  ];
  const sub = (row) => (lang() === "ko" ? "" : lang() === "en" ? row[2] : row[1]);
  function lines() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const solo = dayDiff(new Date(2022, 0, 17), today) + 1;
    let bd = new Date(today.getFullYear(), 8, 29);
    if (bd < today) bd = new Date(today.getFullYear() + 1, 8, 29);
    const toBd = dayDiff(today, bd);
    const h = now.getHours();
    const arr = [...BASE,
      [`솔로 데뷔 ${solo.toLocaleString()}일째! 고마워요`, `Solo 出道第 ${solo.toLocaleString()} 天，謝謝大家！`, `Day ${solo.toLocaleString()} since my solo debut, thank you!`],
      toBd === 0 ? ["오늘 예나 생일이야! 축하해 줘~", "今天是我的生日！快幫我慶祝～", "It's my birthday today! Celebrate with me~"]
        : [`예나 생일까지 D-${toBd}!`, `離我的生日還有 ${toBd} 天！`, `${toBd} days until my birthday!`],
    ];
    if (h >= 5 && h < 11) arr.push(["Good Morning~ 좋은 아침!", "早安～今天也加油！", "Good morning~!"]);
    if (h >= 22 || h < 5) arr.push(["잘 자요 지구미~", "晚安 지구미～早點睡喔", "Good night, Jigumi~"]);
    const next = (D.schedule || []).filter((e) => new Date(e.date + "T23:59:59") >= now).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    if (next) { const md = next.date.slice(5).replace("-", "/"); arr.push([`${md} ${next.title}에서 만나요!`, `${md} ${next.title} 見！`, `See you at ${next.title} on ${md}!`]); }
    return arr;
  }
  const MILESTONES = {
    10: ["벌써 10번이나? 히히", "已經摸了 10 次？嘻嘻", "10 pats already? Hehe"],
    50: ["50번! 예나 오리 행복해~", "50 次！叡娜小鴨好幸福～", "50 pats! Happy duck~"],
    100: ["100번! 진정한 지구미 인정!", "100 次！認證你是真正的지구미！", "100 pats! Certified Jigumi!"],
    117: ["117! 솔로 데뷔일 1월 17일!", "117！是 Solo 出道日 1/17！", "117 — my solo debut day, 1/17!"],
    929: ["929! 내 생일 9월 29일!", "929！是我的生日 9/29！", "929 — my birthday, 9/29!"],
  };

  /* ---------- 小鴨衣櫥（配件畫在小鴨頭上，座標是小鴨 200×200 的畫布） ---------- */
  const OUTFITS = {
    none: { zh: "不穿", en: "None", ko: "없음", need: 0, svg: "" },
    bow: { zh: "粉紅蝴蝶結", en: "Pink bow", ko: "핑크 리본", need: 0,
      svg: `<g transform="translate(132 30) rotate(18)"><path d="M0 0c-14-12-26-6-24 4s14 12 24-4zm0 0c14-12 26-6 24 4s-14 12-24-4z" fill="#ff4f9a" stroke="#2d1020" stroke-width="4" stroke-linejoin="round"/><circle r="6" fill="#ffd6e8" stroke="#2d1020" stroke-width="4"/></g>` },
    cherry: { zh: "櫻桃髮夾", en: "Cherry clip", ko: "체리 핀", need: 3,
      svg: `<g transform="translate(128 22)" stroke="#2d1020" stroke-width="4" stroke-linecap="round"><path d="M0 20C2 6 10-2 20-6M22 22c-2-10-2-18-2-28" fill="none"/><circle cx="-2" cy="26" r="10" fill="#ff4f9a"/><circle cx="24" cy="27" r="10" fill="#ff4f9a"/><path d="M20-6c8-6 18-4 20 0-6 6-14 6-20 0z" fill="#7ed68a"/></g>` },
    cat: { zh: "貓耳（YENA 同款）", en: "Cat ears", ko: "고양이 귀", need: 7,
      svg: `<g stroke="#2d1020" stroke-width="4" stroke-linejoin="round"><path d="M52 44 54 4l34 22z" fill="#2d1020"/><path d="M60 34 62 16l15 11z" fill="#fff" stroke="none"/><path d="M140 44 138 4l-34 22z" fill="#2d1020"/><path d="M132 34 130 16l-15 11z" fill="#fff" stroke="none"/></g>` },
    crown: { zh: "皇冠", en: "Crown", ko: "왕관", need: 14,
      svg: `<g stroke="#2d1020" stroke-width="4" stroke-linejoin="round"><path d="M64 32 60 4l20 14 16-18 16 18 20-14-4 28z" fill="#ffd23f"/><circle cx="96" cy="20" r="5" fill="#ff4f9a"/></g>` },
    shades: { zh: "愛心墨鏡", en: "Heart shades", ko: "하트 선글라스", need: 30,
      svg: `<g stroke="#2d1020" stroke-width="4" stroke-linejoin="round"><path d="M78 82s-18-9-18-20a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 11-18 20-18 20z" fill="#ff4f9a"/><path d="M116 82s-18-9-18-20a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 11-18 20-18 20z" fill="#ff4f9a"/><path d="M96 62h2" fill="none"/></g>` },
    party: { zh: "生日派對帽", en: "Party hat", ko: "파티 모자", need: -1,
      svg: `<g stroke="#2d1020" stroke-width="4" stroke-linejoin="round"><path d="M72 30 100-22l26 52z" fill="#c7a6ff"/><path d="M83 10l30 8M78 22l40 8" stroke="#ffd23f" stroke-width="6"/><circle cx="100" cy="-24" r="9" fill="#ff4f9a"/></g>` },
    santa: { zh: "聖誕帽", en: "Santa hat", ko: "산타 모자", need: -1,
      svg: `<g stroke="#2d1020" stroke-width="4" stroke-linejoin="round"><path d="M62 30c4-34 40-50 70-30 10 6 14 18 12 26-8-6-16-8-22-6l4 10z" fill="#ff3b5c"/><rect x="56" y="22" width="84" height="16" rx="8" fill="#fff"/><circle cx="146" cy="30" r="9" fill="#fff"/></g>` },
  };
  const season = () => {
    const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate();
    if (md === 929) return "party";
    if (md === 117) return "crown";
    if (md >= 1220 && md <= 1226) return "santa";
    return "";
  };
  const outfit = () => season() || store.get(KEY_OUTFIT) || "bow";
  const duckSvg = (o = outfit()) => `<svg viewBox="0 0 200 200" overflow="visible" aria-hidden="true"><use href="#duck"/>${(OUTFITS[o] || OUTFITS.none).svg}</svg>`;

  /* ---------- YENA 跳出來 ---------- */
  const SPRITES = { dance: 1, sing: 1, sleep: 1, cat: 1, pout: 1 };
  const base = (document.currentScript && document.currentScript.src.replace(/js\/duck\.js.*$/, "")) || "";
  let popEl = null, popTimer = 0;
  function pop(kind = "dance", row = null, where = "bottom") {
    if (popEl) popEl.remove();
    clearTimeout(popTimer);
    if (!SPRITES[kind]) kind = "dance";
    const box = document.createElement("div");
    popEl = box;
    box.className = `yena-pop ${where} k-${kind}`;
    box.setAttribute("role", "status");
    box.innerHTML = `<div class="yp-card"><span class="yp-deco a">${IC("sparkle")}</span><span class="yp-deco b">${IC("heart")}</span><img class="yp-img" alt="YENA" src="${base}assets/yena/${kind}.webp"></div>${row ? `<div class="yp-say"><b>${esc(row[0])}</b>${sub(row) ? `<small>${esc(sub(row))}</small>` : ""}</div>` : ""}`;
    box.addEventListener("click", hidePop);
    document.body.appendChild(box);
    const show = () => { if (popEl === box && !box.classList.contains("in")) { box.classList.add("in"); popTimer = setTimeout(hidePop, kind === "dance" ? 9000 : 5000); } };
    const im = box.querySelector("img");
    if (im.complete) requestAnimationFrame(show); else { im.onload = show; im.onerror = show; setTimeout(show, 2500); }
  }
  function hidePop() {
    if (!popEl) return;
    const p = popEl;
    popEl = null;
    p.classList.remove("in");
    setTimeout(() => p.remove(), 450);
  }

  /* ---------- 小鴨本體 ---------- */
  let el, say, x = 40, y = 300, tx = 40, ty = 300, dir = 1, perched = false, mode = "walk";
  let boostUntil = 0, feverUntil = 0, restUntil = 0, last = 0, raf = 0, taps = [], babies = [], lastScroll = scrollY;
  const mobile = () => innerWidth <= 760;
  const SIZE = () => (mobile() ? 46 : 54);
  const minY = () => 74;
  const maxY = () => innerHeight - SIZE() - (mobile() ? 72 : 10);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function pickTarget() {
    const s = SIZE();
    perched = false;
    if (Math.random() < 0.45) {
      const cands = [...document.querySelectorAll("#app .card, #app .section-title, #app .stat, #app .album, #app .gal-card, #app .page-title")]
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width > s * 1.6 && r.top - s > minY() && r.top < maxY());
      if (cands.length) {
        const r = pick(cands);
        tx = r.left + 6 + Math.random() * (r.width - s - 12);
        ty = r.top - s + 4;
        perched = true;
        return;
      }
    }
    tx = 10 + Math.random() * (innerWidth - s - 20);
    ty = minY() + Math.random() * (maxY() - minY());
  }

  function make() {
    el = document.createElement("div");
    el.className = "walk-duck";
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", L("小鴨（點我）", "Duck (tap me)", "오리 (눌러 봐)"));
    el.innerHTML = `<div class="wd-body">${duckSvg()}<i class="wd-foot l"></i><i class="wd-foot r"></i><span class="wd-zz">z<b>z</b></span></div><div class="wd-say" aria-live="polite"></div>`;
    say = el.querySelector(".wd-say");
    document.body.appendChild(el);
    x = 10 + Math.random() * (innerWidth - SIZE() - 20);
    y = maxY();
    pickTarget();
    el.addEventListener("click", (e) => { if (Date.now() < noClickUntil) { e.preventDefault(); return; } tap(); });
    el.addEventListener("pointerdown", holdStart);
    el.addEventListener("pointermove", holdMove);
    el.addEventListener("pointerup", holdEnd);
    el.addEventListener("pointercancel", holdEnd);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); } });
    el.addEventListener("animationend", (e) => { if (e.animationName === "wd-hop") el.classList.remove("jump"); });
    if (store.get(KEY_PARK) === "1") { mode = "park"; x = PARK.x(); y = PARK.y(); dir = 1; }
    place();
    if (!reduce) raf = requestAnimationFrame(loop);
    else el.classList.toggle("parked", mode === "park");
  }

  /* 長按 5 秒抓起來；丟到左上角就停在那裡，點一下再出發 */
  const PARK = { x: () => 10, y: () => (mobile() ? 70 : 76) };
  const HOLD_MS = 5000;
  let hold = null, noClickUntil = 0, zone = null;
  const inZone = () => x < 150 && y < 210;
  function holdStart(e) {
    if (e.button > 0 || mode === "held") return;
    hold = { id: e.pointerId, sx: e.clientX, sy: e.clientY, t: setTimeout(grab, HOLD_MS), hint: setTimeout(() => speak(["계속 누르면 잡을 수 있어!", "繼續按住就能把我抓起來！", "Keep holding to pick me up!"], 2600), 900) };
    el.classList.add("charging");
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function holdMove(e) {
    if (!hold || hold.id !== e.pointerId) return;
    if (mode === "held") {
      x = clamp(e.clientX - SIZE() / 2, 0, innerWidth - SIZE());
      y = clamp(e.clientY - SIZE() * 0.6, 0, innerHeight - SIZE());
      dir = e.movementX > 0 ? 1 : e.movementX < 0 ? -1 : dir;
      if (zone) zone.classList.toggle("hot", inZone());
      if (reduce) place();
    } else if (Math.hypot(e.clientX - hold.sx, e.clientY - hold.sy) > 14) cancelHold();
  }
  function cancelHold() {
    if (!hold) return;
    clearTimeout(hold.t); clearTimeout(hold.hint);
    el.classList.remove("charging");
    hold = null;
  }
  function grab() {
    if (!hold || !el) return;
    clearTimeout(hold.hint);
    el.classList.remove("charging");
    mode = "held";
    el.classList.add("held");
    store.set(KEY_PARK, "0");
    speak(["앗! 잡혔다~ 어디로 가?", "啊！被抓到了～要去哪？", "Eek! Where are we going?"], 2600);
    if (navigator.vibrate) navigator.vibrate(30);
    zone = document.createElement("div");
    zone.className = "duck-park-zone";
    zone.innerHTML = `<span>${IC("home")}</span><small>${esc(L("放這裡休息", "Park here", "여기 두기"))}</small>`;
    document.body.appendChild(zone);
  }
  function holdEnd(e) {
    if (!hold || hold.id !== e.pointerId) return;
    const wasHeld = mode === "held";
    cancelHold();
    if (!wasHeld) return;
    noClickUntil = Date.now() + 400;
    el.classList.remove("held");
    if (zone) { zone.remove(); zone = null; }
    if (inZone()) park();
    else { mode = "walk"; pickTarget(); speak(["휴~ 다시 산책!", "呼～繼續散步！", "Phew~ back to my walk!"]); }
  }
  function park() {
    mode = "park"; x = PARK.x(); y = PARK.y(); dir = 1;
    store.set(KEY_PARK, "1");
    clearBabies();
    speak(["여기서 얌전히 기다릴게! 누르면 다시 출발~", "我在這裡乖乖等！點我就再出發～", "I'll wait here! Tap me to go again~"], 3400);
    if (reduce) place();
  }
  function unpark() {
    store.set(KEY_PARK, "0");
    mode = "walk"; pickTarget();
    speak(["다시 산책 가자~!", "再去散步囉～！", "Let's go for a walk again~!"]);
  }

  function place() {
    el.style.transform = `translate(${x}px, ${y}px)`;
    el.classList.toggle("left", dir < 0);
    el.classList.toggle("edge-l", x < 110);
    el.classList.toggle("edge-r", x > innerWidth - 170);
    el.classList.toggle("edge-t", y < 150);
    babies.forEach((b, i) => {
      b.x += (x - dir * SIZE() * 0.6 * (i + 1) - b.x) * 0.1;
      b.y += (y + SIZE() * 0.4 - b.y) * 0.1;
      b.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
      b.el.classList.toggle("left", dir < 0);
    });
  }

  function loop(t) {
    const dt = Math.min(0.25, (t - (last || t)) / 1000);
    last = t;
    const now = Date.now();
    const fever = now < feverUntil;
    // 停在卡片上時跟著頁面捲動
    const ds = scrollY - lastScroll;
    lastScroll = scrollY;
    if (ds && (mode === "rest" || mode === "sleep" || (mode === "walk" && perched))) { y -= ds; ty -= ds; if (y < minY() - 10 || y > maxY() + 10) { y = clamp(y, minY(), maxY()); mode = "walk"; pickTarget(); } }
    if (mode === "sleep" && fever) mode = "walk";
    if (mode === "park" && fever) feverUntil = 0;
    if (mode === "rest" && (now > restUntil || fever)) { mode = "walk"; pickTarget(); }
    if (mode === "walk") {
      const sp = (mobile() ? 52 : 64) * (fever ? 6 : now < boostUntil ? 3.5 : 1);
      const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 2) dir = dx > 0 ? 1 : -1;
      if (d < 3) {
        x = tx; y = ty;
        if (fever) pickTarget();
        else {
          const h = new Date().getHours();
          if ((h >= 23 || h < 6) && Math.random() < 0.5) { mode = "sleep"; restUntil = now + 15000; }
          else { mode = "rest"; restUntil = now + 1400 + Math.random() * 3000; if (Math.random() < 0.3) speak(pick(lines()), 3200); }
        }
      } else { const k = Math.min(1, (sp * dt) / d); x += dx * k; y += dy * k; }
    }
    if (mode === "sleep" && now > restUntil) { mode = "walk"; pickTarget(); }
    el.classList.toggle("walking", mode === "walk");
    el.classList.toggle("parked", mode === "park");
    el.classList.toggle("sleeping", mode === "sleep");
    el.classList.toggle("fever", fever);
    el.style.setProperty("--step", fever || now < boostUntil ? ".15s" : ".4s");
    babies.forEach((b) => b.el.classList.toggle("walking", mode === "walk"));
    if (!fever && babies.length && now > feverUntil + 500) clearBabies();
    place();
    raf = requestAnimationFrame(loop);
  }

  let sayTimer = 0;
  function speak(row, ms = 2800) {
    if (!el) return;
    say.innerHTML = `<b>${esc(row[0])}</b>${sub(row) ? `<small>${esc(sub(row))}</small>` : ""}`;
    el.classList.add("talking");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => el && el.classList.remove("talking"), ms);
  }

  function burst(n = 5, kind = "heart", from = el) {
    if (!from) return;
    const r = from.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const h = document.createElement("span");
      h.className = "wd-heart";
      h.innerHTML = IC(i % 3 === 2 ? "sparkle" : kind);
      h.style.left = r.left + r.width / 2 + "px";
      h.style.top = r.top + 8 + "px";
      h.style.setProperty("--dx", (Math.random() * 100 - 50).toFixed(0) + "px");
      h.style.setProperty("--dy", (-60 - Math.random() * 70).toFixed(0) + "px");
      h.style.animationDelay = i * 40 + "ms";
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 1400);
    }
  }

  function tap() {
    const now = Date.now();
    if (mode === "park") { el.classList.remove("jump"); void el.offsetWidth; el.classList.add("jump"); burst(4); unpark(); return; }
    if (mode === "held") return;
    if (mode === "sleep") {
      mode = "rest"; restUntil = now + 2500;
      speak(["으앙… 예나 자는 중이었어", "嗚…人家在睡覺耶", "Mmh… I was sleeping"], 3000);
      pop("sleep", ["쉿, 지구미도 얼른 자요~", "噓～지구미也早點睡", "Shh, go to sleep too~"], "bottom");
      return;
    }
    el.classList.remove("jump");
    void el.offsetWidth;
    el.classList.add("jump");
    burst(reduce ? 3 : 6);
    boostUntil = now + 2600;
    if (mode === "rest") { mode = "walk"; pickTarget(); }
    const pats = (+store.get(KEY_PATS) || 0) + 1;
    store.set(KEY_PATS, pats);
    taps = taps.filter((t) => now - t < 1600).concat(now);
    if (MILESTONES[pats]) { speak(MILESTONES[pats], 3800); burst(14, "star"); pop("dance", MILESTONES[pats]); }
    else if (taps.length >= 5) { fever(); taps = []; }
    else if (Math.random() < 0.05) { speak(["왜 자꾸 눌러!", "幹嘛一直戳我！", "Why do you keep poking me!"]); pop("pout", ["흥! …그래도 좋아", "哼！…但還是喜歡你", "Hmph! …I still like you"], "side"); }
    else speak(pick(lines()));
  }

  function fever() {
    feverUntil = Date.now() + 8000;
    speak(["피버 타임! 아기 오리 집합!", "狂熱時間！小小鴨集合！", "Fever time! Ducklings, assemble!"], 3000);
    burst(16, "heart");
    pop("dance", ["Catch Catch! 다 같이 춤춰요!", "Catch Catch！大家一起跳舞！", "Catch Catch! Dance with me!"]);
    if (reduce) return;
    clearBabies();
    for (let i = 0; i < 3; i++) {
      const b = document.createElement("div");
      b.className = "walk-duck baby walking";
      b.innerHTML = `<div class="wd-body">${duckSvg("none")}<i class="wd-foot l"></i><i class="wd-foot r"></i></div>`;
      document.body.appendChild(b);
      babies.push({ el: b, x, y });
    }
  }
  function clearBabies() { babies.forEach((b) => b.el.remove()); babies = []; }

  function rain(kinds = ["heart", "star", "sparkle", "cherry"]) {
    const n = reduce ? 10 : 36;
    for (let i = 0; i < n; i++) {
      const h = document.createElement("span");
      h.className = "wd-rain";
      h.innerHTML = IC(kinds[i % kinds.length]);
      h.style.left = Math.random() * 100 + "vw";
      h.style.animationDuration = 2.2 + Math.random() * 2 + "s";
      h.style.animationDelay = Math.random() * 1.2 + "s";
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 5000);
    }
  }

  /* ---------- 點擊彩蛋（不用打字） ---------- */
  const multi = {};
  const tapCount = (key, need, win = 1500) => {
    const now = Date.now();
    multi[key] = (multi[key] || []).filter((t) => now - t < win).concat(now);
    if (multi[key].length >= need) { multi[key] = []; return true; }
    return false;
  };
  document.addEventListener("click", (e) => {
    if (e.target.closest(".logo") && tapCount("logo", 3)) {
      e.preventDefault();
      pop("sing", ["찾았다! 거기 지구미!", "找到你了！就是你，지구미！", "Found you, Jigumi!"], "side");
      burst(8, "heart", e.target.closest(".logo"));
    }
    if (e.target.closest(".hero h1") && tapCount("hero", 5, 2000)) {
      rain();
      pop("cat", ["냥~ 예나 고양이 모드!", "喵～叡娜貓咪模式！", "Meow~ cat mode Yena!"]);
      if (el) fever();
    }
  });

  /* ---------- 開關、對外介面 ---------- */
  function stop() { cancelAnimationFrame(raf); raf = 0; clearBabies(); if (el) el.remove(); el = null; }
  function syncToggle() {
    const off = store.get(KEY_OFF) === "1";
    document.querySelectorAll("[data-duck-toggle]").forEach((b) => { b.setAttribute("aria-pressed", String(!off)); b.classList.toggle("off", off); });
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-duck-toggle]")) return;
    const off = store.get(KEY_OFF) === "1";
    store.set(KEY_OFF, off ? "0" : "1");
    if (off) { make(); speak(["나 왔어~!", "我回來了～！", "I'm back~!"]); } else stop();
    syncToggle();
  });
  window.YENA_DUCK = {
    outfits: OUTFITS, season, outfit,
    setOutfit(o) { store.set(KEY_OUTFIT, o); if (el) { el.querySelector(".wd-body svg").outerHTML = duckSvg(); speak(["어때? 예쁘지?", "怎麼樣？好看吧？", "How do I look?"]); burst(6, "sparkle"); } },
    svg: duckSvg, pop, rain, speak: (row) => speak(row, 3200), lines,
  };
  const start = () => {
    const foot = document.getElementById("footer");
    if (foot) new MutationObserver(syncToggle).observe(foot, { childList: true });
    syncToggle();
    if (store.get(KEY_OFF) !== "1") make();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  addEventListener("resize", () => { if (el && mode === "park") { x = PARK.x(); y = PARK.y(); return; } if (el) { x = clamp(x, 6, innerWidth - SIZE() - 6); y = clamp(y, minY(), maxY()); pickTarget(); } });
})();
