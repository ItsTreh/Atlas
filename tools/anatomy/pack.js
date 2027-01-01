/* Packs the sculpture's geometry for the download: what js/anatomy-decode.js
   unpacks. It writes down only how far each triangle and vertex is from what
   the unpacking would guess, in printable signs that the server's compression
   makes small, and the rest as plain bits. build-authored.mjs runs it and
   checks the unpacked geometry byte for byte.

   A classic script: the build and the tests run it in one scope with
   js/anatomy-decode.js, whose guesses it shares (sculptureVertices). */

/** `bytes` as anatomyModelBytes gives it back; `model` needs vertexCount, indexCount, vertexBytes, wideIndices and bounds. */
function packSculpture(model, bytes) {
  const { vertexCount: n, indexCount, vertexBytes: stride, bounds: { min, max } } = model, P = SCULPTURE_PACK;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), fail = why => { throw new Error("pack.js: " + why); };
  const index = new Int32Array(indexCount), grown = new Int32Array(n * 3).fill(-1);
  for (let i = 0; i < indexCount; i++) index[i] = model.wideIndices ? view.getUint32(n * stride + i * 4, true) : view.getUint16(n * stride + i * 2, true);
  const each = (k, read) => Int32Array.from({ length: n * k }, (_, i) => read(Math.floor(i / k) * stride, i % k));
  const truth = {
    position: each(3, (o, k) => view.getUint16(o + k * 2, true)),
    normal: each(2, (o, k) => view.getInt16(o + 6 + k * 2, true)),
    region: each(1, o => bytes[o + 10]), occlusion: each(1, o => bytes[o + 11]), seam: each(1, o => bytes[o + 12])
  };
  if (each(1, o => bytes[o + 13]).some(Boolean)) fail("more than 256 regions");

  const text = {}, bits = [];
  let held = 0, have = 0;
  const put = (v, count) => { for (let k = count - 1; k >= 0; k--) { held = held << 1 | (v >> k & 1); if (++have === 8) { bits.push(held); held = have = 0; } } };
  const sign = (key, s) => (text[key] ||= []).push(String.fromCharCode(s < 57 ? s + 35 : s + 36));
  const number = (key, v) => {
    if (v < 8) return sign(key, v);
    const more = 29 - Math.clz32(v);                     // all but the three leading bits
    sign(key, (more + 1) * 4 + (v >> more & 3)); put(v & (1 << more) - 1, more);
  };
  const zigzag = d => d < 0 ? -2 * d - 1 : 2 * d;

  /* The triangles, each from the latest open edge that gives its third corner without naming it. */
  const edges = sculptureEdges(indexCount), { from, to, apex, ahead, behind, before } = edges, open = new Map();
  const side = (a, b) => a * n + b, count = (key, by) => open.set(key, (open.get(key) || 0) + by);
  let next = 0;
  for (let i = 0; i < indexCount; i += 3) {
    const T = [index[i], index[i + 1], index[i + 2]], keys = T.map((v, k) => side(v, T[(k + 1) % 3]));
    const on = [0, 0, 0], back = [0, 0, 0];              // the open edge at each side, and how many were opened since
    for (let e = edges.latest(), k = 0, left = keys.filter(key => open.get(key) > 0).length; left; e = before[e], k++) {
      const turn = keys.indexOf(side(from[e], to[e]));
      if (turn >= 0 && !on[turn]) { on[turn] = e; back[turn] = k; left--; }
    }
    const ways = [0, 1, 2].filter(turn => on[turn]).map(turn => {
      const e = on[turn], c = T[(turn + 2) % 3], f = on[(turn + 1) % 3], g = on[(turn + 2) % 3];
      const kind = c === next ? P.next : f && f === ahead[e] && (!g || g === behind[e] && g === ahead[f]) ? P.ahead :
                   g && !f && g === behind[e] ? P.behind : P.named;
      return { turn, e, c, f, g, kind, back: back[turn] };
    }).sort((x, y) => (x.kind === P.named) - (y.kind === P.named) || x.back - y.back);
    if (ways.length) {
      const { turn, e, c, f, g, kind, back: k } = ways[0], rest = turn * 4 + kind;
      if (k < P.near) sign("triangles", k * 12 + rest);
      else { sign("triangles", P.far); number("far", k - P.near); put(rest, 4); }
      if (kind === P.next) { grown.set([from[e], to[e], apex[e]], next++ * 3); edges.reach(e, c, 0, 0); }
      else if (kind === P.ahead) edges.fold(e);
      else if (kind === P.behind) edges.foldBack(e);
      else {
        number("far", next - 1 - c);
        for (const at of [1, 2]) if (on[(turn + at) % 3]) { put(1, 1); number("far", back[(turn + at) % 3]); } else put(0, 1);
        edges.reach(e, c, f, g);
      }
    } else {
      sign("triangles", P.loose);
      let known = false;
      for (const v of T) if (v === next) { put(0, 1); next++; } else { put(1, 1); number("far", next - 1 - v); known = true; }
      if (!known) put(truth.region[T[0]], 8);
      edges.start(...T);
    }
    keys.forEach((key, k) => { if (on[k]) count(key, -1); else count(side(T[(k + 1) % 3], T[k]), 1); });
  }

  /* The vertices. One on a border, on the same spot as an earlier one, is its copy. */
  const border = sculptureBorder(edges, n), first = new Map(), origin = new Int32Array(n);
  for (let v = 0; v < n; v++) {
    const key = truth.position.subarray(v * 3, v * 3 + 3).join(), o = first.get(key);
    if (o === undefined) first.set(key, v);
    origin[v] = o !== undefined && border[v] ? o : v;
    if (border[v] && truth.seam[v]) fail("a border vertex off the seam");
  }
  const same = (v, o) => truth.normal[v * 2] === truth.normal[o * 2] && truth.normal[v * 2 + 1] === truth.normal[o * 2 + 1] && truth.occlusion[v] === truth.occlusion[o];
  const stream = (key, truthAt) => ({ near(guess, place) { const v = truthAt(place); number(key, zigzag(v - guess)); return v; } });
  const of = (key, field) => stream(key, place => truth[field][place]);
  let naming = false;                                    // first whether it is a copy, then of which
  sculptureVertices({ vertexCount: n, index, border, grown, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
                      position: new Int32Array(n * 3), normal: new Int32Array(n * 2), occlusion: new Uint8Array(n), seam: new Uint8Array(n) }, {
    copies: stream("copies", v => { if (naming) { naming = false; return origin[v]; } naming = origin[v] !== v; return +naming; }),
    across: of("across", "position"), beside: of("beside", "position"), height: of("height", "position"),
    copied: stream("copied", v => +!same(v, origin[v])),
    normalX: of("normalX", "normal"), normalY: of("normalY", "normal"), occlusion: of("occlusion", "occlusion"), seam: of("seam", "seam")
  });
  while (have) put(0, 1);
  let binary = "";
  for (const b of bits) binary += String.fromCharCode(b);
  return { ...Object.fromEntries(Object.entries(text).map(([k, s]) => [k, s.join("")])), bits: btoa(binary) };
}
