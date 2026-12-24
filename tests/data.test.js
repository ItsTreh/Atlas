/* The data files: they load cleanly and every cross-reference holds. */
import { describe, expect, test } from "vitest";
import { loadApp, logicScripts } from "./load-app.js";

const app = loadApp();

describe("loading", () => {
  test("the logic scripts load in index.html order with no data errors", () => {
    expect(logicScripts().length).toBeGreaterThan(5);
    expect(app.errors).toEqual([]);
  });
});

describe("muscles", () => {
  test("ids are unique and every muscle has a known family", () => {
    const ids = app.MUSCLES.map(m => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of app.MUSCLES) expect(Object.keys(app.FAMILIES)).toContain(m.family);
  });

  test("every muscle uses a known weekly sets scale", () => {
    for (const m of app.MUSCLES) expect(Object.keys(app.configValue("weeklyTargets")), m.id).toContain(m.kind);
  });

  test("each scale runs floor to target to ceiling, Maintain below Normal below Focus", () => {
    for (const [kind, scale] of Object.entries(app.configValue("weeklyTargets"))) {
      for (const p of app.PRIORITY_LEVELS) {
        expect(scale[p].floor, kind + " " + p).toBeLessThanOrEqual(scale[p].target);
        expect(scale[p].target, kind + " " + p).toBeLessThanOrEqual(scale.ceiling);
      }
      expect(scale.maintain.target, kind).toBeLessThan(scale.normal.target);
      expect(scale.normal.target, kind).toBeLessThan(scale.focus.target);
    }
  });
});

describe("programs", () => {
  test("every program lists known muscles, once each", () => {
    for (const p of app.PROGRAMS) {
      expect(p.muscles.length).toBeGreaterThan(0);
      expect(new Set(p.muscles).size).toBe(p.muscles.length);
      for (const id of p.muscles) expect(app.MUSCLE_BY_ID.has(id)).toBe(true);
    }
  });

  test("Full Body is every muscle", () => {
    expect([...app.PROGRAM_BY_ID.get("full-body").muscles].sort())
      .toEqual(app.MUSCLES.map(m => m.id).sort());
  });
});

describe("exercises", () => {
  test("every exercise is graded for each muscle it trains fully, and for no other", () => {
    for (const ex of app.EXERCISES) {
      expect(Object.keys(ex.grades).sort(), ex.name).toEqual([...ex.primary].sort());
      for (const g of Object.values(ex.grades)) {
        expect(g.length, ex.name).toBe(app.GRADE_ORDER.length);
        for (const v of g) expect([0, 1, 2, 3], ex.name).toContain(v);
      }
      expect(app.EXERCISE_KITS, ex.name).toContain(ex.kit);
    }
  });

  test("every muscle starts with two exercises a new user can begin with, first in its list", () => {
    for (const m of app.MUSCLES) {
      const starters = app.EXERCISE_STARTERS[m.id];
      expect(starters.length, m.id).toBe(2);
      expect(app.exercisesFor(m.id).slice(0, 2).map(e => e.name), m.id).toEqual([...starters]);
      for (const name of starters) expect(app.passesGate(app.EXERCISE_BY_NAME.get(name).grades[m.id]), name).toBe(true);
    }
  });

  test("a muscle's second starter trains a part the first one misses", () => {
    for (const [id, parts] of Object.entries(app.MUSCLE_PARTS)) {
      const [a, b] = app.EXERCISE_STARTERS[id].map(n => app.partOf(app.EXERCISE_BY_NAME.get(n), id));
      expect(parts, id).toContain(a);
      expect(parts, id).toContain(b);
      expect(a, id).not.toBe(b);
    }
  });

  test("lifts that can trap a beginner, or that most can't do yet, never go before the others", () => {
    for (const [name, id] of [["Bench Press", "chest"], ["Barbell Back Squat", "quads"], ["Pull-Up", "lats"], ["Nordic Curl", "hamstrings"]])
      expect(app.choiceStep(app.EXERCISE_BY_NAME.get(name), id), name).toBe(app.CHOICE_STEPS.later);
  });

  test("swapping goes once through every exercise, and soon reaches each kind of equipment", () => {
    for (const m of app.MUSCLES) {
      const round = app.swapsFor(m.id), all = app.exercisesFor(m.id);
      expect([...round].map(e => e.name).sort(), m.id).toEqual([...all].map(e => e.name).sort());
      expect(round[0], m.id).toBe(all[0]);
      const part = app.partOf(round[0], m.id), same = round.filter(e => app.partOf(e, m.id) === part);
      const kits = new Set(same.map(e => e.kit));
      expect(new Set(same.slice(0, kits.size).map(e => e.kit)).size, m.id).toBe(kits.size);
      expect(round.slice(0, same.length), m.id).toEqual(same);          // the same job first
    }
  });

  test("ids are unique and every exercise has a known movement", () => {
    expect(app.EXERCISE_BY_ID.size).toBe(app.EXERCISES.length);
    for (const ex of app.EXERCISES) expect(app.MOVEMENTS[ex.movement]).toBeTruthy();
  });

  /* A muscle listed twice in one exercise would be credited twice for one set:
     directSets and assistedSets check the two lists separately. Several
     different primaries are fine (a squat trains quads and glutes). */
  function listedTwice(exercises) {
    const out = [];
    const twiceIn = (list, label, ex) => {
      for (const id of new Set(list))
        if (list.filter(x => x === id).length > 1) out.push(ex.name + ": " + id + " twice in " + label);
    };
    for (const ex of exercises) {
      twiceIn(ex.primary, "primary", ex);
      twiceIn(ex.secondary, "secondary", ex);
      twiceIn(ex.minor || [], "minor", ex);
      for (const id of new Set(ex.minor || []))
        if (ex.primary.includes(id) || ex.secondary.includes(id)) out.push(ex.name + ": " + id + " in minor and another list");
      for (const id of new Set(ex.primary))
        if (ex.secondary.includes(id)) out.push(ex.name + ": " + id + " in both primary and secondary");
    }
    return out;
  }

  test("no exercise lists a muscle twice, so no set is credited twice", () => {
    expect(listedTwice(app.EXERCISES)).toEqual([]);
    expect(app.EXERCISE_BY_NAME.get("Barbell Back Squat").primary).toEqual(expect.arrayContaining(["quads", "glutes"]));
  });

  test("the check names every offender and where the muscle repeats", () => {
    expect(listedTwice([
      { name: "A", primary: ["quads", "glutes"], secondary: [] },
      { name: "B", primary: ["chest", "chest"], secondary: ["triceps", "triceps"] },
      { name: "C", primary: ["lats"], secondary: ["biceps", "lats"] },
      { name: "D", primary: ["lats"], secondary: ["biceps"], minor: ["biceps"] }
    ])).toEqual([
      "B: chest twice in primary",
      "B: triceps twice in secondary",
      "C: lats in both primary and secondary",
      "D: biceps in minor and another list"
    ]);
  });

  test("a muscle's candidates come best step first", () => {
    for (const m of app.MUSCLES) {
      const ranks = app.exercisesFor(m.id).map(ex => app.choiceStep(ex, m.id));
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    }
  });
});

describe("foods", () => {
  test("meal ideas use known foods, and diet fit follows the foods", () => {
    for (const idea of app.MEAL_IDEAS)
      for (const [id] of idea.foods) expect(app.FOODS[id]).toBeTruthy();
    const byName = n => app.MEAL_IDEAS.find(i => i.name === n);
    expect(app.fitsDiet(byName("Tofu stir-fry & rice"), "vegan")).toBe(true);
    expect(app.fitsDiet(byName("Potato, courgette & feta frittata"), "vegan")).toBe(false);
    expect(app.fitsDiet(byName("Potato, courgette & feta frittata"), "vegetarian")).toBe(true);
    expect(app.fitsDiet(byName("Tuna & sweetcorn pasta"), "vegetarian")).toBe(false);
    expect(app.fitsDiet(byName("Tuna & sweetcorn pasta"), "pescatarian")).toBe(true);
  });

  test("every diet has at least 8 breakfasts, 10 main meals and 8 snacks", () => {
    for (const diet of Object.keys(app.DIETS)) for (const [kind, least] of [["breakfast", 8], ["main", 10], ["snack", 8]])
      expect(app.MEAL_IDEAS.filter(i => i.kinds.includes(kind) && app.fitsDiet(i, diet)).length, diet + " " + kind).toBeGreaterThanOrEqual(least);
  });

  test("a food's calories are what its protein, carbs and fat give", () => {
    // 4, 4 and 9 kcal a gram, 2 for fibre. Fruit, leaves and beans differ more, as the databases measure them by the food.
    for (const [id, food] of Object.entries(app.FOODS)) {
      const [kcal, protein, carbs, fat, saturated, fibre] = food.per100, sum = protein * 4 + (carbs - fibre) * 4 + fat * 9 + fibre * 2;
      expect(Math.abs(sum - kcal), id + " " + Math.round(sum) + " against " + kcal).toBeLessThanOrEqual(Math.max(16, kcal * .13));
      expect(saturated, id).toBeLessThanOrEqual(fat + .05);
      expect(food.per100.every(v => Number.isFinite(v) && v >= 0), id).toBe(true);
    }
  });

  test("a dish has a vegetable or fruit in it, and says what it contains", () => {
    for (const idea of app.MEAL_IDEAS) {
      const t = app.totals(idea.foods);
      expect(t.produce, idea.name).toBeGreaterThanOrEqual(idea.kinds.includes("main") ? 110 : 80);
      expect(t.fibre, idea.name).toBeLessThanOrEqual(26);
      expect(idea.minutes, idea.name).toBeGreaterThan(0);
      expect(idea.how, idea.name).toMatch(/\.$/);
    }
    const contains = n => app.containsOf(app.MEAL_IDEAS.find(i => i.name === n).foods);
    expect(contains("Overnight oats with raspberries")).toEqual(["milk", "gluten", "nuts"]);
    expect(contains("Falafel & hummus pitta")).toEqual(["gluten", "sesame"]);
  });

  test("leaving a food out drops every dish that holds it", () => {
    for (const out of Object.keys(app.LEAVE_OUT)) for (const idea of app.MEAL_IDEAS)
      if (app.fitsDiet(idea, "any", [out])) expect(app.containsOf(idea.foods), idea.name).not.toContain(out);
  });

  test("every meal pattern's shares add up to the whole day", () => {
    for (const pattern of Object.values(app.MEAL_PATTERNS)) {
      const total = pattern.reduce((t, [, share]) => t + share, 0);
      expect(total).toBeCloseTo(1, 5);
    }
  });
});
