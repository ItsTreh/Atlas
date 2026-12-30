/* Make it yours: sixteen portraits. The marble fills the screen, one muscle at
   a time, its name large across it. Swiped sideways, the camera walks round
   the body to the next and the names go by like a frieze, following the
   finger. A touch puts the muscle in view out, or back in: its lines are
   pulled off the stone (threads.js) and its name is left as an outline.

   This holds the camera and the words; what is chosen is the selection's. */
"use strict";
const Portraits = (() => {
  /* One walk round the body, down the front and up the back. az, el: where the
     eye stands; d: how far; mid: how much of the way out from the body's middle
     the shot is centred (1 the muscle itself, 0 between the two sides); rise: cm
     above its middle, where its middle is not what shows it best. */
  const SHOT = {
    "chest":      { az: 26,  el: 12,  d: 90,  mid: .25, rise: 2 },
    "shoulders":  { az: 58,  el: 12,  d: 88,  mid: 1.1, rise: 15 },
    "biceps":     { az: 30,  el: 4,   d: 88,  mid: .85 },
    "forearms":   { az: 52,  el: 8,   d: 88,  mid: .85 },
    "abs":        { az: 16,  el: -18, d: 88,  mid: 0 },
    "obliques":   { az: 48,  el: -12, d: 86,  mid: .6 },
    "quads":      { az: 26,  el: 14,  d: 92,  mid: .45 },
    "adductors":  { az: 10,  el: 14,  d: 84,  mid: .1 },
    "calves":     { az: 156, el: 12,  d: 84,  mid: .35 },
    "hamstrings": { az: 164, el: 4,   d: 88,  mid: .4 },
    "glutes":     { az: 148, el: -18, d: 94,  mid: .3 },
    "lower-back": { az: 168, el: 18,  d: 84,  mid: 0 },
    "lats":       { az: 146, el: 0,   d: 92,  mid: .45 },
    "upper-back": { az: 158, el: 8,   d: 88,  mid: .2, rise: -5 },
    "traps":      { az: 166, el: 20,  d: 86,  mid: 0, rise: -8 },
    "triceps":    { az: 124, el: 4,   d: 86,  mid: .8 }
  };
  const ORDER = Object.keys(SHOT), N = ORDER.length, F = 46, AIM = [.5, .44];
  const SCALE = 1.05;                            // how many lines the stone carries
  const COUNT = ["nothing", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
  const muscle = id => MUSCLES.find(m => m.id === id), mod = i => ((i % N) + N) % N;
  const amp = s => s.replace("&", "&amp;");
  const andList = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0] || "";

  const el = document.createElement("div");
  el.className = "pt"; el.hidden = true;
  el.innerHTML = '<div class="pt-top"><h1>Make it <em>yours.</em></h1><p aria-live="polite"><span></span> <button type="button" data-act="undo"></button><i></i></p></div>' +
    '<div class="pt-names" aria-hidden="true">' + ORDER.map(id => { const n = muscle(id).name.replace(" ", "\u00a0"); return '<div class="pt-n" style="--fam:var(--' + FAMILIES[muscle(id).family].css + '-trace)"><canvas></canvas><b>' + n + "</b></div>"; }).join("") + '</div><p class="pt-how" aria-hidden="true"></p>' +
    '<div class="pt-list" role="group" aria-label="Muscles">' + ORDER.map(id => '<button type="button" data-id="' + id + '">' + muscle(id).name + "</button>").join("") + '<button type="button" data-act="on"></button></div>';
  const $ = q => el.querySelector(q), topEl = $(".pt-top"), title = $("h1"), what = $(".pt-top span"), undo = $('[data-act="undo"]'), hint = $(".pt-top i"), how = $(".pt-how"), onward = $('[data-act="on"]');
  const names = [...el.querySelectorAll(".pt-n")].map(e => ({ e, solid: e.querySelector("b"), line: e.querySelector("canvas"), w: 0, k: 1 }));

  let p = 0, v = 0, to = 0, p0 = 0, dragging = false, was = [], lift = 0, bump = 0, chosen = new Set(), cams = [], fresh = true, seen = -1, told = 0;

  /* Where each portrait is taken from, for this screen: the muscle's own middle,
     as the sculpture has it, brought to the same place on the glass. */
  function frameAll() {
    if (!sculpt.flowFrames || !sculpt.size) return false;
    const C = sculpt.flowFrames.centers, { min, max } = sculpt.model.bounds, k = sculpt.scale, { cw, ch } = sculpt.size, wide = Math.max(1, (cw / ch) / (390 / 844));
    let az = null;
    cams = ORDER.map(id => {
      const s = SHOT[id], r = sculpt.muscleOf.indexOf(id), at = [min[0] + (max[0] - min[0]) / 2 + Math.abs(C[r * 4]) * s.mid, C[r * 4 + 1] + (s.rise || 0) * k, C[r * 4 + 2]];
      const c = { az: az = az === null ? s.az : turnTo(az, s.az), el: s.el, ty: (at[1] - min[1]) / k, d: s.d / Math.sqrt(wide), f: F };
      const m = camera0({ az: c.az, el: c.el, ty: c.ty * k, d: c.d * k, sx: .5, sy: .5, fov: F, roll: 0 }, sculpt.size).matrix;
      const q = i => m[i] * at[0] + m[4 + i] * at[1] + m[8 + i] * at[2] + m[12 + i], w = q(3);
      return { ...c, x: AIM[0] - q(0) / w / 2, y: AIM[1] + q(1) / w / 2 };
    });
    return true;
  }
  function cam() {
    if (!cams.length && !frameAll()) return { az: 24, el: 10, ty: 120, d: 110, x: .5, y: .5, f: F };
    const a = Math.floor(p), e = p - a, c = mixCam(cams[mod(a)], cams[mod(a + 1)], e);
    c.d *= (1 + .3 * Math.pow(Math.sin(Math.PI * e), 2)) * (1 - .035 * Math.sin(Math.PI * bump));      // a step back on the way, as one does
    return c;
  }
  const GAP = () => view.w * .1;
  /* The outline of a name left out. Stroked text shows where a letter's own strokes
     cross, so each name is drawn thick and its inside then taken away. */
  function outline(n) {
    const cv = n.line, g = cv.getContext("2d", { willReadFrequently: true }), dpr = Math.min(3, devicePixelRatio || 1), pad = 8, h = n.solid.offsetHeight, text = n.solid.firstChild, cs = getComputedStyle(n.solid), left = n.solid.getBoundingClientRect().left, r = document.createRange();
    cv.width = (n.w + pad * 2) * dpr; cv.height = (h * 1.5 + pad * 2) * dpr;
    Object.assign(cv.style, { left: -pad + "px", top: -pad + "px", width: cv.width / dpr + "px", height: cv.height / dpr + "px" });
    g.scale(dpr, dpr); g.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily; g.lineJoin = "round"; g.lineWidth = 2.5; g.strokeStyle = getComputedStyle(el).color; g.fillStyle = "#000";
    const m = g.measureText("x"), asc = m.fontBoundingBoxAscent, base = pad + (h - asc - m.fontBoundingBoxDescent) / 2 + asc;
    const at = [...text.data].map((c, i) => { r.setStart(text, i); r.setEnd(text, i + 1); return [c, pad + r.getBoundingClientRect().left - left]; });
    for (const [c, x] of at) g.strokeText(c, x, base);
    g.globalCompositeOperation = "destination-out";
    for (const [c, x] of at) g.fillText(c, x, base);
  }
  let fitBy = "";
  function fit() {
    cams = []; quietAt = 0;
    while (ahead());
  }
  /* The names are set, and their outlines drawn, one at a time while Programs stands
     still (focus.js): all sixteen on the way here held the screen for a moment. True
     while there are more. */
  function ahead() {
    const by = [view.w, devicePixelRatio, document.fonts.status].join(); if (by !== fitBy) { fitBy = by; for (const n of names) n.set = false; }
    const n = names.find(n => !n.set); if (!n) return false;
    const shut = el.hidden; el.hidden = false; n.set = true;
    n.e.style.fontSize = "100px"; n.w = n.solid.offsetWidth; n.size = Math.min(view.w * .34, 100 * (view.w - 66) / n.w); n.e.style.fontSize = n.size.toFixed(1) + "px"; n.w *= n.size / 100;
    outline(n); n.last = null; el.hidden = shut;
    return true;
  }
  function start() {
    const first = ORDER.findIndex(id => chosen.has(id));
    p = to = Math.max(0, first); v = bump = lift = 0; fresh = true; seen = -1; fit();
  }
  const now = () => ORDER[mod(Math.round(p))];

  const hand = {
    down() { p0 = p; dragging = false; was = [[performance.now(), 0]]; },
    /* The names go with the finger, exactly. */
    drag(dx) {
      dragging = true; v = 0;
      let a = Math.floor(p0), x = -dx + (p0 - a) * (names[mod(a)].w + GAP());
      while (x < 0) { a--; x += names[mod(a)].w + GAP(); }
      while (x >= names[mod(a)].w + GAP()) { x -= names[mod(a)].w + GAP(); a++; }
      p = a + x / (names[mod(a)].w + GAP());
      was.push([performance.now(), p]); if (was.length > 6) was.shift();
    },
    drop(dx) {
      dragging = false;
      const a = was.length > 2 ? was[1] : null, b = was[was.length - 1], dt = a ? b[0] - a[0] : 0;
      v = dt > 0 && performance.now() - b[0] < 70 ? clamp((b[1] - a[1]) / dt * 1000, -9, 9) : 0;
      const home = Math.round(p0), far = Math.round(p + v * .16);
      to = far === home && (Math.abs(dx) > innerWidth * .16 || Math.abs(v) > .8) ? home - Math.sign(dx) : clamp(far, home - 3, home + 3);
    },
    pull(dy) { lift = dy; }
  };
  function step(dt) {
    if (bump) bump = Math.max(0, bump - dt / .55);
    if (dragging) return;
    if (reduce) { p = to; v = 0; return; }
    if (p === to && !v) return;
    for (let n = 0; n < 2; n++) { v += (58 * (to - p) - 14.5 * v) * dt / 2; p += v * dt / 2; }
    if (Math.abs(to - p) < 5e-4 && Math.abs(v) < 5e-3) { p = to; v = 0; }
  }
  const nudge = d => { to = Math.round(to) + d; };
  const goTo = id => { const i = ORDER.indexOf(id), a = Math.round(p); let d = mod(i - a); if (d > N / 2) d -= N; to = a + d; };

  function paint(dt, show, leaving) {
    el.hidden = !show;
    if (!show) { fresh = true; return; }
    const out = q => 1 - Math.pow(1 - clamp(q, 0, 1), 3), inn = leaving ? clamp((show - .55) / .45, 0, 1) : out((show - .45) / .5);
    topEl.style.opacity = inn.toFixed(3); topEl.style.transform = "translateY(" + ((1 - inn) * 18).toFixed(1) + "px)";
    const a = Math.floor(p), e = p - a, far = names[mod(a)].w + GAP();
    let x = -e * far - (names[mod(a - 1)].w + GAP());
    const on = new Map();
    for (let i = a - 1; i <= a + 3; i++) { on.set(mod(i), [x, Math.abs(i - p)]); x += names[mod(i)].w + GAP(); }
    names.forEach((n, i) => {
      const q = on.get(i);
      n.e.style.visibility = q ? "" : "hidden";
      const want = chosen.has(ORDER[i]) ? 1 : 0;
      if (fresh || reduce) n.k = want; else if (n.k !== want) n.k = clamp(n.k + Math.sign(want - n.k) * dt / .62, 0, 1);
      if (n.last !== n.k) { n.last = n.k; const gone = (1 - ease(n.k)) * 1.08 - .04; n.solid.style.clipPath = "inset(-30% " + (gone * 100).toFixed(2) + "% -30% -6%)"; n.line.style.clipPath = "inset(0 0 0 " + Math.max(0, n.w * (1 - gone) + 8).toFixed(1) + "px)"; }
      if (!q) return;
      n.e.style.transform = "translate(" + (20 + q[0] + (1 - inn) * view.w * .35).toFixed(1) + "px," + (lift * .5).toFixed(1) + "px)";
      n.e.style.opacity = (inn * lerp(1, .34, clamp(q[1], 0, 1))).toFixed(3);
    });
    fresh = false;
    const j = mod(Math.round(p)), off = Math.abs(p - Math.round(p));
    if (j + (chosen.has(ORDER[j]) ? 100 : 0) !== seen) { seen = j + (chosen.has(ORDER[j]) ? 100 : 0); how.textContent = chosen.has(ORDER[j]) ? "Touch to leave it out." : "Touch to bring it in."; }
    how.style.opacity = (inn * clamp(1 - off * 3.4, 0, 1) * (told > 1 ? 0 : 1)).toFixed(3);      // said until it has been done twice
    how.style.transform = "translateY(" + (lift * .5).toFixed(1) + "px)";
  }
  /* How much each muscle's lines stand out: the one in view is drawn darker than its neighbours. */
  const tone = id => { let d = Math.abs(mod(ORDER.indexOf(id) - p + N / 2) - N / 2); return clamp(1 - d, 0, 1); };

  function say(selection, touched) {
    chosen = new Set(selection.ids);
    if (touched) { bump = 1; told++; }
    const n = selection.size, src = selection.source(), low = a => a.map(m => m.name.toLowerCase());
    let t = "Nothing is chosen.", u = "Start over";
    if (src.kind === "program") t = amp(src.program.name) + ", ready as it is.";
    else if (src.kind === "modified") {
      const a = low(src.added), r = low(src.removed), q = amp(src.program.name);
      t = q + (r.length ? " without " + andList(r) : "") + (a.length ? (r.length ? ", with " : " with ") + andList(a) : "") + ".";
      if (t.length > 42) t = q + ", with " + COUNT[a.length + r.length] + " changes.";
      u = a.length ? "Back to " + q : r.length > 1 ? "Bring them back" : "Bring it back";
    } else if (n) t = "Your own selection.";
    const plain = src.kind === "program";
    quietAt = 0; put(what, t); put(undo, u); if (plain && undo === document.activeElement) { title.tabIndex = -1; title.focus({ preventScroll: true }); } undo.hidden = plain; hint.hidden = !plain; put(hint, "Swipe up to go on.");
    put(onward, n ? "Go on with " + COUNT[n] : "Choose at least one muscle to go on");
    for (const b of el.querySelectorAll("[data-id]")) b.setAttribute("aria-pressed", String(chosen.has(b.dataset.id)));
  }
  const put = (e, h) => { if (e.innerHTML !== h) e.innerHTML = h; };
  /* The stone's lines hold back behind the words at the top, down to here. */
  let quietAt = 0;
  const quiet = () => el.hidden ? 0 : quietAt ||= topEl.offsetTop + topEl.offsetHeight + 6;
  const refuse = () => { if (!reduce) what.animate([{ translate: "0" }, { translate: "9px" }, { translate: "-6px" }, { translate: "0" }], { duration: 320, easing: "ease-out" }); };
  const onUndo = (x, y) => { if (undo.hidden) return false; const r = undo.getBoundingClientRect(); return x > r.left - 14 && x < r.right + 14 && y > r.top - 12 && y < r.bottom + 14; };
  /* A name waiting at the edge can be touched to walk to it; the line that says swipe up goes on. */
  const onNext = (x, y) => { const n = names[mod(Math.round(p))], b = n.solid.getBoundingClientRect(); return y > b.top && y < b.bottom && x > b.right + GAP() * .5; };
  const onHint = (x, y) => { if (hint.hidden) return false; const r = hint.getBoundingClientRect(); return x < r.left + 190 && y > r.top - 6 && y < r.bottom + 14; };
  /* The lines thicken as the camera nears, a little less than it does. */
  const weight = () => { const c = cam(); return 1.05 * Math.pow(94.3 / (c.d * Math.tan(c.f * Math.PI / 360)), .78); };
  return { el, hand, cam, step, start, fit, ahead, paint, say, refuse, onUndo, onNext, onHint, weight, quiet, tone, nudge, goTo, now, SCALE, ORDER, get p() { return p; }, get moving() { return dragging || p !== to || bump > 0; } };
})();
