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
