/* ATLAS on a phone: I / Targets, Training focus. Called by focus.js.

   One mass of flat colour flows down the edge of the screen, a family after a
   family. Each muscle is a swell in it, as deep as its weekly sets, with its
   name beside it on the plain ground. Pulled out it goes to Focus, pressed in
   to Maintain; the edge follows the finger, gives, and settles.

   The marble is not here. It slides away from What you have chosen and takes
   the outer bands with it; the band nearest to it stays and becomes the first
   family's swells.

   After the last family comes the whole week (the desktop's closing figure).
   The view draws back until every family's colour stands down the edge at
   once, then a wave runs down it and parts it into bars, one a set, each
   springing out as it is freed: full colour on Focus, pale on Normal, broken
   on Maintain. The total goes up and is the great number at the top. A
   finger on the bars reads out the muscle under it.

   Everything is worked out from: s (the family in view, with the drag), each
   muscle's v (its sets now, in parts), and k (0 … 1, how far the screen has
   come), and q (0 … 1, how far the whole week has). The numbers are the app's own estimates (weeklyTarget). */
"use strict";
const Work = (() => {
  const LV = [["maintain", "Maintain"], ["normal", "Normal"], ["focus", "Focus"]];
  const TITLE = { push: "presses.", pull: "pulls.", legs: "carries.", core: "holds." };      // the desktop's
  const FAMS = Object.keys(FAMILIES), STEP = 1.14;          // a family's length, of the screen
  let wide = innerWidth, high = innerHeight, still = 0;      // the screen's size, asked for once
  const W = () => wide, H = () => high, unit = () => W() * 12 / 390;      // the depth of one set
  const css = getComputedStyle(document.documentElement), hue = f => css.getPropertyValue("--" + FAMILIES[f].css).trim();
  const trains = m => exercisesFor(m.id).length > 0, setsFor = (m, i) => trains(m) ? weeklyTarget(m, LV[i][0]) || 0 : 0;

  const el = document.createElement("div");
  el.className = "wk"; el.hidden = true;
  const canvas = document.createElement("canvas"); canvas.className = "wk-c";
  const ghost = document.createElement("div"); ghost.className = "wk-g"; ghost.setAttribute("aria-hidden", "true");
  /* The level a held muscle is at, large behind everything, letter by letter. */
  let said = "";
  function tell(r) {
    const key = r ? LV[nearest(r, r.to)][1] : "";
    if (key === said) return;
    said = key;
    for (const o of ghost.children) { o.classList.add("out"); setTimeout(() => o.remove(), 260); }
    if (!r) return;
    const e = document.createElement("span"); e.className = reduce ? "" : "in"; e.style.setProperty("--fam", "var(--" + FAMILIES[r.m.family].css + ")");
    e.innerHTML = [...key].map((c, j) => '<i style="--j:' + j + '">' + c + "</i>").join("");
    ghost.append(e); e.style.fontSize = "100px"; e.style.fontSize = Math.min(W() * .5, 100 * (W() - 102) / e.offsetWidth) + "px";
    e.style.top = clamp(r.y, H() * .3, H() * .8) + "px";
  }
  const g = canvas.getContext("2d");

  let fams = [], rows = [], total = null, page = 0, s = 0, sv = 0, k = 0, held = null, used = false, idle = 0, from0 = null;
  /* The edge is a string: a swell let go sends a ripple along it. */
  const N = 120, DEEP = 1.5, u = new Float32Array(N + 2), uv = new Float32Array(N + 2);
  let ripple = false;

  /* ------------------------------ the whole week ----------------------------- */
  let end = 0, q = 0, bars = [], room = null, point = null, pk = 0;
  const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.trim().slice(i, i + 2), 16)), paper = rgb(css.getPropertyValue("--bg"));
  const pale = (f, k) => "rgb(" + rgb(hue(f)).map((v, i) => Math.round(lerp(paper[i], v, k))).join() + ")";
  const part = c => el.querySelector(".wk-" + c);
  /* Where everything stands: the number, its sentence, then a bar a set down to the line at the foot. */
  function setWeek() {
    const num = part("num"), say = part("say"), next = part("next"), h = H(), w = W();
    readOut();
    const t = fams[0].el.querySelector("h2").offsetTop - 8, z = Math.min((w - 48) / num.offsetWidth, h * .165 / num.offsetHeight);
    say.style.top = t + num.offsetHeight * z + 14 + "px";
    const dpr = Math.min(3, devicePixelRatio || 1), top = say.offsetTop + say.offsetHeight + 20, foot = next.offsetTop - 20, GAP = 13, LEAST = 46;
    const ns = fams.map(x => x.rows.reduce((a, r) => a + setsFor(r.m, r.lv), 0)), tall = p => ns.reduce((a, n) => a + Math.max(n * p, LEAST), 0) + GAP * (ns.length - 1);
    let pitch = 13; while (pitch > 1.4 && tall(pitch) > foot - top) pitch -= 1 / dpr / 3;      // in thirds of a screen dot, so the bars stay crisp and even
    let y = top + Math.max(0, foot - top - tall(pitch)) * .3;
    bars = [];
    fams.forEach((x, p) => {
      const own = Math.max(ns[p] * pitch, LEAST);
      let at = y + (own - ns[p] * pitch) / 2; x.y1 = at;
      for (const r of x.rows) {
        const n = setsFor(r.m, r.lv);
        r.h1 = n * pitch; r.y1 = at + r.h1 / 2;
        for (let i = 0; i < n; i++) bars.push({ r, x, y: Math.round((at + (i + .5) * pitch) * dpr) / dpr, f: 0, v: 0, on: false });
        at += r.h1;
      }
      x.tag.style.top = y + own / 2 + "px"; x.tag.querySelector("span").textContent = "≈ " + ns[p] + (ns[p] === 1 ? " set" : " sets");
      y += own + GAP;
    });
    room = { t, z, pitch, dpr, top: bars.length ? bars[0].y - pitch : top, foot: y - GAP };
    for (const b of bars) b.d = Math.max(10, deep(b.x, b.y, 1, 0, 0));
  }
  /* What the great number says: the week, or the muscle under the finger. */
  let read = null;
  function readOut() {
    const r = point, key = r ? r.m.id : "all";
    const on = i => rows.filter(x => x.lv === i && trains(x.m)).length, n = rows.length, some = i => ", " + (n === 1 ? "" : on(i) === n ? "all " : COUNT[on(i)] + " ") + "on " + LV[i][0], few = on(2) ? some(2) : on(0) ? some(0) : "";
    if (end && read !== key) {
      const num = part("num"), t = String(r ? setsFor(r.m, r.lv) : total);
      if (num.dataset.n !== String(t.length)) { roll(num, t.replace(/./g, "0")); void num.offsetWidth; }
      roll(num, t);
    }
    read = end ? key : null;
    const say = part("say");
    say.style.setProperty("--fam", r ? "var(--" + FAMILIES[r.m.family].css + "-trace)" : "");
    say.innerHTML = r ? "hard sets a week for <em>" + r.m.name.toLowerCase() + ", on " + LV[r.lv][0] + ".</em>" : "hard sets a week, across <em>" + COUNT[n] + (n === 1 ? " muscle" : " muscles") + few + ".</em>";
  }
  function pointAt(y) {
    let b = null; for (const x of bars) if (!b || Math.abs(x.y - y) < Math.abs(b.y - y)) b = x;
    const r = y === null || !b || Math.abs(b.y - y) > 30 ? null : b.r;
    if (r === point) return;
    point = r; still = 0; readOut();
    if (r) navigator.vibrate?.(6);
  }
  /* A finger going by sets the bars it passes swinging. */
  const strum = (y, v) => { if (reduce) return; still = 0; for (const b of bars) { const d = (b.y - y) / 16; b.v += v * Math.exp(-d * d); } };

  /* Built for a choice of muscles once, ahead of time if there is time (readyNext, method.js). */
  let builtFor = "";
  const forWhat = selected => [selected.map(m => m.id + selection.priority(m.id)), view.w, view.h, document.fonts.status].join();
  function ahead(selected) {
    if (builtFor === forWhat(selected)) return false;
    const shut = el.hidden; el.hidden = false; used = false; held = null; build(selected); el.hidden = shut;
    return true;
  }
  function build(selected) {
    builtFor = forWhat(selected);
    end = q = 0; bars = []; point = null; read = null;
    fams = FAMS.map(f => ({ f, ms: selected.filter(m => m.family === f) })).filter(x => x.ms.length);
    el.innerHTML = fams.map(({ f, ms }, p) =>
      '<section class="wk-p" style="--fam:var(--' + FAMILIES[f].css + '-trace)"><h2 class="wk-t">What <em>' + TITLE[f] + '</em></h2><p class="wk-s"></p></section>' +
      ms.map(m => '<div class="wk-m" style="--fam:var(--' + FAMILIES[f].css + '-trace)" data-id="' + m.id + '" data-f="' + f + '"><span class="wk-n">' + m.name.replace(" ", "\u00a0") + '</span><span class="wk-l" aria-hidden="true">' +
        LV.map(l => "<i>" + l[1] + "</i>").join("") + '</span><b class="wk-v" aria-hidden="true"></b><input type="range" min="0" max="2" step="1" aria-label="' + m.name + '"></div>').join("")).join("") +
      '<p class="wk-sum"><span class="visually-hidden" aria-live="polite"></span><span class="wk-num" aria-hidden="true"></span><em aria-hidden="true">sets a week</em></p>' +
      '<p class="wk-say"></p>' + fams.map(({ f }) => '<p class="wk-tag" data-f="' + f + '">' + FAMILIES[f].name + '<span></span></p>').join("") + '<p class="wk-next"><b>II</b> Measure <em>is next.</em></p>';
    rows = [];
    el.querySelectorAll(".wk-tag").forEach((t, p) => { fams[p].tag = t; });
    const els = [...el.querySelectorAll(".wk-m")], pages = [...el.querySelectorAll(".wk-p")];
    fams.forEach((x, p) => { x.el = pages[p]; x.line = x.el.querySelector(".wk-s"); x.rows = x.ms.map(m => {
      const e = els[rows.length], lv = LV.findIndex(l => l[0] === selection.priority(m.id));
      const r = { m, p, e, lv, v: 0, vv: 0, peak: 0, peakTo: 0, h: 1, y: 0, open: 0, name: e.querySelector(".wk-n"), lvEl: e.querySelector(".wk-l"), num: e.querySelector(".wk-v"), range: e.querySelector("input"), seen: null };
      r.range.addEventListener("input", () => { set(r, +r.range.value); });
      r.range.addEventListener("focus", () => { if (r.p !== page) to(r.p); r.e.classList.toggle("ring", r.range.matches(":focus-visible")); });
      r.range.addEventListener("blur", () => r.e.classList.remove("ring"));
      e.dataset.lv = LV[lv][0]; r.range.value = lv;
      rows.push(r); return r; }); });
    fit(); count();
  }
  function fit() {
    wide = view.w; high = view.h; still = 0;
    const heads = fams.map(x => x.el.querySelector("h2"));      // sizes first, then everything measured
    for (const r of rows) r.name.style.fontSize = "40px";
    for (const t of heads) t.style.fontSize = "100px";
    for (const r of rows) {
      r.at = []; r.wide = r.name.offsetWidth;
      const ls = [...r.lvEl.children]; let x = 0;
      for (const j of [2, 1, 0]) { r.at[j] = x; x += ls[j].offsetWidth + 11; }      // in the order the finger meets them: Focus is furthest out
    }
    heads.map(t => Math.min(64, 100 * (W() - 62) / t.offsetWidth) + "px").forEach((size, i) => { heads[i].style.fontSize = size; });
    heads.map(t => t.offsetTop + t.offsetHeight + 8 + "px").forEach((top, i) => { fams[i].line.style.top = top; });
    if (end) { point = null; setWeek(); for (const b of bars) { b.on = true; b.f = 1; } }
  }

  /* ---------------------------------- numbers -------------------------------- */
  const now = r => r === held ? Math.round(r.v) : setsFor(r.m, r.lv);
  function nearest(r, v) { let b = 0; LV.forEach((_, i) => { if (Math.abs(setsFor(r.m, i) - v) < Math.abs(setsFor(r.m, b) - v)) b = i; }); return b; }
  /* A number whose digits roll to their place. */
  function roll(num, t) {
    if (num.dataset.n !== String(t.length)) { num.dataset.n = t.length; num.innerHTML = "≈\u2009" + [...t].map(() => '<span class="rd"><span>' + [..."0123456789"].map(d => "<i>" + d + "</i>").join("") + "</span></span>").join(""); }
    num.querySelectorAll(".rd > span").forEach((c, i) => c.style.setProperty("--d", t[i]));
  }
  /* The total; and each family's share of it. */
  function count() {
    const all = rows.reduce((a, r) => a + now(r), 0), num = el.querySelector(".wk-num"), t = String(all);
    if (all === total && num.firstChild) return;
    total = all;
    roll(num, t);
    el.querySelector(".visually-hidden").textContent = "About " + t + " sets a week";
    for (const x of fams) {
      const own = x.rows.reduce((a, r) => a + now(r), 0);
      x.line.innerHTML = x === fams[0] && !used ? "Pull a muscle out for more work,<br>press it in for less." : "≈ " + own + " of the week’s sets.";
    }
  }
  function set(r, i) {
    still = 0;
    i = clamp(i, 0, 2); used = true; idle = -1;
    if (r.lv !== i) { r.lv = i; selection.setPriority(r.m.id, LV[i][0]); navigator.vibrate?.(8); }
    r.e.dataset.lv = LV[i][0]; r.range.value = i; r.range.setAttribute("aria-valuetext", LV[i][1] + ", about " + setsFor(r.m, i) + " sets a week");
    count();
  }

  /* ---------------------------------- moving --------------------------------- */
  const top = () => .315 * H(), foot = () => Math.min(.85 * H(), H() - 116);
  /* Where the swells stand: a muscle on focus is given more of the height. */
  function place(snap, dt) {
    for (const x of fams) {
      const want = x.rows.map(r => .72 + .5 * clamp(r.v / 14, 0, 1.1)), sum = want.reduce((a, b) => a + b, 0), room = Math.min(foot() - top(), x.rows.length * H() * .185);
      let y = top();
      x.rows.forEach((r, i) => { r.h = want[i] / sum * room; r.y = y + r.h / 2; y += r.h; });
    }
  }
  /* How deep the colour is at a height of the family's own page. */
  function depth(x, y, bud) {
    let a = 0;
    for (const r of x.rows) {
      const d = y - r.y - r.peak, n = d / (r.h / 2), b = Math.exp(-Math.pow(Math.abs(n), n < 0 ? 2.9 : 2.3) * (n < 0 ? 1.5 : .95))      // full above and longer below, as a muscle's belly is;
      const w = r.v * unit() * b;
      a += w * w * w;
    }
    const d = (y + (STEP - 1) * H() - .015 * H()) / (.075 * H()), w = bud * Math.exp(-d * d);      // its first drop, seen from the family before
    a += w * w * w;
    return Math.cbrt(a);
  }
  function swim(dt) {
    if (!ripple || reduce) return;
    let live = 0;
    for (let n = 0; n < 4; n++) {
      const t = dt / 4;
      for (let i = 1; i <= N; i++) uv[i] += (2600 * (u[i - 1] - 2 * u[i] + u[i + 1]) - 60 * u[i] - 7 * uv[i]) * t;
      for (let i = 1; i <= N; i++) { u[i] += uv[i] * t; live = Math.max(live, Math.abs(u[i])); }
    }
    if (live < .04) { u.fill(0); uv.fill(0); ripple = false; }
  }
  const pluck = (y, v) => { if (reduce) return; ripple = true; for (let i = 1; i <= N; i++) { const d = (i / N * H() - y) / 34; uv[i] += v * Math.exp(-d * d); } };

  function frame(dt, kk) {
    if (kk !== k || held || q !== end || ripple || s !== page || (idle >= 0 && page === 0 && !used)) still = 0;
    if (still > 3) return;                    // nothing is moving: nothing is drawn
    k = kk; dt = Math.min(dt, 1 / 30);
    const off = held === "page" ? pulled : 0;
    if (held !== "page") { const a = 120 * (page - s) - 21 * sv; sv += a * dt; s += sv * dt; if (reduce) { s = page; sv = 0; } } else s = clamp(page - off / (STEP * H()), -.12, fams.length - .88);
    const grown = clamp((k - .3) / .7, 0, 1);
    rows.forEach((r, i) => {
      const order = r.p ? 1 : clamp(grown * 2.2 - fams[0].rows.indexOf(r) * .22, 0, 1), goal = r === held ? r.to : setsFor(r.m, r.lv) * (order > 0 ? 1 : 0);
      const a = (r === held ? 620 : 150) * (goal - r.v) - (r === held ? 44 : 13) * r.vv;
      r.vv += a * dt; r.v = Math.max(0, r.v + r.vv * dt);
      if (reduce) { r.v = goal; r.vv = 0; }
      r.peak += ((r === held ? r.peakTo : 0) - r.peak) * (1 - Math.exp(-dt * 9));
      r.open += ((r === held ? 1 : 0) - r.open) * (1 - Math.exp(-dt * (r === held ? 14 : 7)));
    });
    if (idle >= 0 && k === 1 && !held && page === 0 && !used && (idle += dt) > 3.5) { idle = -1; if (!reduce) fams[0].rows[0].vv += 46; }      // once: the first swell breathes out, as if pulled
    if (q !== end) q = reduce ? end : end ? Math.min(1, q + dt / 2.5) : Math.max(0, q - dt / .95);
    if (!held && Math.abs(page - s) < 2e-4 && Math.abs(sv) < 2e-3) { s = page; sv = 0; }
    let moving = swing(dt);
    for (const r of rows) { const goal = setsFor(r.m, r.lv); if (r !== held && Math.abs(r.v - goal) < .004 && Math.abs(r.vv) < .03) { r.v = goal; r.vv = 0; } else moving = true; if (r.open < .004) r.open = 0; else moving = true; if ((r.dim ?? 1) > .99) r.dim = 1; else moving = true; if (Math.abs(r.peak) < .1) r.peak = 0; else moving = true; }
    still = moving || ripple || k < 1 || s !== page ? 0 : still + 1;
    place(); swim(dt); draw(); words();
  }

  /* How far down the wave is, and the bars it has freed. */
  const wave = () => room ? lerp(room.top - 4, room.foot + 8, clamp((q - .4) / .5, 0, 1)) : 0;
  function swing(dt) {
    if (!q) return false;
    const at = q < .4 ? -1e4 : wave(); let live = false;
    const want = point ? 1 : 0; pk += (want - pk) * (1 - Math.exp(-dt * 12)); if (Math.abs(want - pk) < .01) pk = want; else live = true;
    for (const b of bars) {
      if (b.y < at !== b.on) { b.on = !b.on; b.f = reduce ? 1 : .06; b.v = 0; }
      if (!b.on) continue;
      const goal = b.r === point ? 1.16 : 1;
      for (let n = 0; n < 2; n++) { b.v += (300 * (goal - b.f) - 15 * b.v) * dt / 2; b.f += b.v * dt / 2; }
      if (reduce || Math.abs(goal - b.f) < .002 && Math.abs(b.v) < .02) { b.f = goal; b.v = 0; } else live = true;
    }
    return live;
  }
  /* How deep the colour is while the view draws back: each swell on its way from its own page to its place in the week. */
  function deep(x, y, e, o, bud) {
    let a = 0;
    for (const r of x.rows) {
      if (!r.h1) continue;
      const n = (y - lerp(r.y + o, r.y1, e)) / (lerp(r.h, r.h1, e) / 2), w = r.v * unit() * lerp(1, DEEP, e) * Math.exp(-Math.pow(Math.abs(n), lerp(n < 0 ? 2.9 : 2.3, 7, e)) * lerp(n < 0 ? 1.5 : .95, .34, e));      // a belly on its page; here nearly even, its shoulders soft
      a += w * w * w;
    }
    return Math.cbrt(a);
  }
  function drawWeek(w, h) {
    const e = ease(clamp(q / .5, 0, 1)), at = q < .4 ? -4 : wave();
    if (at < room.foot + 8) {
      g.save(); g.beginPath(); g.rect(0, at, w + 4, h + 8 - at); g.clip();
      fams.forEach((x, p) => {
        const o = (p - s) * STEP * h;
        g.beginPath(); g.moveTo(w + 2, -4);
        for (let y = -4; y <= h + 4; y += 2) { const d = deep(x, y, e, o, 0); g.lineTo(w - d + (d < .4 ? 1 : 0), y); }
        g.lineTo(w + 2, h + 4); g.closePath(); g.fillStyle = hue(x.f); g.fill();
      });
      g.restore();
    }
    const thick = Math.max(1, Math.min(Math.round(room.pitch * .62 * room.dpr) / room.dpr, 7));
    g.lineWidth = thick; g.lineCap = "round";
    for (const x of fams) for (const r of x.rows) {
      g.globalAlpha = r === point ? 1 : lerp(1, .3, pk);
      g.strokeStyle = r.lv === 2 ? hue(x.f) : pale(x.f, r.lv ? .56 : .72);
      if (!r.lv) { g.lineCap = "butt"; g.setLineDash([2.5, 2.5]); } else { g.lineCap = "round"; g.setLineDash([]); }
      g.beginPath();
      for (const b of bars) if (b.r === r && b.on) { g.moveTo(w - Math.max(2, b.d * b.f), b.y); g.lineTo(w + thick, b.y); }
      g.stroke();
    }
    g.globalAlpha = 1; g.setLineDash([]);
  }

  function draw() {
    tell(held && held.m ? held : null);
    const dpr = Math.min(q ? 3 : 2, devicePixelRatio || 1), w = W(), h = H();      // the week's bars are fine: every dot the screen has
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    if (q > 0) return drawWeek(w, h);
    const e = ease(clamp(k * 1.15, 0, 1)), bud = w * .2 * clamp(k * 3 - 2, 0, 1);
    const band = k < 1 ? softBand(e) : null;
    fams.forEach((x, p) => {
      const o = (p - s) * STEP * h;
      if (o > h * 1.3 || o < -h * 1.1) return;
      g.beginPath(); g.moveTo(w + 2, -4);
      for (let y = -4; y <= h + 4; y += 3) {
        const i = clamp(y / h * N, 0, N), j = Math.floor(i), ry = lerp(u[j], u[Math.min(N, j + 1)], i - j);
        let d = depth(x, y - o, p ? bud : 0);
        d += ry * clamp(d / 40, 0, 1);
        if (!p && k < 1) d = lerp(band[clamp(Math.round(y) + 200, 0, band.length - 1)], d, e);
        g.lineTo(w - Math.max(0, d) + (d < .4 ? 1 : 0), y);
      }
      g.lineTo(w + 2, h + 4); g.closePath(); g.fillStyle = hue(x.f); g.fill();
    });
  }
  /* What You have chosen leaves here: the near edge of the band by the marble. */
  function bandAt(y, e) {
    if (!from0) return 0;
    const b = from0.base + e * 3 * H();                  // it runs down past the ground it stood on
    if (y > b) return 0;
    const i = Math.round((from0.base - Math.min(y, from0.base)) / 2);
    return from0.w[i] || 0;
  }
  /* The same edge down the whole screen, its corners softer the further it has come. */
  function softBand(e) {
    const n = Math.ceil(H()) + 400, r = Math.round(e * 110);
    let a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = bandAt(i - 200, e);
    for (let pass = 0; r && pass < 2; pass++) {
      const sum = new Float64Array(n + 1), b = new Float64Array(n);
      for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + a[i];
      for (let i = 0; i < n; i++) { const lo = Math.max(0, i - r), hi = Math.min(n, i + r + 1); b[i] = (sum[hi] - sum[lo]) / (hi - lo); }
      a = b;
    }
    return a;
  }
  function take(P, base) {
    const w = [];
    if (P) { const up = P.findIndex((p, i) => i && Math.abs(P[i - 1][1] - p[1]) > Math.abs(p[0] - P[i - 1][0]) * 1.1); P = P.slice(Math.max(0, up)); base = P[0][1]; }      // from where it starts to climb
    if (P) for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i], a = Math.round((base - Math.max(y0, y1)) / 2), b = Math.round((base - Math.min(y0, y1)) / 2);
      for (let j = Math.max(0, a); j <= b; j++) w[j] = Math.max(w[j] || 0, W() - Math.min(x0, x1));
    }
    for (let j = 1; j < w.length; j++) if (w[j] === undefined) w[j] = w[j - 1];
    if (w[0] === undefined) w[0] = w[1] || 0;
    from0 = { w, base };
  }

  function words() {
    const h = H(), w = W(), un = unit(), gone = clamp(1 - q * 7, 0, 1);
    fams.forEach((x, p) => {
      const d = p - s, inn = p ? 1 : clamp(k * 2.6 - 1.4, 0, 1);
      x.el.style.visibility = Math.abs(d) > .6 || !gone ? "hidden" : "";
      x.el.style.transform = "translateY(" + (d * STEP * h + (1 - inn) * 18).toFixed(1) + "px)";
      x.el.style.opacity = (gone * inn * clamp(1 - Math.abs(d) * 2.6, 0, 1)).toFixed(3);
      x.rows.forEach((r, i) => {
        const y = r.y + d * STEP * h, on = gone > 0 && y > -60 && y < h + 60, rin = p ? 1 : clamp(k * 3 - 1.5 - i * .16, 0, 1);
        r.e.style.visibility = on ? "" : "hidden";
        if (!on) return;
        const fade = gone * rin * clamp(1 - Math.abs(d) * 1.7, 0, 1) * (Math.abs(d) > .004 ? clamp((h - 112 - y) / 50, 0, 1) : 1), dep = Math.max(0, r.v) * un, t = clamp(r.v / 14, 0, 1.06);
        const size = Math.min(lerp(17, 60, Math.pow(t, .85)), r.h * .53, 40 * (w - Math.max(dep, depth(x, r.y - 14, 0)) - 40) / (r.wide * 1.07)), low = clamp(size * .36 + 4, 12, 24);
        r.e.style.transform = "translateY(" + y.toFixed(1) + "px)"; r.e.style.opacity = fade.toFixed(3);
        const wt = Math.round(lerp(300, 620, clamp((r.v - setsFor(r.m, 0)) / Math.max(1, setsFor(r.m, 2) - setsFor(r.m, 0)), 0, 1)) / 10) * 10;
        if (r.wt !== wt) { r.wt = wt; r.name.style.fontWeight = wt; }      // as heavy as its work
        r.dim = lerp(r.dim ?? 1, held && held.m && held !== r ? .28 : 1, .2); r.e.style.opacity = (fade * r.dim).toFixed(3);
        r.name.style.transform = "translate(" + ((1 - rin) * -16).toFixed(1) + "px," + (-low * .55).toFixed(1) + "px) translateY(-50%) scale(" + (size / 40).toFixed(4) + ")";
        r.lvEl.style.transform = "translateY(" + (low * .9).toFixed(1) + "px)";
        const cur = r === held ? nearest(r, r.to) : r.lv;
        [...r.lvEl.children].forEach((l, j) => {
          l.style.transform = "translateX(" + (r.at[j] * r.open).toFixed(1) + "px)";
          const o = j === cur ? 1 : (.6 * r.open).toFixed(2), key = cur + "/" + o;
          if (l._k !== key) { l._k = key; l.classList.toggle("cur", j === cur); l.style.setProperty("--o", o); }
        });
        const n = r === held ? Math.round(clamp(r.v, setsFor(r.m, 0), setsFor(r.m, 2))) : Math.round(r.v);
        if (n !== r.seen) { r.seen = n; r.num.textContent = n || ""; if (r === held) count(); }
        const fs = clamp(12 + dep * .33, 19, 70);
        const z = (fs / 70).toFixed(3);
        r.num.style.transform = "translate(" + -Math.min(20, dep * .2).toFixed(1) + "px," + (r.peak).toFixed(1) + "px) translateY(-50%) scale(" + z + ")";
      });
    });
    // the number is What you have chosen's own until it has arrived here (focus.js); its label comes in beside it
    el.querySelector(".wk-num").style.visibility = k < 1 ? "hidden" : ""; el.querySelector(".wk-sum em").style.opacity = (gone * clamp(k * 3 - 2, 0, 1)).toFixed(3);
    // the total goes up to the head of the week
    const num = part("num"), e = ease(clamp(q / .55, 0, 1)), low = q ? wave() : 0;
    num.style.transform = q ? "translateY(" + (e * (room.t - num.offsetParent.offsetTop - num.offsetTop)).toFixed(1) + "px) scale(" + lerp(1, room.z, e).toFixed(4) + ")" : "";
    const come = (c, v) => { const x = typeof c === "string" ? part(c) : c; x.style.visibility = v > 0 ? "visible" : "hidden"; x.style.opacity = v.toFixed(3); };
    come("say", clamp((q - .42) / .16, 0, 1)); come("next", clamp((q - .88) / .12, 0, 1));
    for (const x of fams) come(x.tag, q < .4 ? 0 : clamp((low - x.y1) / 50, 0, 1) * lerp(1, point && point.p === fams.indexOf(x) ? 1 : .4, pk));
  }

  /* ----------------------------------- touch --------------------------------- */
  let pulled = 0, start = 0, x0 = 0, v0 = 0, lastX = 0, lastT = 0, speed = 0;
  const rowAt = y => { const x = fams[page]; let b = x.rows[0]; for (const r of x.rows) if (Math.abs(y - r.y) < Math.abs(y - b.y)) b = r; return Math.abs(y - b.y) < b.h * .62 ? b : null; };
  const touch = {
    down(x, y) { start = y; x0 = x; idle = -1; speed = 0; },
    grab() { if (k < 1) return false; if (end) { if (q < 1) return false; pointAt(start); held = "bars"; return true; } const r = rowAt(start); if (!r) return false; held = r; v0 = r.v; r.to = r.v; lastT = performance.now(); lastX = 0; return true; },
    drag(dx, y) {
      if (!held && !touch.grab()) return;
      if (held === "page") return;
      if (held === "bars") return pointAt(y);
      const r = held, t = performance.now(), lo = setsFor(r.m, 0), hi = setsFor(r.m, 2);
      // a small muscle's swell has less way to go, so the finger has to go a little further for it
      let v = v0 - dx / Math.max(unit(), 46 / Math.max(1, (hi - lo) / 2));
      speed = lerp(speed, (lastX - dx) / Math.max(1, t - lastT), .4); lastX = dx; lastT = t;
      if (v > hi) v = hi + (v - hi) * .28; else if (v < lo) v = lo - (lo - v) * .28;
      const before = nearest(r, r.to);
      r.to = v; r.peakTo = clamp(y - r.y, -r.h * .3, r.h * .3);
      const after = nearest(r, v);
      if (after !== before) { navigator.vibrate?.(8); pluck(r.y, after > before ? 130 : -130); }
    },
    pull(dy) { if (k < 1) return; if (end) { if (q === 1) strum(start + dy, (x0 > W() * .4 ? 5 : 2.4)); return; } if (!held) held = "page"; if (held === "page") pulled = dy; },
    up() {
      if (!held) return;
      const r = held; held = null;
      if (r === "bars") return pointAt(null);
      if (r === "page") { pulled = 0; sv = 0; return; }
      const i = nearest(r, clamp(r.to, 0, 99) + clamp(speed * 3.2, -4, 4));
      pluck(r.y, (setsFor(r.m, i) - r.v) * 26);
      set(r, i);
    },
    /* A touch takes it to the next: out to Focus, then in to Maintain, and back. */
    tap(x, y) {
      if (end) {
        if (q < 1) return;
        if (y > part("next").offsetTop - 14) return Focus.go(1);
        const was = point; pointAt(y); if (point === was) pointAt(null); else strum(y, 4);
        return;
      }
      const sum = el.querySelector(".wk-sum").getBoundingClientRect();
      if (y > sum.top - 6 && x < sum.right + 20) return Focus.go(1);
      const r = rowAt(y); if (!r || k < 1) return;
      const i = (r.lv + 1) % 3; pluck(r.y, (setsFor(r.m, i) - r.v) * 22); set(r, i);
    }
  };
  /* The week's bars as they stand, for the screen after: how far each comes in from the edge, its height, thickness and colour. */
  function strands() {
    const mixed = (f, k) => rgb(hue(f)).map((v, i) => Math.round(lerp(paper[i], v, k))), w = Math.max(1, Math.min(Math.round(room.pitch * .62 * room.dpr) / room.dpr, 7));
    return bars.map(b => ({ d: Math.max(2, b.d), y: b.y, w, c: mixed(b.x.f, b.r.lv === 2 ? 1 : b.r.lv ? .56 : .72) }));
  }
  function to(p) { still = 0; end = 0; page = clamp(p, 0, fams.length - 1); idle = -1; }
  /* The whole week at once, its bars standing: what a later stage has behind it after a reload. */
  function settle() { for (const r of rows) r.v = setsFor(r.m, r.lv); page = s = fams.length - 1; end = q = k = 1; count(); fit(); }
  return { el, canvas, ghost, roll, touch, frame, take, to, fit, ahead, strands, settle,
    start(selected) { const ready = builtFor === forWhat(selected); page = 0; s = sv = 0; used = false; idle = 0; held = null; u.fill(0); uv.fill(0); if (!ready) { total = null; build(selected); } builtFor = ""; },      // once begun, it is no longer as it was built
    go(d) {
      if (end) {
        still = 0; pointAt(null);
        if (d < 0) { end = 0; readOut(); total = null; count(); } else if (q === 1) { Focus.park(); Ring.open(strands()); }      // on into Measure (ring.js)
        return true;
      }
      if (page + d < 0) return false;
      if (page + d >= fams.length) { if (q > 0) return true; still = 0; end = 1; place(); setWeek(); return true; }
      to(page + d); return true;
    },
    get page() { return page; }, get held() { return held; }, get state() { return { page, s, total, end, q, still, point: point && point.m.name, pitch: room && room.pitch, bars: bars.length, rows: rows.map(r => [r.m.name, LV[r.lv][0], +r.v.toFixed(2)]) }; } };
})();
