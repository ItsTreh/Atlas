/* ===========================================================================
   Stages — moving between Targets, the Measure, Nutrition and the Week plan.

   One rule: motion helps the user understand where they are going;
   stillness helps them concentrate on what they are doing. So a change of
   stage runs in three phases, and nothing moves outside them:

     out      the stage's interface fades (STAGE_TIMING.out)
     moving   the new stage is drawn and the sculpture's camera travels to
              its shot; after STAGE_TIMING.settle the interface comes in
              group by group (data-shown), on time even when the camera's
              move runs longer
     idle     the camera has landed and everything is still; the controls
              are live and the sculpture can be picked

   The same three phases carry a change inside a stage that rearranges the
   screen (opening "A day of eating", "Shape your week", a generated week):
   relayout().

   Each stage registers a view (Stages.register): what to draw on entering,
   which shot the sculpture takes, how strongly it shows, which muscles it
   lights, and what the footer offers. This file only sequences them; the
   views own their content and the routine owns the data.

   The user moves with the navigation in the masthead, the footer's
   Continue, or an intentional scroll: a firm wheel gesture over anything
   that is not itself scrolling.

   The page can open held (start(name, true)): the stage is drawn but its
   interface stays out and the camera is the start screen's (start.js),
   until open() brings the stage in, as at the end of a change.
   ========================================================================= */

const STAGE_ORDER = ["targets", "measure", "nutrition", "plan"];
const STAGE_NAMES = { targets: "Targets", measure: "Measure", nutrition: "Nutrition", plan: "Week plan" };
/* The stages are numbered as a gallery numbers its rooms. */
const STAGE_NUMERALS = { targets: "I", measure: "II", nutrition: "III", plan: "IV" };

/* Phase lengths in ms; with reduced motion, just long enough to swap.
   `landBy` is the longest a change waits for the camera to land. */
const STAGE_TIMING = { out: 300, settle: 1250, outStill: 60, settleStill: 120, landBy: 5000 };

/* The wheel: how far (deltaY, summed while the gestures keep coming within
   `gap` ms) counts as meaning it, and how long after a pane scrolled the
   wheel is left to it. */
const STAGE_WHEEL = { threshold: 260, gap: 450, quiet: 450 };

/* Below this width, or on a portrait tablet (where the rails would leave
   the body no room between them), the sculpture sits in a band above the
   stage. css/styles.css uses the same query. */
const STAGE_NARROW = "(max-width: 759px), (max-width: 999px) and (orientation: portrait)";

/* A finger scrolls as a wheel does: after `slop` px it is a scroll, not a
   tap, and as it lifts it goes on as far as it would in `glide` ms. */
const STAGE_FINGER = { slop: 10, glide: 300 };

const Stages = {
  current: "targets",
  phase: "idle",
  busy: false,
  opening: false, // while the start screen holds the page (start.js)
  queued: null,   // a relayout asked for while busy, run when the change lands
  from: null,     // the stage a change came from, as the new one arrives
  at: null,       // where in the stage the page opens (a saved place), as it arrives
  held: false,    // while a finger scrolls (finger()): a page under it doesn't settle yet
  views: {},

  /**
   * A stage's view:
   *   arrive()      set up for arriving from elsewhere (before enter;
   *                 Stages.from is where from, null as the page opens,
   *                 when Stages.at is the saved place to open on, or null)
   *   place()       where the user is within the stage, saved so a reload
   *                 opens there (a string, or nothing)
   *   enter()       draw it, as it is entered or rearranged (before it is shown)
   *   shot()        the sculpture's shot (SCULPTURE_SHOTS), default the stage
   *   dim()         how strongly the sculpture shows, 0–1, default 1
   *   highlight()   muscle ids to light, or null; or { ids, selected,
   *                 pointed } to mark them as Targets marks a selection
   *   interactive() false while the sculpture is only shown, not picked
   *                 (Targets only; default true)
   *   footer()      { back, next, skip, hint }: each a label, or empty
   *   onBack(), onNext(), onSkip()   what those do, default the stages either side
   *   wheel()       false while the stage needs the wheel for itself
   *   follows()     true while the page moves with the wheel, not a step a gesture
   *   focus()       the element to focus once it is shown
   */
  register(name, view) { this.views[name] = view; },

  get root() { return $("atlas"); },
  get narrow() { return matchMedia(STAGE_NARROW).matches; },
  get wide() { return matchMedia("(min-width: 1240px)").matches; },
  get still() { return matchMedia("(prefers-reduced-motion: reduce)").matches; },
  /**
   * How much the frame and Targets are scaled up (CSS --ui-k, zoom). They
   * are drawn for a 1440 × 900 screen; on a larger one they grow with it,
   * by the same measure as the plates of the other three stages, so the
   * page keeps its proportions instead of spreading out. Never below 1:
   * a smaller screen keeps its own layouts, and a phone is never scaled.
   */
  get k() { return this.narrow ? 1 : Math.max(1, Math.min(innerWidth / 1440, innerHeight / 900)); },
  scaleUi() { document.documentElement.style.setProperty("--ui-k", this.k.toFixed(4)); },

  /**
   * The gallery light follows the pointer on the start screen, on Targets
   * and on the Measure, where the body is the thing looked at. Nutrition
   * and the Week plan are forms: there the light rests, as everything else does.
   */
  get lit() { return (this.opening || this.current === "targets" || this.current === "measure") && !this.still; },

  /** Week plan opens only once something is selected. */
  can(name) { return name !== "plan" || !routine.selection.isEmpty(); },

  /**
   * Shows a stage at once, with no motion: where the page opens, at `at`
   * within it (the view's saved place). `held` leaves its interface out for
   * the start screen, until open().
   */
  start(name, held = false, at = null) {
    if (!STAGE_ORDER.includes(name) || !this.can(name)) name = "targets";
    this.current = name;
    this.opening = held;
    this.from = null;
    this.at = at;
    this.paintStage();
    this.call("arrive");
    this.at = null;
    this.call("enter");
    this.phase = held ? "out" : "idle";
    this.root.dataset.phase = this.phase;
    if (held) delete this.root.dataset.shown;
    else { this.root.dataset.shown = ""; delete this.root.dataset.opening; }
    this.refresh();
    this.remember();
  },

  /**
   * The start screen hands the page over: the camera goes on to the stage's
   * shot from wherever the start screen left it, and the interface comes in
   * after `settle`, as at the end of a change.
   */
  open(settle = STAGE_TIMING.settle) {
    if (!this.opening) return;
    this.opening = false;
    delete this.root.dataset.opening;
    // The wheel gesture that finished the start screen may still be
    // running: it is spent, so it doesn't carry on to the next stage.
    this.wheelAt = performance.now();
    this.spent = true;
    this.run(() => {}, settle, () => this.landed());
  },

  /**
   * Back to the start screen (the wordmark): the interface goes out as in
   * any change, then the page is held on Targets, at How it works, as a new
   * visit opens, with everything entered still there. `then` brings the
   * start screen in. False when a change is under way.
   */
  hold(then) {
    if (this.busy || this.opening) return false;
    this.busy = true;
    delete this.root.dataset.shown;
    this.setPhase("out");
    setTimeout(() => {
      this.busy = false;
      this.start("targets", true);
      then();
    }, this.still ? STAGE_TIMING.outStill : STAGE_TIMING.out);
    return true;
  },

  /** The current stage's shot (SCULPTURE_SHOTS, or "targets"). */
  shot() { return this.call("shot") || this.current; },

  /** Moves to a stage: out, then the new one drawn while the camera travels, then still. */
  go(name, before) {
    if (!STAGE_ORDER.includes(name) || this.busy || !this.can(name)) return;
    if (name === this.current) { if (before) { before(); this.refresh(); } return; }
    // The way the stages are travelled, for the CSS: 1 forward, −1 back.
    this.root.style.setProperty("--fdir", STAGE_ORDER.indexOf(name) > STAGE_ORDER.indexOf(this.current) ? 1 : -1);
    this.run(() => {
      if (before) before();
      // What allowed the move may have changed on the way (the selection
      // cleared): then the stage stays where it is.
      this.from = this.current;
      if (this.can(name)) this.current = name;
      this.paintStage();
      this.call("arrive");
      this.call("enter");
      this.toTop();
    }, STAGE_TIMING.settle, () => {
      this.landed();
      announce(STAGE_NAMES[this.current] + ", step " + (STAGE_ORDER.indexOf(this.current) + 1) + " of " + STAGE_ORDER.length);
    });
  },

  /**
   * Rearranges the current stage the same way: `change` makes the new
   * state (and draws it) while the interface is out; `settle` is how long
   * the camera is given.
   */
  relayout(change, settle = 900) {
    if (this.busy) {
      // Asked mid-change (Generate pressed from the keyboard during a move):
      // done once the change lands, never dropped. If the stage it was asked
      // on has gone by then, only its state changes, for its next visit.
      const stage = this.current;
      this.queued = () => stage === this.current ? this.relayout(change, settle) : change();
      return;
    }
    this.run(() => { change(); this.call("enter"); this.toTop(); }, settle, () => this.landed());
  },

  run(change, settle, done) {
    this.busy = true;
    const still = this.still;
    delete this.root.dataset.shown;
    this.setPhase("out");
    setTimeout(() => {
      // A stage that throws while drawing still lets the change finish, so
      // navigation never stays busy. The error is still reported.
      try { change(); }
      finally {
        this.setPhase("moving");
        // Still within a stage: the phase turns idle once the camera has
        // landed too, however far round the body it had to go and however
        // slowly frames come. A camera that stops being drawn (a hidden tab,
        // a lost context) holds it STAGE_TIMING.landBy at most. The
        // interface doesn't wait for that: it comes in after `settle`, and
        // only becomes usable at idle.
        const until = performance.now() + STAGE_TIMING.landBy;
        const landed = () => {
          const left = typeof figure === "object" && figure.moveRemaining ? figure.moveRemaining() : 0;
          if (left > 0 && performance.now() < until) { setTimeout(landed, Math.min(left, 100)); return; }
          this.busy = false;
          this.setPhase("idle");
          done();
          const next = this.queued;
          this.queued = null;
          if (next) next();
        };
        setTimeout(() => { this.root.dataset.shown = ""; landed(); }, still ? STAGE_TIMING.settleStill : settle);
      }
    }, still ? STAGE_TIMING.outStill : STAGE_TIMING.out);
  },

  setPhase(phase) {
    this.phase = phase;
    this.root.dataset.phase = phase;
    this.refresh();
  },

  /** A stage arrives at its start: every pane in it scrolled to the top. */
  toTop() {
    const el = $("stage-" + this.current);
    for (const pane of [el, ...el.querySelectorAll("[data-scroll]")]) pane.scrollTop = 0;
  },

  /** Saves where the user is, for a reload (storage.js). */
  remember() {
    const at = this.call("place");
    savePlace({ stage: this.current, at: typeof at === "string" ? at : null });
  },

  /**
   * The change has landed: it is remembered, and focus follows the user to
   * the new screen when it was left behind on the old one.
   */
  landed() {
    this.remember();
    const active = document.activeElement;
    const lost = !active || active === document.body || !active.isConnected ||
      !!active.closest(".stage:not(.is-current)") || active.offsetParent === null;
    if (!lost) return;
    const el = this.call("focus") || $("stage-" + this.current).querySelector("h1");
    if (el) el.focus({ preventScroll: true });
  },

  next() {
    if (this.busy) return;
    if (this.call("onNext") === undefined) {
      const i = STAGE_ORDER.indexOf(this.current);
      if (i < STAGE_ORDER.length - 1) this.go(STAGE_ORDER[i + 1]);
    }
  },
  back() {
    if (this.busy) return;
    if (this.call("onBack") === undefined) {
      const i = STAGE_ORDER.indexOf(this.current);
      if (i > 0) this.go(STAGE_ORDER[i - 1]);
    }
  },

  /** Calls the current view's `fn`, if it has one; undefined if not. */
  call(fn, name = this.current) {
    const view = this.views[name];
    return view && typeof view[fn] === "function" ? view[fn]() : undefined;
  },

  /* ------------------------------- painting ------------------------------ */

  paintStage() {
    const root = this.root;
    root.dataset.stage = this.current;
    for (const name of STAGE_ORDER) $("stage-" + name).classList.toggle("is-current", name === this.current);
    $("stage-label").innerHTML = '<span class="n">' + STAGE_NUMERALS[this.current] + '</span> / ' + STAGE_NAMES[this.current];
  },

  /** Brings the sculpture, the navigation and the footer in line with the stage and phase. */
  refresh() {
    const idle = this.phase === "idle";
    if (typeof figure === "object") {
      figure.setLayout(this.narrow ? "mobile" : "desktop");
      figure.setInteractive(this.current === "targets" && idle && this.call("interactive") !== false);
      // While the start screen holds the page, the camera is its own.
      if (!this.lit) figure.setLight(0, 0);
      if (!this.opening) {
        figure.setShot(this.shot());
        const dim = this.call("dim");
        figure.setDim(dim === undefined ? 1 : dim);
        const lit = this.call("highlight") || null;
        if (lit && !Array.isArray(lit)) figure.setHighlight(lit.ids, lit); else figure.setHighlight(lit);
      }
    }
    this.root.dataset.layout = this.narrow ? "mobile" : "desktop";
    this.paintNav();
    this.paintFooter();
  },

  paintNav() {
    for (const b of document.querySelectorAll("#stage-nav [data-goto], #foot-dots [data-goto]")) {
      const name = b.dataset.goto;
      b.disabled = !this.can(name);
      if (name === this.current) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    }
  },

  paintFooter() {
    const f = this.call("footer") || {};
    const set = (id, text) => {
      const el = $(id);
      el.hidden = !text;
      if (text && el.textContent !== text) el.textContent = text;
    };
    // Back and the way on are a label over a line that ends in a barb
    // (css/styles.css, "the way on"): the label without its arrow.
    const dress = (id, text, back) => {
      const el = $(id);
      el.hidden = !text;
      if (!text || el.dataset.label === text) return;
      el.dataset.label = text;
      const label = '<span class="fx-label">' + esc(text.replace(/^\s*←\s*|\s*→\s*$/g, "")) + '</span>';
      el.innerHTML = label;
    };
    dress("foot-back", f.back, true);
    set("foot-skip", f.skip);
    dress("foot-next", f.next, false);
    $("foot-next").disabled = !!f.nextDisabled;
    $("foot-hint").textContent = f.hint || "";
  },

  /* -------------------------------- input -------------------------------- */

  /**
   * A finger on the page (a tablet, a laptop's touchscreen) as a wheel. The
   * page never scrolls by itself here, so an upright drag is sent on as wheel
   * events from where it began, and everything that takes the wheel answers
   * it. A page that moves with the wheel follows the finger; elsewhere a drag
   * is one gesture, sent as it lifts. Left alone: a second finger, a page
   * pinched larger, a sideways drag (it turns the body), whatever is dragged
   * by hand (touch-action: none) and a pane that scrolls.
   */
  finger() {
    let f = null;
    const send = dy => (f.el.isConnected ? f.el : document.body)
      .dispatchEvent(new WheelEvent("wheel", { deltaY: dy, bubbles: true, cancelable: true }));
    // The drag is over, with `rest` still to go. Never nothing: a page held still settles now.
    const end = (rest = 0) => {
      this.held = false;
      if (f && f.on) send(rest || .1);
      f = null;
    };
    const taken = el => {
      for (; el instanceof Element; el = el.parentElement)
        if (getComputedStyle(el).touchAction === "none" || (el.matches("[data-scroll]") && el.scrollHeight > el.clientHeight + 2)) return true;
      return false;
    };
    addEventListener("touchstart", e => {
      const t = e.touches[0];
      end();
      f = e.touches.length > 1 || this.narrow || this.opening || (window.visualViewport && visualViewport.scale > 1.01) || taken(e.target) ? null
        : { el: e.target, x: t.clientX, y: t.clientY, sent: t.clientY, on: false, v: 0, at: e.timeStamp };
    }, { passive: true });
    addEventListener("touchmove", e => {
      if (!f) return;
      const t = e.touches[0], dx = t.clientX - f.x, dy = t.clientY - f.y;
      if (!f.on) {
        if (Math.hypot(dx, dy) < STAGE_FINGER.slop) return;
        if (Math.abs(dx) >= Math.abs(dy)) { f = null; return; }
        f.on = this.held = true;
      }
      if (e.cancelable) e.preventDefault();          // or the browser takes the drag for its own
      const by = f.sent - t.clientY, ms = Math.max(1, e.timeStamp - f.at);
      f.v += (by / ms - f.v) * Math.min(1, ms / 40);
      f.at = e.timeStamp;
      if (by && this.call("follows")) { f.sent = t.clientY; send(by); }
    }, { passive: false });
    addEventListener("touchend", e => {
      end(f && f.sent - e.changedTouches[0].clientY + (e.timeStamp - f.at < 80 ? f.v * STAGE_FINGER.glide : 0));
    }, { passive: true });
    addEventListener("touchcancel", () => end(), { passive: true });
  },

  /**
   * An intentional scroll moves on a stage: deltaY adding up past the
   * threshold within a gesture. Anything that scrolls itself (marked
   * data-scroll) takes the wheel first, and keeps it for a moment after.
   */
  wheel(e) {
    if (this.opening || this.narrow || this.call("wheel") === false) return;
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const now = performance.now();
    // One gesture moves one stage. Events closer together than the gap are
    // one gesture however long it lasts (a trackpad's fling runs on through
    // the change), so after it has moved a stage the rest of it is spent.
    if (now - (this.wheelAt || 0) > STAGE_WHEEL.gap) { this.acc = 0; this.spent = false; }
    this.wheelAt = now;
    if (this.busy || this.spent) return;
    const pane = e.target && e.target.closest && e.target.closest("[data-scroll]");
    if (pane) {
      const down = e.deltaY > 0;
      const can = down ? pane.scrollTop + pane.clientHeight < pane.scrollHeight - 2 : pane.scrollTop > 2;
      if (can) { this.acc = 0; this.scrolledAt = now; return; }
    }
    if (now - (this.scrolledAt || 0) < STAGE_WHEEL.quiet) return;
    this.acc = (this.acc || 0) + e.deltaY;
    if (Math.abs(this.acc) > STAGE_WHEEL.threshold) {
      const down = this.acc > 0;
      this.acc = 0;
      this.spent = true;
      if (down) this.next(); else this.back();
    }
  },

  wire() {
    this.scaleUi();
    addEventListener("resize", () => this.scaleUi());
    // The masthead's stages, the phone's numbered dots, and any
    // "Change"-style link to a stage (data-goto) anywhere on the page.
    // While a change runs, a stage's controls are fading out, not yet in, or
    // in while the camera lands: the pointer can't reach them
    // ([data-reveal]), and neither may the keyboard, whose Enter and Space
    // arrive as clicks. Front and Back (which would turn the camera) too.
    document.addEventListener("click", e => {
      if (this.busy && e.target.closest && e.target.closest(".stage, .figure-controls")) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
    $("foot-dots").innerHTML = STAGE_ORDER.map(name =>
      '<button type="button" data-goto="' + name + '" aria-label="' + STAGE_NAMES[name] + '">' +
      STAGE_NUMERALS[name] + '</button>').join("");
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-goto]");
      if (b && !b.disabled) this.go(b.dataset.goto);
    });
    $("foot-back").addEventListener("click", () => this.back());
    $("foot-next").addEventListener("click", () => this.next());
    $("foot-skip").addEventListener("click", () => { if (this.call("onSkip") === undefined) this.go("plan"); });
    addEventListener("wheel", e => this.wheel(e), { passive: true });
    // A mouse or a pen holds the lamp; a finger is busy picking and turning.
    addEventListener("pointermove", e => {
      if (e.pointerType === "touch" || !this.lit || typeof figure !== "object") return;
      figure.setLight(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => {
      if (typeof figure === "object") figure.setLight(0, 0);
    });
    matchMedia(STAGE_NARROW).addEventListener("change", () => this.refresh());
    matchMedia("(min-width: 1240px)").addEventListener("change", () => this.paintFooter());
    routine.selection.onChange(() => { this.paintNav(); this.paintFooter(); });
    this.finger();
  }
};

Stages.wire();
