import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

// The room Measure's ring is drawn in: the words start 874 px across the
// 1440 × 900 plate, the menu ends 52 px down it.
const { MEASURE_RING: R, MEASURE_LIMITS, restingBurn } = loadApp({ exports: ["MEASURE_RING"] });
const WORDS = 874, MENU = 52, TAU = Math.PI * 2;
const HEIGHTS = [120, 140, 158, 178, 200, 230], WEIGHTS = [30, 50, 70, 90, 120, 180, 250];
const bodies = HEIGHTS.flatMap(H => WEIGHTS.map(kg => [H, kg]));

/** The band's top and bottom edges at a step, on the plate, with all four facts given: the stripe in hand and the thin ones over and under it. */
function ring(step, H, kg) {
  const V = R.view(R.shot(step, H, kg)), [y, r] = R.place(step, H, kg), thin = R.THIN + R.GAP, out = [];
  let up = R.WIDE / 2 + step * thin, down = R.WIDE / 2 + (3 - step) * thin, wide = r;
  if (step === 4) up = down = R.SUM / 2;
  if (step === 2) { const g = Math.hypot(1, R.FLARE); wide = r + R.FLARE * (up + down) / g; up /= g; down /= g; }
  for (let i = 0; i < 180; i++) for (const [h, rr] of [[y + up, r], [Math.max(0, y - down), wide]]) out.push(R.project(V, rr * Math.cos(i / 180 * TAU), h, rr * Math.sin(i / 180 * TAU)));
  return { V, r: wide, pts: out };
}

describe("Measure's ring", () => {
  test("the bodies tried reach the limits a person can enter", () => {
    expect([HEIGHTS[0], HEIGHTS.at(-1)]).toEqual([...MEASURE_LIMITS.cm]);
    expect([WEIGHTS[0], WEIGHTS.at(-1)]).toEqual([...MEASURE_LIMITS.kg]);
  });

  test("a heavier body has a wider ring, and the ring gives the weight back", () => {
    for (const kg of WEIGHTS) expect(R.kgOf(R.radiusOf(kg))).toBeCloseTo(kg, 9);
    expect(R.radiusOf(90)).toBeGreaterThan(R.radiusOf(70));
  });

  test.each([0, 1, 2, 3, 4])("step %i: the ring stays on the plate and off the words, for any body", step => {
    for (const [H, kg] of bodies) {
      const { V, r, pts } = ring(step, H, kg);
      expect(Math.hypot(V.C[0], V.C[2])).toBeGreaterThan(r);          // the eye is outside the ring
      expect(Math.min(...pts.map(p => p.x))).toBeGreaterThan(0);
      expect(Math.max(...pts.map(p => p.x))).toBeLessThan(WORDS);
      expect(Math.min(...pts.map(p => p.y))).toBeGreaterThan(MENU);
      expect(Math.max(...pts.map(p => p.y))).toBeLessThan(900);
    }
  });

  test.each([0, 1, 2, 3, 4])("step %i: the figure's neck stays under the menu, for any body", step => {
    for (const [H, kg] of bodies) expect(R.project(R.view(R.shot(step, H, kg)), 0, H, 0).y).toBeGreaterThan(MENU);
  });

  test("each step looks from its own height", () => {
    const e = [0, 1, 2, 3, 4].map(i => R.shot(i, 178, 78).e);
    expect(e[0]).toBeLessThan(-10);                                    // from the floor, looking up
    expect(Math.abs(e[3])).toBeLessThan(3);                            // dead level
    expect(Math.max(...e)).toBe(e[2]);                                 // years from the highest
  });

  test("at rest the arcs that add close the ring, and what takes away leaves the total", () => {
    for (const m of [{ cm: 178, kg: 78, age: 29, sex: "male" }, { cm: 165, kg: 60, age: 34, sex: "female" }, { cm: 120, kg: 30, age: 99, sex: "female" }, {}]) {
      const b = restingBurn(m), a = R.arcs(b.parts);
      expect(a.pos.reduce((t, p) => t + p.len, 0)).toBeCloseTo(TAU, 9);
      expect(a.adds - a.takes).toBeCloseTo(b.total, 9);
      expect(a.neg.reduce((t, p) => t + p.len, 0)).toBeCloseTo(a.back, 9);
      expect(a.neg.every(p => p.at >= 0 && p.at + p.len <= TAU + 1e-9)).toBe(true);
      expect([...a.pos, ...a.neg].map(p => p.k).sort()).toEqual(["mass", "physis", "stature", "years"]);
    }
  });
});
