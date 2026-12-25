/* The weekly schedule: availability, recovery, frequency and meals. */
import { describe, expect, test } from "vitest";
import { loadApp, generatedWeek } from "./load-app.js";

const app = loadApp();
const { DayOfWeek, SlotState } = app;

/* A routine whose user answered Nutrition, so its week has meals. */
function newWeek() {
  const r = new app.WeeklyRoutine();
  r.nutrition.answered = true;
  return r;
}

/* Every hour a session covers, as "DAY-hour". */
const sessionHours = routine => routine.sessions.flatMap(s =>
  Array.from({ length: s.durationHours }, (_, i) => s.day + "-" + (s.startHour + i)));

describe("availability", () => {
  test("no session covers a busy hour", () => {
    // Busy 9am–6pm on weekdays, and all of Wednesday.
    const busy = [];
    for (const day of ["MON", "TUE", "THU", "FRI"])
      for (let h = 9; h < 18; h++) busy.push([day, h]);
    for (let h = app.FIRST_HOUR; h <= app.LAST_HOUR; h++) busy.push(["WED", h]);

    for (const program of ["full-body", "push", "legs", "upper"]) {
      const { routine } = generatedWeek(app, { program, sessions: 5, busy });
      for (const key of sessionHours(routine)) {
        const [day, hour] = key.split("-");
        expect(routine.slot(day, Number(hour)).state).toBe(SlotState.WORKOUT);
      }
      expect(routine.sessions.some(s => s.day === "WED")).toBe(false);
      for (const [day, hour] of busy) expect(routine.slot(day, hour).state).toBe(SlotState.BUSY);
    }
  });

  test("a fully blocked week places nothing, and says why", () => {
    const busy = [];
    for (const day of DayOfWeek.values)
      for (let h = app.FIRST_HOUR; h <= app.LAST_HOUR; h++) busy.push([day, h]);
    const { routine, result } = generatedWeek(app, { program: "push", busy });
    expect(routine.sessions.length).toBe(0);
    expect(result.reason).toBe("no-blocks");
  });

  test("nothing selected is reported, not scheduled", () => {
    const { routine, result } = generatedWeek(app, {});
    expect(routine.sessions.length).toBe(0);
    expect(result.reason).toBe("no-muscles");
  });
});

describe("frequency and recovery", () => {
  test.each([1, 2, 3, 4, 5, 6])("never more than %i sessions when %i are asked for", n => {
    const { routine, result } = generatedWeek(app, { program: "full-body", sessions: n });
    expect(routine.sessions.length).toBeLessThanOrEqual(n);
    expect(result.placed).toBe(routine.sessions.length);
    if (routine.sessions.length < n) expect(result.reason).not.toBe("ok");
  });

  test("no muscle is trained again before its recovery days have passed", () => {
    for (const program of ["full-body", "push", "pull", "legs", "upper", "lower", "shoulders-arms"]) {
      const { routine } = generatedWeek(app, { program, sessions: 6 });
      const list = routine.sessions;
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          const gap = DayOfWeek.distance(list[i].day, list[j].day);
          for (const m of list[i].block.muscles)
            if (list[j].block.has(m)) expect(gap).toBeGreaterThanOrEqual(m.recoveryDays);
        }
    }
  });

  test("sessions are spread out rather than stacked on one day", () => {
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 4 });
    const days = routine.sessions.map(s => s.day);
    expect(new Set(days).size).toBe(days.length);
  });
});

/* The muscles a session actually works (riders have no exercises to give them time). */
const worked = s => s.block.muscles.filter(m => !s.block.riders.has(m));

describe("the final plan", () => {
  test("a day marked unavailable never gets a session", () => {
    for (const program of ["full-body", "upper", "push", "legs"]) {
      const routine = newWeek();
      routine.selection.applyProgram(app.PROGRAM_BY_ID.get(program));
      routine.sessionsPerWeek = 5;
      routine.setDayUnavailable("MON", true);
      routine.setDayUnavailable("WED", true);
      routine.generate();
      expect(routine.sessions.length).toBeGreaterThan(0);
      expect(routine.sessions.some(s => s.day === "MON" || s.day === "WED")).toBe(false);
      expect(routine.isDayUnavailable("MON")).toBe(true);
    }
  });

  test("a day off keeps its meals and the hours painted on it", () => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    for (let h = 9; h < 12; h++) routine.markBusy("MON", h);     // a morning of work
    routine.setDayUnavailable("MON", true);
    routine.generate();
    expect(routine.sessions.some(s => s.day === "MON")).toBe(false);
    expect(routine.plannedMeals.filter(m => m.day === "MON").length)
      .toBe(routine.nutrition.mealsPerDay);
    routine.setDayUnavailable("MON", false);
    expect(routine.isDayUnavailable("MON")).toBe(false);
    expect(routine.slot("MON", 10).state).toBe(SlotState.BUSY);   // work hours kept
  });

  test("marking a day off removes its session; freeing a painted column clears it", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 2 });
    const day = routine.sessions[0].day;
    routine.setDayUnavailable(day, true);
    expect(routine.sessions.some(s => s.day === day)).toBe(false);
    for (let h = app.FIRST_HOUR; h <= app.LAST_HOUR; h++) routine.markBusy("SUN", h);
    expect(routine.isDayUnavailable("SUN")).toBe(true);
    routine.setDayUnavailable("SUN", false);
    expect(routine.isDayUnavailable("SUN")).toBe(false);
  });

  // Every muscle has exercises now, so the guard below has nothing to bite
  // on today; it runs again as soon as a muscle without exercises appears.
  test("muscles with no exercises are not scheduled as empty days", () => {
    const bare = app.MUSCLES.filter(m => !app.exercisesFor(m.id).length);
    if (!bare.length) return;
    const { routine, result } = generatedWeek(app, { muscleIds: bare.map(m => m.id), sessions: 3 });
    expect(routine.sessions.length).toBe(0);
    expect(result.reason).toBe("no-exercises");
    expect(routine.plannedSessions()).toBe(0);
  });

  test("the core program plans real sessions", () => {
    const { routine, result } = generatedWeek(app, { program: "core", sessions: 3 });
    expect(result.reason).not.toBe("no-exercises");
    expect(routine.sessions.length).toBeGreaterThan(0);
    for (const s of routine.sessions) expect(s.workout.entries.length).toBeGreaterThan(0);
  });

  // Used to fail the week with the core program (no exercises); a fully
  // blocked week fails it the same way now that core has exercises.
  test("a week that cannot be planned clears the previous one", () => {
    const { routine } = generatedWeek(app, { program: "upper", sessions: 2 });
    expect(routine.sessions.length).toBe(2);
    for (const day of DayOfWeek.values)
      for (let h = app.FIRST_HOUR; h <= app.LAST_HOUR; h++) routine.markBusy(day, h);
    expect(routine.generate().reason).toBe("no-blocks");
    expect(routine.sessions.length).toBe(0);
    expect(routine.allSlots().some(s => s.state === SlotState.WORKOUT)).toBe(false);
  });

  // Changed on 2026-12-23, the user's call: a day with a little time is used, not
  // refused. This week used to be reported as having no room.
  test("a gap shorter than the session gets a session cut to it", () => {
    const busy = [];
    for (const day of DayOfWeek.values)
      for (let h = app.FIRST_HOUR; h <= app.LAST_HOUR; h++) if (h !== 17) busy.push([day, h]);
    const { routine, result } = generatedWeek(app, { program: "full-body", sessions: 3, minutes: 90, busy });
    expect(result.placed).toBe(3);
    for (const s of routine.sessions) {
      expect([s.startHour, s.durationHours]).toEqual([17, 1]);
      expect(s.workout.minutes).toBeGreaterThan(30);
      expect(s.workout.minutes).toBeLessThanOrEqual(60);
    }
    expect(routine.weekFit("beginner").cutDays.length).toBe(3);
  });

  test("a day that holds the whole session goes before one that would cut it", () => {
    const busy = [];                                  // weekdays: one free hour; the weekend is free
    for (const day of ["MON", "TUE", "WED", "THU", "FRI"])
      for (let h = app.FIRST_HOUR; h <= app.LAST_HOUR; h++) if (h !== 17) busy.push([day, h]);
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 3, minutes: 90, busy });
    const whole = routine.sessions.filter(s => s.durationHours === 2).map(s => s.day);
    expect(routine.sessions.length).toBe(3);
    expect(whole.length).toBeGreaterThan(0);
    for (const d of whole) expect(["SAT", "SUN"]).toContain(d);
  });

  test("the diet counts only the training days the week holds", () => {
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 4 });
    expect(routine.plannedSessions()).toBe(routine.sessions.length);
    routine.removeSession(routine.sessions[0]);
    expect(routine.plannedSessions()).toBe(routine.sessions.length);
    expect(routine.nutrition.load.sessionsPerWeek).toBe(routine.sessions.length);
  });

  test("no exercise trains a muscle that another session trains within its recovery", () => {
    for (const program of ["full-body", "lower", "legs", "upper"])
      for (const minutes of [45, 60, 90])
        for (const sessions of [3, 4, 5, 6]) {
          const { routine } = generatedWeek(app, { program, sessions, minutes });
          for (const s of routine.sessions) for (const o of routine.sessions) {
            if (s === o) continue;
            const gap = DayOfWeek.distance(s.day, o.day);
            for (const e of s.workout.entries) for (const id of e.exercise.primary) {
              const m = app.MUSCLE_BY_ID.get(id);
              // rear-delt work (face pulls) on a pull day is not the push day's delts
              if (id === "shoulders" && e.exercise.movement === "face-pull") continue;
              if (o.block.has(m) && !o.block.riders.has(m) && !s.block.has(m))
                expect(gap, program + " " + minutes + "×" + sessions + ": " + e.exercise.name)
                  .toBeGreaterThanOrEqual(m.recoveryDays);
            }
          }
        }
  });

  test("merged sessions use most of the session", () => {
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 2, minutes: 60 });
    for (const s of routine.sessions) {
      expect(s.workout.minutes).toBeLessThanOrEqual(60);
      expect(s.workout.minutes).toBeGreaterThanOrEqual(40);
    }
  });

  test("a training day holds one session", () => {
    for (const program of ["full-body", "upper", "lower", "shoulders-arms"])
      for (const sessions of [3, 5, 6]) {
        const { routine } = generatedWeek(app, { program, sessions });
        const days = routine.sessions.map(s => s.day);
        expect(new Set(days).size).toBe(days.length);
      }
  });

  test("every chosen muscle with exercises is trained, however few the days", () => {
    for (const program of ["full-body", "upper", "lower"])
      for (const sessions of [1, 2, 3, 4]) {
        const { routine } = generatedWeek(app, { program, sessions });
        const trained = new Set(routine.sessions.flatMap(s => worked(s).map(m => m.id)));
        for (const m of routine.selectedMuscles())
          if (app.exercisesFor(m.id).length) expect(trained.has(m.id)).toBe(true);
      }
  });

  test("an early pick never costs a later session", () => {
    // Placing the best spot first used to leave pull with no legal day here.
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    routine.sessionsPerWeek = 5;
    routine.setDayUnavailable("MON", true);
    routine.setDayUnavailable("WED", true);
    expect(routine.generate().placed).toBe(5);
  });

  test("asking for more days than are free says so", () => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    routine.sessionsPerWeek = 6;
    for (const d of ["TUE", "THU", "SAT"]) routine.setDayUnavailable(d, true);
    const r = routine.generate();
    expect(r.placed).toBe(4);
    expect(r.reason).toBe("days");
  });

  test("spare days become rest days instead of repeating a focus", () => {
    // The plan adds a session to a muscle only while each session keeps four or more
    // sets: Push has three worthwhile days whatever number is asked for (4 to 7). It was
    // four until 2026-12-24, when the fourth held two sets of triceps and nothing else.
    const { routine, result } = generatedWeek(app, { program: "push", sessions: 6 });
    expect(routine.sessions.length).toBe(3);
    expect(result.reason).toBe("rest");
    expect(routine.nutrition.load.sessionsPerWeek).toBe(routine.sessions.length);
  });

  test("muscles are trained a similar number of times", () => {
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 6 });
    const times = new Map();
    for (const s of routine.sessions) for (const m of worked(s)) times.set(m.id, (times.get(m.id) || 0) + 1);
    expect(Math.max(...times.values()) - Math.min(...times.values())).toBeLessThanOrEqual(1);
  });

  test("a moved session keeps its exercises and its recovery rules", () => {
    // Three days asked, two placed: Chest twice, so the two sessions share a muscle.
    const { routine } = generatedWeek(app, { program: "chest-triceps", sessions: 3 });
    const [a, b] = [...routine.sessions].sort((x, y) =>
      DayOfWeek.indexOf(x.day) - DayOfWeek.indexOf(y.day));
    const entries = a.workout.entries;

    // Next to the other push day would train chest again too soon.
    const tooSoon = DayOfWeek.values.find(d => d !== b.day && DayOfWeek.distance(d, b.day) === 1);
    expect(routine.moveBlocker(a, tooSoon).kind).toBe("recovery");
    routine.setDayUnavailable("SUN", true);
    if (a.day !== "SUN") expect(routine.moveBlocker(a, "SUN").kind).toBe("off");
    expect(routine.moveSession(a, tooSoon, routine.startsFor(a, tooSoon)[0] ?? 18)).toBe(false);
    expect(routine.moveBlocker(a, b.day).kind).toBe("taken");

    const ok = DayOfWeek.values.find(d => !routine.moveBlocker(a, d) && d !== a.day);
    const start = routine.startsFor(a, ok)[0];
    expect(routine.moveSession(a, ok, start)).toBe(true);
    expect(a.day).toBe(ok);
    expect(a.workout.entries).toBe(entries);
    for (let h = start; h < a.endHour(); h++) expect(routine.slot(ok, h).session).toBe(a);
    expect(routine.allSlots().filter(s => s.session === a).length).toBe(a.durationHours);
  });

  test("every exercise comes with reps and rest", () => {
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 4 });
    const entries = routine.sessions.flatMap(s => s.workout.entries);
    expect(entries.length).toBeGreaterThan(0);
    for (const e of entries) {
      expect(e.reps).toMatch(/^\d+–\d+$/);
      expect(e.rest).toBeTruthy();
    }
    expect(entries.some(e => e.exercise.compound)).toBe(true);
    expect(app.errors).toEqual([]);
  });
});

describe("the calendar research (docs/schedule-research.md)", () => {
  const weekdays = ["MON", "TUE", "WED", "THU", "FRI"];
  const span = (days, from, to) => days.flatMap(d => Array.from({ length: to - from }, (_, i) => [d, from + i]));

  test("one day a week is always free of lifting", () => {
    expect(app.TRAINING_DAYS_RANGE).toEqual([1, 6]);
  });

  test("no muscle has its own work two days running, small ones included", () => {
    for (const m of app.MUSCLES) expect(m.recoveryDays, m.id).toBe(2);
  });

  // The user's call, 2026-12-23: people who are busy most of the day are who this is for.
  test("a very busy week is still planned, however few hours are left", () => {
    for (const minutes of [45, 60, 75, 90]) {
      const { routine, result } = generatedWeek(app, { program: "full-body", sessions: 4, minutes,
        busy: [...span(DayOfWeek.values, 6, 12), ...span(DayOfWeek.values, 13, 24)] });
      expect(result.placed, minutes).toBe(4);
      expect(routine.sessions.every(s => s.startHour === 12)).toBe(true);
    }
  });

  test("with only the weekend free, both days are used, with different muscles", () => {
    for (const program of ["full-body", "upper", "lower"]) {
      const { routine } = generatedWeek(app, { program, sessions: 4, busy: span(weekdays, 6, 24) });
      expect(routine.sessions.map(s => s.day).sort(), program).toEqual(["SAT", "SUN"]);
      const [a, b] = routine.sessions;
      expect(worked(a).filter(m => worked(b).includes(m)).map(m => m.id), program).toEqual([]);
    }
  });

  test("a session on the weekend can still be moved to another hour of its day", () => {
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 2, busy: span(weekdays, 6, 24) });
    expect(routine.moveSession(routine.sessions[0], routine.sessions[0].day, 10)).toBe(true);
  });

  test("a session carried to a day whose own hour is busy is not put in the last hour before bed", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 1 });
    routine.nutrition.answered = false;                              // no meals in the way
    routine.bedHour = 21;
    routine.generate();
    const s = routine.sessions[0], to = DayOfWeek.values.find(d => !routine.moveBlocker(s, d) && d !== s.day);
    expect(routine.moveSession(s, s.day, 19)).toBe(true);
    for (const h of [18, 19]) routine.markBusy(to, h);                // free: up to 18, and 20, the hour before bed
    expect(routine.startsFor(s, to)).toContain(20);
    expect(routine.moveSession(s, to)).toBe(true);
    expect(s.startHour).toBe(17);
  });

  test("an hour stays between work and training when the evening has one", () => {
    for (const to of [17, 18, 19]) {
      const { routine } = generatedWeek(app, { program: "full-body", sessions: 4, busy: span(DayOfWeek.values, 8, to) });
      for (const s of routine.sessions) expect(s.startHour, "busy to " + to).toBeGreaterThan(to);
    }
  });

  test("training ends two hours before bed where it can, and always one", () => {
    for (const bed of [21, 22, 23, 24]) {
      const plan = busy => {
        const r = newWeek();
        r.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
        r.bedHour = bed;
        for (const [d, h] of busy) r.markBusy(d, h);
        r.generate();
        return r.sessions.map(s => s.endHour());
      };
      expect(Math.max(...plan([])), "free, bed " + bed).toBeLessThanOrEqual(bed - 2);
      const late = plan(span(DayOfWeek.values, 6, bed - 2));      // one hour left before the last
      expect(late.length).toBe(4);
      expect(new Set(late)).toEqual(new Set([bed - 1]));
      expect(plan(span(DayOfWeek.values, 6, bed - 1))).toEqual([]);
    }
  });

  test("a week with fewer sessions than asked says what holds it, and a day that helps", () => {
    const { routine } = generatedWeek(app, { program: "upper", sessions: 4, busy: span(weekdays, 6, 24) });
    const fit = routine.weekFit("beginner");
    expect([fit.heldBy, fit.room, fit.wanted]).toEqual(["days", 2, 4]);
    const help = routine.dayThatHelps();
    expect(weekdays).toContain(help.day);
    expect(help.off).toBe(false);
    routine.clearSlot(help.day, 18);
    expect(routine.generate().placed).toBeGreaterThan(2);

    const split = generatedWeek(app, { program: "push", sessions: 5 }).routine;
    split.split = "full-body";
    expect([split.weekFit("beginner").heldBy, split.weekFit("beginner").room]).toEqual(["recovery", 3]);
    expect(generatedWeek(app, { program: "full-body", sessions: 4 }).routine.weekFit("beginner").heldBy).toBe(null);
  });
});

describe("meals and the week", () => {
  test("meals land on the nutrition plan's hours and never under a session", () => {
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 4 });
    const planned = new Set(routine.nutrition.hours);
    expect(routine.plannedMeals.length).toBeGreaterThan(0);
    for (const m of routine.plannedMeals) {
      expect(planned.has(m.hour)).toBe(true);
      expect(routine.slot(m.day, m.hour).state).toBe(SlotState.MEAL);
    }
    const taken = new Set(sessionHours(routine));
    for (const m of routine.plannedMeals) expect(taken.has(m.day + "-" + m.hour)).toBe(false);
  });

  test("clearing one hour of a session removes the whole session", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 2 });
    const s = routine.sessions[0];
    routine.clearSlot(s.day, s.startHour);
    expect(routine.sessions).not.toContain(s);
    expect(sessionHours(routine).some(k => k.startsWith(s.day + "-" + s.startHour))).toBe(false);
  });

  test("reset clears the week but keeps the targets and nutrition", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 2 });
    routine.nutrition.goal = "lose";
    routine.markBusy("MON", 9);
    routine.reset();
    expect(routine.sessions.length).toBe(0);
    expect(routine.slot("MON", 9).state).toBe(SlotState.FREE);
    expect(routine.selection.source().program.id).toBe("push");
    expect(routine.nutrition.goal).toBe("lose");
  });
});

describe("weekly volume against the estimate", () => {
  test("every chosen muscle is trained, covered by other lifts, or reported as untrained", () => {
    for (const program of ["full-body", "upper", "lower", "core"])
      for (const minutes of [45, 60])
        for (const sessions of [1, 2, 3, 4]) {
          const { routine } = generatedWeek(app, { program, sessions, minutes });
          const v = routine.weeklyVolume();
          for (const r of v.rows)
            expect(r.times > 0 || Math.round(r.sets) >= r.need || v.untrained.includes(r.muscle),
                   program + " " + sessions + "×" + minutes + ": " + r.muscle.id).toBe(true);
        }
  });

  test("a session never runs past its length; what does not fit is recorded", () => {
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 1, minutes: 60 });
    const w = routine.sessions[0].workout;
    expect(w.minutes).toBeLessThanOrEqual(60);
    expect(w.skipped.length).toBeGreaterThan(0);
    // What did not fit is either reported, or already credited by the lifts that did.
    const v = routine.weeklyVolume();
    for (const m of v.untrained) expect(w.skipped).toContain(m);
    for (const m of w.skipped) {
      const row = v.rows.find(r => r.muscle === m);
      expect(v.untrained.includes(m) || row.times > 0, m.id).toBe(true);
    }
  });

  test("a full-body week in three hours reports the gap", () => {
    const { routine } = generatedWeek(app, { program: "full-body", sessions: 3, minutes: 60 });
    const v = routine.weeklyVolume();
    expect(v.untrained.length + v.short.length).toBeGreaterThan(0);
    expect(v.estimate.sessions.low).toBeGreaterThan(3);
    // and the fit note says so before Generate: some muscles go below their usual minimum
    expect(routine.weekFit("beginner").meetsMinimums).toBe(false);
  });

  test("a push week that meets its volume reports no gap", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 4, minutes: 60 });
    const v = routine.weeklyVolume();
    expect(v.untrained).toEqual([]);
    expect(v.short).toEqual([]);
  });
});

describe("splits the user chooses", () => {
  const week = (program, split, sessions, minutes, off = []) => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get(program));
    Object.assign(routine, { split, sessionsPerWeek: sessions, sessionMinutes: minutes });
    for (const d of off) routine.setDayUnavailable(d, true);
    const result = routine.generate();
    const sessions_ = [...routine.sessions].sort((a, b) =>
      DayOfWeek.indexOf(a.day) - DayOfWeek.indexOf(b.day));
    return { routine, result, sessions: sessions_ };
  };

  test("Upper · Lower from Monday to Thursday is Upper, Lower, Upper, Lower", () => {
    const { sessions } = week("full-body", "upper-lower", 4, 60, ["FRI", "SAT", "SUN"]);
    expect(sessions.map(s => s.day)).toEqual(["MON", "TUE", "WED", "THU"]);
    const names = sessions.map(s => s.block.name);
    expect(new Set(names)).toEqual(new Set(["Upper", "Lower"]));
    for (let i = 1; i < names.length; i++) expect(names[i]).not.toBe(names[i - 1]);
  });

  test("Upper · Lower from Monday to Thursday reaches every minimum when the sessions hold it", () => {
    // 16 muscles on Normal in four 90-minute sessions do not hold every floor
    // (the fit note says so); on Maintain they do.
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    for (const m of routine.selection.muscles()) routine.selection.setPriority(m.id, "maintain");
    Object.assign(routine, { split: "upper-lower", sessionsPerWeek: 4, sessionMinutes: 90 });
    for (const d of ["FRI", "SAT", "SUN"]) routine.setDayUnavailable(d, true);
    routine.generate();
    const v = routine.weeklyVolume();
    expect(v.short).toEqual([]);
    expect(v.untrained).toEqual([]);
  });

  test("each split day trains only its own families", () => {
    const families = { Upper: ["push", "pull"], Lower: ["legs", "core"],
                       Push: ["push"], Pull: ["pull"], Legs: ["legs", "core"] };
    for (const split of ["upper-lower", "push-pull-legs"]) {
      const { sessions } = week("full-body", split, 6, 60);
      for (const s of sessions)
        for (const m of s.block.muscles) expect(families[s.block.name]).toContain(m.family);
    }
  });

  // The session length is a limit, not a target: a split day gets the best
  // dose for its muscles and stops (WorkoutBuilder.doseSets).
  test("split days stay within the length and never take a muscle past its weekly maximum", () => {
    for (const program of ["full-body", "upper", "lower", "legs", "push"])
      for (const split of ["upper-lower", "push-pull-legs", "full-body"])
        for (const [sessions, minutes] of [[3, 45], [4, 60], [6, 60], [3, 90]]) {
          const { routine, sessions: placed } = week(program, split, sessions, minutes);
          const at = program + " " + split + " " + sessions + "×" + minutes;
          for (const s of placed) {
            expect(s.workout.minutes, at).toBeLessThanOrEqual(minutes);
            for (const m of s.block.muscles)
              expect(s.workout.entriesFor(m.id).reduce((t, e) => t + e.sets, 0), at + " " + m.id)
                .toBeLessThanOrEqual(app.WORKOUT.maxSetsPerSession);
          }
          for (const r of routine.weeklyVolume().rows)
            expect(r.sets, at + " " + r.muscle.id).toBeLessThanOrEqual(app.weeklyCeiling(r.muscle));
        }
  });

  test("Legs on Push · Pull · Legs, 4 × 60: no muscle over its maximum", () => {
    const { routine } = week("legs", "push-pull-legs", 4, 60);
    for (const r of routine.weeklyVolume().rows)
      expect(r.sets, r.muscle.id).toBeLessThanOrEqual(app.weeklyCeiling(r.muscle));
  });

  test("a split day can end well inside its length, and says nothing is missing", () => {
    const { routine, sessions } = week("upper", "push-pull-legs", 4, 75);
    expect(sessions.some(s => s.workout.minutes <= 50)).toBe(true);
    const v = routine.weeklyVolume();
    expect(v.short).toEqual([]);
    expect(v.untrained).toEqual([]);
  });

  test("a split day with nothing selected is named, and a split that fits is found", () => {
    const { routine, result } = week("upper", "upper-lower", 4, 60);
    expect(routine.emptySplitDays()).toEqual(["Lower"]);
    expect(result.placed).toBeLessThan(4);
    const fits = routine.splitsThatFit();
    expect(fits).toContain("push-pull-legs");
    expect(fits).not.toContain("upper-lower");
    expect(routine.sessions.length).toBe(result.placed);     // trying them left this week alone
  });

  test("Full body repeats on days far enough apart to recover", () => {
    const { sessions } = week("full-body", "full-body", 3, 60);
    expect(sessions.length).toBe(3);
    for (const s of sessions) expect(s.block.name).toBe("Full body");
    for (let i = 1; i < sessions.length; i++)
      expect(DayOfWeek.distance(sessions[i].day, sessions[i - 1].day)).toBeGreaterThanOrEqual(2);
  });

  test("a muscle left out of one full-body day leads on the next", () => {
    const { sessions } = week("full-body", "full-body", 3, 60);
    const skipped = sessions.map(s => s.workout.skipped.map(m => m.id).sort().join());
    expect(new Set(skipped).size).toBeGreaterThan(1);
  });

  test("the split is kept when the plan is saved and restored", () => {
    const { routine } = week("upper", "push-pull-legs", 3, 60);
    const again = newWeek();
    again.restore(JSON.parse(JSON.stringify(routine.snapshot())));
    expect(again.split).toBe("push-pull-legs");
    expect(again.sessions.map(s => s.block.name).sort())
      .toEqual(routine.sessions.map(s => s.block.name).sort());
  });
});

describe("found in the 2026-10-22 sweep", () => {
  const busyDays = (routine, from, to, days = ["MON", "TUE", "WED", "THU", "FRI"]) => {
    for (const d of days) for (let h = from; h < to; h++) routine.markBusy(d, h);
  };

  // Busy hours keep the user from training, not from eating (the user's
  // call, 2026-10-22): a working day still has its lunch. These two tests
  // replace ones that moved a meal off a busy hour or named it as missed.
  test("a meal keeps its usual hour on a busy day, and the hour stays busy", () => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    busyDays(routine, 9, 17);                         // "Weekdays 9-5"
    routine.generate();
    const lunch = routine.nutrition.meals.find(m => m.name === "Lunch");
    expect(lunch.hour).toBeGreaterThanOrEqual(9);
    expect(lunch.hour).toBeLessThan(17);              // inside the busy hours
    for (const d of app.DayOfWeek.values) {
      const meals = routine.plannedMeals.filter(m => m.day === d);
      expect(meals).toHaveLength(routine.nutrition.mealsPerDay);
      expect(meals.find(m => m.name === "Lunch").hour).toBe(lunch.hour);
    }
    for (const d of ["MON", "TUE", "WED", "THU", "FRI"]) {
      const slot = routine.slot(d, lunch.hour);
      expect(slot.state).toBe(SlotState.BUSY);
      expect(slot.meal.name).toBe("Lunch");
    }
    expect(routine.missedMeals).toEqual([]);
  });

  test("painting busy over a meal, or clearing it again, leaves the meal", () => {
    const { routine } = generatedWeek(app, { program: "push", sessions: 2 });
    const meal = routine.plannedMeals.find(m => !routine.sessions.some(s => s.day === m.day));
    routine.markBusy(meal.day, meal.hour);
    expect(routine.plannedMeals).toContain(meal);
    expect(routine.slot(meal.day, meal.hour).state).toBe(SlotState.BUSY);
    expect(routine.slot(meal.day, meal.hour).meal).toBe(meal);
    routine.clearSlot(meal.day, meal.hour);
    expect(routine.slot(meal.day, meal.hour).state).toBe(SlotState.MEAL);
    expect(routine.slot(meal.day, meal.hour).meal).toBe(meal);
    routine.markBusy(meal.day, meal.hour);
    routine.generate();                               // a meal on a busy hour is not kept twice
    expect(routine.plannedMeals.filter(m => m.day === meal.day && m.hour === meal.hour)).toHaveLength(1);
    expect(routine.slot(meal.day, meal.hour).state).toBe(SlotState.BUSY);
  });

  test("a session over a meal's hour moves that day's meal to the nearest hour", () => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    routine.sessionMinutes = 90;                      // two hours on the grid
    const lunch = routine.nutrition.meals.find(m => m.name === "Lunch").hour;
    // Only lunch's hour and the one before are free for training.
    busyDays(routine, app.FIRST_HOUR, lunch - 1, app.DayOfWeek.values);
    busyDays(routine, lunch + 1, app.LAST_HOUR + 1, app.DayOfWeek.values);
    routine.generate();
    const days = routine.sessions.filter(s => s.startHour <= lunch && lunch < s.endHour()).map(s => s.day);
    expect(days.length).toBeGreaterThan(0);
    const taken = new Set(sessionHours(routine));
    for (const d of days) {
      const meal = routine.plannedMeals.find(m => m.day === d && m.name === "Lunch");
      expect(taken.has(d + "-" + meal.hour)).toBe(false);
      expect(Math.abs(meal.hour - lunch)).toBeLessThanOrEqual(2);
    }
    expect(routine.missedMeals).toEqual([]);
  });

  test("a session keeps three hours from a full plate where the week allows, and a snack asks for none", () => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    routine.preferredWindow = "any";
    routine.nutrition.setMealCount(4);
    expect(routine.nutrition.mainHours).toEqual(routine.nutrition.meals.filter(m => m.role === "main").map(m => m.hour));
    routine.generate();
    expect(routine.sessions.length).toBeGreaterThan(0);
    for (const s of routine.sessions) {
      const before = routine.nutrition.mainHours.filter(h => h < s.startHour);
      expect(s.startHour - Math.max(...before)).toBeGreaterThanOrEqual(3);
    }
  });

  test("a full plate still loses to the time the user asked for", () => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    routine.sessionMinutes = 60;
    const lunch = routine.nutrition.meals.find(m => m.name === "Lunch").hour;
    // Only the hour after lunch is free.
    busyDays(routine, app.FIRST_HOUR, lunch + 1, app.DayOfWeek.values);
    busyDays(routine, lunch + 2, app.LAST_HOUR + 1, app.DayOfWeek.values);
    routine.generate();
    expect(routine.sessions.length).toBeGreaterThan(0);
    expect(routine.sessions.every(s => s.startHour === lunch + 1)).toBe(true);
  });

  test("a full plate moved by a session goes after it, not just before it", () => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    routine.sessionMinutes = 60;
    const lunch = routine.nutrition.meals.find(m => m.name === "Lunch").hour;
    busyDays(routine, app.FIRST_HOUR, lunch, app.DayOfWeek.values);
    busyDays(routine, lunch + 1, app.LAST_HOUR + 1, app.DayOfWeek.values);
    routine.generate();
    expect(routine.sessions.length).toBeGreaterThan(0);
    for (const s of routine.sessions)
      expect(routine.plannedMeals.find(m => m.day === s.day && m.name === "Lunch").hour).toBe(lunch + 1);
  });

  test("meals on one day keep their order", () => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("upper"));
    routine.nutrition.setMealCount(6);
    busyDays(routine, 9, 13);
    routine.generate();
    for (const d of app.DayOfWeek.values) {
      const hours = routine.plannedMeals.filter(m => m.day === d).map(m => m.hour);
      expect([...hours].sort((a, b) => a - b)).toEqual(hours);
    }
  });

  test("the diet counts the days Generate will place, before it and after", () => {
    for (const split of ["upper-lower", "push-pull-legs", "full-body", "auto"]) {
      const routine = newWeek();
      routine.selection.applyProgram(app.PROGRAM_BY_ID.get("upper"));
      routine.split = split; routine.sessionsPerWeek = 5;
      const before = routine.plannedSessions();
      routine.generate();
      expect(before).toBe(routine.sessions.length);
    }
  });

  test("the week is said to be in the part of the day asked for only when it is", () => {
    const routine = newWeek();
    routine.selection.applyProgram(app.PROGRAM_BY_ID.get("full-body"));
    routine.preferredWindow = "evening";
    routine.generate();
    expect(routine.keepsWindow()).toBe(true);
    // Moved to the morning by hand, or put there because the evenings are busy.
    const s = routine.sessions[0];
    expect(routine.moveSession(s, s.day, 9)).toBeTruthy();
    expect(routine.keepsWindow()).toBe(false);
    busyDays(routine, 14, 24);
    routine.generate();
    expect(routine.sessions.length).toBeGreaterThan(0);
    expect(routine.keepsWindow()).toBe(false);
    routine.preferredWindow = "any";
    expect(routine.keepsWindow()).toBe(true);
  });
});
