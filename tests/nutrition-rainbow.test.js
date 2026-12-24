import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

// The room the rainbow is drawn in, on the 1440 × 900 plate: the menu ends 52 px
// down it, and each step's words keep to their own column.
const { NUTRITION_RAINBOW: N, MEASURE_RING: R, NutritionPlan, GOALS, MEAL_COUNTS, WEIGHT_KG_RANGE, ADJUST_RANGE, KCAL_FLOOR, FIRST_HOUR, LAST_HOUR } =
  loadApp({ exports: ["NUTRITION_RAINBOW", "MEASURE_RING"] });
const MENU = 52, GOAL_WORDS = 448, MEALS_WORDS = 478, DAY_WORDS = 950;
const WEIGHTS = [WEIGHT_KG_RANGE[0], 50, 78.5, 120, 180, WEIGHT_KG_RANGE[1]];

/** A plan of `count` meals for a weight and a calorie change, for a body tall enough that a cut is open to it. */
function plan(kg, count, adjust, goal = "maintain") {
  const cm = Math.max(120, Math.min(230, Math.sqrt(kg / 22) * 100));
  const n = new NutritionPlan(undefined, () => ({ kg, cm, age: 35, sex: "female" }));
  n.weight = kg; n.unit = "kg"; n.setGoal(goal); n.setMealCount(count); n.setAdjust(adjust);
  return n;
}
const plans = WEIGHTS.flatMap(kg => MEAL_COUNTS.flatMap(c => [ADJUST_RANGE[0], 0, ADJUST_RANGE[1]].map(a => plan(kg, c, a))));

/** A band's outline on the plate: its inner and outer edges, front and back, standing at z. */
function band(V, r, th, z, spring = N.SPRING) {
  const out = [];
  for (const rr of [r, r + th]) for (const zz of [z, z - N.DEPTH]) {
    for (const x of [-rr, rr]) out.push(R.project(V, x, 0, zz));
    for (let t = 0; t <= 180; t += 5) out.push(R.project(V, rr * Math.cos(t * Math.PI / 180), spring + rr * Math.sin(t * Math.PI / 180), zz));
  }
  return out;
}
/** The bands standing round the figure from meal `from` inwards, as one. */
const nest = (V, n, from) => band(V, N.OPEN, N.width(n, from), -16);
const span = (pts, k) => [Math.min(...pts.map(p => p[k])), Math.max(...pts.map(p => p[k]))];

describe("Nutrition's rainbow", () => {
  test("a band is as thick as its meal's calories", () => {
    const n = plan(78.5, 4, 0), s = N.scale(n.burn);
    expect(N.width(n)).toBeCloseTo(n.kcal * s + 4 * N.GAP, 9);
    expect(N.width(n, 3)).toBeCloseTo(n.meals[3].kcal * s + N.GAP, 9);
  });

  test("an hour on the floor gives the hour back, the latest nearest the figure", () => {
    for (let h = FIRST_HOUR; h <= LAST_HOUR; h++) expect(N.hourOf(N.zOf(h))).toBeCloseTo(h, 9);
    expect(N.zOf(LAST_HOUR)).toBeLessThan(N.zOf(FIRST_HOUR));
  });

  test("the steps are the goal, the meals, one each, and the day; the words change sides and end at the right", () => {
    for (const c of MEAL_COUNTS) {
      expect(N.last(c)).toBe(c + 2);
      expect([0, 1, 2, c + 1, c + 2].map(s => N.mealAt(s, c))).toEqual([-1, -1, 0, c - 1, -1]);
      expect(N.side(c + 2, c)).toBe(1);
      for (let s = 3; s <= c + 2; s++) expect(N.side(s, c)).toBe(-N.side(s - 1, c));
    }
    expect(N.last(0)).toBe(0);
  });

  test("the goal: the rainbow keeps off the words and under the menu, and the camera holds still as it grows", () => {
    for (const n of plans) {
      const pts = nest(R.view(N.shot(0, n)), n, 0);
      expect(span(pts, "x")[0]).toBeGreaterThan(GOAL_WORDS);
      expect(span(pts, "x")[1]).toBeLessThan(1440);
      expect(span(pts, "y")[0]).toBeGreaterThan(MENU);
    }
    for (const g of Object.keys(GOALS)) expect(N.shot(0, plan(70, 3, .1, g))).toEqual(N.shot(0, plan(70, 3, -.2, g)));
  });

  test("the goal and the day show the figure at one size, whatever body or calories they are for", () => {
    for (const step of [n => 0, n => N.last(n.meals.length)]) {
      const size = n => { const c = N.shot(step(n), n); return c.f / c.d; };
      for (const n of plans) expect(size(n)).toBeCloseTo(size(plans[0]), 9);
    }
  });

  test("the meals: every arch stands on the plate, off the words, at any hour", () => {
    for (const n of plans) {
      const V = R.view(N.shot(1, n)), s = N.scale(n.burn);
      n.meals.forEach((m, i) => {
        for (const h of n.hourBounds(i)) {
          const pts = band(V, N.OPEN + N.width(n, i + 1), m.kcal * s, N.zOf(h));
          expect(span(pts, "x")[0]).toBeGreaterThan(MEALS_WORDS);
          expect(span(pts, "x")[1]).toBeLessThan(1440);
          expect(span(pts, "y")[0]).toBeGreaterThan(MENU);
        }
      });
    }
  });

  test("each meal: its band goes over the words and over what is still to come", () => {
    for (const n of plans) n.meals.forEach((m, i) => {
      const step = i + 2, c = N.shot(step, n), V = R.view(c), s = N.scale(n.burn), k = c.f / (c.d - Math.cos(c.yaw) * c.out);
      const centre = 64 + (c.r + m.kcal * s) * k, inner = c.r * c.f / (c.f / k + N.DEPTH);
      // The words' top corners: their column starts 420 down the plate, with the hour and its signs, 120 wide.
      const left = N.side(step, n.meals.length) < 0 ? 350 : 776;
      for (const x of [left, left + 120]) expect(Math.hypot(x - 720, Math.max(0, centre - 420))).toBeLessThan(inner);
      if (i < n.meals.length - 1) for (const p of nest(V, n, i + 1)) expect(Math.hypot(p.x - 720, Math.max(0, centre - p.y))).toBeLessThan(inner + 2);
    });
  });

  test("each meal: the figure is filmed from above the floor and from no more than two figures up", () => {
    // A thick last band (2 meals of 1,000 kcal or more) once aimed the camera metres up, or under the floor.
    for (const n of plans) n.meals.forEach((m, i) => {
      const { ty } = N.shot(i + 2, n);
      expect(ty).toBeGreaterThan(0);
      expect(ty).toBeLessThan(2 * 158);
    });
  });

  test("the day: the whole rainbow stands clear of its words and the menu", () => {
    for (const n of plans) {
      const pts = nest(R.view(N.shot(N.last(n.meals.length), n)), n, 0);
      expect(span(pts, "x")[0]).toBeGreaterThan(0);
      expect(span(pts, "x")[1]).toBeLessThan(DAY_WORDS);
      expect(span(pts, "y")[0]).toBeGreaterThan(MENU);
    }
  });

  test("the bands standing round the figure keep off the footer's links", () => {
    const FOOTER = 824;
    for (const n of plans) {
      const low = (step, from, z = -16) => span(band(R.view(N.shot(step, n)), N.OPEN, N.width(n, from), z), "y")[1], c = n.meals.length;
      expect(low(0, 0)).toBeLessThan(FOOTER);
      expect(low(N.last(c), 0)).toBeLessThan(FOOTER);
      n.meals.forEach((m, i) => {
        for (const h of n.hourBounds(i)) expect(low(1, i, N.zOf(h))).toBeLessThan(FOOTER);
        if (i < c - 1) expect(low(i + 2, i + 1)).toBeLessThan(FOOTER);
      });
    }
  });

  test("the band round you leaves by the foot of the screen, outside the footer's links", () => {
    // The foot of a 5:4 screen is 1026 down the plate. The links stand 48 screen px in from its sides, which is 30 plate px or more, 822 to 874 down.
    const FOOT = 1026;
    // Half the width of a 16:10, a 16:9, a 21:9 and a 32:9 screen.
    for (const half of [720, 800, 1067, 1600]) for (const n of plans) n.meals.forEach((m, i) => {
      const LINKS = [750 - half, 690 + half], c = N.shot(i + 2, n, half), { knee } = c, plain = N.shot(i + 2, n), low = Math.min(0, knee) - N.BELOW;
      // A wider screen has a wider doorway and the same camera, so the figure keeps its size.
      for (const key of ["az", "e", "ty", "d", "cx", "cy", "f", "yaw", "out"]) expect(c[key]).toBe(plain[key]);
      expect(c.r).toBeGreaterThan(plain.r - 1e-6);
      const V = R.view(c), cos = Math.cos(c.yaw), sin = Math.sin(c.yaw);
      const on = (x, y, z) => R.project(V, x * cos + z * sin, y, c.out - x * sin + z * cos);
      expect(on(0, knee + c.r, 0).y).toBeCloseTo(c.head, 6);
      for (const side of [-1, 1]) for (const z of [0, -N.DEPTH]) {
        expect(on(side * c.r, low, z).y).toBeGreaterThan(FOOT);
        for (let y = low; y <= knee + c.r; y += 1) {
          const p = on(side * (y > knee ? Math.sqrt(c.r ** 2 - (y - knee) ** 2) : c.r), y, z);
          if (p.y > 822 && p.y < 874) { if (side < 0) expect(p.x).toBeLessThan(LINKS[0]); else expect(p.x).toBeGreaterThan(LINKS[1]); }
        }
      }
    });
  });

  test("the plans tried reach the calorie floor", () => {
    expect(Math.min(...plans.map(n => n.kcal))).toBe(KCAL_FLOOR.female);
  });
});
