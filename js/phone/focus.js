/* ATLAS on a phone: I / Targets, Define your focus. Continues method.js.

   Programs: colour stands round the marble in bands, one a family, each as
   wide as its share of the program, and follows the marble's own outline as
   the body turns (echo.js). The muscles are lettered along their band,
   climbing the arm from the ground. Swiped sideways, the program's name, the
   bands, the lettering and the body all follow the finger. Going on starts
   from the program in view.

   Make it yours: the marble fills the screen, one portrait at a time
   (portraits.js); a touch pulls its threads out or draws them in (threads.js).

   What you have chosen: the bands come back, as wide as what was chosen, and
   each takes its family's name and count, under one sentence. The week's sets
   stand large under them; going on, that number drops into its place on
   Training focus and is the total there.

   Everything on screen is worked out from three numbers: t (the program in
   view, with the drag), c (0 programs, 1 make it yours, 2 chosen), enter
   (0 … 1). On Make it yours the camera is the portrait's. */
"use strict";

Focus = (() => {
  const N = PROGRAMS.length, FAMS = Object.keys(FAMILIES);
  const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen"];
  const andList = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0] || "";

  /* The camera a program gets: the side that shows it, and as near as it can come. */
  const CAM = {
    "full-body":      { az: 30,   el: 27,  ty: 106, d: 198, x: .77,  y: .65, f: 50 },
    "upper":          { az: -26,  el: 33,  ty: 122, d: 160, x: .82, y: .58, f: 50 },
    "lower":          { az: 26,   el: -32, ty: 66,  d: 190, x: .79, y: .7, f: 54 },
    "push":           { az: -30,  el: -32, ty: 124, d: 168, x: .85, y: .6,  f: 50 },
    "pull":           { az: 156,  el: 20,  ty: 122, d: 176, x: .86, y: .6,  f: 50 },
    "legs":           { az: 208,  el: -30, ty: 72,  d: 190, x: .82,  y: .73, f: 54 },
    "chest-triceps":  { az: -66,  el: -24, ty: 124, d: 158, x: .78, y: .6,  f: 50 },
    "back-biceps":    { az: 214,  el: -24, ty: 122, d: 164, x: .84, y: .6,  f: 50 },
    "shoulders-arms": { az: 68,   el: 26,  ty: 124, d: 158, x: .8,  y: .58, f: 50 },
    "core":           { az: 24,   el: 24,  ty: 104, d: 172, x: .86, y: .68, f: 50 }
  };
  const CHOSEN = { az: 38, el: -24, ty: 112, d: 510, x: .89, y: .74 };
  /* What is chosen is shown from the side that has most of it (the app's FLOW_BACK). */
  const BACK = new Set(["traps", "upper-back", "lats", "triceps", "hamstrings", "glutes", "calves", "lower-back"]);
  const mostlyBack = ms => ms.filter(m => BACK.has(m.id)).length * 2 > ms.length;
  const chosenCam = () => mostlyBack(selection.muscles()) ? { ...CHOSEN, az: 180 - CHOSEN.az } : CHOSEN;
  const NAME = .375, GROUND = [.76, .76, .845];      // where the big name stands, and the bands (of the screen), a screen each
  const ground = k => Math.min(GROUND[k] * H(), H() - [0, 0, 124][k]);   // on a short phone the lines under it keep their room
  const COLOUR = FAMS.map(f => { const h = getComputedStyle(document.documentElement).getPropertyValue("--" + FAMILIES[f].css).trim(); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); });

  /* --------------------------------- layers -------------------------------- */
  const root = document.createElement("div");
  root.className = "fx"; root.hidden = true;
  root.innerHTML = '<svg class="fx-let" aria-hidden="true"></svg><div class="fx-names" aria-hidden="true">' + PROGRAMS.map(p => {
      const w = p.name.split(" "), lines = w.length === 1 ? [p.name] : [w[0], w.slice(1).join(" ")];
      return '<div class="fx-n">' + lines.map(l => "<span>" + l.replace("&", "&amp;") + "</span>").join("") + "</div>";
    }).join("") + "</div>";
  root.prepend(Echo.canvas, Work.canvas, Work.ghost);
  phone.insertBefore(root, document.getElementById("mount"));
  const ticks = document.createElement("div");
  ticks.className = "fx-ticks"; ticks.hidden = true;
  ticks.innerHTML = PROGRAM_GROUPS.map(g => "<span>" + PROGRAMS.filter(p => p.group === g.id).map(() => "<i></i>").join("") + "</span>").join("");
  phone.appendChild(ticks);
  phone.insertBefore(Portraits.el, ticks); phone.insertBefore(Work.el, ticks);

  const sum = document.createElement("div");
  sum.className = "wk-sum fx-sum"; sum.hidden = true; sum.setAttribute("aria-hidden", "true");
  sum.innerHTML = '<span class="wk-num"></span><em>sets a week</em><i>hard sets a week to start</i>';
  phone.insertBefore(sum, Work.el);
  /* It comes with the bands and rolls up from nothing. */
  let summed = false;
  function paintSum() {
    const on = c > 1.5 && c < 3;
    sum.hidden = !on; if (!on) { if (c <= 1.5) summed = false; return; }
    const num = sum.firstChild, t = String(selection.muscles().reduce((a, m) => a + setsOf(m), 0));
    if (!summed || num.dataset.n !== String(t.length)) Work.roll(num, t.replace(/./g, "0"));
    if (!summed) { summed = c >= 2 || c > 1.62; if (summed) void sum.offsetWidth; }
    if (summed) Work.roll(num, t);
    const k = ease(clamp((c - 2) * 1.5, 0, 1)), inn = clamp((c - 1.5) / .35, 0, 1);
    sum.style.opacity = inn.toFixed(3); sum.style.transform = "translateY(" + ((k - 1) * 34).toFixed(1) + "px)";
    sum.lastChild.style.opacity = clamp(1 - (c - 2) * 5, 0, 1).toFixed(3);
  }

  const letters = root.querySelector(".fx-let");
  const nameEls = [...root.querySelectorAll(".fx-n")], tickEls = [...ticks.querySelectorAll("i")];

  /* ---------------------------------- state --------------------------------- */
  let active = false, sec = "programs", idx = Math.max(0, PROGRAMS.indexOf(selection.basedOn));   // the program kept from last time, or Full Body: the one most people take
  let t = idx, c = 0, enter = 0, run = null;     // run: { from, to, t, ms, key } of the number moving
  let from = null, shown = -1, pointed = null, said = "";
  const SECS = ["programs", "yours", "chosen", "work"], near = () => clamp(1 - Math.abs(c - 1), 0, 1);
  const W = () => view.w, H = () => view.h;

  /* Each name as large as its longest line allows, standing on the bands. */
  let fitFor = "";
  const fits = () => { const by = [W(), H(), document.fonts.status].join(); if (by !== fitFor) { fitFor = by; nameEls.forEach(el => { el.fits = false; }); } };
  function fitName(el) {
    el.style.fontSize = "100px";
    const w = Math.max(...[...el.children].map(s => s.offsetWidth)), n = el.children.length, beside = level(el);
    el.style.fontSize = Math.min(100 * (W() - 44) / w, beside ? 100 * (W() - 90) / beside.offsetWidth : 1e3, H() * (n > 1 ? .145 : .25)).toFixed(1) + "px";
    void el.offsetWidth; el.fits = true;
  }
  function fitNames() {
    fits(); for (const el of nameEls) if (!el.fits) fitName(el);
    /* The next program's name stands at the edge beside this one, pale and cut off by it: there is more that way. */
    tallest = nameEls.map(el => el.offsetHeight); placedBy = "";
    peekAt = nameEls.map(el => { const s = level(el); return s ? clamp(s.offsetWidth + 22, W() - 136, W() - 68) : W(); });
  }
  /* The line of a name that the next name's first line stands level with: both stand on the same ground, and one line alone is as tall as two. */
  const level = el => { const q = nameEls[nameEls.indexOf(el) + 1], l = [...el.children]; return q && (q.children.length > 1 && l.length > 1 ? l[0] : l.reduce((a, b) => b.offsetWidth > a.offsetWidth ? b : a)); };
  let peekAt = [], tallest = [], placedBy = "", turned = false;
  const across = document.createElement("p"); across.className = "rm-across"; across.ariaHidden = "true"; across.textContent = "Swipe across"; across.style.opacity = 0; phone.appendChild(across);

  /* How wide each family's band is: part of it the same for all, so its names
     can be read, the rest by how many muscles it has. The counts are written. */
  const byFamily = ids => FAMS.map(f => MUSCLES.filter(m => m.family === f && ids.has(m.id)));
  const SETS = PROGRAMS.map(p => byFamily(new Set(p.muscles)));
  let mine = selection.isEmpty() ? SETS[0] : byFamily(selection.ids);                               // what is selected, by family
  selection.onChange(() => { mine = byFamily(selection.ids); });
  /* The program made yours keeps your changes on the reel, until another is started from. */
  let started = selection.isEmpty() ? -1 : idx;                                 // the program gone on from
  const edited = i => i === started && !selection.isEmpty() && selection.matchingProgram() !== PROGRAMS[i];
  const setsOn = i => edited(i) ? mine : SETS[i];
  const widths = (sets, k) => { const n = sets.filter(s => s.length).length, all = sets.reduce((a, s) => a + s.length, 0), room = n > 2 ? 112 : n > 1 ? 104 : 92;
    return sets.map(s => !s.length ? 0 : (k ? 134 * (.4 / n + .6 * s.length / all) : room * (.55 / n + .45 * s.length / all)) * W() / 390); };

  /* Lettering: what is written along each band, as large as the band and the
     length of outline it has will take, on one line or two. */
  const ruler = document.createElement("canvas").getContext("2d");
  const emsOf = new Map();
  const ems = s => { if (!emsOf.has(s)) { ruler.font = '500 100px "Cormorant Garamond"'; emsOf.set(s, ruler.measureText(s).width / 100); } return emsOf.get(s); };
  document.fonts.ready.then(() => { emsOf.clear(); drawnAs = ""; due = active; });
  const GAP = .52;
  function setLines(words, band, length) {
    const w = words.map(ems), tot = (i, j) => w.slice(i, j).reduce((s, v) => s + v, 0) + (j - i - 1) * GAP;
    let best = { size: Math.min(band * .74, length / tot(0, w.length), 60), rows: [[0, w.length]] };
    for (let cut = 1; cut < w.length; cut++) {
      const size = Math.min(band * .43, length / Math.max(tot(0, cut), tot(cut, w.length)), 46);
      if (size > best.size * 1.3) best = { size, rows: [[0, cut], [cut, w.length]] };
    }
    return { ...best, w };
  }
  const lengthOf = (P, top) => { let L = 0; for (let i = 1; i < P.length && P[i][1] > top; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
  let marksAt = [];                                     // where each word is, for a touch
  /* Writes one band's words; `slide` moves them along the outline, 1 its whole length. */
  function letter(out, key, f, words, ids, inner, band, base, top, slide, alpha) {
    if (band < 6 || alpha < .02) return;
    const mid = Echo.contour(inner + band / 2, base);
    if (!mid) return;
    const L = lengthOf(mid, top), S = setLines(words, band, L - 12), n = S.rows.length;
    S.rows.forEach(([i0, i1], r) => {
      const D = inner + band * (n === 1 ? .5 : r ? .28 : .74) - S.size * .3, P = n === 1 && Math.abs(D - inner - band / 2) < 1 ? mid : Echo.contour(Math.max(1, D), base);
      if (!P) return;
      const id = "fxp" + key + f + r;
      out.push('<path id="' + id + '" fill="none" d="M' + P.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + '"/>');
      let at = 10 + slide * L * 1.1;
      for (let i = i0; i < i1; i++) {
        const w = S.w[i] * S.size;
        if (at > -w && at < L * 2.4) {
          const off = pointed && pointed !== ids[i];
          out.push('<text data-f="' + FAMS[f] + '" font-size="' + S.size.toFixed(2) + '" opacity="' + (alpha * (off ? .35 : 1)).toFixed(3) + '"><textPath href="#' + id + '" startOffset="' + at.toFixed(1) + '">' + words[i] + "</textPath></text>");
          if (Math.abs(slide) < .01) mark(ids[i], P, at + w / 2, w);
        }
        at += w + GAP * S.size;
      }
    });
  }
  const out = v => 1 - Math.pow(1 - clamp(v, 0, 1), 3);

  const nb = s => s.replace(" ", "\u00a0");
  function mark(id, P, left, w) { let j = 1; for (; j < P.length; j++) { const s = Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); if (left < s) break; left -= s; } const q = P[Math.min(j, P.length - 1)]; marksAt.push({ id, x: q[0], y: q[1], w }); }

  let wide = [0, 0, 0, 0], due = false, drawnAs = "", drawnFrom = 0;
  const banded = () => wide.some(v => v >= .3);          // there is colour to be seen
  function paint(dt) {
    const a = clamp(Math.floor(t), 0, N - 1), b = Math.min(N - 1, a + 1), k = t - a, w = W(), pe = ease(clamp(c, 0, 1)), ce = ease(clamp(c - 1, 0, 1));
    const far = t < 0 ? -t : t > N - 1 ? t - N + 1 : 0;                   // past either end the bands give a little
    const A0 = widths(setsOn(a), 0), B0 = widths(setsOn(b), 0), C0 = widths(mine, 1);
    let i = 0;
    wide = FAMS.map((f, j) => { const v = c > 1 ? C0[j] * ce : lerp(A0[j], B0[j], clamp(k, 0, 1)) * (1 - pe);
      return v * out(enter * 1.7 - (v > .5 ? i++ : i) * .16) * (1 - far * .5) * (1 - .6 * dip()); });
    due = true;
    const by = [t, c, enter].join(), stay = by === placedBy; placedBy = by;
    if (!stay) nameEls.forEach((el, j) => {
      const d = j - t, ad = Math.abs(d);
      const off = d < -1.02 || d > 1.98; el.style.visibility = off || c > .6 ? "hidden" : "";
      if (off) return; const x = d <= 0 ? d * w * 1.02 : d <= 1 ? lerp(0, peekAt[j - 1], d) : lerp(peekAt[j - 1], w, d - 1);
      const inn = out(enter * 1.5);
      el.style.top = (NAME * H()).toFixed(1) + "px";
      el.style.transform = "translate(" + x.toFixed(1) + "px, calc(-100% + " + ((1 - inn) * 40 - pe * H() * .12).toFixed(1) + "px))";
      el.style.opacity = (inn * clamp(1 - c * 2.4, 0, 1) * lerp(1, .2, clamp(d, 0, 1))).toFixed(3);
      [...el.children].forEach((s, n) => { s.style.opacity = n ? clamp(1.5 - d * 1.6, 0, 1).toFixed(3) : ""; });
    });
    // what a program is for goes with it, under the finger
    const off = sec === "programs" ? t - clamp(Math.round(t), 0, N - 1) : 0;
    wordsEl.style.translate = off ? (-off * w * .8).toFixed(1) + "px 0" : ""; wordsEl.style.opacity = off ? clamp(1.12 - Math.abs(off) * 2.6, 0, 1).toFixed(3) : "";
    Portraits.paint(dt, near(), sec === "chosen");
    paintSum();
    { const n = clamp(Math.round(t), 0, N - 1), q = nameEls[n + 1]; if (q) across.style.top = (NAME * H() - tallest[n + 1] - 24).toFixed(0) + "px"; across.style.opacity = (out(enter * 1.5) * clamp(1 - c * 3, 0, 1) * (turned || !q ? 0 : 1)).toFixed(3); }
    ticks.style.opacity = (out(enter * 1.5) * clamp(1 - c * 3, 0, 1)).toFixed(3);

    const n = clamp(Math.round(t), 0, N - 1);
    if (n !== shown) { shown = n; tickEls.forEach((el, j) => el.classList.toggle("cur", j === n)); light(); }
    say();
  }

  /* The bands and their lettering, once the sculpture's frame is there to
     stand round: they are drawn with it, so they never trail the body. */
  const floorNow = () => lerp(lerp(ground(0), ground(1), ease(clamp(c, 0, 1))), ground(2), ease(clamp(c - 1, 0, 1))) + ease(clamp((c - 2) * 1.2, 0, 1)) * H() * .95;      // going on, they run out by the foot of the screen
  function ring() {
    due = false;
    const some = banded() || c > 0 && c < 1 || c > 1 && c < 2;
    if (Echo.canvas.hidden === some) { Echo.canvas.hidden = !some; letters.style.display = some ? "" : "none"; }      // nothing there is not worth a layer
    if (!some) return;
    if (Echo.read(floorNow())) drawnFrom++;
    const as = [drawnFrom, floorNow(), wide, t, c, enter, pointed, idx, selection.size, W(), H()].join(); if (as === drawnAs) return; drawnAs = as;      // as they were
    const pe = ease(clamp(c, 0, 1)), ce = ease(clamp(c - 1, 0, 1)), o = [];
    const base = floorNow(), top = lerp(NAME * H() + 14, .5 * H(), ce);
    const under = name => /[gjpqy]/.test(name.split(" ").pop()) ? 22 : 0;                 // clear of a "g" or "y" in the big name
    Echo.draw(wide, COLOUR, base);
    marksAt = [];
    let inner = 0;
    FAMS.forEach((f, j) => {
      const band = wide[j];
      if (c < 1) for (let p = Math.max(0, Math.ceil(t - .999)); p <= Math.min(N - 1, t + .999); p++) {
        const s = setsOn(p)[j], d = p - t;
        if (s.length) letter(o, "a" + p, j, s.map(m => nb(m.name)), s.map(m => m.id), inner, band, base, top + under(PROGRAMS[p].name),
          -d - (1 - out(enter * 1.6 - .5)), clamp(1 - Math.abs(d) * 1.3 - c * 2.6, 0, 1));
      }
      const s = mine[j], k = c - 1;
      if (k > .3 && s.length) letter(o, "c", j, [FAMILIES[f].name + "\u00a0" + s.length], [f], inner, band, base, top, -(1 - out((k - .35) / .65)), clamp(k * 2.4 - 1, 0, 1) * clamp(1 - (c - 2) * 5, 0, 1));
      inner += band;
    });
    letters.style.clipPath = "inset(0 0 " + Math.max(0, H() - base).toFixed(1) + "px 0)";      // it comes up out of the ground line
    letters.innerHTML = o.join("");
  }
  const onFrame0 = sculpt.onFrame;
  sculpt.onFrame = () => { onFrame0(); if (active) ring(); };
  addEventListener("visibilitychange", () => { drawnAs = ""; due = active; });
  Echo.canvas.addEventListener("webglcontextrestored", () => { drawnAs = ""; due = active; });

  /* The body shows the program in view in its families' hues; a name touched
     shows its own muscle, or its family. */
  function light() {
    const ms = (sec === "programs" ? setsOn(shown) : mine).flat();
    sculpt.setHighlight((!pointed ? ms : sec === "chosen" ? ms.filter(m => m.family === pointed) : [{ id: pointed }]).map(m => m.id));
  }

  /* ---------------------------------- words --------------------------------- */
  const setsOf = m => exercisesFor(m.id).length ? weeklyTarget(m, selection.priority(m.id)) || 0 : 0;
  function sentence(ms) {
    const n = ms.length, fams = FAMS.map(k => ({ k, n: ms.filter(m => m.family === k).length })).filter(f => f.n).sort((x, y) => y.n - x.n);
    const ns = fams.map(f => FAMILIES[f.k].name.toLowerCase());
    const gist = fams.length === 4 ? " <em>across the whole body.</em>" : fams.length === 1 ? "\u00a0from <em>" + ns[0] + " alone.</em>"
      : fams[0].n / n >= .6 ? " <em>mostly from\u00a0" + ns[0] + ".</em>" : "\u00a0of <em>" + andList(ns) + ".</em>";
    return COUNT[n] + " muscle " + (n === 1 ? "group" : "groups") + gist;
  }
  function say() {
    const key = sec + ":" + (sec === "programs" ? shown : idx);
    if (key === said || enter < .35) return;
    if (sec !== "programs" && Math.abs(c - SECS.indexOf(sec)) > .45) return;
    said = key;
    const p = PROGRAMS[sec === "programs" ? shown : idx];
    if (sec === "programs") {
      const cutAt = [". ", ": ", " — ", ", "].map(q => p.why.indexOf(q) + 1).find(q => q > 0) || 0;      // its first words large
      setWords({ words: "l fx-why", body: "r", top: (GROUND[0] * 100 + .2) + "%", html: "<p>" + (cutAt ? "<b>" + p.why.slice(0, cutAt) + "</b>" + p.why.slice(cutAt).replace(/^—? ?/, "") : p.why) + "</p>" });
      if (enter === 1 && !reduce) wordsEl.classList.add("live");
    } else if (sec === "yours" || sec === "work") {
      wordsEl.classList.add("out");
    } else {
      writeChosen();
    }
    if (sec !== "yours" && sec !== "work") showWords();
  }
  /* The sentence. The sets it comes to are written below the bands (paintSum), and here for a screen reader. */
  function writeChosen() {
    const ms = selection.muscles(), n = COUNT[ms.length], s = sentence(ms);
    setWords({ words: "l fx-say", body: "r", top: "", html: "<h1><span class=\"fx-first\">" + n + "</span>" + s.slice(n.length) + "</h1><p class=\"visually-hidden\">About " + ms.reduce((a, m) => a + setsOf(m), 0) + " hard sets a week to start</p>" });
    fitSentence();
  }
  const amp = s => s.replace("&", "&amp;");
  const tell = id => Portraits.say(selection, id);
  /* The sentence as large as the room over the figure allows, and the size it came to, kept. */
  const sizes = new Map(), sentenceKey = () => [sentence(selection.muscles()), W(), H(), document.fonts.status].join();
  const fitSentence = () => { const h1 = wordsEl.querySelector("h1"); h1.style.fontSize = sizeOf(sentence(selection.muscles())); };
  function sizeOf(s) {
    const key = sentenceKey(); if (sizes.has(key)) return sizes.get(key);
    const box = document.createElement("div"), room = H() * .3; box.className = "words fx-say body-r"; box.style.visibility = "hidden"; box.innerHTML = "<h1>" + s + "</h1>"; phone.append(box);
    const h1 = box.firstChild;
    const px = n => W() * .235 - n, big = n => { h1.style.fontSize = px(n) + "px"; return px(n) > 30 && (h1.scrollWidth > h1.clientWidth || h1.offsetHeight > room); };
    let lo = 1, hi = Math.max(1, Math.ceil(px(0) - 30));      // a pixel at a time, found by halves
    while (lo < hi) { const n = lo + hi >> 1; big(n) ? lo = n + 1 : hi = n; }
    big(lo); box.remove(); sizes.set(key, h1.style.fontSize);
    return h1.style.fontSize;
  }
  const hush = () => { said = ""; wordsEl.classList.add("out"); };

  /* --------------------------------- moving --------------------------------- */
  function move(key, to, ms, done) {
    const now = { t, c, enter }[key];
    run = { key, from: now, to, ms: reduce ? 1 : ms, at: 0, done, sent: key !== "t" && now !== 3 && to !== 3 };
  }
  function step(d) {                        // sideways: another program
    if (sec === "yours") return Portraits.nudge(d);
    if (sec !== "programs") return;
    const to = clamp(idx + d, 0, N - 1); if (d) turned = true;
    idx = to; unpoint();
    move("t", idx, 520);
  }
  function go(d) {                          // up and down: the next screen, or back; false while one is still arriving
    if (run && run.key !== "t") return false;
    unpoint();
    const at = SECS.indexOf(sec), to = at + d;
    if (to < 0) return leave();
    if (sec === "work" && Work.go(d)) return;
    if (to > 3) return;
    if (to === 3) { Work.el.hidden = false; Work.start(selection.muscles()); Work.take(Echo.contour(Math.max(1, wide.find(v => v > 1) || 1), ground(2)), ground(2)); phone.classList.add("working"); }
    if (sec === "yours" && d > 0 && selection.isEmpty()) return Portraits.refuse();
    if (at === 0) {
      t = idx;
      const p = PROGRAMS[idx], same = selection.basedOn === p && selection.matchingProgram() === p;      // what was put on Focus or Maintain stays
      if (!edited(idx)) { started = idx; if (!same) selection.applyProgram(p); }
    }
    if (to === 1) { tell(); Portraits.start(); }
    const was = sec;
    sec = SECS[to]; hush(); light(); idle = -1;
    if (was === "programs") sunk = true;
    move("c", to, to === 3 || was === "work" ? 1500 : 1200, was === "work" ? () => { Work.el.hidden = true; phone.classList.remove("working"); Work.frame(0, 0); } : null);
  }
  function open() {
    active = true; sec = "programs"; c = 0; t = idx; enter = 0; shown = -1; said = "";
    from = { ...curCam };
    root.hidden = ticks.hidden = false; idle = 0;
    phone.classList.add("focusing");
    wordsEl.classList.add("out"); retireMarks();
    fitNames(); move("enter", 1, 1500);
  }
  function leave() {
    hush(); from = { ...LAYOUTS[LAST].cam };
    move("enter", 0, 900, () => {
      active = false; root.hidden = ticks.hidden = sum.hidden = true; Portraits.paint(0, 0);
      phone.classList.remove("focusing"); sculpt.setHighlight(null);
      jump(LAST);
    });
  }
  /* Measure takes over from the week's sets, and gives back to them. */
  function park() { active = false; root.hidden = ticks.hidden = sum.hidden = true; Portraits.paint(0, 0); phone.classList.remove("focusing", "working", "alone"); }
  function resume() { active = true; root.hidden = ticks.hidden = false; phone.classList.add("focusing", "working", "alone"); away = false; }
  const camAt = v => {
    const a = clamp(Math.floor(v), 0, N - 1), b = Math.min(N - 1, a + 1), k = clamp(v - a, 0, 1);
    return mix(CAM[PROGRAMS[a].id], CAM[PROGRAMS[b].id], k);
  };
  const mix = mixCam;

  function frame(dt) {
    if (due) ring();                        // the sculpture had nothing new to draw
    if (run) {
      run.at += dt * 1000;
      const k = clamp(run.at / run.ms, 0, 1), v = lerp(run.from, run.to, run.key === "t" ? out(k) : run.sent ? 1 - (1 - k) ** 2 : k);      // sent by a finger, it leaves at once
      if (run.key === "t") t = v; else if (run.key === "c") c = v; else enter = v;
      if (k >= 1) { const d = run.done; run = null; if (d) { d(); return; } }
    }
    const nr = near(), shown = Math.max(nr, dip());
    if (idle >= 0 && !run && !down && sec === "programs" && (idle += dt) > 4 + DIP) idle = -1;
    if (shown && !strung) {       // from Programs the threads draw themselves in as the colour sinks
      strung = true;
      for (const m of MUSCLES) Threads.set(m.id, selection.has(m.id), INK, sunk && selection.has(m.id) && !reduce ? middle(m.id) : null);
      sunk = false;
    }
    if (!shown && strung) { strung = false; Threads.clear(); }
    if (sec === "yours" && !run) Portraits.step(dt);
    if (cut != null) setCut(null);
    Threads.show = Math.max(clamp((nr - .1) / .5, 0, 1), dip()); Threads.weight = Portraits.weight(); Threads.hush(nr > .5 ? Portraits.quiet() : 0);
    if (nr) for (const m of MUSCLES) if (Threads.tone(m.id, INK.map((v, i) => lerp(FAINT[i], v, lerp(1, Portraits.tone(m.id), nr))))) sculpt.schedule();
    Portraits.hand.pull(down && down.mode === "pull" && sec === "yours" && !run ? clamp(Threads.press.y - down.y, -150, 40) : pullBack *= Math.exp(-dt * 9));
    if (down && down.mode === "pull") pullBack = clamp(Threads.press.y - down.y, -150, 40);
    if (strung && (Threads.step(dt) || dip())) sculpt.schedule();
    paint(dt);
    curCam = c <= 1 ? mix(camAt(t), Portraits.cam(), ease(c)) : mix(Portraits.cam(), chosenCam(), ease(Math.min(1, c - 1)));
    if (c > 2) { const e = ease(clamp((c - 2) * 1.25, 0, 1)); curCam = { ...curCam, x: curCam.x + 1.25 * e, az: curCam.az + 24 * e }; Work.frame(dt, c - 2); }
    if (away !== (c === 3)) { away = c === 3; phone.classList.toggle("alone", away); away ? sculpt.setHighlight(null) : light(); }
    if (away) return;      // the marble leaves, and takes its outer bands along; out of sight, its lines rest too
    if (enter < 1) curCam = mix(from, curCam, ease(enter));
    // a phone narrower for its height than 390 × 844 stands further back, so the names stay clear
    film({ ...curCam, d: curCam.d * lerp(1, narrow(), enter * (1 - near())) }, near() * .55);
    if (c !== 1) Outline.ask();      // no bands stand on Make it yours
  }
  const narrow = () => Math.max(1, H() / W() / (844 / 390));
  let strung = false, sunk = false, pullBack = 0, away = false;
  /* Left alone on Programs for a few seconds, the bands once dip into the
     marble, where they will go: the way on, shown instead of written. */
  const DIP = 1.9;
  let idle = -1;
  const dip = () => reduce || sec !== "programs" || idle < 4 ? 0 : Math.pow(Math.sin(Math.PI * clamp((idle - 4) / DIP, 0, 1)), 2);
  const middle = id => { const c = sculpt.flowFrames.centers, r = sculpt.muscleOf.indexOf(id); return [c[r * 4], c[r * 4 + 1], c[r * 4 + 2]]; };
  const scale0 = sculpt.traceScale.bind(sculpt);
  sculpt.traceScale = () => lerp(scale0(), Portraits.SCALE, Threads.show);         // the stone keeps its lines as the camera nears
  /* Chosen muscles are drawn in ink, as on the desktop; a family's colour is for the bands and the words. */
  const INK = [36, 32, 27].map(v => v / 255), FAINT = [138, 129, 116].map(v => v / 255);
  sculpt.tintTargets = () => sculpt.tintBuffer || (sculpt.tintBuffer = new Float32Array(sculpt.model.regions.length));
  /* In or out, its threads pulled or drawn from the point touched. */
  function toggle(id, at) {
    at = at || middle(id);
    selection.toggle(id); light();
    Threads.set(id, selection.has(id), INK, reduce ? null : at);
    navigator.vibrate?.(8); tell(id);
    sculpt.schedule();
  }
  /* The program as it came, every thread back where it was. */
  function startOver() {
    const p = PROGRAMS[started < 0 ? idx : started], was = new Set(selection.ids);
    selection.applyProgram(p); light();
    for (const m of MUSCLES) if (was.has(m.id) !== selection.has(m.id)) Threads.set(m.id, selection.has(m.id), INK, reduce ? null : middle(m.id));
    tell(); sculpt.schedule();
  }
  const ACTS = { on: () => go(1), undo: startOver };
  Portraits.el.addEventListener("focusin", e => { if (e.target.dataset.id && sec === "yours") Portraits.goTo(e.target.dataset.id); });
  Portraits.el.addEventListener("click", e => {                // the keyboard's way
    const b = e.target.closest("button");
    if (!b || sec !== "yours" || run) return;
    b.dataset.act ? ACTS[b.dataset.act]() : toggle(b.dataset.id);
  });

  /* For the screen after this one (readyNext, method.js): before Programs its names, before Make it yours
     the names there, before What you have chosen its sentence, before Training focus its muscles, before Measure its ring. */
  function ready() {
    if (!active) { fits(); const el = nameEls.find(e => !e.fits); if (!el) return false; root.hidden = false; fitName(el); root.hidden = true; return true; }
    if (run || enter < 1) return false;
    if (sec === "programs") return Portraits.ahead();
    if (sec === "yours") return !selection.isEmpty() && !sizes.has(sentenceKey()) && (sizeOf(sentence(selection.muscles())), true);
    if (sec === "chosen") return Work.ahead(selection.muscles());
    if (sec === "work") return Work.state.end && Work.state.still > 3 && Ring.before();      // on the week, which is only read: what comes next has the whole plan in it
    return false;
  }

  /* ---------------------------------- touch --------------------------------- */
  function unpoint() { if (pointed) { pointed = null; light(); } }
  let t0 = 0;
  /* A finger held on the marble bends the threads under it. */
  const feel = e => { if (!down) return; Threads.press.x = e.clientX; Threads.press.y = e.clientY; };
  phone.addEventListener("pointermove", feel);
  const touch = {
    down() { idle = -1; t0 = t; if (sec === "work") return Work.touch.down(down.x, down.y); if (run && run.key === "t") run = null; if (sec === "yours" && !run) { Portraits.hand.down(); Threads.press.x = down.x; Threads.press.y = down.y; Threads.press.to = 1; } },
    hold(x, y) { if (sec === "work") return !run && Work.touch.grab(); return false; },
    up() { if (sec === "work") return Work.touch.up(); },
    pull(dy) { if (sec === "work" && !run) Work.touch.pull(dy); },
    drag(dx, dy, y) {
      if (sec === "work") return run ? null : Work.touch.drag(dx, y);
      if (sec === "yours" && !run) return Portraits.hand.drag(dx);
      if (sec === "programs" && !(run && run.key !== "t")) { const v = t0 - dx / W(); t = v < 0 ? v * .35 : v > N - 1 ? N - 1 + (v - N + 1) * .35 : v; } },
    drop(dx, ms) {
      const fast = Math.abs(dx) / ms > .35 && Math.abs(dx) > 24, d = fast || Math.abs(dx) > W() * .25 ? -Math.sign(dx) : 0;
      if (sec === "yours") return run ? null : Portraits.hand.drop(dx);
      if (sec !== "programs") return;
      step(clamp(d, -1, 1));
    },
    tap(x, y) {
      if (sec === "programs") { sculpt.renderIds(sculpt.live(), "live"); if (sculpt.regionAt(x, y) >= 0) return go(1); }      // the body itself is the way on
      if (sec === "yours") return run ? null : tapMarble(x, y);
      if (sec === "work") return run ? null : Work.touch.tap(x, y);
      if (sec === "chosen") { const r = sum.getBoundingClientRect(); if (y > r.top - 8 && x < r.right) return go(1); }      // as on Training focus, the number is also a way on
      // the word under the finger; on What you have chosen, anywhere on its band
      let id = null, best = 46;
      if (sec === "programs") for (const m of marksAt) { const d = Math.hypot(m.x - x, (m.y - y) / Math.max(1, m.w / 44)); if (d < best) { best = d; id = m.id; } }
      else if (y < ground(2)) { const d = Echo.at(x, y); let e = 0; FAMS.some((f, j) => { e += wide[j]; if (d > 0 && d < e) { id = f; return true; } }); }
      pointed = id && id !== pointed ? id : null;
      light();
    }
  };
  /* The muscle at a point, or the one just beside it. */
  function under(x, y) { sculpt.renderIds(sculpt.live(), "live"); return sculpt.muscleAt(x, y) || sculpt.muscleNear(x, y, 9); }
  /* A touch is for the muscle in view; its lines go from where it fell, or from its middle. */
  function tapMarble(x, y) {
    if (Portraits.onUndo(x, y)) return startOver();
    if (Portraits.onHint(x, y)) return go(1);
    if (Portraits.onNext(x, y)) return Portraits.nudge(1);
    const id = Portraits.now();
    toggle(id, under(x, y) === id ? surfaceAt(x, y, id) : null);
  }
  /* Where on the muscle's surface a point of the screen falls (the shader's own
     coordinates): the nearest of its triangles there. */
  let mesh = null;
  function surfaceAt(x, y, id) {
    const m = sculpt.model, st = m.vertexBytes;
    if (!mesh) { const b = meshBytes(m), vb = m.vertexCount * st; mesh = { v: new DataView(b.buffer, b.byteOffset, vb), i: m.wideIndices ? new Uint32Array(b.slice(vb).buffer) : new Uint16Array(b.slice(vb).buffer) }; }
    const { min, max } = m.bounds, ext = max.map((v, i) => v - min[i]), M = sculpt.camera(sculpt.live()).matrix, { cw, ch } = sculpt.size;
    const P = i => { const o = i * st, p = [0, 1, 2].map(a => min[a] + mesh.v.getUint16(o + a * 2, true) / 65535 * ext[a]), w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15];
      return { p, w, x: ((M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w + 1) / 2 * cw, y: (1 - (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w) / 2 * ch }; };
    const mine = sculpt.muscleOf.map(q => q === id);
    let best = null, off = Infinity;
    for (let t = 0; t < m.indexCount; t += 3) {
      const o = mesh.i[t] * st;
      if (!mine[mesh.v.getUint8(o + 10) + mesh.v.getUint8(o + 13) * 256]) continue;
      const a = P(mesh.i[t]), d = Math.hypot(a.x - x, a.y - y);
      if (d > off + 12) continue;
      const score = d + a.w * .6;                  // beside the finger, and on the side facing it
      if (!best || score < best.score) { best = { score, p: a.p }; off = Math.min(off, d); }
    }
    return best && [best.p[0] - min[0] - ext[0] / 2, best.p[1], best.p[2]];
  }
  addEventListener("resize", () => { if (active) { fitNames(); Portraits.fit(); if (sec === "work") Work.fit(); } });
  return { open, go, step, frame, ready, touch, toggle, under, park, resume, past() { this.show("work"); Work.el.hidden = false; Work.start(selection.muscles()); Work.settle(); Work.frame(.016, 1); Work.el.hidden = true; park(); }, get idle() { return idle; }, set idle(v) { idle = v; }, get active() { return active; }, get state() { return { sec, t, c, enter, busy: !!run }; },
           show(s) { if (!active) open(); run = null; enter = 1; t = idx; sec = s; c = SECS.indexOf(sec); unpoint(); if (selection.isEmpty()) selection.applyProgram(PROGRAMS[idx]); if (sec !== "programs") started = idx; tell(); Portraits.start(); strung = false; Threads.clear(); said = ""; shown = -1; } };
})();
