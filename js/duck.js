/* 散步小鴨：會在畫面底部走來走去，點牠會跳、冒愛心、跑更快、說話；
   連點 5 下進入狂熱模式（小小鴨跟著跑）；鍵盤打 yena 會下愛心雨。
   頁尾「小鴨散步」可以關掉；系統設定減少動態時小鴨不走動。 */
(function () {
  const KEY_OFF = "yena-duck-off", KEY_PATS = "yena-duck-pats";
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const D = window.YENA_DATA || {};
  const lang = () => (document.documentElement.lang || "zh").slice(0, 2);
  const L = (zh, en, ko) => ({ en, ko }[lang()] || zh);
  const IC = (n) => (window.YENA_IC ? window.YENA_IC(n) : "♥");

  const dayDiff = (a, b) => Math.round((b - a) / 86400000);
  function lines() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const solo = dayDiff(new Date(2022, 0, 17), today) + 1;
    let bd = new Date(today.getFullYear(), 8, 29);
    if (bd < today) bd = new Date(today.getFullYear() + 1, 8, 29);
    const toBd = dayDiff(today, bd);
    const next = (D.schedule || []).filter((e) => new Date(e.date + "T23:59:59") >= now).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    const arr = [
      L("嘎嘎！", "Quack!", "꽥꽥!"),
      L("지구미 最棒！", "Jigumi forever!", "지구미 최고!"),
      L(`Solo 出道第 ${solo.toLocaleString()} 天！`, `Day ${solo.toLocaleString()} since solo debut!`, `솔로 데뷔 ${solo.toLocaleString()}일째!`),
      toBd === 0 ? L("今天是 YENA 生日！🎂", "Happy YENA day! 🎂", "예나 생일 축하해! 🎂") : L(`距離 9/29 生日還有 ${toBd} 天`, `${toBd} days to YENA's birthday`, `예나 생일까지 D-${toBd}`),
      L("今天也要聽 YENA 的歌喔 🎵", "Stream YENA today too 🎵", "오늘도 예나 노래 듣기 🎵"),
      L("我是 YENA 的小鴨子！", "I'm YENA's duck!", "나는 예나의 오리!"),
      L("再點我會跑更快喔～", "Tap me again, I'll run faster~", "또 누르면 더 빨리 달려~"),
      L("連點 5 下有驚喜 ✨", "Tap 5 times fast for a surprise ✨", "5번 연속으로 눌러 봐 ✨"),
    ];
    if (next) arr.push(L(`下一個行程：${next.date.slice(5).replace("-", "/")} ${next.title}`, `Next: ${next.date.slice(5).replace("-", "/")} ${next.title}`, `다음 스케줄: ${next.date.slice(5).replace("-", "/")} ${next.title}`));
    return arr;
  }

  const MILESTONES = { 10: ["摸了小鴨 10 次！", "10 pats!", "오리 10번 쓰다듬기!"], 50: ["50 次！小鴨很開心 💛", "50 pats! Happy duck 💛", "50번! 오리 행복해 💛"], 100: ["100 次！你是真正的지구미 🏆", "100 pats! True Jigumi 🏆", "100번! 진정한 지구미 🏆"], 117: ["117！Solo 出道日 1/17 🎉", "117 — solo debut day 1/17 🎉", "117! 솔로 데뷔일 1/17 🎉"], 929: ["929！YENA 生日 9/29 🎂", "929 — YENA's birthday 9/29 🎂", "929! 예나 생일 9/29 🎂"] };

  let el, say, x = 40, dir = 1, base = 34, boostUntil = 0, feverUntil = 0, pauseUntil = 0, last = 0, raf = 0, taps = [], babies = [];
  const SIZE = 54;

  function make() {
    el = document.createElement("div");
    el.className = "walk-duck";
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", L("小鴨（點我）", "Duck (tap me)", "오리 (눌러 봐)"));
    el.innerHTML = `<div class="wd-body"><svg viewBox="0 0 200 200" aria-hidden="true"><use href="#duck"/></svg><i class="wd-foot l"></i><i class="wd-foot r"></i></div><div class="wd-say" aria-live="polite"></div>`;
    say = el.querySelector(".wd-say");
    document.body.appendChild(el);
    x = Math.random() * Math.max(0, innerWidth - SIZE - 20) + 10;
    el.addEventListener("click", tap);
    el.addEventListener("animationend", (e) => { if (e.animationName === "wd-hop") el.classList.remove("jump"); });
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); } });
    place();
    if (!reduce) raf = requestAnimationFrame(loop);
  }

  function place() {
    el.style.transform = `translateX(${x}px)`;
    el.classList.toggle("left", dir < 0);
    el.classList.toggle("edge-l", x < 110);
    el.classList.toggle("edge-r", x > innerWidth - 170);
    babies.forEach((b, i) => {
      b.x += ((x - dir * (SIZE * 0.55) * (i + 1)) - b.x) * 0.12;
      b.el.style.transform = `translateX(${b.x}px)`;
      b.el.classList.toggle("left", dir < 0);
    });
  }

  function loop(t) {
    const dt = Math.min(0.25, (t - (last || t)) / 1000);
    last = t;
    const now = Date.now();
    const fever = now < feverUntil;
    const moving = now >= pauseUntil || fever;
    el.classList.toggle("walking", moving);
    el.classList.toggle("fever", fever);
    babies.forEach((b) => b.el.classList.toggle("walking", moving));
    if (moving) {
      const sp = base * (fever ? 6 : now < boostUntil ? 4 : 1);
      el.style.setProperty("--step", fever || now < boostUntil ? ".16s" : ".42s");
      x += dir * sp * dt;
      const max = innerWidth - SIZE - 6;
      if (x > max) { x = max; dir = -1; }
      if (x < 6) { x = 6; dir = 1; }
      // 偶爾停下來休息、轉頭
      if (!fever && now > boostUntil && Math.random() < dt * 0.12) {
        pauseUntil = now + 1500 + Math.random() * 2500;
        if (Math.random() < 0.4) dir = -dir;
        if (Math.random() < 0.25) speak(pick(lines()), 2600);
      }
    }
    if (fever === false && babies.length && now > feverUntil + 400) clearBabies();
    place();
    raf = requestAnimationFrame(loop);
  }

  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  let sayTimer = 0;
  function speak(text, ms = 2400) {
    say.textContent = text;
    el.classList.add("talking");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => el.classList.remove("talking"), ms);
  }

  function burst(n = 5, kind = "heart") {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const h = document.createElement("span");
      h.className = "wd-heart";
      h.innerHTML = IC(i % 3 === 2 ? "sparkle" : kind);
      h.style.left = r.left + r.width / 2 + "px";
      h.style.top = r.top + 8 + "px";
      h.style.setProperty("--dx", (Math.random() * 90 - 45).toFixed(0) + "px");
      h.style.setProperty("--dy", (-60 - Math.random() * 60).toFixed(0) + "px");
      h.style.animationDelay = i * 40 + "ms";
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 1300);
    }
  }

  function tap() {
    const now = Date.now();
    el.classList.remove("jump");
    void el.offsetWidth;
    el.classList.add("jump");
    burst(reduce ? 3 : 6);
    boostUntil = now + 2600;
    pauseUntil = 0;
    const pats = (+store.get(KEY_PATS) || 0) + 1;
    store.set(KEY_PATS, pats);
    taps = taps.filter((t) => now - t < 1600).concat(now);
    if (MILESTONES[pats]) { const [zh, en, ko] = MILESTONES[pats]; speak(L(zh, en, ko), 3600); burst(14, "star"); }
    else if (taps.length >= 5) { fever(); taps = []; }
    else speak(pick(lines()));
  }

  function fever() {
    feverUntil = Date.now() + 8000;
    speak(L("狂熱模式！小小鴨集合 ✨", "Fever mode! Ducklings, assemble ✨", "피버 모드! 아기 오리 집합 ✨"), 3000);
    burst(16, "heart");
    if (reduce) return;
    clearBabies();
    for (let i = 0; i < 3; i++) {
      const b = document.createElement("div");
      b.className = "walk-duck baby walking";
      b.innerHTML = `<div class="wd-body"><svg viewBox="0 0 200 200" aria-hidden="true"><use href="#duck"/></svg><i class="wd-foot l"></i><i class="wd-foot r"></i></div>`;
      document.body.appendChild(b);
      babies.push({ el: b, x });
    }
  }
  function clearBabies() { babies.forEach((b) => b.el.remove()); babies = []; }

  function rain() {
    const n = reduce ? 10 : 36;
    for (let i = 0; i < n; i++) {
      const h = document.createElement("span");
      h.className = "wd-rain";
      h.innerHTML = IC(["heart", "star", "sparkle", "cherry"][i % 4]);
      h.style.left = Math.random() * 100 + "vw";
      h.style.animationDuration = 2.2 + Math.random() * 2 + "s";
      h.style.animationDelay = Math.random() * 1.2 + "s";
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 5000);
    }
    if (el) { fever(); speak(L("你找到彩蛋了！YENA 💛", "You found the egg! YENA 💛", "이스터에그 발견! YENA 💛"), 3500); }
  }

  // 鍵盤打 y-e-n-a
  let typed = "";
  document.addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === "yena") { typed = ""; rain(); }
  });

  function stop() { cancelAnimationFrame(raf); raf = 0; clearBabies(); if (el) el.remove(); el = null; }
  function syncToggle() {
    const off = store.get(KEY_OFF) === "1";
    document.querySelectorAll("[data-duck-toggle]").forEach((b) => { b.setAttribute("aria-pressed", String(!off)); b.classList.toggle("off", off); });
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-duck-toggle]")) return;
    const off = store.get(KEY_OFF) === "1";
    store.set(KEY_OFF, off ? "0" : "1");
    if (off) { make(); speak(L("我回來了！", "I'm back!", "돌아왔어!")); } else stop();
    syncToggle();
  });
  const foot = document.getElementById("footer");
  if (foot) new MutationObserver(syncToggle).observe(foot, { childList: true });

  const start = () => { syncToggle(); if (store.get(KEY_OFF) !== "1") make(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  addEventListener("resize", () => { if (el) x = Math.min(x, innerWidth - SIZE - 6); });
})();
