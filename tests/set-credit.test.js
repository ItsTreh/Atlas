/* Set credit (set-credit.js): the catalogue's steps, and exercise-specific
   values where growth was measured. The planner counts every set with it. */
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp();
const MUSCLE_IDS = app.MUSCLES.map(m => m.id);
/** The exercise's step in the catalogue: full, half, a little or none. */
const flat = (ex, id) => ex.primary.includes(id) ? 1 : ex.secondary.includes(id) ? app.WORKOUT.secondaryCredit
  : ex.minor.includes(id) ? app.WORKOUT.minorCredit : 0;
const byMovement = m => app.EXERCISES.filter(e => e.movement === m);
const exercise = name => app.EXERCISE_BY_NAME.get(name);

describe("the table", () => {
  test("loads with no data errors", () => {
    expect(app.errors).toEqual([]);
  });

  test("every row is on the scale, cites findings that exist, and says why a zero is zero", () => {
    for (const row of app.SET_CREDIT) {
      const name = row.exercises.join("/") + " → " + (row.muscle || row.region);
      expect(row.basedOn.length, name).toBeGreaterThan(0);
      for (const id of row.basedOn) expect(app.EVIDENCE_BY_ID.has(id), name).toBe(true);
      if (row.region) { expect(app.CREDIT_STEPS, name).toContain(row.estimate); continue; }
      expect(app.CREDIT_STEPS, name).toContain(row.credit);
      if (row.credit === 0) expect(["measured", "unassigned"], name).toContain(row.zero);
      else expect(row.zero, name).toBeUndefined();
    }
  });

  test("the planner table entry cites exactly the findings the rows use", () => {
    const used = new Set(app.SET_CREDIT.flatMap(r => r.basedOn));
    expect(new Set(app.PLANNER_TABLES.setCredit.basedOn)).toEqual(used);
    expect(app.PLANNER_TABLES.setCredit.origin).not.toBe("evidence");   // the scale is ATLAS's choice
  });
});

describe("against the catalogue", () => {
  test("every exercise gives every muscle one credit on the scale, and none it doesn't list", () => {
    const steps = new Set([...app.CREDIT_STEPS, app.WORKOUT.secondaryCredit, app.WORKOUT.minorCredit]);
    const out = [];
    for (const ex of app.EXERCISES)
      for (const id of MUSCLE_IDS) {
        const { credit } = app.setCredit(ex, id);
        if (!steps.has(credit)) out.push(ex.name + ": " + id + " " + credit + " is off the scale");
        if (credit > 0 && !ex.trainsPrimarily(id) && !ex.assists(id)) out.push(ex.name + ": " + id + " is not listed");
      }
    expect(out).toEqual([]);
  });

  /* Every pair whose measured credit differs from its step in the catalogue. */
  test("only these credits differ from the catalogue's step", () => {
    const changed = [];
    for (const ex of app.EXERCISES)
      for (const id of MUSCLE_IDS) {
        const now = flat(ex, id), next = app.setCredit(ex, id).credit;
        if (now !== next) changed.push(ex.name + ": " + id + " " + now + " → " + next);
      }
    expect(changed).toEqual([
      "Seated Calf Raise: calves 1 → 0.25"
    ]);
  });

  test("a pair with no row keeps its step and says so", () => {
    expect(app.setCredit(exercise("Pec Deck"), "chest")).toMatchObject({ credit: 1, tier: null, row: null });
    // lunges were not measured
    expect(app.setCredit(exercise("Walking Lunge"), "adductors")).toMatchObject({ credit: app.WORKOUT.minorCredit, row: null });
    expect(app.setCredit(exercise("Leg Press Calf Raise"), "quads")).toMatchObject({ credit: 0, row: null });
  });

  /* One rule per movement (docs/exercise-research.md, sections 3 and 7). */
  test("exercises of one movement help the same muscles", () => {
    const pressing = [...byMovement("flat-press"), ...byMovement("incline-press"), ...byMovement("dip")];
    for (const ex of pressing) {
      expect(flat(ex, "triceps"), ex.name).toBe(app.WORKOUT.secondaryCredit);
      // only the front of the shoulder, so a little of the whole
      expect(flat(ex, "shoulders"), ex.name).toBe(app.WORKOUT.minorCredit);
    }
    for (const ex of byMovement("row")) expect(flat(ex, "traps"), ex.name).toBe(app.WORKOUT.secondaryCredit);
    for (const ex of [...byMovement("row"), ...byMovement("wide-row"), ...byMovement("vertical-pull")]) {
      expect(flat(ex, "biceps"), ex.name).toBe(app.WORKOUT.secondaryCredit);
      expect(flat(ex, "triceps"), ex.name).toBe(0);
    }
    for (const ex of [...byMovement("squat"), ...byMovement("leg-press"), ...byMovement("lunge")]) {
      expect(flat(ex, "glutes"), ex.name).toBe(1);
      expect(app.setCredit(ex, "hamstrings").credit, ex.name).toBe(0);
    }
    for (const ex of byMovement("hip-thrust")) expect(flat(ex, "hamstrings"), ex.name).toBe(0);
    for (const ex of byMovement("hinge")) expect(flat(ex, "hamstrings"), ex.name).toBe(1);
  });

  /* The user's rule, 2026-10-30: a row applies to the exercise that was
     measured. Variants of a measured movement keep their step. */
  test.each([
    ["Hack Squat", "glutes"], ["Goblet Squat", "glutes"], ["Barbell Front Squat", "glutes"],
    ["Low-Bar Squat", "glutes"], ["Low-Bar Squat", "hamstrings"],
    ["45-Degree Leg Press", "glutes"],                        // the trial used a seated leg press
    ["Machine Hip Thrust", "hamstrings"], ["Single-Leg Dumbbell Hip Thrust", "hamstrings"],
    ["Incline Bench Press", "triceps"], ["Leg Press Calf Raise", "calves"]
  ])("%s → %s was not measured and keeps its step", (name, id) => {
    const ex = exercise(name);
    expect(app.setCredit(ex, id)).toMatchObject({ credit: flat(ex, id), row: null });
  });

  test("measured pairs carry their tier; ATLAS's choices on the value say so", () => {
    expect(app.setCredit(exercise("Bench Press"), "triceps")).toMatchObject({ credit: 0.5, tier: "B" });
    expect(app.setCredit(exercise("Seated Calf Raise"), "calves")).toMatchObject({ credit: 0.25, tier: "B+D" });
    expect(app.setCredit(exercise("Lat Pulldown"), "biceps")).toMatchObject({ credit: 0.5, tier: "B+D" });
    // held at 0.5 until the trial was read further; a full set since 2026-12-24
    expect(app.setCredit(exercise("45-Degree Back Extension"), "hamstrings")).toMatchObject({ credit: 1, tier: "B" });
  });
});

/* The user's decisions, 2026-10-29 and 2026-10-30. The adductor magnus
   selects Hamstrings (unchanged). Its back squat stimulus is kept at the
   magnus and credited to no group until the app can hold sub-regions;
   Adductors takes the flat default in every squat, since squats do work the
   adductors (the Smith machine squat lists them too). */
describe("the adductor magnus", () => {
  test("still selects Hamstrings", () => {
    expect(app.ANATOMY_REGIONS["adductor-magnus"]).toBe("hamstrings");
  });

  test("its back squat stimulus is kept at the magnus, for no group", () => {
    const kept = app.SET_CREDIT.filter(r => r.region === "adductor-magnus");
    expect(kept.map(r => [r.exercises, r.estimate])).toEqual([[["Barbell Back Squat"], 1]]);
    for (const r of app.SET_CREDIT.filter(r => r.region)) expect(app.ANATOMY_REGIONS[r.region]).toBeTruthy();
  });

  test.each(byMovement("squat").map(e => [e.name]))(
    "%s credits Adductors the flat default", name => {
      expect(app.setCredit(exercise(name), "adductors")).toMatchObject({ credit: app.WORKOUT.secondaryCredit, row: null });
    });

  test("the true hamstrings get 0 from the back squat: measured, not unassigned", () => {
    expect(app.setCredit(exercise("Barbell Back Squat"), "hamstrings").row.zero).toBe("measured");   // Kubo
  });
});

describe("the planner", () => {
  test("counts every set at its credit: full, half, a little, or as measured", () => {
    const of = (name, muscleId) => new app.Workout([], [{ exercise: exercise(name), muscleId, sets: 4 }]);
    const squat = of("Barbell Back Squat", "quads");
    expect([squat.directSets("glutes"), squat.assistedSets("adductors"), squat.assistedSets("lower-back"),
            squat.directSets("hamstrings") + squat.assistedSets("hamstrings")]).toEqual([4, 2, 1, 0]);
    expect(of("Seated Calf Raise", "calves").directSets("calves")).toBe(1);
  });
});
