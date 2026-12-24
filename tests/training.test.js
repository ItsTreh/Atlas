/* Workouts: selected muscles become practical, well-chosen, non-redundant sessions. */
import { describe, expect, test } from "vitest";
import { loadApp, generatedWeek } from "./load-app.js";

const app = loadApp();
const PROGRAMS = ["full-body", "upper", "lower", "push", "pull", "legs",
                  "chest-triceps", "back-biceps", "shoulders-arms"];

describe.each(PROGRAMS)("%s", program => {
  const cases = [[2, 45], [3, 60], [5, 90]];

  test.each(cases)("%i sessions of %i min: exercises fit the session", (sessions, minutes) => {
    const { routine } = generatedWeek(app, { program, sessions, minutes });
    expect(routine.sessions.length).toBeGreaterThan(0);

    for (const s of routine.sessions) {
      const muscles = s.block.muscles.map(m => m.id);
      const movements = s.workout.entries.map(e => e.exercise.movement);

      // every exercise is there for one of the session's muscles, and trains it
      for (const e of s.workout.entries) {
        expect(muscles).toContain(e.muscleId);
        expect(e.exercise.trainsPrimarily(e.muscleId)).toBe(true);
      }
      // never the same movement twice, never the same exercise twice
      expect(new Set(movements).size).toBe(movements.length);
      // the plan fits the session the user asked for
      expect(s.workout.minutes).toBeLessThanOrEqual(minutes);
    }
  });
});

describe("priorities", () => {
  test("the starting exercise comes first", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 2 });
    const chestDay = routine.sessions.find(s => s.block.muscles.some(m => m.id === "chest"));
    const chest = chestDay.workout.entriesFor("chest");
    expect(chest[0].exercise.name).toBe("Machine Chest Press");
  });

  test("not every exercise for a muscle is used", () => {
    const { routine } = generatedWeek(app, { program: "chest-triceps", sessions: 2 });
    const chestSlots = routine.sessions.flatMap(s => s.workout.entriesFor("chest"));
    expect(chestSlots.length).toBeLessThan(app.exercisesFor("chest").length);
  });

  test("the week rotates between equal alternatives", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 2 });
    const names = s => s.workout.entries.map(e => e.exercise.name).join();
    expect(names(routine.sessions[0])).not.toBe(names(routine.sessions[1]));
  });

  test("assisting work lowers what small muscles need directly", () => {
    // The chest day's presses count toward the triceps, whichever day they are on.
    const { routine } = generatedWeek(app, { program: "chest-triceps", sessions: 2 });
    const chestDay = routine.sessions.find(s => s.workout.entriesFor("chest").length);
    expect(chestDay.workout.assistedSets("triceps")).toBeGreaterThan(0);
  });
});

describe("every part of a muscle (MUSCLE_PARTS)", () => {
  const names = r => r.sessions.flatMap(s => s.workout.entries.map(e => e.exercise));
  const trained = (r, id) => app.MUSCLE_PARTS[id].filter(p => names(r).some(e =>
    e.trainsPrimarily(id) && p.movements.includes(e.movement))).map(p => p.part);

  test("a week with room trains all of them", () => {
    for (const [program, id, parts] of [
      ["push", "shoulders", ["side", "rear"]], ["shoulders-arms", "shoulders", ["side", "rear", "front"]],
      ["legs", "quads", ["outer muscles", "rectus femoris"]], ["legs", "hamstrings", ["knee", "hip"]],
      ["shoulders-arms", "forearms", ["inside", "outside"]], ["pull", "traps", ["upper", "middle and lower"]]])
      for (const sessions of [3, 4, 5]) {
        const { routine } = generatedWeek(app, { program, sessions, minutes: 75 });
        expect(trained(routine, id), program + " " + id + " " + sessions).toEqual(expect.arrayContaining(parts));
      }
  });

  test("quads with room for one exercise get a press or squat, not only a leg extension", () => {
    for (const program of ["lower", "legs", "full-body"]) for (const sessions of [2, 3, 4]) {
      const { routine } = generatedWeek(app, { program, sessions, minutes: 45 });
      const got = trained(routine, "quads");
      // Unless the glutes, which every press and squat also trains, have had their week's sets.
      const glutes = routine.weeklyVolume().rows.find(x => x.muscle.id === "glutes").sets;
      if (got.length && glutes < routine.plannedWeeklySets().get("glutes"))
        expect(got, program + " " + sessions).toContain("outer muscles");
    }
  });

  test("the chest's presses are the front of the shoulder: no overhead press goes before the side and rear", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 2, minutes: 60 });
    expect(names(routine).some(e => e.movement === "overhead-press")).toBe(false);
  });
});

describe("a session already in the week", () => {
  test("its sets are counted once when an exercise is added to it", () => {
    const { routine } = generatedWeek(app, { program: "upper", sessions: 3, minutes: 60 });
    const builder = new app.WorkoutBuilder(routine.sessions, 60, routine.plannedWeeklySets());
    builder.build();
    for (const s of builder.sessions) for (const id of builder.targets.keys())
      expect(builder.creditSoFar(id, s.workout)).toBeCloseTo(builder.weekCredit(id), 6);
  });
});

describe("what the plan never picks by itself", () => {
  test("an exercise tested and found to do little stays a swap", () => {
    for (const program of PROGRAMS) for (const sessions of [2, 4, 6]) {
      const { routine } = generatedWeek(app, { program, sessions, minutes: 90 });
      for (const s of routine.sessions) for (const e of s.workout.entries)
        expect(app.choiceStep(e.exercise, e.muscleId), e.exercise.name).toBeLessThan(app.CHOICE_STEPS.swapOnly);
    }
  });
});

describe("exercises with sets of their own length", () => {
  test("a side plank is counted in seconds", () => {
    const w = new app.Workout([], []);
    w.add("obliques", app.EXERCISE_BY_NAME.get("Side Plank"));
    w.add("obliques", app.EXERCISE_BY_NAME.get("Cable Woodchop"));
    expect(w.entries.map(e => e.reps)).toEqual(["20–40 s", "10–15"]);
  });

  test("a bodyweight squat takes more repetitions than a loaded one", () => {
    const w = new app.Workout([], []);
    w.add("quads", app.EXERCISE_BY_NAME.get("Bodyweight Squat"));
    w.add("glutes", app.EXERCISE_BY_NAME.get("45-Degree Leg Press"));
    expect(w.entries.map(e => e.reps)).toEqual(["15–30", "6–10"]);
  });
});

describe("muscles with no exercises", () => {
  test("never get a session of their own while anything else is selected", () => {
    for (const program of ["pull", "legs", "full-body", "lower"]) {
      const { routine } = generatedWeek(app, { program, sessions: 5 });
      for (const s of routine.sessions) expect(s.workout.entries.length).toBeGreaterThan(0);
    }
  });

  test("still ride along in a related session", () => {
    const { routine } = generatedWeek(app, { program: "pull", sessions: 3 });
    const planned = new Set(routine.sessions.flatMap(s => s.block.muscles.map(m => m.id)));
    expect(planned.has("traps")).toBe(true);
    expect(planned.has("forearms")).toBe(true);
  });
});

describe("user control", () => {
  test("replace, remove, add and restore", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 2 });
    const w = routine.sessions.find(s => s.block.muscles.some(m => m.id === "chest")).workout;
    const original = w.entries.map(e => e.exercise.name);

    // Adding a second flat press is allowed, but flagged against the first.
    const bench = app.EXERCISE_BY_NAME.get("Bench Press");
    w.add("chest", bench);
    expect(w.clashWith(bench).exercise.name).toBe("Machine Chest Press");

    const dips = app.EXERCISE_BY_NAME.get("Dips");
    w.replace(w.entries[0], dips);
    expect(w.entries[0].exercise).toBe(dips);
    expect(w.entries[0].manual).toBe(true);
    expect(w.edited).toBe(true);

    w.remove(w.entries[1]);
    expect(w.entries.length).toBe(original.length);   // one added, one removed

    w.restore();
    expect(w.entries.map(e => e.exercise.name)).toEqual(original);
    expect(w.edited).toBe(false);
  });
});

describe("weekly target", () => {
  const muscle = id => app.MUSCLE_BY_ID.get(id);
  const levels = app.EXPERIENCE_LEVELS.map(e => e.id);

  test("an unknown priority has no target", () => {
    expect(app.weeklyTarget(muscle("chest"), "expert")).toBeNull();
  });

  test("always a whole number between its priority's floor and the ceiling", () => {
    for (const m of app.MUSCLES) for (const p of app.PRIORITY_LEVELS) {
      const t = app.weeklyTarget(m, p);
      expect(Number.isInteger(t), m.id).toBe(true);
      expect(t).toBeGreaterThanOrEqual(app.weeklyFloor(m, p));
      expect(t).toBeLessThanOrEqual(app.weeklyCeiling(m));
    }
  });

  test("focus is above normal, and normal above maintain, for every muscle", () => {
    for (const m of app.MUSCLES) {
      const t = p => app.weeklyTarget(m, p);
      expect(t("focus"), m.id).toBeGreaterThan(t("normal"));
      expect(t("normal"), m.id).toBeGreaterThan(t("maintain"));
    }
  });

  test("the main scale is Maintain 4, Normal 10, Focus 14 with a ceiling of 18", () => {
    const chest = muscle("chest");
    expect(["maintain", "normal", "focus"].map(p => app.weeklyTarget(chest, p))).toEqual([4, 10, 14]);
    expect(app.weeklyCeiling(chest)).toBe(18);
  });

  test("every muscle shares that scale but the lower back, which keeps a smaller one", () => {
    for (const m of app.MUSCLES.filter(m => m.id !== "lower-back"))
      expect(["maintain", "normal", "focus"].map(p => app.weeklyTarget(m, p)), m.id).toEqual([4, 10, 14]);
    const back = muscle("lower-back");
    expect(["maintain", "normal", "focus"].map(p => app.weeklyTarget(back, p))).toEqual([2, 4, 6]);
    expect(app.weeklyCeiling(back)).toBe(6);
  });

  describe("Maintain from 60 on", () => {
    const held = (age, days = 4, minutes = 60) => {
      app.bodyMeasure.set("age", age);
      try {
        const r = new app.WeeklyRoutine();
        for (const id of ["chest", "quads", "lats", "lower-back"]) { r.selection.set(id, true); r.selection.setPriority(id, "maintain"); }
        r.selection.set("biceps", true);
        Object.assign(r, { experience: "beginner", sessionsPerWeek: days, sessionMinutes: minutes });
        r.generate();
        return { key: r.inputsKey(), targets: r.plannedWeeklySets(), rows: new Map(r.weeklyVolume().rows.map(x => [x.muscle.id, x])) };
      } finally { app.bodyMeasure.set("age", null); }
    };

    test("the plan aims higher from 60, and only then", () => {
      for (const age of [null, 14, 59]) expect(held(age).targets.get("chest"), String(age)).toBe(4);
      for (const age of [60, 99]) {
        expect(held(age).targets.get("chest"), String(age)).toBe(6);
        expect(held(age).targets.get("lower-back"), String(age)).toBe(4);
      }
    });

    test("it is spread over two days when the week has them", () => {
      for (const id of ["chest", "quads", "lats"]) {
        expect(held(60).rows.get(id).times, id).toBeGreaterThanOrEqual(2);
        expect(held(60).rows.get(id).sets, id).toBeGreaterThanOrEqual(held(60).rows.get(id).need);
      }
      expect(held(60, 1).rows.get("chest").times).toBe(1);
    });

    test("other priorities and Targets' own numbers stay as they were", () => {
      expect(held(70).targets.get("biceps")).toBe(held(null).targets.get("biceps"));
      expect(app.weeklyTarget(muscle("chest"), "maintain")).toBe(4);
    });

    test("passing 60 makes a built week out of date", () => {
      expect(held(60).key).not.toBe(held(59).key);
      expect(held(61).key).toBe(held(60).key);
    });
  });

  test("experience does not change the targets", () => {
    const fits = levels.map(e => {
      const r = new app.WeeklyRoutine();
      r.selection.toggle("chest"); r.selection.toggle("quads");
      r.selection.setPriority("chest", "focus");
      Object.assign(r, { experience: e, sessionsPerWeek: 4, sessionMinutes: 90 });
      return [...r.weekFit().targets];
    });
    for (const f of fits) expect(f).toEqual(fits[0]);
  });

  test("the routine keeps experience, restores it, and drops an unknown one", () => {
    const r = new app.WeeklyRoutine();
    expect(r.weekFit()).toBeNull();
    r.selection.toggle("chest");
    r.experience = "intermediate";
    r.selection.setPriority("chest", "focus");
    expect(r.weekFit().targets.get("chest")).toBe(app.weeklyTarget(muscle("chest"), "focus"));
    const other = new app.WeeklyRoutine();
    other.restore(r.snapshot());
    expect(other.experience).toBe("intermediate");
    other.restore({ ...r.snapshot(), experience: "guru" });
    expect(other.experience).toBeNull();
  });
});

describe("fitting the weekly targets to the time", () => {
  const ids = ["chest", "quads", "triceps"];
  const muscles = ids.map(id => app.MUSCLE_BY_ID.get(id));
  const raw = level => new Map(muscles.map(m => [m.id, app.weeklyTarget(m, level)]));
  const pri = level => new Map(ids.map(id => [id, level]));
  const sets = map => [...map.values()].reduce((t, n) => t + n, 0);

  test("a roomy week changes nothing", () => {
    const fit = app.fitToTime(raw("normal"), muscles, pri("normal"), 5, 90);
    expect(fit.fits).toBe(true);
    expect(fit.trimmed).toEqual([]);
    expect([...fit.targets]).toEqual([...raw("normal")]);
  });

  test("a short week lowers sets but never below a muscle's floor", () => {
    // 3 x 65 holds the Focus floors (12 each) but not the targets (14 each).
    const fit = app.fitToTime(raw("focus"), muscles, pri("focus"), 3, 65);
    expect(fit.meetsMinimums).toBe(true);
    for (const m of muscles) expect(fit.targets.get(m.id)).toBeGreaterThanOrEqual(app.weeklyFloor(m, "focus"));
    expect(sets(fit.targets)).toBeLessThan(sets(raw("focus")));
    expect(fit.trimmed.length).toBeGreaterThan(0);
  });

  test("when it does not all fit, normal muscles are lowered before focus ones", () => {
    const targets = new Map([["chest", 16], ["quads", 16], ["triceps", 12]]);
    const priorities = new Map([["chest", "focus"], ["quads", "normal"], ["triceps", "normal"]]);
    // Room for about 35 sets: 44 requested, so 9 must go, all of it from the normal muscles.
    const room = 35 * app.ESTIMATE.minutesPerSet, sessions = 1, len = Math.ceil(room) + app.ESTIMATE.warmupMinutes;
    const fit = app.fitToTime(targets, muscles, priorities, sessions, len);
    expect(fit.targets.get("chest")).toBe(16);
    expect(fit.fits).toBe(true);
    expect(fit.targets.get("quads")).toBeLessThan(16);
  });

  test("with an impossible week it says so and stops at the Maintain floor", () => {
    const fit = app.fitToTime(raw("normal"), muscles, pri("normal"), 1, 45);
    // Too short even for the floors: sets go below them (never below the
    // Maintain floor) so every muscle is still trained, and it says so.
    expect(fit.meetsMinimums).toBe(false);
    for (const m of muscles) expect(fit.targets.get(m.id)).toBeGreaterThanOrEqual(app.weeklyFloor(m, "maintain"));
    // Timed with the planner's one time model (estimate.js), over the one session.
    const minutes = [...fit.targets.values()].reduce((t, n) => t + app.muscleWeekMinutes(n, 1), 0);
    expect(fit.neededMinutes).toBeCloseTo(minutes, 5);
  });

  describe("Maintain is trimmed last and never below its floor", () => {
    // Chest on Maintain, quads on Normal, lats on Focus, in one session whose
    // length is worked out from the planner's own time model.
    const trio = ["chest", "quads", "lats"].map(id => app.MUSCLE_BY_ID.get(id));
    const levels = new Map([["chest", "maintain"], ["quads", "normal"], ["lats", "focus"]]);
    const asked = new Map(trio.map(m => [m.id, app.weeklyTarget(m, levels.get(m.id))]));
    const lengthFor = sets => Math.ceil(Object.entries(sets)
      .reduce((t, [, n]) => t + app.muscleWeekMinutes(n, 1), 0)) + app.ESTIMATE.warmupMinutes;
    const fit = len => app.fitToTime(asked, trio, levels, 1, len);

    test("Normal goes below its floor before Maintain loses a set", () => {
      const f = fit(lengthFor({ chest: 4, quads: 3, lats: 12 }));
      expect(f.targets.get("chest")).toBe(4);
      expect(f.targets.get("lats")).toBe(12);
      expect(f.targets.get("quads")).toBeLessThan(app.weeklyFloor(trio[1], "normal"));
      expect(f.belowMinimum).toEqual(["quads"]);
    });

    test("however short the week, no muscle goes below the Maintain floor", () => {
      for (const len of [15, 30, 45, lengthFor({ chest: 3, quads: 3, lats: 3 })]) {
        const f = fit(len);
        for (const m of trio) expect(f.targets.get(m.id), m.id + " at " + len).toBeGreaterThanOrEqual(app.weeklyFloor(m, "maintain"));
      }
    });

    test("every muscle on Maintain, all sixteen in one short session: each keeps its floor", () => {
      const all = app.MUSCLES;
      const pri = new Map(all.map(m => [m.id, "maintain"]));
      const f = app.fitToTime(new Map(all.map(m => [m.id, app.weeklyTarget(m, "maintain")])), all, pri, 1, 45);
      expect(f.fits).toBe(false);
      for (const m of all) expect(f.targets.get(m.id), m.id).toBeGreaterThanOrEqual(app.weeklyFloor(m, "maintain"));
    });
  });

  test("it names a fix that makes the requested targets fit", () => {
    const fit = app.fitToTime(raw("focus"), muscles, pri("focus"), 2, 45);
    if (fit.fixes.extraDay) {
      const more = app.fitToTime(raw("focus"), muscles, pri("focus"), fit.fixes.extraDay, 45);
      expect(more.trimmed).toEqual([]);
    }
    if (fit.fixes.sessionMinutes) {
      const longer = app.fitToTime(raw("focus"), muscles, pri("focus"), 2, fit.fixes.sessionMinutes);
      expect(longer.trimmed).toEqual([]);
    }
  });

  test("the routine reports it and uses the fitted targets", () => {
    const r = new app.WeeklyRoutine();
    for (const id of ids) r.selection.toggle(id);
    expect(r.weekFit()).toBeNull();
    r.experience = "advanced"; r.sessionsPerWeek = 1; r.sessionMinutes = 45;
    for (const id of ids) r.selection.setPriority(id, "focus");
    const fit = r.weekFit();
    expect(fit.capacityMinutes).toBe(35);
    expect([...r.weekFit().targets]).toEqual([...fit.targets]);
  });
});

describe("found in the 2026-10-22 sweep", () => {
  const plan = ({ program, ids = [], days, minutes, experience = null, split = "auto", priorities = {} }) => {
    const r = new app.WeeklyRoutine();
    if (program) r.selection.applyProgram(app.PROGRAM_BY_ID.get(program));
    for (const id of ids) r.selection.set(id, true);
    for (const [id, level] of Object.entries(priorities)) r.selection.setPriority(id, level);
    Object.assign(r, { sessionsPerWeek: days, sessionMinutes: minutes, experience, split });
    r.generate();
    return r;
  };
  const sets = (r, id) => r.weeklyVolume().rows.find(x => x.muscle.id === id).sets;

  test("a muscle whose assisting credit can't land on its target ends at or above its floor, not below", () => {
    // Shoulders: 5.5 -> add a set -> 6.5 -> shedding one went back to 5.5, and so on.
    // Push over 2 x 75 still lands the shoulders on a half set (3.5 assisting).
    const r = plan({ program: "push", days: 2, minutes: 75 });
    const shoulders = app.MUSCLE_BY_ID.get("shoulders");
    expect(r.weeklyVolume().short).toEqual([]);
    expect(sets(r, "shoulders")).toBeGreaterThanOrEqual(
      app.targetFloor(shoulders, r.plannedWeeklySets().get("shoulders"), "normal"));
  });

  test("Focus never gives a one-movement muscle less than Normal", () => {
    const normal = plan({ program: "pull", days: 5, minutes: 90, experience: "intermediate" });
    const focus = plan({ program: "pull", days: 5, minutes: 90, experience: "intermediate", priorities: { traps: "focus" } });
    expect(sets(focus, "traps")).toBeGreaterThanOrEqual(sets(normal, "traps"));
    const alone = plan({ ids: ["traps"], days: 3, minutes: 60, experience: "advanced", priorities: { traps: "focus" } });
    // Four sets a day at most, so 3 days hold 12 of the 13 planned: within the agreed margin.
    const planned = alone.plannedWeeklySets().get("traps");
    expect(sets(alone, "traps")).toBeGreaterThanOrEqual(planned - app.TARGET_MATCH.under);
    expect(sets(alone, "traps")).toBeLessThanOrEqual(planned);
  });

  test("a day of a chosen split books the hours its workout takes", () => {
    for (const split of ["upper-lower", "push-pull-legs", "full-body"])
      for (const minutes of [75, 90]) {
        const r = plan({ program: "push", days: 1, minutes, split, experience: "intermediate" });
        for (const s of r.sessions) expect(s.workout.minutes).toBeLessThanOrEqual(s.durationHours * 60);
      }
  });

  test("exercises the user took out are theirs, not a lack of time", () => {
    const r = plan({ program: "push", days: 2, minutes: 60 });
    const s = r.sessions.find(x => x.workout.entriesFor("chest").length);
    for (const e of s.workout.entriesFor("chest")) s.workout.remove(e);
    const v = r.weeklyVolume();
    expect(v.removed.map(m => m.id)).toEqual(["chest"]);
    expect(v.noTime).toEqual([]);
  });
});

describe("weekly volume: direct and assisting sets", () => {
  test.each(PROGRAMS)("%s: each row splits its sets into direct and assisting", program => {
    const { routine } = generatedWeek(app, { program, sessions: 4, minutes: 60 });
    const sum = (id, f) => routine.sessions.reduce((t, s) => t + (s.workout ? f(s.workout, id) : 0), 0);
    for (const row of routine.weeklyVolume().rows) {
      const id = row.muscle.id;
      expect(row.direct).toBeCloseTo(sum(id, (w, m) => w.directSets(m)), 9);
      expect(row.assisted).toBeCloseTo(sum(id, (w, m) => w.assistedSets(m)), 9);
      expect(row.direct + row.assisted).toBeCloseTo(row.sets, 9);   // fractional: assisting sets are discounted
    }
  });

  test("a pressing week credits the triceps with assisting sets", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 3, minutes: 60 });
    const triceps = routine.weeklyVolume().rows.find(r => r.muscle.id === "triceps");
    expect(triceps.assisted).toBeGreaterThan(0);
  });
});
