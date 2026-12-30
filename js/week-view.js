/* ===========================================================================
   Week plan stage — the pressed line.

   A day is one thin line across the screen, risen from six in the morning to
   midnight, and the hours that aren't yours are pressed down into it. It
   shows one day at a time: pointing at a day's name makes it that day. Once
   the week is built, the ground it stands on parts in seven and rises into
   the week's arcs.

     0   the hours: the line, the seven days under it, and the week's terms
         as one sentence whose words open their choosers.
     1   the week: an arc a day, every exercise written out. A day opens, or
         is carried to another.
     2   a training day (ui.day): its exercises as stripes, each as thick as
         its sets, running into the muscle it trains on the figure.

   The line, the days' arcs and the stripes are drawn on one canvas behind
   the figure (.ln-canvas); the words are set over it on a 1440 × 900 plate
   scaled to the screen, as Nutrition's are. Their shapes are week-line.js's.

   Every number is the routine's: the plan the planner would place
   (routine.weekPlan, the same plan Generate places), the generated sessions
   and their workouts, the meals' hours, the daily targets. Nothing is worked
   out here.
   ========================================================================= */

/** Draws the Week plan again (render.js). Set by the stage below. */
let renderWeek;

(() => {
  const L = WEEK_LINE, H = WEEK_HOURS, P = WEEK_STRIPES;
  const weekEl = $("week-panel"), sec = $("stage-plan"), stage = $("anatomy-stage"), mount = stage.querySelector(".anatomy-viewport"), foot = $("foot-week");
  const live = () => Stages.current === "plan", D = DayOfWeek.values, H0 = FIRST_HOUR, HN = 24 - FIRST_HOUR;
  const SERIF = '"Cormorant Garamond", Georgia, serif', SANS = getComputedStyle(document.body).fontFamily;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const HH = h => String(h).padStart(2, "0") + ":00", V = h => clamp((h - H0) / HN, 0, 1);
  const LIGHT = { bg: "#f3f0ea", ink: "#24201b", faint: "#6b6459", push: "#c38a1e", pull: "#2f5fa8", legs: "#3e7b4c", core: "#b5536f" };
  const DARK = { bg: "#14120f", ink: "#ede6d9", faint: "#9c9283", push: "#d4a03c", pull: "#5d8fd6", legs: "#5fa571", core: "#d27993" };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), rgb = c => "rgb(" + c.join(",") + ")";

  /* The muscles read from behind: a day that mostly trains them turns the figure round, as Targets turns it to the side a muscle is on. */
  const BEHIND = new Set(["traps", "upper-back", "lats", "triceps", "hamstrings", "glutes", "calves", "lower-back"]);
  /* The week's terms: the routine's value each word sets, its chooser's name, and its options as [value, option, the sentence's words]. */
  const TERMS = {
    days: { prop: "sessionsPerWeek", name: "Days a week", options: Array.from({ length: TRAINING_DAYS_RANGE[1] }, (_, i) => i + 1).map(n => [n, n, NUMBER_WORDS[n].toLowerCase() + (n === 1 ? " day" : " days")]) },
    len: { prop: "sessionMinutes", name: "Minutes each", options: SESSION_LENGTH_OPTIONS.map(n => [n, n, { 45: "forty-five minutes", 60: "an hour", 75: "seventy-five minutes", 90: "an hour and a half" }[n] || n + " minutes"]) },
    win: { prop: "preferredWindow", name: "Time of day", options: [["morning", "Morning", "in the morning"], ["midday", "Midday", "around midday"], ["evening", "Evening", "in the evening"], ["any", "Any time", "whenever you’re free"]] },
    split: { prop: "split", name: "Split", options: Object.keys(SPLITS).map(k => [k, SPLITS[k].label, { "auto": "split automatically", "upper-lower": "split upper and lower", "push-pull-legs": "split push, pull, legs", "full-body": "each one full body" }[k]]) },
    exp: { prop: "experience", name: "Training for", options: [["beginner", "Under 6 months", "under six months"], ["intermediate", "6 mo – 2 yrs", "six months to two years"], ["advanced", "2+ years", "more than two years"]] },
    bed: { prop: "bedHour", name: "Bedtime", options: BED_HOURS.map(h => [h, h === BED_HOURS[BED_HOURS.length - 1] ? "Later" : HH(h % 24), { 24: "midnight", 25: "one", 26: "two or later" }[h] || HOUR_WORDS[h]]) }
  };
  const termWords = (k, v) => TERMS[k].options.find(o => o[0] === v)[2];

  /* What is on screen: the step, the training day, the day the line shows (`sel`, or `peek` while its name is pointed at), what is open or pointed at, and the hours before each change. */
  const ui = { step: 0, day: "MON", sel: "MON", peek: null, open: null, preview: null, hoverDay: null, front: null, hoverEx: -1, moveHover: null, notes: false, dirty: false, status: null, past: [] };
  let W = null;   // the week as readWeek gave it

  /* --------------------------------- reading -------------------------------- */

  const built = () => routine.sessions.length > 0;
  /** True when the way on must build the week: none yet, or something it was built from has changed. */
  const rebuild = () => !built() || ui.dirty || weekIsStale() || mealsOutdated();
  const trainDays = () => [...routine.sessions].sort(byWeekOrder).map(s => s.day);
  const prevDay = d => D[(D.indexOf(d) + 6) % 7];
  const famOf = e => MUSCLE_BY_ID.get(e.muscleId).family;
  const entriesOf = x => x && x.session && x.session.workout ? x.session.workout.entries : [];

  /** A day's session as the stage draws it: a placement the planner would make, or a generated session. */
  function sessionOf(block, start, end, session = null) {
    const muscles = block.muscles.filter(m => !block.riders.has(m));
    return { name: blockName(block), fams: blockFamilies(block), muscles, ids: muscles.map(m => m.id), start, end, hours: end - start, session };
  }
  /**
   * What the week holds, day by day. On the hours it is what the planner
   * would place now, with a chooser's option pointed at set for the reading,
   * so the week shows what it would come to; after them it is the built week.
   */
  function readWeek() {
    const byDay = {}, meals = {};
    if (ui.step) {
      for (const s of routine.sessions) byDay[s.day] = sessionOf(s.block, s.startHour, s.endHour(), s);
      if (routine.nutrition.mealsInWeek) for (const m of routine.plannedMeals) (meals[m.day] = meals[m.day] || []).push(m);
      return { byDay, meals, fit: null };
    }
    const prop = ui.preview && TERMS[ui.preview.key].prop, was = routine[prop];
    if (prop) routine[prop] = ui.preview.value;
    try {
      const plan = routine.weekPlan(routine.experience || DEFAULT_EXPERIENCE);
      for (const p of plan.placements) byDay[p.day] = sessionOf(p.block, p.start, p.end);
      return { byDay, meals, fit: plan.fit };
    } finally { if (prop) routine[prop] = was; }
  }

  /**
   * What the weekly targets look like against the week, before Generate: a
   * prediction, so it says "looks" and "estimate", never "fits" as a fact.
   */
  function fitNote(fit) {
    if (!fit || !routine.selection.size) return null;
    if (!routine.availableDays().length)
      return { warn: true, text: "There is no day left to train: every day is off, or busy until an hour before bed. Give one hour back and a session can go there." };
    const h = min => (Math.round(min / 6) / 10) + " h";
    const names = ids => nameList(ids.map(id => MUSCLE_BY_ID.get(id).name));
    const before = ui.notes && fit.focusStuck.length ? [focusNote(fit)] : [], short = !!fit.heldBy, n = fit.room, dayNames = l => nameList(l.map(d => DayOfWeek.name[d]));
    if (short) {
      // Why fewer days, and the one change tried on a copy that makes room for another.
      const help = ui.notes ? routine.dayThatHelps() : null;
      before.push(fit.heldBy === "recovery"
        ? "On your free days, " + n + (n === 1 ? " session leaves" : " sessions leave") + " every muscle a day between its own; " + fit.wanted + " would not."
        : "Only " + n + (n === 1 ? " day has" : " days have") + " a free hour that ends an hour before bed; you asked for " + fit.wanted + ".");
      if (help) before.push(help.off ? "Bringing " + DayOfWeek.name[help.day] + " back would make room for one more." : "A free hour on " + DayOfWeek.name[help.day] + " would make room for one more.");
    }
    if (fit.cutDays.length)
      before.push(dayNames(fit.cutDays) + (fit.cutDays.length === 1 ? " has" : " have") + " no longer gap than an hour, so " + (fit.cutDays.length === 1 ? "its session is" : "their sessions are") + " cut to fit it.");
    if (fit.unplaced.length)
      before.push(SPLITS[routine.split].label + " would leave " + names(fit.unplaced) + " without a day this week.");
    const lead = before.length ? before.join(" ") + " " : "";
    if (!fit.fits || !fit.meetsMinimums)
      return { warn: true, short, text: lead + "Even the usual minimum for every muscle looks like more than your sessions can hold " +
        "(about " + h(fit.capacityMinutes) + " a week, estimate). " + (short ? "Free another day" : "Add a training day") + ", make sessions longer, or drop a muscle." };
    if (fit.trimmed.length)
      return { warn: true, short, text: lead + "Your sessions (about " + h(fit.capacityMinutes) + " a week, estimate) look too short " +
        "for every target, so the plan lowers " + names(fit.trimmed) + ", never below their minimum." };
    return { warn: short || fit.unplaced.length > 0, short, text: lead + "Looks feasible (estimate): about " + h(fit.neededMinutes) +
      " of working sets in " + h(fit.capacityMinutes) + " of session time." };
  }

  /**
   * Said once on the week when Maintain is higher than Targets shows, from 60
   * on (WeeklyRoutine.maintainsOlder), and whether one has a single day.
   */
  function olderNote() {
    const rows = routine.weeklyVolume().rows.filter(r => routine.heldOlder(r.muscle));
    if (!rows.length) return "";
    const main = rows.find(r => r.muscle.kind === "main"), m = (main || rows[0]).muscle, once = rows.some(r => r.times === 1);
    return "From age " + configValue("olderMaintainAge") + ", holding muscle seems to take more: Maintain aims for about " +
      routine.plannedTarget(m) + " sets over two days here, not the " + weeklyTarget(m, "maintain") + " in Targets (estimate)." +
      (once ? " One day may not be enough." : "");
  }

  /** Why `session` can't move to `day`, in a few words, or null if it can. */
  function whyNot(session, day) {
    const b = day === session.day ? null : routine.moveBlocker(session, day);
    if (!b) return null;
    return b.kind === "off" ? "Day off" : b.kind === "taken" ? "Has a session" : b.kind === "no-room" ? "No free time"
      : b.muscle.name + " still recovering";
  }
  /** Where `session` would start on `day`: its own hour if that fits, else the nearest that does (as moveSession). */
  const startOn = (session, day) => routine.startsFor(session, day).reduce((a, b) => Math.abs(b - session.startHour) < Math.abs(a - session.startHour) ? b : a);

  /* ------------------------------ the plate ------------------------------ */
  weekEl.innerHTML = '<div class="nr-plate" id="ln-plate"><div class="nr-pad ln-pad" id="ln-pad"></div><div class="ln-ro" id="ln-ro"></div></div>';
  const plate = $("ln-plate"), pad = $("ln-pad"), ro = $("ln-ro"), cv = document.createElement("canvas");
  let away = false;   // another stage has landed, and the canvas is given back
  cv.className = "ln-canvas"; cv.setAttribute("aria-hidden", "true"); stage.querySelector(".flow-ground").before(cv);
  const fit = { k: 1, sx: 0, sy: 0, fx: 0, fy: 0, ox: 0, oy: 0, vw: 1440, vh: 900 };
  function fitPlate() {
    const vw = sec.clientWidth, vh = sec.clientHeight, k = Math.min(vw / 1440, vh / 900), ox = (vw - 1440 * k) / 2, oy = (vh - 900 * k) / 2;
    const s = sec.getBoundingClientRect(), r = stage.getBoundingClientRect(), m = mount.getBoundingClientRect();
    Object.assign(fit, { k, ox, oy, vw, vh, sx: s.left - r.left + ox, sy: s.top - r.top + oy, fx: s.left - m.left + ox, fy: s.top - m.top + oy });
    plate.style.transform = "translate(" + ox + "px," + oy + "px) scale(" + k + ")";
    // The title and the terms stand on the menu's own edges, however wide the screen.
    const brand = $("brand");
    plate.style.setProperty("--edge", ((brand.getBoundingClientRect().left + parseFloat(getComputedStyle(brand).paddingLeft) - s.left - ox) / k).toFixed(1) + "px");
  }
  const toPlate = e => { const r = plate.getBoundingClientRect(), k = r.width / 1440 || 1; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };

  /* The week's columns, how far a day's comes forward under the hand, and where the days' names start under the line. */
  const COL = 192, WX = 48, NEAR = .13, NAMES = 662;
  /* A training day's hours, on an arc beside the figure. */
  const DIAL = { cx: 1116, base: 548, r: 236 };
  /* The camera, square on to the figure, which stands where the stripes meet it. Measure's rings say how it is written (MEASURE_RING.view). */
  const CAMERA = { az: 0, e: 0, ty: 80, d: 1480 / P.CM, cx: P.AXIS, cy: P.FEET - 80 * P.CM, f: 1480 };

  /* A day's arc in this step: its middle and foot, its radius, its colour's width, whether it lies flat in the ground (1) or stands (0), and its meals. */
  const ARC = ["mx", "by", "r", "tw", "hl", "mo", "mr", "mn"];
  function layout(i) {
    if (ui.step < 2) return { mx: WX + COL * (i + .5), by: ui.step ? 348 : L.BASE, r: 80, tw: 12, hl: ui.step ? 0 : 1, mo: -13, mr: 2.3, mn: 1.05 };
    return D[i] === ui.day ? { mx: DIAL.cx, by: DIAL.base, r: DIAL.r, tw: 34, hl: 0, mo: -30, mr: 3.4, mn: .5 } : null;
  }

  /* ------------------------------ the day in hand ------------------------------ */
  const cur = () => ui.peek || ui.sel, isOff = d => routine.offDays.has(d);
  const differ = (d, days) => days.some(t => H.key(routine, t) !== H.key(routine, d));
  const put = (...a) => H.put(routine, ...a), copy = () => H.copy(routine);
  const remember = was => { ui.past.push(was); if (ui.past.length > 40) ui.past.shift(); };

  const S = {
    clock: 0, stepT: -1e4, swapT: -1e4, roA: 0, here: true, building: false,
    p: null, big: null, cam: null, grow: 0, last: null,       // the days' arcs, the line, the camera, how far the stripes have run
    rise: 0, vrise: 0, turn: 0, vturn: 0, fig: 0, vfig: 0,    // the line out of the ground, the figure's side and strength
    drag: null, carry: null, hold: null, sweep: null,         // what the hand holds: a stroke or the hour, a session, a day's hours
    hot: null, hx: 12, e0: 12, e1: 12, sw: 0, vs: {}, tags: {}, ha: 0,   // the hand on the line
    get still() { return Stages.still; },
    reset() { this.cam = this.p = null; this.drag = this.carry = this.hold = this.sweep = null; this.unseen = false; this.roA = 0; this.grow = 0; this.rise = this.vrise = 0; },
    sync() {
      if (!this.p) this.p = D.map((d, i) => ({ v: {}, i, s0: 16, s1: 17, sa: 0, al: 0, slide: 0, fams: [] }));
      if (!this.big) this.big = { v: {}, off: 0, s0: 16, s1: 17, sa: 0, fams: [], wire: L.wire(), key: null };
      D.forEach((d, i) => { const p = this.p[i], x = p.x = W.byDay[d] || null; if (x) { if (p.sa < .02) { p.s0 = x.start; p.s1 = x.end; } p.fams = x.fams; } });
    },

    frame(dt) {
      this.clock += dt;
      const still = this.still, since = this.clock - this.stepT, first = !this.cam, building = this.building && ui.step === 1;
      const spr = (o, k, to, w = 5.2) => { if (still || first || o[k] == null) { o[k] = to; o.v[k] = 0; return; } for (let q = dt; q > 0; q -= 8) { const h = Math.min(8, q) / 1000; o.v[k] = (o.v[k] || 0) + (w * w * (to - o[k]) - 2 * w * (o.v[k] || 0)) * h; o[k] += o.v[k] * h; } };
      if (first) this.cam = CAMERA;
      let far = 0, lead = 0;
      this.p.forEach((p, i) => {
        const t = layout(i), go = still || first || since > (building ? 180 + i * 70 : 0);
        if (t) for (const k of ARC) { if (go || p[k] == null) spr(p, k, t[k], building ? 4.6 : 5); }
        else if (p.mx == null) Object.assign(p, { mx: WX + COL * (i + .5), by: 348, r: 80, tw: 12, hl: 0, mo: -13, mr: 2.3, mn: 1.05 });
        // On the hours the week lies in the ground, unseen.
        const seen = t && ui.step > 0; spr(p, "al", seen ? 1 : 0, seen ? 6 : 12);
        if (t) far = Math.max(far, Math.abs(p.mx - t.mx) * .5 + Math.abs(p.by - t.by) * .5 + Math.abs(p.r - t.r) * .5);
        const g = this.drag && this.drag.mode === "move" && this.drag.i === i ? this.drag : null;
        if (p.x) { spr(p, "s0", g ? g.at : p.x.start, g ? 22 : 9); spr(p, "s1", g ? g.at + p.x.hours : p.x.end, g ? 22 : 9); }
        spr(p, "sa", p.x ? 1 : 0, 10);
        spr(p, "fw", ui.step === 1 && !this.carry && ui.front === D[i] ? 1 : 0, 11); lead = Math.max(lead, p.fw);
        if (this.carry && this.carry.i === i) { p.slide = this.carry.dx; p.v.slide = 0; } else spr(p, "slide", 0, 12);
      });
      this.lead = lead; if (ui.step === 1) this.forward();

      const d = cur(), b = this.big, x = W.byDay[d];
      spr(b, "off", isOff(d) ? 1 : 0, 9);
      if (x) { if (b.sa < .04) Object.assign(b, { s0: x.start, s1: x.end }); spr(b, "s0", x.start, 11); spr(b, "s1", x.end, 11); b.fams = x.fams; b.name = x.name; }
      spr(b, "sa", x ? 1 : 0, 12); spr(b, "told", ui.notes && !ui.open ? 1 : 0, 12);
      this.hand(dt, still || first); this.press(d, dt, still || first); this.tag(d, dt, still || first);

      const o = { v: { r: this.vrise, t: this.vturn, f: this.vfig }, r: this.rise, t: this.turn, f: this.fig }, want = ui.step < 2 || Stages.narrow ? 0 : 1;
      if (first && !still) o.r = 0; else spr(o, "r", ui.step ? 0 : 1, ui.step ? 11 : 5);
      spr(o, "t", showsBack() ? 180 : 0, 5); spr(o, "f", want, want ? 5 : 9);
      Object.assign(this, { rise: o.r, turn: o.t, fig: clamp(o.f, 0, 1), vrise: o.v.r, vturn: o.v.t, vfig: o.v.f });
      if (ui.step === 2) this.grow = still ? 1 : Math.min(1, Math.max(0, (since - 260) / 950)); else this.grow = Math.max(0, this.grow - dt / 180);

      // The words wait until the arcs have come to where they stand.
      const gone = this.clock - this.swapT, need = still ? 0 : building ? 1300 : 240;
      if ((far < 10 && gone > need) || gone > 3400) this.here = true;
      const to = this.here ? 1 : 0; this.roA = still ? to : this.roA + (to - this.roA) * (1 - Math.exp(-dt / 160));
      ro.style.opacity = this.roA.toFixed(3); ro.style.visibility = this.roA < .02 ? "hidden" : "";
    },
    /* The words of the day pointed at grow with its arc, from the arc's own foot, and the other days step back. */
    forward() {
      for (const el of ro.querySelectorAll(".ln-col")) {
        const p = this.p[+el.dataset.i], t = p.fw > .002 ? "scale(" + (1 + (p.near || 0) * p.fw).toFixed(4) + ")" : "", o = this.back(p); if (el.style.transform !== t) el.style.transform = t;
        if (el.style.opacity !== o) el.style.opacity = o; el.style.zIndex = p.fw > .3 ? 4 : "";
      }
    },
    back(p) { return (1 - .6 * Math.max(0, (this.lead || 0) - p.fw)).toFixed(3); },

    /* The hand on the line: it thickens where the hand is, and gives a little before it is pressed; under a stroke the thick part is the stroke. */
    hand(dt, now) {
      const g = this.drag && this.drag.range, t = !ui.step && (g || (this.hot && !isOff(cur()))), a = g ? g[0] : this.hx, z = g ? g[1] : this.hx;
      if (now || this.sw < .03) Object.assign(this, { e0: a, e1: z, vs: {} });
      if (now) { this.sw = t ? 1 : 0; return; }
      for (let q = dt; q > 0; q -= 8) { const h = Math.min(8, q) / 1000; for (const [k, to, w] of [["e0", t ? a : this.e0, 24], ["e1", t ? z : this.e1, 24], ["sw", t ? 1 : 0, 13]]) { this.vs[k] = (this.vs[k] || 0) + (w * w * (to - this[k]) - 2 * w * (this.vs[k] || 0)) * h; this[k] += this.vs[k] * h; } }
    },
    under(h) { const d = h < this.e0 ? this.e0 - h : h > this.e1 ? h - this.e1 : 0; return clamp(this.sw, 0, 1) * Math.exp(-d * d / .34); },
    /* The hours shown on the line: every third, the ones a busy stretch starts and ends on, and the one under the hand. */
    tag(d, dt, now) {
      const off = isOff(d), ends = new Set(off ? [] : H.runs(routine, d).flat()), x = W.byDay[d], hot = this.hot && !this.drag && !off && !ui.step ? this.hx : null, f = now ? 1 : 1 - Math.exp(-dt / 70);
      for (let h = H0; h <= 24; h++) {
        const q = this.tags[h] || (this.tags[h] = { a: 0, s: 0 }), end = ends.has(h), near = [...ends].some(e => e !== h && Math.abs(e - h) < 2), by = hot != null && Math.abs(h - hot) < .95, under = x && h > x.start - .6 && h < x.end + .3;
        const show = !off && !by && !(under && !end) && (end || (h % 3 === 0 && !near));
        q.a += ((show ? 1 : 0) - q.a) * f; q.s += ((end ? 1 : 0) - q.s) * f;
      }
      const clear = x && this.hx > x.start - .5 && this.hx < x.end + .5 ? 0 : 1; this.ha += ((this.hot && !this.drag && !ui.step && this.big.off < .5 ? clear : 0) - this.ha) * f;
    },
    press(d, dt, now) {
      const b = this.big, { wire } = b, key = H.key(routine, d);
      if (key !== b.key) { b.key = key; L.aim(wire, Array.from({ length: HN }, (_, k) => !isOff(d) && H.busy(routine, d, H0 + k) ? 1 : 0)); }
      let to = wire.to;
      if (this.sw > .01 && !this.drag) { to = this.give || (this.give = new Float32Array(L.N + 1)); for (let j = 0; j <= L.N; j++) to[j] = wire.to[j] + .17 * (1 - 2 * wire.to[j]) * this.under(H0 + j / L.N * HN); }
      if (now) { wire.w.set(to); wire.v.fill(0); } else L.step(wire, to, dt);
    },
    /* The large line at an hour, or `o` px off it. */
    hill(h, o = 0) {
      const b = this.big, up = this.rise * (b.off > .996 ? 0 : 1 - b.off), x = L.x(h), y = L.y(b.wire, h, up); if (!o) return [x, y];
      const s = (L.y(b.wire, h + .05, up) - L.y(b.wire, h - .05, up)) / (L.x(h + .05) - L.x(h - .05)), n = Math.hypot(1, s); return [x + s / n * o, y - o / n];
    },

    film() {
      if (typeof figure !== "object" || !figure.moves) return;
      // Once the body has gone, it isn't drawn again until it is wanted.
      const none = this.fig < .002; if (none && this.unseen) return; this.unseen = none;
      const c = this.cam, k = fit.k;
      figure.filmAt({ az: c.az + this.turn, el: c.e, ty: c.ty, d: c.d, x: fit.fx + k * c.cx, y: fit.fy + k * c.cy, focal: k * c.f, roll: 0 });
      figure.setDim(this.fig);
      // Where the ghost word stands: between the legs.
      const tall = 157 * P.CM, Y = py => (fit.oy + k * py) / fit.vh, at = [((fit.ox + k * P.AXIS) / fit.vw).toFixed(4), Y(P.FEET - tall * .5).toFixed(4), Y(P.FEET - tall * .155).toFixed(4), (186 * k / fit.vw * 100).toFixed(3) + "vw"];
      if (at.join() !== this.ws) { this.ws = at.join(); ["--gx", "--gy", "--gyl", "--gs"].forEach((n, j) => Stages.root.style.setProperty(n, at[j])); }
    },

    /* ------------------------------- the drawing ------------------------------- */
    palette() {
      const t = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      if (this.theme === t) return;
      this.theme = t;
      const T = t === "dark" ? DARK : LIGHT, c = this.c = { dark: t === "dark", m: {} };
      for (const k in T) c[k] = hex(T[k]);
      // On the dark ground the deepest shades are lifted, so they still read.
      for (const k in P.MUSCLES) { const q = hex(P.MUSCLES[k][0]), lum = (q[0] * .3 + q[1] * .59 + q[2] * .11) / 255; c.m[k] = c.dark ? mix(q, [255, 244, 224], clamp(.1 + (.42 - lum) * .7, .06, .3)) : q; }
    },
    canvas() {
      const r = stage.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const x = cv.getContext("2d"), f = dpr * fit.k; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
      x.setTransform(f, 0, 0, f, dpr * fit.sx, dpr * fit.sy); x.globalAlpha = 1; x.lineJoin = "round"; return x;
    },
    /* A point of a day's arc, `v` along its hours; until the week is built it lies flat in the ground. */
    spot(p, v) {
      const a = Math.PI * (1 - v), R = p.r * (1 + (p.near || 0) * (p.fw || 0)), x = Math.cos(a) * R, y = Math.sin(a) * R, t = clamp(p.hl, 0, 1); if (t < .002) return [p.mx + x, p.by - y];
      return [p.mx + lerp(x, (2 * v - 1) * COL / 2, t), p.by - y * (1 - t)];
    },
    at(p, v, o = 0) {
      const b = this.spot(p, v), f = this.spot(p, Math.min(1, v + .006)), g = this.spot(p, Math.max(0, v - .006)), t = Math.atan2(f[1] - g[1], f[0] - g[0]);
      return [b[0] + Math.sin(t) * o, b[1] - Math.cos(t) * o, t];
    },
    run(c, p, v0, v1, o, w, col) {
      const n = Math.max(2, Math.ceil(170 * (v1 - v0))); c.beginPath();
      for (let i = 0; i <= n; i++) { const q = this.at(p, lerp(v0, v1, i / n), o); c.lineTo(q[0], q[1]); }
      c.lineWidth = w; c.lineCap = "round"; c.strokeStyle = rgb(col); c.stroke();
    },
    /* Words running along an arc from `v`, letter by letter. */
    along(c, p, text, v, size, col, o) {
      c.font = "italic 600 " + size + "px " + SERIF; c.fillStyle = rgb(col); c.textAlign = "center"; c.textBaseline = "middle";
      const per = v => { const a = this.at(p, v, o), b = this.at(p, Math.min(1, v + .004), o); return Math.hypot(b[0] - a[0], b[1] - a[1]) / .004; };
      for (const ch of text) { const w = c.measureText(ch).width, q = this.at(p, v + w / 2 / per(v), o); c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); c.fillText(ch, 0, 1); c.restore(); v += w / per(v); }
    },
    lane(c, p) {
      const al = p.al * this.back(p); if (al < .01) return;
      const C = this.c, d = D[p.i], arc = 1 - clamp(p.hl, 0, 1);
      // What isn't yours is a soft length of the arc.
      if (arc > .02) { c.globalAlpha = al * arc; for (const [a, b] of isOff(d) ? [[6, 24]] : H.runs(routine, d)) this.run(c, p, V(a), V(b), 0, 7, mix(C.bg, C.ink, .16)); }
      c.globalAlpha = al; this.run(c, p, 0, 1, 0, 1 + .5 * (p.fw || 0), mix(C.bg, C.ink, .4));
      c.globalAlpha = al * arc; if (!isOff(d)) for (const m of W.meals[d] || []) { const q = this.at(p, V(m.hour + .5), p.mo); c.fillStyle = rgb(mix(C.ink, C.bg, .3)); c.beginPath(); c.arc(q[0], q[1], p.mr + .7 * (p.fw || 0), 0, 7); c.fill(); }
      // Training, a strand a family.
      if (p.sa > .02 && p.fams.length) {
        const mid = (p.s0 + p.s1) / 2, half = Math.max(p.mn, (p.s1 - p.s0) / 2), n = p.fams.length, T = p.tw * (1 + .5 * (p.fw || 0)), g = p.tw > 16 ? 2 : 1.4, w = (T - (n - 1) * g) / n;
        c.globalAlpha = al * p.sa * arc; c.save(); c.translate(p.slide, 0);
        p.fams.forEach((f, j) => this.run(c, p, V(Math.max(6, mid - half)), V(Math.min(24, mid + half)), -T / 2 + w / 2 + j * (w + g), w, C[f]));
        c.restore();
      }
      c.globalAlpha = 1;
    },
    /* The large line, from edge to edge of the screen: the ground, and the day's hours risen out of it. */
    large(c) {
      const A = clamp(this.rise * 1.4 - .1, 0, 1); if (A < .01) return;
      const C = this.c, b = this.big, x0 = -fit.ox / fit.k - 4, x1 = 1440 + fit.ox / fit.k + 4, n = 460, up = [], dn = [];
      for (let i = 0; i <= n; i++) { const h = lerp(5, 25, i / n), w = 1.3 + 2.1 * this.under(h); up.push(this.hill(h, w)); dn.push(this.hill(h, -w)); }
      c.globalAlpha = A; c.fillStyle = rgb(C.ink); c.beginPath(); c.moveTo(x0, L.BASE - 1.3); for (const q of up) c.lineTo(q[0], q[1]); c.lineTo(x1, L.BASE - 1.3); c.lineTo(x1, L.BASE + 1.3); for (const q of dn.reverse()) c.lineTo(q[0], q[1]); c.lineTo(x0, L.BASE + 1.3); c.closePath(); c.fill();
      // The training, where it would be: a strand a family, with its name and hours standing on it.
      if (b.sa > .02 && b.fams.length) {
        const g = 2.5, T = Math.max(25, b.fams.length * 13), w = (T - (b.fams.length - 1) * g) / b.fams.length, mid = (b.s0 + b.s1) / 2, r = clamp((mid - 15) / 2.4, -1, 1), q = this.hill(mid, T / 2 + 14);
        c.lineCap = "round"; c.globalAlpha = A * (1 - clamp(b.off, 0, 1)) * b.sa;
        b.fams.forEach((f, j) => { c.beginPath(); for (let i = 0; i <= 60; i++) { const s = this.hill(lerp(b.s0 + .12, b.s1 - .12, i / 60), T / 2 - w / 2 - j * (w + g)); c.lineTo(s[0], s[1]); } c.lineWidth = w; c.strokeStyle = rgb(C[f]); c.stroke(); });
        // Its words step back while the note beside them is read.
        c.globalAlpha *= 1 - clamp(b.told, 0, 1);
        const when = HH(Math.round(b.s0)) + " to " + HH(Math.round(b.s1)), big = "italic 500 30px " + SERIF, small = "500 13px " + SANS; c.textBaseline = "alphabetic"; c.textAlign = "left";
        c.font = big; const w1 = c.measureText(b.name).width; c.font = small; const wide = Math.max(w1, c.measureText(when).width), x = q[0] - wide / 2 + r * (wide / 2 + 4);
        c.fillStyle = rgb(C.faint); c.fillText(when, x, q[1]); c.font = big; c.fillStyle = rgb(C.ink); c.fillText(b.name, x, q[1] - 19);
      }
      // The hours ride on the line, so they bend with it; the one under the hand goes along with the hand.
      c.textAlign = "center"; c.textBaseline = "alphabetic";
      const time = (h, text, a, s) => { let y = 1e4; for (let k = -4; k <= 4; k++) y = Math.min(y, this.hill(h + k * .07)[1]); c.globalAlpha = A * a; c.font = (s > .5 ? "600 14px " : "500 12.5px ") + SANS; c.fillStyle = rgb(mix(C.faint, C.ink, s)); c.fillText(text, L.x(h), y - 12); };
      for (let h = H0; h <= 24; h++) { const t = this.tags[h]; if (t && t.a > .02) time(h, HH(h), t.a, t.s); }
      if (this.ha > .02) time(this.e0, HH(Math.min(LAST_HOUR, Math.floor(this.hx))), this.ha, 1);
      c.globalAlpha = 1;
    },
    stripes(c) {
      if (ui.step === 2) this.last = P.of(entriesOf(W.byDay[ui.day])); if (!this.last || this.grow <= 0) return;
      const out = ui.step !== 2, x0 = -fit.ox / fit.k - 4, n = this.last.length, ease = t => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
      this.last.forEach((s, i) => {
        // They run in one after another, and leave together.
        const g = out ? 1 : clamp(this.grow * (1 + n * .09) - i * .09, 0, 1), end = lerp(x0, s.toX, 1 - Math.pow(1 - g, 3)); if (g <= 0) return;
        const top = [], bot = []; for (let X = x0; ; X = Math.min(end, X + 6)) { const t = ease((X - P.X1) / (P.X2 - P.X1)); top.push([X, lerp(s.y, s.toY, t)]); bot.push([X, lerp(s.y + s.h, s.toY + s.toH, t)]); if (X >= end) break; }
        c.globalAlpha = out ? this.grow : 1; c.beginPath(); for (const q of [...top, ...bot.reverse()]) c.lineTo(q[0], q[1]); c.closePath();
        c.strokeStyle = rgb(this.c.bg); c.lineWidth = 3; c.stroke(); c.fillStyle = rgb(mix(this.c.m[s.entry.muscleId], this.c.bg, ui.hoverEx >= 0 && ui.hoverEx !== s.nth ? .42 : 0)); c.fill();
      });
      c.globalAlpha = 1;
    },
    shadow(c) {
      if (this.fig < .05 || typeof figure !== "object" || !figure.moves) return;
      const rx = 34 * P.CM, ry = Math.max(4, rx * .07), q = this.c.dark ? "0,0,0" : "36,32,27", a = (this.c.dark ? .5 : .16) * this.fig;
      c.save(); c.translate(P.AXIS, P.FEET); c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, "rgba(" + q + "," + a + ")"); g.addColorStop(.5, "rgba(" + q + "," + a * .35 + ")"); g.addColorStop(1, "rgba(" + q + ",0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore();
    },
    /* The hours' figures round the day's arc, and each meal's name running on from its dot. */
    hours(c) {
      if (ui.step !== 2 || this.roA < .02) return;
      const C = this.c; c.globalAlpha = this.roA; c.font = "500 11.5px " + SANS; c.textBaseline = "middle"; c.fillStyle = rgb(C.faint);
      for (let h = 6; h <= 24; h += 3) {
        const a = Math.PI * (1 - V(h)), end = h === 6 || h === 24, R = DIAL.r + (end ? 0 : 30), x = DIAL.cx + Math.cos(a) * R, y = DIAL.base - Math.sin(a) * R;
        c.textAlign = end || Math.abs(x - DIAL.cx) < 30 ? "center" : x < DIAL.cx ? "right" : "left"; c.fillText(HH(h), x, end ? y + 20 : y);
      }
      for (const m of W.meals[ui.day] || []) this.along(c, this.p[D.indexOf(ui.day)], m.name, V(m.hour + .5) + .016, 18, C.faint, -30);
      c.globalAlpha = 1;
    },
    /** Everything a frame is drawn from: the same key, the same picture, and the canvas is left as it is. The line only while it stands, the arcs only once they show; the line's places finer, as each is worth up to hundreds of px. */
    key() {
      const b = this.big, line = this.rise * 1.4 - .1 >= .01, arcs = this.p.some(p => p.al >= .01), day = ui.step === 2;
      return frameKey(this.theme, fit, stage.clientWidth, stage.clientHeight, devicePixelRatio, document.fonts && document.fonts.status, ui.step, typeof figure === "object" && figure.moves, this.fig, this.grow, this.roA,
        this.grow > 0 && [ui.hoverEx, day && entriesOf(W.byDay[ui.day]).map(e => [e.exercise.id, e.muscleId, e.sets])],
        line && [b.sa, b.told, b.fams, b.name, this.ha, this.tags, [this.rise, b.off, b.s0, b.s1, this.sw, this.e0, this.e1, this.hx, ...b.wire.w].map(v => v * 100)],
        arcs && [this.lead, D.map(d => [isOff(d), H.runs(routine, d), (W.meals[d] || []).map(m => [m.hour, m.name])]), this.p.map(p => ({ ...p, v: 0, x: 0 }))], day && ui.day);
    },
    draw() { if (away) return; const c = this.canvas(); this.stripes(c); this.shadow(c); this.large(c); for (const p of this.p) this.lane(c, p); this.hours(c); },

    /* ------------------------------- the hand ------------------------------- */
    /* The hour a point of the plate is over, when it is on the line. A stroke under way keeps to the line wherever the hand goes. */
    find(px, py, on) {
      if (!on && (py > L.BASE + 14 || py < L.BASE - L.HIGH - 30 || px < L.X0 - 24 || px > L.X1 + 24)) return null;
      const f = L.hourAt(px); return { f, h: Math.min(LAST_HOUR, Math.floor(f)) };
    },
    hourOn(px, py) { let a = Math.atan2(DIAL.base - py, px - DIAL.cx); if (a < -Math.PI / 2) a = Math.PI; if (a < 0) a = 0; return H0 + (1 - a / Math.PI) * HN; },
    /* The hour of the day's arc a point is over, when it is on the session. */
    onSession(px, py) {
      const x = W.byDay[ui.day], r = Math.hypot(px - DIAL.cx, py - DIAL.base); if (!x || py > DIAL.base + 12 || Math.abs(r - DIAL.r) > 30) return null;
      const h = this.hourOn(px, py); return h > x.start - .3 && h < x.end + .3 ? h : null;
    },
    down(e) {
      const [px, py] = toPlate(e);
      if (ui.step === 0) { const q = this.find(px, py); return !!q && this.begin(q); }
      const h = ui.step === 2 ? this.onSession(px, py) : null; if (h == null) return false;
      const x = W.byDay[ui.day]; this.drag = { mode: "move", i: D.indexOf(ui.day), s: x.session, off: h - x.start, at: x.start }; return true;
    },
    /* A stroke starts. A day off comes back first. */
    begin(q) {
      const d = ui.sel = cur(); ui.peek = null;
      if (isOff(d)) { remember(copy()); routine.setDayUnavailable(d, false); changed(true); announce(DayOfWeek.name[d] + " back"); return false; }
      this.hx = q.f ?? q.h + .5; this.drag = { mode: H.busy(routine, d, q.h) ? "free" : "busy", d, h0: q.h, key: "", was: copy() }; this.stroke(q.h); return true;
    },
    stroke(h) {
      const g = this.drag, a = Math.min(g.h0, h), b = Math.max(g.h0, h), key = a + "," + b; if (key === g.key) return;
      g.key = key; g.range = [a, b + 1];
      for (let k = H0; k <= LAST_HOUR; k++) {
        const want = k >= a && k <= b ? g.mode === "busy" : g.was.busy.has(g.d + k);
        if (want !== H.busy(routine, g.d, k)) { if (want) routine.markBusy(g.d, k); else routine.clearSlot(g.d, k); }
      }
      g.say = DayOfWeek.name[g.d] + ", " + HH(a) + " to " + HH(b + 1) + ": " + (g.mode === "busy" ? "busy." : "yours again."); ui.dirty = true; paint();
    },
    move(e) {
      const [px, py] = toPlate(e), g = this.drag;
      if (g && g.mode === "move") {
        g.at = clamp(this.hourOn(px, py) - g.off, H0, 24 - W.byDay[ui.day].hours); pad.style.cursor = "grabbing";
        const at = Math.round(g.at); if (at !== g.s.startHour && routine.startsFor(g.s, g.s.day).includes(at)) { routine.moveSession(g.s, g.s.day, at); paint(); }
      } else if (g) { const q = this.hot = this.find(px, py, true); this.hx = q.f; this.stroke(q.h); }
      else if (ui.step === 0) { const q = this.hot = this.find(px, py); if (q) this.hx = q.f; pad.style.cursor = q ? "pointer" : "default"; }
      else if (ui.step === 2) pad.style.cursor = this.onSession(px, py) != null ? "grab" : "default";
    },
    up() { const g = this.drag; if (!g) return; this.drag = null; if (g.mode === "move") { render(); announce("At " + HH(g.s.startHour)); } else { remember(g.was); changed(true); announce(g.say); } },
    leave() { if (!this.drag) this.hot = null; }
  };

  /* ---------------------------------- words ---------------------------------- */
  const link = (label, act, extra = "") => '<button type="button" class="nr-link" data-act="' + act + '"' + extra + '>' + label + '</button>';
  const eyebrow = name => '<p class="eyebrow"><span class="n">' + STAGE_NUMERALS.plan + '</span> / Week plan · ' + name + '</p>';
  /** An hour of the day in hand, for a screen reader walking the line. */
  function readout(h) {
    const d = cur(), x = W.byDay[d], n = DayOfWeek.name[d]; if (isOff(d)) return n + " is off. Press to bring it back.";
    return n + ", " + HH(h) + ": " + (x && h >= x.start && h < x.end ? "we’d train " + x.name + " here." : H.busy(routine, d, h) ? "busy. Press to let it up." : "yours.");
  }

  function hoursHtml() {
    const val = k => ui.preview && ui.preview.key === k ? ui.preview.value : routine[TERMS[k].prop] || DEFAULT_EXPERIENCE;
    const word = (k, end = "") => '<span class="ln-w"><button type="button" class="nr-word" data-act="open" data-k="' + k + '" aria-expanded="' + (ui.open === k) + '">' + termWords(k, val(k)) + '</button>' + end + '</span>';
    const d = cur(), n = DayOfWeek.name[d], off = isOff(d), kin = H.kin(d), x = W.byDay[d], free = !off && !H.runs(routine, d).length, fresh = D.every(t => !H.key(routine, t));
    // A day with nothing on it says what to do; one with hours says where else they could go.
    const acts = free ? '<p class="ln-hint">Press the line down over ' + (fresh ? "your" : n + "’s") + ' busy hours, or ' + link("take " + n + " off", "off", ' data-k="1"') + '.</p>'
      : '<p class="ln-acts">' + (differ(d, kin) ? link(kin.length > 2 ? "Same every weekday" : "Same all weekend", "same", ' data-k="kin"') : "") + (!off && differ(d, D) ? link("Same every day", "same", ' data-k="all"') : "") + link(off ? "Bring " + n + " back" : "Take " + n + " off", "off", ' data-k="' + (off ? 0 : 1) + '"') + '</p>';
    const names = D.map(d => {
      const x = W.byDay[d], told = isOff(d) ? "off" : H.runs(routine, d).length ? "busy " + H.runs(routine, d).map(([a, b]) => HH(a) + " to " + HH(b)).join(", ") : "free";
      return '<button type="button" data-act="sel" data-d="' + d + '" aria-pressed="' + (d === ui.sel) + '"' + (d === cur() ? " data-cur" : "") + ' aria-label="' + DayOfWeek.name[d] + ", " + told + (x ? ", training " + esc(x.name) + " at " + HH(x.start) : "") + '">' +
        '<span>' + DayOfWeek.name[d] + '</span><i>' + (x ? x.fams.map(f => '<b style="background:var(--' + f + ')"></b>').join("") : "") + '</i><span>' + H.short(routine, d) + '</span></button>';
    }).join("");
    return '<div class="ln-ask">' + eyebrow("Your hours") + '<h1 class="nr-q" id="plan-title" tabindex="-1">When are<br>you <em>busy?</em></h1><p class="ln-acts">' + (ui.past.length ? link("Undo", "undo") : "") + (fresh ? "" : link("Start over", "clear")) + '</p></div>' +
      '<div class="ln-busy"><p' + (x ? ' style="color:var(--' + x.fams[0] + ')"' : "") + '>' + n + '</p><p>' + H.say(routine, d) + '</p>' + acts + '</div>' +
      '<div class="ln-names" role="group" aria-label="The day the line shows">' + names + '</div>' +
      '<div class="ln-terms"><p class="ln-say">Training ' + word("days") + " a week, " + word("len") + " each, " + word("win", ",") + " " + word("split", ".") + '<span>I’ve trained ' + word("exp", ",") + ' in bed by ' + word("bed", ".") + '</span></p>' + underTerms() + '</div>';
  }
  /* Under the sentence, one thing at a time: the open word's options, why no week could be built, or whether it all fits. */
  function underTerms() {
    const k = ui.open, fit = fitNote(W.fit), bad = ui.status && ui.status.kind === "err" ? ui.status.text : fit && !routine.availableDays().length ? fit.text : "";
    if (k) {
      const on = v => v === (routine[TERMS[k].prop] || DEFAULT_EXPERIENCE);
      return '<div class="ln-opts" data-k="' + k + '" role="radiogroup" aria-label="' + TERMS[k].name + '">' + TERMS[k].options.map(([v, label]) => '<button type="button" role="radio" class="nr-pick" data-act="pick" data-k="' + k + '" data-v="' + v + '" aria-checked="' + on(v) + '" tabindex="' + (on(v) ? 0 : -1) + '"><span class="nr-pick-l">' + label + '</span></button>').join("") + '</div>';
    }
    if (bad) return '<p class="ln-note" data-warn>' + esc(bad) + '</p>';
    return fit ? '<p class="ln-note"' + (fit.warn ? " data-warn" : "") + '>' + (ui.notes ? esc(fit.text) : fit.short ? "Room for " + W.fit.room + " of your " + W.fit.wanted + " days (estimate)." : W.fit.focusStuck.length ? esc(focusNote(W.fit, false)) : fit.warn ? "Not everything fits yet (estimate)." : "It all fits (estimate).") + " " + link(ui.notes ? "Less" : "Why", "notes", ' aria-expanded="' + ui.notes + '"') + '</p>' + bedNote() : "";
  }
  /** That bedtime holds the last meal earlier than Nutrition has it. */
  const bedNote = () => { const n = routine.nutrition; return n.mealsInWeek && n.heldByBed ? '<p class="ln-note">Your last meal moves to ' + HH(n.latestMeal) + ", an hour before bed.</p>" : ""; };

  function weekHtml() {
    const g = [...routine.sessions].sort(byWeekOrder), n = routine.nutrition, sets = g.reduce((t, s) => t + (s.workout ? s.workout.sets : 0), 0);
    const times = [...new Set(routine.weeklyVolume().rows.map(r => r.times).filter(Boolean))].sort((a, b) => a - b), often = { 1: "once", 2: "twice", 3: "three times" };
    const sub = NUMBER_WORDS[g.length] + (g.length === 1 ? " session " : " sessions ") + termWords("win", routine.preferredWindow) + (times.length ? ", each muscle " + times.map(t => often[t] || NUMBER_WORDS[t].toLowerCase() + " times").join(", ").replace(/, ([^,]*)$/, " or $1") + " a week." : ".");
    const hrs = Math.round(g.reduce((t, s) => t + sessionMinutes(s), 0) / 30) / 2, stats = [[hrs, hrs === 1 ? "hour" : "hours"], [sets, "hard sets"]];
    if (n.inWeek) stats.push([thousands(n.kcal), "kcal a day"], [n.protein + " g", "protein a day"]);
    const gaps = weekGaps().filter(Boolean), notes = gaps.length ? gaps : ui.status && ui.status.kind === "warn" ? [ui.status.text] : [];
    const older = olderNote();
    return '<div class="ln-top"><div>' + eyebrow("Your week") + '<h1 class="ln-title" id="plan-title" tabindex="-1">Your <em>week.</em></h1><p class="ln-sub">' + esc(sub) + '</p>' +
        (notes.length ? '<p class="ln-note" data-warn>Some targets fall short this week (estimate). ' + link(ui.notes ? "Hide" : "Why", "notes", ' aria-expanded="' + ui.notes + '"') + '</p>' : "") + (notes.length && ui.notes ? '<div class="ln-notes">' + notes.map(t => "<p>" + esc(t) + "</p>").join("") + '</div>' : "") + (older ? '<p class="ln-note ln-older">' + esc(older) + '</p>' : "") + '</div>' +
      '<div class="ln-stats"><div>' + stats.map(([a, b]) => '<p><b>' + a + '</b><span>' + b + '</span></p>').join("") + '</div><p>Estimates. Open a day, or carry it to another.</p></div></div>' +
      '<div class="ln-cols">' + D.map(columnHtml).join("") + '</div><div class="ln-dayword" aria-hidden="true"></div>';
  }
  function columnHtml(d, i) {
    const x = W.byDay[d], C = S.carry, why = C && i !== C.i ? whyNot(C.s, d) : null, at = C && C.to === i && i !== C.i ? why || "Here, " + HH(startOn(C.s, d)) : "";
    const tag = x ? "button" : "div", before = W.byDay[prevDay(d)], sets = {}; for (const e of entriesOf(x)) sets[famOf(e)] = (sets[famOf(e)] || 0) + e.sets;
    const load = x ? '<span class="ln-time">' + HH(x.start) + " to " + HH(x.end) + '</span><span class="ln-name" style="--c:var(--' + x.fams[0] + ')">' + esc(x.name) + '</span>' +
        '<span class="ln-bar">' + x.fams.map(f => '<i style="flex:' + (sets[f] || 1) + '; background:var(--' + f + ')"></i>').join("") + '</span>' +
        entriesOf(x).map(e => '<span class="ln-ex"><i style="background:var(--' + famOf(e) + ')"></i><span>' + esc(e.exercise.name) + '</span><span>' + e.sets + " × " + esc(e.reps) + '</span></span>').join("") +
        '<span class="ln-tot">' + (x.session.workout ? x.session.workout.sets : 0) + " hard sets, " + sessionMinutes(x.session) + " min</span>"
      : '<span class="ln-time">&nbsp;</span><span class="ln-name">' + (isOff(d) ? "Off" : "Rest") + '</span><span class="ln-why">' + esc(isOff(d) ? "The day is yours." : before ? "Recovering from " + DayOfWeek.name[prevDay(d)] + ": " + before.muscles.map(m => m.name.toLowerCase()).join(", ") + "." : "") + '</span>';
    return '<' + tag + (x ? ' type="button" data-act="day"' : "") + ' class="ln-col" data-d="' + d + '" data-i="' + i + '"' + (x ? "" : " data-rest") + (why ? " data-no" : "") + (C && C.i === i ? ' data-carried style="--dx:' + C.dx.toFixed(1) + 'px"' : "") + (x ? ' aria-label="Open ' + DayOfWeek.name[d] + ": " + esc(x.name) + '"' : "") + '>' +
      '<span class="ln-day">' + DayOfWeek.label[d] + '</span>' + (at ? '<span class="ln-at"' + (why ? " data-warn" : "") + '>' + esc(at) + '</span>' : "") + '<span class="ln-load">' + load + '</span></' + tag + '>';
  }
  /* The day pointed at is written large under its list, as large as the space there allows. */
  function dayWord() {
    // A day with a long list comes forward less, so it stays off the footer.
    for (const c of ro.querySelectorAll(".ln-col")) S.p[+c.dataset.i].near = clamp(462 / (24 + c.querySelector(".ln-load").offsetHeight) - 1, .03, NEAR);
    const el = ro.querySelector(".ln-dayword"), d = S.carry ? null : ui.hoverDay, x = d && W.byDay[d], col = x && ro.querySelector('.ln-col[data-d="' + d + '"]'), end = col && col.querySelector(".ln-tot");
    if (!end) { el.style.opacity = 0; return; }
    const name = DayOfWeek.name[d], i = +col.dataset.i, under = 348 + (252 + 120 + end.offsetTop + end.offsetHeight - 348) * (1 + S.p[i].near), size = clamp((800 - under) / .92, 44, 150), half = .45 * name.length * size / 2;
    Object.assign(el.style, { left: clamp(WX + COL * (i + .5), 48 + half, 1392 - half) + "px", top: (806 - size * .92) + "px", fontSize: size.toFixed(1) + "px", color: "var(--" + x.fams[0] + ")", opacity: under > 760 ? 0 : 1 }); el.textContent = name;
  }

  /* The line under the days: what can be done here, or the note of the exercise pointed at. */
  const dayTell = () => { const e = ui.hoverEx >= 0 && W.byDay[ui.day] && W.byDay[ui.day].session.workout, en = e && e.entries[ui.hoverEx]; return en && en.exercise.note || "Slide the hour, or press another day. Press a stripe for another exercise."; };
  function dayHtml() {
    const d = ui.day, x = W.byDay[d], s = x.session, to = ui.moveHover !== d && ui.moveHover, why = to ? whyNot(s, to) : null, n = routine.nutrition;
    const sign = (v, glyph, label) => '<button type="button" class="sign-btn" data-act="hour" data-v="' + v + '" aria-label="' + label + '">' + signGlyph(glyph) + '</button>';
    const bands = P.of(entriesOf(x)).map(({ entry: e, nth, y, h }) => {
      const m = MUSCLE_BY_ID.get(e.muscleId).name, name = e.exercise.name, z = clamp(h * .36, 17, 28) * (name.length > 24 ? .86 : 1);
      return '<button type="button" class="ln-band" data-act="swap" data-j="' + nth + '" style="left:' + P.X + 'px; top:' + y.toFixed(1) + 'px; height:' + h.toFixed(1) + 'px; --z:' + z.toFixed(1) + 'px"' + (h < 50 ? " data-slim" : "") + ' aria-label="' + esc(name + ", " + e.sets + " sets of " + e.reps + ". Swap for another " + m.toLowerCase() + " exercise") + '">' +
        '<span>' + esc(name) + '</span><span><b>' + (["1st", "2nd", "3rd"][nth] || nth + 1 + "th") + '</b>' + e.sets + " × " + esc(e.reps) + '<em>' + esc(m) + '</em></span></button>';
    }).join("");
    return bands + '<div class="ln-what">' + eyebrow(DayOfWeek.name[d]) + '<h1 class="ln-title" id="plan-title" tabindex="-1" style="font-size:' + Math.min(80, 1200 / x.name.length).toFixed(0) + 'px">' + esc(x.name) + '</h1><p class="ln-sub">' + (s.workout ? s.workout.sets : 0) + " hard sets, about " + sessionMinutes(s) + ' minutes by estimate.</p></div>' +
      '<div class="ln-when"><p class="ln-clock">at ' + HOUR_WORDS[x.start] + '.</p><p class="ln-turn">' + sign(-1, "earlier", "An hour earlier") + '<span>' + HH(x.start) + " to " + HH(x.end) + '</span>' + sign(1, "later", "An hour later") + '</p></div>' +
      '<div class="ln-move"><p class="ln-days">' + D.map(t => { const w = whyNot(s, t); return '<button type="button" data-act="to" data-d="' + t + '"' + (t === d ? ' aria-current="true"' : w ? ' aria-disabled="true"' : "") + ' aria-label="' + DayOfWeek.name[t] + (w ? ": " + w.toLowerCase() : "") + '">' + DayOfWeek.label[t] + '</button>'; }).join("") + '</p>' +
        '<p class="ln-tell"' + (why ? " data-warn" : "") + '>' + (why ? DayOfWeek.name[to] + ": " + why.toLowerCase() + "." : to ? "Move it to " + DayOfWeek.name[to] + ", " + HH(startOn(s, to)) + "." : esc(dayTell())) + '</p>' +
        '<p class="ln-acts">' + link("Back to the week", "go", ' data-k="1"') + link("Remove this session", "remove") + (n.inWeek ? link(n.showMeals ? "Hide the meals" : "Show the meals", "meals") : "") + '</p></div>';
  }

  /* The footer's index: the hours, the week, and a block a training day in its families' colours. */
  function footHtml() {
    const one = (act, label, title, art, on, data) => '<button type="button" data-act="' + act + '"' + data + ' title="' + title + '" aria-label="' + title + '"' + (on ? ' aria-current="step"' : "") + '><svg width="30" height="24" viewBox="-15 -12 30 24" aria-hidden="true">' + art + '</svg><span>' + label + '</span></button>';
    return one("go", "Hours", "When you are busy", '<path d="M-14 6C-6 6 -7 -6 0 -6C7 -6 6 6 14 6" style="fill:none; stroke:var(--ink-faint); stroke-width:1.6; stroke-linecap:round"></path>', ui.step === 0, ' data-k="0"') +
      one("go", "Your week", rebuild() ? "Build your week" : "Your week", '<path d="M-11 6a11 11 0 0 1 22 0" style="fill:none; stroke:var(--ink-faint); stroke-width:1.4"></path><path d="M1 -5a11 11 0 0 1 7 3.2" style="fill:none; stroke:var(--ink-soft); stroke-width:3.6; stroke-linecap:round"></path>', ui.step === 1, ' data-k="1"') +
      (ui.step || !rebuild() ? trainDays() : []).map(d => {
        const b = routine.sessions.find(s => s.day === d).block, fams = blockFamilies(b), n = fams.length;
        return one("day", DayOfWeek.label[d], DayOfWeek.name[d] + ", " + esc(blockName(b)), fams.map((f, j) => '<rect x="-8" y="' + (-6 + 12 * j / n) + '" width="16" height="' + 12 / n + '" style="fill:var(--' + f + ')"></rect>').join(""), ui.step === 2 && ui.day === d, ' data-d="' + d + '"');
      }).join("");
  }

  /* ---------------------------------- painting ---------------------------------- */
  const shownDay = () => W.byDay[ui.step === 2 ? ui.day : ui.hoverDay];
  /* Whether most of the day's sets are behind; before there are sets, most of its muscles. */
  function showsBack() {
    const x = shownDay(); if (!x) return false;
    const es = entriesOf(x), all = es.length ? es.map(e => [e.muscleId, e.sets]) : x.ids.map(id => [id, 1]), sum = l => l.reduce((t, [, n]) => t + n, 0);
    return sum(all.filter(([id]) => BEHIND.has(id))) * 2 > sum(all);
  }
  /* The day's muscles as Targets marks a selection; the one whose stripe is pointed at, as one pointed at there. */
  function look() {
    const x = W && shownDay(), e = x && ui.step === 2 && entriesOf(x)[ui.hoverEx];
    return x ? { ids: x.ids, selected: true, pointed: e ? e.muscleId : null } : null;
  }
  /** The body's muscles, and the day's name between its legs. */
  function light() {
    if (!live()) return;
    const l = look(); if (typeof figure === "object") figure.setHighlight(l && l.ids, l || undefined);
    const d = ui.step === 2 ? ui.day : null, x = d && W.byDay[d]; ghost(d ? DayOfWeek.name[d] : null, x ? x.fams[0] : "", "");
    if (!d) return;
    // The name takes the shade of the muscle the day trains most. Not the calves': their stripe runs behind it.
    const n = {}; for (const e of entriesOf(x)) if (e.muscleId !== "calves") n[e.muscleId] = (n[e.muscleId] || 0) + e.sets;
    const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; S.palette();
    Stages.root.style.setProperty("--ln-word", top ? rgb(S.c.m[top]) : "var(--fam)");
  }
  function paint() {
    if (ui.step === 2 && !routine.sessions.some(s => s.day === ui.day)) ui.step = 1;
    W = readWeek(); S.sync();
    if (ui.step) for (const a of ["tabindex", "role", "aria-label"]) pad.removeAttribute(a);
    else { pad.tabIndex = 0; pad.setAttribute("role", "application"); pad.setAttribute("aria-label", "The hours of " + DayOfWeek.name[cur()] + ". Left and right walk the hours, Space presses one down or lets it up, Shift with an arrow runs on. Up and down change the day."); }
    morph(ro, [hoursHtml, weekHtml, dayHtml][ui.step]()); ro.classList.toggle("is-carrying", !!S.carry);
    if (ui.step === 1) dayWord();
    morph(foot, footHtml()); foot.hidden = Stages.narrow;
    light(); if (live()) Stages.paintFooter();
  }
  renderWeek = paint;

  /* -------------------------------- changes --------------------------------- */
  /** After a change to the hours (which the built week no longer follows) or to anything else. */
  function changed(hours) { if (hours) ui.dirty = true; ui.status = null; render(); }
  /** Goes to a step, building the week on the way from the hours if it has to. */
  function turnTo(step, day) {
    if (step === ui.step && (step !== 2 || day === ui.day)) return;
    S.building = step === 1 && ui.step < 1;
    let said = ["Your hours", "Your week", DayOfWeek.name[day]][step];
    if (S.building && rebuild()) {
      const r = generateWeek(); ui.status = { text: r.text, kind: r.placed ? r.kind : "err" }; saveRoutine(routine);
      if (!r.placed) { S.building = false; paint(); announce(r.text); return; }
      ui.dirty = false; said += ". " + r.text;
    }
    Object.assign(ui, { step, hoverDay: null, front: null, hoverEx: -1, moveHover: null, notes: false, open: null, preview: null, peek: null }); if (day) ui.day = day;
    Object.assign(S, { stepT: S.clock, swapT: S.clock, here: S.still, roA: S.still ? 1 : 0, hot: null, drag: null, carry: null, hold: null }); ro.style.opacity = S.roA; pad.style.cursor = "default";
    paint(); Stages.remember();
    announce(said);
  }
  /** One step along the walk: the hours, the week, then each training day. False at either end. */
  function walk(dir) {
    const days = trainDays(), to = ui.step + (ui.step === 2 ? days.indexOf(ui.day) : 0) + dir;
    if (to < 0 || to > Math.max(1, days.length + 1)) return false;
    if (to < 2) turnTo(to); else turnTo(2, days[to - 2]);
    return true;
  }
  function click(e) {
    if (S.carried) { S.carried = false; return; }
    const b = e.target.closest("button[data-act]"); if (!b || Stages.busy) return;
    const { act, k, d } = b.dataset, x = W.byDay[ui.day], s = ui.step === 2 && x ? x.session : null, q = cur();
    if (act === "go") turnTo(Number(k));
    else if (act === "day") turnTo(2, d);
    else if (act === "open") { ui.open = ui.open === k ? null : k; ui.preview = null; paint(); }
    else if (act === "pick") { routine[TERMS[k].prop] = TERMS[k].options.find(o => String(o[0]) === b.dataset.v)[0]; ui.preview = null; changed(); announce(b.textContent); }
    // A pointer has chosen the day by the time it clicks (below); this is the keyboard's press.
    else if (act === "sel") { if (e.detail === 0) { ui.sel = d; ui.peek = null; paint(); announce(DayOfWeek.name[d] + ": " + H.say(routine, d)); } }
    else if (act === "off") { ui.sel = q; remember(copy()); routine.setDayUnavailable(q, k === "1"); changed(true); announce(DayOfWeek.name[q] + (k === "1" ? " off" : " back")); }
    else if (act === "same") { const was = copy(); ui.sel = q; remember(was); put(was, k === "all" ? D : H.kin(q), q); changed(true); announce((k === "all" ? "Every day" : H.kin(q).length > 2 ? "Every weekday" : "The weekend") + ": " + H.say(routine, q)); }
    else if (act === "undo") { const was = ui.past.pop(); if (was) { put(was); changed(true); announce("Undone"); } }
    else if (act === "clear") { remember(copy()); put({ busy: new Set(), off: new Set() }); changed(true); announce("Every hour is yours"); }
    else if (act === "notes") { ui.notes = !ui.notes; paint(); }
    else if (act === "meals") { const n = routine.nutrition; n.showMeals = !n.showMeals; changed(); announce(n.showMeals ? "Meals shown" : "Meals hidden"); }
    else if (act === "hour" && s) { const t = routine.startsFor(s, s.day), n = Number(b.dataset.v) > 0 ? t.find(h => h > s.startHour) : t.filter(h => h < s.startHour).pop(); if (n != null) { routine.moveSession(s, s.day, n); render(); announce("At " + HH(n)); } }
    else if (act === "to" && s && d !== ui.day && !whyNot(s, d)) { routine.moveSession(s, d); saveRoutine(routine); turnTo(2, d); announce("Moved to " + DayOfWeek.name[d]); }
    else if (act === "remove" && s) { routine.removeSession(s); ui.dirty = true; saveRoutine(routine); turnTo(1); }
    else if (act === "swap" && s) {
      const w = s.workout, en = w.entries[Number(b.dataset.j)], pool = swapsFor(en.muscleId).filter(q => q === en.exercise || !w.has(q)), next = pool[(pool.indexOf(en.exercise) + 1) % pool.length];
      if (next && next !== en.exercise) { const was = en.exercise.name; w.replace(en, next); render(); announce(was + " swapped for " + next.name + (next.note ? ". " + next.note : "")); }
    }
  }
  ro.addEventListener("click", click); foot.addEventListener("click", click);

  /* ------------------------------ the days' names ------------------------------ */
  /* Pointing at a day's name makes the line that day. Going up from the name into the line keeps it; going anywhere else puts the line back. Pressed and run along the names, a day gives them its hours. */
  const inNames = el => el && el.closest && el.closest(".ln-names"), nameAt = e => inNames(e.target) && e.target.closest("button"), peek = d => { if (ui.peek !== d) { ui.peek = d; paint(); } };
  /* On the way up to the line the hand may cross other names: one of those is shown only if the hand stops on it. After a press, any other is. */
  const way = { at: 0, x: 0, y: 0, vx: 0, vy: 0, timer: 0, day: null, held: false };
  const rising = () => way.held || -way.vy > Math.abs(way.vx) * .12;
  const settle = d => { clearTimeout(way.timer); way.day = d; if (d) way.timer = setTimeout(() => { way.day = null; way.held = false; if (live() && !ui.step) peek(d); }, 220); };
  const heading = e => { const dx = e.clientX - way.x, dy = e.clientY - way.y, keep = e.timeStamp - way.at < 90 ? .6 : 0; if (dx || dy) Object.assign(way, { at: e.timeStamp, x: e.clientX, y: e.clientY, vx: way.vx * keep + dx, vy: way.vy * keep + dy }); };
  addEventListener("pointermove", e => { if (ui.step || !live()) return; heading(e); if (way.day && rising()) settle(way.day); }, true);
  ro.addEventListener("pointerover", e => {
    const b = ui.step ? null : nameAt(e); if (!b || S.sweep || S.drag || e.pointerType === "touch") return;
    heading(e); settle(null); const d = b.dataset.d; if (d === cur()) return;
    if (way.held || (inNames(e.relatedTarget) && rising())) settle(d); else peek(d);
  });
  ro.addEventListener("pointerout", e => {
    if (ui.step || !nameAt(e) || S.sweep || inNames(e.relatedTarget)) return;
    settle(null); way.held = false; if (!ui.peek) return;
    if (toPlate(e)[1] < NAMES + 8) { ui.sel = ui.peek; ui.peek = null; paint(); } else peek(null);
  });
  ro.addEventListener("pointerdown", e => {
    const b = ui.step ? null : nameAt(e); if (!b || e.button !== 0) return; settle(null); way.held = true;
    ui.sel = b.dataset.d; ui.peek = null; const i = D.indexOf(ui.sel); S.sweep = { i, j: i, was: copy() }; paint();
  });
  addEventListener("pointermove", e => {
    const g = S.sweep; if (!g) return;
    const j = clamp(Math.floor((toPlate(e)[0] - WX) / COL), 0, 6); if (j === g.j) return; g.j = j;
    put(g.was); put(g.was, D.slice(Math.min(g.i, j), Math.max(g.i, j) + 1), D[g.i]); ui.dirty = true; paint();
  });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { const g = S.sweep; S.sweep = null; if (g && g.j !== g.i) { remember(g.was); changed(true); announce(DayOfWeek.name[D[g.i]] + "’s hours given to " + DayOfWeek.name[D[g.j]]); } });

  /* ---------------------------------- the line ---------------------------------- */
  pad.addEventListener("pointerdown", e => { if (e.button === 0 && !Stages.busy && S.down(e)) try { pad.setPointerCapture(e.pointerId); } catch {} });
  pad.addEventListener("pointermove", e => { if (W) S.move(e); });
  pad.addEventListener("pointerup", () => S.up()); pad.addEventListener("pointercancel", () => S.up()); pad.addEventListener("pointerleave", () => S.leave());
  /* By keyboard the line is walked an hour at a time; Space presses or lets go, and Shift carries the stroke along. */
  pad.addEventListener("keydown", e => {
    if (ui.step || Stages.busy || e.ctrlKey || e.metaKey || e.altKey) return;
    const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key], other = { ArrowUp: -1, ArrowDown: 1 }[e.key], h = S.hot ? S.hot.h : 9, go = n => { S.hot = { h: n }; S.hx = n + .5; };
    if (side) { const n = S.hot ? clamp(h + side, H0, LAST_HOUR) : h; if (e.shiftKey) { if (!S.drag) S.begin({ h }); go(n); if (S.drag) S.stroke(n); } else { go(n); announce(readout(n)); } }
    else if (other) { ui.sel = D[(D.indexOf(cur()) + other + 7) % 7]; ui.peek = null; paint(); announce(DayOfWeek.name[ui.sel] + ": " + H.say(routine, ui.sel)); }
    else if (e.key === " " || e.key === "Enter") { go(h); S.begin({ h }); S.up(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  pad.addEventListener("keyup", e => { if (e.key === "Shift" && !ui.step) S.up(); });
  pad.addEventListener("focus", () => { if (!ui.step && pad.matches(":focus-visible")) { S.hot = { h: 9 }; S.hx = 9.5; announce(readout(9)); } });
  pad.addEventListener("blur", () => { S.up(); S.leave(); });

  /* What is pointed at, or has the focus: a chooser's option, a day of the week, a stripe, a day to move to. */
  const point = e => {
    const to = e.type === "pointerout" || e.type === "focusout" ? e.relatedTarget : e.target, el = to && to.closest && ro.contains(to) ? to : null, at = q => el && el.closest(q);
    const opt = at('[data-act="pick"]'), col = at(".ln-col"), band = at(".ln-band"), move = at('[data-act="to"]'), v = opt && opt.dataset.v, key = opt && opt.dataset.k;
    if ((ui.preview ? ui.preview.key + ui.preview.value : "") !== (opt ? key + v : "")) { ui.preview = opt ? { key, value: TERMS[key].options.find(o => String(o[0]) === v)[0] } : null; paint(); }
    if (ui.step === 1 && !S.carry) { ui.front = col ? col.dataset.d : null; const d = col && W.byDay[col.dataset.d] ? col.dataset.d : null; if (d !== ui.hoverDay) { ui.hoverDay = d; light(); dayWord(); } }
    if (ui.step === 2) { const j = band ? +band.dataset.j : -1, m = move ? move.dataset.d : null; if (j !== ui.hoverEx) { ui.hoverEx = j; light(); const p = ro.querySelector(".ln-tell"); if (p && !ui.moveHover) p.textContent = dayTell(); } if (m !== ui.moveHover) { ui.moveHover = m; paint(); } }
  };
  for (const t of ["pointerover", "pointerout", "focusin", "focusout"]) ro.addEventListener(t, point);

  /* On the built week a session is carried to another day. */
  ro.addEventListener("pointerdown", e => {
    S.carried = false; const c = e.target.closest("button.ln-col"); if (ui.step !== 1 || !c || e.button !== 0) return;
    const i = +c.dataset.i; S.hold = { i, x: toPlate(e)[0], s: W.byDay[D[i]].session };
  });
  addEventListener("pointermove", e => {
    const h = S.hold; if (!h) return;
    const x = toPlate(e)[0], dx = x - h.x; if (!S.carry && Math.abs(dx) < 7) return;
    S.carry = { i: h.i, s: h.s, dx, to: clamp(Math.floor((x - WX) / COL), 0, 6) }; paint();
  });
  const drop = lands => {
    const C = S.carry; S.hold = null; if (!C) return;
    S.carry = null; S.carried = true; setTimeout(() => { S.carried = false; }, 60);   // the click that ends a carry opens nothing
    const to = D[C.to];
    if (lands && C.to !== C.i && !whyNot(C.s, to) && routine.moveSession(C.s, to)) {
      // What was carried lands from where the hand left it.
      const a = S.p[C.i], b = S.p[C.to]; b.slide = C.dx - (C.to - C.i) * COL; b.sa = 1; b.s0 = a.s0; b.s1 = a.s1; a.slide = 0; a.sa = 0;
      ui.hoverDay = ui.front = to; announce("Moved to " + DayOfWeek.name[to]); render();
    } else paint();
  };
  addEventListener("pointerup", () => drop(true)); addEventListener("pointercancel", () => drop(false));

  /* The wheel takes one step a gesture, and is held until the gesture is over, as on Nutrition. */
  const Q = { acc: 0, edge: 0, locked: false, last: 0, dir: 0, peak: 0, low: 0 };
  sec.addEventListener("wheel", e => {
    if (!live() || Stages.busy || Stages.narrow || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || S.drag || S.carry) return;
    const now = performance.now(), dir = Math.sign(e.deltaY), mag = Math.abs(e.deltaY), gap = now - Q.last;
    if (!dir) return;
    Q.last = now;
    if (Q.locked) {
      if (mag >= Q.peak) Q.peak = Q.low = mag; else Q.low = Math.min(Q.low, mag);
      if (gap > 160 || dir !== Q.dir || (Q.low < Q.peak / 2 && mag > Q.low * 2.5 && mag > 8)) { Q.locked = false; Q.acc = Q.edge = 0; }
    }
    if (Q.locked) return;
    const hold = () => { Q.locked = true; Q.dir = dir; Q.peak = Q.low = mag; };
    if (ui.step === 0 && dir < 0) {
      if (gap > STAGE_WHEEL.gap) Q.edge = 0;
      Q.edge += e.deltaY;
      if (Math.abs(Q.edge) > STAGE_WHEEL.threshold) { Q.edge = 0; hold(); Stages.wheelAt = now; Stages.spent = true; Stages.back(); }
      return;
    }
    if (Math.sign(Q.acc) !== dir) Q.acc = 0;
    Q.acc += e.deltaY;
    if (Math.abs(Q.acc) > 46) { walk(dir); Q.acc = 0; hold(); }
  }, { passive: true });
  addEventListener("keydown", e => {
    if (!live() || Stages.busy || Stages.opening || Stages.narrow || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target, side = { ArrowLeft: -1, ArrowUp: -1, PageUp: -1, ArrowRight: 1, ArrowDown: 1, PageDown: 1 }[e.key];
    if (e.key === "Escape" && (ui.open || ui.notes)) { Object.assign(ui, { open: null, preview: null, notes: false }); paint(); return; }
    if (!side || (t.closest && (t.closest(".masthead") || t.closest("[role=radiogroup]")))) return;
    e.preventDefault(); walk(side);
  });

  /* -------------------------------- each frame -------------------------------- */
  let raf = 0, last = 0, leftAt = 0, refit = true, drawn = "";
  function loop(now) {
    raf = 0;
    if (!live()) { if (!leftAt) leftAt = now; if (now - leftAt > 900) { leftAt = 0; last = 0; S.ws = ""; return; } } else leftAt = 0;
    raf = requestAnimationFrame(loop);
    if (Stages.opening) { last = 0; return; }
    const dt = clamp(now - (last || now), 0, 100); last = now;
    if (refit) { refit = false; drawn = ""; fitPlate(); }
    try { S.palette(); S.frame(dt); const k = S.key(); if (k !== drawn) { drawn = k; S.draw(); } if (live() && !Stages.narrow) S.film(); }
    catch (err) { if (!loop.err) { loop.err = 1; console.warn("Week plan: " + err.message + " " + err.stack); } }
  }
  addEventListener("resize", () => { refit = true; if (live()) paint(); });
  cv.addEventListener("contextrestored", () => { drawn = ""; });   // given back empty
  new ResizeObserver(() => { refit = true; }).observe(sec);

  /* The camera a change of stage travels to; filmAt moves its end onto the stripes' figure as it goes. */
  SCULPTURE_SHOTS["plan-stripes"] = { az: 0, el: 0, ty: 79, d: 700, sx: .4, sy: .52, fov: 34 };
  Stages.register("plan", {
    arrive() {
      away = false;
      // A reload opens where the user was; any other arrival starts at the hours, a week already built or not (the footer's index reaches it).
      const at = /^(?:s([01])|d([A-Z]{3}))$/.exec(Stages.at || "");
      Object.assign(ui, { step: 0, hoverDay: null, front: null, hoverEx: -1, moveHover: null, notes: false, open: null, preview: null, peek: null });
      if (at && at[2] && trainDays().includes(at[2])) { ui.step = 2; ui.day = at[2]; } else if (at && at[1] === "1" && built()) ui.step = 1;
    },
    enter() { S.reset(); S.building = false; S.stepT = S.clock; S.swapT = S.clock - 1e4; S.here = true; ro.style.opacity = "0"; refit = true; fitPlate(); paint(); if (!raf) raf = requestAnimationFrame(loop); },
    place: () => ui.step === 2 ? "d" + ui.day : "s" + ui.step,
    shot: () => Stages.narrow ? "plan" : "plan-stripes",
    dim: () => Stages.narrow ? 0 : S.fig,
    highlight: look,
    wheel: () => Stages.narrow,
    focus: () => $("plan-title"),
    footer() {
      // Each way names where it leads.
      const days = trainDays().map(d => DayOfWeek.name[d]), i = trainDays().indexOf(ui.day), s = ui.step;
      return { back: s === 0 ? "Nutrition" : s === 1 ? "Your hours" : days[i - 1] || "Your week", next: s === 0 ? (rebuild() ? "Build your week" : "Your week") : s === 1 ? days[0] || "" : days[i + 1] || "", hint: s < 2 ? "or scroll" : "" };
    },
    onNext() { walk(1); return true; },
    onBack() { if (walk(-1)) return true; },
    rest() { away = true; emptyCanvases(cv); }
  });
})();
