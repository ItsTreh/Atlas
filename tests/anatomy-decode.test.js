/* The sculpture's packed geometry (tools/anatomy/pack.js packs it,
   js/anatomy-decode.js unpacks it): unpacked exactly, and kept small. A
   visitor on the web waits for every byte of it before the first frame, which
   opening the page from disk never shows. */
import crypto from "node:crypto";
import fs from "node:fs";
import zlib from "node:zlib";
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp({ extra: ["js/anatomy-model-male-body.js", "tools/anatomy/pack.js"], globals: { btoa },
                      exports: ["ANATOMY_MODEL_MALE_BODY", "packSculpture"] });
const MODEL = app.ANATOMY_MODEL_MALE_BODY;
const bytes = app.anatomyModelBytes(MODEL);

describe("the packed sculpture", () => {
  test("unpacks to exactly the bytes the build had", () => {
    expect(bytes.length).toBe(MODEL.vertexCount * MODEL.vertexBytes + MODEL.indexCount * 4);
    expect(MODEL.wideIndices).toBe(true);
    expect(crypto.createHash("sha256").update(bytes).digest("hex")).toBe(MODEL.unpackedSha256);
  });

  test("is what pack.js makes of those bytes today", () => {
    const packed = app.packSculpture(MODEL, bytes);
    expect(Object.keys(packed)).toEqual(Object.keys(MODEL.packed));
    for (const key of Object.keys(packed)) expect(packed[key] === MODEL.packed[key], key).toBe(true);
  });

  test("damaged data stops with an error, not a broken body", () => {
    for (const key of Object.keys(MODEL.packed)) {
      const packed = { ...MODEL.packed, [key]: key === "bits" ? "AAEC/w==" : MODEL.packed[key].slice(0, 20) };
      expect(() => app.anatomyModelBytes({ ...MODEL, packed }), key).toThrow(/damaged/);
    }
  });

  test("base64 decodes the same without the browser's own decoder", () => {
    expect([...app.base64Bytes("AAEC/w==")]).toEqual([0, 1, 2, 255]);
    const without = new Proxy(Uint8Array, { get: (t, k) => k === "fromBase64" ? undefined : t[k] });
    const fallback = new Function("Uint8Array", "atob", app.base64Bytes + "; return base64Bytes;")(without, atob);
    expect([...fallback("AAEC/w==")]).toEqual([0, 1, 2, 255]);
  });

  test("stays light enough to download and to draw", () => {
    // 150,000 triangles; 651 KB over the network (brotli, 9) and 1.04 MB on disk when set (2027-01-01), from 917 KB and 1.24 MB.
    const file = fs.readFileSync(new URL("../js/anatomy-model-male-body.js", import.meta.url));
    expect(file.length).toBeLessThan(1.1 * 1024 * 1024);
    expect(zlib.brotliCompressSync(file, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }).length).toBeLessThan(680000);
    expect(MODEL.indexCount / 3).toBeLessThanOrEqual(160000);
  });
});

/* Shapes the sculpture hardly has, so the packing isn't only right for this one body. */
describe("any other geometry comes back the same", () => {
  let seed = 7;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  /** Vertices as [x, y, z, region]; the seam is 0 on a border, as the build works it out. */
  const there = (vertices, triangles, { wide = false } = {}) => {
    const order = new Map(), index = triangles.flat().map(v => { if (!order.has(v)) order.set(v, order.size); return order.get(v); });
    const used = [...order.keys()], n = used.length, sides = new Map(), stride = 14;
    for (let i = 0; i < index.length; i++) {           // as the unpacking sees a border: a side no neighbour closed
      const a = index[i], b = index[i % 3 === 2 ? i - 2 : i + 1], held = sides.get(a + "," + b);
      if (held) sides.set(a + "," + b, held - 1); else sides.set(b + "," + a, (sides.get(b + "," + a) || 0) + 1);
    }
    const border = new Set([...sides].filter(([, k]) => k > 0).flatMap(([key]) => key.split(",").map(Number)));
    const data = Buffer.alloc(n * stride + index.length * (wide ? 4 : 2));
    used.forEach((v, at) => {
      const o = at * stride, [x, y, z, region] = vertices[v];
      [x, y, z].forEach((c, k) => data.writeUInt16LE(c, o + k * 2));
      data.writeInt16LE(Math.floor(random() * 65534) - 32767, o + 6); data.writeInt16LE(Math.floor(random() * 65534) - 32767, o + 8);
      data[o + 10] = region; data[o + 11] = random() * 256; data[o + 12] = border.has(at) ? 0 : random() * 256;
    });
    index.forEach((v, i) => wide ? data.writeUInt32LE(v, n * stride + i * 4) : data.writeUInt16LE(v, n * stride + i * 2));
    const model = { vertexCount: n, vertexBytes: stride, indexCount: index.length, wideIndices: wide, bounds: { min: [0, 0, 0], max: [3, 9, 2] } };
    const packed = app.packSculpture(model, new Uint8Array(data));
    return Buffer.from(app.anatomyModelBytes({ ...model, packed })).equals(data);
  };
  const grid = (w, h, region = () => 0) => {
    const at = (x, y) => y * (w + 1) + x, triangles = [];
    const vertices = Array.from({ length: (w + 1) * (h + 1) }, (_, i) => [(i % (w + 1)) * 900 + Math.floor(random() * 500), Math.floor(i / (w + 1)) * 900, Math.floor(random() * 900), region(i)]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) triangles.push([at(x, y), at(x + 1, y), at(x, y + 1)], [at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]);
    return { vertices, triangles };
  };
  const shuffled = list => list.map(t => [random(), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t);

  test("one triangle, and a closed shape with no border", () => {
    expect(there([[0, 0, 0, 3], [65535, 0, 0, 3], [0, 65535, 65535, 3]], [[0, 1, 2]])).toBe(true);
    expect(there([[0, 0, 0, 0], [9, 0, 0, 0], [0, 9, 0, 0], [0, 0, 9, 0]], [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]])).toBe(true);
  });
  test("a sheet whose triangles come in any order, each from any of its corners", () => {
    for (let i = 0; i < 12; i++) {
      const { vertices, triangles } = grid(3 + i, 9);
      const turned = shuffled(triangles).map(t => { const k = Math.floor(random() * 3); return [...t.slice(k), ...t.slice(0, k)]; });
      expect(there(vertices, turned, { wide: i % 2 === 0 }), "sheet " + i).toBe(true);
    }
  });
  test("regions side by side, each with its own copy of the border", () => {
    const a = grid(6, 6), copy = a.vertices.map(v => [...v.slice(0, 3), 9]), n = a.vertices.length;
    const triangles = a.triangles.map((t, i) => i % 12 < 6 ? t : t.map(v => v + n));
    expect(there([...a.vertices, ...copy], triangles)).toBe(true);
  });
  test("a side shared by three triangles, one facing the wrong way, and one given twice", () => {
    const p = Array.from({ length: 6 }, (_, i) => [i * 40, i * i * 90, (i * 7777) % 5000, 1]);
    expect(there(p, [[0, 1, 2], [1, 0, 3], [1, 0, 4], [0, 1, 5], [0, 1, 2], [2, 1, 4]])).toBe(true);
  });
  test("triangles between any vertices at all", () => {
    for (let i = 0; i < 40; i++) {
      const n = 4 + Math.floor(random() * 30), p = Array.from({ length: n }, () => [0, 1, 2].map(() => Math.floor(random() * 65536)).concat(2));
      const some = Array.from({ length: 2 * n }, () => shuffled([...Array(n).keys()]).slice(0, 3));
      expect(there(p, some), "tangle " + i).toBe(true);
    }
  });
});
