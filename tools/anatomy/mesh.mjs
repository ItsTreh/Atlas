/* How far each vertex is from the nearest region boundary: the renderer
   draws the anatomical seams from it at a constant on-screen width. */

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);

/** Distance from each position to the nearest boundary segment, capped at `cap`. */
export function seamDistances(positions, segments, cap) {
  const cell = cap;
  const grid = new Map();
  const keyOf = (x, y, z) => x + "," + y + "," + z;
  segments.forEach((s, n) => {
    const lo = [0, 1, 2].map(i => Math.floor(Math.min(s[0][i], s[1][i]) / cell));
    const hi = [0, 1, 2].map(i => Math.floor(Math.max(s[0][i], s[1][i]) / cell));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++)
      for (let z = lo[2]; z <= hi[2]; z++) {
        const k = keyOf(x, y, z);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(n);
      }
  });
  const segDist = (p, [a, b]) => {
    const ab = sub(b, a), l2 = dot(ab, ab);
    const t = l2 ? Math.min(1, Math.max(0, dot(sub(p, a), ab) / l2)) : 0;
    return len(sub(p, add(a, mul(ab, t))));
  };
  return positions.map(p => {
    let best = cap;
    const c = p.map(v => Math.floor(v / cell));
    for (let x = c[0] - 1; x <= c[0] + 1; x++) for (let y = c[1] - 1; y <= c[1] + 1; y++)
      for (let z = c[2] - 1; z <= c[2] + 1; z++) {
        const list = grid.get(keyOf(x, y, z));
        if (list) for (const n of list) best = Math.min(best, segDist(p, segments[n]));
      }
    return best;
  });
}
