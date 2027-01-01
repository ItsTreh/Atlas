/* ATLAS on a phone (phone.html, docs/phone.md): who gets it, and that what it
   adds to the sculpture's shader still fits there. The threads are written into
   the shader's own text as it is compiled (js/phone/threads.js), so a change to
   the sculpture could break them, and only on a phone. */
import fs from "node:fs";
import vm from "node:vm";
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const read = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");

describe("who gets the phone's page", () => {
  const sent = ({ page = "", coarse = true, screen = [390, 844], webgl2 = true, search = "" }) => {
    let to = null;
    const root = { classList: { add() {} }, getAttribute: () => page, hasAttribute: () => false };
    vm.runInNewContext(read("js/boot.js"), { document: { documentElement: root }, addEventListener() {}, stop() {}, window: { stop() {} },
      matchMedia: () => ({ matches: coarse }), screen: { width: screen[0], height: screen[1] }, WebGL2RenderingContext: webgl2 ? function () {} : undefined,
      location: { search, replace: u => { to = u; } } });
    return to;
  };
  test("a phone does, upright or on its side; a tablet and a computer don't", () => {
    expect(sent({})).toBe("phone.html");
    expect(sent({ screen: [844, 390], search: "?start=stone" })).toBe("phone.html?start=stone");
    expect(sent({ screen: [820, 1180] })).toBe(null);
    expect(sent({ coarse: false, screen: [1920, 1080] })).toBe(null);
  });
  test("each page sends the other's visitors across, and a phone that can't draw it stays on the desktop's", () => {
    expect(sent({ page: "phone" })).toBe(null);
    expect(sent({ page: "phone", coarse: false, screen: [1920, 1080] })).toBe("index.html");
    expect(sent({ webgl2: false })).toBe(null);
    expect(sent({ page: "phone", webgl2: false })).toBe("index.html");
    expect(sent({ search: "?full" })).toBe(null);
  });
});

describe("a swipe up or down", () => {
  /* send() of js/phone/method.js, over a screen that answers what `went` says. */
  const swipe = went => {
    const src = read("js/phone/method.js"), at = src.indexOf("function send(dy)"), style = {};
    const turned = vm.runInNewContext("let move = null; const room = () => screen, go = d => screen.go(d);" + src.slice(at, src.indexOf("\n}", at) + 2) + "send(-60)",
      { screen: { go: () => went }, wordsEl: { style } });
    return { turned, style };
  };
  test("sends the words off with the page it turns", () => {
    expect(swipe(undefined)).toEqual({ turned: true, style: { transition: expect.any(String), transform: "translateY(-44px)" } });
  });
  test("leaves the words where they stand while a screen is still arriving and can't be turned", () => {
    expect(swipe(false)).toEqual({ turned: false, style: {} });
    expect(read("js/phone/focus.js")).toContain('if (run && run.key !== "t") return false;');
  });
});

describe("the threads in the sculpture's shader", () => {
  const app = loadApp({ extra: ["js/anatomy-model-male-body.js", "js/anatomy-sculpture.js"], exports: ["SCULPTURE_VERTEX", "SCULPTURE_FRAGMENT", "SCULPTURE_PICK"] });
  const compiled = source => {
    let out = null;
    function WebGL2RenderingContext() {}
    WebGL2RenderingContext.prototype.shaderSource = (sh, s) => { out = s; };
    vm.runInNewContext(read("js/phone/threads.js"), { WebGL2RenderingContext });
    WebGL2RenderingContext.prototype.shaderSource(null, source);
    return out;
  };
  test("every place they are written into is still there, once", () => {
    const s = compiled(app.SCULPTURE_FRAGMENT);
    expect(s).toContain("uniform highp sampler2D uThreads");
    expect(s).toContain("bool threaded");
  });
  test("the other shaders are left as they are", () => {
    expect(compiled(app.SCULPTURE_VERTEX)).toBe(app.SCULPTURE_VERTEX);
    expect(compiled(app.SCULPTURE_PICK)).toBe(app.SCULPTURE_PICK);
  });
});

describe("what the phone takes from the rest of the app", () => {
  const sculpture = read("js/anatomy-sculpture.js"), routine = read("js/routine.js"), nutrition = read("js/nutrition.js"), phone = f => read("js/phone/" + f);
  test("the sculpture still has the parts method.js replaces or reads to draw it less often", () => {
    expect(sculpture).toMatch(/const SCULPTURE_BREATH_MS\b/);
    for (const name of ["placeHitsSoon", "paced", "drawnAt", "vao", "indexType"]) {
      expect(sculpture, name).toMatch(new RegExp("\\b" + name + "\\b"));
      expect(phone("method.js"), name).toMatch(new RegExp("\\bsculpt\\." + name + "\\b"));
    }
  });
  test("the planner still has the parts scene.js remembers its weeks by, and rainbow.js its dishes", () => {
    for (const name of ["planKey", "computeWeekPlan"]) { expect(routine).toMatch(new RegExp("^  " + name + "\\(", "m")); expect(phone("scene.js")).toContain("routine." + name + "("); }
    expect(routine).toContain("this.extraDayCache = {");
    expect(nutrition).toContain("this.menus[day] = {");
  });
  test("a week's plan is the same for the same key, so one that is remembered is the one that would be made", () => {
    const { WeeklyRoutine, DayOfWeek, MUSCLES } = loadApp({ exports: ["WeeklyRoutine", "DayOfWeek", "MUSCLES"] });
    const week = new WeeklyRoutine(); for (const m of MUSCLES) week.selection.set(m.id, true);
    const made = () => { const p = week.computeWeekPlan(); return JSON.stringify([p.placements.map(x => [x.day, x.start, x.end]), [...p.sets]]); };
    const first = made(), key = JSON.stringify(week.planKey(week.experience)); expect(JSON.parse(first)[0].length).toBeGreaterThan(0);
    week.sessionsPerWeek = 3; week.markBusy(DayOfWeek.values[0], 18); expect(JSON.stringify(week.planKey(week.experience))).not.toBe(key); made();
    week.sessionsPerWeek = 4; week.clearSlot(DayOfWeek.values[0], 18); expect(JSON.stringify(week.planKey(week.experience))).toBe(key); expect(made()).toBe(first);
  });
});

describe("a finger the phone takes away", () => {
  /* lift() of js/phone/method.js: what ends a touch, on a screen whose page is turned by a pull. */
  const ends = (type, down) => {
    const src = read("js/phone/method.js"), at = src.indexOf("function lift(e)"), did = [];
    const touch = { tap: () => did.push("tap"), drop: dx => did.push("drop " + dx), up() {} };
    vm.runInNewContext("let move = null, held = false, paused = false, leanTo, at = 0;" + src.slice(at, src.indexOf("\n}", at) + 2) + "lift(e)", {
      e: { type, clientX: 200, clientY: 300 }, down: { x: 200, y: 800, t: 0, ...down }, room: () => ({ touch }), turns: () => false, go: d => did.push("go " + d), send: () => did.push("send"),
      Threads: { press: {} }, touchEl: {}, wordsEl: { style: {} }, performance: { now: () => 100 }, clearTimeout() {}, setTimeout() {} });
    return did;
  };
  test("turns no page and presses nothing, as when it is on its way home", () => {
    expect(ends("pointerup", { mode: "pull" })).toEqual(["go 1"]);
    expect(ends("pointercancel", { mode: "pull" })).toEqual([]);
    expect(ends("pointerup", { mode: null })).toEqual(["tap"]);
    expect(ends("pointercancel", { mode: null })).toEqual(["drop 0"]);
  });
});

describe("what a screen reader gets", () => {
  test("a rolling number is read as the number, not as every digit of its wheels", () => {
    const src = read("js/phone/scene.js"), at = src.indexOf("function roll("), attrs = {};
    const num = { dataset: {}, setAttribute(k, v) { attrs[k] = v; }, querySelectorAll: () => [] };
    vm.runInNewContext(src.slice(at, src.indexOf("\n  }", at) + 4) + 'roll(num, "1,780")', { num });
    expect(attrs).toEqual({ role: "img", "aria-label": "about 1,780" });
  });
  test("the tour and Targets can be walked by buttons", () => {
    expect(read("phone.html")).toMatch(/id="ways"><input type="range"[^>]*aria-label="Program"><button type="button">Next<\/button><button type="button">Back<\/button>/);
  });
});
