/* ATLAS on a phone: III / Nutrition.

   A meal is an arch, as thick as its calories, and the day is a rainbow. First
   the ground takes the prints of how much you move; then the arches stand up
   round the marble and are pulled wider or in; then they slide apart along the
   hours. Each swipe walks through one: it passes overhead with its name on it,
   and what is still to come rises at the foot of the screen, with the marble in
   it, nearer each time. At the end they come home. The desktop's rainbow
   (js/nutrition-rainbow.js, nutrition-view.js) made again for a tall screen.

   Steps, as on the desktop: -1 how much you move, 0 the goal, 1 the meals,
   2 … a meal each, then the day. Every number is routine.nutrition's. */
"use strict";
Rainbow = (() => {
  const { RAD, COLOUR, LIGHT, GROUND, SOFT, INK, mixc, rgb, fmt, esc, P, spring, near, measure, poly, text, cb, cf, act, dial } = Scene;
  const plan = routine.nutrition, N = NUTRITION_RAINBOW, MOVE = -1, LEVELS = Object.keys(ACTIVITY_LEVELS), AIMS = ["lose", "maintain", "gain"];
  const HH = h => String(h).padStart(2, "0") + ":00", cap = s => s[0].toUpperCase() + s.slice(1), word = n => n < NUMBER_WORDS.length ? NUMBER_WORDS[n].toLowerCase() : String(n);
  const andList = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0] || "";

  /* ----------------------------------- the arches ---------------------------------- */
  /* In cm round the marble: the opening it stands in, how high the curve starts, a kcal, the ground between two arches, front to back. */
  const A = { OPEN: 72, SPRING: 96, KCAL: .041, GAP: 1.7, DEPTH: 15, NIGHT: 34, HOUR: 16 };
  const scale = burn => A.KCAL * Math.min(1, 3000 / burn), zOf = h => A.NIGHT + (LAST_HOUR - h) * A.HOUR, hourOf = z => LAST_HOUR - (z - A.NIGHT) / A.HOUR;
  /* The arch overhead, in px of a screen 390 wide: how far down its top is, how wide its curve, and a cm of thickness. */
  const O = { TOP: 60, R: 290, K: 2.35, MOST: 118 };

  let active = false, step = 0, meals = [], bands = [], cam = null, fig = { s: 1 }, since = 0, clock = 0, D = null, hold = {}, used = {}, page = null, peek = 0, sink = 0;
  let t = 1, food = -1, lit = 0, litFood = 0, make = false, note = "", asked = null, reels = {}, leftAt = null, dress = 1;
  /* The day's numbers, kept until sync() says something has changed: working them out reads the whole training plan, and an arch asks at each of its points. */
  let kept = null;
  const valid = () => plan.isValid(), now4 = () => kept = kept || (valid() ? { burn: plan.burn, kcal: plan.kcal, n: plan.meals.length } : { burn: 2400, kcal: 2400, n: 0 });
  const count = () => now4().n, end = () => N.last(count()), mealAt = (s = step) => N.mealAt(s, count()), first = () => valid() ? MOVE : 0;
  const burn = () => now4().burn, isDay = (s = step) => s > 0 && s === end();

  /* The day's meals, each with its dish and what that comes to; before the first of them they are the plan's own shares. */
  function dishes() {
    const { plates } = plan.menu;
    return plan.meals.map((m, i) => { const p = plates[i], t = p.totals; return { ...m, ...p, ...(p.idea ? { kcal: Math.round(t.kcal / 10) * 10, protein: Math.round(t.protein) } : {}) }; });
  }
  /* An arch is known by its colour and its place among those of that colour, so a snack slips in and the others stay. */
  function sync(fresh, slid) {
    kept = null; meals = valid() ? (step < 2 ? plan.meals : Scene.borrowed() ? plan.meals.map((m, i) => ({ ...meals[i], name: m.name, kind: m.kind, hour: m.hour })) : dishes()) : [8, 14, 20].map(hour => ({ name: "", hour, kcal: 800, role: "meal" }));
    const seen = {}; if (fresh) bands = [];
    for (const b of bands) b.on = false;
    if (step !== MOVE) meals.forEach((m, i) => {
      const hue = N.family(m), key = hue + (seen[hue] = (seen[hue] || 0) + 1);
      let b = slid ? bands.find(q => q.i === i && !q.on) : bands.find(q => q.key === key);
      if (b) { b.key = key; b.hue = hue; }                                          // slid past noon: another colour, the same arch
      if (!b) bands.push(b = { key, hue, th: 0, z: null, r: null, sp: A.SPRING, low: 0, over: 0, land: 0 });
      Object.assign(b, { on: true, i, name: m.name, hour: m.hour, kcal: m.kcal, dish: m.idea ? m.idea.name : m.name });
    });
    bands.sort((a, b) => a.hour - b.hour || (a.i ?? 0) - (b.i ?? 0));
  }

  /* ----------------------------------- the cameras --------------------------------- */
  const SHOTS = {
    move: () => ({ az: 36, up: 360, off: 430, e: 40, x: .8, y: .62, fov: 50 }),
    goal: () => ({ az: 0, up: 60, off: 530, e: -4, x: .5, y: .715, fov: 58 }),
    meals: () => ({ az: 59, up: 190, off: 810, e: 8.5, x: .87, y: .757, fov: 58 }),
    meal: left => [{ az: -10, up: 70, off: 300, e: -6, x: .5, y: 1.02, fov: 56 }, { az: 16, up: 90, off: 520, e: -2, x: .5, y: 1.08, fov: 52 }, { az: -16, up: 90, off: 760, e: -2, x: .5, y: 1.04, fov: 52 }][Math.min(2, left)],
    day: () => ({ az: 24, up: 300, off: 600, e: 22, x: .5, y: .75, fov: 52 })
  };
  function shot(s = step) {
    const i = mealAt(s), S = s === MOVE ? SHOTS.move() : s === 0 ? SHOTS.goal() : s === 1 ? SHOTS.meals() : i >= 0 ? SHOTS.meal(count() - 1 - i) : SHOTS.day();
    const c = Scene.eye(S); return s !== step || !valid() ? c : s === MOVE ? floor4(c) : s === 1 ? room4(c) : s === 0 ? stand4(c) : under4(c, i >= 0 ? meals.slice(i + 1) : meals);
  }
  /* A long day's walk keeps off the number and the line at the foot: the floor comes up a little. */
  let rise = 0, riseFor = "";
  function floor4(c) {
    const p = Scene.card && Scene.card.querySelector(".nu-foot"), foot = p ? p.offsetTop : 1e4, key = [plan.activity, foot, Scene.W, Scene.H].join();
    if (key !== riseFor) { const V = MEASURE_RING.view(c); riseFor = key; rise = 0; for (const q of WALK.lay().slice(0, WALK.prints[plan.activity])) { const o = MEASURE_RING.project(V, q.x, 0, q.z); if (o.x > -12 && o.x < Scene.W + 12) rise = Math.max(rise, o.y + 11 - (o.x < 200 ? foot - 58 : foot)); } rise = Math.min(rise, Scene.H * .09); }
    c.cy -= rise; return c;
  }
  /* The highest an outermost arch so wide reaches on the screen, its back edge too. */
  const topOf = (c, R) => { const V = MEASURE_RING.view(c); let top = 1e4; for (const z of [0, -A.DEPTH]) for (let a = 0; a <= 12; a++) top = Math.min(top, MEASURE_RING.project(V, R * Math.cos(Math.PI * a / 12), A.SPRING + R * Math.sin(Math.PI * a / 12), z).y); return top; };
  /* The arches still to come, or all of the day's, stand just clear of the words over them; after the last meal it is the marble that does. */
  function under4(c, left) {
    const s = scale(burn()), top = left.length ? topOf(c, A.OPEN - A.GAP + left.reduce((a, m) => a + m.kcal * s + A.GAP, 0)) : MEASURE_RING.project(MEASURE_RING.view(c), 0, 158, 0).y;
    c.cy += Math.max(0, low + 14 - top); return c;
  }
  /* What you eat for: the outermost arch stands whole within the screen, so that it has a side to take hold of. On a short screen the marble and its arches step back, to stand between the words, the goal's name and the number. */
  function stand4(c) {
    const R = A.OPEN + burn() * scale(burn()) * 1.05 + count() * A.GAP, from = low + 66, to = Scene.H - 104, foot = () => MEASURE_RING.project(MEASURE_RING.view(c), 0, 0, 0).y;
    for (let n = 0; n < 5; n++) { const k = (foot() - topOf(c, R)) / Math.max(120, to - from); if (k > 1.002) c.d *= k; }
    { const V = MEASURE_RING.view(c), k = (MEASURE_RING.project(V, R, A.SPRING, 0).x - MEASURE_RING.project(V, -R, A.SPRING, 0).x) / (Scene.W - 20); if (k > 1) c.d *= k; c.cy += Math.max(from + 26 - topOf(c, R), to - 62 - foot()); }
    const top = topOf(c, R); if (top < from) c.cy += from - top; else if (foot() > to) c.cy -= foot() - to; return c;
  }
  /* The meals along the hours fill what the words above them leave: the first arch from just under the last line to the foot of the screen. */
  let low = 0;
  function room4(c) {
    const z = zOf(meals[0].hour), s = scale(burn()), R = A.OPEN + meals.reduce((a, m) => a + m.kcal * s + A.GAP, 0), to = Scene.H - 42, from = Math.max(low, Scene.H * .43) + 12;
    for (let n = 0; n < 4; n++) {
      const V = MEASURE_RING.view(c), q = (x, y) => MEASURE_RING.project(V, x, y, z).y; let top = 1e4; for (let a = 0; a <= 12; a++) top = Math.min(top, q(R * Math.cos(Math.PI * a / 12), A.SPRING + R * Math.sin(Math.PI * a / 12)));
      const foot = q(R, 0); c.d *= clamp((foot - top) / Math.max(120, to - from), .8, 1.6); const W = MEASURE_RING.view(c); c.cy += to - MEASURE_RING.project(W, R, 0, z).y;
    }
    return c;
  }
  function reset(s) {
    step = s; D = null; hold = {}; page = null; peek = 0; since = 9; food = -1; lit = 0; make = false; note = ""; sync(true); fig = { s: 1 }; cam = shot(); t = LEVELS.indexOf(plan.activity);
    for (const b of bands) { b.th = b.kcal * scale(burn()); b.land = isDay() ? 1 : 0; }
  }

  function frame(dt) {
    clock += dt; since += dt; dress = near(dress, 1, 6, dt); if (used.sport && clock - used.sport > 6) { used.sport = 0; line(); }
    const me = mealAt(), s = scale(burn()) * (hold.kcal ? hold.kcal / now4().kcal : 1), day = isDay();
    if (sink > 0) Scene.stir();
    peek = D && D.pull ? peek : near(peek, 0, 9, dt);
    for (const b of bands) spring(b, "th", b.on ? b.kcal * s : 0, hold.kcal ? 24 : 9, dt);
    bands = bands.filter(b => b.on || b.th > .15);
    let r = A.OPEN;
    const late = (each, most) => Math.min(each, most / Math.max(1, count() - 1));      // one arch after another, but never a long wait for the last
    for (let j = bands.length - 1; j >= 0; j--) {
      const b = bands[j], past = me >= 0 && b.i < me, mine = me >= 0 && b.i === me, z = D && D.b === b && D.z != null ? D.z : step === 1 ? zOf(b.hour) : 0;
      const wait = step === 1 ? b.i * late(.07, .24) : day ? (count() - 1 - b.i) * late(.2, .5) : 0, ready = reduce || since > wait;
      let over = mine ? 1 : past ? 2 : 0;
      if (peek > 0 && mine) over += peek * .5; else if (peek > 0 && b.i === me + 1 && step > 0) over += peek * .3; else if (peek < 0 && b.i === me - 1) over += peek * .5; else if (peek < 0 && mine) over += peek * .3;
      if (b.z == null) { b.z = z; b.r = r; b.over = over; b.low = under(); }
      if (ready) { spring(b, "z", z, D && D.b === b ? 26 : 6, dt, .9); spring(b, "over", over, D && D.pull ? 18 : 5.6, dt); }
      spring(b, "r", r, Math.abs(b.r - r) > 6 ? 6 : 14, dt); b.low = near(b.low, under(), 6, dt);
      if (day) b.land = Math.max(b.land, clamp(1.15 - b.over * 6, 0, 1)); else b.land = near(b.land, 0, 8, dt);
      r += b.th + (b.th > .5 ? A.GAP : 0);
    }
    lit = near(lit, food >= 0 ? 1 : 0, 11, dt); if (food >= 0) litFood = food;
    if (step === MOVE && !(D && D.names)) t = near(t, LEVELS.indexOf(plan.activity), 9, dt);
    walk(dt); names(); total();
    let c = shot(); const to = clamp(step + Math.sign(peek), first(), end());
    if (peek && to !== step) c = Scene.mixShot(c, shot(to), Math.abs(peek) * .3);
    if (page) c.cy += Scene.H * 1.1;                                 // a page of words: the whole room is below it
    if (!cam) cam = c;
    for (const k of ["az", "e", "ty", "d", "cx", "cy", "f"]) spring(cam, k, c[k], D && D.pull ? 12 : 4.6, dt);
    spring(fig, "s", 1, 5, dt); sink = reduce ? 0 : Math.max(0, sink - dt / 1.1);
    Scene.look(cam, fig.s); Scene.draw(paint);
  }
  const under = () => step === 1 || isDay() ? 0 : step ? 90 : 320;                 // how far the legs run on under the floor: off the foot of the screen

  /* ----------------------------------- drawing ------------------------------------- */
  const K0 = b => Math.min(O.K, O.MOST / Math.max(1, b.kcal * scale(burn())));
  /* A place on an arch: the angle over it (past 0 and π, cm down a leg), how far out from its inside, and how far back.
     In the room it stands round the marble; overhead (over 1) it is a curve across the screen; past that it has gone by you. */
  function pt(b, a, u, back) {
    const leg = a < 0 ? -a : a > Math.PI ? a - Math.PI : 0, q = a < 0 ? 0 : a > Math.PI ? Math.PI : a, cs = Math.cos(q), sn = Math.sin(q);
    const p = P((b.r + u) * cs, b.sp + (b.r + u) * sn - leg, b.z - back);
    if (b.over < .002) return p;
    const W = Scene.W, k = W / 390, K = K0(b) * k, R = O.R * k + u * K, cx = W / 2, cy = O.TOP * Scene.H / 844 + b.th * K + O.R * k;
    let x = cx + R * cs, y = cy - R * sn + leg * K; const e = ease(clamp(b.over, 0, 1)), far = back / A.DEPTH * .04, my = Scene.H * .56;
    x += (cx - x) * far; y += (my - y) * far;
    if (b.over > 1) { const m = 1 + (b.over - 1) * 1.6; x = cx + (x - cx) * m; y = my + (y - my) * m; }
    return { x: lerp(p.x, x, e), y: lerp(p.y, y, e), z: lerp(p.z, 300, e) };
  }
  const ARC = 64;
  function edge(b, u, back) { const e = [pt(b, Math.PI + b.sp + b.low, u, back)]; for (let i = 0; i <= ARC; i++) e.push(pt(b, Math.PI * (1 - i / ARC), u, back)); e.push(pt(b, -b.sp - b.low, u, back)); return e; }
  /* The lengths of a side that face you: its front and back edges run one way round as seen from outside, the other from within. */
  function side(c, F, B, sign, fill) {
    const see = i => { const a = F[i], b = F[i + 1], d = B[i + 1], e = B[i]; if (a.z < 8 || b.z < 8 || d.z < 8 || e.z < 8) return false; return sign * ((a.x - d.x) * (b.y - e.y) - (b.x - e.x) * (a.y - d.y)) > 0; };
    for (let i = 0; i < F.length - 1;) { if (!see(i)) { i++; continue; } let j = i; while (j < F.length - 1 && see(j)) j++; poly(c, [...F.slice(i, j + 1), ...B.slice(i, j + 1).reverse()], fill, dress); i = j; }
  }
  function band(c, b, sides) {
    if (b.th < .1 || b.over > 1.98) return;
    const col = COLOUR[b.hue], pale = !valid();
    if (sides) { b.F = [edge(b, 0, 0), edge(b, b.th, 0)]; b.face = null; side(c, b.F[0], edge(b, 0, A.DEPTH), 1, rgb(pale ? col.paleIn : col.in)); side(c, b.F[1], edge(b, b.th, A.DEPTH), -1, rgb(pale ? mixc(GROUND, col.on, .32) : col.out)); return; }
    const [I, U] = b.F; if (I.concat(U).some(p => p.z < 8)) return;
    b.face = [...U, ...I.slice().reverse()];
    if (lit > .01 && b.i === mealAt() && meals[b.i].foods) {
      // a food touched: its length of the arch, as long as its calories
      const kc = meals[b.i].foods.map(f => totals([f]).kcal), all = kc.reduce((a, v) => a + v, 0) || 1, from = kc.slice(0, litFood).reduce((a, v) => a + v, 0) / all, long = (kc[litFood] || 0) / all;
      const K = K0(b), open = Math.asin(Math.min(1, 197 / (O.R + b.th * K / 2))), U1 = [], I1 = [];
      for (let i = 0; i <= 24; i++) { const a = Math.PI / 2 + open - 2 * open * (from + long * i / 24); U1.push(pt(b, a, b.th, 0)); I1.push(pt(b, a, 0, 0)); }
      const part = [...U1, ...I1.reverse()];
      poly(c, b.face, rgb(mixc(col.on, col.pale, lit))); letters(c, b, mixc(LIGHT, col.trace, lit));
      c.save(); c.beginPath(); part.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.clip(); poly(c, part, rgb(col.on)); letters(c, b, LIGHT); c.restore();
      return;
    }
    poly(c, b.face, rgb(pale ? col.pale : col.on)); letters(c, b, LIGHT);
  }
  /* Its name, round it. */
  function letters(c, b, col) {
    const e = ease(clamp(b.over, 0, 1)), str = b.land > .5 ? b.dish : b.name; if (!str || b.over > 1.9) return;
    const f = "italic " + (b.hue === "push" ? 600 : 500) + " % ", ad = measure(str, f), em = ad.reduce((s, v) => s + v, 0), K = K0(b);
    const re = lerp(b.r + b.th / 2, (O.R + b.th * K / 2) / K, e), span = lerp(2.7, 2 * Math.asin(Math.min(.95, 176 / (O.R + b.th * K / 2))), e);
    const cm = Math.min(b.th * .82, lerp(b.land > .5 ? 21 : 30, 74 / K, e), span * re / em);
    const m = pt(b, Math.PI / 2, b.th / 2, 0), m1 = pt(b, Math.PI / 2, b.th / 2 + 1, 0), px = cm * Math.hypot(m1.x - m.x, m1.y - m.y), a = clamp((px - 9) / 4, 0, 1) * clamp(b.th / 4, 0, 1) * dress * (isDay() || b.land > 0 ? Math.abs(b.land - .5) * 2 : 1);
    if (a < .02) return;
    Scene.pen(c, f, col); c.globalAlpha = a; const dpr = Scene.dpr; let s = -em * cm / 2;
    [...str].forEach((ch, i) => {
      const w = ad[i] * cm, th = Math.PI / 2 - (s + w / 2) / re; s += w; if (ch === " ") return;
      const d = .02, p = pt(b, th, b.th / 2, 0), q = pt(b, th - d, b.th / 2, 0), v = pt(b, th, b.th / 2 + 1, 0), g = cm / 100, h = g / (d * re);
      if (p.z < 8) return;
      Scene.ink(c, ch, 27, dpr * (q.x - p.x) * h, dpr * (q.y - p.y) * h, -dpr * (v.x - p.x) * g, -dpr * (v.y - p.y) * g, dpr * p.x, dpr * p.y);
    });
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
  }
  /* What you eat for rides on the outermost arch, larger and heavier the more it is. */
  let ride = { a: 0, w: 0, name: "" }, hint = 1; const SIDE = .98;
  function riding() {
    const on = step === 0 && valid() && !page && since > .5; ride.a = near(ride.a, on ? 1 : 0, on ? 5 : 14, 1 / 60); if (ride.a < .02 || !bands.length) return;
    const b = bands[0], w = clamp(((hold.kcal || now4().kcal) / burn() - 1) / .15, -1, 1), cm = lerp(26, 33, (ride.w = near(ride.w, w, 12, 1 / 60)) * .5 + .5), R = b.r + b.th + 3 + cm * .32;
    const at = (r, off = 0) => s => { const th = Math.PI / 2 - s / r - off, c = Math.cos(th), q = Math.sin(th); return { o: [r * c, b.sp + r * q, b.z], t: [q, -c, 0], u: [c, q, 0] }; };
    /* Until it is pulled: how, over the name, and faint on its shoulders what lies to either side. */
    hint = near(hint, used.goal ? 0 : 1, used.goal ? 7 : 4, 1 / 60); const more = hint * ride.a * clamp(since * 1.4 - 1, 0, 1), px = Math.abs(P(1, b.sp, b.z).x - P(0, b.sp, b.z).x) || 1;
    if (more > .02) { text(cf, "Pull the arch wider, or in", at(R + 33 * .66 + 7 / px), 19 / px, SOFT, { a: more, font: "italic 400 % ", low: .1 }); [-1, 1].forEach(d => { const g = AIMS[AIMS.indexOf(plan.goal) + d]; if (g) text(cf, GOALS[g].label, at(R - 2, d * SIDE), 21 / px, SOFT, { a: more * .62, font: "italic 400 % ", low: .1 }); }); }
    text(cf, GOALS[plan.goal].label, at(R), cm, INK, { a: ride.a, font: "italic " + (w > .4 ? 600 : w < -.4 ? 400 : 500) + " % ", low: .1 });
  }
  function paint() {
    Scene.clear(); see(); Scene.shadow(1);
    if (sink > 0) Ring.sunk(ease(sink));
    const far = bands.slice().sort((p, q) => (p.over > .02) - (q.over > .02) || p.z - q.z || q.over - p.over);
    for (let i = 0; i < far.length;) {
      let j = i + 1; while (j < far.length && far[j].z - far[j - 1].z < A.DEPTH / 2 && far[j].over < .02) j++;
      const set = far.slice(i, j); for (const sides of [true, false]) for (const b of set) band(b.over < .02 && b.z <= 0 ? cb : cf, b, sides); i = j;
    }
    riding(); trailWords(); clocks();
  }
  /* Each meal's hour under the near foot of its arch; larger while the arch is being slid. */
  let hoursIn = 0;
  function clocks() {
    const on = step === 1 && valid() && !page && since > .9; hoursIn = near(hoursIn, on ? 1 : 0, on ? 5 : 16, 1 / 60); if (hoursIn < .02) return;
    cf.textAlign = "center"; cf.textBaseline = "top"; cf.globalAlpha = hoursIn;
    /* One that has no room gives way: the hour being changed goes first, then the first and the last of the day. */
    const on1 = bands.filter(b => b.on), told = [], turn = b => D && D.b === b && D.z != null ? 0 : b === on1[0] || b === on1[on1.length - 1] ? 1 : 2;
    for (const b of on1.slice().sort((a, c) => turn(a) - turn(c))) {
      const mine = turn(b) === 0; b.big = near(b.big || 0, mine ? 1 : 0, 14, 1 / 60);
      const q = [P(b.r, 0, b.z), P(b.r + b.th, 0, b.z)], x = (q[0].x + q[1].x) / 2, y = Math.max(q[0].y, q[1].y) + 7;
      const leg = o => { const l = [P(o.r, 0, o.z), P(o.r + o.th, 0, o.z), P(o.r, 0, o.z - A.DEPTH), P(o.r + o.th, 0, o.z - A.DEPTH)], xs = l.map(p => p.x); return Math.min(...xs) < x + 20 && Math.max(...xs) > x - 20 && Math.max(...l.map(p => p.y)) > y + 3; };      // nor is it written across a nearer arch
      if (!mine && on1.some(o => o !== b && o.z > b.z && leg(o)) || told.some(p => Math.abs(p[0] - x) < 43 + 32 * p[2] && y - p[1] < 14 + 17 * p[2] && p[1] - y < 14)) continue; told.push([x, y, b.big]);
      cf.font = "500 " + lerp(meals.length > 4 ? 17 : 20, 34, b.big).toFixed(1) + "px " + Scene.SERIF; cf.fillStyle = rgb(mixc(SOFT, INK, b.big)); if (cf.fontVariantCaps !== undefined) cf.fontKerning = "normal";
      cf.fillText(HH(b.hour), clamp(x, 28, Scene.W - 28), y);
    }
    cf.globalAlpha = 1;
  }

  /* ----------------------------------- the ground ---------------------------------- */
  /* The way a day is walked, for a tall screen: from the figure down to the left, and across out of the right edge. */
  const WALK = { ...NUTRITION_WALK, AZ: 36, way: [[0, 0], [-55, 22], [-120, 30], [-172, 62], [-160, 108], [-90, 128], [-10, 128], [70, 132], [160, 140], [260, 150], [380, 160], [520, 170]], ground: { at: [40, 90], size: 700 } };
  const groundC = document.createElement("canvas"); groundC.className = "sc sc-ground"; groundC.hidden = true; phone.insertBefore(groundC, Scene.under);
  let soil, prints = null, laid = null, before = 0, laidT = 0, walked = 0, pressed = null, seenAs = "";
  function ground() {
    if (soil !== undefined) return soil;
    try { soil = new SoftGround(groundC, MARBLE_SOLE, 2048, () => { pressed = null; seenAs = ""; }, begun); } catch (err) { soil = null; }
    return soil;
  }
  /* Before Nutrition is opened (readyNext, method.js): the ground's programs, which are left to the browser until it has them, then
     the training behind the first number, planned with the meals in the week and without. */
  let begun = null;
  const answered = fn => { const was = plan.answered; plan.answered = true; try { return fn(); } finally { plan.answered = was; } };
  function ahead() {
    if (soil === undefined) { if (!begun) { begun = SoftGround.begin(groundC); if (begun) return true; } if (!begun || SoftGround.ready(begun)) { ground(); return true; } }
    if (!Scene.under.hidden && fitNames()) return true; if (!valid()) return false;
    return Scene.unplanned(() => plan.burn) || answered(() => Scene.unplanned(() => plan.burn)) || lay(MOVE);
  }
  function walk(dt) {
    const move = step === MOVE ? plan.activity : null, to = move ? WALK.prints[move] : 0;
    if (!prints) { walked = 0; if (!move) return; const S = MARBLE_SOLE; prints = WALK.lay().map((p, i) => ({ ...p, i, a: 0 })); prints.push({ i: -1, left: true, x: S.at[0], z: S.at[1], hx: S.along[0], hz: S.along[1], deep: 1.1, wear: 0, a: 0 }); }
    if (move !== laid) { before = laid ? WALK.prints[laid] : 0; laid = move; laidT = clock; }
    const pace = Math.min(.09, 1.7 / Math.max(1, to - before)), gone = clock - laidT; walked = 0;
    for (const p of prints) {
      const on = move && p.i < to, wait = p.i < before ? 0 : .3 + (p.i - before) * pace;
      p.a = !on ? near(p.a, 0, 8, dt) : reduce || gone > wait ? near(p.a, 1, 14, dt) : p.a;
      if (p.a > .996) p.a = 1; else if (p.a < .004) p.a = 0;
      walked += p.a * (p.i + 7);
    }
  }
  function see() {
    const on = active && walked > 0; groundC.hidden = !on; if (!on) { pressed = null; return; } if (!ground()) return;
    const g = Math.min(1.5, Scene.dpr), w = Math.round(Scene.W * g), h = Math.round(Scene.H * g), key = [walked.toFixed(3), w, h, ...["az", "e", "ty", "d", "cx", "cy", "f"].map(n => cam[n].toFixed(2))].join();
    if (key === seenAs) return; seenAs = key;
    if (walked !== pressed) { soil.press(prints, WALK.box()); pressed = walked; }
    soil.see(Scene.V, [0, 0, g], w, h, false);
  }
  /* What a print is, written along the way itself. */
  const TELL = { from: 345, off: -47, cm: 14.5 };
  let way = null, told = 0;
  function trailWords() {
    const on = step === MOVE && !page && soil && clock - laidT > 1.1; told = near(told, on ? 1 : 0, on ? 4 : 14, 1 / 60); if (told < .02) return;
    way = way || WALK.line();
    text(cf, "Each footprint is " + word(WALK.MINUTES) + " minutes.", s => { const [a, b, ta, tb] = way(TELL.from + s), [x, z] = WALK.floor(a - tb * TELL.off, b + ta * TELL.off), [tx, tz] = WALK.floor(ta, tb), [ux, uz] = WALK.floor(tb, -ta); return { o: [x, 0, z], t: [tx, 0, tz], u: [ux, 0, uz] }; }, TELL.cm, SOFT, { a: told });
  }

  /* ------------------------------------- words ------------------------------------- */
  const NO_CUT = { facts: "Fat loss needs your height and age first, so this is what you burn.", low: "Your weight is low for your height, so this is what you burn, not less.", healthy: "Your weight is healthy for your age, so this is what you burn, not less." };
  const SMALL_CUT = { young: "A small cut, as you are still growing. Talk it over with a parent or a doctor.", older: "A small cut: losing weight costs muscle and bone too." };
  const held = () => "Held at " + fmt(plan.floor) + " kcal, the lowest ATLAS suggests for you.";
  const lentWeight = () => !plan.weightMeasured && plan.weightKg === RESTING_BURN.marble.kg;
  const lent = () => { const b = plan.body; return andList([lentWeight() && "weight", b.cm === null && "height", b.age === null && "age"].filter(Boolean)); };
  const sport = () => { const h = plan.sportHours; return !h ? "no sport" : (h === 1 ? "an hour" : word(h) + " hours") + " of sport a week"; };
  const title = (html, more = "") => '<h1 class="rm-t" data-fit="' + (more || 64) + '">' + html + "</h1>";

  /* 1. How much you move. */
  const hintOf = () => used.sport ? "Time spent playing, practising or exercising, on top of the workouts you plan here." : ACTIVITY_LEVELS[plan.activity].hint + ".";
  const burnSay = () => asked === "note" ? "What you burn, by estimate. " + (plan.burnRange ? "About 2 in 3 people like you: " + plan.burnRange.map(fmt).join(" to ") + "." : lent() ? "The marble’s " + lent() + (lent().includes(" ") ? " stand in. " : " stands in. ") + act("measure", "Give yours") : "Midway between male and female.") + " " + act("note", "Back")
    : "kcal a day with " + (plan.load.kcalPerDay ? "your workouts and " : "") + dial("sport", sport()) + ", <em>by " + act("note", "estimate") + ".</em> " + act("skip", "Skip, training only", "soft");
  const moveHtml = () => '<h1 class="rm-ask" data-fit="46">How much do you <em>move?</em></h1><p class="nu-how"></p><p class="nu-foot"></p>';
  /* 2. What it is for. */
  function goalSay() {
    if (!valid()) return "The calories come from your weight, which Measure asks for. " + act("measure", "Give your weight");
    const f = plan.figures(), off = f.kcal - plan.burn, cut = plan.goal === "lose" ? plan.cut : {};
    const how = cut.why ? NO_CUT[cut.why] + (cut.why === "facts" ? " " + act("measure", "Give your height and age") : "") : f.floor ? held() : (!off ? "What you burn" : fmt(Math.abs(off)) + " kcal " + (off < 0 ? "under" : "over") + " your burn") + ", with " + f.protein + " g of protein." + (cut.small ? " " + SMALL_CUT[cut.small] : "");
    return how + (!lentWeight() ? "" : " The marble’s " + Math.round(plan.weightKg) + " kg stand in for yours. " + act("measure", "Give your weight"));
  }
  /* 3. When you eat. */
  const outs = () => { const can = leaveOutFor(plan.diet); return plan.leaveOut.filter(k => can.includes(k)); };
  const W3 = {
    meals: () => NUMBER_WORDS[plan.mealsPerDay], first: () => HH(plan.hours[0]), last: () => HH(plan.hours[plan.hours.length - 1]), diet: () => esc(DIETS[plan.diet].label.toLowerCase()),
    out: () => { const o = outs(); return !o.length ? (DIETS[plan.diet].without ? "nothing else" : "nothing") : o.length > 2 ? word(o.length) + " foods" : andList(o.map(k => LEAVE_OUT[k].toLowerCase())); }, days: () => plan.eachDay ? "different" : "the same"
  };
  function mealsSay() {
    const suits = plan.suggestedMeals, W = n => NUMBER_WORDS[n];
    if (asked === "meals") return suits.length > 1 ? W(suits[0]) + " or " + word(suits[1]) + " meals both suit " + fmt(plan.kcal) + " kcal: take the one that fits your day. Research finds no best number." : "ATLAS suggests " + word(suits[0]) + (suits[0] > (plan.goal === "gain" ? 4 : 3) ? ", so no plate gets too large. " : plan.goal === "gain" ? ", so the protein is easier to reach. " : ". ") + "Research finds no best number: the whole day counts most.";
    if (asked === "days") return (plan.eachDay ? "A day of dishes for each weekday, each one yours to change." : "One day of dishes, to shop for once and repeat.") + " In a 2026 study of 112 people losing weight, those who repeated foods more lost more. That is a link, not proof.";
    return (plan.heldByBed ? "The Week plan has you in bed at " + HH(plan.bed()) + ", so the last meal is at " + HH(plan.latestMeal) + ". " : "") + "The dishes are examples for healthy people. " + act("care", "Who should ask a doctor first?") + (used.hour ? "" : " <em>Slide an arch to move its meal.</em>");
  }
  const mealsHtml = () => '<div class="rm-flow">' + title("When do you <em>eat?</em>", 60) + '<p class="nu-lines"><span>' + dial("meals", W3.meals(), 40) + " meals,</span><span>from " + dial("first", W3.first()) + " to " + dial("last", W3.last()) + ",</span><span>eating " + dial("diet", W3.diet(), 60) + ",</span><span>leaving out " + act("out", W3.out()) + ",</span><span>" + dial("days", W3.days(), 60) + ' every day.</span></p><p class="nu-small"></p></div>';
  /* 4. A meal each. */
  const WEEK_NAMES = { red: "red meat", oily: "oily fish", tuna: "tuna" };
  function mealHtml(i) {
    const m = meals[i], open = plan.showsMealKcal, tot = m.totals && m.totals.kcal || 1;
    const top = '<p class="nu-at">' + (open ? act("mealkcal", "≈" + fmt(m.kcal) + " kcal") + " at " : "At ") + dial("hour", HH(m.hour)) + (open ? "" : ". " + act("mealkcal", "Show calories")) + "</p>";
    if (!m.idea) return top + '<h1 class="nu-dish">No dish here fits that yet</h1><p class="nu-under">Take a food back in under Meals, or plan this one yourself' + (open ? ": about " + fmt(m.kcal) + " kcal and " + m.protein + " g of protein" : "") + ".</p>";
    return top + '<h1 class="nu-dish">' + esc(m.idea.name).replace(/\S+-\S+/g, '<span style="white-space:nowrap">$&</span>') + '</h1><p class="nu-peek" aria-hidden="true"></p>' + (used.dish || make ? "" : '<p class="nu-across">Swipe across for another dish</p>') + (make ? '<p class="nu-make">' + esc(m.idea.how) + " About " + m.idea.minutes + (m.idea.minutes === 1 ? " minute." : " minutes.") + (m.idea.keeps ? " Keeps to the next day in the fridge." : "") + "</p>"
      : '<div class="nu-foods">' + m.foods.map(([id, g], j) => '<button type="button" class="nu-food" data-act="food" data-k="' + j + '" style="--s:' + (21 + 23 * Math.sqrt(totals([[id, g]]).kcal / tot)).toFixed(1) + 'px"><i>' + amountLabel(id, g) + "</i><b>" + esc(FOODS[id].name) + "</b></button>").join("") + "</div>") + '<p class="nu-under"></p>';
  }
  function underSay(i) {
    const m = meals[i], g = v => Math.round(v) + " g", open = plan.showsMealKcal, t = m.totals;
    if (food >= 0 && m.foods[food]) { const f = totals([m.foods[food]]); return (open ? "≈" + fmt(f.kcal) + " kcal and " : "") + g(f.protein) + " of protein, by estimate."; }
    const has = containsOf(m.foods).map(k => LEAVE_OUT[k].toLowerCase()), here = weekGrams(m.foods), over = plan.overWeek.filter(k => here[k]), left = meals.slice(i + 1).reduce((a, q) => a + q.kcal, 0);
    if (asked === "all") return "By estimate, " + g(t.protein) + " of protein, " + g(t.carbs) + " of carbs, " + g(t.fat) + " of fat and " + g(t.fibre) + " of fibre. " + (!open ? "" : left ? fmt(left) + " kcal still to come. " : "The last of the day. ") + act("all", "Less");
    return (note ? esc(note) + " " : g(t.protein) + " of protein, " + act("all", "by estimate") + ". ") + (has.length ? "Contains " + andList(has) + "." : "None of the usual allergens listed here.") +
      (over.length ? (plan.eachDay ? " With the days before, this is" : " Eaten every day, this is") + " too much " + andList(over.map(k => WEEK_NAMES[k])) + "." : "") + " " + act("make", make ? "What’s in it" : "How to make it");
  }
  /* 5. The day. */
  const weekday = () => DayOfWeek.name[DayOfWeek.values[plan.day]], minor = () => plan.body.age !== null && plan.body.age < 18;
  const daySay = () => "kcal, <em>by " + act("reach", "estimate") + ",</em> with " + Math.round(plan.menu.totals.protein) + " g of protein. That’s " + (plan.eachDay ? "<em>" + weekday() + ".</em> " : "the <em>day.</em> ") + act("newday", "Another " + (plan.eachDay ? weekday() : "day"));
  const dayHtml = () => '<div class="rm-flow"></div><p class="rm-say nu-say"></p>' + Scene.next("IV", "Week plan");

  /* The pages of words: the room goes down out of sight, and a swipe brings it back. */
  const PCT = v => v === 0 ? "your burn" : (v > 0 ? "+" : "−") + Math.abs(Math.round(v * 100)) + "%";
  const PAGES = {
    sum() {
      const est = plan.burnIsEstimate, range = plan.burnRange, row = (l, h, v) => "<div><b>" + l + "</b><b>" + v + "</b><i>" + h + "</i></div>";
      return "<h1>How it’s worked <em>out.</em></h1><div class=\"nu-rows\">" + (est ? row("Your day", esc(ACTIVITY_LEVELS[plan.activity].label) + ", " + (lent() ? "with the marble’s " + lent() : plan.body.sex === null || plan.body.sex === "unspecified" ? "midway between male and female" : "from your four facts"), fmt(plan.baseBurn)) + row("Training", plan.load.sessionsPerWeek ? word(plan.load.sessionsPerWeek) + " sessions, over seven days" : "none planned yet", "+" + fmt(plan.load.kcalPerDay)) + (plan.sportHours ? row("Sport", (plan.sportHours === 1 ? "an hour" : word(plan.sportHours) + " hours") + " a week, over seven days", "+" + fmt(plan.sportKcal)) : "") : "") +
        row("Daily burn", !est ? "your own number" : range ? "2 in 3 people: " + range.map(fmt).join(" to ") : "to the nearest 50", fmt(plan.burn)) + row("Goal", (plan.adjustIsRecommended ? "recommended" : "your setting"), dial("kcal", PCT(plan.adjust), 14)) + row("To eat", "to the nearest 10", fmt(plan.kcal)) + row("Protein", plan.protein + " g a day, usually " + plan.proteinRange.join(" to "), dial("protein", plan.proteinPerKg.toFixed(1) + " g a kilo")) + "</div>" +
        "<p>An estimate to eat against, not a prescription. Weigh in for about four weeks, compare the weekly averages, then adjust." + (plan.goal === "lose" && !plan.cut.why ? " Sleep enough too: in two small studies, less of the weight lost on short sleep was fat." : "") + (plan.sportHours ? " Steady running or hard cycling can burn up to twice what sport counts here." : "") + (plan.atFloor ? " " + held() : "") + (plan.protein * 4 > plan.kcal * .35 ? " At " + Math.round(plan.protein * 400 / plan.kcal) + "% of these calories, the protein is above the usual 35% top: consider less a kilo." : "") + " It doesn’t fit pregnancy, breastfeeding, kidney disease, an eating disorder, or medicine for diabetes or weight loss.</p><p>" + act("back", "Back to the goal") + (plan.adjustIsRecommended && plan.proteinIsRecommended ? "" : " " + act("reset", "Use what’s recommended")) + "</p>";
    },
    out() { const o = outs(), without = DIETS[plan.diet].without; return "<h1>What do you leave <em>out?</em></h1><div class=\"nu-out\">" + leaveOutFor(plan.diet).map(k => '<button type="button" data-act="leave" data-k="' + k + '" aria-pressed="' + o.includes(k) + '">' + LEAVE_OUT[k] + "</button>").join("") + "</div><p>" + (without ? DIETS[plan.diet].label + " is already without " + without + ". " : "") + "Read the packet too: ATLAS knows the usual food, not your brand. " + act("back", "Back to the meals") + "</p>"; },
    care: () => "<h1>Who should ask a <em>doctor first?</em></h1><p class=\"big\">The dishes are examples for healthy people. If you have a medical condition, a food allergy or an eating disorder, are pregnant, or take insulin or other medicine that food affects, plan meals with your doctor or a dietitian.</p><p>" + act("back", "Back to the meals") + "</p>",
    reach() {
      const q = plan.menu.totals, { needs } = plan.menuAsk, MICRO = { calcium: "calcium", iron: "iron", zinc: "zinc", magnesium: "magnesium", potassium: "potassium", folate: "folate", vitaminC: "vitamin C", b12: "vitamin B12" }, more = plan.suggestedMeals.filter(m => m > plan.mealsPerDay).map(word).join(" or "), off = plan.kcal - q.kcal, few = plan.protein - q.protein, plantIron = (plan.diet === "vegetarian" || plan.diet === "vegan") && q.iron < needs.iron * PLANT_IRON * .9;
      const lowIn = DAILY_MICROS.filter(k => q[k] < needs[k] * .9), over = [q.sodium > DAILY_NEEDS.sodium * 1.05 && "salt", q.saturated * 9 > q.kcal * DAILY_NEEDS.saturatedShare * 1.05 && "saturated fat"].filter(Boolean), P = s => "<p class=\"big\">" + s + "</p>";
      return "<h1>What’s in the <em>day.</em></h1>" + P(Math.round(q.fibre) + " g of fibre, " + fmt(Math.round(q.produce / 10) * 10) + " g of vegetables and fruit, " + (q.sodium * .0025).toFixed(1) + " g of salt before you add any.") +
        P((lowIn.length ? "Low in " + andList(lowIn.map(k => MICRO[k] + " (" + Math.round(q[k] / needs[k] * 100) + "% of a day’s need)")) + "; the rest is covered." : "It covers at least 90% of the eight minerals and vitamins counted here.") + (over.length ? " Above the daily limit for " + andList(over) + "." : "")) +
        (off > plan.kcal * .05 ? P("It is about " + fmt(Math.round(off / 50) * 50) + " kcal short: too much for " + word(plan.mealsPerDay) + " plates" + (more ? ", so try " + more + "." : ".")) : "") + (few > plan.protein * .05 ? P("It is about " + Math.round(few / 5) * 5 + " g of protein short" + (more ? ": more meals would fit it." : ".")) : "") +
        (plan.diet === "vegan" || plantIron ? P((plan.diet === "vegan" ? "Take vitamin B12, and look after iodine and vitamin D. " : "") + (plantIron ? "Plant iron absorbs less well: " + Math.round(q.iron) + " mg here, " + Math.round(needs.iron * PLANT_IRON) + " in US advice." : "")) : "") +
        (minor() ? P("You are still growing: eat more when you are hungry" + (plan.diet === "vegan" ? ", and talk eating vegan over with a parent and a doctor or dietitian" : "") + ".") : "") + "<p>" + (minor() ? "" : act("powder", "Do you need a powder?") + " ") + act("back", "Back to the day") + "</p>";
    },
    powder() {
      const q = plan.menu.totals, own = plan.menu.plates.some(p => p.foods.some(([id]) => id === "whey" || id === "soy-powder")), enough = q.protein >= plan.protein * .95;
      return "<h1>Do you need a <em>powder?</em></h1><h2>Creatine helps a little</h2><p>It is the best tested one. Adults under 50 who lifted and took it gained about 4 kg more on upper-body lifts than those who only lifted. Few of them were women, whose gain was not clear. The muscle it adds is very small, and part of the first extra weight is water.</p><p>The usual amount is 3 to 5 g of creatine monohydrate a day. Spain’s food agency finds up to 3.4 g acceptable.</p><h2>Protein powder is only food</h2><p>" +
        (own ? "One scoop is in this day already." : enough ? "This day reaches " + Math.round(q.protein) + " g of protein from its dishes, so you don’t need any." : "This day is about " + Math.round((plan.protein - q.protein) / 5) * 5 + " g of protein short; a scoop holds about 23 g.") + " It is useful when you have no time to cook.</p><p>Neither replaces a meal. Choose a brand tested by an outside lab: some protein powders hold a little lead and cadmium, plant ones more.</p><p>For healthy adults only, not under 18. With kidney disease, in pregnancy or on medicine, ask your doctor first. Creatine raises creatinine in a blood test; short trials found no harm to healthy kidneys, but they were small. Tell whoever tests your blood.</p><p>" + act("back", "Back to the day") + "</p>";
    }
  };
  function openPage(name) { Scene.settle(); page = name; Scene.page(PAGES[name](), () => { page = null; words(420); }, "nu"); }
  function repage() { Scene.card.querySelector(".rm-page").innerHTML = PAGES[page](); }

  const NAMES = LEVELS.map(k => { const w = ACTIVITY_LEVELS[k].label.split(" "), el = document.createElement("div"); el.className = "nu-name"; el.ariaHidden = "true"; el.style.visibility = "hidden"; el.innerHTML = w.map(x => "<span>" + x + "</span>").join(""); Scene.under.appendChild(el); return el; });
  const ticks = document.createElement("div"); ticks.className = "fx-ticks nu-ticks"; ticks.style.opacity = 0; ticks.innerHTML = "<span>" + LEVELS.map(() => "<i></i>").join("") + "</span>"; Scene.el.appendChild(ticks);
  const num = document.createElement("div"); num.className = "rm-num nu-num"; Scene.el.appendChild(num);
  let nameIn = 0, peekAt = [];                                          // the next level's name stands at the edge beside this one's first word, pale and cut off by it
  const across = document.createElement("p"); across.className = "rm-across"; across.ariaHidden = "true"; across.textContent = "Swipe across"; across.style.opacity = 0; Scene.el.appendChild(across);
  /* As wide as the screen; but the words level with the marble end a little way behind it, never so far that a letter is lost. */
  let namesFor = "";
  function fitNames() {
    const key = [Scene.W, Scene.H, document.fonts.status].join(); if (key === namesFor) return false; namesFor = key;
    const V = MEASURE_RING.view(Scene.eye(SHOTS.move())), edge = Math.min(...Array.from({ length: 12 }, (_, i) => MEASURE_RING.project(V, 26 * Math.cos(i * Math.PI / 6), 115, 26 * Math.sin(i * Math.PI / 6)).x));
    NAMES.forEach(el => { el.style.fontSize = "100px"; const w = [...el.children].map(s => s.offsetWidth), n = w.length; el.style.fontSize = Math.min(100 * (Scene.W - 44) / Math.max(...w), 100 * (Scene.W - 90) / w[0], Scene.H * [0, .2, .13, .105][n], n > 1 ? 100 * (edge - 17) / (Math.max(...w.slice(1)) - 11) : 1e3).toFixed(1) + "px"; });
    peekAt = NAMES.map((el, j) => j < NAMES.length - 1 ? clamp(el.children[0].offsetWidth + 24, Scene.W - 112, Scene.W - 68) : Scene.W); return true;
  }
  function names() {
    const on = step === MOVE && !page; nameIn = near(nameIn, on && since > .35 ? 1 : 0, on ? 5 : 16, 1 / 60); ticks.style.opacity = nameIn.toFixed(3);
    NAMES.forEach((el, j) => { const d = j - t; el.style.visibility = nameIn < .01 || d < -.98 || d > 1.98 ? "hidden" : ""; el.style.opacity = (nameIn * (d < 0 ? clamp(1.15 + d * 1.2, 0, 1) : lerp(1, .2, Math.min(1, d)))).toFixed(3); [...el.children].forEach((s, n) => { s.style.opacity = n ? clamp(1.5 - d * 1.6, 0, 1).toFixed(3) : ""; }); el.style.transform = "translate(" + (d <= 0 ? d * Scene.W * .92 : d <= 1 ? lerp(0, peekAt[j - 1], d) : lerp(peekAt[j - 1], Scene.W, d - 1)).toFixed(1) + "px," + ((1 - nameIn) * 16).toFixed(1) + "px)"; });
    { const n = LEVELS.indexOf(plan.activity), q = NAMES[n + 1]; if (q) across.style.top = q.offsetTop + q.children[0].offsetHeight * .06 - 21 + "px"; across.a = near(across.a || 0, on && since > .9 && q && !used.level ? 1 : 0, on ? 6 : 16, 1 / 60); across.style.opacity = across.a.toFixed(3); }
    [...ticks.firstChild.children].forEach((i, j) => i.classList.toggle("cur", j === Math.round(clamp(t, 0, LEVELS.length - 1))));
  }

  const kindOf = i => "nu nu-" + (step === MOVE ? "move" : step === 0 ? "goal" : step === 1 ? "meals" : i >= 0 ? "meal" : "day");
  const htmlOf = i => step === MOVE ? moveHtml() : step === 0 ? '<div class="rm-flow">' + title("What are you<br>eating <em>for?</em>") + '<p class="rm-line nu-line"></p></div>' + (valid() ? '<p class="nu-door"></p>' : "") : step === 1 ? mealsHtml() : i >= 0 ? mealHtml(i) : dayHtml();
  function words(wait) { asked = null; const i = mealAt(); Scene.say(htmlOf(i), kindOf(i), wait); line(); if (i >= 0) fitMeal(); }

  /* While a step stands still, the next one is made ready: its words, and before the first meal the day's dishes. They are worked out as the
     next step will ask for them and then put aside, so that a change made here in the meantime starts from the same dishes as it would have. */
  const menus = new Map();
  const menuKey = () => JSON.stringify([{ ...plan.snapshot(), answered: true }, plan.day, plan.body, plan.bed(), routine.planKey(routine.experience)]);
  const kept4 = () => ({ day: plan.day, menus: plan.menus.slice(), days: plan.days.map(d => [d, { ...d }]) });
  const put4 = q => { plan.day = q.day; plan.menus = q.menus.slice(); for (const [d, was] of q.days) Object.assign(d, was); };
  function takeMenu() { const q = menus.get(menuKey()); menus.clear(); if (q) put4(q); }
  /* Works a day's dishes out as they would be after `fn`, and puts everything back as it was. False if they were had. */
  function menuAfter(fn, then) {
    const now = kept4(); try { return answered(() => { fn(); const key = menuKey(), had = menus.has(key); if (!had) { if (menus.size > 3) menus.clear(); plan.menu; menus.set(key, kept4()); } else put4(menus.get(key)); return then ? then() || !had : !had; }); } finally { put4(now); }
  }
  function ready() {
    if (page || Scene.still < .5) return false; if (step === MOVE && Scene.unplanned(() => answered(() => plan.burn))) return true;
    const s = step + 1; if (s > end()) return Line.before() || Scene.still > 1 && other(); if (!valid()) return false;
    if (s === 2) return Scene.still > 1 && (menuAfter(() => { }) || lay(s));
    return lay(s) || (step >= 2 && Scene.still > 1 && other());
  }
  /* The dish a swipe across would bring, or another day: what is on the other plates changes with it. */
  function other() {
    const i = mealAt(); if (i < 0) return menuAfter(() => plan.eachDay ? plan.showDay(plan.day + 1) : plan.anotherDay());
    const name = !make && food < 0 && meals[i].idea && nextDish(i); if (!name) return false;
    return menuAfter(() => plan.setDish(i, name), () => lay(step, i));
  }
  /* A step's words, as they will be when it is reached. */
  function lay(s, swapped = -1) {
    const usedDish = used.dish, was = { step, meals, asked, food, make, note, low }, now = s >= 2 && s < end() ? kept4() : null;
    try {
      return (s === MOVE ? fn => fn() : answered)(() => {
        if (now) { if (s === 2 && swapped < 0) put4(menus.get(menuKey())); meals = dishes(); } step = s; asked = null; food = -1; make = false; note = ""; const i = mealAt(); if (swapped >= 0) { used.dish = true; note = adjusted(was.meals, meals, i); }
        return Scene.ahead(htmlOf(i), kindOf(i), c => {
          if (s === MOVE) { c.querySelector(".nu-how").innerHTML = hintOf(); c.querySelector(".nu-foot").innerHTML = burnSay(); return; }
          const p = c.querySelector([".nu-line", ".nu-small"][s] || (i >= 0 ? ".nu-under" : ".nu-say")); if (i < 0 || meals[i].idea) p.innerHTML = s === 0 ? goalSay() : s === 1 ? mealsSay() : i >= 0 ? underSay(i) : daySay(); if (i >= 0) fitMeal(c);
        });
      });
    } finally { ({ step, meals, asked, food, make, note, low } = was); used.dish = usedDish; if (now) put4(now); }
  }
  /* The lines that follow what is changed. */
  function line() {
    const c = Scene.card, i = mealAt(); if (!c || page) return;
    const set = (q, html) => { const p = c.querySelector(q); if (p && p.dataset.was !== html) { p.dataset.was = html; p.innerHTML = html; } };
    if (step === MOVE) { set(".nu-how", hintOf()); const n = NAMES[LEVELS.indexOf(plan.activity)]; c.querySelector(".nu-how").style.top = n.offsetTop + n.offsetHeight + 14 + "px"; asked || !c.querySelector('[data-act="sport"]') ? set(".nu-foot", burnSay()) : Scene.put("sport", sport()); }
    else if (step === 0) { set(".nu-line", goalSay()); const w = c.querySelector(".rm-flow"); low = w.offsetTop + w.offsetHeight; set(".nu-door", "kcal a day, <em>by " + act("sum", "estimate") + "</em>"); }
    else if (step === 1) { for (const k in W3) Scene.put(k, W3[k]()); set(".nu-small", mealsSay()); const p = c.querySelector(".nu-small"); low = p.getBoundingClientRect().bottom - phone.getBoundingClientRect().top; }
    else if (i >= 0) { set(".nu-under", underSay(i)); Scene.put("hour", HH(meals[i].hour)); c.querySelectorAll(".nu-food").forEach((b, j) => b.classList.toggle("on", j === food)); c.classList.toggle("picked", food >= 0); }
    else set(".nu-say", daySay());
    Scene.hands();
  }
  /* How much you move and what you eat for as sliders, and a meal's next dish as a button. */
  function hands() {
    if (step === MOVE) return [{ k: "move", label: "How much you move", min: 0, max: LEVELS.length - 1, value: LEVELS.indexOf(plan.activity), text: ACTIVITY_LEVELS[plan.activity].label + ", about " + fmt(burn()) + " kcal a day" }];
    if (step === 0 && valid()) { const [lo, hi] = plan.adjustRange; return [{ k: "goal", label: "What you eat, against what you burn", min: Math.round(lo * 100), max: Math.round(hi * 100), value: Math.round(plan.adjust * 100), text: GOALS[plan.goal].label + ", about " + fmt(now4().kcal) + " kcal a day" }]; }
    return mealAt() >= 0 && meals[mealAt()].idea ? [{ k: "dish", label: "Another dish" }] : [];
  }
  function hand(k, v) {
    if (k === "move") change(() => plan.setActivity(LEVELS[v])); else if (k === "dish") { used.dish = true; dish(1); }
    else { used.goal = true; plan.setAdjust(v / 100); aim(); sync(); line(); }
  }
  /* The dish a swipe would bring: its name stands at the edge beside this one, pale and cut off by it. */
  function nextDish(i) { const r = reels[i]; if (r && r.at + 1 < r.names.length) return r.names[r.at + 1]; const had = new Set(r ? r.names : [meals[i].idea.name]), q = plan.otherDishes(i).find(o => !had.has(o.name)); return q ? q.name : r && r.names.length > 1 ? r.names[0] : ""; }
  /* A meal's words fill what is free between the arch overhead and the ones to come. */
  const SIZES = []; for (let z = 1.24; z > .62; z -= .04) SIZES.push(z);
  const fitted = new Map();                                             // what a meal's words came to, so that the same ones are set at once
  function fitMeal(c = Scene.card) {
    const box = c && c.querySelector(".nu-dish"); if (!box) return;
    const k = Scene.W / 390, R = O.R * k, half = 112 * k, m = meals[mealAt()], th = m.kcal * scale(burn()), from = O.TOP * Scene.H / 844 + th * Math.min(O.K, O.MOST / th) * k + R - Math.sqrt(R * R - half * half) + 19, to = Scene.H * (mealAt() === count() - 1 ? .85 : .845);
    c.style.setProperty("--top", from.toFixed(0) + "px");
    /* As large as there is room for; the dish on two lines if it can, a little smaller for it. */
    const foods = c.querySelector(".nu-foods");
    const key = [Scene.W, Scene.H, from.toFixed(0), document.fonts.status, ...[...c.children].filter(e => !e.matches(".rm-hands, .nu-peek")).map(e => e.innerHTML)].join("|");
    const set = z => { c.style.setProperty("--z", z.toFixed(2)); for (let q = 1; q > .79; q -= .05) { box.style.fontSize = (50 * z * q).toFixed(1) + "px"; if (box.offsetHeight < 50 * z * q * .94 * 2.4 && box.scrollWidth <= box.clientWidth) break; } return box.style.fontSize; };
    const fits = z => { set(z); const e = c.lastElementChild; low = e.offsetTop + e.offsetHeight; return low <= to && !(foods && foods.scrollWidth > foods.clientWidth); };
    let had = fitted.get(key);
    if (had) { c.style.setProperty("--z", had.z); box.style.fontSize = had.px; low = had.low; }
    else {
      let a = 0, b = SIZES.length - 1; while (a < b) { const m = a + b >> 1; fits(SIZES[m]) ? b = m : a = m + 1; }      // every size is a new one to the browser, and slow to set: halving tries four of the sixteen
      fits(SIZES[a]); if (fitted.size > 60) fitted.clear(); fitted.set(key, { z: SIZES[a].toFixed(2), px: box.style.fontSize, low });
    }
    const p = c.querySelector(".nu-peek"); if (p) { p.textContent = nextDish(mealAt()); p.style.fontSize = getComputedStyle(box).fontSize; p.style.top = box.offsetTop + box.offsetHeight - p.offsetHeight + "px"; p.hidden = make || !p.textContent; }
  }

  /* The day's calories, one number from step to step: at the foot, in the doorway, at the head of the day. */
  let sumWas = "", cards = 0;
  function total() {
    const day = isDay(), on = valid() && !page && (step === MOVE || step === 0 || day && bands.every(b => b.over < .42)), c = Scene.card;      // the day's waits until the arches have gone down past it
    num.style.opacity = on ? 1 : 0; num.ariaHidden = String(!on); if (!on || !c) return;
    const v = day ? Math.round(bands.reduce((a, b) => a + (b.on ? b.kcal * b.land : 0), 0) / 50) * 50 : hold.kcal ? Math.round(hold.kcal / 10) * 10 : step === MOVE ? burn() : now4().kcal;
    if (num.dataset.v !== String(v)) { num.dataset.v = v; Scene.roll(num, fmt(v)); sumWas = ""; }
    const p = c.querySelector(".nu-foot, .nu-door"), key = [c._n = c._n || ++cards, Scene.W, Scene.H, p && p.offsetTop, num.dataset.n, step ? 0 : low].join(); if (key === sumWas) return; sumWas = key;
    let gate = 0; if (step === 0) { const V = MEASURE_RING.view(shot()); gate = MEASURE_RING.project(V, A.OPEN, 0, 0).x - MEASURE_RING.project(V, -A.OPEN, 0, 0).x; const one = gate / 8.8 >= 17; p.style.fontSize = (one ? Math.min(20, gate / 8.8) : 18).toFixed(1) + "px"; p.style.padding = one ? "" : "0 " + ((Scene.W - gate) / 2 + 8).toFixed(0) + "px"; }      // it stands in the opening
    const w = num.offsetWidth / 100, px = day ? Math.min(Scene.H * .165, (Scene.W - 44) / w) : step === MOVE ? 66 : Math.min(66, gate * .86 / w), x = step === 0 ? (Scene.W - px * w) / 2 : 20;
    if (day) { const q = c.querySelector(".nu-say"); q.style.top = c.querySelector(".rm-flow").offsetTop + px * .86 + 16 + "px"; low = q.offsetTop + q.offsetHeight; }
    const y = day ? c.querySelector(".rm-flow").offsetTop : p.offsetTop - px * .86 - (step ? 4 : 6);
    num.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + (px / 100).toFixed(4) + ")";
  }

  /* ------------------------------------ changes ------------------------------------ */
  function change(fn, slid) {
    const at = step, i = mealAt(), dish = i >= 0 && meals[i].idea; fn(); plan.answered = true;
    Scene.lend(() => { if (!active || step !== at) return; sync(false, slid); if (page) return; i >= 0 && meals[i].idea !== dish ? refresh() : line(); });
  }
  const turnOf = (list, now, d) => list[d == null ? (list.indexOf(now) + 1) % list.length : clamp(list.indexOf(now) + d, 0, list.length - 1)];
  const lost = () => { asked = null; reels = {}; };
  const ACTS = {
    sport(b, d) { used.sport = clock; change(() => plan.setSport(d == null ? (plan.sportHours + 1) % (SPORT.most + 1) : plan.sportHours + d)); },
    all() { asked = asked === "all" ? null : "all"; line(); fitMeal(); },
    note() { asked = asked === "note" ? null : "note"; line(); },
    skip() { plan.answered = false; leave(1); }, measure() { leave(-1, !plan.weightMeasured ? 1 : plan.body.cm === null ? 0 : 2); },
    sum() { openPage("sum"); }, out() { openPage("out"); }, care() { openPage("care"); }, reach() { openPage("reach"); }, powder() { openPage("powder"); }, back() { Scene.shut(); },
    kcal(b, d) { plan.setAdjust(plan.adjust + (d || 1) * .01); aim(); sync(); repage(); }, protein(b, d) { plan.setProtein(plan.proteinPerKg + (d || 1) * .1); repage(); }, reset() { plan.adjustInput = plan.proteinInput = null; sync(); repage(); },
    meals(b, d) { lost(); asked = "meals"; change(() => plan.setMealCount(turnOf(MEAL_COUNTS, plan.mealsPerDay, d))); },
    first(b, d) { asked = null; const f = plan.firstMeal, l = plan.lastMeal; change(() => plan.setWindow(d == null && f + 1 > l - plan.mealsPerDay + 1 ? FIRST_HOUR : f + (d || 1), l)); },
    last(b, d) { asked = null; const f = plan.firstMeal, l = Math.min(plan.lastMeal, plan.latestMeal); change(() => plan.setWindow(f, d == null && l === plan.latestMeal ? f + plan.mealsPerDay - 1 : Math.min(plan.latestMeal, l + (d || 1)))); },
    diet(b, d) { lost(); change(() => { plan.diet = turnOf(Object.keys(DIETS), plan.diet, d); }); },
    days(b, d) { lost(); asked = "days"; change(() => plan.setEachDay(d == null ? !plan.eachDay : d > 0)); },
    leave(b) { lost(); plan.toggleLeaveOut(b.dataset.k); b.setAttribute("aria-pressed", String(plan.leaveOut.includes(b.dataset.k))); navigator.vibrate?.(6); },
    mealkcal() { plan.mealKcal = !plan.showsMealKcal; food = -1; refresh(); },
    hour(b, d) { const i = mealAt(), [lo, hi] = plan.hourBounds(i), h = plan.hours[i]; note = ""; change(() => plan.moveMeal(i, d == null ? (h >= hi ? lo : h + 1) : clamp(h + d, lo, hi)), true); },
    food(b) { const j = +b.dataset.k; food = food === j ? -1 : j; line(); },
    make() { make = !make; food = -1; refresh(); },
    newday() { reels = {}; plan.anotherDay(); takeMenu(); since = 0; for (const b of bands) b.land = .45; sync(); line(); }
  };
  const act_ = (name, b, d) => { if (ACTS[name]) ACTS[name](b, d); };
  /* The meal's words again, in place. */
  function refresh() { const i = mealAt(); if (i < 0) return; const c = Scene.card; c.innerHTML = mealHtml(i); line(); fitMeal(); }
  /* The goal nearest to what is being eaten. */
  const recs = () => Object.fromEntries(AIMS.map(g => [g, recommendTargets(g, plan.body, plan.burn).adjust]));
  function aim() { const a = plan.adjust, r = recs(), g = a < Math.min(-.03, r.lose / 2) ? "lose" : a > r.gain / 2 ? "gain" : "maintain"; if (g !== plan.goal) { plan.setGoal(g); plan.setAdjust(a); } }
  function pullTo(k) {
    const [lo, hi] = plan.adjustRange, raw = k / plan.burn - 1, a = clamp(raw, lo, hi), r = recs(), g = raw < Math.min(-.04, r.lose / 2) ? "lose" : raw > r.gain / 2 ? "gain" : "maintain";
    if (g !== plan.goal) { plan.setGoal(g); navigator.vibrate?.(8); }
    if (Math.abs(a - r[g]) < .013) plan.adjustInput = null; else plan.setAdjust(a);
    hold.kcal = plan.burn * (1 + a + (raw - a) * .12); if (plan.adjustInput === null && !(plan.goal === "lose" && plan.cut.why)) hold.kcal = lerp(hold.kcal, plan.kcal, .7);
    used.goal = true; sync(); line();
  }
  /* Another dish for a meal: back through the ones it had, or a new one. */
  function dish(d) {
    const i = mealAt(), m = meals[i]; if (!m || !m.idea) return;
    const reel = reels[i] = reels[i] || { names: [m.idea.name], at: 0 }; let to = reel.at + d;
    if (to < 0) return nudge(-d);
    if (to >= reel.names.length) { const had = new Set(reel.names), q = plan.otherDishes(i).find(o => !had.has(o.name)); if (q) reel.names.push(q.name); else if (reel.names.length < 2) { note = "The only dish here that fits."; line(); return nudge(-d); } else to = 0; }
    const was = meals; asked = null; reel.at = to; plan.setDish(i, reel.names[to]); takeMenu(); food = -1; make = false; sync(); note = adjusted(was, meals, i);
    Scene.say(mealHtml(i), "nu nu-meal from-" + (d > 0 ? "right" : "left"), 90); line(); fitMeal();
  }
  /** What the other meals did to make room for a new dish, in one line. */
  function adjusted(was, now, i) {
    const other = now.map((m, j) => ({ m, w: was[j], j })).filter(({ m, w, j }) => j !== i && m.idea && w.idea), fresh = other.filter(({ m, w }) => m.idea !== w.idea), name = m => m.name.toLowerCase();
    if (fresh.length) return cap(andList(fresh.map(({ m }) => name(m) + " is now " + m.idea.name))) + ", to balance it.";
    const moved = other.filter(({ m, w }) => JSON.stringify(m.foods) !== JSON.stringify(w.foods)).map(({ m }) => name(m));
    return moved.length ? cap(andList(moved)) + " changed " + (moved.length > 1 ? "their" : "its") + " amounts to balance it." : "";
  }
  const nudge = () => { const c = Scene.card; if (c) { c.style.transition = ""; c.style.transform = ""; } };

  /* ------------------------------------- moving ------------------------------------- */
  function go(d) {
    Scene.settle();
    if (page) return Scene.turn(d);
    if (d > 0) plan.answered = true;      // walking on takes the stage's numbers up, as on the desktop; "Skip, training only" puts them down
    const s = step + d; if (s < first()) return leave(-1); if (s > end()) return leave(1);
    const from = step; step = s; since = 0; D = null; hold = {}; peek = 0; food = -1; make = false; note = "";
    if (s >= 2) takeMenu(); sync(); words(reduce ? 0 : isDay() ? 760 + Math.min(160 * (count() - 1), 400) : from >= 1 || s >= 2 ? 640 : 480);
  }
  function open(from) {
    active = true; Scene.show(true); fitNames(); reset(first()); prints = null; laid = null; since = 0; ride.a = 0; nameIn = 0; used = {}; reels = {};
    if (from) {
      cam = { ...from.cam }; fig = { s: from.s }; sink = reduce ? 0 : 1;
      if (from.num && valid()) { const r = from.num, v = r.v; num.style.transition = "none"; num.ariaHidden = "false"; num.dataset.v = ""; Scene.roll(num, v); num.style.opacity = 1; num.style.transform = "translate(" + r.x + "px," + r.y + "px) scale(" + r.px / 100 + ")"; void num.offsetWidth; num.style.transition = ""; }
    }
    for (const b of bands) b.th = 0; words(reduce || !from ? 60 : 900);
  }
  /* The arches as they stand on the screen, outermost first: the week's line is made of them, and turns back into them. */
  const arcsNow = () => bands.filter(b => b.th > .5).map(b => { const I = edge(b, 0, 0), U = edge(b, b.th, 0); return { col: COLOUR[b.hue].on, pts: I.map((p, i) => [(p.x + U[i].x) / 2, (p.y + U[i].y) / 2, Math.hypot(p.x - U[i].x, p.y - U[i].y)]) }; });
  const again = () => clamp(leftAt === null || leftAt > 1 ? end() : leftAt, first(), end());       // where the week was reached from
  function home() { reset(again()); if (!isDay()) return null; let r = A.OPEN; for (const b of bands.slice().reverse()) { Object.assign(b, { r, z: 0, over: 0, low: under() }); r += b.th + A.GAP; } Scene.look(cam, fig.s); return { cam: { ...cam }, arcs: arcsNow() }; }
  /* Out by either end: back into Measure's ring, at rest or at a fact it asks for, or on to the week. */
  function leave(d, ask) {
    const arcs = d > 0 && isDay() ? arcsNow() : null; if (d > 0) leftAt = step;
    const from = { cam: { ...cam }, s: fig.s, arcs }; Scene.quiet(); num.style.opacity = 0; num.ariaHidden = "true"; ticks.style.opacity = 0; across.style.opacity = across.a = 0; NAMES.forEach(n => { n.style.visibility = "hidden"; }); groundC.hidden = true; page = null; Scene.shut(true); active = false;
    if (d < 0) Ring.back(from, ask); else if (Line.open) Line.open(from); else active = true;
  }

  /* -------------------------------------- touch ------------------------------------- */
  let G = null;
  const inside = (pts, px, py) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a.y > py) !== (b.y > py) && px < (b.x - a.x) * (py - a.y) / (b.y - a.y) + a.x) on = !on; } return on; };
  const archAt = (x, y) => bands.filter(b => b.on && b.face && inside(b.face, x, y)).sort((a, b) => b.over - a.over || b.z - a.z)[0] || null;
  /* A fingertip is wide and an arch may be thin: one it just misses is meant too. */
  const archNear = (x, y, most) => { for (let r = 0; r <= most; r += 6) for (let a = 0; a < (r ? 8 : 1); a++) { const b = archAt(x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4)); if (b) return b; } return null; };
  /* On the goal's name, over the crown: it takes the arch as the arch itself does. */
  const onName = (x, y) => { const b = bands[0]; if (step !== 0 || !b || !valid()) return false; const c = P(0, b.sp, b.z), R = Math.abs(P(b.r + b.th, b.sp, b.z).x - c.x), g = Math.hypot(x - c.x, y - c.y); return y < c.y && Math.abs(x - c.x) < 100 && g > R - 4 && g < R + 52; };
  /* On a goal to either side of the one in force, while they are shown. */
  const sideName = (x, y) => { const b = bands[0], c = P(0, b.sp, b.z), R = Math.abs(P(b.r + b.th, b.sp, b.z).x - c.x), g = Math.hypot(x - c.x, y - c.y); return g > R + 2 && g < R + 46 && y < c.y && Math.abs(x - c.x) >= 100 && AIMS[AIMS.indexOf(plan.goal) + Math.sign(x - c.x)] || null; };
  const touch = {
    down(x, y) {
      D = null; G = Scene.grab(x, y); if (G || page) return;
      const b = archNear(x, y, step === 1 ? 18 : 6) || (onName(x, y) ? bands[0] : null); D = { b, x0: x };
      if (step === 0 && b && valid()) { const c = P(0, b.sp, b.z), top = y < c.y - 6, g = Math.hypot(x - c.x, y - c.y) || 1; Object.assign(D, { k0: plan.kcal, goal: [plan.goal, plan.adjustInput, used.goal], ux: top ? (x - c.x) / g : Math.sign(x - c.x), uy: top ? (y - c.y) / g : 0, ppc: Math.abs(P(1, b.sp, b.z).x - c.x), arch: true }); if (top) return "own"; }
      if (step === 1 && b) { const o = P(0, 60, b.z), q = P(0, 60, b.z + 1); Object.assign(D, { z0: b.z, vx: q.x - o.x, vy: q.y - o.y, i: b.i }); }
    },
    drag(dx, dy) {
      if (G) return G.drag(dx); if (!D || page) return;
      if (step === MOVE) { D.names = true; t = clamp(LEVELS.indexOf(D.was || (D.was = plan.activity)) - dx / (Scene.W * .92), -.25, LEVELS.length - .75); const k = LEVELS[clamp(Math.round(t), 0, LEVELS.length - 1)]; if (k !== plan.activity) { used.level = true; navigator.vibrate?.(6); change(() => plan.setActivity(k)); } }
      else if (step === 0 && D.arch) pullTo(D.k0 + (dx * D.ux + dy * D.uy) * .6 / D.ppc / scale(burn()));
      else if (step === 1 && D.b) { const [lo, hi] = plan.hourBounds(D.i); D.z = clamp(D.z0 + dx / D.vx, zOf(hi), zOf(lo)); const h = Math.round(hourOf(D.z)); used.hour = true; if (h !== plan.hours[D.i]) { navigator.vibrate?.(4); change(() => plan.moveMeal(D.i, h), true); } }
      else if (mealAt() >= 0 || isDay()) { const c = Scene.card; if (c) { c.style.transition = "none"; c.style.transform = "translateX(" + (dx * .55).toFixed(1) + "px)"; } }
    },
    undo() { if (D && D.goal) { const [g, a, u] = D.goal; plan.setGoal(g); plan.adjustInput = a; used.goal = u; sync(); } D = null; hold = {}; line(); },
    pull(dy) { if (G) { G.drop(); G = null; } if (page) return; D = D || {}; D.pull = true; peek = clamp(-dy / Scene.H * 1.5, -1, 1); if (step === first() && peek < 0 || step === end() && peek > 0) peek *= .2; },
    up() { if (D) D.pull = false; },
    drop(dx, ms) {
      if (G) { G.drop(); G = null; return; }
      const d = D; D = null; hold = {}; if (page) return; const flick = Math.abs(dx) > 26 && Math.abs(dx) / Math.max(1, ms) > .35;
      if (step === MOVE) { if ((flick || Math.abs(dx) > 60) && d && d.was === plan.activity && (used.level = true)) change(() => plan.setActivity(LEVELS[clamp(LEVELS.indexOf(d.was) - Math.sign(dx), 0, LEVELS.length - 1)])); }
      else if (step === 0) { if (valid() && !(d && d.arch) && (flick || Math.abs(dx) > 70)) { const g = AIMS[clamp(AIMS.indexOf(plan.goal) - Math.sign(dx), 0, 2)]; used.goal = true; change(() => plan.setGoal(g)); } line(); }
      else if (mealAt() >= 0) { nudge(); if (flick || Math.abs(dx) > 80) { used.dish = true; dish(-Math.sign(dx)); } }
      else if (isDay()) { nudge(); if (flick || Math.abs(dx) > 80) { if (plan.eachDay) { plan.showDay(plan.day - Math.sign(dx)); takeMenu(); reels = {}; for (const b of bands) b.land = .45; sync(); line(); } else ACTS.newday(); } }
    },
    tap(x, y) {
      const g = G, d = D; G = null; D = null; hold = {}; if (g) g.drop();
      const b = Scene.hit(x, y, 12); if (b) return act_(b.dataset.act, b);
      if (page) return; if (y > Scene.H - 66 && isDay()) return go(1);
      if (d && d.b && d.b.i != null && valid()) { if (step === 1 || isDay()) { step = d.b.i + 1; go(1); } else if (mealAt() >= 0 && d.b.i > mealAt()) go(1); }
      const beside = step === 0 && hint > .5 && valid() && sideName(x, y); if (beside) { used.goal = true; return change(() => plan.setGoal(beside)); }
      if (onName(x, y)) { used.goal = true; change(() => plan.setGoal(turnOf(AIMS, plan.goal))); }
      if (food >= 0) { food = -1; line(); }
    },
    hold() { return false; }
  };
  addEventListener("resize", () => { if (!active) return; fitNames(); sumWas = ""; seenAs = ""; if (!page) words(0); });
  return { stage: "nutrition", frame, touch, go, act: act_, hands, hand, open, reset, sync, words, SHOTS, A, O, WALK, TELL,
    step(d) { if (step === MOVE) change(() => plan.setActivity(LEVELS[clamp(LEVELS.indexOf(plan.activity) + d, 0, LEVELS.length - 1)])); else if (step === 0 && valid()) { used.goal = true; plan.setAdjust(plan.adjust + d * .01); aim(); sync(); line(); } else if (mealAt() >= 0) dish(d); else if (isDay()) ACTS.newday(); },
    key(e) { const b = document.activeElement; if (b && b.dataset && b.dataset.slide && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { act_(b.dataset.act, b, e.key === "ArrowRight" ? 1 : -1); return true; } if (e.key === "Escape" && page) { Scene.shut(); return true; } return false; },
    back(from) { active = true; Scene.show(true); fitNames(); prints = null; laid = null; reset(again()); if (from) cam = { ...from.cam }; since = from && from.stood ? 9 : 0; dress = from && from.stood ? 0 : 1; words(from && from.stood ? 60 : 500); }, home,
    at(s) { active = true; Scene.show(true); fitNames(); prints = null; laid = null; reset(s); words(0); },
    ready, ahead, get last() { return end(); }, get active() { return active; }, get state() { return { step, bands, cam, meals, walked, page, t, peek }; } };
})();
