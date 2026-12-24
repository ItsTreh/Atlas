import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

// The walk behind "How much do you move?", on the 1440 × 900 plate the stage is laid out on.
const { NUTRITION_WALK: W, MEASURE_RING: R, MARBLE_SOLE: SOLE, ACTIVITY_LEVELS } = loadApp({ exports: ["NUTRITION_WALK", "MEASURE_RING", "MARBLE_SOLE"] });
const LEVELS = Object.keys(ACTIVITY_LEVELS), laid = W.lay();
/** An answer's prints where they show on the plate, heel, middle and toe. */
const seen = level => laid.slice(0, W.prints[level]).flatMap(p => [-13, 0, 13].map(s => R.project(R.view(W.shots[level]), p.x + p.hx * s, 0, p.z + p.hz * s)));

describe("the walk behind how much you move", () => {
  test("every answer has its prints and its camera, and moving more leaves more", () => {
    expect(Object.keys(W.prints)).toEqual(LEVELS);
    expect(Object.keys(W.shots)).toEqual(LEVELS);
    for (let i = 1; i < LEVELS.length; i++) expect(W.prints[LEVELS[i]]).toBeGreaterThan(W.prints[LEVELS[i - 1]]);
    expect(laid.length).toBe(W.prints[LEVELS.at(-1)]);
  });

  test("a print is five minutes: sitting is half an hour and some walking an hour and a half, as their hints say", () => {
    expect(W.MINUTES * W.prints.seated).toBe(30);
    expect(W.MINUTES * W.prints.light).toBe(90);
    expect(ACTIVITY_LEVELS.seated.hint).toMatch(/half an hour/);
    expect(ACTIVITY_LEVELS.light.hint).toMatch(/an hour and a half/);
  });

  test("the prints are the same every time", () => { expect(W.lay()).toEqual(laid); });

  test("the first way home is a walk: left, right, a stride apart, heading for the figure", () => {
    const once = laid.slice(0, W.prints.light);
    for (let i = 1; i < once.length; i++) {
      const p = once[i], q = once[i - 1], step = [q.x - p.x, q.z - p.z], far = Math.hypot(...step);
      expect(p.left).toBe(!q.left);
      expect(far).toBeGreaterThan(30); expect(far).toBeLessThan(60);
      expect((step[0] * p.hx + step[1] * p.hz) / far).toBeGreaterThan(.7);
    }
    for (const p of laid) expect(Math.hypot(p.hx, p.hz)).toBeCloseTo(1, 9);
  });

  test("every print lies on ground that can take it", () => {
    const [x, z, size] = W.box(), half = size * .45 - 16;   // the ground fades to flat from there, and a print is some 16 cm round its middle
    for (const p of laid) { expect(Math.abs(p.x - x)).toBeLessThan(half); expect(Math.abs(p.z - z)).toBeLessThan(half); }
  });

  test("the prints keep off the question, the answers, the number and the footer", () => {
    // Left, top, right, bottom: where the words stand (.nr-ro[data-kind="move"] in styles.css).
    const words = { question: [41, 128, 1220, 250], answers: [48, 500, 560, 778], number: [1020, 636, 1392, 784], footer: [0, 808, 1440, 900], hint: [812, 398, 1056, 426] };
    for (const level of LEVELS) for (const { x, y } of seen(level)) for (const [name, [l, t, r, b]] of Object.entries(words))
      expect(x > l && x < r && y > t && y < b, `${level}: a print at ${x.toFixed()}, ${y.toFixed()} on the ${name}`).toBe(false);
  });

  test("the figure stands at one height on the plate for every answer", () => {
    const feet = LEVELS.map(level => R.project(R.view(W.shots[level]), 0, 0, 0).y), size = LEVELS.map(level => W.shots[level].f / W.shots[level].d);
    expect(Math.max(...feet) - Math.min(...feet)).toBeLessThan(30);
    expect(Math.max(...size) / Math.min(...size)).toBeLessThan(1.2);
  });

  test("the sole is a foot: 20 to 30 cm long, deepest on the ground, walled all round", () => {
    const h = new Uint16Array(Uint8Array.from(Buffer.from(SOLE.data, "base64")).buffer), cm = i => h[i] / 65535 * SOLE.most;
    expect(h.length).toBe(SOLE.w * SOLE.h);
    const rows = []; for (let y = 0; y < SOLE.h; y++) for (let x = 0; x < SOLE.w; x++) if (cm(y * SOLE.w + x) < 1.2) rows.push(y);
    const long = (Math.max(...rows) - Math.min(...rows)) / SOLE.k;
    expect(long).toBeGreaterThan(20); expect(long).toBeLessThan(30);
    const deepest = Math.max(...laid.map(p => p.deep));
    for (let x = 0; x < SOLE.w; x++) for (const y of [0, SOLE.h - 1]) expect(cm(y * SOLE.w + x)).toBeGreaterThan(deepest);
    for (let y = 0; y < SOLE.h; y++) for (const x of [0, SOLE.w - 1]) expect(cm(y * SOLE.w + x)).toBeGreaterThan(deepest);
    expect(Math.hypot(...SOLE.along)).toBeCloseTo(1, 9);
  });
});
