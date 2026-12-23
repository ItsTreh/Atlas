/* ===========================================================================
   Nutrition's first step, "How much do you move?", as numbers: the walk a
   normal day leaves on the ground behind the figure, and the camera for each
   answer. js/nutrition-view.js films it, js/soft-ground.js presses the prints
   in; nothing here touches the page.

   There is one way home, the same for every answer. A print is five minutes
   on your feet, so a day of sitting leaves a few, some walking leaves the way
   once, and the others go back and forth over it until it is worn.

   Lengths are in cm round the figure, with the floor at 0 and +z toward the
   viewer, as in nutrition-rainbow.js; a camera is MEASURE_RING.view()'s.
   ========================================================================= */
const NUTRITION_WALK = {
  MINUTES: 5,                       // a print
  STRIDE: 45,                       // from one print to the next
  SIDE: 7.5,                        // a foot, from the middle of the way
  START: 40,                        // the first print, from the figure

  /* Prints for each answer. The first two are the walking the guideline gives for its levels (docs/nutrition-research.md); 5 and 8 hours on your feet are ATLAS's own. */
  prints: { seated: 6, light: 18, active: 60, intense: 96 },

  /* Where the way goes from the figure: [to the right, toward you], as seen from AZ degrees round. */
  AZ: 40,
  way: [[0, 0], [66, -64], [146, -112], [230, -156], [292, -216], [326, -288], [380, -348], [470, -384], [620, -400]],

  /* The ground that can take prints: its middle, [to the right, toward you], and its width. */
  ground: { at: [348, -211], size: 860 },

  /* The more you move, the further back and the higher the camera. */
  shots: {
    seated:  { az: 36, e: 37, ty: 60, d: 520, cx: 715, cy: 560, f: 1480 },
    light:   { az: 40, e: 40, ty: 60, d: 600, cx: 700, cy: 590, f: 1480 },
    active:  { az: 43, e: 43, ty: 60, d: 600, cx: 700, cy: 600, f: 1480 },
    intense: { az: 45, e: 45, ty: 60, d: 600, cx: 700, cy: 600, f: 1480 }
  },

  /** A place or a direction seen from AZ, as [x, z] on the floor. */
  floor(right, toward) {
    const c = Math.cos(this.AZ * Math.PI / 180), s = Math.sin(this.AZ * Math.PI / 180);
    return [right * c + toward * s, -right * s + toward * c];
  },
  /** The ground as [x, z, size]. */
  box() { return [...this.floor(...this.ground.at), this.ground.size]; },

  /** The way as a smooth line (a Catmull-Rom curve): place(s) is [right, toward, and the way it goes there], s cm along. */
  line() {
    const w = this.way, pts = [], len = [0];
    for (let i = 0; i < w.length - 1; i++) {
      const p = [w[Math.max(0, i - 1)], w[i], w[i + 1], w[Math.min(w.length - 1, i + 2)]];
      for (let j = 0; j < 40; j++) {
        const t = j / 40;
        pts.push([0, 1].map(k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t)));
      }
    }
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return s => {
      let i = 1; while (i < len.length - 1 && len[i] < s) i++;
      const t = (s - len[i - 1]) / (len[i] - len[i - 1]), [a, b] = pts[i - 1], [c, d] = pts[i], l = Math.hypot(c - a, d - b);
      return [a + (c - a) * t, b + (d - b) * t, (c - a) / l, (d - b) / l];
    };
  },

  /**
   * Every print of the busiest day, in the order they are laid; an answer
   * shows its first `prints[answer]`, so what two answers share stays put.
   *   x, z      its middle on the floor
   *   hx, hz    which way it points
   *   left      which foot
   *   deep      how far it is pressed in, cm
   *   wear      how much it lowers the ground round it: what makes a path
   * The same every time: the unevenness comes from a fixed seed.
   */
  lay() {
    const once = this.prints.light, worn = this.prints.active, place = this.line(), out = [];
    let seed = 7; const uneven = by => { seed = seed * 16807 % 2147483647; return (seed / 2147483647 - .5) * 2 * by; };
    for (let i = 0; i < this.prints.intense; i++) {
      // Home along the way first, then out and home again over it, never quite in the same steps.
      const pass = Math.floor(i / once), q = i % once, away = pass % 2 === 1, hard = i >= worn;
      const s = this.START + (away ? once - 1 - q : q) * this.STRIDE + uneven(pass ? 20 : 3), left = q % 2 === (away ? 1 : 0);
      const [a, b, ta, tb] = place(s), dir = away ? 1 : -1, turn = uneven(.09);
      const ha = dir * (ta * Math.cos(turn) - tb * Math.sin(turn)), hb = dir * (tb * Math.cos(turn) + ta * Math.sin(turn));
      const off = (left ? -1 : 1) * this.SIDE + uneven(!pass ? 1.5 : hard ? 27 : 14);
      const [x, z] = this.floor(a - hb * off, b + ha * off), [hx, hz] = this.floor(ha, hb);
      out.push({ left, x, z, hx, hz, deep: (hard ? 3 : 2.3) + uneven(.25), wear: hard ? .34 : .16 });
    }
    return out;
  }
};
