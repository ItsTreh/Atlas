/* The ground's shader leaves out work that can't change the picture. What it
   takes for granted (TOP, ROUGH in js/soft-ground.js) must hold for every
   print the walk lays: a deeper print or a rougher ground would be drawn wrong. */
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp({ extra: ["js/soft-ground.js"], exports: ["GROUND_SEE", "GROUND_PRESS", "NUTRITION_WALK"] });
const number = (source, pattern) => Number(source.match(pattern)[1]);

describe("the ground", () => {
  const rough = number(app.GROUND_SEE, /ROUGH = ([\d.]+)/), top = number(app.GROUND_SEE, /TOP = ([\d.]+)/);

  test("is never rougher than ROUGH", () => {
    const parts = [...app.GROUND_SEE.matchAll(/noise\(w \* [\d.]+\) \* ([\d.]+)/g)].map(m => Number(m[1]));
    expect(parts.length).toBe(3);
    // noise() runs from -.5 to .5
    expect(parts.reduce((a, b) => a + b) / 2).toBeLessThan(rough);
  });

  test("never stands higher than TOP", () => {
    const rim = number(app.GROUND_PRESS, /rim = ([\d.]+) \* vDeep/), deepest = Math.max(...app.NUTRITION_WALK.lay().map(p => p.deep));
    expect(deepest).toBeGreaterThan(3);
    expect(rim * deepest + rough).toBeLessThan(top);
  });
});
