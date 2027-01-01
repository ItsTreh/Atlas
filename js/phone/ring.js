/* ATLAS on a phone: II / Measure.

   One band of colour goes round the marble. It hangs over the crown for the
   height, lies round the waist for the weight, is a dial on the floor for the
   years and turns at the hips for the sex; what has been given stays on it as a
   stripe. At rest the stripes unroll into the resting burn, each term an arc as
   long as what it adds. The desktop's ring (js/measure-ring.js, measure-view.js)
   made again for a tall screen: it runs off both sides, the number stands on
   it, large, and the thumb takes hold of it.

   It comes out of Training focus: the week's sets shoot across the screen and
   are wound into the ring (from 1 to 0 in `weft`). */
"use strict";
Ring = (() => {
  const { TAU, RAD, COLOUR, LIGHT, GROUND, SOFT, INK, mixc, rgb, fmt, P, spring, near, text, cb, cf } = Scene;
  const M = bodyMeasure, KEYS = ["stature", "mass", "years", "physis"], FACT = { stature: "cm", mass: "kg", years: "age", physis: "sex" };
  const PIG = { stature: "push", mass: "pull", years: "core", physis: "legs" }, NAME = { stature: "Height", mass: "Weight", years: "Years", physis: "Sex" };
  const MARBLE = RESTING_BURN.marble, STOPS = ["female", "unspecified", "male"], KG = KG_PER_LB;
  const THIN = 3, GAP = 1.2, SP = 1.15;             // a stripe already given, the ground between two, and between two names (radians)
  /* For each fact: the band in hand (how thick), and how far it leans out as it falls, so that it faces the camera. */
  const WIDE = [38, 30, 44, 26, 25], LEAN = [0, .55, 3, 0, .12];
  /* Where the band is: how high its middle, and how wide. */
  const CROWN = [9, 90], DIAL = [3, 56, 38, 1.55];
  const place = (i, H, kg) => [[H + CROWN[0], CROWN[1]], [.565 * H, MEASURE_RING.radiusOf(kg)], [DIAL[0], DIAL[1]], [.53 * H, 62], [.5 * H, 118]][i];
  /* From below, from above, from high over the floor, level, and from further off. */
  const SHOTS = [
    H => ({ az: -24, up: 6, off: 285, e: -17, x: .66, y: .735, fov: 66 }),
    (H, kg) => ({ az: 20, up: .565 * H + 88 + .46 * MEASURE_RING.radiusOf(kg), off: 104 + MEASURE_RING.radiusOf(kg) * 1.12, e: 32, x: .74, y: .55, fov: 60 }),
    H => ({ az: -26, up: 330, off: 210, e: 55, x: .5, y: .625, fov: 54 }),
    H => ({ az: -60, up: .53 * H - 30, off: 170, e: -8, x: .5, y: .81, fov: 54 }),
    H => ({ az: 16, up: .5 * H + 128, off: 330, e: 19, x: .5, y: .625, fov: 55 })
  ];
  /* Where the words over it need more room, the figure stands lower; and for someone tall the camera stands further off. */
  const shot = (i, H, kg) => {
    const s = SHOTS[i](H, kg), far = 1 + .9 * Math.max(0, H - 178) / 178, o = i === 1 || i > 2 ? place(i, H, kg)[0] : 0;
    s.up = o + (s.up - o) * far; s.off *= far;
    if (i === 3 && i === step) s.y += Math.max(0, low / Scene.H - 240 / 844);
    const c = Scene.eye(s);
    if (i === 2 && i === step) c.cy += Math.max(0, low + 34 - MEASURE_RING.project(MEASURE_RING.view(c), 0, H, 0).y);
    return c;
  };
  const Q = ["How tall do<br>you <em>stand?</em>", "What do<br>you <em>weigh?</em>", "How many <em>years?</em>", "Which <em>sex?</em>"];
  const HINT = ["Lift the ring, or lower it.", "Pull the ring wider, or in.", "Turn the ring, a block a year.", "Turn the ring.", "Spin the ring, or touch a colour."];
  const HINTS = [9, 6, 9.4, 4, 10], MID = [.62, .5, .5, .5];      // how large the hint is (cm), and where across the screen the words on the band stand
  const SEXN = { female: "Female", unspecified: "Not said", male: "Male" };
  const ftin = inch => { const t = Math.round(inch); return Math.floor(t / 12) + "′ " + (t % 12) + "″"; };

  let active = false, step = 0, clockIn = 0;
  let L = {}, w = {}, h = {}, fill = {}, bulge = {}, S = null, cam = null, D = null, hold = {}, used = {}, point = null, slip = 0;
  let weft = null, k5 = 0, sinceRest = 0, flat = 1, front = null;      // flat 0: gone down into the floor
  const own = k => k === "physis" ? M.sex != null : M[FACT[k]] != null, imp = () => M.units === "imperial";
  const cmOf = () => M.cm ?? MARBLE.cm, kgOf = () => M.kg ?? MARBLE.kg, ageOf = () => M.age ?? MARBLE.age;
  const sum = () => MEASURE_RING.arcs(restingBurn({ cm: L.H, kg: L.kg, age: L.age, sex: M.sex }).parts);
  const seam = () => sum().pos[0].len - .1;

  function set(k, v) {
    if (k === "stature") { v = clamp(imp() ? Math.round(v / 2.54) * 2.54 : Math.round(v), 120, 230); if (v === M.cm) return; M.set("cm", v); }
    else if (k === "mass") { v = clamp(imp() ? Math.round(v / KG) * KG : Math.round(v * 2) / 2, 30, 250); if (v === M.kg) return; M.set("kg", v); }
    else if (k === "years") { v = clamp(Math.round(v), 14, 99); if (v === M.age) return; M.set("age", v); navigator.vibrate?.(4); }
    else { v = STOPS[clamp(Math.round(v), 0, 2)]; if (v === M.sex) return; M.set("sex", v); navigator.vibrate?.(8); }
    used[step] = true; line();
  }

  /* ------------------------------------ words ------------------------------------ */
  const does = v => (v < 0 ? "takes " + fmt(-v) + " kcal off the estimate" : "adds " + fmt(v) + " kcal to the estimate");
  function lineHtml() {
    const K = KEYS[step], v = restingBurn(M).parts[step].v, cap = s => s[0].toUpperCase() + s.slice(1), undo = " " + Scene.act("clear", "Clear");
    if (K === "stature" || K === "mass") {
      const tall = K === "stature", other = tall ? (imp() ? Math.round(cmOf()) + " cm" : ftin(cmOf() / 2.54)) : imp() ? Math.round(kgOf() * 10) / 10 + " kg" : Math.round(kgOf() / KG) + " lb", unit = Scene.act("units", other);
      return own(K) ? "Or " + unit + ". " + cap(does(v)) + "." + undo : "Not given yet, so the marble’s counts. In " + Scene.act("units", tall ? (imp() ? "cm" : "feet") : imp() ? "kg" : "pounds") + "?";
    }
    if (K === "years") return own(K) ? cap(does(v)) + ": 5 for each year, an average between people, not what you lose each birthday." + undo : "Not given yet, so the marble’s thirty counts.";
    return "The equation has a male and a female version, 166 kcal apart, mostly for lean tissue. " + (own(K) ? cap(does(v)) + "." + undo : "Not chosen yet, so the midpoint counts.");
  }
  function line() { const p = Scene.card && Scene.card.querySelector(".rm-line"); if (p && step < 4) { const t = lineHtml(); if (p.innerHTML !== t) { p.innerHTML = t; under(); } } Scene.hands(); }
  /* The ring as a slider, and at rest each of its arcs as a button. */
  const unitOf = k => k === "stature" ? (imp() ? 2.54 : 1) : k === "mass" && imp() ? KG : 1;
  function hands() {
    const k = KEYS[step], u = unitOf(k); if (!k) return restingBurn(M).weighed ? KEYS.map(q => ({ k: q, label: "What " + NAME[q].toLowerCase() + " adds", on: point === q })) : [];
    const v = { stature: cmOf(), mass: kgOf(), years: ageOf(), physis: STOPS.indexOf(M.sex ?? "unspecified") }[k], [a, b] = LIMIT[k] || [0, 2];
    return [{ k, label: NAME[k], min: Math.ceil(a / u), max: Math.floor(b / u), value: Math.round(v / u), text: (k === "stature" ? (imp() ? ftin(v / u) : Math.round(v) + " cm") : k === "mass" ? Math.round(v / u * 2) / 2 + (imp() ? " pounds" : " kg") : k === "years" ? v + " years" : SEXN[STOPS[v]]) + (own(k) ? "" : ", not given yet") }];
  }
  let low = 0;                                                      // how far down the words over the figure come
  const askHtml = () => '<h1 class="rm-t" data-fit style="--fam:var(--' + PIG[KEYS[step]] + '-trace)">' + Q[step] + '</h1><p class="rm-line">' + lineHtml() + "</p>";
  function words(wait) {
    low = 0;
    if (step < 4) Scene.say(askHtml(), "ms ms-" + step, wait);
    else { Scene.say('<div class="rm-big"><span class="rm-num"></span></div><p class="rm-say"></p>' + Scene.next("III", "Nutrition"), "ms ms-4", wait); reads = null; readOut(); }
    under();
  }
  /* The lines that stand under a title, or under the great number. */
  function under() {
    const c = Scene.card; if (!c) return;
    const t = c.querySelector(".rm-t"), l = c.querySelector(".rm-line"), n = c.querySelector(".rm-big"), s = c.querySelector(".rm-say");
    if (step && t) { l.style.top = t.offsetTop + t.offsetHeight + 12 + "px"; low = Math.max(low, l.offsetTop + l.offsetHeight); }
    if (n) s.style.top = n.offsetTop + n.offsetHeight + 16 + "px";
  }
  /* At rest the great number says the whole, or the arc under the finger. */
  let reads = null, note = false;
  function readOut() {
    const c = Scene.card; if (!c || step < 4) return;
    const num = c.querySelector(".rm-num"), say = c.querySelector(".rm-say"), B = restingBurn(M), key = note ? "note" : point || "all";
    if (reads === key) return; reads = key;
    if (!B.weighed) { num.hidden = true; c.classList.add("ms-none"); say.innerHTML = "Weight counts the most, so there is <em>no estimate without it.</em><span class=\"rm-small\">" + Scene.act("weigh", "Give your weight") + "</span>"; say.style.top = ""; return; }
    num.hidden = false; c.classList.remove("ms-none");
    const p = point && B.parts.find(q => q.k === point), v = p ? Math.abs(p.v) : Math.round(B.total / 10) * 10, t = fmt(v);
    Scene.roll(num, t); fitNum(num); Scene.hands();
    const how = { stature: () => "6.25 × " + Math.round(cmOf()) + " cm", mass: () => "10 × " + Math.round(kgOf() * 10) / 10 + " kg", years: () => "5 × " + ageOf(), physis: () => M.sex === "male" ? "the male version" : M.sex === "female" ? "the female version" : "the midpoint" };
    const given = KEYS.filter(own).length;
    say.style.setProperty("--fam", p ? "var(--" + PIG[p.k] + "-trace)" : "");
    say.innerHTML = note ? '<span class="rm-small">By the Mifflin–St Jeor equation (1990), made from adults of 19 to 78. It doesn’t fit pregnancy, and is rougher with thyroid disease or after losing a lot of weight. ' + Scene.act("note", "Back") + " " + Scene.act("wipe", "Clear your measure") + "</span>"
      : p ? "kcal " + (p.v < 0 ? "off" : "") + " for " + (p.k === "years" ? "your years" : "your " + NAME[p.k].toLowerCase()) + ": <em>" + how[p.k]() + (p.own ? "" : ", the marble’s") + ".</em> " + Scene.act("change", "Change it")
      : "kcal a day at rest, <em>by " + Scene.act("note", "estimate") + ".</em> " + (B.range ? "Most people measure " + B.range.map(q => fmt(Math.round(q / 50) * 50)).join(" to ") + "; with a lot of muscle, often more." : given + " of 4 given; the rest are the marble’s.");
  }
  function fitNum(num) { num.style.fontSize = "100px"; num.style.fontSize = Math.min(Scene.H * .165, 100 * (Scene.W - 44) / num.offsetWidth).toFixed(1) + "px"; under(); }

  /* ------------------------------------ typing ----------------------------------- */
  const field = document.createElement("input");
  field.className = "rm-field"; field.hidden = true; field.type = "text"; field.autocomplete = "off"; Scene.el.appendChild(field);
  function type() {
    const K = KEYS[step]; if (!K || K === "physis") return;
    field.hidden = false; field.inputMode = "decimal"; field.setAttribute("aria-label", NAME[K] + (K === "stature" ? (imp() ? ", feet and inches" : ", cm") : K === "mass" ? (imp() ? ", pounds" : ", kg") : ""));
    field.placeholder = K === "stature" ? (imp() ? "5 10" : "178 cm") : K === "mass" ? (imp() ? "165 lb" : "75 kg") : "30 years";
    if (imp() && K === "stature") field.inputMode = "text";
    field.value = ""; phone.classList.add("typing"); field.focus();
  }
  const read = () => { const t = field.value.replace(",", "."), n = t.match(/[\d.]+/g); if (!n) return null; const K = KEYS[step];
    if (K === "stature" && imp()) { const [ft, inch] = typedFeet(field.value); return (ft * 12 + (inch || 0)) * 2.54; } return K === "stature" ? typedHeight(n[0]) : K === "mass" && imp() ? +n[0] * KG : +n[0]; };
  const LIMIT = { stature: [120, 230], mass: [30, 250], years: [14, 99] };
  field.addEventListener("input", () => { const v = read(), K = KEYS[step]; if (v != null && v >= LIMIT[K][0] && v <= LIMIT[K][1]) set(K, v); });
  function typed(keep) { if (field.hidden) return; const v = read(); if (keep && v != null && isFinite(v)) set(KEYS[step], v); field.hidden = true; phone.classList.remove("typing"); }
  field.addEventListener("keydown", e => { if (e.key === "Enter") field.blur(); if (e.key === "Escape") { field.value = ""; field.blur(); } e.stopPropagation(); });
  field.addEventListener("blur", () => typed(true));

  /* ------------------------------------- state ----------------------------------- */
  function reset(i) {
    step = i; D = null; hold = {}; point = null; note = false;
    L = { H: cmOf(), kg: kgOf(), age: ageOf(), y: 0, r: 0, turn: STOPS.indexOf(M.sex ?? "unspecified") * SP, rest: 0, spin: 0, lean: LEAN[i] };
    [L.y, L.r] = place(i, L.H, L.kg); L.rest = 0;
    KEYS.forEach((k, j) => { w[k] = j === i ? 1 : 0; h[k] = j === i ? WIDE[i] : i === 4 ? WIDE[4] / 4 : own(k) ? THIN : 0; fill[k] = own(k) ? 1 : 0; bulge[k] = 0; });
    S = sum(); L.rest = seam(); cam = shot(i, L.H, L.kg); k5 = i === 4 ? 1 : 0; sinceRest = i === 4 ? 9 : 0; flat = 1; front = null;
  }
  function to(i) {
    if (i === step) return;
    typed(true); point = null; note = false; const d = Math.sign(i - step);
    step = i; D = null; hold = {}; slip = reduce ? 0 : d * 2.2;               // the words go round out of sight as the band moves on
    if (i === 4) { sinceRest = 0; L.rest = seam(); L.spin = 0; }
    words(reduce ? 0 : 420);
  }

  function frame(dt) {
    clockIn += dt;
    if (weft || flat < 1 || k5 > 0 && sinceRest < 3 || Math.abs(L.spin) > .002) Scene.stir();
    if (flat < 1) flat = reduce ? 1 : Math.min(1, flat + dt / .9);
    const K = KEYS[step];
    if (hold.stature != null) L.H = hold.stature; else spring(L, "H", cmOf(), 11, dt, .8);
    if (hold.mass != null) L.kg = hold.mass; else spring(L, "kg", kgOf(), 11, dt, .8);
    if (hold.years != null) L.age = hold.years; else spring(L, "age", ageOf(), 11, dt);
    if (hold.physis != null) L.turn = hold.physis; else spring(L, "turn", STOPS.indexOf(M.sex ?? "unspecified") * SP, 11, dt, .78);
    const [y, r] = place(step, L.H, L.kg);
    if (D && D.moved && step < 2) { L.y = y; L.r = r; } else { spring(L, "y", y, 6.4, dt, .84); spring(L, "r", r, 6.4, dt, .9); }
    spring(L, "lean", LEAN[step], 6, dt); slip = near(slip, 0, 3.4, dt);
    KEYS.forEach((k, j) => {
      const on = K === k; w[k] = near(w[k], on ? 1 : 0, 6, dt); h[k] = near(h[k], on ? WIDE[step] : step === 4 ? WIDE[4] / 4 : own(k) ? THIN : 0, 6, dt);
      fill[k] = near(fill[k], own(k) ? 1 : 0, 6.5, dt); bulge[k] = near(bulge[k], point === k ? 1 : 0, 10, dt);
    });
    if (step === 4) { sinceRest += dt; k5 = reduce ? 1 : ease(clamp((sinceRest - .75) / 1.5, 0, 1)); } else k5 = near(k5, 0, 12, dt);
    if (!(D && D.moved && step === 4)) { L.spin *= Math.exp(-dt * 1.6); L.rest += L.spin * dt; }
    S = sum();
    // with the band in hand the camera follows only part of the way, so it is seen to move
    const held = D && D.moved && step < 2 ? .35 : 1, c = shot(step, D ? lerp(D.H0, L.H, held) : L.H, D ? lerp(D.kg0, L.kg, held) : L.kg);
    for (const n of ["az", "e", "ty", "d", "cx", "cy", "f"]) spring(cam, n, c[n], 5.2, dt);
    let view = cam;
    if (weft) { weave(dt); if (!active) return; if (weft) view = { ...cam, cx: cam.cx + Scene.W * 1.15 * (1 - weft.e), az: cam.az + 40 * (1 - weft.e) }; }
    Scene.look(view, L.H / SCULPTURE_SHOT_HEIGHT);
    Scene.draw(paint);
  }

  /* ------------------------------------ drawing ---------------------------------- */
  let top = 0, hits = { band: [], arcs: [], stops: [] };
  const rad = (r, y) => r + L.lean * (top - y);                    // wider lower down where it leans out
  const faces = (a, r, y) => { const C = Scene.V.C; return Math.cos(a) * C[0] + Math.sin(a) * C[2] - rad(r, y) + L.lean * (C[1] - y) > 0; };
  const nearer = a => Math.cos(a - Scene.V.front) > 0;
  /* A length of the band from the angle a0, going to the right as it faces you, between two heights. */
  function band(y0, y1, r, a0, len, on, inn, al = 1) {
    if (len < .002 || y1 - y0 < .04 || al < .01) return;
    const n = Math.max(1, Math.ceil(len / TAU * 150)), T = [], B = [], kind = [], r0 = rad(r, y0), r1 = rad(r, y1), my = (y0 + y1) / 2, at = (a, rr, y) => P(rr * Math.cos(a), y, rr * Math.sin(a));
    for (let i = 0; i <= n; i++) { const a = a0 - len * i / n; T.push(at(a, r1, y1)); B.push(at(a, r0, y0)); }
    for (let i = 0; i < n; i++) { const a = a0 - len * (i + .5) / n; kind.push(T[i].z < 6 || T[i + 1].z < 6 || B[i].z < 6 || B[i + 1].z < 6 ? -1 : faces(a, r, my) ? (nearer(a) ? 3 : 1) : nearer(a) && L.lean > 1 ? 2 : 0); }
    for (let i = 0; i < n;) {
      let j = i; while (j < n && kind[j] === kind[i]) j++;
      if (kind[i] >= 0) { const c = kind[i] & 2 ? cf : cb; c.globalAlpha = al; c.fillStyle = rgb(kind[i] & 1 ? on : inn); c.beginPath(); for (let q = i; q <= j; q++) q === i ? c.moveTo(T[q].x, T[q].y) : c.lineTo(T[q].x, T[q].y); for (let q = j; q >= i; q--) c.lineTo(B[q].x, B[q].y); c.closePath(); c.fill(); c.globalAlpha = 1; }
      i = j;
    }
  }
  /* Words round the band, their middle at the angle th. */
  function letter(str, y, r, th, cm, col, a, opt = {}) {
    if (/\d/.test(str)) opt = { low: /′/.test(str) ? .33 : .21, ...opt };             // old-style figures hang below their line
    const rr = rad(r, y), g = 1 / Math.hypot(1, L.lean), mid = P(0, y, 0).z;
    text(cf, str, s => { const t = th - s / rr, c = Math.cos(t), q = Math.sin(t), p = P(rr * c, y, rr * q); return { o: [rr * c, y, rr * q], t: [q, 0, -c], u: [-c * L.lean * g, g, -q * L.lean * g], a: clamp((mid - p.z) / (rr * .22), 0, 1) }; }, cm, col, { a, ...opt });
  }
  /* The angle at which the front of the band passes a place across the screen: there its words stand. */
  function facing(r, y, x) {
    const F = Scene.V.front, rr = rad(r, y); let a = F + 1.1, b = F - 1.1;      // the left of the screen, the right of it
    for (let n = 0; n < 16; n++) { const m = (a + b) / 2, p = P(rr * Math.cos(m), y, rr * Math.sin(m)); p.z < 6 || p.x < x ? a = m : b = m; }
    return (a + b) / 2;
  }
  const font = k => PIG[k] === "push" ? "italic 600 % " : "italic 500 % ";
  function paint() {
    Scene.clear(); hits = { band: [], arcs: [], stops: [] };
    if (weft && weft.e < .02) return drawWeft();
    const K = KEYS[step], F = Scene.V.front, gr = Math.hypot(1, L.lean), un = k5;
    Scene.shadow(weft ? weft.e : 1);
    // the stripes in their order, the top one first; the one in hand keeps the band's place
    const hs = KEYS.map(k => h[k] / gr), seen = hs.map(v => clamp(v * gr / THIN, 0, 1)), gap = lerp(GAP, 0, un) / gr, at = [];
    let y = 0; hs.forEach((v, i) => { if (i) y -= gap * Math.min(1, seen[i]); at.push([y - v, y]); y -= v; });
    const tot = -y, wt = KEYS.reduce((a, k) => a + w[k], 0), ref = KEYS.reduce((a, k, i) => a + w[k] * (at[i][0] + at[i][1]) / 2, 0) / Math.max(1, wt) + (1 - Math.min(1, wt)) * -tot / 2;
    top = Math.max(L.y - ref, tot + .4);                       // never through the floor
    const r = Math.max(30, L.r), a0 = un > 0 ? L.rest + F - un * TAU : F + Math.PI, len = TAU * (1 - un), al = weft ? clamp((weft.e - .82) / .16, 0, 1) : 1;
    KEYS.forEach((k, i) => {
      const y0 = top + at[i][0], y1 = top + at[i][1], c = COLOUR[PIG[k]], f = fill[k];
      if (y1 - y0 < .04) return;
      if (k === "years" && w[k] > .01 && un === 0) return years(y0, y1, r, F, w[k]);
      if (f < 1) band(y0, y1, r, a0, len, c.pale, c.paleIn, al * seen[i]);
      if (f > 0) un > 0 ? band(y0, y1, r, a0, len, c.on, c.in, al) : band(y0, y1, r, F + Math.PI * f, TAU * f, c.on, c.in, al);      // given, the colour runs round from the front, both ways
    });
    if (K) {
      const i = KEYS.indexOf(K), y0 = top + at[i][0], y1 = top + at[i][1], my = (y0 + y1) / 2, c = COLOUR[PIG[K]], a = clamp((w[K] - .45) / .5, 0, 1) * al, cm = (y1 - y0) * gr, col = mixc(c.trace, LIGHT, fill[K]);
      const F = K === "years" ? Scene.V.front : facing(r, my, Scene.W * MID[step]);
      if (K === "stature") letter(imp() ? ftin(L.H / 2.54) : Math.round(L.H) + " cm", my, r, F + slip, cm * .98, col, a, { font: font(K) });
      else if (K === "mass") letter(imp() ? Math.round(L.kg / KG) + " lb" : Math.round(L.kg * 2) / 2 + " kg", my, r, F + slip, cm * .94, col, a, { font: font(K) });
      else if (K === "years") letter(Math.round(L.age) + (DIAL[4] || " years"), my, r, F + slip, DIAL[2], c.trace, a, { font: "italic 500 % " });
      else {
        const f = "italic 500 % ", q = P(r * Math.cos(F), my, r * Math.sin(F)), q1 = P(r * Math.cos(F - .01), my, r * Math.sin(F - .01)), ppc = Math.hypot(q1.x - q.x, q1.y - q.y) / (.01 * r);
        STOPS.forEach((s, j) => {
          const t = F + slip + L.turn - j * SP, on = clamp(1 - Math.abs(L.turn / SP - j), 0, 1), rr = rad(r, my), p = P(rr * Math.cos(t), my, rr * Math.sin(t)), all = Scene.measure(SEXN[s], f).reduce((x, v) => x + v, 0);
          letter(SEXN[s], my, r, t, Math.min(cm * .98, Scene.W * .9 / ppc / all) * lerp(.86, 1, on), col, a * lerp(.62, 1, on), { font: f }); hits.stops.push({ j, x: p.x, y: p.y });
        });
      }
      // what to do, along the band's own edge, until it has been done
      if (!used[step] && hint > .01) { const over = step === 0 || step === 3, z = HINTS[step], hy = over ? top + z * .72 / gr : top - tot - z * .8 / gr; letter(HINT[step], hy, r, F + slip, z, step === 3 ? INK : SOFT, a * hint, { font: "italic 500 % " }); }      // at the sex it runs across the body
      for (let q = -40; q <= 40; q++) { const t = F + q / 40 * (K === "years" ? 3.1 : 1.6), [A, B] = [y0, y1].map(yy => { const rr = rad(r, yy); return P(rr * Math.cos(t), yy, rr * Math.sin(t)); }); if (A.z > 6 && B.z > 6) hits.band.push([A, B]); }
    }
    hint = near(hint, used[step] || clockIn < 1.2 || slip * slip > .01 || (step === 4 && sinceRest < 3) ? 0 : 1, 5, 1 / 60);
    if (un > 0) { terms(top - tot / 2, r, un, al, ease(flat)); if (!used[4] && hint > .01 && un === 1) letter(HINT[4], top - tot - HINTS[4] * .85, r, F, HINTS[4], SOFT, hint, { font: "italic 500 % " }); }
    if (weft && weft.e < 1) drawWeft();
  }
  let hint = 0;
  /* Years: a block for each one lived, out of a hundred, from the words round to them again. */
  function years(y0, y1, r, F, v) {
    const c = COLOUR.core, e = ease(clamp(v, 0, 1)), given = own("years"), slot = (TAU - DIAL[3]) / 100, n = lerp(given ? 100 : 0, L.age, e), st = F - lerp(0, DIAL[3] / 2, e) + slip, sl = lerp(TAU / 100, slot, e), cutw = lerp(1.03, .7, e);
    for (let j = 0; j < 100; j++) {
      const a = st - j * sl, on = clamp(n - j, 0, 1), ten = (j + 1) % 10 === 0;
      if (on < 1) band(y0, y0 + (y1 - y0) * (ten ? .3 : .16), r, a, sl * cutw, mixc(GROUND, Scene.FAINT, .42), mixc(GROUND, Scene.FAINT, .28), e);
      if (on > 0) band(y0, lerp(y0, y1, on), r, a, sl * cutw, given ? c.on : mixc(GROUND, c.on, .42), given ? c.in : mixc(GROUND, c.on, .26));
    }
  }
  /* At rest: each term an arc as long as what it adds; what takes away, hatched back from the end. */
  function terms(my, r, un, al, up = 1) {
    my *= up;
    const a0 = L.rest + (front ?? Scene.V.front), shown = TAU * un, F = Scene.V.front, back = ease(clamp((sinceRest - 2.3) / .6, 0, 1)), cut = S.back * back;
    for (const t of S.pos) {
      const len = clamp(shown - cut - t.at, 0, t.len); if (len <= 0) continue;
      const hh = (WIDE[4] / 2 + 2.4 * bulge[t.k]) * up, c = COLOUR[PIG[t.k]], mine = own(t.k), dim = point && point !== t.k ? .42 : 1, m = (q, i) => mixc(GROUND, q, i);
      band(my - hh, my + hh, r, a0 - t.at, len, mine ? m(c.on, dim) : c.pale, mine ? m(c.in, dim) : c.paleIn, al);
      const name = NAME[t.k] + "  " + fmt(restingBurn(M).parts.find(p => p.k === t.k).v), half = Scene.measure(name, font(t.k)).reduce((a, b) => a + b, 0) * WIDE[4] * .6 / 2 / r + .05, last = Math.min(t.len, TAU - cut - t.at);
      const hi = a0 - t.at - half, lo = a0 - t.at - last + half, turn = TAU * Math.round((F - (hi + lo) / 2) / TAU);
      if (last * r > half * r * 2) letter(name, my, r, clamp(F, lo + turn, hi + turn), WIDE[4] * .6 * up, mine ? LIGHT : c.trace, clamp((len / last - .7) * 5, 0, 1) * al * clamp(up * 3 - 1.2, 0, 1), { font: font(t.k) });
      const pts = []; for (let a = 0; a < len; a += .05) { const q = a0 - t.at - a, p = P(r * Math.cos(q), my, r * Math.sin(q)); if (faces(q, r, my)) pts.push(p); }
      hits.arcs.push({ k: t.k, pts });
    }
    if (back > .02) for (const t of S.neg) {
      const hh = (WIDE[4] / 2 + 2.4 * bulge[t.k]) * up, c = COLOUR[PIG[t.k]], pts = [], end = t.at + t.len;
      for (let a = t.at + t.len * (1 - back); a < end - .02; a += .042) {
        const p = P(r * Math.cos(a0 - a), my - hh, r * Math.sin(a0 - a)), q = P(r * Math.cos(a0 - a - .034), my + hh, r * Math.sin(a0 - a - .034)), fr = faces(a0 - a, r, my), x = fr ? cf : cb;
        if (p.z < 6) continue;
        x.strokeStyle = rgb(fr ? c.on : c.in); x.lineWidth = 3.2; x.globalAlpha = al * (point && point !== t.k ? .42 : 1); x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); x.globalAlpha = 1; if (fr) pts.push(P(r * Math.cos(a0 - a), my, r * Math.sin(a0 - a)));
      }
      hits.arcs.push({ k: t.k, pts });
    }
  }

  /* ---------------------------- out of Training focus ---------------------------- */
  /* Every set of the week is a thread: it shoots across the screen, then all of them are wound into the band. */
  function weave(dt) {
    weft.t = clamp(weft.t + dt * weft.dir / 1.75, 0, 1); if (reduce) weft.t = weft.dir > 0 ? 1 : 0;
    weft.e = ease(clamp((weft.t - .2) / .8, 0, 1));
    Work.el.style.opacity = clamp(1 - weft.t * 5, 0, 1).toFixed(3);
    if (weft.dir > 0 && weft.t === 1) { weft = null; Work.el.hidden = true; Work.el.style.opacity = ""; }
    else if (weft.dir < 0 && weft.t === 0) { weft = null; active = false; Scene.show(false); Work.el.style.opacity = ""; Focus.resume(); }
  }
  function drawWeft() {
    const { bars, e, t } = weft, W = Scene.W, shoot = out(clamp(t / .34, 0, 1)), n = bars.length;
    const [y, r] = place(0, L.H, L.kg), y0 = y - WIDE[0] / 2, F = Scene.V.front, a = clamp((1 - e) / .14, 0, 1); if (a <= 0) return;
    const arc = []; for (let q = 0; q <= 26; q++) { const x = q / 26; arc.push(x); }
    cf.lineCap = "round"; cf.globalAlpha = a;
    bars.forEach((b, i) => {
      const x0 = lerp(W - b.d, -8, shoot), hh = y0 + WIDE[0] * (1 - (i + .5) / n), late = clamp((e - (i / n) * .12) / .88, 0, 1), k = ease(late);
      cf.strokeStyle = rgb(b.c); cf.lineWidth = lerp(b.w, Math.max(1.4, WIDE[0] * 3.2 / n + .5), k);
      cf.beginPath();
      for (const s of arc) {
        const th = F + Math.PI * (.5 - s) * .98, p = k > 0 ? P(r * Math.cos(th), hh, r * Math.sin(th)) : { x: 0, y: 0 };
        const X = lerp(lerp(x0, W + 8, s), p.x, k), Y = lerp(b.y, p.y, k); s ? cf.lineTo(X, Y) : cf.moveTo(X, Y);
      }
      cf.stroke();
    });
    cf.globalAlpha = 1;
  }
  const out = v => 1 - Math.pow(1 - v, 3);

  /* ------------------------------------- moving ----------------------------------- */
  function open(bars, at = 0) {
    active = true; clockIn = 0; hint = 0; reset(at); slip = 0;
    Scene.show(true); weft = bars ? { bars, t: 0, e: 0, dir: 1 } : null;
    words(bars && !reduce ? 1250 : 60);
  }
  function close() { typed(true); Scene.quiet(); }
  /* Before Measure is opened, while the week stands still (Focus.ready): its sheets, its first words, how wide every letter on the ring
     is, the pictures of the ones that come in with it, and then what Nutrition will ask. A piece at a time; true if there was one. */
  const LETTERS = [[font("stature"), "0123456789 cm′″"], ["italic 500 % ", HINT[0]]]; let measured = 0;
  function before() {
    if (Scene.fit()) return true; step = 0; if (Scene.ahead(askHtml(), "ms ms-0")) return true;
    if (measured < HINT.length) { Scene.measure(HINT[measured++], "italic 500 % "); return true; }
    if (Scene.cut(...LETTERS[0].slice(0, 1), mixc(COLOUR.push.trace, LIGHT, own("stature") ? 1 : 0), LETTERS[0][1], 300) || Scene.cut(LETTERS[1][0], SOFT, LETTERS[1][1], 100)) return true;
    return Rainbow.ahead();
  }
  function go(d) {
    if (weft) return;
    if (!field.hidden) return field.blur();
    if (d > 0 && step === 4) return on();
    if (d < 0 && !step) { close(); weft = { bars: Work.strands(), t: 1, e: 1, dir: -1 }; Work.el.hidden = false; Work.el.style.opacity = 0; return; }
    to(clamp(step + d, 0, 4));
  }
  /* On to Nutrition, which takes over the camera, the figure's size and the great number; the ring goes down into the floor. */
  function on() {
    const n = Scene.card.querySelector(".rm-num"), box = n.getBoundingClientRect(), home = phone.getBoundingClientRect(), v = restingBurn(M);
    const from = { cam: { ...cam }, s: L.H / SCULPTURE_SHOT_HEIGHT, num: v.weighed && !n.hidden ? { x: box.left - home.left, y: box.top - home.top, px: parseFloat(n.style.fontSize), v: fmt(Math.round(v.total / 10) * 10) } : null };
    if (from.num) n.style.visibility = "hidden";
    point = null; for (const k of KEYS) bulge[k] = 0; k5 = 1; front = Scene.V.front; S = sum(); close(); active = false; Rainbow.open(from);
  }
  function sunk(up) { if (up > .01) { hits = { band: [], arcs: [], stops: [] }; terms(L.y * 1, Math.max(30, L.r), 1, 1, up); } }
  /* Back from Nutrition: the band rises out of the floor, at rest or at a fact it was asked for. */
  function back(from, ask) {
    const i = ask ?? 4; active = true; clockIn = 9; hint = 0; reset(i); Scene.show(true);
    if (from) { cam = { ...from.cam }; L.H = from.s * SCULPTURE_SHOT_HEIGHT; if (!reduce) { flat = 0; if (i < 4) { L.y = 2; h[KEYS[i]] = 0; } } }
    words(reduce ? 60 : 520);
  }
  const ACTS = {
    units() { M.units = imp() ? "metric" : "imperial"; line(); }, clear() { M.set(FACT[KEYS[step]], null); line(); },
    note() { note = !note; point = null; readOut(); }, wipe() { for (const k of KEYS) M.set(FACT[k], null); note = false; to(0); },
    change() { to(KEYS.indexOf(point)); }, weigh() { to(1); }
  };
  const act = a => { if (!weft) ACTS[a](); };

  /* -------------------------------------- touch ------------------------------------- */
  const onBand = (x, y) => hits.band.some(([A, B]) => { const dx = B.x - A.x, dy = B.y - A.y, t = clamp(((x - A.x) * dx + (y - A.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(A.x + dx * t - x, A.y + dy * t - y) < 26; });
  const arcAt = (x, y) => { let best = null, d = 44; for (const a of hits.arcs) for (const p of a.pts) { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = a.k; } } return best; };
  const touch = {
    down(x, y) {
      if (weft || !field.hidden) return;
      const K = KEYS[step], V = Scene.V, at = step === 4 ? arcAt(x, y) : onBand(x, y);
      D = { x0: x, y0: y, moved: false, H0: L.H, kg0: L.kg, arc: step === 4 ? at : null, lt: performance.now(), was: [M.cm, M.kg, used[step]] };
      const [ry, r] = place(step, L.H, L.kg), F = V.front, rr = rad(r, ry), pt = (R, yy, a = F) => P(R * Math.cos(a), yy, R * Math.sin(a));
      if (K === "stature") { D.v0 = L.H; D.ppc = Math.max(1, pt(rr, ry).y - pt(rr, ry + 1).y); }
      else if (K === "mass") { D.v0 = r; const c = pt(rr, ry), q = pt(rr + 1, ry), s = P(0, ry, 0); D.ppc = Math.max(1.2, Math.hypot(q.x - c.x, q.y - c.y)); D.sx = s.x; D.sy = s.y; const g = Math.hypot(x - s.x, y - s.y) || 1; D.ux = (x - s.x) / g; D.uy = (y - s.y) / g; }
      else { D.v0 = K === "years" ? L.age : K === "physis" ? L.turn : L.rest; const c = pt(rr, ry), q = pt(rr, ry, F - .1); D.rpx = Math.max(40, (q.x - c.x) * 10); D.far = y < P(0, ry, 0).y && K === "years" ? -1 : 1; }
      return at && step < 2 ? "own" : undefined;                    // a ring that is turned only takes a finger going sideways
    },
    undo() { if (!D) return; const [cm, kg, u] = D.was; if (step === 0) M.set("cm", cm); else if (step === 1) M.set("kg", kg); used[step] = u; D = null; hold = {}; },
    drag(dx, dy) {
      if (!D || weft) return;
      const K = KEYS[step], sideways = step >= 2; if (!sideways && down && down.mode !== "own") return;
      if (!D.moved) { D.moved = true; used[step] = true; }
      if (K === "stature") { const v = clamp(D.v0 - dy / D.ppc, 120, 230); hold.stature = v; set("stature", v); }
      else if (K === "mass") { const v = clamp(MEASURE_RING.kgOf(D.v0 + (dx * D.ux + dy * D.uy) / D.ppc), 30, 250); hold.mass = v; set("mass", v); }
      else if (K === "years") { const v = clamp(D.v0 - D.far * dx / 8.5, 14, 99); hold.years = v; set("years", v); }
      else if (K === "physis") { const v = clamp(D.v0 - dx / D.rpx, -.3, 2 * SP + .3); hold.physis = v; set("physis", v / SP); }
      else { const v = D.v0 - dx / D.rpx, now = performance.now(); L.spin = lerp(L.spin, (v - L.rest) / Math.max(.008, (now - D.lt) / 1000), .4); L.rest = v; D.lt = now; }
    },
    pull() {}, up() { }, hold() { return false; },
    drop(dx, ms) {
      if (!D) return;
      if (step === 4) L.spin = clamp(L.spin, -7, 7);
      else if (step === 3 && D.moved && Math.abs(dx) > 24 && Math.abs(dx) / Math.max(1, ms) > .35) set("physis", Math.round(D.v0 / SP) - Math.sign(dx));      // a flick is always to the next name
      D = null; hold = {};
    },
    tap(x, y) {
      D = null; hold = {};
      if (weft) return; if (!field.hidden) return field.blur();
      const b = Scene.hit(x, y); if (b) return act(b.dataset.act);
      if (step === 4) { if (y > Scene.H - 74) return go(1); const k = arcAt(x, y); if (k && !restingBurn(M).weighed) return to(KEYS.indexOf(k)); used[4] = true; note = false; point = k && k !== point ? k : null; L.spin = 0; return readOut(); }
      if (step === 3) { let best = null, d = 90; for (const s of hits.stops) { const q = Math.hypot((s.x - x) * .7, s.y - y); if (q < d) { d = q; best = s.j; } } if (best != null) set("physis", best); return; }
      if (onBand(x, y)) type();
    }
  };
  const hand = (k, v) => { if (step < 4) return set(k, v * unitOf(k)); used[4] = true; note = false; point = point === k ? null : k; readOut(); };
  return { ready: () => Scene.still > .5 && Rainbow.ahead(), before, open, go, frame, touch, act, hands, hand, stage: "measure", reset, SHOTS, WIDE, LEAN, CROWN, DIAL, HINTS, MID, Q, set, words,
    step(d) { const K = KEYS[step]; if (step === 4) { L.spin = -d * 1.6; return; } set(K, { stature: cmOf() + d * (imp() ? 2.54 : 1), mass: kgOf() + d * (imp() ? KG : 1), years: ageOf() + d, physis: STOPS.indexOf(M.sex ?? "unspecified") + d }[K]); },
    back, sunk,
    get active() { return active; }, get state() { return { step, L, k5, weft: weft && weft.t, point, S, cam }; } };
})();
