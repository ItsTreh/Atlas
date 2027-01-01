/* A finger on the desktop page (a tablet, a laptop's touchscreen) as a wheel:
   Stages.finger(), js/stages.js. Without it the pages that say "Scroll down"
   can't be scrolled by hand. */
import fs from "node:fs";
import vm from "node:vm";
import { expect, test } from "vitest";

const src = fs.readFileSync(new URL("../js/stages.js", import.meta.url), "utf8");
const method = src.slice(src.indexOf("  finger() {"), src.indexOf("\n  },\n", src.indexOf("  finger() {")) + 4);

/* A page with one element on it; drag() moves a finger through `path` ([x, y] a 16 ms step). */
function page({ follows = true, narrow = false, touchAction = "auto", pane = null, zoom = 1 } = {}) {
  const wheels = [], on = {};
  class Element {
    isConnected = true; parentElement = null; scrollHeight = pane || 0; clientHeight = 100;
    matches() { return pane !== null; }
    dispatchEvent(e) { wheels.push(e.deltaY); }
  }
  const el = new Element();
  const Stages = vm.runInNewContext(src.match(/const STAGE_FINGER = .*;/)[0] + "({" + method + "})", {
    Element, document: { body: el }, window: { visualViewport: {} }, visualViewport: { scale: zoom },
    WheelEvent: class { constructor(type, o) { Object.assign(this, o); } },
    getComputedStyle: () => ({ touchAction }), addEventListener: (k, f) => { on[k] = f; }
  });
  Object.assign(Stages, { narrow, opening: false, held: false, call: () => follows });
  Stages.finger();
  let t = 0;
  const fire = (k, [x, y], fingers = 1) => {
    const at = { clientX: x, clientY: y }, e = { target: el, timeStamp: t, cancelable: true, stopped: false, preventDefault() { this.stopped = true; },
      touches: k === "touchend" ? [] : Array(fingers).fill(at), changedTouches: [at] };
    on[k](e); t += 16;
    return e.stopped;
  };
  return { wheels, Stages, fire, wait: ms => { t += ms; },
    drag(path) { fire("touchstart", path[0]); const s = path.slice(1).map(p => fire("touchmove", p)); return { stopped: s, lift: () => fire("touchend", path.at(-1)) }; } };
}
const sum = a => a.reduce((t, n) => t + n, 0);
const up = [[50, 500], [50, 470], [51, 440], [52, 410], [52, 380]];

test("a page that moves with the wheel follows the finger, and glides on as it lifts", () => {
  const p = page(), d = p.drag(up);
  expect(sum(p.wheels)).toBe(120);
  expect(d.stopped).toEqual([true, true, true, true]);      // the browser gets none of it
  expect(p.Stages.held).toBe(true);
  d.lift();
  expect(p.Stages.held).toBe(false);
  expect(p.wheels.at(-1)).toBeGreaterThan(200);
});

test("held still before it lifts, it doesn't glide, but says it is over, so the page settles", () => {
  const p = page(), d = p.drag(up);
  p.wait(400);
  d.lift();
  expect(sum(p.wheels)).toBeCloseTo(120.1);
});

test("elsewhere a drag is one gesture, sent as it lifts", () => {
  const p = page({ follows: false }), d = p.drag(up);
  expect(p.wheels).toEqual([]);
  d.lift();
  expect(p.wheels.length).toBe(1);
  expect(p.wheels[0]).toBeGreaterThan(120);
});

test("a tap, a sideways drag and a second finger are left alone", () => {
  for (const path of [[[50, 500], [52, 495]], [[50, 500], [90, 490], [90, 300]]]) {
    const p = page(), d = p.drag(path);
    d.lift();
    expect(d.stopped).not.toContain(true);
    expect(p.wheels).toEqual([]);
  }
  const p = page();
  p.fire("touchstart", [50, 500]); p.fire("touchstart", [50, 500], 2);
  expect(p.fire("touchmove", [50, 300], 2)).toBe(false);
  expect(p.wheels).toEqual([]);
});

test("so are what is dragged by hand, a pane that scrolls, a page pinched larger and the narrow layout", () => {
  for (const o of [{ touchAction: "none" }, { pane: 300 }, { zoom: 2 }, { narrow: true }]) {
    const p = page(o);
    p.drag(up).lift();
    expect(p.wheels).toEqual([]);
  }
  const p = page({ pane: 100 });                            // a pane with nothing to scroll is only the page
  p.drag(up).lift();
  expect(p.wheels.length).toBeGreaterThan(0);
});
