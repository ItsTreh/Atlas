import { describe, expect, test } from "vitest";
import { generatedWeek, loadApp } from "./load-app.js";

const app = loadApp({ exports: ["WEEK_LINE", "WEEK_HOURS", "WEEK_STRIPES"] });
const { WEEK_LINE: L, WEEK_HOURS: H, WEEK_STRIPES: S, WeeklyRoutine, DayOfWeek, FIRST_HOUR, LAST_HOUR, MUSCLES, PROGRAMS } = app;
const DAYS = DayOfWeek.values, HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => FIRST_HOUR + i);

/** A routine with `busy` ({ MON: [[9, 17]] }) pressed into it. */
function routineWith(busy = {}, off = []) {
  const r = new WeeklyRoutine();
  for (const [d, runs] of Object.entries(busy)) for (const [a, b] of runs) for (let h = a; h < b; h++) r.markBusy(d, h);
  for (const d of off) r.setDayUnavailable(d, true);
  return r;
}
/** The wire of a day, settled after `ms`. */
function wireOf(r, day, ms = 3000) {
  const w = L.wire();
  L.aim(w, HOURS.map(h => H.busy(r, day, h) ? 1 : 0)); L.step(w, w.to, ms);
  return w;
}

describe("the Week plan's line", () => {
  test("an hour's place gives the hour back, and the line keeps to the plate and over the ground", () => {
    const w = wireOf(routineWith(), "MON");
    for (const h of HOURS) {
      expect(L.hourAt(L.x(h))).toBeCloseTo(h, 9);
      expect(L.y(w, h + .5)).toBeLessThan(L.BASE);
      expect(L.y(w, h + .5)).toBeGreaterThanOrEqual(L.BASE - L.HIGH);
    }
    expect(L.hourAt(-500)).toBe(FIRST_HOUR);
    expect(L.hourAt(5000)).toBe(24);
  });

  test("a busy hour is pressed down, a free one stays up, and neither goes into the ground", () => {
    const r = routineWith({ MON: [[9, 17]] }), w = wireOf(r, "MON"), free = wireOf(r, "TUE");
    for (const h of HOURS) {
      const gap = L.y(w, h + .5) - L.y(free, h + .5);
      if (h >= 9 && h < 17) expect(gap).toBeGreaterThan(60); else expect(Math.abs(gap)).toBeLessThan(8);
      expect(L.y(w, h + .5)).toBeLessThan(L.BASE);
    }
  });

  test("a press gives a little past where it ends, then rests there", () => {
    const r = routineWith({ MON: [[9, 17]] }), u = (13 - FIRST_HOUR) / (24 - FIRST_HOUR), w = L.wire();
    L.aim(w, HOURS.map(h => H.busy(r, "MON", h) ? 1 : 0));
    let most = 0;
    for (let t = 0; t < 2000; t += 16) { L.step(w, w.to, 16); most = Math.max(most, L.down(w, u)); }
    expect(most).toBeGreaterThan(1.01);
    expect(most).toBeLessThan(1.3);
    expect(L.down(w, u)).toBeCloseTo(1, 2);
  });

  test("it moves the same however the frames fall", () => {
    const r = routineWith({ MON: [[9, 17]] });
    const run = dt => { const w = L.wire(); L.aim(w, HOURS.map(h => H.busy(r, "MON", h) ? 1 : 0)); for (let t = 0; t < 160; t += dt) L.step(w, w.to, dt); return L.down(w, .4); };
    expect(run(16)).toBeCloseTo(run(8), 6);
    expect(run(80)).toBeCloseTo(run(8), 6);
  });
});

describe("the Week plan's hours", () => {
  test("a day's busy hours read as runs, words and figures", () => {
    const r = routineWith({ MON: [[9, 17]], TUE: [[6, 8], [12, 13]], WED: [[6, 8], [9, 11], [13, 15], [18, 20], [21, 23]], THU: [[6, 24]] }, ["SUN"]);
    expect(H.runs(r, "TUE")).toEqual([[6, 8], [12, 13]]);
    expect(DAYS.map(d => H.say(r, d))).toEqual(["nine to five.", "six to eight, noon to one.", "ten hours, in five parts.", "busy all day.", "all yours.", "all yours.", "off."]);
    expect(DAYS.map(d => H.short(r, d))).toEqual(["9–17", "6–8, 12–13", "five parts", "6–24", "", "", "off"]);
  });

  test("every number of hours in parts has a word", () => {
    for (let last = 10; last < 24; last++) {
      const r = routineWith({ MON: [[6, 7], [8, 9], [10, last + 1]] });
      expect(H.say(r, "MON")).not.toContain("undefined");
    }
  });

  test("a copy puts the week back, the days off and the hours under them too", () => {
    const r = routineWith({ MON: [[9, 17]], SAT: [[6, 24]], SUN: [[10, 12]] }, ["SUN", "SAT"]), was = H.copy(r);
    for (const d of DAYS) { r.setDayUnavailable(d, false); for (const h of HOURS) r.clearSlot(d, h); }
    r.markBusy("WED", 8);
    H.put(r, was);
    expect(H.copy(r)).toEqual(was);
  });

  test("one day's hours are given to others, and no day besides", () => {
    const r = routineWith({ MON: [[9, 17]], FRI: [[6, 8]], SAT: [[20, 22]] }, ["WED"]);
    H.put(r, H.copy(r), H.kin("MON"), "MON");
    for (const d of H.kin("MON")) expect(H.key(r, d)).toBe("9,17");
    expect(H.key(r, "SAT")).toBe("20,22");
    H.put(r, H.copy(r), H.kin("SAT"), "SAT");
    expect(H.key(r, "SUN")).toBe("20,22");
    r.setDayUnavailable("SUN", true);
    H.put(r, H.copy(r), DAYS, "SUN");
    expect(DAYS.every(d => H.key(r, d) === "off")).toBe(true);
  });
});

describe("a session's stripes", () => {
  test("every muscle has its place on the figure", () => {
    expect(Object.keys(S.MUSCLES).sort()).toEqual(MUSCLES.map(m => m.id).sort());
  });

  const sessions = PROGRAMS.flatMap(p => [[2, 45], [4, 60], [6, 90]].flatMap(([n, minutes]) =>
    generatedWeek(app, { program: p.id, sessions: n, minutes }).routine.sessions.map(s => [p.id + " " + n + " × " + minutes + " " + s.day, s.workout.entries])));

  test("there are sessions to draw", () => expect(sessions.length).toBeGreaterThan(40));

  test("each is there once, in the column, and none lies on another", () => {
    for (const [name, entries] of sessions) {
      const out = S.of(entries);
      expect(out.map(s => s.nth).sort((a, b) => a - b), name).toEqual([...entries.keys()]);
      expect(out.every(s => s.entry === entries[s.nth]), name).toBe(true);
      expect(out[0].y, name).toBe(S.TOP);
      for (const [i, s] of out.entries()) {
        expect(s.h, name).toBeGreaterThan(20);                        // its exercise's name fits on it
        expect(s.y + s.h, name).toBeLessThanOrEqual(S.TOP + S.HIGH);
        if (i) { const b = out[i - 1]; expect(s.y, name).toBeGreaterThanOrEqual(b.y + b.h); expect(s.toY, name).toBeGreaterThan(b.toY + b.toH); }
      }
    }
  });

  test("a stripe is as thick as its sets", () => {
    for (const [name, entries] of sessions) {
      const out = S.of(entries), per = out[0].h / out[0].entry.sets;
      for (const s of out) expect(s.h / s.entry.sets, name).toBeCloseTo(per, 9);
    }
  });
});
