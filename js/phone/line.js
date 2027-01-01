/* ATLAS on a phone: IV / Week plan.

   A day is one line down the screen, from six in the morning to midnight. It
   swells away from the edge, and the hours that aren't yours are pressed back
   in with the thumb: the day's name runs down the line and gives way with it,
   and the hollow says what was pressed. Then the line steps back and is one
   of seven, side by side like strings. The week's terms are a sentence over
   them, and the week is written along them, its training in colour at its
   hour: a finger across the strings reads them, and a session is carried by
   its colour to another day or hour. A training day is stripes, each as thick
   as its sets, its name running into the muscle it trains. The desktop's Week
   plan (js/week-line.js, week-view.js) made again for a tall screen.

   Steps: -1 how often you train, 0 the hours, 1 the terms, 2 the week, 3 … a
   training day each. The rainbow comes apart into the week's seven strings, then
   one of them comes near for its hours, and steps back among them again. Every
   number is the routine's; nothing is worked out here. */
"use strict";
Line = (() => {
  const { COLOUR, LIGHT, SOFT, FAINT, INK, SERIF, GROUND, mixc, rgb, fmt, esc, P, spring, near, measure, poly, cb, act, dial } = Scene;
  const L = WEEK_LINE, HRS = WEEK_HOURS, MUSCLE = WEEK_STRIPES.MUSCLES, D = DayOfWeek.values, NAME = DayOfWeek.name, food = routine.nutrition;
  const H0 = FIRST_HOUR, HN = 24 - FIRST_HOUR, U = h => clamp((h - H0) / HN, 0, 1), HH = h => String(h).padStart(2, "0") + ":00";
  const low = n => n < NUMBER_WORDS.length ? NUMBER_WORDS[n].toLowerCase() : String(n), hoursIn = n => n < 1 ? "half an hour" : n === 1 ? "an hour" : n % 1 ? n < 2 ? "an hour and a half" : low(Math.floor(n)) + " and a half hours" : low(n) + " hours", hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  /* The muscles read from behind: a day that mostly trains them turns the figure round. */
  const BEHIND = new Set(["traps", "upper-back", "lats", "triceps", "hamstrings", "glutes", "calves", "lower-back"]);
  /* The week's terms: the routine's value a word sets, and its options as [value, the sentence's words]. */
  const TERMS = {
    days: ["sessionsPerWeek", Array.from({ length: TRAINING_DAYS_RANGE[1] }, (_, i) => [i + 1, low(i + 1) + (i ? " days" : " day")])],
    len: ["sessionMinutes", SESSION_LENGTH_OPTIONS.map(n => [n, { 45: "forty-five minutes", 60: "an hour", 75: "seventy-five minutes", 90: "an hour and a half" }[n] || n + " minutes"])],
    win: ["preferredWindow", [["morning", "in the morning"], ["midday", "around midday"], ["evening", "in the evening"], ["any", "whenever you’re free"]]],
    split: ["split", Object.keys(SPLITS).map(k => [k, { "auto": "split automatically", "upper-lower": "split upper and lower", "push-pull-legs": "split push, pull, legs", "full-body": "each one full body" }[k]])],
    exp: ["experience", [["beginner", "under six months"], ["intermediate", "six months to two years"], ["advanced", "more than two years"]]],
    bed: ["bedHour", BED_HOURS.map(h => [h, { 24: "midnight", 25: "one", 26: "two or later" }[h] || HOUR_WORDS[h]])]
  };
  const valueOf = k => routine[TERMS[k][0]] || DEFAULT_EXPERIENCE, wordsOf = k => TERMS[k][1].find(o => o[0] === valueOf(k))[1];

  /* How far a busy hour is pressed in, where the big line's day starts and ends (of the screen), how far it swells and how large its name is (px of a screen 390 wide). */
  const A = { PRESS: .44, TOP: .2, FOOT: .966, SWELL: 214, NAME: 104, STRING: 27, BELLY: [58, 21, 38, 2.4], CX: .9, NEAR: [3.7, 4.7], BEND: .3, TILT: .24, APART: 1.26, PART: [6, 21] };
  /* How far the marble reaches to a side of its axis, cm, by height: its feet and legs, its hands and arms, its shoulders. */
  const REACH = [[0, 22], [70, 22], [77, 31.5], [118, 31.5], [130, 29.5], [146, 27.5], [153, 20], [158, 0]], reach = cm => { for (let i = 1; i < REACH.length; i++) if (cm < REACH[i][0]) { const [a, x] = REACH[i - 1], [b, y] = REACH[i]; return lerp(x, y, clamp((cm - a) / (b - a), 0, 1)); } return 0; };

  let active = false, step = 0, sel = 0, t = 0, since = 9, clock = 0, W = { byDay: {}, meals: {}, fit: null };
  let cam = null, G = null, D0 = null, carry = null, front = -1, why = false, status = "", past = [], dirty = false, builtFor = null, used = {}, fold = null, told = -1;
  const v = { zoom: 0, part: 0, top: 0, down: 0, grow: 0 };          // seven strings (1) or one line (0), parted for a day, where the strings start, gone below, the stripes run in
  const N = 72, S = D.map((d, i) => ({ d, i, wire: L.wire(), key: null, off: 0, s0: 17, s1: 18, sa: 0, fw: 0, held: 0, fams: [], sets: [], px: new Float32Array(N + 1), nx: new Float32Array(N + 1), ny: new Float32Array(N + 1), ns: new Float32Array(N + 1) }));

  /* ------------------------------------ reading ----------------------------------- */
  const isOff = d => routine.offDays.has(d), entriesOf = x => x && x.session && x.session.workout ? x.session.workout.entries : [], famOf = e => MUSCLE_BY_ID.get(e.muscleId).family;
  const trainDays = () => [...routine.sessions].sort(byWeekOrder).map(s => s.day), dayOf = (s = step) => s > 2 ? trainDays()[s - 3] : null, end = () => 2 + routine.sessions.length;
  const minutesOf = s => s.workout ? s.workout.minutes : s.block.sessionMinutes;
  function sessionOf(block, start, stop, session = null) {
    const muscles = block.muscles.filter(m => !block.riders.has(m)), fams = blockFamilies(block), x = { name: blockName(block), fams, muscles, ids: muscles.map(m => m.id), start, end: stop, session }, sets = {};
    for (const e of entriesOf(x)) sets[famOf(e)] = (sets[famOf(e)] || 0) + e.sets;
    x.sets = fams.map(f => sets[f] || (session ? 1 : 4)); return x;
  }
  /* What the week holds: until it is built, what the planner would place now. */
  function read() {
    const byDay = {}, meals = {}; let fit = null;
    if (step > 1) {
      for (const s of routine.sessions) byDay[s.day] = sessionOf(s.block, s.startHour, s.endHour(), s);
      if (food.mealsInWeek) for (const m of routine.plannedMeals) (meals[m.day] = meals[m.day] || []).push(m);
    } else if (routine.selection.size) {
      const plan = routine.weekPlan(routine.experience || DEFAULT_EXPERIENCE); fit = plan.fit; for (const p of plan.placements) byDay[p.day] = sessionOf(p.block, p.start, p.end);
    }
    W = { byDay, meals, fit };
    for (const q of S) {
      const x = q.x = byDay[q.d] || null; if (x) { if (q.sa < .02) { q.s0 = x.start; q.s1 = x.end; } q.fams = x.fams; q.sets = x.sets; }
      const key = HRS.key(routine, q.d); if (key !== q.key) { q.key = key; L.aim(q.wire, Array.from({ length: HN }, (_, k) => !isOff(q.d) && HRS.busy(routine, q.d, H0 + k) ? 1 : 0)); }
    }
  }
  const nameOf = id => MUSCLE_BY_ID.get(id).name, dayNames = l => nameList(l.map(d => NAME[d]));
  /* Whether the week looks as if it will hold everything: a prediction, so it says "looks" and "estimate". */
  function fitNote(fit) {
    if (!routine.selection.size) return { warn: true, bad: true, text: "Pick at least one muscle first." };
    if (!fit) return null;
    if (!routine.availableDays().length) return { warn: true, bad: true, text: "There is no day left to train: every day is off, or busy until an hour before bed. Give one hour back and a session can go there." };
    const h = min => Math.round(min / 6) / 10 + " h", names = ids => nameList(ids.map(nameOf)), before = why && fit.focusStuck.length ? [focusNote(fit)] : [], short = !!fit.heldBy, n = fit.room;
    if (short) {
      const help = why ? routine.dayThatHelps() : null;
      before.push(fit.heldBy === "recovery" ? "On your free days, " + n + (n === 1 ? " session leaves" : " sessions leave") + " every muscle a day between its own; " + fit.wanted + " would not." : "Only " + n + (n === 1 ? " day has" : " days have") + " a free hour that ends an hour before bed; you asked for " + fit.wanted + ".");
      if (help) before.push(help.off ? "Bringing " + NAME[help.day] + " back would make room for one more." : "A free hour on " + NAME[help.day] + " would make room for one more.");
    }
    if (fit.cutDays.length) before.push(dayNames(fit.cutDays) + (fit.cutDays.length === 1 ? " has" : " have") + " no longer gap than an hour, so " + (fit.cutDays.length === 1 ? "its session is" : "their sessions are") + " cut to fit it.");
    if (fit.unplaced.length) before.push(SPLITS[routine.split].label + " would leave " + names(fit.unplaced) + " without a day this week.");
    const lead = before.length ? before.join(" ") + " " : "";
    if (!fit.fits || !fit.meetsMinimums) return { warn: true, short, text: lead + "Even the usual minimum for every muscle looks like more than your sessions can hold (about " + h(fit.capacityMinutes) + " a week, estimate). " + (short ? "Free another day" : "Add a training day") + ", make sessions longer, or drop a muscle." };
    if (fit.trimmed.length) return { warn: true, short, text: lead + "Your sessions (about " + h(fit.capacityMinutes) + " a week, estimate) look too short for every target, so the plan lowers " + names(fit.trimmed) + ", never below their minimum." };
    return { warn: short || fit.unplaced.length > 0, short, text: lead + "Looks feasible (estimate): about " + h(fit.neededMinutes) + " of working sets in " + h(fit.capacityMinutes) + " of session time." };
  }
  /* From 60 on, Maintain holds more than Targets shows. */
  function olderNote() {
    const rows = routine.weeklyVolume().rows.filter(r => routine.heldOlder(r.muscle)); if (!rows.length) return "";
    const m = (rows.find(r => r.muscle.kind === "main") || rows[0]).muscle;
    return "From age " + configValue("olderMaintainAge") + ", holding muscle seems to take more: Maintain aims for about " + routine.plannedTarget(m) + " sets over two days here, not the " + weeklyTarget(m, "maintain") + " in Targets (estimate)." + (rows.some(r => r.times === 1) ? " One day may not be enough." : "");
  }

  /* Builds the week if there is none, or if something it was built from has changed. */
  const inputs = () => routine.inputsKey() + "|" + routine.mealsKey();
  function build() {
    if (routine.sessions.length && !dirty && builtFor === inputs()) return true;
    const r = routine.generate(), days = n => n + (n === 1 ? " day" : " days"); builtFor = inputs(); dirty = false;
    status = r.placed ? (r.reason === "days" ? "Planned " + days(r.placed) + " of training, every day you have free. Free up " + (r.requested - r.placed === 1 ? "another day" : r.requested - r.placed + " more days") + " to train " + days(r.requested) + "."
        : r.reason === "partial" ? "Planned " + days(r.placed) + " of the " + days(r.requested) + " you asked for. The rest were left out: on your free days, a muscle would have trained again without a day between." : "")
      : { "no-muscles": "Pick at least one muscle first.", "no-exercises": "None of your target muscles have exercises in the database yet, so there is nothing to schedule. Add a muscle such as Chest, Lats or Quads.",
          "no-blocks": routine.offDays.size === D.length ? "Every day is marked off. Turn a day back on and try again." : "No day has a free hour that ends an hour before bed. Give one back and try again." }[r.reason]
        || "Nothing could be placed without breaking a recovery window. Free up more hours, select more muscles, or shorten the session.";
    return r.placed > 0;
  }
  /* Why a session can't go to a day, or null. */
  function whyNot(s, d) {
    const b = d === s.day ? null : routine.moveBlocker(s, d);
    return !b ? null : b.kind === "off" ? "Day off" : b.kind === "taken" ? "Has a session" : b.kind === "no-room" ? "No free time" : b.muscle.name + " still recovering";
  }

  /* ------------------------------------ the lines --------------------------------- */
  let words4 = 0;                                                      // how far down the words over the strings come
  let small = 1;                                                       // how much smaller than usual the days' names are
  const EDGE = 31, each = () => (Scene.W - 50) / 7, slideAt = () => D.indexOf(dayOf());
  /* Where the seven stand when one of them is read: they part round it, more on the side its meals are named, and the other gaps give that room up between them. The first and the last stay where they are. */
  const PART = D.map((_, f) => { const gaps = D.slice(1).map((_, j) => j === f ? A.PART[1] : j === f - 1 ? A.PART[0] : 0), all = gaps.reduce((a, b) => a + b), rest = gaps.filter(g => !g).length; let x = 0; return [0, ...gaps.map(g => x += g || -all / rest)]; });
  function place(q) {
    const w = Scene.W, h = Scene.H, k = w / 390, z = v.zoom, push = S.reduce((sum, f) => sum + f.fw * PART[f.i][q.i], 0);
    let x = lerp(-12 * k + (q.i - t) * w * A.APART, EDGE + each() * q.i + push * k, z);
    if (v.part > .001) { const at = slideAt() >= 0 ? slideAt() : q.i; x = lerp(x, q.i < at ? x - w : q.i > at ? x + w : -70, v.part); }
    Object.assign(q, { gx: x, y0: lerp(Math.max(A.TOP * h, 152), v.top, z) + v.down, y1: lerp(A.FOOT * h, h - 36, z) + v.down, amp: lerp(A.SWELL, A.STRING + 12 * q.fw, z) * k * (1 - .6 * q.off), k, size: lerp(A.NAME, (step < 2 ? 19 : 22) * small, z) * k });
  }
  const xAt = (q, u) => q.gx + q.amp * L.rise(u) * (1 - A.PRESS * L.down(q.wire, u)), yAt = (q, u) => q.y0 + u * (q.y1 - q.y0);
  /* The line's points, and a quieter path beside it for its words: never over the line, and slow in its bends. */
  function shape(q) {
    const { px, nx, ny, ns } = q, r = Math.round(1.1 / HN * N), far = Math.round(lerp(2.5, 1.2, v.zoom) / HN * N), lo = shape.lo = shape.lo || new Float32Array(N + 1);
    for (let j = 0; j <= N; j++) px[j] = xAt(q, j / N);
    for (let j = 0; j <= N; j++) { let m = 1e9; for (let i = Math.max(0, j - r); i <= Math.min(N, j + r); i++) m = Math.min(m, px[i]); lo[j] = m; }
    for (let j = 0; j <= N; j++) { let sum = 0, n = 0; for (let i = Math.max(0, j - far); i <= Math.min(N, j + far); i++) { sum += lo[i]; n++; } nx[j] = Math.min(sum / n, px[j]); ny[j] = yAt(q, j / N); ns[j] = j ? ns[j - 1] + Math.hypot(nx[j] - nx[j - 1], ny[j] - ny[j - 1]) : 0; }
  }
  function along(q, s) { const { nx, ny, ns } = q; let a = 0, b = N; if (s <= 0) return [nx[0], ny[0] + s]; if (s >= ns[N]) return [nx[N], ny[N] + s - ns[N]]; while (b - a > 1) { const m = (a + b) >> 1; ns[m] <= s ? a = m : b = m; } const f = (s - ns[a]) / (ns[b] - ns[a] || 1); return [lerp(nx[a], nx[b], f), lerp(ny[a], ny[b], f)]; }
  const widthOf = (str, font, size) => measure(str, font).reduce((a, b) => a + b, 0) * size;
  /* Words down the inside of a line, their heads toward it; `s` is how far along it they start. They stand on a path of their own beside the line's, so a bend never squeezes them. */
  function verse(q, str, s, size, col, a, font = "500 % ") {
    if (a < .01) return; const ad = measure(str, font), off = 5 + size * .1 + size * .63, dpr = Scene.dpr;
    Scene.pen(cb, font, col); cb.globalAlpha = a;
    [...str].forEach((ch, i) => {
      const w = ad[i] * size; s += w; if (ch === " ") return;
      const [x, y] = along(q, s - w / 2), [x0, y0] = along(q, s - w), [x1, y1] = along(q, s), m = Math.hypot(x1 - x0, y1 - y0) || 1, tx = (x1 - x0) / m, ty = (y1 - y0) / m, g = size / 100 * dpr;
      Scene.ink(cb, ch, 0, tx * g, ty * g, -ty * g, tx * g, dpr * (x - off), dpr * y);
    });
    cb.setTransform(dpr, 0, 0, dpr, 0, 0); cb.globalAlpha = 1;
  }
  /* The part of the line under the thumb is thicker. */
  const thumb = { a: 12, b: 12, on: 0 }, near1 = h => { const d = h < thumb.a ? thumb.a - h : h > thumb.b ? h - thumb.b : 0; return thumb.on * Math.exp(-d * d / .3); };
  function string(q, al) {
    const z = v.zoom, n = Math.round(lerp(220, 84, z)), w = lerp(1.35, .8, z) + .55 * q.fw * z, A1 = [], B1 = [];
    for (let j = 0; j <= n; j++) { const u = j / n, e = .5 / n, x = xAt(q, u), y = yAt(q, u), dx = xAt(q, Math.min(1, u + e)) - xAt(q, Math.max(0, u - e)), dy = (q.y1 - q.y0) * 2 * e, m = Math.hypot(dx, dy), r = w + (z < .5 && q.i === sel ? 2.2 * near1(H0 + u * HN) : 0); A1.push({ x: x + dy / m * r, y: y - dx / m * r }); B1.push({ x: x - dy / m * r, y: y + dx / m * r }); }
    poly(cb, [...A1, ...B1.reverse()], rgb(mixc(INK, FAINT, clamp(q.off + (z > .5 && !q.x ? .5 : 0), 0, 1))), al);
  }
  /* A session is a muscle on its day's line: a strand a family, as wide as its sets, fullest at its hour and drawn in to the line at both ends. */
  const wideOf = q => lerp(A.BELLY[0], clamp(q.sets.reduce((a, b) => a + b, 0) * A.BELLY[3], A.BELLY[1], A.BELLY[2]), v.zoom) * (1 + .22 * q.fw) * q.k;
  const bell = (q, h) => Math.pow(Math.max(0, Math.cos(Math.PI * (h - (q.s0 + q.s1) / 2) / (q.s1 - q.s0 + 2.04))), 1.45);
  function strand(q, al) {
    if (q.sa < .02 || !q.fams.length) return;
    const M = 34, all = q.sets.reduce((a, b) => a + b, 0), wide = wideOf(q) * q.sa, gap = 1.6, c = carry && carry.i === q.i ? carry : null, dx = c ? c.x - c.x0 : 0, dy = c ? c.y - c.y0 : 0;
    const pts = Array.from({ length: M + 1 }, (_, i) => { const h = lerp(q.s0 - 1.02, q.s1 + 1.02, i / M), u = (h - H0) / HN, e = .034, tx = xAt(q, u + e) - xAt(q, u - e), ty = (q.y1 - q.y0) * 2 * e, m = Math.hypot(tx, ty); return [xAt(q, u) + dx, yAt(q, u) + dy, ty / m, -tx / m, bell(q, h)]; });
    let o = 1.4;
    q.fams.forEach((f, j) => {
      const w = (wide - gap * (q.fams.length - 1)) * q.sets[j] / all, A1 = [], B1 = [];
      for (const [x, y, nx, ny, b] of pts) { A1.push({ x: x + nx * o * b, y: y + ny * o * b }); B1.push({ x: x + nx * (o + w) * b, y: y + ny * (o + w) * b }); }
      poly(cb, [...A1, ...B1.reverse()], rgb(COLOUR[f].on), al * clamp(q.sa * 2, 0, 1)); o += w + gap;
    });
  }
  function lines() {
    const z = v.zoom, hurt = carry ? .34 : 1, shown = (1 - v.part) * (fold ? clamp(fold.t * 4 - 3.4, 0, 1) : 1); if (shown < .01) return;
    for (const q of S) {
      if (q.gx < -Scene.W * .9 || q.gx > Scene.W + 20) continue;
      shape(q); const al = shown * (carry && carry.no[q.i] && q.i !== carry.i ? hurt : 1), x = q.x;
      string(q, al);
      if (z > .6) for (const m of W.meals[q.d] || []) { const u = U(m.hour + .5); cb.globalAlpha = al * clamp(z * 5 - 4, 0, 1) * .8; cb.fillStyle = rgb(FAINT); cb.beginPath(); cb.arc(xAt(q, u), yAt(q, u), 2.7, 0, 7); cb.fill(); cb.globalAlpha = 1; }
      strand(q, al);
      const name = NAME[q.d], font = "500 % ", total = widthOf(name, font, q.size), from = lerp(q.ns[N] * .53 - total / 2, q.from ?? 9, z), col = mixc(INK, FAINT, q.off * .8 + (z > .5 && !x ? .55 : 0));
      verse(q, name, from, q.size, col, al * (fold ? clamp(fold.t * 5 - 4, 0, 1) : 1), font);
      if (x && q.say > .01) verse(q, x.name, from + total + q.size * .42, q.size, COLOUR[x.fams[0]].trace, al * q.say, "italic 500 % ");
      if (q.told > .02 && z > .6) for (const m of W.meals[q.d] || []) beside(q, m.name, m.hour + .5, 16, SOFT, al * q.told);
    }
  }
  /* A meal's name on the outside of the day that is read, from its dot on; if the day's muscle is in the way, up to the dot or past the muscle, whichever is nearer. */
  function beside(q, str, h, size, col, a) {
    const dpr = Scene.dpr, ad = measure(str, "italic 500 % "), long = ad.reduce((a, b) => a + b) * size, m = q.x ? [yAt(q, U(q.x.start - .85)), yAt(q, U(q.x.end + .85))] : [1e4, 1e4], at = yAt(q, U(h)), up = Math.min(at - 7, m[0] - 3), dn = Math.max(at + 7, m[1] + 3); let y = at + 7; if (y + long > m[0] && y < m[1]) y = up - long > q.y0 - 8 && at - up <= dn - at ? up - long : dn; Scene.pen(cb, "italic 500 % ", col); cb.globalAlpha = a;
    [...str].forEach((ch, i) => { const w = ad[i] * size, u = (y + w / 2 - q.y0) / (q.y1 - q.y0), e = .012, tx = xAt(q, u + e) - xAt(q, u - e), ty = (q.y1 - q.y0) * 2 * e, m = Math.hypot(tx, ty), c = tx / m, s = ty / m, g = size / 100 * dpr; y += w * s; if (ch !== " ") Scene.ink(cb, ch, 0, c * g, s * g, -s * g, c * g, dpr * (xAt(q, u) + s * 6), dpr * (yAt(q, u) - c * 6)); });
    cb.setTransform(dpr, 0, 0, dpr, 0, 0); cb.globalAlpha = 1;
  }

  /* ----------------------------------- a training day ------------------------------ */
  /* The day's muscles stand level with the stripes, as near as they need; seen from behind when most of its sets are there. */
  const from = () => Math.max(words4 + 16, Scene.H * .33), foot = () => Scene.H - 24;
  function behind(x) { const es = entriesOf(x), all = es.length ? es.map(e => [e.muscleId, e.sets]) : x.ids.map(id => [id, 1]), sum = l => l.reduce((a, [, n]) => a + n, 0); return sum(all.filter(([id]) => BEHIND.has(id))) * 2 > sum(all); }
  function shot() {
    const x = W.byDay[dayOf()]; if (!x) return null;
    const es = entriesOf(x), all = es.reduce((a, e) => a + e.sets, 0) || 1, up = es.map(e => MUSCLE[e.muscleId][1]), mean = es.reduce((a, e) => a + MUSCLE[e.muscleId][1] * e.sets, 0) / all, near = clamp(330 / (Math.max(...up) - Math.min(...up) + 34), ...A.NEAR) * Math.min(Scene.H / 844, Scene.W / 390), f = focalOf(Scene.H, 50), side = (step % 2 ? 1 : -1);
    return { az: (behind(x) ? 180 : 0) + side * 15, e: mean > 105 ? 13 : mean < 80 ? -8 : 3, ty: mean, d: f / near, cx: Scene.W * A.CX, cy: (from() + foot()) / 2, f, near };
  }
  /* Where the marble begins, at a height of the screen. */
  const marbleAt = (y, c = shot()) => { const up = c ? c.ty - (y - c.cy) / c.near : 1e3; return up > 160 ? Scene.W : c.cx - reach(up) * c.near * 1.07; };
  /* The stripes, head to foot so that none crosses another: where each is named, and where it meets its muscle. */
  function stripes(x) {
    const es = entriesOf(x), all = es.reduce((a, e) => a + e.sets, 0) || 1, top = from(), gap = 4, per = Math.min(52, (foot() - top - gap * (es.length - 1)) / all);
    const out = es.map((e, nth) => { const [c, up, side] = MUSCLE[e.muscleId], p = P(0, up, 0), k = Math.abs(P(0, up + 1, 0).y - p.y); return { e, nth, up, c: hex(c), h: e.sets * per, toX: p.x - side * k, mid: p.y }; }).sort((a, b) => b.up - a.up || a.nth - b.nth);
    let y = top; const groups = [];
    for (const s of out) { s.y = y; y += s.h + gap; s.toH = clamp(s.h * .3, 9, 34); const g = groups[groups.length - 1]; if (g && g.up === s.up) { g.list.push(s); g.h += s.toH + 2; } else groups.push({ up: s.up, list: [s], h: s.toH, mid: s.mid }); }
    for (let n = 0; n < 12; n++) for (let i = 1; i < groups.length; i++) { const a = groups[i - 1], b = groups[i], over = (a.h + b.h) / 2 + 5 - (b.mid - a.mid); if (over > 0) { a.mid -= over / 2; b.mid += over / 2; } }
    for (const g of groups) { let at = g.mid - g.h / 2; for (const s of g.list) { s.toY = at; at += s.toH + 2; } }
    return out;
  }
  const bend = k => { k = clamp(k, 0, 1); return k * k * k * (k * (6 * k - 15) + 10); };
  let runs = [], left = null, flow = {};                              // the day's stripes; those of the day before, running back out; the names being swapped
  function drawStripes() {
    if (left) for (const s of left.runs) ribbon(s, lerp(-8, s.was, left.k * left.k));
    const x = W.byDay[dayOf()]; if (!x || v.grow <= 0) return void (runs = []);
    const x1 = Scene.W * A.BEND, c = shot(); runs = stripes(x); const n = runs.length, x2 = lerp(x1, Math.min(...runs.map(s => s.toX)), 1.12), k = X => bend((X - x1) / (x2 - x1));      // all bend over the same stretch, so that none crosses its neighbour
    runs.forEach((s, i) => {
      const g = clamp(v.grow * (1 + n * .1) - i * .1, 0, 1); s.stop = lerp(-6, s.toX, 1 - Math.pow(1 - g, 3));
      s.cy = X => lerp(s.y + s.h / 2, s.toY + s.toH / 2, k(X)) + v.down; s.th = X => lerp(s.h, s.toH, k(X));
      /* Its words end where the marble begins, or where it climbs too steeply to carry them. */
      s.room = Math.min(marbleAt(s.y, c), marbleAt(s.y + s.h / 2, c), marbleAt(s.y + s.h, c)); let level = x1; while (level < s.room && Math.abs(s.cy(level + 2) - s.cy(level - 2)) < 4 * A.TILT) level += 3; s.room = Math.min(s.room, level);
      ribbon(s, s.stop, flow[s.nth]);
    });
  }
  function ribbon(s, stop, fl) {
    s.shape = null; if (stop < -4 || !s.cy) return; const top = [], bot = [];
    for (let X = -6; ; X = Math.min(stop, X + 5)) { const y = s.cy(X), h = s.th(X) / 2; top.push({ x: X, y: y - h }); bot.push({ x: X, y: y + h }); if (X >= stop) break; }
    s.shape = [...top, ...bot.reverse()]; poly(cb, s.shape, rgb(s.c)); if (spot === s.nth && step > 2) poly(cb, top.map(p => ({ x: p.x, y: p.y + 3 })).concat(top.map(p => ({ x: p.x, y: p.y + 6 })).reverse()), rgb(LIGHT));      // it has the keyboard's focus
    cb.save(); cb.beginPath(); s.shape.forEach((p, j) => j ? cb.lineTo(p.x, p.y) : cb.moveTo(p.x, p.y)); cb.closePath(); cb.clip();
    if (fl) pour(s, fl.was, fl.dir * (fl.k - 1), fl.k); pour(s, s.e, fl ? fl.dir * fl.k : 0, 1); cb.restore();
  }
  /* An exercise's name runs along its stripe and into the muscle, smaller as the stripe is; under it, its place, its sets and its reps. */
  function pour(s, e, off, a) {
    const name = e.exercise.name, under = (["1st", "2nd", "3rd"][s.nth] || s.nth + 1 + "th") + ",  " + e.sets + " × " + e.reps, f = "italic 600 % ", wide = Math.max(90, s.room - 20 - 10), slide = off * Scene.W * .8;
    /* On one line or two, whichever lets it be larger; on three if it would still be small. */
    const [o1, o2, o3] = [1, 2, 3].map(n => { const cut = splitName(name, n), small = clamp(s.h * .17, 14, 20); return { cut, small, size: Math.min(42, (s.h - 8 - small * 1.05) / cut.length / .96, ...cut.map(c => wide / widthOf(c, f, 1))) }; }), two = o2.size > o1.size ? o2 : o1, fit = two.size < 27 && o3.size > two.size * 1.15 ? o3 : two;
    /* On a thin stripe the sets follow the name, on its line. */
    const f2 = "italic 500 % ", line1 = Math.min(s.h * .6, 24, (wide - 9 - widthOf(under, f2, 14)) / widthOf(name, f, 1)), line0 = Math.min(s.h * .6, 24, wide / widthOf(name, f, 1));
    if (fit.size < 15) {
      const pair = splitName(name, 2), long = pair.map(c => widthOf(c, f, 1)), line2 = pair.length > 1 ? Math.min(21, (s.h - 7) / 1.86, wide / Math.max(...long)) : 0, all = widthOf(under, f2, 14);
      if (line1 > 14 || line2 < line0 + 1) { const z = line1 > 14 ? line1 : line0; letters(s, name, f, z, z * .27, slide, a); if (line1 > 14) letters(s, under, f2, 14, z * .27, slide + widthOf(name, f, z) + 9, a * .94); return; }
      /* Or the name on two, and the sets after the shorter of them. */
      const at = long[0] <= long[1] ? 0 : 1; pair.forEach((c, i) => letters(s, c, f, line2, line2 * (i ? .7 : -.19), slide, a)); if (long[at] * line2 + 9 + all < wide + 34) letters(s, under, f2, 14, line2 * (at ? .7 : -.19), slide + long[at] * line2 + 9, a * .94); return;
    }
    const { cut, size, small } = fit, step = size * .9, tall = step * cut.length + small * 1.02; let y = -tall / 2 + size * .7;
    for (const c of cut) { letters(s, c, f, size, y, slide, a); y += step; } letters(s, under, "italic 500 % ", small, y - step + small * 1.08 + size * .12, slide, a * .94);
  }
  /* A name on so many lines, or as many as it has words, their longest as short as it can be. */
  const splits = new Map();
  function splitName(name, n) {
    const key = n + name, words = name.split(" "); if (splits.has(key)) return splits.get(key); let best = null;
    const cut = (from, left, l) => { if (left === 1) { l = [...l, words.slice(from).join(" ")]; const m = Math.max(...l.map(s => s.length)); if (!best || m < best.m) best = { m, l }; return; } for (let i = from + 1; i <= words.length - left + 1; i++) cut(i, left - 1, [...l, words.slice(from, i).join(" ")]); };
    cut(0, Math.min(n, words.length), []); splits.set(key, best.l); return best.l;
  }
  function letters(s, str, font, size, dy, slide, a) {
    const ad = measure(str, font), dpr = Scene.dpr; let x = 20 + slide; Scene.pen(cb, font, LIGHT); cb.globalAlpha = a;
    [...str].forEach((ch, i) => {
      const k = Math.max(.4, s.th(x) / s.h), z = size * lerp(1, k, .62), w = ad[i] * z, X = x + w / 2; x += w; if (ch === " " || X < -30 || X > s.stop + 20) return;
      const q = s.cy(X + 1) - s.cy(X - 1), m = Math.hypot(2, q), tx = 2 / m, ty = q / m, g = z / 100 * dpr, o = dy * k;
      Scene.ink(cb, ch, 0, tx * g, ty * g, -ty * g, tx * g, dpr * (X - ty * o), dpr * (s.cy(X) + tx * o));
    });
    cb.setTransform(dpr, 0, 0, dpr, 0, 0); cb.globalAlpha = 1;
  }

  /* ----------------------------------- each frame ---------------------------------- */
  function frame(dt) {
    clock += dt; since += dt; const h = Scene.H, big = step === 0;
    spring(v, "zoom", big ? 0 : 1, 5.4, dt); spring(v, "part", step > 2 ? 1 : 0, 5, dt); spring(v, "down", Scene.paged ? h * 1.1 : 0, 5.4, dt);
    spring(v, "top", Math.max(words4 + 24, h * (step < 0 ? .42 : step === 1 ? .4 : .3)), 6, dt);
    if (fold || left || step > 2 && v.grow < 1) Scene.stir();
    v.grow = step < 3 ? 0 : reduce ? 1 : since > .22 ? Math.min(1, v.grow + dt / .95) : v.grow; if (left && (left.k -= dt / .24) <= 0) left = null;
    for (const k in flow) { flow[k].k = near(flow[k].k, 0, 9, dt); if (flow[k].k < .004) delete flow[k]; }
    if (!(D0 && D0.slide)) t = near(t, sel, 10, dt);
    const g = D0 && D0.range || spot !== null && step === 0 && [spot, spot + 1]; thumb.on = near(thumb.on, g ? 1 : 0, 14, dt); if (g) { if (thumb.on < .1) { thumb.a = g[0]; thumb.b = g[1]; } thumb.a = near(thumb.a, g[0], 26, dt); thumb.b = near(thumb.b, g[1], 26, dt); }
    for (const q of S) {
      const x = q.x, hot = step === 2 && (carry ? carry.to === q.i : front === q.i);
      q.fw = near(q.fw, hot ? 1 : 0, 11, dt); q.told = near(q.told || 0, hot && !(carry && carry.moved) ? 1 : 0, 11, dt); q.off = near(q.off, isOff(q.d) ? 1 : 0, 8, dt); q.sa = near(q.sa, x ? 1 : 0, 10, dt); q.say = near(q.say || 0, step === 2 && since > .55 ? 1 : 0, 5, dt);
      if (x) { spring(q, "s0", x.start, 10, dt); spring(q, "s1", x.end, 10, dt); }
      if (reduce) { q.wire.w.set(q.wire.to); q.wire.v.fill(0); }
      else if (big && q.i === sel && thumb.on > .01) { const to = Float32Array.from(q.wire.to, (a, j) => a + .13 * (D0 && D0.free ? -1 : 1) * near1(H0 + j / L.N * HN)); L.step(q.wire, to, dt * 1000); }
      else L.step(q.wire, q.wire.to, dt * 1000);
      if (q.wire.w.some((a, j) => Math.abs(a - q.wire.to[j]) > .002) || q.wire.v.some(a => Math.abs(a) > .02)) Scene.stir();
      place(q);
    }
    /* A day's name starts at the top, or under the muscle of the day before if that is where it would stand. Where it fits neither way, on a short screen, all the names are set smaller. */
    let need = 1;
    for (const q of S) {
      const p = S[q.i - 1], x = p && p.x, len = widthOf(NAME[q.d] + (q.x && step === 2 ? " " + q.x.name : ""), "500 % ", q.size) / small, over = x ? (yAt(p, U(x.start - .9)) - q.y0 - 12) / len : 9, under = x ? (q.y1 - yAt(p, U(x.end + .9)) - 12) / len : 0, top = over >= 1 || under < 1 && over >= under;
      if (step !== 0) need = Math.min(need, Math.max(over, under)); q.from = near(q.from ?? 9, top ? 9 : yAt(p, U(x.end + .9)) - q.y0 + 8, 9, dt);
    }
    small = near(small, clamp(need, .7, 1), 9, dt);
    if (fold) { fold.t = clamp(fold.t + (fold.back ? -1 : 1) * dt / 1.15, 0, 1); if (fold.t === 1) fold = null; else if (!fold.t && fold.back) return over(); }
    const aim = fold && fold.back ? { ...fold.back } : shot() || away(); if (!cam) cam = { ...aim }; aim.cy += v.down; for (const k of ["az", "e", "ty", "d", "cx", "cy", "f"]) spring(cam, k, aim[k], step > 2 ? 4.8 : 5.6, dt);
    Scene.look(cam); stand(); Scene.draw(paint);
  }
  /* On the first steps the marble is out of the room: it sinks as Nutrition ends, and leaves a day by the side. */
  let gone = "cy";
  const away = () => ({ ...(cam || Scene.eye({ az: 20, up: 120, off: 420, e: 6, x: .8, y: .6, fov: 50 })), [gone]: gone === "cx" ? Scene.W * 1.9 : Scene.H * 2.1 });
  function paint() { Scene.clear(); if (step > 2 || fold && fold.back) Scene.shadow(1); if (fold) folding(); lines(); drawStripes(); }

  /* Nutrition's rainbow turns on its side and comes apart: each arch thins out into a day's line, the first and the last at the week's ends. */
  function folding() {
    const e = ease(clamp(fold.t / .74, 0, 1)), M = 64, into = ease(clamp((fold.t - .62) / .34, 0, 1)), mean = a => [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length];
    const goalOf = q => Array.from({ length: M + 1 }, (_, i) => [lerp(q.gx + q.amp * L.rise(i / M), xAt(q, i / M), into), yAt(q, i / M)]);
    const th = Math.PI / 2, rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    fold.arcs.forEach((arc, n) => {
      const q = S[Math.round(n * 6 / Math.max(1, fold.arcs.length - 1))]; place(q); const goal = goalOf(q), c1 = mean(goal);
      const late = clamp(e * 1.12 - n * .05, 0, 1), c0 = mean(arc.pts), pts = arc.pts.map((p, i) => { const g = goal[Math.round(i / (arc.pts.length - 1) * M)], a = rot(p[0] - c0[0], p[1] - c0[1], th * late), b = rot(g[0] - c1[0], g[1] - c1[1], th * (late - 1)); return { x: lerp(c0[0], c1[0], late) + lerp(a[0], b[0], late), y: lerp(c0[1], c1[1], late) + lerp(a[1], b[1], late), w: lerp(p[2], 1.7, late) }; });
      const A1 = [], B1 = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], m = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / m * p.w / 2, ny = (b.x - a.x) / m * p.w / 2; A1.push({ x: p.x + nx, y: p.y + ny }); B1.push({ x: p.x - nx, y: p.y - ny }); });
      poly(cb, [...A1, ...B1.reverse()], rgb(mixc(arc.col, mixc(INK, FAINT, q.x ? 0 : .5), clamp(late * 1.5 - .5, 0, 1))));
    });
  }

  /* -------------------------------------- words ------------------------------------ */
  /* The hours down the line: every third, and the ones a busy stretch starts and ends on. */
  const hoursEl = document.createElement("div"); hoursEl.className = "wl-hrs"; hoursEl.ariaHidden = "true"; hoursEl.innerHTML = Array.from({ length: HN + 1 }, (_, i) => "<span>" + HH(H0 + i) + "</span>").join(""); Scene.el.appendChild(hoursEl);
  const ticks = document.createElement("div"); ticks.className = "fx-ticks wl-ticks"; ticks.style.opacity = 0; ticks.innerHTML = "<span>" + D.map(() => "<i></i>").join("") + "</span>"; Scene.el.appendChild(ticks);

  /* The day after the one in view stands at the edge, pale and cut off by it: there is more that way. */
  const nextDays = D.map((d, i) => { const el = document.createElement("div"); el.className = "wl-tom"; el.ariaHidden = "true"; el.textContent = NAME[d]; el.hidden = !i; Scene.el.appendChild(el); return el; });
  const across = document.createElement("p"); across.className = "rm-across wl-across"; across.ariaHidden = "true"; across.textContent = "Swipe across"; Scene.el.appendChild(across); let tomIn = 0;
  function tomorrow(on) {
    tomIn = near(tomIn, on ? 1 : 0, on ? 7 : 14, 1 / 60); nextDays.forEach((el, i) => { const d = i - t, a = tomIn * clamp(1.25 - Math.abs(d - 1) * 1.7, 0, 1); el.style.visibility = a < .01 ? "hidden" : ""; el.style.opacity = (a * .24).toFixed(3); el.style.transform = "translateX(" + ((d - 1) * Scene.W * .8).toFixed(1) + "px)"; });
    across.a = near(across.a || 0, on && !used.day && sel < 6 ? 1 : 0, 8, 1 / 60); across.style.opacity = across.a.toFixed(3);
  }
  /* Where the words about a day's hours stand: beside the middle of the hours they are about, or a little up or down from it where the line, as it will be, leaves them more room. */
  const seats = new Map();
  function seat(el, q, u, c = Scene.card) {
    const y0 = Math.max(A.TOP * Scene.H, 152), long = A.FOOT * Scene.H - y0, key = [q.i, q.key, Scene.W, Scene.H, u.toFixed(3), el.textContent].join("|"); const had = seats.get(key); if (had) { if (el.seat !== had) { el.seat = had; el.style.width = had.w.toFixed(0) + "px"; } return had; }      // where the line will stand, not where it is on its way there
    const tall = new Map(), highOf = w => { if (!tall.has(w)) { el.style.width = w + "px"; tall.set(w, el.offsetHeight); } return tall.get(w); };
    const wire = { w: q.wire.to }, x = p => q.k * (-12 + A.SWELL * (isOff(q.d) ? .4 : 1) * L.rise(p) * (1 - A.PRESS * L.down(wire, p))), on = q.x ? [q.x.start - 1, q.x.end + .9].map(h => y0 + U(h) * long) : [-1, -1], head = c.querySelector(".wl-ask"), over = head.offsetTop + head.offsetHeight + 4, foot = Scene.H * .82; let best = null;
    for (let n = 0; n < 17; n++) {
      const off = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 15, y = y0 + u * long + off; let at = x(clamp((y - y0) / long, 0, 1)) + 24, w = 0, half = 0;
      for (let k = 0; k < 2; k++) { w = Math.max(118, Scene.W - 16 - at); half = highOf(w.toFixed(0)) / 2; at = Math.max(...[-1, -.5, 0, .5, 1].map(k => x(clamp((y + k * half - y0) / long, 0, 1)) + (k ? 15 : 24))); }
      const cost = half * 2 + Math.abs(off) * .45 + Math.max(0, over - y + half, y + half - foot) * 9 + Math.max(0, Math.min(y + half, on[1]) - Math.max(y - half, on[0])) * 9 + Math.max(0, at + w - Scene.W + 8) * 9; if (!best || cost < best.cost - .5) best = { key, cost, x: at, y, w };
    }
    if (seats.size > 60) seats.clear(); seats.set(key, best); el.style.width = best.w.toFixed(0) + "px"; return el.seat = best;
  }
  /* The hour those words are about: the middle of the longest busy stretch, or one that is free of the session. */
  const hourOf = (runs, x) => { const long = runs.slice().sort((a, b) => b[1] - b[0] - a[1] + a[0])[0]; return long ? (long[0] + long[1]) / 2 : x && (x.start + x.end) / 2 > 14.4 ? 11.4 : 17.4; };
  const tags = Array.from({ length: HN + 1 }, () => ({ a: 0, s: 0 }));
  /* Puts the words that belong to the big line where it is. */
  function stand() {
    const q = S[sel], on = step === 0 && !fold && since > .5 && v.zoom < .3, off = isOff(q.d), runs = off ? [] : HRS.runs(routine, q.d), ends = new Set(runs.flat()), x = q.x, moved = Math.abs(t - sel), dim = clamp(1 - moved * 2.4, 0, 1);
    tomorrow(on && !Scene.paged);
    /* An hour gives way to the words: they say when the longest stretch starts and ends. */
    const said = step === 0 && Scene.card && Scene.card.querySelector(".wl-busy"), top = said && said.pos ? said.pos.y - said.offsetHeight / 2 : 1e4, foot = said && said.pos ? top + said.offsetHeight : 0;
    [...hoursEl.children].forEach((el, i) => {
      const h = H0 + i, g = tags[i], end = ends.has(h), close = [...ends].some(e => e !== h && Math.abs(e - h) < 2), inside = runs.some(([a, b]) => h > a && h < b), under = x && h > x.start - .8 && h < x.end + .8, y = yAt(q, U(h));
      g.a = near(g.a, on && !off && !(under && !end) && !(y > top - 9 && y < foot + 7) && (end || h % 3 === 0 && !close && !inside) ? 1 : 0, 11, 1 / 60); g.s = near(g.s, end ? 1 : 0, 11, 1 / 60);
      const o = g.a * dim; el.style.opacity = o.toFixed(3); if (o < .01) return; const X = Math.max(xAt(q, U(h - .6)), xAt(q, U(h)), xAt(q, U(h + .6)));
      el.style.transform = "translate(" + (X + 11).toFixed(1) + "px," + (yAt(q, U(h)) - 11).toFixed(1) + "px)"; el.style.fontWeight = g.s > .5 ? 600 : 500; el.style.color = g.s > .5 ? "var(--ink)" : "";
    });
    ticks.style.opacity = (ticks.a = near(ticks.a || 0, on && !Scene.paged ? 1 : 0, 9, 1 / 60)).toFixed(3); [...ticks.firstChild.children].forEach((i, j) => i.classList.toggle("cur", j === Math.round(clamp(t, 0, 6))));
    const c = Scene.card, busy = c && step === 0 && c.querySelector(".wl-busy"); if (!busy) return;
    const s = seat(busy, q, U(hourOf(runs, x))), b = busy.pos = busy.pos || { x: s.x - 24, y: s.y };
    spring(b, "x", s.x, 13, 1 / 60); spring(b, "y", s.y, 13, 1 / 60);
    busy.style.transform = "translate(" + (b.x + (sel - t) * Scene.W * A.APART * (moved < .5 ? 1 : 0)).toFixed(1) + "px," + (b.y - busy.offsetHeight / 2).toFixed(1) + "px)"; busy.style.opacity = dim;
    const tr = c.querySelector(".wl-train"); tr.style.opacity = (dim * q.sa * (x ? 1 : 0)).toFixed(3); if (x) { const m = U((q.s0 + q.s1) / 2); tr.style.width = (Scene.W - xAt(q, m) - wideOf(q) - 23).toFixed(0) + "px"; tr.style.transform = "translate(" + (xAt(q, m) + wideOf(q) + 13).toFixed(1) + "px," + (yAt(q, m) - tr.offsetHeight / 2).toFixed(1) + "px)"; }
  }
  const differ = (d, days) => days.some(o => HRS.key(routine, o) !== HRS.key(routine, d));
  function actsHtml() {
    const d = D[sel], n = NAME[d], off = isOff(d), kin = HRS.kin(d);
    if (!off && !HRS.runs(routine, d).length) return "<span>Press the line in over " + (D.every(o => !HRS.key(routine, o)) ? "your" : n + "’s") + " busy hours, or " + act("off", "take " + n + " off") + ".</span>";
    return [differ(d, kin) && act("kin", kin.length > 2 ? "Same every weekday" : "Same all weekend"), !off && differ(d, D) && act("all", "Same every day"), act("off", (off ? "Bring " : "Take ") + n + (off ? " back" : " off"))].filter(Boolean).map(a => "<span>" + a + "</span>").join("");
  }
  const fresh = () => D.every(o => !HRS.key(routine, o));
  const undoHtml = () => (past.length ? act("undo", "Undo") : "") + (fresh() ? "" : act("clear", "Start over"));
  const hoursHtml = () => '<h1 class="rm-t wl-ask" data-fit="60">When are you <em>busy?</em></h1><p class="wl-undo"></p><div class="wl-busy"><p class="wl-say"></p><p class="wl-acts"></p></div><p class="wl-train"><b></b><i></i></p>';
  const daysHtml = () => '<div class="rm-flow wl-terms wl-often"><p class="rm-ask" data-fit="46">How often do you <em>train?</em></p><h1>' + dial("days", wordsOf("days"), 46) + '</h1><p class="wl-aweek"></p></div>';
  const termsHtml = () => '<div class="rm-flow wl-terms"><p><span>Training ' + dial("days", wordsOf("days"), 46) + ",</span></p><h1>" + dial("len", wordsOf("len"), 60) + "</h1><p><span>each, " + dial("win", wordsOf("win"), 60) + ",</span><span>" + dial("split", wordsOf("split"), 60) + ".</span><span>I’ve trained " + dial("exp", wordsOf("exp"), 60) + ",</span><span>in bed by " + dial("bed", wordsOf("bed"), 40) + '.</span></p><p class="nu-small"></p></div>';
  function fitSay() {
    if (status) return esc(status); const f = fitNote(W.fit); if (!f) return ""; if (f.bad) return esc(f.text);
    return (why ? esc(f.text) : f.short ? "Room for " + W.fit.room + " of your " + W.fit.wanted + " days (estimate)." : W.fit.focusStuck.length ? esc(focusNote(W.fit, false)) : f.warn ? "Not everything fits yet (estimate)." : "It all fits (estimate).") + " " + act("why", why ? "Less" : "Why") +
      (food.mealsInWeek && food.heldByBed ? " Your last meal moves to " + HH(food.latestMeal) + ", an hour before bed." : "");
  }
  /* The number of days fills the line, and is heavier the more there are; so does how long each is. */
  function fitDays(c = Scene.card) { const b = c && c.querySelector(".wl-terms h1 .rm-a"); if (!b) return; b.style.fontWeight = step < 0 ? 340 + 52 * routine.sessionsPerWeek : 220 + 4 * routine.sessionMinutes; b.style.fontSize = "100px"; b.style.fontSize = Math.min(104, 100 * (Scene.W - 40) / b.offsetWidth).toFixed(1) + "px"; }
  const weekHtml = () => '<div class="rm-flow"><h1 class="rm-t wl-title" data-fit="64"></h1><p class="nu-small wl-sum"></p></div>';
  function weekSay() {
    const g = routine.sessions, sets = g.reduce((a, s) => a + (s.workout ? s.workout.sets : 0), 0), often = { 1: "once", 2: "twice", 3: "three times" }, times = [...new Set(routine.weeklyVolume().rows.map(r => r.times).filter(Boolean))].sort((a, b) => a - b), hrs = Math.round(g.reduce((a, s) => a + minutesOf(s), 0) / 30) / 2;
    return '<b class="wl-big">' + NUMBER_WORDS[g.length] + (g.length === 1 ? " session" : " sessions") + (routine.keepsWindow() ? " " + wordsOf("win") : "") + ", " + hoursIn(hrs) + " and " + sets + " hard sets.</b> " +
      (times.length ? "Each muscle " + times.map(o => often[o] || low(o) + " times").join(", ").replace(/, ([^,]*)$/, " or $1") + " a week" + (food.inWeek ? ", on " + fmt(food.kcal) + " kcal and " + food.protein + " g of protein a day" : "") + ", by estimate. " : "") +
      (notes().length ? "Some targets fall short. " + act("notes", "Why") + " " : "") + (used.carry ? "" : "<em>Touch a day to read it, or carry its colour to another.</em>");
  }
  const notes = () => { const g = weekGaps().filter(Boolean); return g.length ? g : status ? [status] : []; };
  function readDay(i) {
    const d = D[i], x = W.byDay[d], prev = W.byDay[D[(i + 6) % 7]];
    if (!x) return isOff(d) ? '<b class="wl-big">Off.</b> The day is yours.' : '<b class="wl-big">Rest.</b>' + (prev ? " Recovering from " + NAME[D[(i + 6) % 7]] + ": " + prev.muscles.map(m => m.name.toLowerCase()).join(", ") + "." : "");
    return '<b class="wl-big">' + esc(x.name) + ", " + HH(x.start) + " to " + HH(x.end) + ".</b> " + nameList(entriesOf(x).map(e => esc(e.exercise.name))) + ": " + (x.session.workout ? x.session.workout.sets : 0) + " hard sets, " + minutesOf(x.session) + " minutes. " + act("open", "Open " + NAME[d]) + (food.inWeek ? " " + act("meals", (food.showMeals ? "Hide" : "Show") + " the meals") : "");
  }
  function carrySay() { const { s, to, at, no } = carry, here = to === carry.i && at === s.startHour; return '<b class="wl-big">' + (no[to] ? no[to] + "." : (here ? "Its place now, at " : "Here, at ") + "<em>" + HOUR_WORDS[at] + ".</em>") + "</b>" + esc(blockName(s.block)) + (no[to] || at == null ? "" : ", " + HH(at) + " to " + HH(at + s.endHour() - s.startHour)) + "."; }
  const dayHtml = () => { const x = W.byDay[dayOf()]; return '<div class="rm-flow wl-what"><h1>' + dial("day", NAME[dayOf()], 64) + "</h1><h2>" + esc(x.name) + "<br><em>at " + dial("hour", HOUR_WORDS[x.start], 30) + '.</em></h2><p class="nu-small"></p></div>'; };
  const daySay = () => { const x = W.byDay[dayOf()], s = x.session, e = entriesOf(x)[told], note = e && e.exercise.note; return (note ? "<em>" + esc(note) + "</em> " : (s.workout ? s.workout.sets : 0) + " hard sets, about " + minutesOf(s) + " minutes by estimate. " + (used.swap ? "" : "<em>Touch a stripe for another exercise.</em> ")) + act("remove", "Remove this session"); };

  /* The hours of the day in view as buttons, the days as a slider and as buttons, and the day's exercises. */
  let spot = null;
  function hands() {
    const d = D[sel], range = x => HH(x.start) + " to " + HH(x.end);
    if (step < 0) return [{ k: "often", label: "Training days a week", min: 1, max: TRAINING_DAYS_RANGE[1], value: routine.sessionsPerWeek, text: wordsOf("days") + " a week" }];
    if (step === 0) return [{ k: "day", label: "The day the line shows", min: 0, max: 6, value: sel, text: NAME[d] + ", " + HRS.say(routine, d).replace(/<[^>]*>/g, " ") }, ...(isOff(d) ? [] : Array.from({ length: LAST_HOUR - H0 + 1 }, (_, i) => ({ k: "h" + (H0 + i), label: "Busy on " + NAME[d] + " at " + HH(H0 + i), on: HRS.busy(routine, d, H0 + i) })))];
    if (step === 2) return D.map((o, i) => { const x = W.byDay[o]; return { k: "d" + i, label: NAME[o] + ", " + (x ? x.name + ", " + range(x) + ". Open" : isOff(o) ? "off" : "rest") }; });
    const x = step > 2 && W.byDay[dayOf()]; return x ? entriesOf(x).map((e, i) => ({ k: "e" + i, label: e.exercise.name + ", " + e.sets + " × " + e.reps + ". Take another exercise" })) : [];
  }
  function hand(k, val) {
    const n = +k.slice(1); if (k === "day") return pick(val); if (k === "often") return ACTS.days(null, val - routine.sessionsPerWeek);
    if (step === 0) { remember(); HRS.busy(routine, D[sel], n) ? routine.clearSlot(D[sel], n) : routine.markBusy(D[sel], n); changed(true); }
    else if (step === 2) { look(n); if (W.byDay[D[n]]) ACTS.open(); } else swap(n);
  }
  function feel(k, on) { const n = +k.slice(1); spot = on && /^[he]\d/.test(k) ? n : null; if (on && step === 2 && k[0] === "d") look(n); if (step > 2 && k[0] === "e") { told = on ? n : -1; line(); } }

  const htmlOf = () => step < 0 ? daysHtml() : step === 0 ? hoursHtml() : step === 1 ? termsHtml() : step === 2 ? weekHtml() : dayHtml();
  function words(wait) {
    spot = null; Scene.say(htmlOf(), "wl", wait); if (step === 1 || step < 0) fitDays(); line();
  }
  /* The lines that follow what is changed. */
  function line() {
    const c = Scene.card; if (!c || Scene.paged) return;
    const set = (q, html) => { const p = c.querySelector(q); if (p && p.dataset.was !== html) { p.dataset.was = html; p.innerHTML = html; } };
    if (step < 0) { Scene.put("days", wordsOf("days")); fitDays(); set(".wl-aweek", "a week." + (used.days ? "" : " <em>Slide across for more, or fewer.</em>")); }
    else if (step === 0) {
      const d = D[sel], x = W.byDay[d]; set(".wl-say", HRS.say(routine, d)); set(".wl-acts", actsHtml()); set(".wl-undo", undoHtml()); if (x) { set(".wl-train b", esc(x.name)); set(".wl-train i", HH(x.start) + " to " + HH(x.end)); c.querySelector(".wl-train").style.color = "var(--" + x.fams[0] + "-trace)"; }
      [...ticks.firstChild.children].forEach((i, j) => { const y = W.byDay[D[j]]; i.style.background = y ? "var(--" + y.fams[0] + ")" : ""; });
    } else if (step === 1) { for (const k in TERMS) Scene.put(k, wordsOf(k)); fitDays(); set(".wl-terms .nu-small", fitSay()); }
    else if (step === 2) { const i = carry ? carry.to : front, h = c.querySelector(".wl-title"), x = i >= 0 && W.byDay[D[i]], html = i < 0 ? "Your <em>week.</em>" : NAME[D[i]]; h.style.color = x ? "var(--" + x.fams[0] + "-trace)" : ""; if (h.dataset.was !== html) { set(".wl-title", html); Scene.fitTitles(c); } set(".wl-sum", carry ? carrySay() : i < 0 ? weekSay() : readDay(i)); }
    else { const x = W.byDay[dayOf()]; if (!x) return; Scene.put("hour", HOUR_WORDS[x.start]); Scene.put("day", NAME[dayOf()]); set(".nu-small", daySay()); nameDay(x); }
    Scene.hands(); const w = c.querySelector(".rm-flow"), tall = () => { if (w) words4 = w.offsetTop + (step === 2 ? Math.max(w.offsetHeight, Scene.H * .2) : w.offsetHeight); }; tall();
    if (step > 2) {      // over the marble, or beside it, never on it
      const p = c.querySelector(".nu-small"), y = w.offsetTop + p.offsetTop, free = () => Math.min(...[0, .5, 1].map(k => marbleAt(y + (p.offsetHeight + 12) * k))) - 34;
      p.style.width = (Scene.W * .84).toFixed(0) + "px"; tall(); if (free() < Scene.W * .82) { p.style.width = (Scene.W * .58).toFixed(0) + "px"; tall(); p.style.width = clamp(free(), Scene.W * .43, Scene.W * .58).toFixed(0) + "px"; tall(); }
    }
  }
  /* A training day's name is as wide as the screen, in the shade of the muscle it trains most. */
  function nameDay(x) {
    const n = {}, b = Scene.card.querySelector(".wl-what h1 .rm-a"); if (!b) return; for (const e of entriesOf(x)) n[e.muscleId] = (n[e.muscleId] || 0) + e.sets;
    const top = Object.keys(n).sort((a, c) => n[c] - n[a] || x.fams.indexOf(MUSCLE_BY_ID.get(a).family) - x.fams.indexOf(MUSCLE_BY_ID.get(c).family))[0];
    b.style.color = top ? rgb(hex(MUSCLE[top][0])) : ""; b.style.fontSize = "100px"; b.style.fontSize = Math.min(116, 100 * (Scene.W - 38) / b.offsetWidth).toFixed(1) + "px";
    const h2 = Scene.card.querySelector(".wl-what h2"), r = document.createRange(); r.selectNodeContents(h2.firstChild); h2.classList.toggle("far", r.getBoundingClientRect().width > b.offsetWidth * .66);      // a long name keeps clear of the tail of the y
    sculpt.setHighlight(x.ids, { ids: x.ids, selected: true, pointed: null });
  }

  /* ------------------------------------- changes ----------------------------------- */
  const remember = () => { past.push(HRS.copy(routine)); if (past.length > 40) past.shift(); };
  function changed(hours) { if (hours) dirty = true; status = ""; const show = () => { if (active) { read(); line(); } }; why ? show() : Scene.lend(show); }      // what `why` tries is kept by the planner, so it needs the week's own plan
  const pluck = i => { if (reduce || i < 0) return; const { v: s } = S[i].wire; for (let j = 0; j <= L.N; j++) s[j] += 7 * Math.sin(Math.PI * j / L.N); };
  function look(i) { if (i === front) return; front = i; if (i >= 0) { pluck(i); navigator.vibrate?.(5); } line(); }
  const ACTS = {
    off() { const d = D[sel]; remember(); routine.setDayUnavailable(d, !isOff(d)); changed(true); }, kin() { copyTo(HRS.kin(D[sel])); }, all() { copyTo(D); },
    undo() { const was = past.pop(); if (was) { HRS.put(routine, was); changed(true); } }, clear() { remember(); HRS.put(routine, { busy: new Set(), off: new Set() }); changed(true); },
    why() { why = !why; line(); }, notes() { const o = olderNote(); openPage("<h1>What falls <em>short.</em></h1>" + notes().concat(o || []).map(s => '<p class="big">' + esc(s) + "</p>").join("") + "<p>" + act("back", "Back to the week") + "</p>"); }, back() { Scene.shut(); },
    open() { const k = trainDays().indexOf(D[front]); if (k >= 0) to(3 + k); },
    hour(b, d) { const s = W.byDay[dayOf()].session, all = routine.startsFor(s, s.day).sort((a, c) => a - c), i = all.indexOf(s.startHour), n = d == null ? all[(i + 1) % all.length] : all[clamp(i + d, 0, all.length - 1)]; if (n != null && n !== s.startHour) { routine.moveSession(s, s.day, n); navigator.vibrate?.(4); read(); line(); } },
    day(b, d) {
      const s = W.byDay[dayOf()].session, can = D.filter(o => o === s.day || !whyNot(s, o)), i = can.indexOf(s.day), n = d == null ? can[(i + 1) % can.length] : can[clamp(i + d, 0, can.length - 1)]; if (!n || n === s.day) return;
      routine.moveSession(s, n); navigator.vibrate?.(6); step = 3 + trainDays().indexOf(n); read(); line();
    },
    remove() { const s = W.byDay[dayOf()].session; routine.removeSession(s); dirty = true; if (!routine.sessions.length) { to(1, true); return; } front = -1; to(2, true); },
    meals() { food.showMeals = !food.showMeals; read(); line(); }
  };
  for (const k in TERMS) ACTS[k === "days" ? "days" : k] = (b, d) => { const [prop, list] = TERMS[k], i = list.findIndex(o => o[0] === valueOf(k)), n = d == null ? (i + 1) % list.length : clamp(i + d, 0, list.length - 1); if (n === i) return; used[k] = true; routine[prop] = list[n][0]; navigator.vibrate?.(5); changed(); };
  function copyTo(days) { const was = HRS.copy(routine); remember(); HRS.put(routine, was, days, D[sel]); changed(true); if (step === 0) for (const d of days) pluck(D.indexOf(d)); }
  const openPage = html => Scene.page(html, () => { words(420); }, "nu");
  /* Another exercise for a stripe: the old name runs on into the muscle, the new one comes in after it. */
  function swap(nth, dir = 1) {
    const x = W.byDay[dayOf()], w = x.session.workout, e = w.entries[nth], pool = swapsFor(e.muscleId).filter(q => q === e.exercise || !w.has(q)), next = pool[(pool.indexOf(e.exercise) + dir + pool.length) % pool.length]; used.swap = true; told = nth;
    if (!next || next === e.exercise) return line(); const was = { exercise: e.exercise, sets: e.sets, reps: e.reps, muscleId: e.muscleId };
    w.replace(e, next); navigator.vibrate?.(6); flow[nth] = { k: reduce ? 0 : 1, dir: -dir, was }; read(); line();
  }

  /* ----------------------------------- made ready ---------------------------------- */
  /* While a step stands still (readyNext, method.js): the words of the next one, the pictures its letters are drawn from while they move,
     and, before the week, the trial of a day more that its notes ask for. True if there was something to do. */
  let tried = ""; const NAMES = D.map(d => NAME[d]).join("");
  const lay = (s, more) => { const was = step; step = s; try { return Scene.ahead(htmlOf(), "wl", more); } finally { step = was; } };
  const before = () => lay(-1, fitDays);
  function sitHours(c) {
    const q = S[sel]; c.querySelector(".wl-say").innerHTML = HRS.say(routine, q.d); c.querySelector(".wl-acts").innerHTML = actsHtml();
    seat(c.querySelector(".wl-busy"), q, U(hourOf(isOff(q.d) ? [] : HRS.runs(routine, q.d), q.x)), c);
  }
  function ready() {
    if (Scene.paged || fold || Scene.still < .5) return false;
    if (step === 1 && routine.selection.size && !(routine.sessions.length && !dirty && builtFor === inputs()) && tried !== inputs()) {
      if (Scene.still < 1.5) return false;
      tried = inputs(); const trial = new WeeklyRoutine(), plan = routine.weekPlan(routine.experience || DEFAULT_EXPERIENCE);
      trial.restore({ ...routine.snapshot(), hadPlan: false }); trial.weekPlan = level => JSON.stringify(trial.planKey(level)) === JSON.stringify(routine.planKey(level)) ? plan : WeeklyRoutine.prototype.weekPlan.call(trial, level);
      trial.generate(); const v = trial.weeklyVolume(); if (v.noTime.length || v.short.length) { trial.extraDayFits(); routine.extraDayCache = trial.extraDayCache; } return true;
    }
    if (step < 0 && [100, 300].some(px => Scene.cut("500 % ", INK, NAMES, px))) return true;
    if (step === 1 && Object.values(W.byDay).some(x => Scene.cut("italic 500 % ", COLOUR[x.fams[0]].trace, x.name, 50))) return true;
    return step < 0 ? lay(0, sitHours) : step < 1 && lay(1, fitDays);
  }

  /* -------------------------------------- moving ----------------------------------- */
  function to(s, force) {
    if (s === step && !force) return; if (s >= 2 && step < 2) { if (!build()) { read(); line(); return; } }
    const old = step; step = s; since = 0; D0 = null; carry = null; told = -1; why = false; flow = {}; v.grow = 0; if (old > 2) { left = reduce ? null : { k: 1, runs: runs.map(r => Object.assign(r, { was: r.stop })) }; gone = "cx"; } if (s !== 2) front = -1; if (s === 0) t = sel;
    read(); if (s < 3) sculpt.setHighlight(null); words(reduce ? 0 : s > 2 && old < 3 ? 520 : 420); if (s > 2 && old < 3) cam = { ...shot(), cx: Scene.W * 1.8 };      // and comes in by the side
  }
  function go(d) {
    Scene.settle();
    if (Scene.paged) return Scene.turn(d); if (fold) return;
    if (d > 0 && step === 2 && front >= 0 && W.byDay[D[front]]) return ACTS.open();
    const s = step + d; if (s < -1) return leave(); if (s > Math.max(2, end())) return;
    if (d < 0 && step > 2 && s === 2) { const i = D.indexOf(dayOf()); to(2); return look(i); }
    to(s);
  }
  function open(from) {
    active = true; Scene.show(true); Scene.frontC.hidden = true; step = -1;      // everything here stands behind the marble
    sel = 0; t = 0; since = 0; status = ""; past = []; used = {}; front = -1; carry = null; left = null; gone = "cy"; Object.assign(v, { zoom: 1, part: 0, top: Scene.H * .42, down: 0, grow: 0 });
    for (const q of S) { q.key = null; q.sa = 0; } read(); for (const q of S) { q.wire.w.set(q.wire.to); q.wire.v.fill(0); }
    cam = from ? { ...from.cam } : null; fold = from && from.arcs && !reduce ? { t: 0, arcs: from.arcs } : null; words(reduce || !from ? 60 : 1050);
  }
  /* Back into Nutrition: the line lets go of its hours and turns up into the rainbow it was, or sinks if there was none. */
  function leave() { const was = reduce ? null : Rainbow.home(); Scene.look(cam); Scene.quiet(); if (was) { t = sel; fold = { t: .999, arcs: was.arcs, back: was.cam }; } else over(); }
  function over() { const stood = !!fold; fold = null; Scene.quiet(); ticks.style.opacity = ticks.a = 0; for (const s of hoursEl.children) s.style.opacity = 0; tomIn = 0; for (const s of nextDays) s.style.opacity = 0; across.style.opacity = across.a = 0; active = false; Rainbow.back({ cam: { ...cam }, stood }); }

  /* --------------------------------------- touch ----------------------------------- */
  const hourAt = (q, y) => H0 + clamp((y - q.y0) / (q.y1 - q.y0), 0, 1) * HN;
  function stroke(h) {
    const g = D0, a = Math.min(g.h0, h), b = Math.max(g.h0, h), key = a + "," + b; if (key === g.key) return; g.key = key; g.range = [a, b + 1]; navigator.vibrate?.(4);
    for (let k = H0; k <= LAST_HOUR; k++) { const want = k >= a && k <= b ? !g.free : g.was.busy.has(g.d + k); if (want !== HRS.busy(routine, g.d, k)) want ? routine.markBusy(g.d, k) : routine.clearSlot(g.d, k); }
    changed(true);
  }
  /* The day at a place on the screen: its name stands before its line and its colour after it, wherever the line is at that height. */
  const stringAt = (x, y) => { const i = S.findIndex(q => x < xAt(q, clamp((y - q.y0) / (q.y1 - q.y0), 0, 1)) + 20); return i < 0 ? 6 : i; };
  const stripeAt = (x, y) => runs.find(s => s.shape && x < s.stop + 6 && s.cy && Math.abs(y - s.cy(x)) < s.th(x) / 2 + 3);
  const touch = {
    down(x, y) {
      D0 = null; G = Scene.grab(x, y); if (G || Scene.paged || fold || Scene.hit(x, y, 6)) return;
      if (step === 0) {
        const q = S[sel], u = (y - q.y0) / (q.y1 - q.y0), a = xAt(q, u), full = q.gx + q.amp * L.rise(u); if (u < -.015 || u > 1.015 || x < a - 46 || x > Math.max(a, full) + 46) return;
        if (isOff(q.d)) return; const h = Math.min(LAST_HOUR, Math.floor(hourAt(q, y))); D0 = { d: q.d, h0: h, free: HRS.busy(routine, q.d, h), was: HRS.copy(routine), y0: y }; past.push(D0.was); stroke(h); return "own";
      }
      if (step === 2) for (const q of S) if (q.x && q.sa > .5) {
        const m = (q.s0 + q.s1) / 2, X = xAt(q, U(m)) + 11, Y = yAt(q, U(m)); if (Math.abs(x - X) > 25 || Math.abs(y - Y) > 27) continue;
        const s = q.x.session; carry = { i: q.i, s, x0: x, y0: y, x, y, to: q.i, at: s.startHour, no: D.map(d => whyNot(s, d)), h0: hourAt(q, y) - s.startHour, moved: false }; return "own";
      }
      if (step > 2) { const s = stripeAt(x, y); if (s) D0 = { stripe: s.nth }; }
    },
    drag(dx, dy, y, x) {
      if (G) return G.drag(dx); if (Scene.paged) return;
      if (carry) {
        const c = carry; c.moved = true; c.x = x; c.y = y; const i = clamp(c.i + Math.round((x - c.x0) / each()), 0, 6), q = S[i], can = !c.no[i] ? routine.startsFor(c.s, D[i]) : [], h = hourAt(q, y) - c.h0, at = can.length ? can.reduce((a, b) => Math.abs(b - h) < Math.abs(a - h) ? b : a) : null;
        if (i !== c.to || at !== c.at) { if (i !== c.to) pluck(i); c.to = i; c.at = at; navigator.vibrate?.(5); line(); } return;
      }
      if (D0 && D0.range) { const q = S[sel]; return stroke(Math.min(LAST_HOUR, Math.floor(hourAt(q, y)))); }
      if (step === 0) { D0 = D0 || {}; D0.slide = true; t = clamp(sel - dx / (Scene.W * A.APART), -.22, 6.22); }
      else if (step < 0) { D0 = D0 || { n: 0 }; const n = Math.round(dx / 74); while (D0.n !== n) { const s = Math.sign(n - D0.n); D0.n += s; ACTS.days(null, s); } }
      else if (step === 2) look(stringAt(x, y));
      else if (D0 && D0.stripe != null && !flow[D0.stripe]) D0.dx = dx;
    },
    get undo() { return carry ? () => { carry = null; line(); } : undefined; },      // a flick that began on a session turns the page and leaves it where it is
    cancel() { if (carry) { carry = null; line(); } else if (D0 && D0.range) { D0 = null; ACTS.undo(); } else touch.drop(0, 1e4); },
    pull() { if (G) { G.drop(); G = null; } }, up() {},
    drop(dx, ms) {
      if (G) { G.drop(); G = null; return line(); }
      if (carry) return settle(); const d = D0; D0 = null; if (!d) return; const flick = Math.abs(dx) > 26 && Math.abs(dx) / Math.max(1, ms) > .35;
      if (d.range) { line(); return; }
      if (step === 0 && d.slide) { const n = Math.abs(dx) > 110 || flick ? sel - Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / (Scene.W * A.APART))) : sel; pick(clamp(n, 0, 6)); }
      else if (step > 2 && d.stripe != null && (flick || Math.abs(dx) > 60)) swap(d.stripe, dx > 0 ? 1 : -1);
    },
    tap(x, y) {
      const g = G; G = null; if (g) g.drop(); if (carry) { const i = carry.i; carry = null; return front === i ? ACTS.open() : look(i); }
      const d = D0; D0 = null; if (d && d.range) return line(); const b = Scene.hit(x, y, 12); if (b) return act_(b.dataset.act, b); if (Scene.paged) return;
      if (step === 2) { if (y < v.top - 14) return look(-1); const i = stringAt(x, y); if (i === front && W.byDay[D[i]]) return ACTS.open(); look(i === front ? -1 : i); }
      else if (step > 2) { const s = stripeAt(x, y); if (s) swap(s.nth); else if (told >= 0) { told = -1; line(); } }
    },
    hold(x, y) { const s = step > 2 && !Scene.paged && stripeAt(x, y); if (!s) return false; D0 = null; told = s.nth; line(); return true; }      // held, it only tells; let go at once, it takes another
  };
  function pick(i) { if (i === sel) return; sel = i; used.day = true; read(); const b = Scene.card && Scene.card.querySelector(".wl-busy"); if (b) b.pos = null; line(); navigator.vibrate?.(5); }
  function settle() {
    const c = carry, q = S[c.i]; carry = null; const d = D[c.to], ok = !c.no[c.to] && c.at != null && (c.to !== c.i || c.at !== c.s.startHour);
    if (ok) { used.carry = true; routine.moveSession(c.s, d, c.at); const p = S[c.to]; p.sa = 1; p.s0 = c.at; p.s1 = c.at + (q.s1 - q.s0); if (p !== q) q.sa = 0; pluck(c.to); }
    front = ok ? c.to : c.i; read(); line();
  }
  const act_ = (name, b, d) => { if (ACTS[name]) ACTS[name](b, d); };
  addEventListener("resize", () => { if (!active) return; if (!Scene.paged) words(0); });
  return { get stage() { return fold && fold.back ? "nutrition" : "week"; }, frame, touch, go, act: act_, hands, hand, feel, open, ready, before, A,
    step(d) { if (step === 0) pick(clamp(sel + d, 0, 6)); else if (step < 0) ACTS.days(null, d); else if (step === 1) ACTS.len(null, d); else if (step === 2) look(clamp(front + d, 0, 6)); else ACTS.hour(null, d); },
    key(e) { const b = document.activeElement; if (b && b.dataset && b.dataset.slide && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { act_(b.dataset.act, b, e.key === "ArrowRight" ? 1 : -1); return true; } if (e.key === "Escape" && Scene.paged) { Scene.shut(); return true; } return false; },
    at(s) { open(); if (s > 1 && !build()) s = 1; step = clamp(s, -1, Math.max(2, end())); since = 9; read(); Object.assign(v, { zoom: step ? 1 : 0, part: step > 2 ? 1 : 0, grow: step > 2 ? 1 : 0 }); words(0); v.top = Math.max(words4 + 24, Scene.H * .3); cam = shot() || away(); },
    get active() { return active; }, get state() { return { step, sel, t, v, front, W, S, carry, runs, words4 }; } };
})();
