/* ===========================================================================
   Nutrition stage (optional): the day as a rainbow.

   The day is a thick flat rainbow round the marble: a band a meal, as thick
   as the meal's calories, in the colour of its time of day. Steps:

     −1         how much you move: before there is a rainbow, the walk a normal
                day leaves, pressed into the ground (nutrition-walk.js)
     0          the goal: the rainbow swells or slims with it, and is pulled
                wider or in by hand; "How it's worked out" is the sum
     1          the meals: it opens like a telescope along the hours, each
                arch slid to its own; how many, from when to when, what diet
     2 … n + 1  each meal: its band comes round you with its name on it, and
                what still stands round the figure is what is left to eat
     n + 2      the day: the bands come home one by one as the total counts;
                off it, for adults, a page on creatine and protein powder

   Nothing moves by itself. The bands and the camera travel when the step
   changes and give under the hand. How thick, where and seen from where are
   nutrition-rainbow.js's numbers.

   The bands are drawn on two canvases, one under the sculpture and one over
   it, and the ground on a third below those (soft-ground.js); the figure is
   filmed through the same camera (AnatomySculpture.filmAt).
   The words are set in a 1440 × 900 plate scaled to the screen. On a phone
   the rainbow and the ground are left out for now.

   Every number is the routine's NutritionPlan (nutrition.js), and the dishes
   are its menu's (day-menu.js). The weight is the one given on Measure.
   Nothing is worked out here.
   ========================================================================= */
(() => {
  const nutrition = () => routine.nutrition, fmtK = thousands, N = NUTRITION_RAINBOW, WALK = NUTRITION_WALK;
  const sec = $("stage-nutrition"), stage = $("anatomy-stage"), mount = stage.querySelector(".anatomy-viewport");
  const live = () => Stages.current === "nutrition";
  const TAU = Math.PI * 2, RAD = Math.PI / 180, SERIF = '"Cormorant Garamond", Georgia, serif';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const HH = h => (h < 10 ? "0" : "") + h + ":00";
  const PCT = v => v === 0 ? "= burn" : (v > 0 ? "+" : "−") + Math.abs(Math.round(v * 100)) + "%";
  const WORDS = { 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six" };

  const LIGHT = { bg: "#f3f0ea", ink: "#24201b", faint: "#6b6459", push: "#c38a1e", pull: "#2f5fa8", legs: "#3e7b4c", core: "#b5536f" };
  const DARK = { bg: "#14120f", ink: "#ede6d9", faint: "#9c9283", push: "#d4a03c", pull: "#5d8fd6", legs: "#5fa571", core: "#d27993" };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => "rgb(" + c.join(",") + ")";

  /* Where the walk is, and what is open or pointed at. Steps: −1 how much you move, 0 the goal, 1 the meals, 2… a meal each, then the day. */
  const ui = { step: 0, open: "meals", sum: false, make: false, powder: false, hoverGoal: null, hoverMove: null, food: -1, note: "" };
  let seen = {};   // the dishes each meal has shown, so "Another" doesn't come back to one
  const count = () => nutrition().isValid() ? nutrition().mealsPerDay : 0;
  const MOVE = -1, firstStep = () => nutrition().isValid() ? MOVE : 0;   // without a weight there is nothing to work out yet
  const lastStep = () => N.last(count());
  const mealAt = s => N.mealAt(s, count());
  /* The plan as the rainbow reads it; without a weight it has no meals yet. */
  const day = () => { const n = nutrition(); return { burn: n.isValid() ? n.burn : 2400, meals: n.isValid() ? mealsNow(n) : [] }; };

  /** The day's meals, each with its dish and what that comes to; a meal no dish fits keeps the plan's numbers. */
  function dishes(n) {
    const { plates } = n.menu;
    return n.meals.map((m, i) => {
      const p = plates[i], t = p.totals;
      return p.idea ? { ...m, ...p, kcal: Math.round(t.kcal / 10) * 10, protein: Math.round(t.protein) } : { ...m, ...p };
    });
  }
  /* From the first meal on, a band is as thick as its dish; before that, as its share of the day. */
  const mealsNow = n => ui.step >= 2 ? dishes(n) : n.meals;

  /* ------------------------------ the plate ------------------------------ */
  $("nutrition-panel").innerHTML = '<div class="nr-plate" id="nr-plate"><div class="nr-pad" id="nr-pad"></div><div class="nr-ro" id="nr-ro"></div></div>';
  const plate = $("nr-plate"), pad = $("nr-pad"), ro = $("nr-ro");
  const layer = () => { const c = document.createElement("canvas"); c.className = "nr-canvas"; c.setAttribute("aria-hidden", "true"); return c; };
  const groundC = layer(), backC = layer(), frontC = layer();
  mount.before(groundC); mount.before(backC); mount.after(frontC);
  /* The ground, made the first time it is walked on; null where the browser can't, or the sole is missing (ASSETS-LICENSE.md). Then the step is its words and the figure. */
  let made;
  function softGround() {
    if (made !== undefined) return made;
    // Twice as fine where the screen shows more than about one and a half cells of the coarser one.
    try { made = typeof MARBLE_SOLE === "object" ? new SoftGround(groundC, MARBLE_SOLE, R.sf > 1.2 ? 4096 : 2048, () => { R.pressed = null; drawn = ""; }) : null; }
    catch (err) { made = null; console.info("Nutrition: no footprints here (" + err.message + ")"); }
    if (!made) render();
    return made;
  }
  const fit = { k: 1, sx: 0, sy: 0, fx: 0, fy: 0 };
  function fitPlate() {
    const vw = sec.clientWidth, vh = sec.clientHeight, k = Math.min(vw / 1440, vh / 900), ox = (vw - 1440 * k) / 2, oy = (vh - 900 * k) / 2;
    const s = sec.getBoundingClientRect(), r = stage.getBoundingClientRect(), m = mount.getBoundingClientRect();
    Object.assign(fit, { k, sx: s.left - r.left + ox, sy: s.top - r.top + oy, fx: s.left - m.left + ox, fy: s.top - m.top + oy });
    plate.style.transform = "translate(" + ox + "px," + oy + "px) scale(" + k + ")";
    // The page's own margins, where the masthead and the footer start and end, in the plate's px: a wide screen's words stand on them too.
    const edge = $("stage-foot").getBoundingClientRect();
    plate.style.setProperty("--l", ((edge.left - s.left - ox) / k).toFixed(1) + "px");
    plate.style.setProperty("--r", ((s.left + vw - ox - edge.right) / k).toFixed(1) + "px");
  }
  const toPlate = e => { const r = plate.getBoundingClientRect(), k = r.width / 1440 || 1; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };

  /* ------------------------------ the rainbow ------------------------------ */
  const R = {
    clock: 0, bands: [], cam: null, V: null, drag: null, hover: null, roA: 0, swapT: -1e4, stepT: -1e4, hi: 0, hiFood: 0, parts: null, prints: null, activity: null, activityT: 0, before: 0, walked: 0, pressed: null,
    get still() { return Stages.still; },

    /* The bands follow the meals. One is known by its colour and its place among those of that colour, so adding a snack slips it in and leaves the others standing. */
    sync(fresh) {
      const n = nutrition(), ms = n.isValid() && ui.step !== MOVE ? mealsNow(n) : [], seen = {};
      if (fresh) this.bands = [];
      for (const b of this.bands) b.on = false;
      ms.forEach((m, i) => {
        const hue = N.family(m), key = hue + (seen[hue] = (seen[hue] || 0) + 1);
        let b = this.bands.find(b => b.key === key);
        // A meal slid past noon changes colour; it is the same band still.
        if (!b && this.drag && this.drag.b && this.drag.b.i === i) { b = this.drag.b; b.key = key; b.hue = hue; }
        if (!b) this.bands.push(b = { key, hue, th: 0, vth: 0, z: null, vz: 0, r: null, vr: 0, sp: N.SPRING, vsp: 0, yaw: 0, vyaw: 0, bulge: 0, land: 0 });
        Object.assign(b, { on: true, i, name: m.name, hour: m.hour, kcal: m.kcal });
      });
      this.bands.sort((a, b) => a.hour - b.hour || (a.i ?? 0) - (b.i ?? 0));
    },
    reset() {
      this.sync(true); this.drag = null; this.hover = null; this.roA = 0;
      const s = N.scale(day().burn);
      for (const b of this.bands) b.th = this.still ? b.kcal * s : 0;
      this.cam = null; this.prints = null; this.activity = null;
    },
    P(x, y, z) { return MEASURE_RING.project(this.V, x, y, z); },

    frame(dt) {
      this.clock += dt;
      const still = this.still, step = ui.step, n = nutrition(), end = lastStep(), me = mealAt(step), D = this.drag, since = this.clock - this.stepT;
      const tw = (v, to, ms) => still ? to : v + (to - v) * (1 - Math.exp(-dt / ms));
      const spr = (o, k, v, to, w) => { if (still) { o[k] = to; o[v] = 0; return; } for (let q = dt; q > 0; q -= 8) { const h = Math.min(8, q) / 1000; o[v] += (w * w * (to - o[k]) - 2 * w * o[v]) * h; o[k] += o[v] * h; } };
      // The thickness asks for the goal pointed at, or the hand's own.
      const shown = step === 0 && ui.hoverGoal ? n.figures(ui.hoverGoal).kcal : n.kcal, ask = D && D.kcal ? D.kcal : shown, s = N.scale(day().burn) * ask / (n.kcal || 1);
      for (const b of this.bands) {
        b.bulge = tw(b.bulge, this.hover === b ? 1 : 0, 120);
        spr(b, "th", "vth", b.on ? b.kcal * s + b.bulge * 1.6 : 0, 9);
      }
      this.bands = this.bands.filter(b => b.on || b.th > .15);
      this.walk(tw);
      const c = step === MOVE ? WALK.shots[n.activity] : N.shot(step, day(), sec.clientWidth / fit.k / 2), first = !this.cam;
      if (first) this.cam = { ...c, v: {} };
      for (const k of ["az", "e", "ty", "d", "cx", "cy", "f"]) { const o = this.cam, box = { x: o[k], v: o.v[k] || 0 }; spr(box, "x", "v", c[k], 4.3); o[k] = box.x; o.v[k] = box.v; }
      this.V = MEASURE_RING.view(this.cam);
      let r = N.OPEN, far = Math.abs(this.cam.cx - c.cx) * .5;
      for (let j = this.bands.length - 1; j >= 0; j--) {
        const b = this.bands[j], passed = me >= 0 && b.on && b.i < me, mine = me >= 0 && b.on && b.i === me;
        // The telescope opens from the outside in; at the end the bands come home, the last one first.
        const wait = step === 1 ? b.i * 90 : step === end ? (count() - 1 - b.i) * 230 : 0, ready = still || first || since > wait;
        const z = D && D.b === b && D.z != null ? D.z : step === 1 ? N.zOf(b.hour) : mine ? c.out : passed ? c.d + 190 : -16;
        const rr = mine || passed ? c.r : r, sp = mine || passed ? c.knee : N.SPRING;
        // Round you, a band squares up to you.
        const yaw = mine ? c.yaw : passed ? this.cam.az * RAD : 0;
        if (b.z == null || first) { b.z = z; b.r = rr; b.sp = sp; b.yaw = yaw; }
        if (ready) { spr(b, "z", "vz", z, D && D.b === b ? 18 : 4.6); spr(b, "r", "vr", rr, mine || passed || Math.abs(b.r - rr) > 6 ? 4.6 : 14); spr(b, "sp", "vsp", sp, 4.6); spr(b, "yaw", "vyaw", yaw, 4.6); }
        if (b.on && !passed && step !== 1 && !D) far = Math.max(far, Math.abs(b.z - z) * (step === end ? .28 : 1), mine ? this.short(b, c) : 0);
        b.land = step === end ? Math.max(b.land, clamp(1.1 - Math.abs(b.z + 16) / 60, 0, 1)) : 0;
        r += b.th + (b.th > .5 ? N.GAP : 0);
      }
      this.hi = tw(this.hi, ui.food >= 0 ? 1 : 0, 90); if (ui.food >= 0) this.hiFood = ui.food;
      // The words wait until no band is on its way past them.
      if (far < 46 || this.clock - this.swapT > 2600) this.here = true;
      this.roA = tw(this.roA, this.here && this.clock - this.swapT > 260 ? 1 : 0, 170);
      ro.style.opacity = this.roA.toFixed(3); ro.style.transform = "translateY(" + ((1 - this.roA) * 14).toFixed(1) + "px)";
      // The day's total counts as its bands come home.
      const t = step === end && ro.querySelector(".nr-total");
      if (t) { const v = fmtK(Math.round(this.bands.reduce((a, b) => a + (b.on ? b.kcal * b.land : 0), 0) / 50) * 50); if (t.textContent !== v) t.textContent = v; }
    },
    /* How far the top of a band's doorway still is from where it will stand round you, in plate px. */
    short(b, c) { const p = this.on(b, 0, b.sp + b.r, 0); return p.z > 1 ? Math.hypot(p.x - 720, p.y - c.head) : 999; },
    /* The prints on the ground: those of the answer, laid one after another outward from the figure. Those two answers share stay as they are. */
    walk(tw) {
      const move = ui.step === MOVE ? nutrition().activity : null, to = move ? WALK.prints[move] : 0;
      if (!this.prints) {
        if (!move) { this.walked = 0; return; }
        this.prints = WALK.lay().map((p, i) => ({ ...p, i, a: 0 }));
        // The foot the figure stands on; none without the sculpture.
        if (typeof ANATOMY_MODEL_MALE_BODY === "object" && typeof MARBLE_SOLE === "object") { const S = MARBLE_SOLE; this.prints.push({ i: -1, left: true, x: S.at[0], z: S.at[1], hx: S.along[0], hz: S.along[1], deep: 1.1, wear: 0, a: 0 }); }
      }
      if (move !== this.activity) { this.before = this.activity ? WALK.prints[this.activity] : 0; this.activity = move; this.activityT = this.clock; }
      const pace = Math.min(90, 1700 / Math.max(1, to - this.before)), since = this.clock - this.activityT;
      this.walked = 0;
      for (const p of this.prints) {
        const on = move && p.i < to, wait = p.i < this.before ? 0 : 300 + (p.i - this.before) * pace;
        p.a = !on ? tw(p.a, 0, 130) : this.still || since > wait ? tw(p.a, 1, 70) : p.a;
        if (p.a > .996) p.a = 1; else if (p.a < .004) p.a = 0;
        this.walked += p.a * (p.i + 7);
      }
    },
    film() {
      if (typeof figure !== "object" || !figure.moves) return;
      const c = this.cam, k = fit.k;
      figure.filmAt({ az: c.az, el: c.e, ty: c.ty, d: c.d, x: fit.fx + k * c.cx, y: fit.fy + k * c.cy, focal: k * c.f, roll: 0 });
    },

    /* ------------------------------- the drawing ------------------------------- */
    palette() {
      const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      if (this.theme === theme) return;
      this.theme = theme;
      const T = theme === "dark" ? DARK : LIGHT, c = this.c = { dark: theme === "dark", bg: hex(T.bg), ink: hex(T.ink), faint: hex(T.faint) };
      for (const k of ["push", "pull", "legs", "core"]) { const p = hex(T[k]); c[k] = { on: p, in: mix(c.bg, p, .52), out: mix(p, c.dark ? c.bg : c.ink, .24), pale: mix(c.bg, p, .3), text: c.bg }; }
    },
    canvas(c) {
      const r = stage.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const x = c.getContext("2d"); this.sf = dpr * fit.k; this.o = [dpr * fit.sx, dpr * fit.sy];
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(this.sf, 0, 0, this.sf, ...this.o); x.globalAlpha = 1; x.lineJoin = "round";
      return x;
    },
    /* An edge of a band: up one leg, over, and down the other. Each point with the way out of the curve there. One coming round you stands lower and lower, until its legs leave by the foot of the screen. */
    edge(r, sp) {
      const low = Math.min(0, sp) - N.BELOW * clamp((N.SPRING - sp) / (N.SPRING - N.KNEE), 0, 1), a = [[-r, low, Math.PI]];
      for (let i = 0; i <= 72; i++) { const t = Math.PI * (1 - i / 72); a.push([r * Math.cos(t), sp + r * Math.sin(t), t]); }
      a.push([r, low, 0]); return a;
    },
    /* A point of a band: across, up, and along the way through it (0 its face). */
    on(b, x, y, z) { const s = Math.sin(b.yaw), k = Math.cos(b.yaw); return this.P(x * k + z * s, y, b.z - x * s + z * k); },
    poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.fill(); },
    /* Drawn in two goes, its sides and then its face, so that bands standing in one plane never cover each other's. */
    band(c, b, sides) {
      // The eye as the band has it.
      const E = this.V.C, sy = Math.sin(b.yaw), ky = Math.cos(b.yaw), C = [E[0] * ky - (E[2] - b.z) * sy, E[1], E[0] * sy + (E[2] - b.z) * ky];
      const col = this.c[b.hue], depth = this.P(0, b.sp, b.z).z;
      if (sides) b.face = null;
      if (b.th < .1 || depth < 26) return;
      const inn = this.edge(b.r, b.sp), out = this.edge(b.r + b.th, b.sp), q = (e, z) => e.map(p => this.on(b, p[0], p[1], z));
      const iF = q(inn, 0), oF = q(out, 0);
      // Its inside and its outside, where they face the eye, then its face.
      const strip = (e, F, B, sign, fill) => {
        const see = j => { const p = e[j], m = e[j + 1], t = (p[2] + m[2]) / 2; return sign * ((C[0] - (p[0] + m[0]) / 2) * Math.cos(t) + (C[1] - (p[1] + m[1]) / 2) * Math.sin(t)) > 0; };
        for (let i = 0; i < e.length - 1;) {
          if (!see(i)) { i++; continue; }
          let j = i; while (j < e.length - 1 && see(j)) j++;
          this.poly(c, [...F.slice(i, j + 1), ...B.slice(i, j + 1).reverse()], fill); i = j;
        }
      };
      if (sides) { strip(inn, iF, q(inn, -N.DEPTH), -1, rgb(col.in)); strip(out, oF, q(out, -N.DEPTH), 1, rgb(col.out)); return; }
      if (C[2] <= 0) return;
      const face = [...oF, ...iF.slice().reverse()], mine = b.on && b.i === mealAt(ui.step);
      this.poly(c, face, rgb(mine && this.hi > .01 ? mix(col.on, col.pale, this.hi) : col.on));
      b.face = face;
      // A food pointed at: its length of the band, as long as its calories. The name changes colour where the band pales.
      if (mine && this.hi > .01 && this.parts) {
        const tot = this.parts.reduce((a, v) => a + v, 0) || 1, a0 = 157, span = 134, before = this.parts.slice(0, this.hiFood).reduce((a, v) => a + v, 0) / tot, len = (this.parts[this.hiFood] || 0) / tot, A = [], B = [];
        for (let i = 0; i <= 24; i++) { const t = (a0 - span * (before + len * i / 24)) * RAD, at = r => this.on(b, r * Math.cos(t), b.sp + r * Math.sin(t), 0); A.push(at(b.r + b.th)); B.push(at(b.r)); }
        const part = [...A, ...B.reverse()], light = v => v[0] * .3 + v[1] * .6 + v[2] * .1;
        const off = [col.text, col.on, col.out].sort((p, q) => Math.abs(light(q) - light(col.pale)) - Math.abs(light(p) - light(col.pale)))[0];
        this.letters(c, b, { text: mix(col.text, off, this.hi) });
        c.globalAlpha = this.hi; this.poly(c, part, rgb(col.on)); c.globalAlpha = 1;
        c.save(); c.beginPath(); part.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.clip(); this.letters(c, b, col); c.restore();
        return;
      }
      this.letters(c, b, col);
    },
    /* The meal's name, set round its band. */
    letters(c, b, col) {
      const mine = b.on && b.i === mealAt(ui.step), size = Math.min(b.th * .86, mine ? 34 : 40), u = size / 40, r = b.r + b.th / 2, px = size * this.V.f / this.P(0, b.sp + r, b.z).z;
      const a = clamp((px - 12) / 4, 0, 1) * clamp(b.th / 4, 0, 1);
      if (a < .02 || !b.name) return;
      const str = b.name + (ui.step === lastStep() && count() && nutrition().showsMealKcal ? "  " + fmtK(b.kcal) : ""), chs = [...str];
      c.font = "italic 500 40px " + SERIF; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = rgb(col.text);
      const ad = chs.map(ch => c.measureText(ch).width * u), W = ad.reduce((t, v) => t + v, 0), e = .5, sf = this.sf, [o0, o1] = this.o;
      if (W / r > Math.PI * .95) return;
      let s = -W / 2; c.globalAlpha = a;
      chs.forEach((ch, i) => {
        const t = Math.PI / 2 - (s + ad[i] / 2) / r; s += ad[i];
        if (ch === " ") return;
        const ct = Math.cos(t), st = Math.sin(t), x = r * ct, y = b.sp + r * st, p = this.on(b, x, y, 0), T = this.on(b, x + st * e, y - ct * e, 0), U = this.on(b, x + ct * e, y + st * e, 0), g = u / e;
        c.setTransform(sf * (T.x - p.x) * g, sf * (T.y - p.y) * g, -sf * (U.x - p.x) * g, -sf * (U.y - p.y) * g, o0 + sf * p.x, o1 + sf * p.y);
        c.fillText(ch, 0, 11);
      });
      c.setTransform(sf, 0, 0, sf, o0, o1); c.globalAlpha = 1;
    },
    shadow(c) {
      const f0 = this.P(0, 0, 0), V = this.V, ex = this.P(V.R[0] * 34, 0, V.R[2] * 34), ez = this.P(V.R[2] * 34, 0, -V.R[0] * 34);
      const rx = Math.max(4, Math.hypot(ex.x - f0.x, ex.y - f0.y)), ry = Math.max(2, Math.hypot(ez.x - f0.x, ez.y - f0.y)), k = this.c.dark ? "0,0,0" : "36,32,27", a = this.c.dark ? .5 : .16;
      c.save(); c.translate(f0.x, f0.y); c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, "rgba(" + k + "," + a + ")"); g.addColorStop(.5, "rgba(" + k + "," + a * .35 + ")"); g.addColorStop(1, "rgba(" + k + ",0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
    },
    /* The hours along the floor, under the open telescope. */
    hours(c) {
      const a = ui.step === 1 ? clamp((this.clock - this.stepT - 500) / 600, 0, 1) : 0;
      if (a <= 0) return;
      const x = N.OPEN + N.width(day()) + 22, at = h => this.P(x, 0, N.zOf(h)), p = at(FIRST_HOUR), q = at(LAST_HOUR);
      c.globalAlpha = this.still ? 1 : a; c.strokeStyle = rgb(this.c.faint); c.lineWidth = 1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y);
      for (let h = FIRST_HOUR; h <= LAST_HOUR; h++) { const m = at(h); c.moveTo(m.x, m.y); c.lineTo(m.x, m.y + 7); }
      c.stroke(); c.textAlign = "center"; c.textBaseline = "top";
      for (const b of this.bands) if (b.on) {
        const m = this.P(x, 0, b.z); c.fillStyle = rgb(this.c[b.hue].on); c.fillRect(m.x - 3, m.y - 1, 6, 12);
        c.fillStyle = rgb(this.c.ink); c.font = "500 23px " + SERIF; c.fillText(HH(b.hour), m.x, m.y + 18);
      }
      c.globalAlpha = 1;
    },
    /** Everything a frame is drawn from: the same key, the same picture, and the canvases are left as they are. */
    key() {
      const c = this.cam, hours = ui.step === 1 ? clamp((this.clock - this.stepT - 500) / 600, 0, 1) : 0;
      return frameKey(this.theme, this.still, fit, stage.clientWidth, stage.clientHeight, devicePixelRatio, document.fonts && document.fonts.status,
        ui.step, lastStep(), count(), this.walked, this.hi, this.hiFood, this.parts, hours, c.az, c.e, c.ty, c.d, c.cx, c.cy, c.f,
        this.bands.map(b => [b.key, b.hue, b.on, b.i, b.name, b.hour, b.kcal, b.th, b.z, b.r, b.sp, b.yaw]));
    },
    draw() {
      const cb = this.canvas(backC), cf = this.canvas(frontC), ground = this.walked || made ? softGround() : null;
      if (ground && (this.walked || this.pressed)) {
        if (this.walked !== this.pressed) { ground.press(this.prints || [], WALK.box()); this.pressed = this.walked; }
        if (this.walked) ground.see(this.V, [...this.o, this.sf], backC.width, backC.height, this.c.dark); else ground.clear();
      }
      this.shadow(cb);
      const far = this.bands.slice().sort((p, q) => p.z - q.z);
      for (let i = 0; i < far.length;) {
        let j = i + 1; while (j < far.length && far[j].z - far[j - 1].z < N.DEPTH / 2) j++;
        for (const sides of [true, false]) for (const b of far.slice(i, j)) this.band(b.z <= 0 ? cb : cf, b, sides);
        i = j;
      }
      this.hours(cf);
    },

    /* ------------------------------- the hand ------------------------------- */
    under(px, py) {
      const inside = pts => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a.y > py) !== (b.y > py) && px < (b.x - a.x) * (py - a.y) / (b.y - a.y) + a.x) on = !on; } return on; };
      return this.bands.filter(b => b.on && b.face && inside(b.face)).sort((a, b) => b.z - a.z)[0] || null;
    },
    down(e) {
      const [px, py] = toPlate(e), b = this.under(px, py);
      if (!b) return false;
      this.drag = { b, x0: px, moved: false };
      if (ui.step === 0) Object.assign(this.drag, { k0: nutrition().kcal, sg: px < this.cam.cx ? -1 : 1, ppc: this.V.f / this.P(0, N.SPRING, b.z).z });
      if (ui.step === 1) { const o = this.P(0, 0, b.z), q = this.P(0, 0, b.z + 1); Object.assign(this.drag, { z0: b.z, ppc: q.x - o.x }); }
      return true;
    },
    move(e) {
      const [px, py] = toPlate(e), D = this.drag, n = nutrition();
      if (!D) {
        const b = this.under(px, py), here = b && b.i === mealAt(ui.step); this.hover = here ? null : b;
        pad.style.cursor = !b || here ? "default" : ui.step === 0 ? "ew-resize" : ui.step === 1 ? "grab" : "pointer"; return;
      }
      if (!D.moved && Math.abs(px - D.x0) > 5) D.moved = true;
      if (!D.moved) return;
      if (ui.step === 0) {
        const [least, most] = n.adjustRange, lo = Math.max(least < 0 ? n.floor : 0, n.burn * (1 + least)), hi = n.burn * (1 + most);
        D.kcal = clamp(D.k0 + D.sg * (px - D.x0) / D.ppc / N.scale(n.burn), lo, hi);
        const a = Math.round((D.kcal / n.burn - 1) * 100) / 100; if (a !== n.adjust) change(n => n.setAdjust(a));
      } else if (ui.step === 1) {
        const [lo, hi] = n.hourBounds(D.b.i);
        pad.style.cursor = "grabbing";
        D.z = clamp(D.z0 + (px - D.x0) / D.ppc, N.zOf(hi), N.zOf(lo));
        const i = D.b.i, h = Math.round(N.hourOf(D.z)); if (h !== n.hours[i]) change(n => n.moveMeal(i, h));
      }
    },
    up() {
      const D = this.drag; if (!D) return; this.drag = null;
      if (!D.moved) { if (D.b.i !== mealAt(ui.step)) go(D.b.i + 2); }
      else if (ui.step === 0) say(); else if (ui.step === 1) announce(D.b.name + " at " + HH(nutrition().hours[D.b.i]));
    }
  };

  /* ---------------------------------- words ---------------------------------- */
  const signs = (act, less, more, i) => '<span class="sign-pair">' + [["-less", less, "less"], ["-more", more, "more"]].map(([s, l, g], j) =>
    (j ? '<i aria-hidden="true"></i>' : "") + '<button type="button" class="sign-btn" data-act="' + act + s + '"' + (i != null ? ' data-i="' + i + '"' : "") + ' title="' + l + '" aria-label="' + l + '">' + signGlyph(i != null || act === "time" || act === "day" ? (j ? "later" : "earlier") : g) + '</button>').join("") + '</span>';
  const link = (label, act, extra = "") => '<button type="button" class="nr-link" data-act="' + act + '"' + extra + '>' + label + '</button>';
  const head = (name, q) => '<p class="eyebrow"><span class="n">' + STAGE_NUMERALS.nutrition + '</span> / Nutrition · ' + name + '</p><h1 class="nr-q" id="nutrition-title" tabindex="-1">' + q + '</h1>';
  const choice = (act, k, label, on, extra = "") => '<button type="button" role="radio" class="nr-pick" data-act="' + act + '" data-k="' + k + '" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '"><span class="nr-pick-l">' + label + '</span>' + extra + '</button>';

  const held = n => "Held at " + fmtK(n.floor) + " kcal, the lowest ATLAS suggests for you.";
  /* Why a cut is not offered to this body, or is a small one (cutFor). */
  const NO_CUT = {
    facts: "Fat loss needs your height and age first, so this is what you burn.",
    low: "Your weight is low for your height, so this is what you burn, not less.",
    healthy: "Your weight is healthy for your age, so this is what you burn, not less."
  };
  const SMALL_CUT = {
    young: "A small cut, as you are still growing. Talk it over with a parent or a doctor.",
    older: "A small cut: losing weight costs muscle and bone too."
  };
  /* The one thing about sleep with some evidence behind it (docs/stages-research.md, section 4). */
  const SLEEP = "Sleep enough too: in two small studies, less of the weight lost on short sleep was fat.";
  /* Which of Measure's facts the marble stands in for. */
  const standIns = n => andList([!n.weightMeasured && n.weightKg === RESTING_BURN.marble.kg && "weight", n.body.cm === null && "height", n.body.age === null && "age"].filter(Boolean));
  /* What the day comes to at the answer pointed at, or the one given. */
  function moveHtml(n) {
    const k = ui.hoverMove || n.activity, own = !n.burnIsEstimate && !ui.hoverMove, { burn, range } = n.estimateFor(k), lent = standIns(n);
    const how = own ? "Your own number.<br>Pick an answer to use the estimate instead." : "What you burn" + (n.load.kcalPerDay || n.sportHours ? " with your " + [n.load.kcalPerDay && "workouts", n.sportHours && "sport"].filter(Boolean).join(" and ") : "") + ", by estimate.<br>" +
      (range ? "About 2 in 3 people like you: " + range.map(fmtK).join(" to ") + "." : lent ? "The marble’s " + lent + (lent.includes(" ") ? " stand in. " : " stands in. ") + link("Give yours", "measure", ' aria-label="Give your ' + lent + '"') : "Midway between male and female.");
    return head("Your day", "How much do you <em>move?</em>") +
      '<div class="nr-moves" role="radiogroup" aria-label="Your day outside training">' + Object.entries(ACTIVITY_LEVELS).map(([k, a]) => choice("activity", k, esc(a.label), k === n.activity, '<span class="nr-pick-v">' + esc(a.hint) + '.</span>')).join("") + '</div>' +
      '<div class="nr-sport" role="group" aria-label="Sport"><p>and <em>' + (n.sportHours ? n.sportHours + (n.sportHours === 1 ? " hour" : " hours") : "no") + '</em> ' + (n.sportHours ? "of sport a week" : "sport") + signs("sport", "Less sport", "More sport") + '</p><p>Time spent playing, practising or exercising, on top of the workouts you plan here.</p></div>' +
      (made === null || Stages.narrow || stage.classList.contains("flat") ? "" : '<p class="nr-hint">Each footprint is ' + NUMBER_WORDS[WALK.MINUTES].toLowerCase() + ' minutes.</p>') +
      '<div class="nr-burn"><div class="nr-val"><span class="nr-num' + (k !== n.activity ? " is-if" : "") + '">' + fmtK(own ? n.burn : burn) + '</span><span class="nr-unit">kcal a day</span></div>' +
      '<p class="nr-line">' + how + '</p></div>';
  }
  function sumHtml(n) {
    const est = n.burnIsEstimate, range = n.burnRange, lent = standIns(n), row = (l, h, v) => '<div class="nr-row"><span class="nr-row-n">' + l + '</span><span class="nr-row-h">' + h + '</span><span class="nr-row-v">' + v + '</span></div>';
    return head("The sum", "How it’s worked <em>out.</em>") + '<div class="nr-sum">' +
      (est ? row("Your day", link(esc(ACTIVITY_LEVELS[n.activity].label), "go", ' data-k="' + MOVE + '" title="Change how much you move"') + " " + (lent ? "with the marble’s " + lent : n.body.sex === null || n.body.sex === "unspecified" ? "midway between male and female" : "from your four facts"), fmtK(n.baseBurn)) +
        row("Training", n.load.sessionsPerWeek ? n.load.sessionsPerWeek + " sessions, over 7 days" : "none planned yet", "+" + fmtK(n.load.kcalPerDay)) +
        (n.sportHours ? row("Sport", n.sportHours + (n.sportHours === 1 ? " hour" : " hours") + " a week, over 7 days", "+" + fmtK(n.sportKcal)) : "") +
        row("Daily burn", range ? "2 in 3 people: " + range.map(fmtK).join(" to ") : "to the nearest 50", fmtK(n.burn)) : row("Daily burn", "your own number", fmtK(n.burn))) +
      row("Goal", PCT(n.adjust) + (n.adjustIsRecommended ? ", recommended" : ", your setting") + signs("kcal", "Eat less", "Eat more"), (n.kcal < n.burn ? "−" : "+") + fmtK(Math.abs(n.kcal - n.burn))) +
      row("To eat", "to the nearest 10", fmtK(n.kcal)) +
      row("Protein", n.proteinPerKg.toFixed(1) + " g a kilo" + signs("protein", "Less protein", "More protein"), n.protein + " g") + '</div>' +
      '<p class="nr-source">An estimate to eat against, not a prescription. Weigh in for about four weeks, compare the weekly averages, then adjust.' + (n.sportHours ? " Steady running or hard cycling can burn up to twice what sport counts here." : "") + (n.atFloor ? " " + held(n) : "") +
        " Protein is usually " + n.proteinRange.join("–") + " g for this goal." + (n.protein * 4 > n.kcal * .35 ? " At " + Math.round(n.protein * 400 / n.kcal) + "% of these calories, this is above the usual 35% top: consider less a kilo." : "") + " It doesn’t fit pregnancy, breastfeeding, kidney disease, an eating disorder, or medicine for diabetes or weight loss.</p>" +
      '<p class="nr-acts">' + link("Back to the goal", "sum") + (n.adjustIsRecommended && n.proteinIsRecommended ? "" : link("Use what’s recommended", "reset")) + '</p>';
  }
  function goalHtml(n) {
    if (!n.isValid()) return head("Optional", "What are you eating <em>for?</em>") + '<p class="nr-line">The calories come from your weight, which Measure asks for.</p><p class="nr-acts">' + link("Give your weight", "measure") + '</p>';
    if (ui.sum) return sumHtml(n);
    const gk = ui.hoverGoal || n.goal, f = n.figures(gk), off = f.kcal - n.burn, cut = gk === "lose" ? n.cut : {}, how = cut.why ? NO_CUT[cut.why] : f.floor ? held(n) : (!off ? "What you burn" : fmtK(Math.abs(off)) + " kcal " + (off < 0 ? "under" : "over") + " your burn") + ", by estimate." + (cut.small ? " " + SMALL_CUT[cut.small] : "");
    return head("Optional", "What are you eating <em>for?</em>") +
      '<div class="nr-goals" role="radiogroup" aria-label="Eating for">' + Object.entries(GOALS).map(([k, g]) => choice("goal", k, esc(g.label), k === n.goal, '<span class="nr-pick-v">' + (k === "lose" && n.cut.why ? "not offered" : PCT(n.figures(k).adjust)) + '</span>')).join("") + '</div>' +
      '<div class="nr-val"><span class="nr-num' + (ui.hoverGoal && ui.hoverGoal !== n.goal ? " is-if" : "") + '">' + fmtK(f.kcal) + '</span><span class="nr-unit">kcal a day</span></div>' +
      '<p class="nr-line">' + how + " " + f.protein + ' g of protein.' + (gk === "lose" && !cut.why ? " " + SLEEP : "") + '</p>' +
      '<p class="nr-hint">Pull the arch wider, or in.</p><p class="nr-acts">' + link("How it’s worked out", "sum") + (cut.why === "facts" ? link("Give your height and age", "measure") : "") + '</p>';
  }
  const weekday = n => DayOfWeek.name[DayOfWeek.values[n.day]], daySigns = n => signs("day", "The day before", "The day after");
  function mealsHtml(n) {
    const h = n.hours, outs = leaveOutFor(n.diet), out = n.leaveOut.filter(k => outs.includes(k)), without = DIETS[n.diet].without, suits = n.suggestedMeals, word = (k, t, end = "") => '<span class="nr-ww"><button type="button" class="nr-word" data-act="open" data-k="' + k + '" aria-expanded="' + (ui.open === k) + '">' + t + '</button>' + end + '</span>';
    const box = ui.open === "days" ? '<div class="nr-diets" role="radiogroup" aria-label="Dishes through the week">' + choice("eachday", "0", "The same", !n.eachDay) + choice("eachday", "1", "Different", n.eachDay) + '</div>'
      : ui.open === "meals" ? '<div class="nr-nums" role="radiogroup" aria-label="Meals a day">' + MEAL_COUNTS.map(c => choice("count", c, c, c === n.mealsPerDay)).join("") + '</div>'
      : ui.open === "out" ? '<div class="nr-diets nr-outs" role="group" aria-label="Leave out">' + outs.map(k => '<button type="button" class="nr-pick" data-act="out" data-k="' + k + '" aria-pressed="' + out.includes(k) + '"><span class="nr-pick-l">' + LEAVE_OUT[k] + '</span></button>').join("") + '</div>'
      : ui.open === "diet" ? '<div class="nr-diets" role="radiogroup" aria-label="Eating">' + Object.entries(DIETS).map(([k, d]) => choice("diet", k, esc(d.label), k === n.diet)).join("") + '</div>'
      : '<div class="nr-time"><span>' + (ui.open === "first" ? "First" : "Last") + ' meal</span>' + signs("time", "Earlier", "Later") + '</div>';
    return head("Meals", "When do you <em>eat?</em>") +
      '<p class="nr-say">' + word("meals", WORDS[n.mealsPerDay]) + " meals, from " + word("first", HH(h[0])) + " to " + word("last", HH(h[h.length - 1]), ",") + " eating " + word("diet", esc(DIETS[n.diet].label.toLowerCase()), ",") + " leaving out " + word("out", !out.length ? (without ? "nothing else" : "nothing") : out.length > 2 ? NUMBER_WORDS[out.length].toLowerCase() + " foods" : andList(out.map(k => LEAVE_OUT[k].toLowerCase())), ",") + " " + word("days", n.eachDay ? "different" : "the same") + " every day.</p>" + box +
      '<p class="nr-line">' + (n.latestMeal < LAST_HOUR && (n.heldByBed || (ui.open === "last" && h[h.length - 1] === n.latestMeal)) ? "The Week plan has you in bed at " + HH(n.bed()) + ", so the last meal is at " + HH(n.latestMeal) + ". " : "") + (ui.open === "out" ? (without ? DIETS[n.diet].label + " is already without " + without + ". " : "") + "Read the packet too: ATLAS knows the usual food, not your brand." : ui.open === "meals" ? suits.length > 1 ? WORDS[suits[0]] + " or " + WORDS[suits[1]].toLowerCase() + " meals both suit " + fmtK(n.kcal) + " kcal: take the one that fits your day. Research finds no best number." : "ATLAS suggests " + WORDS[suits[0]].toLowerCase() + (suits[0] > (n.goal === "gain" ? 4 : 3) ? ", so no plate gets too large. " : n.goal === "gain" ? ", so the protein is easier to reach. " : ". ") + "Research finds no best number: the whole day counts most."
        : ui.open === "days" ? (n.eachDay ? "A day of dishes for each weekday, each one yours to change." : "One day of dishes, to shop for once and repeat.") + " In a 2026 study of 112 people losing weight, those who repeated foods more lost more. That is a link, not proof." : "") + '</p>' +
      '<p class="nr-hint">Slide an arch to move its meal.</p>' +
      '<p class="nr-care">The dishes are examples for healthy people. If you have a medical condition, a food allergy or an eating disorder, are pregnant, or take insulin or other medicine that food affects, plan meals with your doctor or a dietitian.</p>';
  }
  const WEEK_NAMES = { red: "red meat", oily: "oily fish", tuna: "tuna" };
  function mealHtml(n, i) {
    const ms = dishes(n), m = ms[i], t = m.totals, open = n.showsMealKcal, left = ms.slice(i + 1).reduce((t, x) => t + x.kcal, 0), g = v => Math.round(v) + " g";
    const foods = m.foods.map(([id, grams]) => ({ amount: amountLabel(id, grams), name: FOODS[id].name, ...totals([[id, grams]]) })), contains = containsOf(m.foods).map(k => LEAVE_OUT[k].toLowerCase()), here = weekGrams(m.foods), over = n.overWeek.filter(k => here[k]);
    R.parts = foods.map(f => f.kcal);
    return '<p class="eyebrow nr-when"><span class="n">' + STAGE_NUMERALS.nutrition + '</span> / ' + (n.eachDay ? weekday(n) + daySigns(n) + " " : "") + HH(m.hour) + signs("hour", m.name + " earlier", m.name + " later", i) + '</p>' +
      '<h1 class="nr-unseen" id="nutrition-title" tabindex="-1">' + esc(m.name) + '</h1>' +
      (open ? '<div class="nr-val"><span class="nr-num">' + fmtK(m.kcal) + '</span><span class="nr-unit">kcal</span></div>' : "") +
      '<div class="nr-dish"><h2>' + (m.idea ? esc(m.idea.name) : "No dish here fits that yet") + '</h2></div>' +
      '<p class="nr-acts">' + (m.idea ? link("Another dish", "idea", ' data-i="' + i + '" aria-label="Another dish for ' + esc(m.name.toLowerCase()) + '"') + link(ui.make ? "What’s in it" : "How to make it", "make") : "") + link(open ? "Hide calories" : "Show calories", "mealkcal") + '</p>' +
      (!m.idea ? '<p class="nr-line">Take a food back in under Meals, or plan this one yourself' + (open ? ": about " + fmtK(m.kcal) + " kcal and " + m.protein + " g of protein" : "") + '.</p>' :
        '<p class="nr-line">By estimate, ' + g(t.protein) + " of protein, " + g(t.carbs) + " of carbs, " + g(t.fat) + " of fat and " + g(t.fibre) + " of fibre." + (ui.note ? " " + esc(ui.note) : !open ? "" : left ? " " + fmtK(left) + " kcal still to come." : " The last of the day.") + '</p>' +
        (ui.make ? '<div class="nr-make"><p>' + esc(m.idea.how) + '</p><p>About ' + m.idea.minutes + (m.idea.minutes === 1 ? " minute." : " minutes.") + (m.idea.keeps ? " Keeps to the next day in the fridge." : "") + '</p></div>'
          : '<div class="nr-foods' + (foods.length > 7 ? " is-long" : "") + '">' + foods.map((f, j) => '<div class="nr-food" data-food="' + j + '"><span>' + f.amount + '</span><span>' + esc(f.name) + '</span><span>' + (open ? Math.round(f.kcal) + ' kcal · ' : "") + g(f.protein) + '</span></div>').join("") + '</div>') +
        '<p class="nr-has">' + (contains.length ? "Contains " + andList(contains) + "." : "None of the usual allergens listed here.") +
          (over.length ? (n.eachDay ? " With the days before, this is" : " Eaten every day, this is") + " too much " + andList(over.map(k => WEEK_NAMES[k])) + "." : "") + '</p>');
  }
  const MICRO_NAMES = { calcium: "calcium", iron: "iron", zinc: "zinc", magnesium: "magnesium", potassium: "potassium", folate: "folate", vitaminC: "vitamin C", b12: "vitamin B12" };
  /** What the day's dishes reach, against what a day should hold. */
  function reachHtml(n) {
    const t = n.menu.totals, { needs } = n.menuAsk, short = [], more = n.suggestedMeals.filter(m => m > n.mealsPerDay).map(m => WORDS[m].toLowerCase()).join(" or "), off = n.kcal - t.kcal, few = n.protein - t.protein, lessIron = (n.diet === "vegetarian" || n.diet === "vegan") && t.iron < needs.iron * PLANT_IRON * .9;
    if (off > n.kcal * .05) short.push("It is about " + fmtK(Math.round(off / 50) * 50) + " kcal short: too much for " + WORDS[n.mealsPerDay].toLowerCase() + " plates" + (more ? ", so try " + more + "." : "."));
    if (few > n.protein * .05) short.push("It is about " + Math.round(few / 5) * 5 + " g of protein short" + (more ? ": more meals would fit it." : "."));
    const low = DAILY_MICROS.filter(k => t[k] < needs[k] * .9), over = [t.sodium > DAILY_NEEDS.sodium * 1.05 && "salt", t.saturated * 9 > t.kcal * DAILY_NEEDS.saturatedShare * 1.05 && "saturated fat"].filter(Boolean);
    return '<p>' + Math.round(t.fibre) + " g of fibre, " + fmtK(Math.round(t.produce / 10) * 10) + " g of vegetables and fruit, " + (t.sodium * .0025).toFixed(1) + " g of salt before you add any.</p><p>" +
      (low.length ? "Low in " + andList(low.map(k => MICRO_NAMES[k] + " (" + Math.round(t[k] / needs[k] * 100) + "% of a day’s need)")) + "; the rest is covered." : "It covers at least 90% of the eight minerals and vitamins counted here.") +
      (over.length ? " Above the daily limit for " + andList(over) + "." : "") + '</p>' + (short.length ? '<p>' + short.join(" ") + '</p>' : "") +
      (n.diet === "vegan" || lessIron ? '<p>' + (n.diet === "vegan" ? "Take vitamin B12, and look after iodine and vitamin D. " : "") + (lessIron ? "Plant iron absorbs less well: " + Math.round(t.iron) + " mg here, " + Math.round(needs.iron * PLANT_IRON) + " in US advice." : "") + '</p>' : "") +
      (n.body.age !== null && n.body.age < 18 ? '<p>You are still growing: eat more when you are hungry' + (n.diet === "vegan" ? ", and talk eating vegan over with a parent and a doctor or dietitian" : "") + '.</p>' : "");
  }
  /** Protein powder and creatine: what they are for, for adults (docs/meals-research.md, section 9). */
  function powderHtml(n) {
    const t = n.menu.totals, own = n.menu.plates.some(p => p.foods.some(([id]) => id === "whey" || id === "soy-powder")), enough = t.protein >= n.protein * .95;
    return head("Powders", "Do you need a <em>powder?</em>") +
      '<div class="nr-powder"><h2>Creatine helps a little</h2>' +
      '<p>It is the best tested one. Adults under 50 who lifted and took it gained about 4 kg more on upper-body lifts than those who only lifted. Few of them were women, whose gain was not clear. The muscle it adds is very small, and part of the first extra weight is water.</p>' +
      '<p>The usual amount is 3 to 5 g of creatine monohydrate a day. Spain’s food agency finds up to 3.4 g acceptable.</p>' +
      '<h2>Protein powder is only food</h2>' +
      '<p>' + (own ? "One scoop is in this day already." : enough ? "This day reaches " + Math.round(t.protein) + " g of protein from its dishes, so you don’t need any." : "This day is about " + Math.round((n.protein - t.protein) / 5) * 5 + " g of protein short; a scoop holds about 23 g.") + ' It is useful when you have no time to cook.</p>' +
      '<p>Neither replaces a meal. Choose a brand tested by an outside lab: some protein powders hold a little lead and cadmium, plant ones more.</p></div>' +
      '<p class="nr-care">For healthy adults only, not under 18. With kidney disease, in pregnancy or on medicine, ask your doctor first. Creatine raises creatinine in a blood test; short trials found no harm to healthy kidneys, but they were small. Tell whoever tests your blood.</p>' +
      '<p class="nr-acts">' + link("Back to the day", "powder") + '</p>';
  }
  function dayHtml(n) {
    if (ui.powder) return powderHtml(n);
    const ms = dishes(n), sum = ms.reduce((t, m) => t + m.kcal, 0);
    return (n.eachDay ? '<p class="eyebrow nr-when"><span class="n">' + STAGE_NUMERALS.nutrition + '</span> / Nutrition · The day' + daySigns(n) + '</p><h1 class="nr-q" id="nutrition-title" tabindex="-1">That’s <em>' + weekday(n) + '.</em></h1>' : head("The day", "That’s the <em>day.</em>")) +
      '<div class="nr-val"><span class="nr-num nr-total">' + (ro.querySelector(".nr-total")?.textContent || "0") + '</span><span class="nr-unit">kcal</span></div>' +
      '<p class="nr-line">About, by estimate, with ' + Math.round(n.menu.totals.protein) + ' g of protein in it.</p>' +
      '<div class="nr-terms">' + ms.map((m, i) => '<button type="button" class="nr-term" data-act="go" data-k="' + (i + 2) + '" title="Back to ' + esc(m.name.toLowerCase()) + '"><span class="nr-block" style="--c:var(--' + N.family(m) + '); --h:' + clamp(m.kcal / sum * 52, 5, 26).toFixed(0) + 'px"></span><span class="nr-term-h">' + HH(m.hour) + '</span><span class="nr-term-n">' + esc(m.idea ? m.idea.name : m.name) + '</span></button>').join("") + '</div>' +
      '<p class="nr-acts">' + link(n.eachDay ? "Another " + weekday(n) : "Another day", "newday") + (n.body.age !== null && n.body.age < 18 ? "" : link("Creatine and protein powder", "powder")) + '</p>' +
      '<div class="nr-reach">' + reachHtml(n) + '</div>';
  }
  /** What the other meals did to make room for a new dish, in one line. */
  function adjusted(was, now, i) {
    const other = now.map((m, j) => ({ m, w: was[j], j })).filter(({ m, w, j }) => j !== i && m.idea && w.idea), new_ = other.filter(({ m, w }) => m.idea !== w.idea);
    const name = m => m.name.toLowerCase(), up = s => s[0].toUpperCase() + s.slice(1);
    if (new_.length) return up(andList(new_.map(({ m }) => name(m) + " is now " + m.idea.name))) + ", to balance it.";
    const moved = other.filter(({ m, w }) => JSON.stringify(m.foods) !== JSON.stringify(w.foods)).map(({ m }) => name(m));
    return moved.length ? up(andList(moved)) + " changed " + (moved.length > 1 ? "their" : "its") + " amounts to balance it." : "";
  }

  function render() {
    const n = nutrition(), i = mealAt(ui.step), end = lastStep();
    R.sync();
    ro.dataset.kind = ui.step === MOVE ? "move" : ui.step === 0 ? "goal" : ui.step === 1 ? "meals" : ui.step === end ? "day" : "meal";
    ro.dataset.side = N.side(ui.step, count()) > 0 ? "right" : "left";
    morph(ro, ui.step === MOVE ? moveHtml(n) : ui.step === 0 ? goalHtml(n) : ui.step === 1 ? mealsHtml(n) : ui.step === end ? dayHtml(n) : mealHtml(n, i));
    keepDishes();
  }
  /* A new weight or program changes the numbers, and with them the dishes, before anything is pressed here:
     they are saved as they are shown, or a reload would work the day out again from the dishes before. */
  let kept = "";
  function keepDishes() {
    const now = JSON.stringify(nutrition().days.map(d => d.shown));
    if (now !== kept && nutrition().answered) { kept = now; saveRoutine(routine); }
  }

  /* -------------------------------- changes --------------------------------- */
  function change(fn) {
    fn(nutrition()); nutrition().answered = true;
    if (ui.step > lastStep()) { ui.step = lastStep(); Stages.remember(); }
    // Saved once drawn: the plan keeps the dishes it came to as well.
    render(); saveRoutine(routine); Stages.paintFooter();
  }
  /* Walking on through the stage takes its numbers up; "Skip, training only" puts them down (inWeek). */
  const takeUp = (yes = true) => { if (nutrition().answered !== yes) { nutrition().answered = yes; saveRoutine(routine); } };
  const say = () => { const n = nutrition(); if (n.isValid()) announce("Estimate: " + fmtK(n.kcal) + " kcal and " + n.protein + " g protein a day"); };
  function go(s) {
    s = clamp(s, firstStep(), lastStep()); if (s === ui.step) return;
    if (s > ui.step) takeUp();
    Object.assign(ui, { step: s, sum: false, make: false, powder: false, hoverGoal: null, hoverMove: null, food: -1, note: "" });
    R.stepT = R.swapT = R.clock; R.here = R.still; R.roA = R.still ? 1 : 0; R.hover = null; R.drag = null; R.hi = 0; ro.style.opacity = R.roA; pad.style.cursor = "default";
    const t = ro.querySelector(".nr-total"); if (t) t.textContent = "0";
    render(); Stages.paintFooter(); Stages.remember();
    const n = nutrition(), i = mealAt(s), m = i >= 0 ? dishes(n)[i] : null;
    announce(m ? m.name + " at " + HH(m.hour) + ": " + tell(n, m) : s === MOVE ? "How much you move" : s === 0 ? "The goal" : s === 1 ? "The meals" : "The day: about " + fmtK(n.kcal) + " kcal and " + Math.round(n.menu.totals.protein) + " g protein");
  }
  /* A meal's dish and numbers, spoken. */
  const tell = (n, m) => (m.idea ? m.idea.name + ", " : "") + "about " + (n.showsMealKcal ? fmtK(m.kcal) + " kcal and " : "") + m.protein + " g protein";
  function click(e) {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const a = b.dataset.act, k = b.dataset.k, i = Number(b.dataset.i), more = a.endsWith("-more") ? 1 : -1;
    if (a === "go") go(Number(k));
    else if (a === "goal") { ui.hoverGoal = null; change(n => n.setGoal(k)); say(); }
    else if (a === "sum") { ui.sum = !ui.sum; render(); }
    else if (a === "measure") Stages.go("measure");
    else if (a === "reset") { change(n => { n.adjustInput = n.proteinInput = null; }); say(); }
    else if (a === "activity") { ui.hoverMove = null; change(n => n.setActivity(k)); announce("Estimate: you burn " + fmtK(nutrition().burn) + " kcal a day"); }
    else if (a.startsWith("sport-")) { change(n => n.setSport(n.sportHours + more)); const n = nutrition(); announce((n.sportHours || "No") + (n.sportHours === 1 ? " hour" : " hours") + " of sport a week. Estimate: you burn " + fmtK(n.burn) + " kcal a day"); }
    else if (a.startsWith("kcal-")) { change(n => n.setAdjust(n.adjust + more * .01)); say(); }
    else if (a.startsWith("protein-")) { change(n => n.setProtein(n.proteinPerKg + more * .1)); say(); }
    else if (a === "open") { ui.open = k; render(); }
    else if (a === "count") { seen = {}; change(n => n.setMealCount(Number(k))); }
    else if (a === "diet") { seen = {}; change(n => { n.diet = k; }); }
    else if (a === "out") { seen = {}; change(n => n.toggleLeaveOut(k)); }
    else if (a === "eachday") { seen = {}; change(n => n.setEachDay(k === "1")); }
    else if (a.startsWith("day-")) { seen = {}; ui.note = ""; ui.food = -1; change(n => n.showDay(n.day + more)); const n = nutrition(); announce(weekday(n) + ": " + andList(dishes(n).filter(m => m.idea).map(m => m.idea.name))); }
    else if (a === "powder") { ui.powder = !ui.powder; render(); $("nutrition-title").focus({ preventScroll: true }); }
    else if (a === "make") { ui.make = !ui.make; ui.food = -1; render(); }
    else if (a === "mealkcal") change(n => { n.mealKcal = !n.showsMealKcal; });
    else if (a === "newday") { seen = {}; change(n => n.anotherDay()); announce("Another day: " + andList(dishes(nutrition()).filter(m => m.idea).map(m => m.idea.name))); }
    else if (a.startsWith("time-")) change(n => ui.open === "last" ? n.setWindow(n.firstMeal, Math.min(n.latestMeal, Math.min(n.lastMeal, n.latestMeal) + more)) : n.setWindow(n.firstMeal + more, n.lastMeal));
    else if (a.startsWith("hour-")) change(n => n.moveMeal(i, n.hours[i] + more));
    else if (a === "idea") {
      const n = nutrition(), was = dishes(n), had = seen[i] = seen[i] || new Set(), list = n.otherDishes(i);
      had.add(was[i].idea.name);
      let next = list.find(d => !had.has(d.name));
      if (!next) { had.clear(); had.add(was[i].idea.name); next = list[0]; }
      if (!next) { ui.note = "The only dish here that fits."; render(); announce(ui.note); return; }
      ui.food = -1; n.setDish(i, next.name);
      const now = dishes(n); ui.note = adjusted(was, now, i);
      change(() => {}); announce(now[i].name + ": " + tell(n, now[i]) + ". " + ui.note);
    }
  }
  ro.addEventListener("click", click);
  // Pointing at a goal or at how much you move shows what it would come to; at a food, its length of the band.
  const point = e => {
    const to = e.type === "pointerout" || e.type === "focusout" ? e.relatedTarget : e.target, el = to && to.closest && ro.contains(to) ? to : null;
    const g = el && el.closest('[data-act="goal"]'), f = el && el.closest("[data-food]"), goal = g ? g.dataset.k : null, m = el && el.closest('[data-act="activity"]'), move = m ? m.dataset.k : null;
    ui.food = f ? +f.dataset.food : -1;
    if (goal !== ui.hoverGoal || move !== ui.hoverMove) { ui.hoverGoal = goal; ui.hoverMove = move; render(); }
  };
  for (const t of ["pointerover", "pointerout", "focusin", "focusout"]) ro.addEventListener(t, point);

  pad.addEventListener("pointerdown", e => { if (e.button === 0 && !Stages.narrow && R.down(e)) try { pad.setPointerCapture(e.pointerId); } catch {} });
  pad.addEventListener("pointermove", e => { if (!Stages.narrow) R.move(e); });
  pad.addEventListener("pointerup", () => R.up());
  pad.addEventListener("pointercancel", () => { R.drag = null; });
  pad.addEventListener("pointerleave", () => { if (!R.drag) R.hover = null; });

  /* The wheel takes one step a gesture, and is held until the gesture is over. */
  const W = { acc: 0, edge: 0, locked: false, last: 0, dir: 0, peak: 0, low: 0 };
  sec.addEventListener("wheel", e => {
    if (!live() || Stages.busy || Stages.narrow || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const now = performance.now(), dir = Math.sign(e.deltaY), mag = Math.abs(e.deltaY), gap = now - W.last, last = lastStep();
    if (!dir) return;
    W.last = now;
    if (W.locked) {
      if (mag >= W.peak) W.peak = W.low = mag; else W.low = Math.min(W.low, mag);
      if (gap > 160 || dir !== W.dir || (W.low < W.peak / 2 && mag > W.low * 2.5 && mag > 8)) { W.locked = false; W.acc = W.edge = 0; }
    }
    if (W.locked) return;
    const hold = () => { W.locked = true; W.dir = dir; W.peak = W.low = mag; };
    if ((ui.step <= firstStep() && dir < 0) || (ui.step >= last && dir > 0)) {
      if (gap > STAGE_WHEEL.gap || Math.sign(W.edge) !== dir) W.edge = 0;
      W.edge += e.deltaY;
      if (Math.abs(W.edge) > STAGE_WHEEL.threshold) { W.edge = 0; hold(); Stages.wheelAt = now; Stages.spent = true; if (dir < 0) Stages.back(); else Stages.next(); }
      return;
    }
    W.edge = 0; if (Math.sign(W.acc) !== dir) W.acc = 0;
    W.acc += e.deltaY;
    if (Math.abs(W.acc) > 46) { go(ui.step + dir); W.acc = 0; hold(); }
  }, { passive: true });
  addEventListener("keydown", e => {
    if (!live() || Stages.busy || Stages.opening || Stages.narrow || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target, tag = (t && t.tagName) || "", side = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key], grp = t.closest && t.closest("[role=radiogroup]");
    if (t.closest && t.closest(".masthead")) return;
    if (grp && side) return;   // render.js moves along a radio group
    if (e.key === " " && tag === "BUTTON") return;
    if (side || [" ", "PageDown", "PageUp"].includes(e.key)) { e.preventDefault(); go(ui.step + (side || (e.key === "PageUp" ? -1 : 1))); }
    else if (e.key === "Home") go(firstStep()); else if (e.key === "End") go(lastStep());
  });

  /* -------------------------------- each frame -------------------------------- */
  let raf = 0, last = 0, leftAt = 0, refit = true, drawn = "";
  function loop(now) {
    raf = 0;
    if (!live()) { if (!leftAt) leftAt = now; if (now - leftAt > 900) { leftAt = 0; last = 0; return; } } else leftAt = 0;
    raf = requestAnimationFrame(loop);
    if (Stages.opening) { last = 0; return; }
    const dt = clamp(now - (last || now), 0, 100); last = now;
    if (refit) { refit = false; drawn = ""; fitPlate(); }
    try { R.palette(); R.frame(dt); if (!Stages.narrow) { const k = R.key(); if (k !== drawn) { drawn = k; R.draw(); } if (live()) R.film(); } }
    catch (err) { if (!loop.err) { loop.err = 1; console.warn("Nutrition: " + err.message + " " + err.stack); } }
  }
  addEventListener("resize", () => { refit = true; if (live()) render(); });
  new ResizeObserver(() => { refit = true; }).observe(sec);

  SCULPTURE_SHOTS["nutrition-arch"] = { az: 0, el: 0, ty: 80, d: 700, sx: .647, sy: .7, fov: 34 };
  Stages.register("nutrition", {
    arrive() {
      const at = /^s(-?\d+)$/.exec(Stages.at || "");
      Object.assign(ui, { step: at ? clamp(+at[1], firstStep(), lastStep()) : Stages.from === "plan" ? lastStep() : firstStep(), sum: false, make: false, hoverGoal: null, hoverMove: null, food: -1, note: "" });
    },
    enter() {
      ui.step = clamp(ui.step, firstStep(), lastStep()); R.reset(); R.stepT = R.clock; R.swapT = R.clock - (Stages.still ? 1e4 : 0); R.here = true; ro.style.opacity = "0";
      refit = true; fitPlate(); render(); if (!raf) raf = requestAnimationFrame(loop);
    },
    place: () => "s" + ui.step,
    shot: () => Stages.narrow ? "nutrition" : "nutrition-arch",
    dim: () => Stages.narrow ? 0 : 1,
    focus: () => $("nutrition-title"),
    wheel: () => Stages.narrow,
    footer() {
      const n = nutrition(), s = ui.step, end = lastStep(), ms = n.isValid() ? n.meals : [], empty = routine.selection.isEmpty();
      const name = t => t < firstStep() ? "Measure" : t === MOVE ? "Your day" : t === 0 ? "The goal" : t === 1 ? "Meals" : t >= end ? "The day" : ms[t - 2].name;
      return { back: name(s - 1), skip: s <= 0 && !empty ? (Stages.narrow ? "Skip" : "Skip, training only") : "", next: s >= end ? "Week plan" : name(s + 1), hint: s >= end ? "" : "or scroll", nextDisabled: s >= end && empty };
    },
    onNext() { if (ui.step < lastStep()) { go(ui.step + 1); return true; } takeUp(); },
    onSkip() { takeUp(false); },
    onBack() { if (ui.step > firstStep()) { go(ui.step - 1); return true; } }
  });
})();
