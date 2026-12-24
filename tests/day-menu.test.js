/* The day's dishes (js/day-menu.js): that they come to the day, balance each
   other, and keep to what was chosen and left out. */
import { describe, test, expect } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp();
const BODIES = [
  { kg: 52, cm: 160, age: 35, sex: "female" }, { kg: 75, cm: 178, age: 25, sex: "male" },
  { kg: 95, cm: 190, age: 40, sex: null }, { kg: 55, cm: 168, age: 16, sex: "female" }
];
const planOf = (body, { goal = "maintain", meals = 3, diet = "any", leaveOut = [] } = {}) => {
  const n = new app.NutritionPlan(undefined, () => body);
  n.setGoal(goal); n.setMealCount(meals); n.diet = diet; n.leaveOut = leaveOut;
  return n;
};
const names = n => n.menu.plates.map(p => p.idea && p.idea.name);
const DAYS = BODIES.flatMap(body => Object.keys(app.GOALS).flatMap(goal => [3, 4, 5, 6].flatMap(meals => Object.keys(app.DIETS).map(diet => ({ body, goal, meals, diet })))));
/* Each day is worked out once and read by every test over them. */
const plans = new Map(), planFor = day => { if (!plans.has(day)) { const { body, ...how } = day; plans.set(day, planOf(body, how)); } return plans.get(day); };

describe("a day's dishes", () => {
  test("come to the day's calories and protein, with vegetables, fibre and little salt", () => {
    for (const day of DAYS) {
      const { body, ...how } = day, n = planFor(day), { plates, totals: t } = n.menu, at = JSON.stringify({ body, ...how, dishes: names(n) });
      expect(Math.abs(t.kcal / n.kcal - 1), at).toBeLessThan(.05);
      // A heavy person cutting on vegan food is the hardest: the limit on soy comes first, and the page says how much protein is short.
      expect(t.protein / n.protein, at).toBeGreaterThan(how.diet === "vegan" ? .9 : .95);
      expect(t.produce, at).toBeGreaterThanOrEqual(app.DAILY_NEEDS.produce);
      expect(t.fibre, at).toBeGreaterThanOrEqual(app.DAILY_NEEDS.fibreLeast);
      expect(t.sodium, at).toBeLessThanOrEqual(app.DAILY_NEEDS.sodium * 1.1);
      expect(t.saturated * 9 / t.kcal, at).toBeLessThanOrEqual(.11);
      expect(plates.length, at).toBe(how.meals);
      expect(plates.every(p => p.idea && p.idea.kinds.includes(p.meal.kind)), at).toBe(true);
    }
  });

  test("never pass four eggs, a dish twice, a food's most, or one scoop of powder", () => {
    for (const day of DAYS) {
      const { body, ...how } = day, n = planFor(day), foods = n.menu.plates.flatMap(p => p.foods), grams = id => foods.reduce((g, f) => g + (f[0] === id ? f[1] : 0), 0);
      const at = JSON.stringify({ body, ...how, dishes: names(n) });
      expect(grams("eggs"), at).toBeLessThanOrEqual(app.DAY_LIMITS.eggs);
      expect(new Set(names(n)).size, at).toBe(how.meals);
      expect(foods.filter(([id]) => id === "whey" || id === "soy-powder").length, at).toBeLessThanOrEqual(1);
      for (const [id, g] of foods) expect(g, id + at).toBeLessThanOrEqual(app.FOODS[id].most);
      if (body.age < 18) expect(grams("whey") + grams("soy-powder"), at).toBe(0);
    }
  });

  test("on Everything, the main meals are not all meat or fish", () => {
    for (const day of DAYS) if (day.diet === "any") {
      const mains = planFor(day).menu.plates.filter(p => p.meal.role === "main");
      const animal = mains.filter(p => p.idea.foods.some(([id]) => ["meat", "fish"].includes(app.FOODS[id].kind)));
      expect(animal.length, JSON.stringify(day)).toBeLessThan(mains.length);
    }
  });

  test("the same plan gives the same day", () => {
    expect(names(planOf(BODIES[1]))).toEqual(names(planOf(BODIES[1])));
  });
});

describe("swapping a dish", () => {
  test("keeps the picked dish and brings the day back to its numbers", () => {
    for (const body of BODIES) for (const diet of ["any", "vegan"]) for (let i = 0; i < 4; i++) {
      const n = planOf(body, { meals: 4, diet });
      for (const pick of [n.otherDishes(i)[0], n.otherDishes(i).at(-1)]) {
        n.setDish(i, pick.name);
        const at = JSON.stringify({ body, diet, i, dishes: names(n) });
        expect(names(n)[i], at).toBe(pick.name);
        expect(Math.abs(n.menu.totals.kcal / n.kcal - 1), at).toBeLessThan(.05);
        expect(n.menu.totals.protein / n.protein, at).toBeGreaterThan(.9);
        expect(n.menu.totals.produce, at).toBeGreaterThanOrEqual(app.DAILY_NEEDS.produce);
      }
    }
  });

  test("a breakfast with more protein leaves less for the rest", () => {
    const rest = name => {
      const n = planOf(BODIES[1], { goal: "lose" });
      n.setDish(0, name);
      return n.menu.plates.slice(1).reduce((t, p) => t + p.totals.protein, 0);
    };
    expect(rest("Protein porridge & banana")).toBeLessThan(rest("Toasted oats, seeds & apple"));
  });

  test("an egg breakfast keeps the day within its eggs", () => {
    const n = planOf(BODIES[1], { goal: "gain" });
    n.setDish(0, "Scrambled eggs on toast");
    const eggs = n.menu.plates.flatMap(p => p.foods).reduce((g, [id, v]) => g + (id === "eggs" ? v : 0), 0);
    expect(eggs).toBeLessThanOrEqual(app.DAY_LIMITS.eggs);
  });

  test("two picked dishes both stay", () => {
    const n = planOf(BODIES[0]);
    n.setDish(0, "Shakshuka"); n.setDish(2, "Cottage pie");
    expect([names(n)[0], names(n)[2]]).toEqual(["Shakshuka", "Cottage pie"]);
  });

  test("another day has other dishes", () => {
    const n = planOf(BODIES[1], { meals: 4 });
    n.setDish(0, "Shakshuka");
    const before = names(n);
    n.anotherDay();
    expect(names(n).filter(d => before.includes(d))).toEqual([]);
  });
});

describe("what the plan keeps of the dishes", () => {
  test("the picks, the foods left out and the day shown come back after a reload", () => {
    const n = planOf(BODIES[1], { meals: 4, leaveOut: ["pork", "nuts"] });
    n.setDish(1, "Three-bean chilli"); n.menu;
    const back = planOf(BODIES[1]); back.restore(JSON.parse(JSON.stringify(n.snapshot())));
    expect(names(back)).toEqual(names(n));
    expect(back.leaveOut).toEqual(["pork", "nuts"]);
    expect(back.menu.plates.flatMap(p => app.containsOf(p.foods))).not.toContain("nuts");
  });

  test.each([["days", [{ dishes: { 0: "Gone", 9: "Shakshuka", x: 1 } }]], ["days", [{ dishes: "no" }, null, 3]], ["days", [{ shown: [1, null, "Gone"] }]], ["days", [{ shown: {}, past: "x" }]], ["days", "x"], ["eachDay", 1], ["leaveOut", ["meat", 3]], ["mealKcal", "yes"]])(
    "a stored %s = %j never breaks the day", (key, value) => {
      const n = planOf(BODIES[0]);
      n.restore({ ...n.snapshot(), [key]: value });
      expect(names(n).every(Boolean)).toBe(true);
    });

  test("everything left out still gives a day, or a meal without a dish", () => {
    for (const diet of Object.keys(app.DIETS)) {
      const n = planOf(BODIES[1], { meals: 6, diet, leaveOut: Object.keys(app.LEAVE_OUT) });
      expect(n.menu.plates.length).toBe(6);
      for (const p of n.menu.plates) if (p.idea) expect(app.containsOf(p.foods)).toEqual([]);
    }
  });

  test("a meal's calories start hidden under 18, and the choice is kept", () => {
    expect(planOf(BODIES[3]).showsMealKcal).toBe(false);
    expect(planOf(BODIES[1]).showsMealKcal).toBe(true);
    expect(planOf({ kg: 70 }).showsMealKcal).toBe(true);
    const n = planOf(BODIES[3]); n.mealKcal = true;
    const back = planOf(BODIES[3]); back.restore(n.snapshot());
    expect(back.showsMealKcal).toBe(true);
  });
});

describe("the days of the week", () => {
  const week = n => n.weekMenus.map(m => m.plates.map(p => p.idea.name));

  test("are one day of dishes until they should differ", () => {
    const n = planOf(BODIES[1], { meals: 4 }), one = names(n);
    expect(week(n)).toEqual(Array(7).fill(one));
    n.setEachDay(true);
    expect(week(n)[0]).toEqual(one);
    expect(new Set(week(n).map(String)).size).toBe(7);
  });

  test("don't repeat a dish while there are others, and each day still adds up", () => {
    for (const body of BODIES.slice(0, 2)) for (const goal of ["lose", "gain"]) {
      const n = planOf(body, { goal, meals: 3 }); n.setEachDay(true);
      const all = week(n).flat(), at = JSON.stringify({ body, goal, all });
      expect(new Set(all).size, at).toBe(all.length);
      for (const { totals: t } of n.weekMenus) {
        expect(Math.abs(t.kcal / n.kcal - 1), at).toBeLessThan(.05);
        expect(t.protein / n.protein, at).toBeGreaterThan(.95);
      }
    }
  });

  test("come out the same whichever day is opened first", () => {
    const a = planOf(BODIES[1]), b = planOf(BODIES[1]);
    for (const n of [a, b]) n.setEachDay(true);
    b.showDay(4); b.menu;
    expect(week(b)).toEqual(week(a));
  });

  test("change one at a time, and go round from Sunday to Monday", () => {
    const n = planOf(BODIES[1]); n.setEachDay(true);
    const was = week(n);
    n.showDay(-1); expect(n.day).toBe(6);
    n.setDish(1, "Three-bean chilli"); expect(names(n)[1]).toBe("Three-bean chilli");
    n.showDay(7); expect(n.day).toBe(0);
    n.anotherDay();
    expect(week(n).slice(1, 6)).toEqual(was.slice(1, 6));
    expect(names(n).filter(d => was[0].includes(d))).toEqual([]);
  });

  test("keep the day being looked at when they become the same", () => {
    const n = planOf(BODIES[1]); n.setEachDay(true); n.showDay(3);
    const own = names(n);
    n.setEachDay(false);
    expect(names(n)).toEqual(own);
    const back = planOf(BODIES[1]); back.restore(JSON.parse(JSON.stringify(n.snapshot())));
    expect(names(back)).toEqual(own);
    expect(week(n)).toEqual(Array(7).fill(own));
  });

  test("come back after a reload", () => {
    const n = planOf(BODIES[1]); n.setEachDay(true); n.showDay(2); n.setDish(0, "Shakshuka"); n.weekMenus;
    const back = planOf(BODIES[1]); back.restore(JSON.parse(JSON.stringify(n.snapshot())));
    expect(back.eachDay).toBe(true);
    expect(week(back)).toEqual(week(n));
  });
});

describe("how many meals", () => {
  test("three, four for muscle gain, more only when a plate would get too large", () => {
    expect(app.suggestedMeals("maintain", 1600)).toEqual([3]);
    expect(app.suggestedMeals("gain", 1600)).toEqual([4]);
    expect(app.suggestedMeals("maintain", 3200)).toEqual([4]);
    expect(app.suggestedMeals("gain", 3900)).toEqual([5, 6]);
    expect(app.suggestedMeals("gain", 9000)).toEqual([6]);
    for (let kcal = 1200, last = [0]; kcal <= 6000; kcal += 100) { const m = app.suggestedMeals("lose", kcal); m.forEach((v, i) => expect(v).toBeGreaterThanOrEqual(last[Math.min(i, last.length - 1)])); last = m; }
  });

  test("a few calories never decide: where a plate is close to the largest, two numbers suit", () => {
    expect(app.suggestedMeals("gain", 3330)).toEqual([4]);
    expect(app.suggestedMeals("gain", 3360)).toEqual([4, 5]);
    for (const goal of Object.keys(app.GOALS)) for (let kcal = 1200; kcal <= 6000; kcal += 10) {
      const s = app.suggestedMeals(goal, kcal);
      expect(s.length === 1 || (s.length === 2 && s[1] === s[0] + 1), goal + " " + kcal).toBe(true);
    }
  });
});

describe("what a day should hold", () => {
  test("follows age and sex, and takes the higher need when the sex isn't said", () => {
    expect(app.dailyNeeds({ age: 25, sex: "female" }).iron).toBe(18);
    expect(app.dailyNeeds({ age: 60, sex: "female" }).iron).toBe(8);
    expect(app.dailyNeeds({ age: 16, sex: "male" }).calcium).toBe(1300);
    expect(app.dailyNeeds({ age: 75, sex: "male" }).calcium).toBe(1200);
    const either = app.dailyNeeds({ age: 25, sex: null });
    expect([either.iron, either.zinc]).toEqual([18, 11]);
  });
});

describe("foods that are safe by the week, not by the day", () => {
  const eaten = (n, week = n.weekMenus) => app.weekGrams(week.flatMap(m => m.plates.flatMap(p => p.foods)));
  const over = n => { const most = app.weekLimits(n.body); return Object.entries(eaten(n)).filter(([k, g]) => g > most[k] * 1.05).map(([k]) => k); };

  test("the limits follow the body: fewer oily fish where it may have children, tuna by weight", () => {
    const [woman, man, unsaid] = BODIES;
    expect(app.weekLimits(woman)).toEqual({ red: 500, oily: 280, tuna: 470 });
    expect(app.weekLimits(man)).toEqual({ red: 500, oily: 560, tuna: 680 });
    expect(app.weekLimits(unsaid).oily).toBe(280);
    expect(app.weekLimits({ ...woman, age: 68 }).oily).toBe(560);
    // Every food of these kinds is counted.
    const all = Object.values(app.WEEK_FOODS).flat();
    for (const [id, f] of Object.entries(app.FOODS)) if (f.contains.includes("beef") || f.contains.includes("pork")) expect(all, id).toContain(id);
  });
  test("a week keeps to them, the same every day or not", () => {
    for (const body of BODIES) for (const goal of ["lose", "gain"]) for (const diet of ["any", "pescatarian"]) for (const each of [false, true]) {
      const n = planOf(body, { goal, diet }); n.setEachDay(each);
      expect(over(n), JSON.stringify({ body, goal, diet, each })).toEqual([]);
      expect(n.overWeek).toEqual([]);
    }
  });
  test("a dish the user picked stays, and the plan says it is too much every day", () => {
    const n = planOf(BODIES[0]);
    n.setDish(1, "Salmon rice bowl");
    expect(names(n)[1]).toBe("Salmon rice bowl");
    expect(n.overWeek).toEqual(["oily"]);
    n.setEachDay(true);
    expect(names(n)[1]).toBe("Salmon rice bowl");
    expect(n.overWeek).toEqual([]);
    expect(over(n)).toEqual([]);
  });
  test("a day gives way when an earlier one takes what the week had left", () => {
    const n = planOf(BODIES[0]); n.setEachDay(true); n.weekMenus;
    for (const day of [0, 1]) { n.showDay(day); n.setDish(1, "Salmon, potatoes & greens"); }
    n.showDay(6); n.menu;
    const oily = app.weekGrams(n.weekMenus.slice(2).flatMap(m => m.plates.flatMap(p => p.foods))).oily;
    expect(eaten(n).oily - oily).toBeGreaterThan(0);
    expect(over(n)).toEqual([]);
  });
});

describe("sport besides the planned workouts", () => {
  test("adds its hours to the burn and to the floor, once, and changes no protein", () => {
    const n = planOf(BODIES[3]), burn = n.burn, floor = n.floor, protein = n.protein;
    n.setSport(4);
    expect(n.sportKcal).toBe(Math.round(n.weightKg * 4 * app.SPORT.kcalPerKgHour / 7));
    expect(Math.abs(n.burn - burn - n.sportKcal)).toBeLessThanOrEqual(50);
    expect(n.floor).toBeGreaterThan(floor);
    expect(n.protein).toBe(protein);
    n.setSport(0); expect(n.burn).toBe(burn);
  });
  test("is held to its range, kept, and goes back to the estimate as an activity does", () => {
    const n = planOf(BODIES[3]);
    n.setSport(-3); expect(n.sportHours).toBe(0);
    n.setSport(99); expect(n.sportHours).toBe(app.SPORT.most);
    n.setBurn(2500); n.setSport(5); expect(n.burnIsEstimate).toBe(true);
    const back = planOf(BODIES[3]); back.restore(JSON.parse(JSON.stringify(n.snapshot()))); expect(back.sportHours).toBe(5);
    for (const bad of ["4", null, NaN, undefined]) { back.restore({ sportHours: bad }); expect(back.sportHours).toBe(5); }
    back.restore({ sportHours: 400 }); expect(back.sportHours).toBe(app.SPORT.most);
  });
});

describe("what is left to leave out", () => {
  test("only what the diet style still allows is offered", () => {
    expect(app.leaveOutFor("any")).toEqual(Object.keys(app.LEAVE_OUT));
    expect(app.leaveOutFor("pescatarian")).toEqual(["fish", "shellfish", "milk", "eggs", "gluten", "soy", "nuts", "sesame"]);
    expect(app.leaveOutFor("vegetarian")).toEqual(["milk", "eggs", "gluten", "soy", "nuts", "sesame"]);
    expect(app.leaveOutFor("vegan")).toEqual(["gluten", "soy", "nuts", "sesame"]);
    for (const [k, d] of Object.entries(app.DIETS)) expect(!!d.without, k).toBe(k !== "any");
  });
});
