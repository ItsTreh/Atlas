/* ===========================================================================
   Measure stage: four facts for Nutrition's estimates (measure.js), between
   Targets and Nutrition, and the resting burn the four make (restingBurn).
   Nutrition reads the weight; the resting burn is shown here only.

   One flat band of colour goes round the marble. It sits at the crown for
   stature, widens at the waist for mass, lies on the floor as a dial for
   years (a block a year) and turns at the hips for sex. Every fact
   given stays on it as a stripe. At rest the stripes unroll into the resting
   burn: each term an arc as long as what it adds, what takes away hatched
   back from the end.

   Nothing moves by itself. The band travels when the fact changes, and leans
   and gives under the hand; each fact has its own camera (low, close, high,
   level, wide), which then holds still. The numbers are measure-ring.js's.

   The reading stands in its own column at the right: one question, one
   figure, one line on what it does to the estimate. A fact is set by the
   hand, the arrow keys, or typing. At rest there is no figure until the
   weight is given, and a range once all four are.

   The band is drawn on two canvases, one under the sculpture and one over
   it; the live figure is filmed through the same camera
   (AnatomySculpture.filmAt), scaled to the height given. The words are set in
   a 1440 × 900 plate scaled to the screen, as on the other stages. On a phone
   the band is left out for now.
   ========================================================================= */
(() => {
  const M = bodyMeasure;
  loadMeasure(M);
  const save = () => saveMeasure(M);
  const live = () => Stages.current === "measure";
  const sec = $("stage-measure"), doc = sec.querySelector(".arm");
  const stage = $("anatomy-stage"), mount = stage.querySelector(".anatomy-viewport");

  const KG = KG_PER_LB, TAU = Math.PI * 2;
  const KEYS = ["stature", "mass", "years", "physis"];
  const STEPS = [...KEYS, "rest"];
  const NAMES = { stature: "Stature", mass: "Mass", years: "Years", physis: "Sex", rest: "At rest" };
  const PIG = { stature: "push", mass: "pull", years: "core", physis: "legs" };
  const MARBLE = RESTING_BURN.marble;
  const SEXN = MEASURE_SEX, STOPS = ["female", "unspecified", "male"];
  const SERIF = '"Cormorant Garamond", Georgia, serif';
  const { WIDE, THIN, GAP, SUM, FLARE } = MEASURE_RING;
  const YAT = .62, YGAP = .9, SLOT = (TAU - YGAP) / 100;   // the years' dial: room for the words, then a block a year
  const SP = .92;                   // between the names, round the band
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const Q = { stature: "How tall do you <em>stand?</em>", mass: "What do you <em>weigh?</em>", years: "How many <em>years?</em>", physis: "Which <em>sex?</em>", rest: "Your estimated burn at <em>rest.</em>" };
  const HINT = { stature: "Lift the ring, or lower it.", mass: "Pull the ring wider, or in.", years: "Turn the ring, a block a year.", physis: "Turn the ring, or press a name.", rest: "Spin the ring. Press a colour to change it." };
  const LIGHT = { bg: "#f3f0ea", ink: "#24201b", faint: "#6b6459", push: "#c38a1e", pull: "#2f5fa8", legs: "#3e7b4c", core: "#b5536f", pushT: "#87590a", pullT: "#1f4787", legsT: "#295a35", coreT: "#8b3352" };
  const DARK = { bg: "#14120f", ink: "#ede6d9", faint: "#9c9283", push: "#d4a03c", pull: "#5d8fd6", legs: "#5fa571", core: "#d27993", pushT: "#f0c870", pullT: "#a9c4ef", legsT: "#a2d3ab", coreT: "#f1adc1" };
  const fi = cm => feetInches(cm);
  const ftin = inch => { const t = Math.round(inch); return Math.floor(t / 12) + "′ " + (t % 12) + "″"; };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => "rgb(" + c.join(",") + ")";
  const lum = c => { const f = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const fmt = thousands;
  const signed = n => (n < 0 ? "−" : "+") + fmt(Math.abs(n));

  /* How wide a field is set (em), digit by digit: a 0 is wider than a 1, and a point hardly takes room. */
  const fieldWidth = str => [...str].reduce((w, c) => w + (/[.,]/.test(c) ? .22 : c === "1" ? .4 : .46), .06).toFixed(2);

  /* What the page shows apart from the measure itself. */
  const ui = { step: 0, cur: null, typing: null };

  /* ------------------------------ the plate ------------------------------ */
  doc.innerHTML = '<div class="mz-plate" id="mz-plate"><div class="mz-pad" id="mz-pad"></div>' +
    '<p id="mz-spoken" aria-live="polite" style="position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0)"></p>' +
    '<div class="mz-ro" id="mz-ro"></div></div>';
  const plate = $("mz-plate"), pad = $("mz-pad"), ro = $("mz-ro"), spokenEl = $("mz-spoken"), foot = $("foot-measure");
  const layer = cls => { const c = document.createElement("canvas"); c.className = "mz-canvas " + cls; c.setAttribute("aria-hidden", "true"); return c; };
  const backC = layer("mz-back"), frontC = layer("mz-front");
  mount.before(backC); mount.after(frontC);
  const fit = { k: 1, ox: 0, oy: 0, sx: 0, sy: 0, fx: 0, fy: 0 };
  /** Fits the 1440 × 900 plate to the screen, centred; and where it lies on the stage's canvases and the figure's. */
  function fitPlate() {
    const vw = sec.clientWidth, vh = sec.clientHeight, k = Math.min(vw / 1440, vh / 900);
    const s = sec.getBoundingClientRect(), r = stage.getBoundingClientRect(), m = mount.getBoundingClientRect();
    Object.assign(fit, { k, ox: (vw - 1440 * k) / 2, oy: (vh - 900 * k) / 2 });
    fit.sx = s.left - r.left + fit.ox; fit.sy = s.top - r.top + fit.oy;
    fit.fx = s.left - m.left + fit.ox; fit.fy = s.top - m.top + fit.oy;
    plate.style.transform = "translate(" + fit.ox + "px," + fit.oy + "px) scale(" + k + ")";
  }
  function toPlate(e) { const r = plate.getBoundingClientRect(), k = r.width / 1440 || 1; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; }

  /* ------------------------------ the room ------------------------------ */
  /* Its state is the measure itself (M) and the page's ui; setState writes them back. */
  const room = {
    get state() { return { cm: M.cm, kg: M.kg, age: M.age, sex: M.sex, units: M.units, step: ui.step, cur: ui.cur, typing: ui.typing }; },
    setState(p) {
      let facts = false;
      for (const f of ["cm", "kg", "age"]) if (f in p) { M.set(f, p[f]); facts = true; }
      if ("sex" in p) { M.set("sex", p.sex); facts = true; }
      if ("units" in p) { M.units = p.units; facts = true; }
      for (const f of ["step", "cur", "typing"]) if (f in p) ui[f] = p[f];
      if (facts) save();
      render();
    },
    get reduce() { return Stages.still; },

    /* Starts the room over at a step: the band where that step has it, the camera on its shot. */
    reset(step) {
      const s = this.state, own = k => this.stored(k) != null;
      this.clock = this.clock || 0; this.swapT = -1e4; this.hold = {}; this.drag = null; this.hovK = null; this.ptr = this.ptr || [0, 0];
      this.L = { H: s.cm ?? MARBLE.cm, vH: 0, kg: s.kg ?? MARBLE.kg, vkg: 0, age: s.age ?? MARBLE.age, vage: 0 };
      this.w = {}; this.h = {}; this.fill = {}; this.bulge = {};
      KEYS.forEach((k, i) => { this.w[k] = i === step ? 1 : 0; this.h[k] = i === step ? WIDE : step === 4 ? SUM / 4 : own(k) ? THIN : 0; this.fill[k] = own(k) ? 1 : 0; this.bulge[k] = 0; });
      this.gap = step === 4 ? 0 : GAP;
      // The band arrives from above, turning.
      this.off = this.reduce ? { y: 0, r: 0, s: 0, vy: 0, vr: 0, vs: 0 } : { y: 70, r: 26, s: 1.6, vy: 0, vr: 0, vs: 0 };
      this.rotP = STOPS.indexOf(s.sex ?? "unspecified") * SP; this.vP = 0;
      this.rest = this.seam(); this.vRest = 0; this.ph1 = 0; this.ph2 = 0; this.restAt = this.clock;
      this.lean = { x: 0, z: 0, vx: 0, vz: 0 }; this.swell = 0;
      this.roA = 0; this.fl = step === 2 ? FLARE : 0;
      this.cam = MEASURE_RING.shot(step, this.L.H, this.L.kg); this.V = MEASURE_RING.view(this.cam); this.turn = clamp(-this.cam.az * .5, -26, 26);
      this.hits = { band: [], stops: [], arcs: [] }; this.advC = this.advC || new Map();
    },

    /* ------------------------------ the facts ------------------------------ */
    imp(s = this.state) { return s.units === "imperial"; },
    stored(k, s = this.state) { return k === "stature" ? s.cm : k === "mass" ? s.kg : k === "years" ? s.age : s.sex == null ? null : STOPS.indexOf(s.sex); },
    put(k, v) {
      const imp = this.imp(), s = this.state;
      if (k === "stature") { const cm = clamp(imp ? Math.round(v / 2.54) * 2.54 : Math.round(v), 120, 230); if (cm !== s.cm) this.setState({ cm }); }
      else if (k === "mass") { const kg = clamp(imp ? Math.round(v / KG) * KG : Math.round(v * 2) / 2, 30, 250); if (kg !== s.kg) this.setState({ kg }); }
      else if (k === "years") { const age = clamp(Math.round(v), 14, 99); if (age !== s.age) this.setState({ age }); }
      else { const sex = STOPS[clamp(Math.round(v), 0, 2)]; if (sex !== s.sex) this.setState({ sex }); }
    },
    stepBy(k, n) {
      const s = this.state, imp = this.imp();
      if (k === "physis") return this.put(k, clamp(STOPS.indexOf(s.sex ?? "unspecified") + n, 0, 2));
      const cur = { stature: s.cm ?? MARBLE.cm, mass: s.kg ?? MARBLE.kg, years: s.age ?? MARBLE.age }[k], st = { stature: imp ? 2.54 : 1, mass: imp ? KG : .5, years: 1 }[k];
      this.put(k, cur + n * st);
    },
    clearFact(k) { this.setState(k === "stature" ? { cm: null } : k === "mass" ? { kg: null } : k === "years" ? { age: null } : { sex: null }); },
    burn(s = this.state) { return restingBurn(s); },
    /* Where the band belongs for a step, with the measure as it is now. */
    place(i) { return MEASURE_RING.place(i, this.L.H, this.L.kg); },
    go(i, into = false) {
      i = clamp(i, 0, 4);
      const s = this.state; if (i === s.step) return;
      this.release();
      const dir = i > s.step ? 1 : -1, [y0, r0] = this.place(s.step), [y1, r1] = this.place(i);
      if (!this.reduce) {
        this.off.y += y0 - y1; this.off.r += r0 - r1; this.off.s += dir * 1.9;
        this.lean.vx += dir * .00075; this.lean.vz += .0004;
      }
      if (i === 4) { this.restAt = this.clock; this.rest = this.seam(); this.vRest = 0; }
      this.swapT = this.clock; this.roA = 0; this.hovK = null;
      ro.style.opacity = "0";
      this.setState({ step: i, cur: null, typing: null });
      if (live()) { Stages.refresh(); if (!Stages.busy) Stages.remember(); }
      if (into) { const f = ro.querySelector(".mz-in, [role=radio][tabindex='0'], .mz-ask, .mz-term"); if (f) f.focus({ preventScroll: true }); }
    },

    /* The resting burn's arcs, with the measure as it is now. */
    sumLayout() { const L = this.L; return MEASURE_RING.arcs(this.burn({ cm: L.H, kg: L.kg, age: L.age, sex: this.state.sex }).parts); },

    /* Where the ring starts, so that the first two terms meet at the front. */
    seam() { return this.sumLayout().pos[0].len - .12; },

    /* -------------------------------- motion -------------------------------- */
    frame(dt) {
      this.clock += dt;
      const s = this.state, RM = !!this.reduce, step = s.step, K = KEYS[step], L = this.L, D = this.drag, hd = this.hold;
      const tw = (v, to, ms) => RM ? to : v + (to - v) * (1 - Math.exp(-dt / ms));
      const sub = f => { for (let q = dt; q > 0; q -= 8) f(Math.min(8, q)); };
      const spr = (o, k, v, tg, a, c) => { if (RM) { o[k] = tg; o[v] = 0; return; } sub(ds => { o[v] += (a * (tg - o[k]) - c * o[v]) * ds; o[k] += o[v] * ds; }); };
      if (hd.stature != null) { L.H = hd.stature; L.vH = 0; } else spr(L, "H", "vH", s.cm ?? MARBLE.cm, .00026, .019);
      if (hd.mass != null) { L.kg = hd.mass; L.vkg = 0; } else spr(L, "kg", "vkg", s.kg ?? MARBLE.kg, .00026, .019);
      if (hd.years != null) { L.age = hd.years; L.vage = 0; } else spr(L, "age", "vage", s.age ?? MARBLE.age, .00026, .024);
      // The travel: the band falls to where it belongs, a little past it, and back.
      spr(this.off, "y", "vy", 0, .00006, .0098); spr(this.off, "r", "vr", 0, .00006, .0098); spr(this.off, "s", "vs", 0, .00003, .0105);
      if (!(D && D.moved && step === 3)) spr(this, "rotP", "vP", STOPS.indexOf(s.sex ?? "unspecified") * SP, .00018, .019);
      KEYS.forEach(k => {
        const on = K === k, own = this.stored(k) != null;
        this.w[k] = tw(this.w[k], on ? 1 : 0, 190);
        this.h[k] = tw(this.h[k], on ? WIDE : step === 4 ? SUM / 4 : own ? THIN : 0, 190);
        this.fill[k] = tw(this.fill[k], own ? 1 : 0, 210); if (Math.abs(this.fill[k] - (own ? 1 : 0)) < .004) this.fill[k] = own ? 1 : 0;
        this.bulge[k] = tw(this.bulge[k], this.hovK === k ? 1 : 0, 110);
      });
      this.gap = tw(this.gap, step === 4 ? 0 : GAP, 190);
      this.swell = tw(this.swell, D && D.moved ? 1 : s.cur === "band" ? .55 : 0, 110);
      // The band leans to the hand, and swings when it is moved.
      const soft = step === 2 ? .25 : 1;
      if (RM) Object.assign(this.lean, { x: 0, z: 0 });
      else {
        spr(this.lean, "x", "vx", this.ptr[0] * -.075 * soft, .00005, .0062);
        spr(this.lean, "z", "vz", this.ptr[1] * .06 * soft, .00005, .0062);
      }
      // At rest the stripes unroll into the terms, then what takes away goes back.
      if (step === 4) { const t = this.clock - this.restAt - 620; this.ph1 = RM ? 1 : ease(clamp(t / 1500, 0, 1)); this.ph2 = RM ? 1 : ease(clamp((t - 1620) / 700, 0, 1)); }
      else { this.ph1 = tw(this.ph1, 0, 90); this.ph2 = tw(this.ph2, 0, 60); if (this.ph1 < .004) this.ph1 = 0; }
      if (!(D && D.moved && step === 4)) { this.vRest *= Math.exp(-dt / 900); this.rest += this.vRest * dt; }
      // With the ring in hand the camera follows only part of the way, so the ring is seen to move; let go, and it settles.
      const held = D && D.moved ? .4 : 1, sh = MEASURE_RING.shot(step, D ? lerp(D.H0, L.H, held) : L.H, D ? lerp(D.kg0, L.kg, held) : L.kg);
      for (const n in sh) { this.cam["v_" + n] = this.cam["v_" + n] || 0; spr(this.cam, n, "v_" + n, sh[n], .0000303, .011); }
      this.fl = tw(this.fl, step === 2 ? FLARE : 0, 260);
      this.V = MEASURE_RING.view(this.cam);
      this.turn = tw(this.turn, clamp(-this.cam.az * .5, -26, 26), 450);
      this.sum = this.sumLayout();
      this.tw = tw;
    },
    film() {
      if (typeof figure !== "object" || !figure.moves) return;
      const c = this.cam, sH = this.L.H / SCULPTURE_SHOT_HEIGHT, k = fit.k;
      figure.filmAt({ az: c.az + this.turn, el: c.e, ty: c.ty / sH, d: c.d / sH, x: fit.fx + k * c.cx, y: fit.fy + k * c.cy, focal: k * c.f, roll: 0 });
    },
    P(x, y, z, lean) {
      const V = this.V;
      if (lean) { const f = V.front; y += this.lean.x * (x * V.R[0] + z * V.R[2]) + this.lean.z * (x * Math.cos(f) + z * Math.sin(f)); }
      return MEASURE_RING.project(V, x, y, z);
    },
    placeReadout() {
      if (!this.tw) return;
      this.roA = this.tw(this.roA, this.clock - this.swapT > 260 ? 1 : 0, 170);
      ro.style.opacity = this.roA.toFixed(3);
      ro.style.transform = "translateY(" + ((1 - this.roA) * 14).toFixed(1) + "px)";
      if (ui.step !== 4) return;
      // The total counts as the ring fills; each line lights as its arc is laid.
      const S = this.sum, t = ro.querySelector(".mz-total"); if (!S || !t) return;
      const v = fmt(Math.round((S.adds * this.ph1 - S.takes * this.ph2) / 10) * 10);
      if (t.textContent !== v) t.textContent = v;
      for (const b of ro.querySelectorAll(".mz-term")) {
        const k = KEYS[+b.dataset.go], p = S.pos.find(a => a.k === k);
        b.toggleAttribute("data-laid", p ? this.ph1 * TAU > Math.min(p.at + .02, TAU - .01) : this.ph2 > .05);
      }
    },

    /* ------------------------------- the hand ------------------------------- */
    pick(px, py) {
      const s = this.state, H = this.hits, near = (pts, t) => pts.some(p => Math.hypot(p.x - px, p.y - py) < t);
      if (s.step === 3) for (const o of H.stops) if (Math.abs(px - o.x) < 52 && Math.abs(py - o.y) < 26) return { kind: "stop", i: o.i };
      if (s.step === 4) { for (const a of H.arcs) if (near(a.pts, 24)) return { kind: "arc", k: a.k }; return { kind: "spin" }; }
      return { kind: near(H.band, 30) ? "band" : "drag" };
    },
    down(e) {
      const [px, py] = toPlate(e), w = this.pick(px, py), L = this.L, K = KEYS[this.state.step], V = this.V;
      const D = { w, x0: px, y0: py, lt: performance.now(), lx: px, ly: py, vel: 0, moved: false, H0: L.H, kg0: L.kg };
      const side = (r, y) => this.P(V.R[0] * r, y, V.R[2] * r);
      if (K === "stature") { D.v0 = L.H; D.ppc = Math.max(.5, this.P(0, L.H, 0).y - this.P(0, L.H + 1, 0).y); }
      else if (K === "mass") { const [y, r] = this.place(1); D.v0 = r; D.ppc = Math.max(.5, side(r + 1, y).x - side(r, y).x); D.sg = px < this.P(0, y, 0).x ? -1 : 1; }
      else if (K === "years") D.v0 = L.age;
      else { const [y, r] = this.place(this.state.step); D.v0 = K ? this.rotP : this.rest; D.rpx = Math.max(20, side(r, y).x - this.P(0, y, 0).x); }
      this.drag = D;
    },
    move(e) {
      const [px, py] = toPlate(e), D = this.drag;
      this.ptr = [clamp((px - this.cam.cx) / 500, -1, 1), clamp((py - 450) / 400, -1, 1)];
      if (D) {
        if (!D.moved && Math.hypot(px - D.x0, py - D.y0) > 5) { D.moved = true; this.setState({ cur: "held" }); }
        if (!D.moved) return;
        const K = KEYS[this.state.step], now = performance.now(), dx = px - D.x0;
        this.lean.vx += clamp(px - D.lx, -40, 40) * -.000009; this.lean.vz += clamp(py - D.ly, -40, 40) * .000008; D.lx = px; D.ly = py;
        if (K === "stature") { const H = clamp(D.v0 + (D.y0 - py) / D.ppc, 120, 230); this.hold.stature = H; this.put("stature", H); }
        else if (K === "mass") { const kg = clamp(MEASURE_RING.kgOf(D.v0 + D.sg * dx / D.ppc), 30, 250); this.hold.mass = kg; this.put("mass", kg); }
        else if (K === "years") { const a = clamp(D.v0 + dx / 9, 14, 99); this.hold.years = a; this.put("years", a); }
        else if (K === "physis") { this.rotP = clamp(D.v0 - dx / D.rpx, -.35, 2 * SP + .35); this.vP = 0; this.put("physis", Math.round(this.rotP / SP)); }
        else { const nv = D.v0 - dx / D.rpx, dt = Math.max(1, now - D.lt); D.vel = .7 * D.vel + .3 * (nv - this.rest) / dt; this.rest = nv; D.lt = now; }
        return;
      }
      const w = this.pick(px, py); this.hovK = w.kind === "arc" ? w.k : null;
      const cur = w.kind === "drag" ? "drag-" + this.state.step : w.kind;
      if (cur !== this.state.cur) this.setState({ cur });
    },
    leave() { if (!this.drag) { this.hovK = null; if (this.state.cur) this.setState({ cur: null }); } },
    release() {
      const D = this.drag; if (!D) return;
      this.drag = null; this.hold = {};
      if (!D.moved) { if (D.w.kind === "arc") this.go(KEYS.indexOf(D.w.k)); else if (D.w.kind === "stop") this.put("physis", D.w.i); }
      else if (this.state.step === 4 && !this.reduce) this.vRest = clamp(D.vel, -.012, .012);
      if (this.state.cur) this.setState({ cur: null });
    },

    typed(f, text, commit) {
      const s = this.state, imp = this.imp(), blank = !String(text).trim(), n = parseFloat(String(text).replace(",", "."));
      const ok = (v, lo, hi) => commit || (v >= lo && v <= hi);
      if (f === "cm") { if (blank) { if (commit) this.setState({ cm: null }); return; } if (isFinite(n) && ok(n, 120, 230)) this.setState({ cm: clamp(n, 120, 230) }); }
      else if (f === "ft" || f === "in") {
        // Already taken as typed: once more would read the other field off the height it made (6 ft 13 in is 7 ft 1 in) and count it twice.
        const same = this.tookFt && this.tookFt.f === f && this.tookFt.text === text; this.tookFt = null;
        if (commit && same) return;
        const [ft0, in0] = s.cm != null ? fi(s.cm) : [5, 2], ft = f === "ft" ? n : ft0, inch = f === "in" ? (blank ? 0 : n) : in0;
        if (!isFinite(ft) || !isFinite(inch)) return; const cm = (ft * 12 + inch) * 2.54; if (ok(cm, 120, 230)) { this.setState({ cm: clamp(cm, 120, 230) }); if (!commit) this.tookFt = { f, text }; }
      } else if (f === "kg") { if (blank) { if (commit) this.setState({ kg: null }); return; } const kg = imp ? n * KG : Math.round(n * 10) / 10; if (isFinite(kg) && ok(kg, 30, 250)) this.setState({ kg: clamp(kg, 30, 250) }); }
      else if (f === "age") { if (blank) { if (commit) this.setState({ age: null }); return; } if (isFinite(n) && ok(n, 14, 99)) this.setState({ age: clamp(Math.round(n), 14, 99) }); }
    },

    /* ------------------------------- the drawing ------------------------------- */
    palette() {
      const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      if (this.themeFor === theme) return;
      this.themeFor = theme;
      const V = theme === "dark" ? DARK : LIGHT, c = this.c = { dark: theme === "dark", bg: hex(V.bg), ink: hex(V.ink), faint: hex(V.faint) };
      KEYS.forEach(k => {
        const p = hex(V[PIG[k]]);
        c[k] = { on: p, in: mix(c.bg, p, .5), pale: mix(c.bg, p, .13), paleIn: mix(c.bg, p, .07), edge: mix(c.bg, p, .75), trace: hex(V[PIG[k] + "T"]), text: ratio(p, c.bg) >= ratio(p, c.ink) ? c.bg : c.ink };
      });
    },
    canvas(c) {
      const r = stage.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const x = c.getContext("2d");
      this.sf = dpr * fit.k; this.o = [dpr * fit.sx, dpr * fit.sy];
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
      x.setTransform(this.sf, 0, 0, this.sf, ...this.o); x.globalAlpha = 1; x.lineJoin = "round";
      return x;
    },
    /* The band's radius at a height: wider lower down when it leans out. */
    rad(r, y) { return r + this.fl * (this.yTop - y); },
    /* A length of the band from angle a0 (going to the right as it faces you), between two heights. The half nearer the eye is drawn over the figure, the rest behind it; its outside where that faces the eye, else its inside. */
    band(y0, y1, r, a0, len, out, inn, al = 1) {
      if (len < .002 || y1 - y0 < .05 || al < .01) return;
      const n = Math.max(1, Math.ceil(len / TAU * 180)), top = [], bot = [], kind = [], r0 = this.rad(r, y0), r1 = this.rad(r, y1), my = (y0 + y1) / 2;
      for (let i = 0; i <= n; i++) { const t = a0 - len * i / n, c = Math.cos(t), z = Math.sin(t); top.push(this.P(r1 * c, y1, r1 * z, true)); bot.push(this.P(r0 * c, y0, r0 * z, true)); }
      for (let i = 0; i < n; i++) { const t = a0 - len * (i + .5) / n; const f = this.faces(t, r, my); kind.push(f ? (this.near(t) ? 3 : 1) : 0); }
      for (let i = 0; i < n;) {
        let j = i; while (j < n && kind[j] === kind[i]) j++;
        const c = kind[i] & 2 ? this.cf : this.cb;
        c.globalAlpha = al; c.fillStyle = rgb(kind[i] & 1 ? out : inn); c.beginPath();
        for (let q = i; q <= j; q++) q === i ? c.moveTo(top[q].x, top[q].y) : c.lineTo(top[q].x, top[q].y);
        for (let q = j; q >= i; q--) c.lineTo(bot[q].x, bot[q].y);
        c.closePath(); c.fill(); i = j;
      }
    },
    near(a) { return Math.cos(a - this.V.front) > 0; },
    faces(a, r, y) { const C = this.V.C; return Math.cos(a) * C[0] + Math.sin(a) * C[2] - this.rad(r, y) + this.fl * (C[1] - y) > 0; },
    /* A fact not given yet: the band's ground, barely toned, between two edges. */
    empty(k, y0, y1, r, a0, len, al = 1) {
      const c = this.c[k], e = Math.min(.5, (y1 - y0) / 3);
      this.band(y0, y1, r, a0, len, c.pale, c.paleIn, al);
      this.band(y0, y0 + e, r, a0, len, c.edge, c.in, al); this.band(y1 - e, y1, r, a0, len, c.edge, c.in, al);
    },
    /* Words set round the band, each letter stood on it in perspective; only where it faces you. */
    text(str, y, r, th, cm, col, a) {
      if (a < .02) return;
      const font = "italic 500 40px " + SERIF, chs = [...str]; let ad = this.advC.get(str);
      const c = this.cf; c.font = font; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = rgb(col);
      if (!ad) { if (this.advC.size > 300) this.advC.clear(); ad = chs.map(ch => c.measureText(ch).width); this.advC.set(str, ad); }
      const u = cm / 40, W = ad.reduce((t, v) => t + v, 0) * u, sf = this.sf, [o0, o1] = this.o, az = this.P(0, y, 0).z;
      let s = -W / 2;
      chs.forEach((ch, i) => {
        const wch = ad[i] * u, t = th - (s + wch / 2) / r; s += wch;
        if (ch === " ") return;
        const ct = Math.cos(t), st = Math.sin(t), rr = this.rad(r, y), X = rr * ct, Z = rr * st, p0 = this.P(X, y, Z, true);
        const f = clamp((az - p0.z) / (r * .25), 0, 1); if (f <= 0) return;
        const e = .5, pT = this.P(X + st * e, y, Z - ct * e, true), g = 1 / Math.hypot(1, this.fl), ru = rr - this.fl * e * g, pU = this.P(ru * ct, y + e * g, ru * st, true), q = u / e;
        c.globalAlpha = a * f;
        c.setTransform(sf * (pT.x - p0.x) * q, sf * (pT.y - p0.y) * q, -sf * (pU.x - p0.x) * q, -sf * (pU.y - p0.y) * q, o0 + sf * p0.x, o1 + sf * p0.y);
        c.fillText(ch, 0, 9);
      });
      c.setTransform(sf, 0, 0, sf, o0, o1); c.globalAlpha = 1;
    },
    shadow() {
      const c = this.cb, f0 = this.P(0, 0, 0), V = this.V, ex = this.P(V.R[0] * 34, 0, V.R[2] * 34), ez = this.P(V.R[2] * 34, 0, -V.R[0] * 34);
      const rx = Math.max(4, Math.hypot(ex.x - f0.x, ex.y - f0.y)), ry = Math.max(3, Math.hypot(ez.x - f0.x, ez.y - f0.y)), k = this.c.dark ? "0,0,0" : "36,32,27", a = this.c.dark ? .5 : .16;
      c.save(); c.translate(f0.x, f0.y); c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, "rgba(" + k + "," + a + ")"); g.addColorStop(.5, "rgba(" + k + "," + a * .35 + ")"); g.addColorStop(1, "rgba(" + k + ",0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
    },
    /** Everything a frame is drawn from: the same key, the same picture, and the canvases are left as they are. */
    key() {
      const s = this.state;
      return frameKey(this.themeFor, this.reduce, fit, stage.clientWidth, stage.clientHeight, devicePixelRatio, document.fonts && document.fonts.status, this.advC && this.advC.size,
        s.step, s.cm, s.kg, s.age, s.sex, s.units, this.L, this.off, this.lean, this.w, this.h, this.fill, this.bulge, this.gap, this.swell,
        this.rotP, this.ph1, this.ph2, this.rest, this.fl, this.cam);
    },
    draw() {
      this.palette();
      this.cb = this.canvas(backC); this.cf = this.canvas(frontC);
      this.hits = { band: [], stops: [], arcs: [] };
      const s = this.state, step = s.step, K = KEYS[step], L = this.L, [py, pr] = this.place(step), F = this.V.front + this.off.s;
      const r = Math.max(34, pr + this.off.r), gr = Math.hypot(1, this.fl), sw = this.swell * 1.6;
      this.shadow();
      // The stripes in their order, the top one first; the one in hand keeps the band's place.
      const hs = KEYS.map(k => (this.h[k] + (K === k ? sw : 0)) / gr), seen = hs.map(h => clamp(h * gr / THIN, 0, 1)), at = [];
      let y = 0;
      hs.forEach((h, i) => { if (i) y -= this.gap / gr * seen[i]; at.push([y - h, y]); y -= h; });
      const tot = -y, wt = KEYS.reduce((a, k) => a + this.w[k], 0), wn = Math.max(1, wt);
      const ref = KEYS.reduce((a, k, i) => a + this.w[k] * (at[i][0] + at[i][1]) / 2, 0) / wn + (1 - Math.min(1, wt)) * -tot / 2;
      const base = Math.max(py + this.off.y - ref, tot + .4);        // never through the floor
      this.yTop = base;
      const un = this.ph1, a0 = un > 0 ? this.rest + this.V.front - un * TAU : F + Math.PI, len = TAU * (1 - un);
      KEYS.forEach((k, i) => {
        const y0 = base + at[i][0], y1 = base + at[i][1], c = this.c[k], f = this.fill[k];
        if (y1 - y0 < .05) return;
        if (k === "years" && this.w[k] > .01 && un === 0) return this.years(y0, y1, r, F, this.w[k]);
        if (f < 1) this.empty(k, y0, y1, r, a0, len, seen[i]);
        // Given, the colour runs round the band from the front, both ways.
        if (f > 0) un > 0 ? this.band(y0, y1, r, a0, len, c.on, c.in) : this.band(y0, y1, r, F + Math.PI * f, TAU * f, c.on, c.in);
      });
      if (K) {
        const i = KEYS.indexOf(K), y0 = base + at[i][0], y1 = base + at[i][1], my = (y0 + y1) / 2, c = this.c[K], a = clamp((this.w[K] - .4) / .6, 0, 1), size = (y1 - y0) * 1.02 * gr, imp = this.imp();
        const col = mix(c.trace, c.text, this.fill[K]);
        if (K === "stature") this.text(imp ? ftin(L.H / 2.54) : Math.round(L.H) + " cm", my, r, F, size, col, a);
        else if (K === "mass") this.text(imp ? Math.round(L.kg / KG) + " lb" : (Math.round(L.kg * 2) / 2) + " kg", my, r, F, size, col, a);
        else if (K === "years") this.text(Math.round(L.age) + " years", my, r, F + YAT, size * 1.04, c.trace, a);
        else STOPS.forEach((sx, j) => {
          const t = F + this.rotP - j * SP, on = Math.round(this.rotP / SP) === j, p = this.P(r * Math.cos(t), my, r * Math.sin(t), true);
          this.text(SEXN[sx], my, r, t, size * .92, col, a * (on ? 1 : .62));
          this.hits.stops.push({ i: j, x: p.x, y: p.y });
        });
        for (let q = 0; q < 90; q++) { const t = q / 90 * TAU, rr = this.rad(r, my); this.hits.band.push(this.P(rr * Math.cos(t), my, rr * Math.sin(t), true)); }
      }
      if (un > 0) this.terms(base - tot / 2, r, un);
    },
    /* Years: a block for each one lived, out of a hundred, beginning beside the words; as another fact is taken up they close into a stripe. */
    years(y0, y1, r, F, w) {
      const c = this.c.years, bg = this.c.bg, ft = this.c.faint, own = this.stored("years") != null, e = ease(clamp(w, 0, 1));
      const n = lerp(own ? 100 : 0, this.L.age, e), slot = lerp(TAU / 100, SLOT, e), cut = lerp(1.02, .74, e), st = F + lerp(0, YAT - YGAP / 2, e);
      for (let j = 0; j < 100; j++) {
        const a = st - j * slot, on = clamp(n - j, 0, 1), dec = (j + 1) % 10 === 0;
        if (on < 1) this.band(y0, y0 + (y1 - y0) * (dec ? .34 : .2), r, a, slot * cut, mix(bg, ft, .42), mix(bg, ft, .28), e);
        if (on > 0) { const y = lerp(y0, y1, on); own ? this.band(y0, y, r, a, slot * cut, c.on, c.in) : this.band(y0, y, r, a, slot * cut, mix(bg, c.on, .3), mix(bg, c.on, .18)); }
      }
    },
    /* At rest: each term an arc as long as what it adds; what takes away, hatched back from the end. */
    terms(my, r, un) {
      const S = this.sum, a0 = this.rest + this.V.front, shown = TAU * un - S.back * this.ph2;
      const pt = (a, y) => this.P(r * Math.cos(a), y, r * Math.sin(a), true);
      for (const t of S.pos) {
        const len = clamp(shown - t.at, 0, t.len); if (len <= 0) continue;
        const h = SUM / 2 + 2.6 * this.bulge[t.k], c = this.c[t.k], own = this.stored(t.k) != null;
        own ? this.band(my - h, my + h, r, a0 - t.at, len, c.on, c.in) : this.empty(t.k, my - h, my + h, r, a0 - t.at, len);
        const half = NAMES[t.k].length * 3.9 / r + .07, hi = a0 - t.at - half, lo = a0 - t.at - Math.min(t.len, TAU - S.back - t.at) + half, f0 = this.V.front, turn = TAU * Math.round((f0 - (hi + lo) / 2) / TAU);
        if (t.len * r > 60) this.text(NAMES[t.k], my, r, clamp(f0, lo + turn, hi + turn), SUM * 1.02, own ? c.text : c.trace, clamp((len / Math.min(t.len, TAU - S.back - t.at) - .7) * 5, 0, 1));
        const pts = []; for (let a = 0; a < len; a += .07) pts.push(pt(a0 - t.at - a, my));
        this.hits.arcs.push({ k: t.k, pts });
      }
      if (this.ph2 < .02) return;
      for (const t of S.neg) {
        const h = SUM / 2 + 2.6 * this.bulge[t.k], c = this.c[t.k], pts = [], end = t.at + t.len;
        for (let a = t.at + t.len * (1 - this.ph2); a < end - .04; a += .05) {
          const p = pt(a0 - a, my - h), q = pt(a0 - a - .04, my + h), fr = this.faces(a0 - a - .02, r, my), x = fr && this.near(a0 - a - .02) ? this.cf : this.cb;
          x.globalAlpha = 1; x.strokeStyle = rgb(fr ? c.on : c.in); x.lineWidth = 3; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); pts.push(pt(a0 - a, my));
        }
        this.hits.arcs.push({ k: t.k, pts });
      }
    }
  };

  /* ---------------------------------- words ---------------------------------- */
  /** What the estimate is worth: nothing without a weight, a range once all four are given (to 50 kcal). */
  const restLine = (B, n) => !B.weighed ? "Weight counts the most, so there is no estimate without it."
    : B.range ? "Most people measure within 10% of this: " + B.range.map(v => fmt(Math.round(v / 50) * 50)).join(" to ") + ". With a lot of muscle, often more."
    : n + " of 4 given; the rest are the marble’s. Give all four to see the range.";

  /** The reading at the right: one question, one figure, one line on what it does to the estimate; at rest, the sum line by line. */
  function readoutHtml() {
    const R = room, s = R.state, step = s.step, K = KEYS[step], rest = step === 4, imp = R.imp(s);
    const B = R.burn(s), n = KEYS.filter(k => R.stored(k, s) != null).length, own = K ? R.stored(K, s) != null : false;
    const ink = K ? "var(--" + PIG[K] + "-trace)" : "var(--ink-soft)";
    let h = '<p class="eyebrow"><span class="n">' + STAGE_NUMERALS.measure + '</span> / Measure · ' + NAMES[K || "rest"] + '</p>' +
      '<h1 class="mz-q" id="mz-title" tabindex="-1">' + Q[K || "rest"] + '</h1>';
    if (K && K !== "physis") {
      const ty = f => s.typing && s.typing.f === f ? s.typing.text : null;
      const field = (f, val, ph, unit, aria) => { const t = ty(f), shown = t != null ? t : val; return '<label class="mz-field"><input class="mz-in" data-f="' + f + '" value="' + esc(shown) + '" placeholder="' + ph + '" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="' + aria + '" style="width:' + fieldWidth(String(shown || ph)) + 'em"><span class="mz-unit" style="color:' + ink + '">' + unit + '</span></label>'; };
      const [ft, inch] = s.cm != null ? fi(s.cm) : ["", ""];
      h += '<div class="mz-val mz-val-num">' + (K === "stature" ? (imp ? field("ft", ft === "" ? "" : String(ft), "5", "ft", "Height, feet") + field("in", inch === "" ? "" : String(inch), "2", "in", "Height, inches") : field("cm", s.cm != null ? String(Math.round(s.cm)) : "", String(MARBLE.cm), "cm", "Height in centimetres"))
        : K === "mass" ? field("kg", s.kg != null ? (imp ? String(Math.round(s.kg / KG)) : String(Math.round(s.kg * 10) / 10)) : "", imp ? "154" : String(MARBLE.kg), imp ? "lb" : "kg", imp ? "Body weight in pounds" : "Body weight in kilograms")
        : field("age", s.age != null ? String(s.age) : "", String(MARBLE.age), "years", "Age in years")) + '</div>';
    } else if (K) {
      h += '<div class="mz-val mz-val-phys" role="radiogroup" aria-label="Sex">' + STOPS.map((sx, i) => {
        const on = s.sex === sx;
        return '<button type="button" role="radio" class="mz-stop" data-sex="' + sx + '" aria-checked="' + on + '" tabindex="' + (on || (!s.sex && i === 0) ? 0 : -1) + '" style="color:' + (on ? "var(--ink)" : "var(--ink-faint)") + '">' +
          '<span class="mz-stop-l" style="font-style:' + (on ? "italic" : "normal") + '">' + SEXN[sx] + '</span><span class="mz-stop-bar" style="transform:' + (on ? "scaleX(1)" : "scaleX(0)") + '"></span></button>';
      }).join("") + '</div>';
    } else if (!B.weighed) h += '<div class="mz-val mz-val-num"><button type="button" class="mz-ask" data-go="' + KEYS.indexOf("mass") + '">Give your weight</button></div>';
    else h += '<div class="mz-val mz-val-num"><span class="mz-total">' + (ro.querySelector(".mz-total")?.textContent || "0") + '</span><span class="mz-unit mz-unit-rest" style="color:' + ink + '">kcal a day</span></div>';

    const v = K ? B.parts[step].v : 0, does = v < 0 ? "Takes " + fmt(-v) + " kcal off the estimate." : "Adds " + fmt(v) + " kcal to the estimate.";
    h += '<p class="mz-line">' + (
      K === "stature" ? (own ? (imp ? Math.round(s.cm) + " cm. " : ftin(s.cm / 2.54) + ". ") + does : "Not given yet, so the marble’s " + (imp ? "5′ 2″" : MARBLE.cm + " cm") + " counts.")
      : K === "mass" ? (own ? (imp ? Math.round(s.kg * 10) / 10 + " kg. " : Math.round(s.kg / KG) + " lb. ") + does : "Not given yet, so the marble’s " + (imp ? "154 lb" : MARBLE.kg + " kg") + " counts.")
      : K === "years" ? (own ? does.slice(0, -1) + ": 5 for each year. That is an average between people, not what you lose each birthday." : "Not given yet, so the marble’s thirty counts.")
      : K ? "The equation has a male and a female version, 166 kcal apart, mostly for lean tissue. " + (own ? does : "Not chosen yet, so the midpoint counts.")
      : restLine(B, n)) + '</p>';
    if (rest && B.weighed) {
      const HOW = { stature: () => "6.25 × " + Math.round(s.cm ?? MARBLE.cm) + " cm", mass: () => "10 × " + (Math.round((s.kg ?? MARBLE.kg) * 10) / 10) + " kg", years: () => "−5 × " + (s.age ?? MARBLE.age), physis: () => s.sex === "male" ? "male" : s.sex === "female" ? "female" : "midpoint" };
      h += '<div class="mz-terms">' + B.parts.map((p, i) => '<button type="button" class="mz-term" data-go="' + i + '" title="Change ' + NAMES[p.k].toLowerCase() + '">' +
        '<span class="mz-block' + (p.v < 0 ? " is-off" : "") + '" style="--c:var(--' + PIG[p.k] + '); opacity:' + (p.own ? 1 : .4) + '"></span><span class="mz-term-n">' + NAMES[p.k] + '</span>' +
        '<span class="mz-term-h">' + HOW[p.k]() + (p.own ? "" : ", the marble’s") + '</span><span class="mz-term-v">' + signed(p.v) + '</span></button>').join("") + '</div>' +
        '<p class="mz-source">An estimate by the <a href="' + RESTING_BURN.url + '" target="_blank" rel="noopener">Mifflin–St Jeor equation (1990)</a>, made from adults of 19 to 78. It doesn’t fit pregnancy, and is rougher with thyroid disease or after losing a lot of weight.' + (s.sex === "male" || s.sex === "female" ? "" : " “Not said” takes the midpoint.") + '</p>';
    }
    const link = (label, attrs, on) => '<button type="button" class="mz-link"' + attrs + (on === undefined ? "" : ' aria-pressed="' + on + '"') + '>' + label + '</button>';
    h += '<p class="mz-hint">' + HINT[K || "rest"] + '</p><div class="mz-acts">' +
      (K === "stature" || K === "mass" ? '<div role="group" aria-label="Units" class="mz-units">' + link("cm, kg", ' data-units="metric"', !imp) + link("ft, lb", ' data-units="imperial"', imp) + '</div>' : "") +
      (K && own ? link("Clear", ' data-act="clear" aria-label="Clear ' + NAMES[K].toLowerCase() + '"') : "") +
      (rest && n > 0 ? link("Clear your measure", ' data-act="wipe"') : "") + '</div>';
    return h;
  }

  /* A render can set off another (a field losing the focus as it is replaced): that one waits its turn. */
  let rendering = false;
  function render() {
    if (!live()) return;
    if (rendering) { queueMicrotask(render); return; }
    rendering = true;
    try { renderNow(); } finally { rendering = false; }
  }
  function renderNow() {
    const R = room, s = R.state, step = s.step, K = KEYS[step], cur = s.cur || "";
    morph(ro, readoutHtml());
    ro.dataset.step = STEPS[step];
    // A field not being typed in shows the value as it is now.
    for (const i of ro.querySelectorAll(".mz-in")) if (i !== document.activeElement && i.value !== i.getAttribute("value")) i.value = i.getAttribute("value");
    const grab = step === 0 ? "ns-resize" : step === 1 ? "ew-resize" : "grab";
    pad.style.cursor = cur === "arc" || cur === "stop" ? "pointer" : cur === "held" ? (step < 2 ? grab : "grabbing") : cur ? grab : "default";
    const B = R.burn(s), n = KEYS.filter(k => R.stored(k, s) != null).length, own = K ? R.stored(K, s) != null : false;
    const value = K === "physis" ? SEXN[s.sex] : [...ro.querySelectorAll(".mz-field")].map(f => f.firstChild.value + " " + f.lastChild.textContent).join(" ");
    const said = K ? NAMES[K] + ": " + (own ? value + ". " + ro.querySelector(".mz-line").textContent : "not given") : (B.weighed ? "Estimated resting burn: about " + fmt(Math.round(B.total / 10) * 10) + " kcal a day. " : "") + restLine(B, n);
    if (spokenEl.textContent !== said) spokenEl.textContent = said;
    // The footer's index: a block a fact, filled in its colour once given; the sum, the four together.
    morph(foot, STEPS.map((k, i) => {
      const isRest = k === "rest", given = q => R.stored(q, s) != null;
      const title = isRest ? "At rest: what the four burn" : NAMES[k] + (given(k) ? ", given" : ", not given");
      const block = (q, x, w) => '<rect x="' + x + '" y="-6" width="' + w + '" height="12" rx="1" style="fill:' + (given(q) ? "var(--" + PIG[q] + ")" : "transparent") + '; stroke:' + (given(q) ? "transparent" : "var(--ink-faint)") + '; stroke-width:1; transition:fill .3s ease"></rect>';
      return '<button type="button" data-go="' + i + '" title="' + title + '" aria-label="' + title + '"' + (step === i ? ' aria-current="step"' : "") + '>' +
        '<svg width="30" height="24" viewBox="-15 -12 30 24" aria-hidden="true">' + (isRest ? KEYS.map((q, j) => block(q, -13.5 + j * 7, 5)).join("") : block(k, -13, 26)) + '</svg>' +
        '<span>' + NAMES[k] + '</span></button>';
    }).join(""));
    foot.hidden = Stages.narrow;
  }

  // A line of the sum pointed at lifts its arc.
  ro.addEventListener("pointerover", e => { const t = e.target.closest(".mz-term"); room.hovK = t ? KEYS[+t.dataset.go] : null; });
  ro.addEventListener("pointerleave", () => { room.hovK = null; });

  /* --------------------------------- the hand --------------------------------- */
  pad.addEventListener("pointerdown", e => {
    if (Stages.busy || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    try { pad.setPointerCapture(e.pointerId); } catch (_) {}
    room.down(e);
  });
  pad.addEventListener("pointermove", e => { if (live()) room.move(e); });
  pad.addEventListener("pointerleave", () => room.leave());
  addEventListener("pointerup", () => room.release());
  addEventListener("pointercancel", () => room.release());

  /* The wheel goes from step to step, and leaves the stage at either end. */
  let owns = false, acc = 0, spent = false, wheelAt = 0, movedAt = 0;
  addEventListener("wheel", e => {
    owns = false;
    if (!live() || Stages.busy || Stages.narrow || e.ctrlKey || (e.target.closest && e.target.closest(".mz-ro input"))) return;
    const now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 32 : 1);
    if (now - wheelAt > 380) { acc = 0; spent = false; }
    wheelAt = now;
    const can = d > 0 ? ui.step < STEPS.length - 1 : ui.step > 0;
    owns = can || now - movedAt < 750;
    if (!can || spent) return;
    acc += d;
    if (Math.abs(acc) > 70) { acc = 0; spent = true; movedAt = now; room.go(ui.step + Math.sign(d)); }
  }, { capture: true, passive: true });

  addEventListener("keydown", e => {
    const el = e.target instanceof Element ? e.target : document.body;
    // A radio group keeps its arrows (below), but not the page keys.
    if (!live() || Stages.busy || el.closest("input, textarea, select") || (el.closest("[role=radiogroup]") && !/^Page(Up|Down)$/.test(e.key))) return;
    const side = { ArrowRight: 1, ArrowLeft: -1, PageDown: 1, PageUp: -1 }[e.key], up = { ArrowUp: 1, ArrowDown: -1 }[e.key], K = KEYS[ui.step];
    if (side) { e.preventDefault(); room.go(ui.step + side); }
    else if (up && K) { e.preventDefault(); room.stepBy(K, up * (e.shiftKey && K !== "physis" ? 10 : 1)); }
  });

  /* --------------------------------- typing --------------------------------- */
  const ringOf = f => f === "kg" ? "mass" : f === "age" ? "years" : "stature";
  ro.addEventListener("input", e => {
    const t = e.target; if (!t.matches(".mz-in")) return;
    ui.typing = { f: t.dataset.f, text: t.value };
    room.typed(t.dataset.f, t.value, false);
    render();
  });
  ro.addEventListener("focusout", e => {
    const t = e.target; if (!t.matches(".mz-in")) return;
    room.typed(t.dataset.f, t.value, true);
    room.setState({ typing: null });
  });
  ro.addEventListener("keydown", e => {
    const t = e.target, k = e.key;
    if (t.matches(".mz-in")) {
      const d = { ArrowUp: 1, ArrowDown: -1 }[k];
      if (d) { e.preventDefault(); ui.typing = null; room.stepBy(ringOf(t.dataset.f), d * (e.shiftKey ? 10 : 1)); }
      else if (k === "Enter" || k === "Escape") t.blur();
      return;
    }
    const grp = t.closest("[role=radiogroup]"), side = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[k];
    if (grp && side) {
      e.preventDefault();
      const bs = [...grp.querySelectorAll("[role=radio]")], i = Math.max(0, bs.findIndex(b => b.getAttribute("aria-checked") === "true"));
      bs[(i + side + bs.length) % bs.length].click();
      const n = grp.querySelector("[aria-checked=true]"); if (n) n.focus({ preventScroll: true });
    }
  });

  const onClick = e => {
    const t = e.target, K = KEYS[ui.step];
    const g = t.closest("[data-go]");
    if (g) { room.go(+g.dataset.go, e.detail === 0); return; }
    const u = t.closest("[data-units]");
    if (u) { if (u.dataset.units !== M.units) room.setState({ units: u.dataset.units, typing: null }); return; }
    const sx = t.closest("[data-sex]");
    if (sx) { room.setState({ sex: sx.dataset.sex }); return; }
    const act = t.closest("[data-act]"), a = act && act.dataset.act;
    if (a === "clear" && K) room.clearFact(K);
    else if (a === "wipe") { room.setState({ cm: null, kg: null, age: null, sex: null, typing: null }); announce("Your measure is cleared"); }
  };
  ro.addEventListener("click", onClick);
  foot.addEventListener("click", onClick);

  /* -------------------------------- each frame -------------------------------- */
  let raf = 0, last = 0, leftAt = 0, refit = true, drawn = "";
  function loop(now) {
    raf = 0;
    if (!live()) {
      if (!leftAt) leftAt = now;
      if (now - leftAt > 900) { leftAt = 0; last = 0; return; }
    } else leftAt = 0;
    raf = requestAnimationFrame(loop);
    if (Stages.opening) { last = 0; return; }
    const dt = clamp(now - (last || now), 0, 100); last = now;
    if (refit) { refit = false; drawn = ""; fitPlate(); }
    try {
      room.palette();
      room.frame(dt);
      room.placeReadout();
      if (!Stages.narrow) { const k = room.key(); if (k !== drawn) { drawn = k; room.draw(); } if (live()) room.film(); }
    } catch (err) { if (!loop.err) { loop.err = 1; console.warn("Measure: " + err.message); } }
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(loop); };
  addEventListener("resize", () => { refit = true; if (live()) render(); });
  new ResizeObserver(() => { refit = true; }).observe(sec);
  if (document.fonts) document.fonts.ready.then(() => room.advC && room.advC.clear());

  /* --------------------------------- the stage -------------------------------- */
  /* The camera a change of stage travels to; filmAt moves its end onto the room's camera as it goes. */
  SCULPTURE_SHOTS["measure-plate"] = { az: -9, el: -5, ty: 79, d: 480, sx: .34, sy: .52, fov: 34 };
  SCULPTURE_SHOTS["measure"] = SCULPTURE_SHOTS["targets-front"];
  let from = null, openAt = null;

  Stages.register("measure", {
    arrive() { from = Stages.from; openAt = ["four", "mark", "seal", "dial"].includes(Stages.at) ? "rest" : Stages.at; },
    enter() {
      // Stepping back from Nutrition lands on the sum; any other arrival starts at the first fact still to give.
      const firstMissing = () => { const i = KEYS.findIndex(k => room.stored(k) == null); return i < 0 ? 4 : i; };
      const at = STEPS.includes(openAt) ? STEPS.indexOf(openAt) : from === "nutrition" ? 4 : M.complete ? 0 : firstMissing();
      openAt = null;
      ui.step = at; ui.cur = null; ui.typing = null;
      room.reset(at);
      room.swapT = room.clock - (Stages.still ? 1e4 : 0);
      ro.style.opacity = "0";
      refit = true; fitPlate();
      render();
      run();
    },
    place: () => STEPS[ui.step],
    shot: () => Stages.narrow ? "measure" : "measure-plate",
    // The wheel goes from step to step, and leaves the stage at either end.
    wheel: () => owns ? false : undefined,
    focus: () => $("mz-title"),
    footer() {
      const s = ui.step, end = s === STEPS.length - 1;
      return {
        back: s > 0 ? NAMES[STEPS[s - 1]] : selection.isEmpty() ? "Your muscles" : "Training focus",
        skip: s < 4 ? "Skip for now" : "",
        next: end ? "Nutrition" : NAMES[STEPS[s + 1]],
        hint: "or scroll"
      };
    },
    onNext() { if (ui.step < STEPS.length - 1) room.go(ui.step + 1); else if (!Stages.busy) Stages.go("nutrition"); return true; },
    onBack() { if (ui.step > 0) room.go(ui.step - 1); else Stages.go("targets"); return true; },
    onSkip() { Stages.go("nutrition"); return true; }
  });
})();
