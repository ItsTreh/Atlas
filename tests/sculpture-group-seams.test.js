/* The selected border and the keyboard focus edge outline a training group,
   so they measure from the group's seams (sculptureGroupSeams), not from
   every painted region's. Otherwise a selected Forearms or Quads draws a
   border round each of its muscles. These tests hold the group distance to
   the baked region distance: equal on a seam between two groups, so the
   outline draws where it always did, and past the border on a seam inside
   one group, so no line draws there. */
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp({ extra: ["js/anatomy-model-male-body.js", "js/anatomy-sculpture.js"],
  exports: ["ANATOMY_MODEL_MALE_BODY", "ANATOMY_REGIONS", "sculptureGroupSeams"] });

const model = app.ANATOMY_MODEL_MALE_BODY;
const bytes = new Uint8Array(Buffer.from(model.data, "base64"));
const muscleOf = model.regions.map(name => app.ANATOMY_REGIONS[name] ?? null);
const groupSeams = app.sculptureGroupSeams(model, bytes, r => muscleOf[r]);
const S = model.vertexBytes;
const own = v => bytes[v * S + 12];
const region = v => bytes[v * S + 10] + bytes[v * S + 13] * 256;
const groupOf = r => muscleOf[r] ?? "#" + r;
const BORDER_FADE = Math.ceil(0.6 / model.seamMax * 255);   // the shader's border is 0 from 0.6 cm in

// Seam vertices (region distance 0) by stored position: the regions that meet there.
const meeting = new Map();
const at = v => Array.from(bytes.subarray(v * S, v * S + 6)).join();
for (let v = 0; v < model.vertexCount; v++) {
  if (own(v) !== 0) continue;
  if (!meeting.has(at(v))) meeting.set(at(v), new Set());
  meeting.get(at(v)).add(region(v));
}
const seamVertices = kind => {
  const out = [];
  for (let v = 0; v < model.vertexCount; v++) {
    if (own(v) !== 0) continue;
    const regions = [...meeting.get(at(v))], groups = new Set(regions.map(groupOf));
    if (kind === "between" ? groups.size > 1 : regions.length > 1 && groups.size === 1) out.push(v);
  }
  return out;
};

describe("Male_Body group seams", () => {
  test("one byte a vertex, never nearer a seam than the region's own", () => {
    expect(groupSeams.length).toBe(model.vertexCount);
    for (let v = 0; v < model.vertexCount; v++) if (groupSeams[v] < own(v)) throw new Error("vertex " + v);
  });

  test("on a seam between two training groups, the outline stays where it was", () => {
    const between = seamVertices("between");
    expect(between.length).toBeGreaterThan(1000);
    expect(between.filter(v => groupSeams[v] !== 0)).toEqual([]);
  });

  test("on a seam inside one group (the forearm's muscles, the quads), no border draws", () => {
    const inside = seamVertices("inside");
    expect(inside.length).toBeGreaterThan(1000);
    // Where a group's inner seam meets another group's edge the border still
    // runs along that edge, so a few vertices near such corners stay close.
    const clear = inside.filter(v => groupSeams[v] > BORDER_FADE).length;
    expect(clear / inside.length).toBeGreaterThan(0.9);
  });
});
