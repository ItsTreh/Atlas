/* ATLAS on a phone: what Measure, Nutrition and the Week plan are drawn with.

   A shape stands round the marble in cm (the floor at 0, +z toward the viewer
   at az 0) and is seen through the same camera, so the two never part. What is
   behind the figure goes on one canvas and what is in front of it on another.
   Over them stand the words, a card at a time. */
"use strict";
const Scene = (() => {
  const TAU = Math.PI * 2, RAD = Math.PI / 180, SERIF = '"Cormorant Garamond", Garamond, "Times New Roman", serif';
  const hex = h => [1, 3, 5].map(i => parseInt(h.trim().slice(i, i + 2), 16)), css = getComputedStyle(document.documentElement);
  const tone = n => hex(css.getPropertyValue("--" + n)), rgb = (c, a = 1) => a === 1 ? "rgb(" + c.join() + ")" : "rgba(" + c.join() + "," + a.toFixed(3) + ")";
  const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const GROUND = [237, 234, 228], LIGHT = [249, 245, 238], INK = tone("ink"), SOFT = tone("ink-soft"), FAINT = tone("ink-faint");
  /* A family's colour, as the shapes use it: its face, its inside and its outside in shade, pale, and dark enough to letter with. */
  const COLOUR = Object.fromEntries(["push", "pull", "legs", "core"].map(f => { const p = tone(f); return [f, { f, on: p, in: mixc(GROUND, p, .5), out: mixc(p, INK, .24), pale: mixc(GROUND, p, .22), paleIn: mixc(GROUND, p, .12), trace: tone(f + "-trace") }]; }));
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

  /* ---------------------------------- layers --------------------------------- */
  const canvas = cls => { const c = document.createElement("canvas"); c.className = "sc " + cls; c.hidden = true; return c; };
  const backC = canvas("sc-back"), frontC = canvas("sc-front"), el = document.createElement("div");
  el.className = "rm"; el.hidden = true;
  const under = document.createElement("div"); under.className = "rm rm-under"; under.hidden = true;      // words the marble stands before
  phone.insertBefore(under, document.getElementById("mount")); phone.insertBefore(backC, document.getElementById("mount")); phone.insertBefore(frontC, wordsEl); phone.insertBefore(el, document.querySelector(".mast"));
  const cb = backC.getContext("2d"), cf = frontC.getContext("2d");
  let W = innerWidth, H = innerHeight, dpr = 1, V = null, size = 1;
  function fit() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2.5, devicePixelRatio || 1);
    let anew = false; for (const c of [backC, frontC]) { const w = Math.round(W * dpr), h = Math.round(H * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; anew = true; } }
    return anew;
  }
  /* Nothing of the screens before stays when a room is opened from outside. */
  function show(on) {
    wake(4); backC.hidden = frontC.hidden = el.hidden = under.hidden = !on; if (!on) return;
    fit(); shapeEl = null; retireMarks(); wordsEl.classList.add("out"); setCut(null); sculpt.setHighlight(null); Threads.clear();
  }
  function clear() { calm = sum === was ? calm + 1 : 0; was = sum; sum = 0; for (const c of [cb, cf]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, backC.width, backC.height); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.lineJoin = "round"; } }

  /* ---------------------------------- camera --------------------------------- */
  /* From an eye `up` cm over the floor and `off` cm from the axis, looking `e` degrees down; the axis at height `ty` there stands at (x, y) of the screen. */
  const eye = ({ az = 0, up, off, e, x = .5, y = .5, fov = 52 }) => { const d = off / Math.cos(e * RAD); return { az, e, ty: up - d * Math.sin(e * RAD), d, cx: x * W, cy: y * H, f: focalOf(H, fov) }; };
  const mixShot = (A, B, k) => { const o = {}; for (const n of ["e", "ty", "cx", "cy", "f"]) o[n] = lerp(A[n], B[n], k); o.az = lerp(A.az, turnTo(A.az, B.az), k); o.d = lerp(A.d / A.f, B.d / B.f, k) * o.f; return o; };
  /* Looks through a camera, at a figure `s` times the marble's size. */
  function look(c, s = 1, turn = 0) { V = MEASURE_RING.view(c); size = s; filming = filmAs({ az: c.az + turn, el: c.e, ty: c.ty / s, d: c.d / s, x: c.cx, y: c.cy, focal: c.f, roll: 0 }); curCam = { az: c.az + turn, el: c.e, ty: c.ty / s, d: c.d / s, x: c.cx / W, y: c.cy / H, f: 2 * Math.atan(H / 2 / c.f) / RAD }; }
  const P = (x, y, z) => MEASURE_RING.project(V, x, y, z);

  /* ----------------------------------- resting --------------------------------- */
  /* A room paints two sheets as large as the screen, so it paints only while something moves: whatever is on its way to somewhere
     (spring, near) says so, and what goes by the clock alone says it itself (stir). Then it looks up four times a second. */
  let awake = 4, still = 0, unseen = 0;                              // seconds it still paints for; since anything moved; since it last looked
  const wake = (s = 1.2) => { awake = Math.max(awake, s); };
  const stir = () => { still = 0; wake(); };
  function tick(r, dt) {
    settle(performance.now());
    if (down) stir();
    unseen += dt; still += dt; if (awake <= 0 && unseen < .25) return;
    const by = unseen; unseen = 0; awake -= by; r.frame(by);
  }
  for (const e of ["keydown", "wheel", "input", "focusin", "resize", "visibilitychange"]) addEventListener(e, () => wake(), true);
  document.fonts.addEventListener("loadingdone", () => wake()); for (const c of [backC, frontC]) c.addEventListener("contextrestored", () => wake());

  /* The drawing waits for the sculpture's own frame, so the shapes never trail the body; when that stands still there is none to wait for. */
  let paint = null, due = false, filming = false;
  const onFrame0 = sculpt.onFrame;
  sculpt.onFrame = () => { onFrame0(); if (due) flush(); };
  function flush() { due = false; if (paint) paint(); }
  function draw(fn) { if (due) flush(); paint = fn; if (awake <= 0) return; if (filming) due = true; else flush(); }

  /* ---------------------------------- shapes --------------------------------- */
  const poly = (c, pts, fill, a = 1) => { c.globalAlpha = a; c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.fill(); c.globalAlpha = 1; };
  const widths = new Map(), ruler = document.createElement("canvas").getContext("2d");
  document.fonts.ready.then(() => { widths.clear(); cuts.clear(); });
  function measure(str, font) { const k = font + str; if (!widths.has(k)) { ruler.font = font.replace("%", "100px") + SERIF; const chs = [...str]; widths.set(k, chs.map((ch, i) => (ruler.measureText(chs.slice(i, i + 2).join("")).width - (i + 1 < chs.length ? ruler.measureText(chs[i + 1]).width : 0)) / 100)); } return widths.get(k); }
  /* Every letter on a shape is drawn with these two. While they move, letters are pictures of themselves: set as type, each size and
     slant they pass through is made anew by the browser, every frame, and a phone can't keep up. Once they all stand still they are type again. */
  const cuts = new Map(), known = new Map(), CUT = [56, 140, 350];
  let penFont = "", penCol = "", steady = false, sum = 0, was = 0, calm = 0;
  function pen(c, font, col) {
    penFont = font.replace("%", "100px") + SERIF; penCol = rgb(col); c.font = penFont; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = penCol;
    const n = known.get(penCol) || 0; if (n < 9) known.set(penCol, n + 1); steady = n > 5;                 // a colour on its way to another is not worth a picture
  }
  function picture(ch, px) {
    const n = px <= CUT[0] ? 0 : px <= CUT[1] ? 1 : 2, key = n + penFont + penCol + ch; if (cuts.has(key)) return cuts.get(key); if (cuts.size > 600) cuts.clear();
    ruler.font = penFont; ruler.textAlign = "center"; const m = ruler.measureText(ch), k = CUT[n] / 100, l = Math.ceil(m.actualBoundingBoxLeft) + 3, t = Math.ceil(m.actualBoundingBoxAscent) + 3, img = document.createElement("canvas"), x = img.getContext("2d");
    img.width = Math.ceil((l + m.actualBoundingBoxRight + 4) * k); img.height = Math.ceil((t + m.actualBoundingBoxDescent + 4) * k);
    x.scale(k, k); x.font = penFont; x.textAlign = "center"; x.fillStyle = penCol; x.fillText(ch, l, t); const g = { img, x: -l, y: -t, w: img.width / k, h: img.height / k }; cuts.set(key, g); return g;
  }
  /* Makes the pictures of some words ahead of their moving, for letters about `px` dots large. True if there were any to make. */
  function cut(font, col, words, px) {
    pen(ruler, font, col); known.set(penCol, 9); const n = cuts.size;
    for (const ch of new Set(words)) if (ch !== " ") picture(ch, px); return cuts.size !== n;
  }
  /* A letter `y` hundredths of its size under its line, where the matrix puts it. */
  function ink(c, ch, y, a, b, d, e, f, g) {
    sum = (sum * 33 + Math.round((a + 3 * b + 5 * d + 7 * e) * 800) + Math.round((f + 3 * g) * 3)) | 0; c.setTransform(a, b, d, e, f, g);
    if (calm > 2 || !steady) return c.fillText(ch, 0, y);
    const p = picture(ch, 100 * Math.max(Math.hypot(a, b), Math.hypot(d, e))); c.drawImage(p.img, p.x, p.y + y, p.w, p.h);
  }
  /* Words set along a line in the room, each letter standing on it in perspective.
     `at(s)` gives the place s cm along from the middle: where (o), the way it runs (t) and up (u); `a` how much is seen there. */
  function text(c, str, at, cm, col, { a = 1, font = "italic 500 % ", from = null, low = .3 } = {}) {
    if (a < .01 || cm < .2) return 0;
    const chs = [...str], ad = measure(str, font), all = ad.reduce((t, v) => t + v, 0) * cm;
    pen(c, font, col); let s = from == null ? -all / 2 : from;
    chs.forEach((ch, i) => {
      const w = ad[i] * cm, q = at(s + w / 2); s += w;
      if (ch === " " || !q) return;
      const v = (q.a ?? 1) * a; if (v < .01) return;
      const e = .5, [x, y, z] = q.o, p = P(x, y, z), T = P(x + q.t[0] * e, y + q.t[1] * e, z + q.t[2] * e), U = P(x + q.u[0] * e, y + q.u[1] * e, z + q.u[2] * e), g = cm / 100 / e;
      if (p.z < 4) return;
      c.globalAlpha = Math.min(1, v);
      ink(c, ch, low * 100, dpr * (T.x - p.x) * g, dpr * (T.y - p.y) * g, -dpr * (U.x - p.x) * g, -dpr * (U.y - p.y) * g, dpr * p.x, dpr * p.y);
    });
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
    return all;
  }
  function shadow(a = 1, r = 34) {
    const o = P(0, 0, 0), ex = P(V.R[0] * r, 0, V.R[2] * r), ez = P(V.R[2] * r, 0, -V.R[0] * r), rx = Math.max(4, Math.hypot(ex.x - o.x, ex.y - o.y)), ry = Math.max(2, Math.hypot(ez.x - o.x, ez.y - o.y));
    if (o.z < 10 || a < .02) return;
    cb.save(); cb.globalAlpha = a; cb.translate(o.x, o.y); cb.scale(1, ry / rx);
    const g = cb.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, "rgba(36,32,27,.16)"); g.addColorStop(.5, "rgba(36,32,27,.056)"); g.addColorStop(1, "rgba(36,32,27,0)");
    cb.fillStyle = g; cb.beginPath(); cb.arc(0, 0, rx, 0, TAU); cb.fill(); cb.restore();
  }

  /* ---------------------------------- springs -------------------------------- */
  /* Moves o[k] toward `to`, `w` how quickly; keeps its speed beside it. `z` under 1 lets it go a little past. */
  function spring(o, k, to, w, dt, z = 1) {
    const v = "v_" + k; if (reduce || o[v] === undefined) { if (reduce) o[k] = to; o[v] = 0; if (reduce) return false; }
    for (let q = dt; q > 0; q -= 1 / 120) { const h = Math.min(1 / 120, q); o[v] += (w * w * (to - o[k]) - 2 * z * w * o[v]) * h; o[k] += o[v] * h; }
    const off = Math.abs(to - o[k]), on = off > 1e-3 || Math.abs(o[v]) > 1e-2;
    if (off > .002 * Math.max(1, Math.abs(to))) stir(); else if (on) wake(); else { o[k] = to; o[v] = 0; }      // it lands: an arch a hair before the marble is drawn on another sheet than one a hair behind it
    return on;
  }
  const near = (v, to, rate, dt) => { if (v !== to) stir(); return reduce || Math.abs(to - v) < 1e-3 ? to : v + (to - v) * (1 - Math.exp(-dt * rate)); };

  /* ----------------------------------- words --------------------------------- */
  /* One card at a time: the old one goes, the new one comes once `wait` has passed. */
  let card = null, orphan = null;      // a card with the focus on it that went before there was another: the next one takes it on
  function say(html, cls = "", wait = 260) {
    wake(4);
    const old = card, now = document.createElement("section");
    if (old) { old.classList.add("out"); old.inert = true; setTimeout(() => old.remove(), 420); }
    const at = document.activeElement, had = old && old.contains(at) || orphan && (at === document.body || orphan.contains(at)); orphan = null;
    now.className = "rm-s pre " + cls; now.innerHTML = html; el.appendChild(now); card = now; fitTitles(now); hands();
    if (had) { const t = now.querySelector("h1") || now.querySelector("p"); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }      // the focus goes on with the words
    const come = () => { void now.offsetWidth; now.classList.remove("pre"); };
    reduce || !wait ? come() : setTimeout(come, wait);
    return now;
  }
  /* What a keyboard or a screen reader takes hold of instead of the shapes: real sliders and buttons, out of sight and never met by a finger.
     A room lists its own (hands), is told what was done with one (hand) and which has the focus (feel). */
  function hands() {
    const r = room(); if (!card || !r) return; const list = [...(!paged && r.hands ? r.hands() : []), { k: "next", label: "Next" }, { k: "back", label: "Back" }], key = list.map(q => q.k).join(); let box = card.querySelector(".rm-hands");
    if (!box) { box = document.createElement("div"); box.className = "rm-hands"; card.firstElementChild.after(box); }
    if (box.dataset.key !== key) { box.dataset.key = key; box.innerHTML = list.map(q => q.max == null ? '<button type="button" data-hand="' + q.k + '"></button>' : '<input type="range" data-hand="' + q.k + '" min="' + q.min + '" max="' + q.max + '">').join(""); }
    list.forEach((q, i) => { const b = box.children[i]; if (q.max == null) { if (b.textContent !== q.label) b.textContent = q.label; if (q.on != null) b.setAttribute("aria-pressed", String(q.on)); } else { b.value = q.value; b.setAttribute("aria-label", q.label); b.setAttribute("aria-valuetext", q.text); } });
  }
  const handOf = e => e.target.closest && e.target.closest("[data-hand]"), held = (e, on) => { const b = handOf(e); if (!b || !card || !card.contains(b)) return; const seen = on && b.matches(":focus-visible"); card.classList.toggle("handled", seen); if (room() && room().feel) room().feel(b.dataset.hand, seen); };
  el.addEventListener("input", e => { const b = handOf(e); if (b) room().hand(b.dataset.hand, +b.value); });
  el.addEventListener("focusin", e => held(e, true)); el.addEventListener("focusout", e => held(e, false));
  /* A title as large as its longest line allows, up to `data-max` px (64). */
  function fitTitles(box) {
    for (const t of box.querySelectorAll("[data-fit]")) { const max = +t.dataset.fit || 64; t.style.fontSize = "100px"; t.style.fontSize = Math.min(max, 100 * (W - 40) / t.offsetWidth).toFixed(1) + "px"; }
  }
  /* The words of a screen to come, set once out of sight while this one stands still: letters at a size the browser has not met are slow to set. */
  const setBefore = new Set();
  function ahead(html, cls, more) {
    const key = [cls, html, W, H, document.fonts.status].join("|"); if (setBefore.has(key)) return false; if (setBefore.size > 80) setBefore.clear(); setBefore.add(key);
    const box = document.createElement("section"); box.className = "rm-s pre " + cls; box.style.visibility = "hidden"; box.innerHTML = html; el.appendChild(box); fitTitles(box); if (more) more(box); void box.offsetHeight; box.remove(); return true;
  }
  const quiet = () => { wake(4); if (card) { const old = card; card = null; orphan = old.contains(document.activeElement) ? old : null; old.classList.add("out"); setTimeout(() => old.remove(), 420); } };
  /* What can be touched among the words: anything with data-act, its nearest one. */
  function hit(x, y, pad = 11) {
    let best = null, d = Infinity;
    for (const b of (card || el).querySelectorAll("[data-act]")) for (const r of b.getClientRects()) {
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), q = Math.hypot(dx, dy);
      if (q <= pad && q < d) { best = b; d = q; }
    }
    return best;
  }
  /* Words that do something are set in their sentence, so they are spans: a button would break the line round itself. */
  const act = (name, label, cls = "", more = "") => '<span role="button" tabindex="0" class="rm-a ' + cls + (label.replace(/<[^>]*>/g, "").length < 23 ? " nb" : "") + '" data-act="' + name + '"' + more + ">" + label + "</span>";
  /* A word that is changed where it stands: a touch takes the next, and a finger that slides along it goes both ways, a step every `per` px. */
  const dial = (name, label, per = 26) => act(name, label, "rm-dial", ' data-slide="' + per + '"');
  function grab(x, y) {
    const b = hit(x, y, 14); if (!b || !b.dataset.slide) return null;
    const per = +b.dataset.slide, name = b.dataset.act; let n = 0; b.classList.add("held");
    return { name, drag(dx) { const to = Math.round(dx / per); while (n !== to) { const d = Math.sign(to - n); n += d; room().act(name, b, d); } }, drop() { b.classList.remove("held"); } };
  }
  /* Changes a word where it stands, so that the finger on it keeps it. */
  function put(name, html) { for (const b of (card || el).querySelectorAll('[data-act="' + name + '"]')) if (b.innerHTML !== html && b.firstElementChild?.innerHTML !== html) b.innerHTML = '<span class="rm-w">' + html + "</span>"; }
  /* A press can set again the words its own button stands in: whoever pressed it with a keyboard or a screen reader is on it still, or on the title where it is gone. */
  function keep(b, fn) {
    const q = b.dataset.act ? '[data-act="' + b.dataset.act + '"]' : '[data-hand="' + b.dataset.hand + '"]', had = b === document.activeElement, i = had && card ? [...card.querySelectorAll(q)].indexOf(b) : -1;
    fn();
    if (!had || !card || document.activeElement !== document.body) return;
    const all = card.querySelectorAll(q), to = all[i] || all[0] || card.querySelector("h1") || card.querySelector("p");
    if (to) { if (to.tabIndex < 0) to.tabIndex = -1; to.focus({ preventScroll: true }); }
  }
  const press = b => { if (b && room() && room().act) keep(b, () => room().act(b.dataset.act, b)); };
  el.addEventListener("click", e => { const b = handOf(e), k = b && b.type === "button" && b.dataset.hand; if (k) return keep(b, () => k === "next" ? go(1) : k === "back" ? go(-1) : room().hand(k)); if (e.detail === 0) press(e.target.closest("[data-act]")); });      // the keyboard's way, and a screen reader's; a finger's is hit()
  el.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("span[data-act]")) { e.preventDefault(); e.stopPropagation(); press(e.target); } });

  /* A page of words: the room goes down out of sight and it takes the screen. A swipe goes on down a long one; the next closes it. */
  let paged = null;
  function page(html, closed, cls = "") {
    const c = say('<div class="rm-page">' + html + "</div>", cls, 320), box = c.firstChild; paged = { box, at: 0, deep: Math.max(0, box.offsetTop + box.offsetHeight + 26 - H), closed };
  }
  function turn(d) {
    const q = paged; if (!q) return;
    if (d > 0 && q.at < q.deep || d < 0 && q.at > 0) { q.at = clamp(q.at + d * H * .72, 0, q.deep); q.box.style.transform = "translateY(" + -q.at + "px)"; return; }
    shut();
  }
  function shut(quietly) { const q = paged; paged = null; if (q && !quietly) q.closed(); }

  /* A number whose digits roll when it changes. It arrives as it is: nothing counts up from nought. */
  function roll(num, t, about = "≈\u2009") {
    const shape = t.replace(/\d/g, "0"), digits = t.replace(/\D/g, "");
    if (num.dataset.n !== shape) {
      num.dataset.n = shape;
      num.innerHTML = about + [...t].map(ch => /\d/.test(ch) ? '<span class="rd"><span style="--d:' + ch + '">' + [..."0123456789"].map(d => "<i>" + d + "</i>").join("") + "</span></span>" : '<span class="rs">' + ch + "</span>").join("");
    } else num.querySelectorAll(".rd > span").forEach((c, i) => c.style.setProperty("--d", digits[i]));
    num.setAttribute("aria-label", "about " + t);
  }
  /* The next stage, named at the foot of a stage's last screen, and nowhere else. */
  const next = (n, name) => '<p class="rm-next"><b>' + n + "</b> " + name + " <em>is next.</em></p>";

  /* The planner keeps its last answer. Walking on asks it about the week with the meals in it, going back without: here it keeps the last few. */
  const plans = new Map(); let last = null, lending = false, lent = false, owed = null, owedAt = 0;
  routine.weekPlan = level => {
    const key = JSON.stringify(routine.planKey(level)); if (plans.has(key)) return last = plans.get(key); if (lending && last) { lent = true; return last; }
    if (plans.size > 7) plans.delete(plans.keys().next().value); const plan = routine.computeWeekPlan(); plans.set(key, plan); return last = plan;
  };
  /* Planning a week takes a phone a tenth of a second, and a finger on a dial would be held up by it at every notch. So `show` shows the
     change at once, with the week as it was last planned, and again with its own once the finger has paused. Nothing may be kept from the first. */
  function lend(show) {
    lending = true; lent = false; try { show(); } finally { lending = false; }
    owed = lent ? show : null; owedAt = performance.now();
  }
  /* True while `show` runs on a borrowed week, for what would take long to work out from it only to be thrown away. */
  const borrowed = () => lending && unplanned(() => { lent = true; });
  function settle(now = Infinity) { if (owed && now - owedAt > 300) { const show = owed; owed = null; show(); } }
  addEventListener("pointermove", () => { if (owed) owedAt = performance.now(); }, { passive: true });      // a slow finger has not paused
  /* Does something that asks for the week's plan, if that is not known yet: true if it was not. */
  const unplanned = fn => { if (plans.has(JSON.stringify(routine.planKey(routine.experience || DEFAULT_EXPERIENCE)))) return false; fn(); return true; };

  addEventListener("resize", () => { fit(); if (card) fitTitles(card); });
  return { tick, wake, stir, TAU, RAD, SERIF, GROUND, LIGHT, INK, SOFT, FAINT, COLOUR, mixc, rgb, fmt, esc, el, under, cb, cf, backC, frontC, show, clear, fit, eye, mixShot, look, P, draw, poly, text, pen, ink, measure, shadow, spring, near, say, cut, ahead, unplanned, lend, borrowed, settle, hands, quiet, hit, act, dial, grab, put, roll, next, fitTitles, page, turn, shut,
    get W() { return W; }, get H() { return H; }, get V() { return V; }, get dpr() { return dpr; }, get card() { return card; }, get paged() { return !!paged; }, get still() { return still; }, get awake() { return awake > 0; } };
})();
