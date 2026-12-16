/* ===========================================================================
   The Week plan's shapes, as numbers and words: the line a day's hours are
   pressed into, the hours themselves, and the stripes a session is drawn
   with. js/week-view.js draws them; nothing here touches the page.

   Lengths are in px of the 1440 × 900 plate the stage is laid out on.
   ========================================================================= */

const NUMBER_WORDS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen"];
const HOUR_WORDS = ["midnight", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven",
  "noon", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "midnight"];

/**
 * A day as one line: it rises from the ground at six and comes back to it at
 * midnight, and the hours that aren't yours are pressed down into it, like
 * soft wire. A `wire` holds how far down each point of it is, 0 to 1, and
 * how fast that changes.
 */
const WEEK_LINE = {
  X0: 120, X1: 1320,                // where six and midnight stand
  BASE: 640,                        // the ground
  HIGH: 366,                        // how high the day stands over it
  PRESS: .395,                      // how much of that a busy hour takes away
  N: 240,                           // the wire's points, less one
  EDGE: .34,                        // how much of an hour the bend into a busy stretch takes, each side

  /** An hour's place across the plate, and the hour at a place. */
  x(hour) { return this.X0 + (hour - FIRST_HOUR) / (24 - FIRST_HOUR) * (this.X1 - this.X0); },
  hourAt(x) { return Math.max(FIRST_HOUR, Math.min(24, FIRST_HOUR + (x - this.X0) / (this.X1 - this.X0) * (24 - FIRST_HOUR))); },

  /** How high the day stands at `u` (0 six, 1 midnight), 0 to 1: a hill, rounded where it leaves the ground so it stays one line. */
  rise(u) {
    if (!this.hillside) {
      const up = v => Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, v))), .8);
      this.hillside = Float32Array.from({ length: 721 }, (_, i) => {
        let sum = 0, all = 0;
        for (let k = -24; k <= 24; k++) { const w = Math.cos(k / 25 * Math.PI / 2) ** 2; sum += w * up(-.1 + i / 600 + k / 24 * .045); all += w; }
        return sum / all;
      });
    }
    const at = Math.max(0, Math.min(719.99, (u + .1) * 600)), i = Math.floor(at), a = this.hillside;
    return a[i] + (a[i + 1] - a[i]) * (at - i);
  },

  wire() { const n = this.N + 1; return { w: new Float32Array(n), v: new Float32Array(n), to: new Float32Array(n) }; },
  /** Where a wire is to settle when the hours `busy` (from FIRST_HOUR, one a place) are pressed down. */
  aim(wire, busy) {
    const last = busy.length - 1, E = this.EDGE, soft = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
    for (let j = 0; j <= this.N; j++) {
      const at = Math.min(j / this.N * busy.length, busy.length - 1e-4), k = Math.floor(at), u = at - k;
      wire.to[j] = u > 1 - E && k < last ? mix(busy[k], busy[k + 1], soft((u - 1 + E) / (2 * E)))
        : u < E && k ? mix(busy[k - 1], busy[k], soft((u + E) / (2 * E))) : busy[k];
    }
  },
  /** Moves a wire toward `to` for `ms`: it pulls its neighbours along, and springs a little past where it ends. */
  step(wire, to, ms) {
    const { w, v } = wire, N = this.N;
    for (let left = ms; left > 0; left -= 8) {
      const h = Math.min(8, left) / 1000;
      for (let j = 0; j <= N; j++) v[j] += (280 * (to[j] - w[j]) - 20 * v[j] + 1100 * ((w[j - 1] ?? w[j]) + (w[j + 1] ?? w[j]) - 2 * w[j])) * h;
      for (let j = 0; j <= N; j++) w[j] += v[j] * h;
    }
  },
  /** How far down a wire is at `u`. */
  down(wire, u) {
    const at = Math.max(0, Math.min(1, u)) * this.N, k = Math.min(this.N - 1, Math.floor(at));
    return wire.w[k] + (wire.w[k + 1] - wire.w[k]) * (at - k);
  },
  /** The line's height on the plate at an hour; `up` is how far the day has risen from the ground. */
  y(wire, hour, up = 1) {
    const u = (hour - FIRST_HOUR) / (24 - FIRST_HOUR);
    return this.BASE - this.HIGH * up * this.rise(u) * (1 - this.PRESS * this.down(wire, u));
  }
};

/** A routine's busy hours, a day at a time: read, said in words, copied and put back. */
const WEEK_HOURS = {
  busy(routine, day, hour) { const s = routine.slot(day, hour); return !!s && s.state === SlotState.BUSY; },
  /** A day's busy hours as runs [from, to). */
  runs(routine, day) {
    const out = [];
    for (let h = FIRST_HOUR; h <= LAST_HOUR; h++) if (this.busy(routine, day, h)) {
      const run = out[out.length - 1];
      if (run && run[1] === h) run[1]++; else out.push([h, h + 1]);
    }
    return out;
  },
  /** Two days with the same key have the same hours. */
  key(routine, day) { return routine.offDays.has(day) ? "off" : this.runs(routine, day).join(";"); },
  /** The days a day most likely shares its hours with: the working week, or the weekend. */
  kin(day) { const days = DayOfWeek.values; return days.indexOf(day) < 5 ? days.slice(0, 5) : days.slice(5); },

  /** The week's hours as they are, for `put` to bring back. */
  copy(routine) {
    const busy = new Set();
    for (const s of routine.allSlots()) if (s.state === SlotState.BUSY) busy.add(s.day + s.hour);
    return { busy, off: new Set(routine.offDays) };
  },
  /** Gives `days` their hours from a copy, or all of them the hours `from` had in it. */
  put(routine, copy, days = DayOfWeek.values, from = null) {
    for (const day of days) {
      const src = from || day;
      // Bringing back a day that is also busy from end to end clears its hours, so it comes first.
      if (routine.offDays.has(day)) routine.setDayUnavailable(day, false);
      for (let h = FIRST_HOUR; h <= LAST_HOUR; h++) {
        const on = copy.busy.has(src + h);
        if (on !== this.busy(routine, day, h)) { if (on) routine.markBusy(day, h); else routine.clearSlot(day, h); }
      }
      if (copy.off.has(src)) routine.setDayUnavailable(day, true);
    }
  },

  /** A day's hours as a sentence's end: "nine to five." */
  say(routine, day) {
    if (routine.offDays.has(day)) return "off.";
    const runs = this.runs(routine, day), hours = runs.reduce((t, [a, b]) => t + b - a, 0);
    if (!runs.length) return "all yours.";
    if (hours >= 24 - FIRST_HOUR) return "busy all day.";
    // Past two stretches the words stop being a list: the line itself says which hours.
    if (runs.length > 2) return NUMBER_WORDS[hours].toLowerCase() + " hours, in " + NUMBER_WORDS[runs.length].toLowerCase() + " parts.";
    return runs.map(([a, b]) => HOUR_WORDS[a] + " to " + HOUR_WORDS[b]).join(", ") + ".";
  },
  /** The same in figures, short enough to stand under the day's name; nothing for a free day. */
  short(routine, day) {
    if (routine.offDays.has(day)) return "off";
    const runs = this.runs(routine, day);
    return runs.length > 2 ? NUMBER_WORDS[runs.length].toLowerCase() + " parts" : runs.map(([a, b]) => a + "–" + b).join(", ");
  }
};

/**
 * A session as stripes: one an exercise, as thick as its sets, running from
 * the left edge into the muscle it trains on the figure.
 */
const WEEK_STRIPES = {
  X: 48, X1: 286, X2: 468,          // where its words start, and where a stripe starts and ends its turn toward the body
  TOP: 112, HIGH: 474, GAP: 4,      // the column of stripes
  PER_SET: 40,                      // the most a set is worth
  AXIS: 582, FEET: 794, CM: 4.06,   // the figure: its axis, its soles, and px to its cm
  /* Each muscle's own shade of its family's colour, and where it lies on the figure: cm up from the soles, and from the axis out toward the stripes. */
  MUSCLES: {
    chest: ["#c38a1e", 131, 7], shoulders: ["#a35f1b", 140, 21], triceps: ["#7d4a1c", 124, 22],
    lats: ["#2f5fa8", 116, 10], "upper-back": ["#1f3f78", 129, 8], biceps: ["#4f78b6", 122, 22], traps: ["#16294f", 146, 6], forearms: ["#436896", 98, 27],
    quads: ["#3e7b4c", 66, 12], hamstrings: ["#28573a", 60, 12], glutes: ["#5f9460", 87, 8], calves: ["#1d4030", 34, 13], adductors: ["#7a9a4e", 75, 6],
    abs: ["#b5536f", 112, 4], obliques: ["#8a3654", 107, 12], "lower-back": ["#bd687d", 102, 5]
  },

  /**
   * The stripes of a workout's entries, head to foot so none crosses another:
   * each `entry`, its place `nth` in the session, its `y` and height `h`
   * where it is named, and `toY`, `toH` and `toX` where it meets its muscle.
   */
  of(entries) {
    const sets = entries.reduce((t, e) => t + e.sets, 0) || 1, per = Math.min(this.PER_SET, (this.HIGH - this.GAP * entries.length) / sets);
    const out = entries.map((entry, nth) => ({ entry, nth, h: entry.sets * per, at: this.MUSCLES[entry.muscleId] }))
      .sort((a, b) => b.at[1] - a.at[1] || a.nth - b.nth);
    let y = this.TOP;
    const groups = [];
    for (const s of out) {
      s.y = y; y += s.h + this.GAP;
      s.toH = Math.max(8, Math.min(30, s.h * .34)); s.toX = this.AXIS - s.at[2] * this.CM;
      // Those of one muscle meet it side by side.
      const g = groups[groups.length - 1];
      if (g && g.at === s.at) { g.list.push(s); g.h += s.toH + 2; } else groups.push({ at: s.at, list: [s], h: s.toH, mid: this.FEET - s.at[1] * this.CM });
    }
    // Neighbouring muscles' stripes stand clear of each other.
    for (let n = 0; n < 12; n++) for (let i = 1; i < groups.length; i++) {
      const a = groups[i - 1], b = groups[i], over = (a.h + b.h) / 2 + 5 - (b.mid - a.mid);
      if (over > 0) { a.mid -= over / 2; b.mid += over / 2; }
    }
    for (const g of groups) { let at = g.mid - g.h / 2; for (const s of g.list) { s.toY = at; at += s.toH + 2; } }
    return out;
  }
};
