/* The measure (measure.js): four facts held to what the page accepts, and
   a stored copy taken back only where it could have come from the page. */
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp();
const json = x => JSON.parse(JSON.stringify(x));

describe("the measure", () => {
  test("starts with nothing given, in metric", () => {
    const m = new app.BodyMeasure();
    expect(m.given).toBe(0);
    expect(m.complete).toBe(false);
    expect(m.units).toBe("metric");
  });

  test("holds each fact to its limits; an age to whole years", () => {
    const m = new app.BodyMeasure();
    m.set("cm", 300); m.set("kg", 5); m.set("age", 33.6); m.set("sex", "female");
    expect([m.cm, m.kg, m.age, m.sex]).toEqual([app.MEASURE_LIMITS.cm[1], app.MEASURE_LIMITS.kg[0], 34, "female"]);
    expect(m.complete).toBe(true);
    m.set("cm", ""); m.set("sex", "other");
    expect([m.cm, m.sex, m.given]).toEqual([null, null, 2]);
  });

  test("clear() keeps the units", () => {
    const m = new app.BodyMeasure();
    m.units = "imperial";
    m.set("kg", 70); m.set("sex", "male");
    m.clear();
    expect([m.kg, m.sex, m.given, m.units]).toEqual([null, null, 0, "imperial"]);
  });

  test("the mark's old name, stone and day are dropped from a stored measure", () => {
    const m = new app.BodyMeasure();
    m.restore({ kg: 70, ink: "pull", name: "Ada", sealed: "2026-10-27", seed: 42 });
    expect(m.snapshot()).toEqual({ cm: null, kg: 70, age: null, sex: null, units: "metric" });
  });

  test("a stored measure comes back whole", () => {
    const m = new app.BodyMeasure();
    m.set("cm", 181); m.set("kg", 82.5); m.set("age", 41); m.set("sex", "unspecified");
    m.units = "imperial";
    const back = new app.BodyMeasure();
    back.restore(json(m.snapshot()));
    expect(back.snapshot()).toEqual(m.snapshot());
  });

  test.each([
    ["cm", 999], ["cm", "181"], ["kg", -4], ["age", 3], ["sex", "__proto__"], ["units", "furlongs"],
    ["ink", "toString"], ["name", 7], ["sealed", "yesterday"]
  ])("%s = %j keeps the default", (key, value) => {
    const m = new app.BodyMeasure(), fresh = new app.BodyMeasure().snapshot();
    expect(() => m.restore({ [key]: value })).not.toThrow();
    expect(m.snapshot()).toEqual(fresh);
  });

  test.each([null, 3, "x", []])("restoring %j does nothing", s => {
    const m = new app.BodyMeasure();
    expect(() => m.restore(s)).not.toThrow();
    expect(m.snapshot()).toEqual(new app.BodyMeasure().snapshot());
  });

  test("feet and inches", () => {
    expect(app.feetInches(180)).toEqual([5, 11]);
  });
});

/* The resting-burn estimate (Mifflin–St Jeor, 1990), and what stands in for a fact not given. */
describe("the resting-burn estimate", () => {
  test("is the paper's equation for a measure given in full", () => {
    const b = app.restingBurn({ cm: 178, kg: 74, age: 31, sex: "male" });
    expect(b.total).toBeCloseTo(10 * 74 + 6.25 * 178 - 5 * 31 + 5, 9);
    expect(app.restingBurn({ cm: 165, kg: 60, age: 40, sex: "female" }).total).toBeCloseTo(600 + 1031.25 - 200 - 161, 9);
    expect(b.parts.map(p => p.own)).toEqual([true, true, true, true]);
  });

  test("not said takes the midpoint of the two constants", () => {
    const c = app.RESTING_BURN.constant;
    expect(c.unspecified).toBe(Math.round((c.male + c.female) / 2));
    expect(app.restingBurn({ cm: 170, kg: 70, age: 30, sex: "unspecified" }).parts[3]).toEqual({ k: "physis", v: -78, own: true });
  });

  test("a fact not given counts as the marble's, and says so", () => {
    const b = app.restingBurn({ kg: 80 });
    expect(b.parts.map(p => p.own)).toEqual([false, true, false, false]);
    expect(b.total).toBeCloseTo(6.25 * 158 + 800 - 150 - 78, 9);
    expect(app.restingBurn(new app.BodyMeasure()).total).toBeCloseTo(6.25 * 158 + 700 - 150 - 78, 9);
  });

  test("matches the paper's unrounded equation closely, over the ages and sizes it measured", () => {
    // 9.99 kg + 6.25 cm − 4.92 years + 166 (male) − 161, as reprinted in ten Haaf 2014, Table 1.
    for (const cm of [150, 175, 200]) for (const kg of [45, 80, 130]) for (const age of [19, 45, 78]) for (const sex of ["male", "female"]) {
      const paper = 9.99 * kg + 6.25 * cm - 4.92 * age + (sex === "male" ? 166 : 0) - 161;
      expect(Math.abs(app.restingBurn({ cm, kg, age, sex }).total - paper)).toBeLessThan(7);
    }
  });

  test("has a range only with all four facts, 10% either way", () => {
    const all = { cm: 178, kg: 74, age: 31, sex: "male" }, b = app.restingBurn(all);
    expect(b.range[0]).toBeCloseTo(b.total * .9, 9);
    expect(b.range[1]).toBeCloseTo(b.total * 1.1, 9);
    for (const k of Object.keys(all)) expect(app.restingBurn({ ...all, [k]: null }).range).toBe(null);
    expect(app.restingBurn({ ...all, sex: "unspecified" }).range).not.toBe(null);
  });

  test("says whether the weight is the user's own", () => {
    expect(app.restingBurn({ cm: 178, age: 31, sex: "male" }).weighed).toBe(false);
    expect(app.restingBurn({ kg: 74 }).weighed).toBe(true);
  });

  test("cites its source by DOI", () => {
    expect(app.RESTING_BURN.url).toBe("https://doi.org/10.1093/ajcn/51.2.241");
  });
});

test("a height typed in metres is taken as metres, one in cm as cm", () => {
  const { typedHeight } = loadApp({ exports: ["typedHeight"] });
  for (const [text, cm] of [["180", 180], ["180,5", 180.5], ["1.80", 180], ["1,80", 180], ["1.8", 180], ["1,8 m", 180], ["1.755", 175.5], ["2.3", 230], ["120", 120]])
    expect(typedHeight(text), text).toBe(cm);
  for (const text of ["1", "18", "1.1"]) expect(typedHeight(text), text).toBeLessThan(120);      // not a height yet: still being typed
  for (const text of ["", "tall"]) expect(typedHeight(text), text).toBeNaN();
});

test("a height typed in the feet's place may bring its inches", () => {
  const { typedFeet } = loadApp({ exports: ["typedFeet"] });
  for (const [text, two] of [["5'11", [5, 11]], ["5’11”", [5, 11]], ["5 11", [5, 11]], ["5 ft 9.5 in", [5, 9.5]], ["5.11", [5, 11]], ["5,10", [5, 10]], ["6", [6, null]], ["5'", [5, null]], ["5.5", [5.5, 0]], ["5.1", [5.1, 0]]])
    expect(typedFeet(text), text).toEqual(two);
  expect(typedFeet("tall")[0]).toBeNaN();
});

test("a unit typed with the number wins over the one asked", () => {
  const { typedHeight, typedFeetCm, typedWeight } = loadApp({ exports: ["typedHeight", "typedFeetCm", "typedWeight"] });
  for (const text of ["5'11", "5 ft 11", "5’11”"]) expect(typedHeight(text), text).toBeCloseTo(180.34);
  for (const [text, cm] of [["180", 180], ["1.80", 180], ["1,80 m", 180], ["6", 182.88], ["5'11", 180.34], ["5.5", 167.64]]) expect(typedFeetCm(text), text).toBeCloseTo(cm);
  expect(typedFeetCm("5", 11)).toBeCloseTo(180.34);
  for (const text of ["1", "18", "9"]) expect(typedFeetCm(text) >= 120 && typedFeetCm(text) <= 230, text).toBe(false);      // still being typed
  for (const [text, imp, kg] of [["80", false, 80], ["80,5 kg", true, 80.5], ["154 lbs", false, 69.85], ["154", true, 69.85], ["176 lb", true, 79.83]]) expect(typedWeight(text, imp), text).toBeCloseTo(kg, 1);
});

/* The figures Measure, Nutrition and the Week plan print (render.js). */
test("thousands writes a number as toLocaleString does in en-US and en-GB", () => {
  const { thousands } = loadApp({ extra: ["js/render.js"], exports: ["thousands"], globals: { document: { addEventListener() {} } } });
  for (const n of [0, 7, 999, 1000, 1200, 2499.5, 12345, 99999.4, 1234567, -1, -761, -1500, -1234567.8])
    for (const locale of ["en-US", "en-GB"]) expect(thousands(n)).toBe(Math.round(n).toLocaleString(locale));
});
