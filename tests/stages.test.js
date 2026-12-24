/* What one stage hands to another (docs/stages-research.md): Nutrition stays
   out of the week until it is answered, no meal lands after bedtime, and
   Focus never gives a muscle less than a lower priority would. */
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp();
const json = x => JSON.parse(JSON.stringify(x));

function routineFor({ program = "full-body", days = 4, minutes = 60, answered = true, priorities = {}, bed = 23 } = {}) {
  const r = new app.WeeklyRoutine();
  r.selection.applyProgram(app.PROGRAM_BY_ID.get(program));
  for (const [id, level] of Object.entries(priorities)) r.selection.setPriority(id, level);
  Object.assign(r, { sessionsPerWeek: days, sessionMinutes: minutes, bedHour: bed });
  r.nutrition.answered = answered;
  return r;
}

describe("Nutrition nobody answered", () => {
  test("puts no meal in the week, and keeps no session off a meal's hour", () => {
    const r = routineFor({ answered: false });
    expect(new app.WeeklyRoutine().nutrition.answered).toBe(false);
    expect(r.generate().meals).toBe(0);
    expect(r.plannedMeals).toEqual([]);
    expect(r.nutrition.inWeek).toBe(false);
    expect(r.mealsKey()).toBe("");
    r.nutrition.setWindow(7, 21);
    const key = r.inputsKey();
    r.nutrition.setWindow(9, 19);
    expect(r.inputsKey()).toBe(key);
  });

  test("answering it, or skipping after all, asks for the week again", () => {
    const r = routineFor({ answered: false }), without = r.inputsKey();
    r.nutrition.answered = true;
    expect(r.inputsKey()).not.toBe(without);
    expect(r.generate().meals).toBe(21);
    r.nutrition.answered = false;
    expect(r.inputsKey()).toBe(without);
  });

  test("a reload keeps the answer; a plan kept from before it was asked stays in its week", () => {
    for (const answered of [true, false]) {
      const back = new app.WeeklyRoutine();
      back.restore(json(routineFor({ answered }).snapshot()));
      expect(back.nutrition.answered).toBe(answered);
    }
    const old = json(routineFor().snapshot());
    delete old.nutrition.answered;
    const back = new app.WeeklyRoutine();
    back.restore(old);
    expect(back.nutrition.answered).toBe(true);
  });
});

describe("meals and bedtime", () => {
  test("no meal is within an hour of bed, whatever Nutrition asked for, and they stay in order", () => {
    for (const bed of app.BED_HOURS) for (const count of [2, 3, 4, 5, 6]) for (const [first, last] of [[6, 22], [8, 20], [12, 22], [17, 22]]) {
      const r = routineFor({ bed }), n = r.nutrition;
      n.setMealCount(count); n.setWindow(first, last);
      const h = n.hours;
      expect(Math.max(...h), bed + " " + count).toBeLessThanOrEqual(Math.min(app.LAST_HOUR, bed - 1));
      for (let i = 1; i < h.length; i++) expect(h[i]).toBeGreaterThan(h[i - 1]);
      expect(h[0]).toBeGreaterThanOrEqual(app.FIRST_HOUR);
      expect(n.mealHours).toEqual(n.meals.map(m => m.hour));
    }
  });

  test("nor on the calendar, on a day a session moves a meal", () => {
    for (const bed of [21, 22]) for (const win of ["morning", "midday", "evening", "any"]) for (const minutes of [60, 90]) {
      const r = routineFor({ bed, minutes, days: 5 });
      r.preferredWindow = win; r.nutrition.setMealCount(5); r.nutrition.setWindow(8, 22);
      r.generate();
      expect(r.plannedMeals.length).toBeGreaterThan(0);
      for (const m of r.plannedMeals) expect(m.hour, win + " " + bed).toBeLessThan(bed);
    }
  });

  test("a later bedtime gives the hours asked for back", () => {
    const r = routineFor(), n = r.nutrition;
    n.setWindow(8, 22); n.moveMeal(1, 16);
    const asked = n.hours;
    expect(n.heldByBed).toBe(false);
    r.bedHour = 21;
    expect(n.heldByBed).toBe(true);
    expect(n.hours).toEqual([8, 16, 20]);
    expect(n.hourBounds(2)[1]).toBe(20);
    r.bedHour = 24;
    expect(n.hours).toEqual(asked);
  });
});

describe("Focus in a week too short for it", () => {
  const WEEKS = [["full-body", 2, 60], ["full-body", 3, 60], ["upper", 2, 45], ["lower", 2, 45]];
  const built = (program, days, minutes, id, level) => {
    const r = routineFor({ program, days, minutes, priorities: id ? { [id]: level } : {} });
    r.generate();
    return { r, sets: m => r.weeklyVolume().rows.find(x => x.muscle.id === m).sets };
  };

  // Two at once can want the same minutes; each of these used to lose sets to a lower priority.
  test.each([["shoulders", "chest"], ["shoulders", "triceps"], ["glutes", "lats"], ["upper-back", "lats"], ["biceps", "adductors"]])("%s, with %s on Focus too, over 3 days: no fewer sets than on Normal or Maintain", (id, other) => {
    const sets = level => {
      const r = routineFor({ days: 3, priorities: { [other]: "focus", [id]: level } });
      r.generate();
      return r.weeklyVolume().rows.find(x => x.muscle.id === id).sets;
    };
    expect(sets("focus")).toBeGreaterThanOrEqual(Math.max(sets("normal"), sets("maintain")));
  });

  test.each(WEEKS)("%s over %i days of %i min: never fewer sets than on Normal or Maintain, and it says when it adds none", (program, days, minutes) => {
    let stuck = 0;
    const normal = built(program, days, minutes);
    for (const { id } of normal.r.selectedMuscles()) {
      const focus = built(program, days, minutes, id, "focus"), got = focus.sets(id);
      expect(got, id).toBeGreaterThanOrEqual(normal.sets(id));
      expect(got, id).toBeGreaterThanOrEqual(built(program, days, minutes, id, "maintain").sets(id));
      const { fit } = focus.r.weekPlan("beginner"), said = fit.focusStuck.includes(id);
      expect(said, id).toBe(got < app.weeklyFloor(app.MUSCLE_BY_ID.get(id), "focus") && got < normal.sets(id) + 1);
      if (said) { stuck++; expect(fit.belowMinimum).toContain(id); }
    }
    expect(stuck).toBeGreaterThan(0);
  });

  test("a week with room for it is not called stuck", () => {
    const { r } = built("full-body", 5, 60, "chest", "focus");
    expect(r.weekPlan("beginner").fit.focusStuck).toEqual([]);
    expect(r.focusHelp()).toBe(null);
  });

  test("the change offered gives the muscle at least two sets more, when made", () => {
    let offered = 0;
    for (const id of ["chest", "lats", "quads"]) {
      const { r, sets } = built("full-body", 2, 60, id, "focus");
      if (!r.weekPlan("beginner").fit.focusStuck.length) continue;
      const before = r.inputsKey(), help = r.focusHelp();
      expect(r.inputsKey()).toBe(before);
      if (!help) continue;
      offered++;
      expect(built("full-body", help.days || 2, help.minutes || 60, id, "focus").sets(id)).toBeGreaterThanOrEqual(sets(id) + 2);
    }
    expect(offered).toBeGreaterThan(0);
  });
});
