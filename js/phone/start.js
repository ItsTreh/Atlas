/* ATLAS on a phone: the way in. Five start screens, another one each time the
   page opens, as on the desktop (js/start.js), each made again for a tall
   screen: one word, one body, and the ground.

     colossus   the camera lies on the ground; the figure towers over ATLAS
     carried    the figure carries the word on its shoulders; pull it up
     carved     the word runs up the screen, cut out of the ground; step through
     stone      the marble fills the screen; turn it
     monument   the letters stand round the whole figure

   All five are one movement, p (0 the start screen, 1 the opening): the finger
   scrubs it, and half way is far enough. The camera goes to the opening's own
   shot and the letters go up to the header, where they stay. */
"use strict";
Start = (() => {
  const W = () => innerWidth, H = () => innerHeight;
  /* Places are given on a 390 x 844 screen, from its middle, and follow the height, as the body does. */
  const u = () => Math.min(H() / 844, W() / 370), X = x => W() / 2 + (x - 195) * u(), Y = y => y * H() / 844;
  const BASE = .8185;                 // from the top of a letter's line to its baseline, of its size
  const SETS = {
    colossus: { cue: "Swipe up to begin.", cut: "legs", into: "through", at: [24, 30],
      cam: { az: -17, el: -30, ty: 58, d: 110, x: .5, y: .545, f: 70 },
      letters: () => put([["A", 7], ["T", 78], ["L", 144], ["A", 247], ["S", 324]], 706, 111) },
    carried: { cue: "Pull the figure up.", into: "behind", at: [24, 30],
      cam: { az: 4, el: 3, ty: 140, d: 150, x: .5, y: .85, f: 36 },
      letters: () => [...row("AT", 195, 389, 226), ...row("LAS", 194, 567, 222)] },
    carved: { cue: "Step through.", into: "veil", at: [24, 30], narrow: true,
      cam: { az: -8, el: 1, ty: 80, d: 505, x: .56, y: .5, f: 20 } },
    stone: { cue: "Turn the figure.", into: "front", at: [24, 30], turns: true,
      cam: { az: 168, el: -8, ty: 128, d: 71, x: .6, y: .535, f: 50 },
      letters: () => row("ATLAS", 195, 776, 121) },
    monument: { cue: "Touch the sculpture to begin.", into: "behind", at: [24, 30],
      cam: { az: -70, el: 1, ty: 80, d: 508, x: .5, y: .515, f: 21.5 },
      letters: () => [...put([["A", -4], ["T", 208]], 332, 278), ...put([["L", 8], ["A", 196]], 562, 278), ...put([["S", 20]], 792, 278)] }
  };
  const NAMES = Object.keys(SETS), KEY = "atlas.phone.start";

  /* ---------------------------------- which one --------------------------------- */
  /* Drawn like cards from a shuffled pack: all five before any comes again. */
  function draw() {
    const asked = new URLSearchParams(location.search).get("start");
    if (Object.hasOwn(SETS, asked)) return asked;
    let kept = {}; try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
    let deck = (kept.deck || []).filter(n => SETS[n]);
    if (!deck.length) { deck = NAMES.slice(); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } if (deck[0] === kept.last) deck.push(deck.shift()); }
    const name = deck.shift();
    try { localStorage.setItem(KEY, JSON.stringify({ deck, last: name })); } catch {}
    return name;
  }

  /* ----------------------------------- layers ----------------------------------- */
  const make = (cls, tag = "div") => { const e = document.createElement(tag); e.className = cls; e.hidden = true; return e; };
  const ink = make("st-ink"), veil = make("st-veil", "canvas"), front = make("marks st-front"), say = make("st-say");
  phone.insertBefore(ink, ringBack); phone.insertBefore(front, ringFront); phone.insertBefore(veil, ringFront); phone.insertBefore(say, document.querySelector(".mast"));
  const vg = veil.getContext("2d"), ruler = document.createElement("canvas").getContext("2d");
  const LAYER = { through, behind: layer, front };

  /* A row of letters, each its own, set by the type's own spacing. */
  function row(text, cx, base, size, track = 0) {
    ruler.font = "400 100px " + SERIF;
    const at = []; let x = 0;
    for (let i = 0; i < text.length; i++) { at.push(x); x += (ruler.measureText(text.slice(i, i + 2)).width - ruler.measureText(text.slice(i + 1, i + 2)).width) / 100 + track; }
    const wide = (x - track) * size;
    return put([...text].map((c, i) => [c, cx - wide / 2 + at[i] * size]), base, size);
  }
  const SERIF = '"Cormorant Garamond", Garamond, serif', GROUND = "#edeae4";      // the ground as it looks with its grain
  const put = (list, base, size) => list.map(([c, x]) => ({ c, x, base, size }));

  const wanted = fresh && new URLSearchParams(location.search).get("start") !== "off";
  let active = wanted, name = "", S = null, els = [], home = [], p = 0, v = 0, goal = 0, from = 0, held = false, spin = 0, spun = 0, spin0 = 0, intro = 0, on = false;
  /* Where each letter of the header stands. */
  function readHome() {
    const t = document.querySelector(".brand"), r = document.createRange(), top = t.getBoundingClientRect().top, n = t.firstChild, k = parseFloat(getComputedStyle(t).fontSize);
    const shift = new DOMMatrix(getComputedStyle(t).transform).m42;
    home = [...n.data].map((_, i) => { r.setStart(n, i); r.setEnd(n, i + 1); return { x: r.getBoundingClientRect().left, base: top - shift + BASE * k, size: k }; });
  }
  function build(which) {
    clear(); told = false; stood = cutBy = "";
    name = which; S = SETS[name];
    readHome();
    say.innerHTML = '<h1 class="visually-hidden">ATLAS</h1><p>A weekly training planner.</p><p><i>' + S.cue + "</i></p>";
    say.className = "st-say" + (S.narrow ? " narrow" : ""); say.dataset.v = name;
    say.style.left = Math.max(20, X(S.at[0])).toFixed(1) + "px"; say.style.top = "calc(env(safe-area-inset-top) + " + Y(S.at[1]).toFixed(1) + "px)";
    if (S.at[0] < 100) say.style.left = "24px";
    say.hidden = false;
    ink.hidden = veil.hidden = S.into !== "veil";
    front.hidden = S.into !== "front";
    if (S.letters) {
      const box = LAYER[S.into];
      els = S.letters().map(l => { const e = document.createElement("span"); e.className = "st-l"; e.textContent = l.c; e.style.fontSize = (l.size * u()).toFixed(2) + "px"; box.appendChild(e); return { ...l, e }; });
    }
  }
  function clear() { for (const l of els) l.e.remove(); els = []; for (const e of [ink, veil, front, say]) e.hidden = true; vg.clearRect(0, 0, veil.width, veil.height); }

  /* ---------------------------------- each frame --------------------------------- */
  const out = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  /* The letters: from where they stand to the header, one a little after the other. */
  let stood = "";                                         // what the letters were last placed by: while it is the same, so are they
  function letters() {
    const neck = name === "carried" && sculpt.axis ? sculpt.axisPoint(1) : null;
    if (neck && p < .002 && !intro) letters.neck = neck.y;
    const key = [name, p, neck && neck.y, letters.neck, W(), H()].join(); if (key === stood) return; stood = key;
    els.forEach((l, i) => {
      const h = home[i], late = name === "carried" ? .06 + (i > 1) * .05 : i * .022, k = ease(clamp((p - late) / (.98 - late), 0, 1)), size = l.size * u() * Math.pow(h.size / (l.size * u()), k);
      let x = X(l.x), base = Y(l.base);
      if (neck && letters.neck) base += neck.y - letters.neck;                 // it stands on the shoulders, and goes up with them
      const y = lerp(base - BASE * l.size * u(), h.base - BASE * h.size, k);
      l.e.style.transform = "translate(" + lerp(x, h.x, k).toFixed(2) + "px," + y.toFixed(2) + "px) scale(" + (size / (l.size * u())).toFixed(4) + ")";
    });
  }
  /* The ground with the word cut out of it, and the way through: into the L, until there is no ground left. */
  let cutBy = "";
  function cutOut() {
    const w = W(), h = H(), dpr = Math.min(2, devicePixelRatio || 1), key = [p, w, h, dpr].join(); if (key === cutBy) return; cutBy = key;
    if (veil.width !== Math.round(w * dpr) || veil.height !== Math.round(h * dpr)) { veil.width = Math.round(w * dpr); veil.height = Math.round(h * dpr); }
    vg.setTransform(dpr, 0, 0, dpr, 0, 0); vg.globalCompositeOperation = "source-over"; vg.clearRect(0, 0, w, h);
    const e = ease(clamp(p / .8, 0, 1)), z = Math.exp(4.5 * e), a = clamp(1 - (p - .5) / .08, 0, 1);      // its edges have left the screen before the last of it goes
    ink.style.opacity = clamp(1 - (p - .1) / .34, 0, 1).toFixed(3);
    if (a <= 0) return;
    vg.globalAlpha = a; vg.fillStyle = GROUND; vg.fillRect(0, 0, w, h);
    vg.globalCompositeOperation = "destination-out"; vg.globalAlpha = 1;
    ruler.font = "600 100px " + SERIF;
    const long = ruler.measureText("ATLAS").width / 100, size = Math.min((h - Y(74)) / long, w * .72), base = X(304), foot = h / 2 + long * size / 2;
    const ax = base - .33 * size, ay = foot - (ruler.measureText("AT").width / 100 + .165) * size;      // a point on the L's stem
    vg.translate(lerp(ax, w * .5, e), lerp(ay, h * .5, e)); vg.scale(z, z); vg.translate(-ax, -ay);
    vg.translate(base, foot); vg.rotate(-Math.PI / 2);
    vg.font = "600 " + size.toFixed(2) + "px " + SERIF; vg.fillStyle = "#000"; vg.fillText("ATLAS", 0, 0);
  }
  function frame(dt) {
    if (!S) return;                                      // the letters are on their way
    if (!held) {
      if (reduce) p = goal;
      else { v += (22 * (goal - p) - 9.2 * v) * dt; p += v * dt; if (Math.abs(goal - p) < .0015 && Math.abs(v) < .01) { p = goal; v = 0; } }
    }
    if (intro > 0) intro = reduce ? 0 : Math.max(0, intro - dt / 1.9);
    if (S.turns && !held) { spin += spun * dt; spun *= Math.exp(-dt * 2.1); }
    const q = clamp(p, 0, 1), k = ease(q), c = { ...S.cam }, i = 1 - out(1 - intro);
    c.az += spin * (1 - k) - 15 * i; c.d *= 1 + .16 * i; c.ty += 3 * i;
    if (p < 0) c.d *= 1 - p * .5;                        // pulled the wrong way, it gives a little
    curCam = mixCam(c, LAYOUTS[0].cam, k);
    const cuts = q < .5 ? S.cut ?? null : on ? LAYOUTS[0].cut : null; if (cut !== cuts) setCut(cuts);
    film(curCam, 1 - q);
    // the opening's own word and words come in as the figure arrives
    if (q > .74 !== on) {
      on = !on;
      if (on) { setWords(LAYOUTS[0]); marks = makeMarks(LAYOUTS[0]); if (!reduce) marks.els[0].animate([{ opacity: 0 }, { opacity: 1 }], 700); }
      else { wordsEl.classList.add("out"); retireMarks(); }
    }
    if (on && q > .8 && wordsEl.classList.contains("pre")) showWords();
    say.style.opacity = clamp(1 - q * 4.5, 0, 1).toFixed(3); say.style.transform = "translateY(" + (-q * 40).toFixed(1) + "px)";
    letters(); if (S.into === "veil") cutOut();
    if (goal === 1 && p === 1) { active = false; clear(); at = 0; T = 0; curCam = camOf(0); azOff = 0; }
  }

  /* ----------------------------------- moving ------------------------------------ */
  function open(which) { active = true; p = v = goal = 0; spin = spun = 0; intro = 1; on = false; paused = false; retireMarks(); wordsEl.classList.add("out"); build(which || draw()); }
  /* Back from the opening: the same screen, the way it was left. */
  function back(next) {
    if (active) return;
    active = true; on = true; intro = 0; spin = spun = 0; v = 0; goal = 0; p = 1; build(next ? draw() : name || draw()); letters.neck = 0;
    if (reduce) p = 0;
    if (name === "carried") {                        // where the shoulders are on its own screen
      const c = S.cam; film({ ...c }, 1); const n = sculpt.axisPoint(1); if (n) letters.neck = n.y;
    }
  }
  const go = d => { if (d > 0) goal = 1; else if (goal) goal = 0; };
  let turning = false, told = false;
  /* What the hint says once the figure has been turned. */
  function toldOnce() {
    if (told) return; told = true;
    const i = say.querySelector("i"); i.animate([{ opacity: 1 }, { opacity: 0 }], 260).onfinish = () => { i.textContent = "Swipe up to begin."; i.animate([{ opacity: 0 }, { opacity: 1 }], 420); };
  }
  const touch = {
    down() { held = false; from = p; spin0 = spin; turning = false; },
    drag(dx) { if (!S.turns) return; turning = held = true; toldOnce(); const was = spin; spin = spin0 + dx * .42; spun = lerp(spun, (spin - was) / Math.max(1 / 120, (performance.now() - touch.t) / 1000 || .016), .5); touch.t = performance.now(); intro = 0; },
    pull(dy) { held = true; v = 0; intro = 0; p = from - dy / (H() * .46); if (p < 0) p *= .25; if (p > 1) p = 1; if (reduce) p = from; },
    up(dy, ms) { if (!held) return; held = false; if (turning) { spun = clamp(spun, -260, 260); return; } const fast = -dy / Math.max(1, ms); v = clamp(fast * 2, -3, 3); goal = p > .5 || fast > .45 ? 1 : fast < -.45 || p < .5 ? 0 : goal; },
    drop() {}, tap() { goal = 1; }
  };
  addEventListener("resize", () => { if (active && S) build(name); });
  /* The page opens here, from its first frame, so nothing of the opening flashes by. */
  if (wanted) { retireMarks(); for (const e of document.querySelectorAll(".mark-pos")) e.remove(); wordsEl.classList.add("out"); wordsEl.innerHTML = ""; setCut(null); document.fonts.load('400 100px "Cormorant Garamond"').then(() => open()); }
  return { open, back, go, frame, touch, stage: "start", scrubs: true, step(d) { if (S.turns) spun = -d * 90; else go(d); },
    get active() { return active; }, get state() { return { name, p, goal, spin }; }, set p(x) { p = goal = x; intro = 0; }, SETS };
})();
