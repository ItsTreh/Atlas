/* ATLAS on a phone: I / Targets, How ATLAS works, and the frame every other
   screen here stands in (docs/phone.md), on the app's own sculpture renderer.

   One screen, one template, six layouts. Every layout holds the same
   things: a large mark (the stage's numeral, or the movement's word, as
   the desktop writes them behind the body), cut into the ground and
   carried over the marble as a hairline; a large title; the words wrapping
   round the marble's outline. What changes is where each sits and where
   the camera stands.

   One quiet element runs through all of them: a ring round the figure,
   drawn through the camera, behind the body and in front of it, with a
   station for each of the four stages. Each stage's camera faces its own
   station. While a screen is read, a bead travels the ring to the next
   station, where that stage's numeral waits small; when it arrives, the
   numeral grows into the big mark, the camera turns the next station to
   the front, and the words set themselves again. */
"use strict";

/* The rooms: the screens before and after the ones here, a file each. The one
   that is active draws itself and has the finger (go, step, frame, touch). */
let Start = { active: false }, Focus = { active: false, open() {} }, Ring = { active: false }, Rainbow = { active: false }, Line = { active: false };
const room = () => [Start, Focus, Ring, Rainbow, Line].find(r => r.active);
const phone = document.getElementById("phone");
const wordsEl = document.getElementById("words");
const touchEl = document.getElementById("touch");
const ringBack = document.getElementById("ring-back"), ringFront = document.getElementById("ring-front");
const gB = ringBack.getContext("2d"), gF = ringFront.getContext("2d");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const turnTo = (a, b) => a + ((((b - a) % 360) + 540) % 360 - 180);   // b, the short way round from a
const LENS = 20;                                    // degrees, where a camera names none (f)
const focalOf = (h, f) => h / 2 / Math.tan((f || LENS) * Math.PI / 360);
/* From one camera to another: the size the body is seen at goes evenly, whatever the two lenses. */
function mixCam(A, B, k) {
  const fa = A.f || LENS, fb = B.f || LENS, f = lerp(fa, fb, k), tan = v => Math.tan(v * Math.PI / 360);
  return { az: lerp(A.az, turnTo(A.az, B.az), k), el: lerp(A.el, B.el, k), ty: lerp(A.ty, B.ty, k), d: lerp(A.d * tan(fa), B.d * tan(fb), k) / tan(f), x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), f };
}

/* ---------------------------------- layouts -------------------------------- */
/* Each stage is one group: its numeral standing just above its title, the
   words under it; the camera sets the body beside the group and the ring
   (at the waist) clear of it, above or below. `top` is where the title
   starts. The cameras' turns are written unwound, so that the next stage's
   station always lies on the side of the body the words leave free. */
const LAYOUTS = [
  { key: "open", word: "Method", cut: 0, wordAt: { bottom: "7vh", size: 36.8, x: .5 }, words: "hi l", body: "r",
    cam: { az: -39, el: 6, ty: 98, d: 660, x: .73, y: .6 },
    html: '<h1>A week of training <em>built around you.</em></h1><p>Plan around the muscles you want to build and the time you actually have. Four stages, one figure.</p>' },
  { key: "targets", n: "I", size: 30, top: "30%", words: "l", body: "r",        // group high, ring below
    cam: { az: -95, el: -12, ty: 112, d: 450, x: .8, y: .6 },
    html: '<h2>Targets</h2><span class="tag">You are here</span><p>Choose the muscles to build, then set any of them to focus or maintain.</p>' },
  { key: "measure", n: "II", size: 28, top: "64%", words: "l", body: "r",       // group low, ring above
    cam: { az: -172, el: -14, ty: 110, d: 470, x: .78, y: .2 },
    html: '<h2>Measure</h2><p>Height, weight, age and physiology, so Nutrition’s estimate is yours, not an average.</p>' },
  { key: "nutrition", n: "III", size: 24, top: "47%", words: "l", body: "r",    // group in the middle, ring below
    cam: { az: -250, el: -4, ty: 114, d: 420, x: .9, y: .62 },
    html: '<h2>Nutrition</h2><span class="tag">Optional</span><p>Calories and protein to match the training. Skip it if you only want workouts.</p>' },
  { key: "week", n: "IV", size: 28, top: "42%", words: "r", body: "l",          // group in the middle, ring below
    cam: { az: -320, el: -6, ty: 112, d: 430, x: .02, y: .64 },
    html: '<h2>Week plan</h2><p>Tell ATLAS when you’re busy. It fits the sessions around you and picks the exercises.</p>' },
  { key: "focus", word: "Muscles", cut: "legs", wordAt: { bottom: "7vh", size: 32.5, x: .5 }, words: "head l", body: "r",
    cam: { az: -208, el: -26, ty: 100, d: 196, x: .58, y: .56, f: 50 },
    html: '<h1>Define your <em>focus.</em></h1>' }
];
const LAST = LAYOUTS.length - 1;
const wordsIn = html => html.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length;
const DUR = LAYOUTS.map((l, i) => i === LAST ? Infinity : 2.6 + wordsIn(l.html) * .3);
/* Where each stage waits on the ring (degrees round the figure, unwound):
   in the screen before it, on the side of the body the words leave free;
   on its own screen, nearly in front. The last is the next screen's. */
const STATION = [-25, -85, -160, -235, -315, -265];
const RING = { h: 94, r: 38, tilt: 22 };          // shots' units (cm), degrees

/* The palette by role: title and words in the app's inks; the decorative
   layer (numerals, background text, the ring and its labels) in a colour of
   its own, apart from both the ink and the marble. */
const PAL = (() => { const cs = getComputedStyle(phone), v = k => cs.getPropertyValue(k).trim(); return { ring: v("--ring-rgb"), label: v("--label-rgb") }; })();

/* ---------------------------------- marble --------------------------------- */
const routine = new WeeklyRoutine(), selection = routine.selection;      // the app's own plan: every stage reads and writes this one
/* What was kept from the last visit, before anything reads the plan (js/storage.js); keep.js saves it again.
   A reload goes back to where it was; a new visit opens on a start screen. */
loadMeasure(bodyMeasure);
const kept = loadRoutine(routine), fresh = newVisit(), leftOff = kept && !fresh ? loadPlace() : null;
/* A phone that can't draw the sculpture gets the desktop page, which has a flat figure to fall back on (js/boot.js). */
const noSculpture = () => location.replace("index.html?full");
let sculpt;
try { sculpt = new AnatomySculpture(document.getElementById("mount"), selection, { model: ANATOMY_MODEL_MALE_BODY, shot: "targets-front", onFail: noSculpture }); }
catch (e) { noSculpture(); throw e; }
sculpt.canvas.addEventListener("webglcontextrestored", () => Threads.renew());
sculpt.setInteractive(false);

/* ---------------------------------- state ---------------------------------- */
let at = 0, T = 0, paused = false, held = false, cameBack = false;
let move = null;                   // { from, to, t, ms, cam0, swapped, entered } while changing layout
let azOff = 0, lean = [0, 0], leanTo = [0, 0], pull = 0, clock = 0, last = performance.now();
let marks = null;                  // the big mark now: its two layers, where it stands
let shapeEl = null, sampledAt = 0, shapeKey = "";
let down = null, nextAt = null;

/* --------------------------------- the mark -------------------------------- */
/* Two kinds of mark, both behind the marble, both still once set.
   The roman numeral stands just above its stage's title, on the words' side.
   The background text (the desktop's words, Method and Muscles) runs whole
   across the screen at the shins, set once, with nothing to wait for; the
   legs stand in it, one in front of the word and one behind: by a straight
   edge between legs that stand apart (weave), or, where they cross, by the
   word's own depth (cut). */
const layer = document.createElement("div");
layer.className = "marks";
phone.insertBefore(layer, document.getElementById("mount"));
const over = document.createElement("div");      // the word's copy in front of the nearer leg
over.className = "marks over";
phone.insertBefore(over, ringFront);
function weave() {
  const a = sculpt.axisPoint && sculpt.axisPoint(.58);
  if (!a || !isFinite(a.y)) return;
  over.style.setProperty("--knee", a.y.toFixed(1) + "px");
  over.style.setProperty("--axis", (a.side > 0 ? a.x : innerWidth - a.x).toFixed(1) + "px");
  over.style.setProperty("--wdir", a.side > 0 ? "90deg" : "270deg");
}
/* The slice: the same camera with its far plane at the word's depth (cut, in
   the shots' units, toward the eye from the figure's axis), drawn first and
   kept on its own canvas; then the whole figure as ever. */
const through = document.createElement("div");
through.className = "marks through";
const slice = document.getElementById("slice"), sg = slice.getContext("2d");
phone.insertBefore(through, slice);
let cut = null, slicing = false;
const camera0 = sculpt.camera.bind(sculpt), draw0 = sculpt.draw.bind(sculpt);
sculpt.camera = (s, size) => {
  const c = camera0(s, size || sculpt.size);
  if (slicing && cut !== "legs") {
    const m = c.matrix, near = Math.max(1, s.d - sculpt.reach), far = Math.max(near + 1, s.d - cut * sculpt.scale);
    for (let i = 0; i < 4; i++) m[i * 4 + 2] = (far + near) / (far - near) * m[i * 4 + 3] - (i === 3 ? 2 * far * near / (far - near) : 0);
  }
  return c;
};
sculpt.draw = () => {
  if (!sculpt.ready || !sculpt.size) return;
  if (cut != null) {
    Threads.bind(sculpt);
    const keep = sculpt.onFrame; sculpt.onFrame = null;
    slicing = true; if (cut === "legs") Threads.legOnly(sculpt, Threads.nearLeg(sculpt), draw0); else draw0(); slicing = false; sculpt.onFrame = keep;
    const { width: w, height: h } = sculpt.canvas;
    if (slice.width !== w || slice.height !== h) { slice.width = w; slice.height = h; }
    sg.clearRect(0, 0, w, h); sg.drawImage(sculpt.canvas, 0, 0);
    if (performance.now() < 12000) slice.style.opacity = getComputedStyle(sculpt.canvas).opacity;      // both come in together when the page opens
  }
  Threads.bind(sculpt);
  draw0();
};
function setCut(v) {
  cut = v ?? null;
  if (cut == null) sg.clearRect(0, 0, slice.width, slice.height);
}
function makeMarks(L) {
  setCut(L.cut);
  const el = document.createElement("div");
  el.className = "mark-pos " + (L.word ? "word" : "numeral");
  el.innerHTML = '<span class="glyph"></span>';
  el.firstChild.textContent = L.n || L.word;
  el.style.fontSize = (L.word ? L.wordAt.size + "vw" : L.size + "vh");
  (L.cut != null ? through : layer).appendChild(el);
  const W = innerWidth; let w = el.offsetWidth;
  if (L.word) {
    if (w > W - 28) { el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * (W - 28) / w + "px"; w = el.offsetWidth; }
    if (L.wordAt.top) el.style.top = L.wordAt.top; else el.style.bottom = L.wordAt.bottom;
    const side = L.cut === "legs" && sculpt.axis ? Threads.nearLeg(sculpt, L.cam.az) * Math.cos(L.cam.az * Math.PI / 180) : 0;      // a short word stands clear of the nearer leg
    el.style.left = (L.wordAt.x * W - w / 2 - Math.max(0, (W - 28 - w) / 2) * clamp(side * 1.6, -1, 1)).toFixed(1) + "px";   // set once, whole on the screen
  } else {
    const title = wordsEl.querySelector("h2, h1");
    const top = wordsEl.offsetTop + (title ? title.offsetTop : 0);
    el.style.top = (top - 4 - el.offsetHeight).toFixed(1) + "px";
    if (L.words.includes("r")) el.style.right = "calc(14px + .05em)"; else el.style.left = "14px";
  }
  const els = [el];
  if (L.word && L.weave) { const twin = el.cloneNode(true); over.appendChild(twin); els.push(twin); }
  return { L, els, s: 1 };
}
function retireMarks() {
  if (marks) for (const el of marks.els) { el.classList.add("leaving"); setTimeout(() => el.remove(), 700); }
  marks = null;
}
/* The new numeral grows out of the small one waiting at its station. */
function growMarks(L, from) {
  marks = makeMarks(L);
  if (!from || reduce) return;
  for (const el of marks.els) {
    const g = el.firstChild, r = g.getBoundingClientRect(), k = 19 / parseFloat(getComputedStyle(el).fontSize) / marks.s;
    g.animate([
      { transform: `translate(${(from.x - r.left - 5) / marks.s}px, ${(from.y - r.top - 8) / marks.s}px) scale(${k})`, opacity: .9, transformOrigin: "0 0" },
      { transform: "none", opacity: 1, transformOrigin: "0 0" }
    ], { duration: 1500, easing: "cubic-bezier(.22,.7,.16,1)" });
  }
}

/* --------------------------------- the words ------------------------------- */
function setWords(L) {
  wordsEl.className = "words pre " + L.words + " body-" + L.body;
  wordsEl.style.top = L.top || "";
  wordsEl.innerHTML = L.html.includes("<p>") ? L.html.replace("<p>", '<div class="shape"></div><p>') : '<div class="shape"></div>' + L.html;
  shapeEl = wordsEl.querySelector(".shape");
  shapeKey = ""; sampledAt = 0;
}
function showWords() { void wordsEl.offsetWidth; wordsEl.classList.remove("pre", "out"); }

/* ---------------------------------- camera --------------------------------- */
const camOf = i => ({ ...LAYOUTS[i].cam });
let curCam = camOf(0);
function film(c, still = 0) {               // still: how far the camera's own drift is put away, 0 … 1
  const w = innerWidth, h = innerHeight, A = reduce ? 0 : 1 - still;
  sculpt.filmAt({
    az: c.az + azOff + A * (2 * Math.sin(clock * .21) + lean[0] * 6),
    el: c.el + A * (.8 * Math.sin(clock * .16 + 1) - lean[1] * 3),
    ty: c.ty, d: c.d * (1 + A * .012 * Math.sin(clock * .12) + pull * (1 - still)),
    x: c.x * w, y: c.y * h, focal: focalOf(h, c.f), roll: A * .4 * Math.sin(clock * .09)
  });
}

/* Projects a point given round the figure's axis (x, z) at a height (y), in
   the shots' units, through the camera just set; `front` when it is nearer
   the eye than the axis is, so drawn over the marble. */
function projector() {
  if (!sculpt.size || !sculpt.axis) return null;
  const s = sculpt.live(), { matrix: m } = sculpt.camera(s), { cw, ch } = sculpt.size, k = sculpt.scale;
  const r = Math.PI / 180, eye = [Math.sin(s.az * r) * Math.cos(s.el * r), Math.sin(s.el * r), Math.cos(s.az * r) * Math.cos(s.el * r)];
  const ax = sculpt.axis[0], az = sculpt.axis[1], base = sculpt.model.bounds.min[1], aimY = s.ty / k;
  return (x, y, z) => {
    const X = ax + x * k, Y = base + y * k, Z = az + z * k;
    const cx = m[0] * X + m[4] * Y + m[8] * Z + m[12], cy = m[1] * X + m[5] * Y + m[9] * Z + m[13], w = m[3] * X + m[7] * Y + m[11] * Z + m[15];
    return { x: (cx / w + 1) / 2 * cw, y: (1 - cy / w) / 2 * ch, front: x * eye[0] + (y - aimY) * eye[1] + z * eye[2] > 0 };
  };
}
function ringPoint(P, deg) {
  const a = deg * Math.PI / 180, t = RING.tilt * Math.PI / 180, x = RING.r * Math.sin(a), z0 = RING.r * Math.cos(a);
  return P(x, RING.h - z0 * Math.sin(t), z0 * Math.cos(t));
}

/* ----------------------------------- ring ---------------------------------- */
function drawRing(beadDeg, nextIdx) {
  const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  for (const c of [ringBack, ringFront]) if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  for (const g of [gB, gF]) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); }
  const P = projector();
  if (!P) return null;
  const ink = a => "rgba(36,32,27," + a + ")", ring = a => "rgba(" + PAL.ring + "," + a + ")", deco = a => "rgba(" + PAL.label + "," + a + ")";

  // The ring, a segment at a time, on whichever side of the body it passes.
  const N = 180;
  let prev = ringPoint(P, 0);
  for (let i = 1; i <= N; i++) {
    const pt = ringPoint(P, i / N * 360), g = (prev.front && pt.front) ? gF : gB;
    g.strokeStyle = ring(g === gF ? .7 : .5); g.lineWidth = 1;
    g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(pt.x, pt.y); g.stroke();
    prev = pt;
  }
  const centre = P(0, RING.h, 0);

  // The stations: done ones filled, the next one waiting with its numeral, the rest quiet.
  let found = null;
  clearWords();                     // the hairline stops short of the words
  for (let i = 1; i <= LAST; i++) {
    const pt = ringPoint(P, STATION[i]), g = pt.front ? gF : gB;
    const dx = pt.x - centre.x, dy = pt.y - centre.y, dl = Math.hypot(dx, dy) || 1;
    const done = i < at || (i === at && !move);
    const isNext = i === nextIdx, here = i === at && !move;
    g.lineWidth = 1;
    if (!here) {
      g.beginPath(); g.arc(pt.x, pt.y, isNext ? 4.5 : 3, 0, Math.PI * 2);
      if (done) { g.fillStyle = deco(.9); g.fill(); }
      else { g.fillStyle = "#f3f0ea"; g.fill(); g.strokeStyle = deco(isNext ? 1 : .55); g.stroke(); }
    }
    if (i === LAST && !isNext) continue;
    if (!done) {
      const off = i === LAST ? 30 : 20, lx = pt.x + dx / dl * off, ly = pt.y + dy / dl * off;
      const gl = isNext ? gF : g;
      gl.font = (i === LAST ? "italic 400 22px " : isNext ? "400 21px " : "400 14px ") + '"Cormorant Garamond", serif';
      gl.fillStyle = deco(isNext ? 1 : pt.front ? .6 : .42);
      gl.textAlign = i === LAST ? (dx < 0 ? "right" : "left") : "center"; gl.textBaseline = "middle";
      gl.fillText(i === LAST ? "Define your focus." : LAYOUTS[i].n, lx, ly);
      if (isNext) found = { x: lx, y: ly };
    }
  }

  // The bead, travelling to the next station.
  if (beadDeg != null) {
    const b = ringPoint(P, beadDeg), g = b.front ? gF : gB;
    g.fillStyle = ink(.9);
    g.beginPath(); g.arc(b.x, b.y, 4, 0, Math.PI * 2); g.fill();
    g.lineWidth = 1;
    if (paused || held) {   // held: the bead keeps a still ring round it
      g.strokeStyle = ink(.6); g.beginPath(); g.arc(b.x, b.y, 9, 0, Math.PI * 2); g.stroke();
    } else {
      const k = (clock * .9) % 1;
      g.strokeStyle = ink(.4 * (1 - k)); g.beginPath(); g.arc(b.x, b.y, 5 + k * 12, 0, Math.PI * 2); g.stroke();
    }
  }
  return found;
}

/* --------------------------- the words' outline ---------------------------- */
let lineRects = [];
function readLines() {
  lineRects = [];
  const walk = document.createTreeWalker(wordsEl, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n; (n = walk.nextNode());) { range.selectNodeContents(n); for (const r of range.getClientRects()) lineRects.push(r); }
}
function clearWords() {
  if (wordsEl.classList.contains("pre") || wordsEl.classList.contains("out")) return;
  const ty = new DOMMatrix(getComputedStyle(wordsEl).transform).m42 || 0;
  for (const g of [gB, gF]) for (const r of lineRects) g.clearRect(r.left - 5, r.top + ty - 2, r.width + 10, r.height + 4);
}
const probe = document.createElement("canvas"), pg = probe.getContext("2d", { willReadFrequently: true });
sculpt.onFrame = () => {
  const now = performance.now();
  if (!shapeEl || now - sampledAt < 200) return;
  sampledAt = now;
  const cw = innerWidth, ch = innerHeight, q = 4, pw = Math.ceil(cw / q), ph = Math.ceil(ch / q);
  if (probe.width !== pw) { probe.width = pw; probe.height = ph; }
  pg.clearRect(0, 0, pw, ph); pg.drawImage(sculpt.canvas, 0, 0, pw, ph);
  const data = pg.getImageData(0, 0, pw, ph).data;
  const right = wordsEl.classList.contains("body-r"), MIN = 176;
  const bx = wordsEl.offsetLeft, by = wordsEl.offsetTop + shapeEl.offsetTop, bw = wordsEl.clientWidth, sH = shapeEl.offsetHeight;
  const pts = []; let key = "";
  for (let y = 0; y < sH; y += 12) {
    let edge = right ? bw : 0;
    for (const yy of [y - 8, y, y + 8, y + 16]) {
      const r = clamp(Math.round((by + yy) / q), 0, ph - 1);
      if (right) { for (let x = 0; x < pw; x++) if (data[(r * pw + x) * 4 + 3] > 40) { edge = Math.min(edge, x * q - bx); break; } }
      else { for (let x = pw - 1; x >= 0; x--) if (data[(r * pw + x) * 4 + 3] > 40) { edge = Math.max(edge, x * q - bx); break; } }
    }
    const e = Math.round((right ? clamp(edge, MIN, bw) : clamp(edge, 0, bw - MIN)) / 6) * 6;
    key += e + ",";
    pts.push(e + "px " + y + "px", e + "px " + Math.min(sH, y + 12) + "px");
  }
  readLines();
  if (key === shapeKey) return;
  shapeKey = key;
  shapeEl.style.shapeOutside = right ? "polygon(" + pts.join(",") + "," + bw + "px " + sH + "px," + bw + "px 0px)"
                                     : "polygon(0px 0px," + pts.join(",") + ",0px " + sH + "px)";
};

/* ------------------------- Define your focus: a tour ------------------------ */
/* What there is to choose, shown before it is asked: the camera goes round the
   body from one muscle to the next, its lines draw in, and the word in the legs
   takes its name. It begins and begins again with the whole body. */
const TOUR = [
  { secs: 3.2 },
  { id: "lats", cam: { az: -222, el: -30, ty: 108, d: 182, x: .54, y: .53, f: 52 } },
  { id: "shoulders", cam: { az: -282, el: 22, ty: 126, d: 158, x: .5, y: .5, f: 50 } },
  { id: "chest", cam: { az: -332, el: 32, ty: 122, d: 172, x: .55, y: .5, f: 50 } },
  { id: "quads", cam: { az: -382, el: -32, ty: 84, d: 182, x: .55, y: .59, f: 54 } },
  { id: "glutes", cam: { az: -520, el: -28, ty: 92, d: 172, x: .56, y: .57, f: 52 } }
];
let touring = null;
function tour(dt) {
  if (!touring) touring = { i: 0, t: 0, from: { ...curCam }, to: { ...curCam }, turns: 0 };
  if (reduce) return;
  const T = touring; if (!down) T.t += dt;
  const step = TOUR[T.i], k = clamp(T.t / 1.9, 0, 1);
  curCam = mixCam(T.from, T.to, ease(k)); curCam.az = lerp(T.from.az, T.to.az, ease(k));
  if (T.t < (step.secs || 3.6)) return;
  T.i = (T.i + 1) % TOUR.length; T.t = 0; T.from = { ...curCam };
  if (!T.i) T.turns++;
  const next = TOUR[T.i], cam = next.cam || LAYOUTS[LAST].cam;
  T.to = { ...cam, az: cam.az - 360 * T.turns };
  sculpt.setHighlight(next.id ? [next.id] : null);
  setTimeout(() => { if (touring === T && !Focus.active) tourWord(next.id, cam); }, 420);
}
function tourWord(id, cam) {
  const m = id && MUSCLES.find(q => q.id === id);
  retireMarks();
  marks = makeMarks({ ...LAYOUTS[LAST], cam, cut: id ? 90 : "legs", word: m ? m.name : "Muscles" });
  const e = marks.els[0], g = e.firstChild, text = g.textContent;
  if (m) e.style.setProperty("--word", "color-mix(in srgb, var(--" + FAMILIES[m.family].css + ") 26%, var(--bg))");
  g.innerHTML = [...text].map((c, j) => '<i style="--j:' + j + '">' + c + "</i>").join(""); e.classList.add("in");
}

/* ----------------------------------- moving -------------------------------- */
function go(d) {
  if (room()) return room().go(d);
  if (d < 0 && !at && !move) return Start.back && Start.back();
  if (d > 0 && at === LAST && !move) return Focus.open();
  const to = at + d;
  if (move || to < 0 || to > LAST) return;
  if (d < 0 && at === LAST) cameBack = true;
  move = { from: at, to, t: 0, ms: reduce ? 10 : 1700, cam0: { ...curCam }, swapped: false, entered: false, growFrom: d > 0 ? nextAt : null };
  wordsEl.classList.add("out");
  retireMarks();
}

/* The header is one thing: ATLAS on the way in, then the stage. */
const STAGES = { targets: ["I", "Targets"], measure: ["II", "Measure"], nutrition: ["III", "Nutrition"], week: ["IV", "Week plan"] };
const whereEl = document.querySelector(".where");
let stageNow = null;
function setStage(s) {
  if (s === stageNow) return;
  const was = stageNow; stageNow = s; phone.dataset.stage = s;
  const put = () => { if (STAGES[stageNow]) whereEl.innerHTML = "<i>" + STAGES[stageNow][0] + "</i>" + STAGES[stageNow][1]; whereEl.classList.remove("swap"); };
  if (STAGES[was] && STAGES[s]) { whereEl.classList.add("swap"); setTimeout(put, 420); } else put();
}

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, .05); last = now; clock += dt;
  if (!(paused || held || move)) T += dt;
  let p = Math.min(1, T / DUR[at]);

  if (move) {
    move.t += dt * 1000;
    const k = clamp(move.t / move.ms, 0, 1), e = ease(k);
    const A = move.cam0, B = camOf(move.to);
    curCam = mixCam(A, B, e); curCam.az = lerp(A.az, B.az, e); curCam.d *= 1 + .14 * Math.sin(Math.PI * e);
    if (!move.swapped && k > .34) {        // the mark of the stage arrived at grows out of its station
      move.swapped = true;
      setWords(LAYOUTS[move.to]);
      if (move.to === LAST) marks = makeMarks(LAYOUTS[LAST]); else growMarks(LAYOUTS[move.to], move.growFrom);
    }
    if (!move.entered && k > .7) {
      move.entered = true; showWords();
      const h1 = move.to === LAST && move.growFrom && !reduce && wordsEl.querySelector("h1");
      if (h1) {
        const r = h1.getBoundingClientRect(), z = 22 / parseFloat(getComputedStyle(h1).fontSize);
        h1.animate([{ transform: `translate(${move.growFrom.x - r.left}px, ${move.growFrom.y - r.top - 10}px) scale(${z})`, opacity: .9, transformOrigin: "0 0", filter: "none" },
                    { transform: "none", opacity: 1, transformOrigin: "0 0", filter: "none" }], { duration: 1200, easing: "cubic-bezier(.22,.7,.16,1)" });
      }
    }
    if (k >= 1) { at = move.to; T = 0; curCam = camOf(at); move = null; }
  }
  p = Math.min(1, T / DUR[at]);          // read again: a stage just arrived at starts unread

  azOff *= (down && down.mode === "turn") ? 1 : Math.exp(-dt * 3);
  pull *= (down && down.mode === "pull") ? 1 : Math.exp(-dt * 5);
  lean[0] += (leanTo[0] - lean[0]) * (1 - Math.exp(-dt * 4));
  lean[1] += (leanTo[1] - lean[1]) * (1 - Math.exp(-dt * 4));
  const r = room();
  setStage(r ? r.stage || "targets" : (move ? move.to : at) === LAST ? "targets" : "");
  if (r) { r.frame(dt); requestAnimationFrame(frame); return; }
  if (at === LAST && !move) tour(dt); else touring = null;
  film(curCam);
  weave();

  // The bead: from this stage's station to the next one's while the screen is read.
  const nextIdx = move ? null : (at < LAST ? at + 1 : null);
  let bead;
  if (move) bead = STATION[move.to];
  else if (nextIdx != null) bead = lerp(STATION[at], STATION[nextIdx], ease(p));
  else bead = STATION[at];
  nextAt = drawRing(bead, nextIdx) || nextAt;

  if (!move && p >= 1 && at < LAST && !(cameBack && at === LAST - 1) && !paused && !held) go(1);
  requestAnimationFrame(frame);
}

/* ----------------------------------- touch --------------------------------- */
phone.addEventListener("pointerdown", e => {
  phone.setPointerCapture?.(e.pointerId);
  down = { x: e.clientX, y: e.clientY, t: performance.now(), mode: null };
  const r = room();
  if (r && r.touch.down(e.clientX, e.clientY) === "own") down.mode = "own";      // it began on the room's own shape, so it never turns the page
  touchEl.style.left = e.clientX + "px"; touchEl.style.top = e.clientY + "px";
  touchEl.className = "touch on";
  leanTo = [(e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2];
  down.hold = setTimeout(() => { if (down && !down.mode) { held = true; if (room() && room().touch.hold && room().touch.hold(down.x, down.y)) down.mode = "look"; touchEl.className = "touch on hold"; } }, 380);
});
phone.addEventListener("pointermove", e => {
  if (!down) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y, now = performance.now();
  if (!down.trail || now - down.trail[1][0] > 40) down.trail = [down.trail ? down.trail[1] : [down.t, down.y], [now, e.clientY]];      // where it was a moment ago: how fast it goes when it leaves
  down.at = now;
  touchEl.style.left = e.clientX + "px"; touchEl.style.top = e.clientY + "px";
  if (!down.mode && Math.hypot(dx, dy) > 10) { down.mode = Math.abs(dx) > Math.abs(dy) ? "turn" : "pull"; clearTimeout(down.hold); }
  const r = room();
  if (down.mode === "own") {
    if (r && r.touch.undo && now - down.t < 110 && Math.abs(dy) > .8 * (now - down.t) && Math.abs(dy) > 1.6 * Math.abs(dx)) return void (down.moved = true);      // it may be a swipe: wait and see
    if (down.moved || Math.hypot(dx, dy) > 4) { down.moved = true; r && r.touch.drag(dx, dy, e.clientY, e.clientX); } return;
  }
  if (down.mode === "look") return r.touch.drag(dx, dy, e.clientY, e.clientX);
  if (down.mode === "turn" && r) r.touch.drag(dx, dy, e.clientY, e.clientX);
  else if (down.mode === "turn") azOff = clamp(dx * .45, -90, 90);
  if (down.mode === "pull") {         // the figure draws back under the finger, the words lift with it
    if (r) r.touch.pull(dy);
    pull = clamp(Math.abs(dy) / innerHeight * .5, 0, .25);
    wordsEl.style.transform = "translateY(" + (dy * .18).toFixed(1) + "px)";
  }
});
function lift(e) {
  Threads.press.to = 0;
  if (!down) return;
  clearTimeout(down.hold);
  const dy = e.clientY - down.y, ms = performance.now() - down.t;
  wordsEl.style.transition = "transform .5s cubic-bezier(.22,.7,.16,1)";
  wordsEl.style.transform = "";
  setTimeout(() => { wordsEl.style.transition = ""; }, 520);
  const r = room();
  if (r && r.touch.up) r.touch.up(dy, ms);
  /* On a shape that is pulled up and down, a quick flick still turns the page: let go of at speed, it was never aimed at a number. */
  const past = down.trail && down.trail[0], speed = past && performance.now() - down.at < 70 ? Math.abs(e.clientY - past[1]) / Math.max(8, down.at - past[0]) : 0;
  if (down.mode === "own" && down.moved && r && r.touch.undo && ms < 480 && Math.abs(dy) > 90 && Math.abs(dy) > 1.6 * Math.abs(e.clientX - down.x) && speed > .4) { r.touch.undo(); go(dy < 0 ? 1 : -1); }
  else if (down.mode === "own") { if (r) down.moved ? r.touch.drop(e.clientX - down.x, ms, dy) : r.touch.tap(e.clientX, e.clientY); }
  else if (r && r.scrubs) { if (down.mode === "turn") r.touch.drop(e.clientX - down.x, ms); else if (!down.mode) r.touch.tap(e.clientX, e.clientY); }
  else if (down.mode === "pull" && (Math.abs(dy) > 70 || Math.abs(dy) / ms > .5)) go(dy < 0 ? 1 : -1);
  else if (r) { if (down.mode === "turn") r.touch.drop(e.clientX - down.x, ms); else if (!down.mode) r.touch.tap(e.clientX, e.clientY); }
  else if (!down.mode && ms < 320 && !held) { if (!at && e.clientY < 64 && e.clientX < 150) Start.back(true); else paused = !paused; }      // the name in the header leads back in
  held = false;
  touchEl.className = "touch";
  leanTo = [0, 0];
  down = null;
}
phone.addEventListener("pointerup", lift);
phone.addEventListener("pointercancel", lift);
phone.addEventListener("contextmenu", e => e.preventDefault());      // a long press is a look
phone.addEventListener("mousedown", e => { if (e.target.tagName !== "INPUT") e.preventDefault(); });      // the mouse a tap is followed by must not take the focus from the field the tap opened

/* On a desktop, for trying it: the wheel and the arrow keys, space to pause. */
let wheelAt = 0;
addEventListener("wheel", e => {
  e.preventDefault();
  const now = performance.now();
  if (Math.abs(e.deltaY) < 8 || now - wheelAt < 900) return;
  wheelAt = now; go(e.deltaY > 0 ? 1 : -1);
}, { passive: false });
addEventListener("keydown", e => {
  if (document.activeElement.type === "range" && /^Arrow|Home|End/.test(e.key)) return;      // a muscle's own level
  if (/^(input|textarea)$/i.test(document.activeElement.tagName) && document.activeElement.type !== "range") return;      // a number being typed
  const r = room();
  if (r && r.key && r.key(e)) { e.preventDefault(); return; }
  if (r && r.step && (e.key === "ArrowRight" || e.key === "ArrowLeft")) r.step(e.key === "ArrowRight" ? 1 : -1);
  else if (e.key === "ArrowDown" || e.key === "ArrowRight") go(1);
  else if (e.key === "ArrowUp" || e.key === "ArrowLeft") go(-1);
  else if (e.key === " " && !document.activeElement.closest("button")) paused = !paused;
  else return;
  e.preventDefault();
});

/* ----------------------------------- start --------------------------------- */
setWords(LAYOUTS[0]);
marks = makeMarks(LAYOUTS[0]);
requestAnimationFrame(() => requestAnimationFrame(() => { if (!room()) showWords(); }));
requestAnimationFrame(frame);
function jump(n) { at = n; T = 0; move = null; curCam = camOf(n); retireMarks(); setWords(LAYOUTS[n]); marks = makeMarks(LAYOUTS[n]); showWords(); }
