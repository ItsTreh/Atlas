/* The sculpture's packed geometry (js/anatomy-decode.js): unpacked exactly,
   and kept small. A visitor on the web waits for every byte of it before the
   first frame, which opening the page from disk never shows. */
import fs from "node:fs";
import { MeshoptDecoder } from "meshoptimizer";
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp({ extra: ["js/anatomy-model-male-body.js"], exports: ["ANATOMY_MODEL_MALE_BODY"] });
const MODEL = app.ANATOMY_MODEL_MALE_BODY;
const bytes = Buffer.from(app.anatomyModelBytes(MODEL));
const vertexEnd = MODEL.vertexCount * MODEL.vertexBytes;

describe("the packed sculpture", () => {
  test("unpacks to the same bytes as meshoptimizer's own decoder", async () => {
    await MeshoptDecoder.ready;
    const from64 = s => new Uint8Array(Buffer.from(s, "base64"));
    const { stride, vertices, indices } = MODEL.packed;
    const v = new Uint8Array(MODEL.vertexCount * stride), i = new Uint8Array(MODEL.indexCount * 4);
    MeshoptDecoder.decodeVertexBuffer(v, MODEL.vertexCount, stride, from64(vertices));
    MeshoptDecoder.decodeIndexBuffer(i, MODEL.indexCount, 4, from64(indices));
    const tight = Buffer.alloc(vertexEnd);
    for (let k = 0; k < MODEL.vertexCount; k++) tight.set(v.subarray(k * stride, k * stride + MODEL.vertexBytes), k * MODEL.vertexBytes);
    expect(bytes.subarray(0, vertexEnd).equals(tight)).toBe(true);
    expect(MODEL.wideIndices).toBe(true);
    expect(bytes.subarray(vertexEnd).equals(Buffer.from(i))).toBe(true);
  });

  test("damaged data stops with an error, not a broken body", () => {
    const packed = { ...MODEL.packed, vertices: "AAEC/w==" };
    expect(() => app.anatomyModelBytes({ ...MODEL, packed })).toThrow(/damaged/);
  });

  test("base64 decodes the same without the browser's own decoder", () => {
    expect([...app.base64Bytes("AAEC/w==")]).toEqual([0, 1, 2, 255]);
    const without = new Proxy(Uint8Array, { get: (t, k) => k === "fromBase64" ? undefined : t[k] });
    const fallback = new Function("Uint8Array", "atob", app.base64Bytes + "; return base64Bytes;")(without, atob);
    expect([...fallback("AAEC/w==")]).toEqual([0, 1, 2, 255]);
  });

  test("stays light enough to download and to draw", () => {
    // 150,000 triangles and 1.25 MB when set (2026-12-24), from 322,702 and 8.5 MB.
    const size = fs.statSync(new URL("../js/anatomy-model-male-body.js", import.meta.url)).size;
    expect(size).toBeLessThan(1.4 * 1024 * 1024);
    expect(MODEL.indexCount / 3).toBeLessThanOrEqual(160000);
  });
});
