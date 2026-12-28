/* The planner's kept plans (WeeklyRoutine.weekPlan): nothing is worked out
   twice for the same answers, and what is worked out ahead of a stage
   changes nothing of the user's. */
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp();
const json = x => JSON.parse(JSON.stringify(x));

function counted({ answered = false } = {}) {
  const r = new app.WeeklyRoutine(), compute = r.computeWeekPlan;
  r.selection.applyProgram(app.PROGRAMS[0]);
  r.nutrition.answered = answered;
  r.worked = 0;
  r.computeWeekPlan = function () { this.worked++; return compute.call(this); };
  return r;
}
const plan = r => r.weekPlan(r.experience || app.DEFAULT_EXPERIENCE);

describe("a week plan worked out ahead", () => {
  test("is the one asked for next, as it stands and once Nutrition is answered", () => {
    const r = counted(), before = json(r.snapshot());
    expect([r.planAhead(), r.planAhead(), r.planAhead()]).toEqual([true, true, false]);
    expect(r.nutrition.answered).toBe(false);
    expect(json(r.snapshot())).toEqual(before);
    expect(r.worked).toBe(2);
    for (const answered of [false, true]) {
      r.nutrition.answered = answered;
      expect(json(plan(r))).toEqual(json(plan(counted({ answered }))));
    }
    expect(r.worked).toBe(2);
  });

  test("leaves the answer as it was when the planner fails", () => {
    const r = counted();
    r.computeWeekPlan = () => { throw new Error("no"); };
    expect(() => r.planAhead()).toThrow("no");
    expect(r.nutrition.answered).toBe(false);
  });
});

describe("plans already worked out", () => {
  test("come back when an answer is changed back, and a change is never missed", () => {
    const r = counted({ answered: true }), first = plan(r);
    r.sessionsPerWeek = r.sessionsPerWeek === 3 ? 4 : 3;
    expect(plan(r)).not.toBe(first);
    r.sessionsPerWeek = r.sessionsPerWeek === 3 ? 4 : 3;
    expect(plan(r)).toBe(first);
    expect(r.worked).toBe(2);
  });

  test("are kept a few at a time", () => {
    const r = counted({ answered: true });
    for (let bed = 20; bed < 32; bed++) { r.bedHour = bed; plan(r); }
    expect(r.plans.size).toBeLessThanOrEqual(app.PLANS_KEPT);
  });

  test("are looked up once while a frame is drawn, and afresh after it", () => {
    const r = counted({ answered: true });
    r.whileStill(() => { plan(r); const key = r.planKey; r.planKey = () => { throw new Error("asked again"); }; plan(r); r.planKey = key; });
    const first = plan(r);
    r.sessionMinutes = r.sessionMinutes === 60 ? 90 : 60;
    expect(plan(r)).not.toBe(first);
    expect(() => r.whileStill(() => { throw new Error("no"); })).toThrow("no");
    expect(r.held).toBe(null);
  });
});
