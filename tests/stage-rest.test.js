/* A stage that has been left gives back its canvases (Stages.landed → rest):
   each is the size of the screen, and held through every frame of the others. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const JS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../js");
const app = loadApp({ extra: ["js/render.js", "js/soft-ground.js"], exports: ["emptyCanvases", "SoftGround", "MARBLE_SOLE"],
  globals: { document: { querySelector: () => null, addEventListener() {} } } });

/** A WebGL2 context that says yes to everything, and counts what is made and thrown away. */
function fakeGl() {
  const kept = { Texture: 0, Framebuffer: 0, Program: 0 };
  const gl = new Proxy({}, { get(_, name) {
    if (name === "checkFramebufferStatus") return () => gl.FRAMEBUFFER_COMPLETE;
    if (name === "getParameter") return () => 8192;
    if (name === "getProgramParameter") return (p, what) => what === gl.ACTIVE_UNIFORMS ? 0 : true;
    const made = /^(create|delete)(Texture|Framebuffer|Program)$/.exec(name);
    if (made) return () => { kept[made[2]] += made[1] === "create" ? 1 : -1; return {}; };
    if (/^[A-Z][A-Z0-9_]*$/.test(name)) return name;
    return () => ({});
  } });
  return { gl, kept };
}

describe("a stage that has been left", () => {
  test("its canvases hold nothing, and one never drawn on is left alone", () => {
    const a = { width: 2880, height: 1800 }, b = { width: 0, height: 0 };
    let set = 0;
    Object.defineProperty(b, "width", { get: () => 0, set() { set++; } });
    app.emptyCanvases(a, b);
    expect([a.width, a.height, set]).toEqual([0, 0, 0]);
  });

  test("every view that lays a canvas over the screen gives it back, and draws again once it is arrived at", () => {
    const views = fs.readdirSync(JS).filter(f => /-view\.js$/.test(f)).map(f => fs.readFileSync(path.join(JS, f), "utf8"))
      .filter(s => /Stages\.register\(/.test(s) && /createElement\("canvas"\)/.test(s));
    expect(views.length).toBe(3);
    for (const s of views) {
      expect(s).toMatch(/\n    rest\(\) \{ emptyCanvases\([^)]+\);/);
      // Nothing is drawn, and no canvas given its size again, while the stage can't be seen; the first frame that can be is.
      expect(s).toMatch(/\n    draw\(\) \{\s*if \(!live\(\) \|\| !Stages\.seen\) \{[^}]*drawn = ""; return;/);
      expect(s).toMatch(/drawn = k;[^\n]*\b\w+\.draw\(\);/);
    }
    expect(fs.readFileSync(path.join(JS, "stages.js"), "utf8")).toMatch(/if \(name !== this\.current\) this\.call\("rest", name\);/);
  });

  test("Nutrition's ground gives back its map, keeps its programs, and is laid again at the next press", () => {
    const { gl, kept } = fakeGl();
    const canvas = { width: 0, height: 0, addEventListener() {}, getContext: () => gl };
    const g = new app.SoftGround(canvas, app.MARBLE_SOLE, 4096), full = { ...kept };
    g.press([], [0, 0, 100]);
    g.size(2880, 1800);
    g.rest(); g.rest();
    expect(kept).toEqual({ ...full, Texture: full.Texture - 1, Framebuffer: full.Framebuffer - 1 });
    expect([canvas.width, canvas.height, g.map]).toEqual([0, 0, null]);
    g.press([], [0, 0, 100]);
    expect(kept).toEqual(full);
    expect(g.map).not.toBe(null);
  });
});
