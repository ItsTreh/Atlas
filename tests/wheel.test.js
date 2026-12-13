/* The wheel read as gestures (js/wheel.js): one gesture, one step. */
import { test, expect } from "vitest";
import { loadApp } from "./load-app.js";

const { WheelGesture } = loadApp({ exports: ["WheelGesture", "WHEEL_GESTURE"] });

/** A wheel event: `dy` px (or lines, with mode 1) at `t` ms. */
const ev = (dy, t, mode = 0) => ({ deltaY: dy, deltaX: 0, deltaMode: mode, timeStamp: t });

/** Feeds events, taking every step offered; returns the steps taken. */
function run(w, events) {
  const steps = [];
  for (const e of events) { const d = w.read(e); if (d) { w.take(); steps.push(d); } }
  return steps;
}

/** A trackpad swipe and its momentum: `n` events 16 ms apart, starting at `t`, rising to `peak` then decaying. */
function swipe(t, dir = 1, peak = 40, n = 90) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const rise = Math.min(1, (i + 1) / 4), fall = Math.exp(-Math.max(0, i - 4) / 18);
    out.push(ev(dir * Math.max(1, Math.round(peak * rise * fall)), t + i * 16));
  }
  return out;
}

test("one mouse notch is one step, either way", () => {
  const w = new WheelGesture();
  expect(run(w, [ev(100, 0)])).toEqual([1]);
  expect(run(w, [ev(-100, 1000)])).toEqual([-1]);
});

test("a line-mode notch (Firefox) is one step too", () => {
  expect(run(new WheelGesture(), [ev(3, 0, 1)])).toEqual([1]);
});

test("a quick spin of the wheel is one gesture: one step", () => {
  const w = new WheelGesture();
  expect(run(w, [0, 40, 80, 120, 160, 200].map(t => ev(100, t)))).toEqual([1]);
});

test("notches apart from each other are steps of their own", () => {
  const w = new WheelGesture();
  expect(run(w, [ev(100, 0), ev(100, 400), ev(100, 800)])).toEqual([1, 1, 1]);
});

test("a trackpad swipe and its momentum are one step, however long the tail", () => {
  expect(run(new WheelGesture(), swipe(0))).toEqual([1]);
});

test("a fresh swipe rising out of the momentum's tail is a step of its own", () => {
  const first = swipe(0), tail = first.slice(0, 40);
  const again = swipe(tail[tail.length - 1].timeStamp + 16);
  expect(run(new WheelGesture(), [...tail, ...again])).toEqual([1, 1]);
});

test("turning back mid-gesture steps back at once", () => {
  const first = swipe(0).slice(0, 30);
  const back = swipe(first[first.length - 1].timeStamp + 16, -1);
  expect(run(new WheelGesture(), [...first, ...back])).toEqual([1, -1]);
});

test("a small drift on the trackpad is not a step", () => {
  const w = new WheelGesture();
  expect(run(w, [ev(4, 0), ev(6, 16), ev(5, 32), ev(3, 48)])).toEqual([]);
});

test("a slow trackpad push steps once it has gone far enough", () => {
  const w = new WheelGesture();
  expect(run(w, Array.from({ length: 12 }, (_, i) => ev(6, i * 16)))).toEqual([1]);
});

test("each event is read once: a second reader sees the same offer, and none once it is taken", () => {
  const w = new WheelGesture(), e = ev(100, 0);
  expect(w.read(e)).toBe(1);
  expect(w.read(e)).toBe(1);
  w.take();
  expect(w.read(e)).toBe(0);
});

test("a step left untaken is offered again by the next event of the gesture", () => {
  const w = new WheelGesture();
  expect(w.read(ev(100, 0))).toBe(1);
  expect(w.read(ev(100, 40))).toBe(1);
  w.take();
  expect(w.read(ev(100, 80))).toBe(0);
});

test("a jittery long swipe doesn't count as two before the hold is over", () => {
  const w = new WheelGesture();
  const jitter = [30, 12, 6, 16, 28, 9, 20].map((d, i) => ev(d, i * 16));
  expect(run(w, jitter)).toEqual([1]);
});
