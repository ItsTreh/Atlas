/* ===========================================================================
   Unpacks the sculpture's geometry.

   js/anatomy-model-male-body.js holds its triangles and vertices as the small
   surprises left over once each is guessed from what came before it
   (tools/anatomy/pack.js packs them), so a visitor downloads about a fifth of
   their size. Nothing is lost: anatomyModelBytes gives back exactly the bytes
   the build packed.

   - The triangles: each grows from an open edge of those before it, nearly
     always one of the latest, and ends at a new vertex or closes the gap
     beside it (sculptureTriangles).
   - The vertices: where regions meet, each region has its own copy of the
     border, so a copy only names its original. Every other position is
     guessed by carrying the neighbouring triangles on, the normal from the
     faces round it, occlusion and seam from the neighbours
     (sculptureVertices, which the packer runs too, so both guess alike).

   The guesses use only + - * / and Math.sqrt and Math.round, whose results
   every browser agrees on to the last bit.
   ========================================================================= */

/** A base64 string as bytes: by the browser's own decoder where it has one (Uint8Array.fromBase64, several times faster), else through atob. */
function base64Bytes(data) {
  if (typeof Uint8Array.fromBase64 === "function") return Uint8Array.fromBase64(data);
  const text = atob(data), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes;
}

/* A triangle's sign: which open edge it grows from (counted back from the
   latest), which of its corners starts that edge, and its third vertex. */
const SCULPTURE_PACK = Object.freeze({
  near: 7,                                       // edges counted back in the sign itself
  far: 84, loose: 85,                            // farther back; on no open edge
  next: 0, ahead: 1, behind: 2, named: 3         // the third vertex: new, along the open edge, before it, or by number
});

function sculptureDamaged() { throw new Error("The sculpture's packed data is damaged"); }

/**
 * The edges still open to a neighbour, each linked to the next round its hole
 * and, as `before`, to the one opened before it. 0 is no edge. A triangle a b c
 * that closes the open edge a → b leaves a → c → b in its place.
 */
function sculptureEdges(most) {
  const list = () => new Int32Array(most + 1);          // room for all; few are ever open at once, and only those take memory
  const from = list(), to = list(), apex = list();      // an edge's ends, and the third corner of the triangle that opened it
  const ahead = list(), behind = list(), before = list(), after = list();
  let last = 0, made = 0, free = 0;
  const open = (a, b, c) => {
    let e = free;
    if (e) free = before[e];
    else if ((e = ++made) > most) sculptureDamaged();
    from[e] = a; to[e] = b; apex[e] = c;
    before[e] = last; after[e] = 0;
    after[last] = e;
    return last = e;
  };
  const close = e => {
    const was = before[e], then = after[e];
    if (then) before[then] = was; else last = was;
    after[was] = then;
    before[e] = free; free = e;
  };
  const link = (e, f) => { ahead[e] = f; behind[f] = e; };
  /** Two open edges found to be one: both close, and what is left of their holes joins up. */
  const meet = (e, f) => {
    const p = behind[e], n = ahead[e], q = behind[f], m = ahead[f];
    if (f !== p) link(p, m);
    if (f !== n) link(q, n);
    close(e); close(f);
  };
  return {
    from, to, apex, ahead, behind, before, latest: () => last,
    /** A triangle on no open edge. */
    start(a, b, c) { const x = open(b, a, c), y = open(c, b, a), z = open(a, c, b); link(z, y); link(y, x); link(x, z); },
    /** One on `e` with its third corner anywhere, closing f (b → c) and g (c → a) too where they are open. */
    reach(e, c, f, g) {
      const a = from[e], b = to[e], p = behind[e], n = ahead[e];
      close(e);
      const x = open(c, b, a), y = open(a, c, b);
      link(p, y); link(y, x); link(x, n);
      if (f) meet(x, f);
      if (g) meet(y, g);
    },
    /** One that also closes the edge ahead (the whole hole, where it has three sides), */
    fold(e) {
      const a = from[e], b = to[e], p = behind[e], n = ahead[e], m = ahead[n], c = to[n];
      close(e); close(n);
      if (m === p) { close(p); return; }
      const y = open(a, c, b);
      link(p, y); link(y, m);
    },
    /** or the one behind. */
    foldBack(e) {
      const a = from[e], b = to[e], p = behind[e], n = ahead[e], q = behind[p], c = from[p];
      close(e); close(p);
      const x = open(c, b, a);
      link(q, x); link(x, n);
    }
  };
}

/** Plain bits, several at a time. */
class SculptureBits {
  constructor(data) { this.bytes = base64Bytes(data); this.at = 0; this.held = 0; this.have = 0; }
  take(n) {
    while (this.have < n) {
      if (this.at >= this.bytes.length) sculptureDamaged();
      this.held = this.held << 8 | this.bytes[this.at++]; this.have += 8;
    }
    this.have -= n;
    const v = this.held >>> this.have;
    this.held &= (1 << this.have) - 1;
    return v;
  }
}

/** One of the packed strings, read a sign at a time; what a sign can't hold comes from `bits`. */
class SculptureSigns {
  constructor(text, bits) { this.text = text; this.at = 0; this.bits = bits; }
  sign() {
    const c = this.text.charCodeAt(this.at++);
    if (!(c > 34)) sculptureDamaged();           // also past the end (NaN)
    return c > 92 ? c - 36 : c - 35;             // " and \ are left out
  }
  /** Small numbers are their own sign; larger ones give their size and two leading bits, the rest plain. */
  number() {
    const s = this.sign();
    if (s < 8) return s;
    const more = (s >> 2) - 1;
    if (more > 16) sculptureDamaged();
    return (4 + (s & 3)) * (1 << more) + this.bits.take(more);
  }
  /** The true value, from the guess and the surprise written here. */
  near(guess) { const x = this.number(); return x & 1 ? guess - (x + 1 >> 1) : guess + (x >> 1); }
}

/** The triangles into `index`, each vertex's region, and in `grown` the edge it grew from and the corner behind that (three a vertex, -1 for none). */
function sculptureTriangles({ triangles, far, bits }, index, vertexCount, region, grown) {
  const P = SCULPTURE_PACK, edges = sculptureEdges(index.length), corner = [0, 0, 0];
  const { from, to, before, apex, ahead, behind, start, reach, fold, foldBack } = edges;
  let next = 0;
  const old = () => { const v = next - 1 - far.number(); if (v < 0) sculptureDamaged(); return v; };
  const edge = back => { let e = edges.latest(); while (back-- && e) e = before[e]; return e || sculptureDamaged(); };
  /** On no open edge: the first of a region's patch, or one that touches the others at a corner. */
  const loose = i => {
    let r = -1;
    for (let k = 0; k < 3; k++) {
      if (bits.take(1)) r = region[corner[k] = old()];
      else { grown[next * 3] = -1; corner[k] = next++; }
    }
    if (r < 0) r = bits.take(8);
    for (let k = 0; k < 3; k++) region[index[i + k] = corner[k]] = r;
    start(corner[0], corner[1], corner[2]);
  };
  const grow = (i, e, turn, kind) => {
    const a = from[e], b = to[e];
    let c;
    if (kind === P.next) {
      c = next++; region[c] = region[a];
      const g = c * 3; grown[g] = a; grown[g + 1] = b; grown[g + 2] = apex[e];
      reach(e, c, 0, 0);
    }
    else if (kind === P.ahead) { c = to[ahead[e]]; fold(e); }
    else if (kind === P.behind) { c = from[behind[e]]; foldBack(e); }
    else { c = old(); reach(e, c, bits.take(1) ? edge(far.number()) : 0, bits.take(1) ? edge(far.number()) : 0); }
    index[i + turn] = a; index[i + (turn === 2 ? 0 : turn + 1)] = b; index[i + (turn === 0 ? 2 : turn - 1)] = c;
  };
  for (let i = 0; i < index.length; i += 3) {
    const s = triangles.sign();
    if (s < P.far) grow(i, edge(s / 12 | 0), s % 12 >> 2, s & 3);
    else if (s === P.far) { const e = edge(P.near + far.number()), rest = bits.take(4); grow(i, e, rest >> 2, rest & 3); }
    else loose(i);
    if (next > vertexCount) sculptureDamaged();
  }
  if (next !== vertexCount) sculptureDamaged();
  return edges;
}

/** The vertices that lie on an edge still open at the end: a region's border. */
function sculptureBorder(edges, vertexCount) {
  const border = new Uint8Array(vertexCount);
  for (let e = edges.latest(); e; e = edges.before[e]) border[edges.from[e]] = border[edges.to[e]] = 1;
  return border;
}

/**
 * Fills `mesh` (position, normal, occlusion, seam), vertex by vertex. Each
 * value is asked of its stream, near(guess, place): unpacking adds the
 * surprise written there to the guess; packing writes the surprise down and
 * answers with the true value at that place. So both guess from the same
 * numbers. A step of each kind is a function of its own: the browser makes
 * those fast after a few hundred vertices, one long loop only near its end.
 */
function sculptureVertices(mesh, streams) {
  const { vertexCount: n, index, border, size: [sx, sy, sz], grown, position: P, normal, occlusion, seam } = mesh, T = index.length;
  // A border vertex may be another region's copy of an earlier one, named by its distance from the last one named.
  const origin = new Int32Array(n), { copies } = streams;
  for (let v = 0, last = 0; v < n; v++) {
    origin[v] = v;
    if (!border[v] || !copies.near(0, v)) continue;
    origin[v] = last = copies.near(last, v);
    if (!(last >= 0 && last < v && origin[last] === last)) sculptureDamaged();
  }
  /* Positions. Each vertex continues the triangle behind the edge it grew
     from, a little short of a full parallelogram (simplified faces vary). The
     coordinate most along that triangle's normal comes last, guessed again
     from the other two and its plane. */
  const { across, beside, height } = streams, REACH = 0.5;
  const place = v => {
    const X = v * 3, Y = X + 1, Z = X + 2;
    let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0;
    if (grown[X] >= 0) {
      const A = grown[X] * 3, B = grown[Y] * 3, O = grown[Z] * 3;
      const bx = P[B], by = P[B + 1], bz = P[B + 2], mx = (P[A] + bx) / 2, my = (P[A + 1] + by) / 2, mz = (P[A + 2] + bz) / 2;
      const ox = P[O], oy = P[O + 1], oz = P[O + 2], px = mx - ox, py = my - oy, pz = mz - oz;
      x = Math.round(mx + REACH * px); y = Math.round(my + REACH * py); z = Math.round(mz + REACH * pz);
      const ux = (bx - ox) * sx, uy = (by - oy) * sy, uz = (bz - oz) * sz, wx = px * sx, wy = py * sy, wz = pz * sz;
      nx = (uy * wz - uz * wy) * sx; ny = (uz * wx - ux * wz) * sy; nz = (ux * wy - uy * wx) * sz;
    } else if (v) { x = P[X - 3]; y = P[X - 2]; z = P[X - 1]; }
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    if (ax >= ay && ax >= az) {
      P[Y] = across.near(y, Y); P[Z] = beside.near(z, Z);
      P[X] = height.near(ax ? Math.round(x - (ny * (P[Y] - y) + nz * (P[Z] - z)) / nx) : x, X);
    } else if (ay >= az) {
      P[Z] = across.near(z, Z); P[X] = beside.near(x, X);
      P[Y] = height.near(Math.round(y - (nz * (P[Z] - z) + nx * (P[X] - x)) / ny), Y);
    } else {
      P[X] = across.near(x, X); P[Y] = beside.near(y, Y);
      P[Z] = height.near(Math.round(z - (nx * (P[X] - x) + ny * (P[Y] - y)) / nz), Z);
    }
  };
  for (let v = 0; v < n; v++) {
    if (origin[v] === v) place(v);
    else for (let k = 0; k < 3; k++) P[v * 3 + k] = P[origin[v] * 3 + k];
  }

  // The faces round each vertex, a short-sided corner counting for more.
  const faces = new Float64Array(n * 3);
  const add = (a, fx, fy, fz, w) => { faces[a] += fx * w; faces[a + 1] += fy * w; faces[a + 2] += fz * w; };
  const face = (a, b, c) => {
    const ux = (P[b] - P[a]) * sx, uy = (P[b + 1] - P[a + 1]) * sy, uz = (P[b + 2] - P[a + 2]) * sz;
    const wx = (P[c] - P[a]) * sx, wy = (P[c + 1] - P[a + 1]) * sy, wz = (P[c + 2] - P[a + 2]) * sz;
    const vx = wx - ux, vy = wy - uy, vz = wz - uz;
    const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
    const ab = ux * ux + uy * uy + uz * uz || 1, ca = wx * wx + wy * wy + wz * wz || 1, bc = vx * vx + vy * vy + vz * vz || 1;
    const w = 1 / (ab * bc * ca);
    add(a, fx, fy, fz, bc * w); add(b, fx, fy, fz, ca * w); add(c, fx, fy, fz, ab * w);
  };
  for (let i = 0; i < T; i += 3) face(origin[index[i]] * 3, origin[index[i + 1]] * 3, origin[index[i + 2]] * 3);

  /* Normals, in the model's octahedral form, from those faces; occlusion and
     seam from the neighbours already known. A copy is mostly its original
     again, and on a border the seam is 0. */
  const { copied, normalX, normalY, occlusion: shade, seam: apart } = streams;
  const dress = (v, o) => {
    let x = faces[o * 3], y = faces[o * 3 + 1];
    const z = faces[o * 3 + 2], s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
    x /= s; y /= s;
    if (z < 0) { const was = x; x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(was)) * (y >= 0 ? 1 : -1); }
    normal[v * 2] = normalX.near(Math.round(x * 32767), v * 2);
    normal[v * 2 + 1] = normalY.near(Math.round(y * 32767), v * 2 + 1);
    const a = grown[v * 3], b = grown[v * 3 + 1];
    occlusion[v] = shade.near(a < 0 ? 0 : occlusion[a] + occlusion[b] + 1 >> 1, v);
    seam[v] = border[v] ? 0 : apart.near(a < 0 ? 0 : seam[a] + seam[b] + 1 >> 1, v);
  };
  for (let v = 0; v < n; v++) {
    const o = origin[v];
    if (o === v || copied.near(0, v)) dress(v, o);
    else { normal[v * 2] = normal[o * 2]; normal[v * 2 + 1] = normal[o * 2 + 1]; occlusion[v] = occlusion[o]; seam[v] = 0; }
  }
}

/**
 * A model's geometry as the renderer uploads it: `vertexBytes` a vertex,
 * then the triangles' indices (uint32 with wideIndices, else uint16).
 */
function anatomyModelBytes(model) {
  const { vertexCount, vertexBytes, indexCount, packed, bounds: { min, max } } = model;
  const bits = new SculptureBits(packed.bits), streams = { bits };
  for (const [name, text] of Object.entries(packed)) if (name !== "bits") streams[name] = new SculptureSigns(text, bits);
  const at = vertexCount * vertexBytes, out = new Uint8Array(at + indexCount * (model.wideIndices ? 4 : 2));
  const index = new (model.wideIndices ? Int32Array : Uint16Array)(out.buffer, at);
  const region = new Uint8Array(vertexCount), grown = new Int32Array(vertexCount * 3);
  const border = sculptureBorder(sculptureTriangles(streams, index, vertexCount, region, grown), vertexCount);
  const position = new Uint16Array(vertexCount * 3), normal = new Int16Array(vertexCount * 2);
  const occlusion = new Uint8Array(vertexCount), seam = new Uint8Array(vertexCount);
  sculptureVertices({ vertexCount, index, border, grown, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
                      position, normal, occlusion, seam }, streams);
  const short = new Uint16Array(out.buffer, 0, at >> 1), step = vertexBytes >> 1;
  const write = (v, o) => {
    const p = v * 3;
    short[o] = position[p]; short[o + 1] = position[p + 1]; short[o + 2] = position[p + 2];
    short[o + 3] = normal[v * 2]; short[o + 4] = normal[v * 2 + 1];
    short[o + 5] = region[v] | occlusion[v] << 8; short[o + 6] = seam[v];
  };
  for (let v = 0; v < vertexCount; v++) write(v, v * step);
  return out;
}
