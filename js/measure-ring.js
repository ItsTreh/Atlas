/* ===========================================================================
   Measure's ring, as numbers: how big the band is and where it sits for each
   fact, the camera that looks at it, and how the resting burn is laid round
   it. js/measure-view.js draws it; nothing here touches the page.

   Lengths are in cm round the body's axis, with the floor at 0. The plate is
   the 1440 × 900 the stage is laid out on. Steps: 0 stature, 1 mass, 2 years,
   3 physiology, 4 at rest.
   ========================================================================= */
const MEASURE_RING = {
  WIDE: 14,        // the stripe in hand
  THIN: 2.6,       // a stripe already given
  GAP: 1.1,        // the ground between two stripes
  SUM: 19,         // the one ring at rest
  FLARE: 2.3,      // years: how far the band leans out as it falls, so its blocks read from above

  /** How wide the ring is for a weight, and the weight for a ring. */
  radiusOf: kg => 34 + .24 * kg,
  kgOf: r => (r - 34) / .24,

  /** Where the band sits at a step: how high the stripe in hand stands, and the ring's radius. */
  place(step, H, kg) {
    return [[H + this.WIDE / 2, 50], [.57 * H, this.radiusOf(kg)], [2.5, 74], [.53 * H, 74], [.58 * H, 116]][step];
  },

  /**
   * The camera for a step: low, close, high, level, wide. It aims at `ty` up
   * the body's axis from `d` away, `e` degrees up and `az` round; that point
   * stands at (cx, cy) on the plate, through a lens of `f` plate px.
   */
  shot(step, H, kg) {
    if (step === 0) { const ty = .52 * H, d = 120 + .72 * H; return { ty, d, e: Math.asin((11 - ty) / d) * 180 / Math.PI, az: -22, cx: 440, cy: 476, f: 790 }; }
    if (step === 1) {
      // The ring's half width on the plate grows with it but stops short of the words: past that the camera backs away.
      const w = 418 - 250 * Math.exp(-kg / 62), d = Math.max(this.radiusOf(kg) * Math.hypot(1, 1480 / w), 1.3 * H);
      return { ty: .57 * H, d, e: 11, az: 30, cx: 428, cy: 84 + .43 * H * 1480 / d, f: 1480 };   // the neck stays under the menu
    }
    return [
      { ty: .2 * H, d: 505 + 2.1 * Math.max(0, H - 180), e: 52, az: -24, cx: 430, cy: 490, f: 1480 },
      { ty: .53 * H, d: Math.max(392, 2.2 * H), e: 1.2, az: 0, cx: 435, cy: 458, f: 1480 },
      { ty: .5 * H, d: 590, e: 19, az: 16, cx: 430, cy: 455, f: 1480 }
    ][step - 2];
  },

  /** A shot worked out: where the eye is (C), what it looks along (F, R right, U up), and the angle round the axis that faces it. */
  view(c) {
    const e = c.e * Math.PI / 180, az = c.az * Math.PI / 180, ce = Math.cos(e);
    const C = [c.d * ce * Math.sin(az), c.ty + c.d * Math.sin(e), c.d * ce * Math.cos(az)];
    let F = [-C[0], c.ty - C[1], -C[2]]; const fl = Math.hypot(...F); F = F.map(v => v / fl);
    let R = [-F[2], 0, F[0]]; const rl = Math.hypot(R[0], R[2]); R = R.map(v => v / rl);
    const U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
    return { C, F, R, U, cx: c.cx, cy: c.cy, f: c.f, front: Math.atan2(C[2], C[0]) };
  },
  /** A point of the room on the plate, and how far it is from the eye (z). */
  project(V, x, y, z) {
    const vx = x - V.C[0], vy = y - V.C[1], vz = z - V.C[2], zc = vx * V.F[0] + vy * V.F[1] + vz * V.F[2], k = V.f / Math.max(1, zc);
    return { x: V.cx + (vx * V.R[0] + vy * V.R[1] + vz * V.R[2]) * k, y: V.cy - (vx * V.U[0] + vy * V.U[1] + vz * V.U[2]) * k, z: zc };
  },

  /**
   * At rest: what adds to the burn laid round the body end to end, each term an
   * arc as long as its share; what takes away goes back from where they close.
   * `parts` is restingBurn's. Arcs start `at` and run `len` round (radians).
   */
  arcs(parts) {
    const TAU = Math.PI * 2, add = parts.filter(p => p.v >= 0), take = parts.filter(p => p.v < 0);
    const adds = add.reduce((t, p) => t + p.v, 0), takes = -take.reduce((t, p) => t + p.v, 0);
    let at = 0;
    const pos = add.map(p => { const len = TAU * p.v / adds, a = { k: p.k, at, len }; at += len; return a; });
    at = TAU;
    const neg = take.map(p => { const len = TAU * -p.v / adds; at -= len; return { k: p.k, at, len }; });
    return { adds, takes, pos, neg, back: TAU * takes / adds };
  }
};
