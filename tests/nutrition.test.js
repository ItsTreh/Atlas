/* The nutrition plan: estimates, meal structure and example meals. */
import { beforeEach, describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp();
let n;
beforeEach(() => { n = new app.NutritionPlan(); });

const MAN = { kg: 75, cm: 178, age: 25, sex: "male" }, WOMAN = { kg: 58, cm: 165, age: 24, sex: "female" };
/** A plan for a body, with no training. */
const planOf = (body, goal = "maintain") => { const p = new app.NutritionPlan(undefined, () => body); p.setGoal(goal); return p; };

describe("calories", () => {
  test("daily burn is the official equation for the four facts, until the user gives one", () => {
    const n = planOf(MAN);
    n.activity = "seated";
    expect(n.burnIsEstimate).toBe(true);
    expect(n.baseBurn).toBeCloseTo(753.07 - 10.83 * 25 + 6.5 * 178 + 14.1 * 75, 6);
    expect(n.burn).toBe(2700);
    n.burnInput = 2600;
    expect(n.burnIsEstimate).toBe(false);
    expect(n.burn).toBe(2600);
  });

  test("the goal moves the target from the burn", () => {
    const n = planOf(MAN);
    n.burnInput = 2500;
    n.setGoal("maintain"); expect(n.kcal).toBe(2500);
    n.setGoal("lose");     expect(n.kcal).toBe(2000);
    n.setGoal("gain");     expect(n.kcal).toBe(2750);
  });

  test("a cut never goes below rest plus training, nor the least for the sex, and says so", () => {
    const she = planOf({ ...WOMAN, kg: 48, cm: 155 }, "lose");
    she.setBurn(1300);
    expect(she.kcal).toBe(app.KCAL_FLOOR.female);
    expect(she.atFloor).toBe(true);
    const he = planOf(MAN, "lose");
    he.setBurn(2000); he.setAdjust(-0.25);
    expect(he.kcal).toBe(Math.ceil(app.restingBurn(MAN).total / 10) * 10);
    expect(he.atFloor).toBe(true);
    he.setBurn(1400);                  // a burn under the floor: no cut, never more than the burn
    expect(he.kcal).toBe(1400);
    he.setGoal("maintain");
    expect(he.atFloor).toBe(false);
  });

  test("pounds are converted, not read as kilograms", () => {
    n.unit = "lb"; n.weight = 154.3;
    expect(n.weightKg).toBeCloseTo(70, 0);
    expect(n.protein).toBe(Math.round(n.weightKg * n.proteinPerKg));
  });

  test("an impossible weight is invalid", () => {
    n.weight = 0; expect(n.isValid()).toBe(false);
    n.weight = 70; expect(n.isValid()).toBe(true);
  });

  test("the weight range in pounds is accepted to its whole-pound ends", () => {
    n.unit = "lb";
    const lo = Math.ceil(app.WEIGHT_KG_RANGE[0] / app.KG_PER_LB), hi = Math.floor(app.WEIGHT_KG_RANGE[1] / app.KG_PER_LB);
    n.weight = lo;     expect(n.isValid()).toBe(true);
    n.weight = lo - 1; expect(n.isValid()).toBe(false);
    n.weight = hi;     expect(n.isValid()).toBe(true);
    n.weight = hi + 1; expect(n.isValid()).toBe(false);
  });

  test("an empty weight is cleared, not read as zero", () => {
    n.setWeight(NaN);
    expect(n.weight).toBe(null);
    expect(n.isValid()).toBe(false);
    n.setUnit("lb");
    expect(n.weight).toBe(null);
    n.setWeight(154);
    expect(n.isValid()).toBe(true);
  });

  test("switching unit converts the weight", () => {
    n.weight = 70;
    n.setUnit("lb"); expect(n.weight).toBe(154.5);
    n.setUnit("kg"); expect(n.weight).toBe(70);
  });

  test("a typed burn is held to the accepted range, and empty means estimate", () => {
    const [lo, hi] = app.BURN_RANGE;
    n.setBurn(5);      expect(n.burn).toBe(lo);
    n.setBurn(99999);  expect(n.burn).toBe(hi);
    n.setBurn(2345);   expect(n.burn).toBe(2350);
    n.setBurn(0);      expect(n.burnIsEstimate).toBe(true);
  });

  test("an estimated burn is shown as worked out, past the range a typed one is held to", () => {
    const [lo, hi] = app.BURN_RANGE, asWorkedOut = n => Math.round((n.baseBurn + n.load.kcalPerDay) / 50) * 50;
    const big = planOf({ kg: 250, cm: 230, age: 19, sex: "male" }), small = planOf({ kg: 30, cm: 120, age: 99, sex: "female" });
    big.activity = "intense";  expect(big.burn).toBe(asWorkedOut(big));     expect(big.burn).toBeGreaterThan(hi);
    small.activity = "seated"; expect(small.burn).toBe(asWorkedOut(small)); expect(small.burn).toBeLessThan(lo);
    for (const n of [big, small]) expect(n.burnRange[1] - n.burnRange[0]).toBeGreaterThan(400);
  });

  test("the estimate shown for each activity level is the burn that picking it gives", () => {
    for (const facts of [{ kg: 75, cm: 178, age: 25, sex: "male" }, { kg: 60, cm: null, age: null, sex: null }]) {
      const m = planOf(facts);
      for (const k of Object.keys(app.ACTIVITY_LEVELS)) {
        const shown = m.estimateFor(k);
        m.setActivity(k);
        expect(shown.burn).toBe(m.burn);
        expect(shown.range).toEqual(m.burnRange);
        expect(shown.range === null).toBe(facts.cm === null);
      }
    }
  });

  test("picking an activity level goes back to the estimate", () => {
    n.setBurn(3000);
    n.setActivity("active");
    expect(n.activity).toBe("active");
    expect(n.burnIsEstimate).toBe(true);
  });
});

describe("the day's burn from Measure's facts", () => {
  test("it matches the guideline's own worked examples", () => {
    // Dietary Reference Intakes for Energy (2023), chapter 7.
    const at = (sex, age, cm, kg, level) => Math.round(app.dailyBurn({ sex, age, cm, kg }, level).kcal);
    expect(at("male", 45, 175, 100, "light")).toBe(3041);
    expect(at("female", 22, 165, 63, "light")).toBe(2275);
    expect(at("male", 15, 170, 66, "active")).toBe(3190);
  });

  test("every fact moves it", () => {
    const at = change => app.dailyBurn({ ...MAN, ...change }, "light").kcal, base = at({});
    expect(at({ kg: 85 })).toBeGreaterThan(base);
    expect(at({ cm: 188 })).toBeGreaterThan(base);
    expect(at({ age: 45 })).toBeLessThan(base);
    expect(at({ sex: "female" })).toBeLessThan(base);
  });

  test("a busier day never burns less, whatever the body", () => {
    const levels = Object.keys(app.ACTIVITY_LEVELS);
    for (const sex of ["male", "female", "unspecified"]) for (const age of [14, 18, 19, 60, 99])
      for (const cm of [120, 145, 175, 230]) for (const kg of [30, 60, 120, 250]) {
        const all = levels.map(l => app.dailyBurn({ kg, cm, age, sex }, l).kcal);
        for (let i = 1; i < all.length; i++) expect(all[i]).toBeGreaterThanOrEqual(all[i - 1]);
      }
  });

  test("a fact not given is the marble's, and a sex not said is midway", () => {
    expect(app.dailyBurn({ kg: 70, sex: "male" }, "light").kcal).toBe(app.dailyBurn({ kg: 70, cm: 158, age: 30, sex: "male" }, "light").kcal);
    const of = sex => app.dailyBurn({ ...MAN, sex }, "light").kcal;
    expect(of("unspecified")).toBeCloseTo((of("male") + of("female")) / 2, 6);
    expect(of(null)).toBe(of("unspecified"));
  });

  test("the range is shown only for an estimate from all four facts", () => {
    const n = planOf(MAN);
    n.activity = "seated";
    expect(n.burnRange).toEqual([2350, 3050]);
    n.setBurn(2600);
    expect(n.burnRange).toBe(null);
    for (const f of ["cm", "age", "sex"]) expect(planOf({ ...MAN, [f]: null }).burnRange).toBe(null);
  });
});

describe("whether a cut is offered is decided by the body", () => {
  const cut = (kg, cm, age, sex = "male") => app.cutFor({ kg, cm, age, sex });

  test("an adult: yes, unless the weight is low for the height", () => {
    expect(cut(75, 178, 25)).toEqual({ why: null, small: null });
    expect(cut(58, 178, 25).why).toBe("low");           // BMI 18.3
    expect(cut(60, 178, 18).why).toBe(null);            // BMI 18.9
  });

  test("under 18: yes when overweight for the age, a small one; otherwise no", () => {
    expect(cut(85, 175, 16)).toEqual({ why: null, small: "young" });      // BMI 27.8, the line is 24.18
    expect(cut(65, 175, 16).why).toBe("healthy");                         // BMI 21.2
    expect(cut(50, 175, 16).why).toBe("low");                             // BMI 16.3
    // The line rises with age: BMI 23.5 is overweight for a boy of 14, not of 16.
    expect(cut(72, 175, 14).why).toBe(null);
    expect(cut(72, 175, 16).why).toBe("healthy");
    // Sex not said: only where both lines agree (24.18 and 24.53).
    expect(cut(74.5, 175, 16).why).toBe(null);
    expect(cut(74.5, 175, 16, "unspecified").why).toBe("healthy");
  });

  test("from 65 it is a small one, and without height or age there is none", () => {
    expect(cut(80, 170, 65)).toEqual({ why: null, small: "older" });
    expect(cut(80, 170, 64).small).toBe(null);
    expect(cut(80, null, 40).why).toBe("facts");
    expect(cut(80, 170, null).why).toBe("facts");
  });

  test("a body it is not offered to eats what it burns, and cannot be pulled under it", () => {
    const thin = planOf({ ...MAN, kg: 56 }, "lose");
    expect(thin.kcal).toBe(thin.burn);
    expect(thin.proteinPerKg).toBe(app.GOALS.maintain.protein);
    thin.setAdjust(-0.2);
    expect(thin.adjust).toBe(0);
    expect(thin.goal).toBe("lose");                     // the choice is kept, for when the facts change
  });

  test("the sizes: 20% and never over 500 kcal, 10% under 18 and from 65", () => {
    for (const kg of [60, 75, 95, 130]) for (const activity of Object.keys(app.ACTIVITY_LEVELS)) {
      const n = planOf({ ...MAN, kg }, "lose");
      n.activity = activity;
      expect(n.burn - n.kcal).toBeLessThanOrEqual(app.CUT.most + 5);
      expect(n.adjust).toBeGreaterThanOrEqual(-0.2);
      expect(n.adjust).toBeLessThan(-0.08);
    }
    expect(planOf(WOMAN, "lose").adjust).toBe(-0.2);
    expect(planOf({ kg: 85, cm: 175, age: 16, sex: "male" }, "lose").adjust).toBe(-0.1);
    expect(planOf({ kg: 80, cm: 170, age: 70, sex: "female" }, "lose").adjust).toBe(-0.1);
    const teen = planOf({ kg: 85, cm: 175, age: 16, sex: "male" }, "lose");
    teen.setAdjust(-0.25);
    expect(teen.adjust).toBe(-0.1);
  });

  test("a change set by hand is held again when the facts change", () => {
    const body = { ...MAN }, n = planOf(body, "lose");
    n.setAdjust(-0.25);
    expect(n.adjust).toBe(-0.25);
    body.kg = 56;
    expect(n.adjust).toBe(0);
  });
});

describe("the weight protein is counted on", () => {
  test("all of it to a BMI of 25, then a quarter of the rest; all of it without a height", () => {
    expect(app.proteinKg({ kg: 60, cm: 170 })).toBe(60);
    expect(app.proteinKg({ kg: 72.25, cm: 170 })).toBeCloseTo(72.25, 6);
    expect(app.proteinKg({ kg: 130, cm: 170 })).toBeCloseTo(86.69, 2);
    expect(app.proteinKg({ kg: 130 })).toBe(130);
  });

  test("one number a goal", () => {
    expect(["lose", "gain", "maintain"].map(g => planOf(MAN, g).protein)).toEqual([143, 120, 105]);
  });
});

/* A routine's plan, fed by what it trains. */
function planFor({ program, sessions = 4, minutes = 60, goal = "maintain", weight = 80 } = {}) {
  const routine = new app.WeeklyRoutine();
  routine.nutrition.measured = () => ({ kg: weight, cm: 178, age: 25, sex: "male" });
  if (program) routine.selection.applyProgram(app.PROGRAM_BY_ID.get(program));
  routine.sessionsPerWeek = sessions;
  routine.sessionMinutes = minutes;
  routine.nutrition.setGoal(goal);
  return { routine, n: routine.nutrition };
}

describe("recommendation from the plan", () => {
  test("planned training adds to the estimated burn, but never to a typed one", () => {
    const { routine, n } = planFor({ program: "full-body" });
    const load = n.load;
    expect(load.kcalPerDay).toBeGreaterThan(0);
    expect(n.burn).toBe(Math.round((n.baseBurn + load.kcalPerDay) / 50) * 50);

    routine.sessionsPerWeek = 6;
    expect(n.load.kcalPerDay).toBeGreaterThan(load.kcalPerDay);

    n.setBurn(2600);
    expect(n.burn).toBe(2600);
  });

  test("with no muscles chosen, no training is counted", () => {
    const { n } = planFor({ sessions: 5 });
    expect(n.load.kcalPerDay).toBe(0);
    expect(n.load.hours).toBe(0);
  });

  test("the plan reads the routine live: a new selection changes the targets", () => {
    const { routine, n } = planFor({ program: "shoulders-arms", goal: "gain", sessions: 6 });
    const before = n.kcal;
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    expect(n.kcal).toBeGreaterThan(before);
  });

  test("training counts once, in the burn: it moves neither the goal's change nor the protein", () => {
    for (const goal of Object.keys(app.GOALS)) {
      const light = planFor({ program: "shoulders-arms", goal, sessions: 2, weight: 60 }).n;
      const hard  = planFor({ program: "full-body", goal, sessions: 6, weight: 60 }).n;
      expect(hard.burn).toBeGreaterThan(light.burn);
      expect(hard.proteinPerKg).toBe(light.proteinPerKg);
      if (goal !== "lose") expect(hard.adjust).toBe(light.adjust);
      else expect(hard.burn - hard.kcal).toBeLessThanOrEqual(app.CUT.most + 5);   // the cap alone may move it
    }
  });

  test("a session is 3 kcal a kilo an hour above rest", () => {
    const { n } = planFor({ program: "full-body", weight: 70 });
    expect(n.load.kcalPerDay).toBe(Math.round(70 * n.load.hours * 3 / 7));
  });

  test("the user's own targets survive training changes; a new goal takes its recommendation", () => {
    const { routine, n } = planFor({ program: "full-body", goal: "lose" });
    n.setAdjust(-0.25);
    n.setProtein(2.0);
    routine.sessionsPerWeek = 6;
    expect(n.adjust).toBe(-0.25);
    expect(n.proteinPerKg).toBe(2.0);
    expect(n.adjustIsRecommended).toBe(false);

    n.setGoal("gain");
    expect(n.adjustIsRecommended).toBe(true);
    expect(n.proteinIsRecommended).toBe(true);
    expect(n.adjust).toBe(n.recommended.adjust);
  });

  test("stepping back onto the recommendation follows it again", () => {
    const { n } = planFor({ program: "push", goal: "lose" });
    const rec = n.recommended.adjust;
    n.setAdjust(rec - 0.01);
    expect(n.adjustIsRecommended).toBe(false);
    n.setAdjust(n.adjust + 0.01);
    expect(n.adjustIsRecommended).toBe(true);
  });

  test("training time never exceeds what the chosen muscles' weekly sets take", () => {
    // Push is a few hours of sets at most: fourteen 90-minute sessions can't burn 21 hours.
    const { routine, n } = planFor({ program: "push", goal: "lose", sessions: 14, minutes: 90 });
    const planned = [...routine.plannedWeeklySets().values()];
    // Only the days the plan has sessions for count, not the fourteen asked for.
    expect(n.load.sessionsPerWeek).toBe(routine.plannedSessions());
    expect(n.load.sessionsPerWeek).toBeLessThan(14);
    // Timed with the planner's one time model (estimate.js).
    const cap = (planned.reduce((t, v) => t + app.muscleWeekMinutes(v, n.load.sessionsPerWeek), 0) +
                 n.load.sessionsPerWeek * app.ESTIMATE.warmupMinutes) / 60;
    expect(n.load.hours).toBeCloseTo(cap, 5);
    expect(n.load.hours).toBeLessThan(14 * 90 / 60);
    expect(n.adjust).toBeLessThan(0);
    expect(n.kcal).toBeLessThan(n.burn);
  });

  test("the hours stay close to what the generated workouts hold", () => {
    for (const program of ["push", "full-body", "shoulders-arms"]) {
      const { routine, n } = planFor({ program, sessions: 6, minutes: 90 });
      routine.generate();
      const built = routine.sessions.reduce((t, s) => t + s.workout.minutes, 0) / 60;
      expect(n.load.hours).toBeGreaterThanOrEqual(built * 0.8);
      expect(n.load.hours).toBeLessThanOrEqual(built * 2);
    }
  });

  test("muscles with no exercises yet add no training", () => {
    const { routine, n } = planFor({ program: "full-body" });
    const bare = app.MUSCLES.filter(m => !app.exercisesFor(m.id).length);
    if (!bare.length) return;          // nothing to check once the database covers every muscle
    routine.selection.clear();
    for (const m of bare) routine.selection.set(m.id, true);
    expect(n.load.kcalPerDay).toBe(0);
    expect(n.load.muscles.length).toBe(0);
  });

  test("a kept setting the recommendation moves onto reads as recommended", () => {
    const { routine, n } = planFor({ program: "full-body", goal: "lose", weight: 95 });
    n.setAdjust(n.recommended.adjust + 0.01);
    expect(n.adjustIsRecommended).toBe(false);
    n.setBurn(500 / -n.adjust - 20);    // a smaller burn, where 500 kcal is that share again
    expect(n.adjustIsRecommended).toBe(true);
  });

  test("picking the goal that is already chosen keeps the user's targets", () => {
    const { n } = planFor({ program: "push", goal: "lose" });
    n.setProtein(2.9);
    n.setGoal("lose");
    expect(n.proteinPerKg).toBe(2.9);
  });

  test("the user's targets are held to a sane range", () => {
    const n = planOf(MAN);
    n.setAdjust(-0.9);  expect(n.adjust).toBe(app.ADJUST_RANGE[0]);
    n.setAdjust(0.9);   expect(n.adjust).toBe(app.ADJUST_RANGE[1]);
    n.setProtein(10);   expect(n.proteinPerKg).toBe(app.PROTEIN_PER_KG_RANGE[1]);
    n.setProtein(0);    expect(n.proteinPerKg).toBe(app.PROTEIN_PER_KG_RANGE[0]);
  });
});

describe("meals", () => {
  test("meals are spread over the window, in order, one hour each", () => {
    for (const count of app.MEAL_COUNTS) {
      n.setMealCount(count);
      const hours = n.hours;
      expect(hours.length).toBe(count);
      expect(hours[0]).toBe(n.firstMeal);
      expect(hours[hours.length - 1]).toBe(n.lastMeal);
      for (let i = 1; i < hours.length; i++) expect(hours[i]).toBeGreaterThan(hours[i - 1]);
    }
  });

  test("a window too tight for the meals is widened", () => {
    n.setMealCount(6);
    n.setWindow(12, 14);
    expect(n.lastMeal - n.firstMeal).toBeGreaterThanOrEqual(5);
    expect(new Set(n.hours).size).toBe(6);
  });

  test("a moved meal stays between its neighbours", () => {
    n.setMealCount(3);               // 8am, 2pm, 8pm
    n.moveMeal(1, 23);
    expect(n.hours[1]).toBe(19);
    n.moveMeal(1, 6);
    expect(n.hours[1]).toBe(9);
  });

  test("meal calories add up to the day, give or take rounding", () => {
    for (const count of app.MEAL_COUNTS) {
      n.setMealCount(count);
      const sum = n.meals.reduce((t, m) => t + m.kcal, 0);
      expect(Math.abs(sum - n.kcal)).toBeLessThanOrEqual(10 * count);
    }
  });
});

describe("example meals", () => {
  test("dishes respect the diet style", () => {
    n.setMealCount(5);
    for (const diet of Object.keys(app.DIETS))
      for (const meal of n.meals)
        for (const idea of app.dishesFor(meal, { diet }))
          expect(idea.foods.every(([id]) => app.DIETS[diet].allows.includes(app.FOODS[id].kind))).toBe(true);
  });

  test("portions scale toward the meal's calories, within what one plate takes", () => {
    const idea = app.MEAL_IDEAS.find(i => i.name === "Chicken, rice & broccoli");
    const base = app.totals(idea.foods).kcal, kcal = k => app.totals(app.portionIdea(idea, k)).kcal;
    expect(Math.abs(kcal(base * 0.8) - base * 0.8)).toBeLessThan(base * 0.1);
    expect(kcal(base * 10)).toBeLessThanOrEqual(base * 2.1);
  });
});

describe("found in the 2026-10-22 sweep", () => {
  test("the meals add up to the day exactly, calories and protein", () => {
    for (const weight of [45, 63.5, 80, 97, 140]) for (const meals of app.MEAL_COUNTS) for (const goal of Object.keys(app.GOALS)) {
      const n = new app.NutritionPlan();
      n.weight = weight; n.setGoal(goal); n.setMealCount(meals);
      expect(n.meals.reduce((t, m) => t + m.kcal, 0)).toBe(n.kcal);
      expect(n.meals.reduce((t, m) => t + m.protein, 0)).toBe(n.protein);
      expect(n.meals.every(m => m.kcal % 10 === 0)).toBe(true);
    }
  });

  test("switching kg to lb and straight back gives the weight as typed", () => {
    const n = new app.NutritionPlan();
    for (const w of [70.3, 82.7, 80.3]) {
      n.unit = "kg"; n.weight = w;
      n.setUnit("lb"); n.setUnit("kg");
      expect(n.weight).toBe(w);
    }
  });

  test("a weight too large to convert clears rather than becoming Infinity", () => {
    const n = new app.NutritionPlan();
    n.weight = 1e308;
    n.setUnit("lb");
    expect(n.weight).toBe(null);
  });

  test("a typed burn outside the range is held to it, and says so", () => {
    const n = new app.NutritionPlan();
    n.setBurn(500);
    expect(n.burn).toBe(app.BURN_RANGE[0]);
    expect(n.burnHeld).toBe(true);
    n.setBurn(2400);
    expect(n.burnHeld).toBe(false);
  });
});

describe("the weight from Measure", () => {
  test("the measured weight wins over the plan's own, and the plan's own is the fallback", () => {
    let kg = null;
    const n = new app.NutritionPlan(undefined, () => ({ kg }));
    n.weight = 70;
    expect(n.weightMeasured).toBe(false);
    expect(n.weightKg).toBe(70);
    kg = 82.5;
    expect(n.weightMeasured).toBe(true);
    expect(n.weightKg).toBe(82.5);
    expect(n.protein).toBe(Math.round(82.5 * n.proteinPerKg));
    n.unit = "lb";                      // the plan's unit is for its own weight only
    expect(n.weightKg).toBe(82.5);
  });

  test("with no weight anywhere the plan is not valid", () => {
    const n = new app.NutritionPlan(undefined, () => ({ kg: null }));
    n.weight = null;
    expect(n.isValid()).toBe(false);
  });

  test("a routine's plan reads all four facts given on Measure", () => {
    const app2 = loadApp({ exports: ["bodyMeasure"] }), routine = new app2.WeeklyRoutine();
    for (const [k, v] of Object.entries(MAN)) app2.bodyMeasure.set(k, v);
    expect(routine.nutrition.body).toEqual(MAN);
  });

  test("a routine's plan reads the weight given on Measure", () => {
    const app2 = loadApp({ exports: ["bodyMeasure"] });
    const routine = new app2.WeeklyRoutine();
    routine.nutrition.weight = 70;
    app2.bodyMeasure.set("kg", 91);
    expect(routine.nutrition.weightKg).toBe(91);
    app2.bodyMeasure.set("kg", null);
    expect(routine.nutrition.weightKg).toBe(70);
  });
});

/* Bedtime (the Week plan) holds the last meal, and spreads the others anew.
   Meals the user moved must stay in order with them, and be there after a reload. */
describe("moved meals and another bedtime", () => {
  const cases = app.MEAL_COUNTS.flatMap(n => app.BED_HOURS.flatMap(a => app.BED_HOURS.map(b => [n, a, b])));
  test("the meals keep their order, an hour apart, and none is after the latest hour", () => {
    for (const [n, before, after] of cases) for (const first of [6, 8, 11]) for (let i = 0; i < n; i++) for (const end of [0, 1]) {
      const r = new app.WeeklyRoutine(), plan = r.nutrition;
      r.bedHour = before; plan.setMealCount(n); plan.setWindow(first, 22);
      plan.moveMeal(i, plan.hourBounds(i)[end]);
      const asked = plan.moved[i], other = (i + 2) % n;
      if (other !== i) plan.moveMeal(other, plan.hourBounds(other)[1 - end]);
      r.bedHour = after;
      const h = plan.hours, why = [n, before, after, first, i, end, h].join(" ");
      expect(h.every((x, k) => k === 0 || x > h[k - 1]), why).toBe(true);
      expect(h[0] >= app.FIRST_HOUR && h[n - 1] <= plan.latestMeal, why).toBe(true);
      expect(h[i], why).toBe(Math.min(asked, plan.latestMeal - (n - 1 - i)));
    }
  });

  test("a reload keeps them, whatever the bedtime", () => {
    for (const [n, before, after] of cases) for (let i = 0; i < n; i++) for (const end of [0, 1]) {
      const r = new app.WeeklyRoutine(), again = new app.WeeklyRoutine();
      r.bedHour = before; r.nutrition.setMealCount(n); r.nutrition.setWindow(8, 24); r.nutrition.moveMeal(i, r.nutrition.hourBounds(i)[end]);
      r.bedHour = after;
      again.restore(JSON.parse(JSON.stringify(r.snapshot())));
      expect(again.nutrition.moved, [n, before, after, i].join(" ")).toEqual(r.nutrition.moved);
    }
  });
});
