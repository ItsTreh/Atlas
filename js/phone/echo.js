/* The colour behind the marble: bands at set distances from a shape, flat and
   crisp, drawn by one small shader. The shape is the marble's own outline
   (Outline, method.js), taken as the marble is drawn, so it turns with the
   body. The bands stand on a ground line and stop there. */
"use strict";
const Echo = (() => {
  const canvas = document.createElement("canvas");
  canvas.className = "echo";
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  const Q = Outline.Q, FAR = 1e9;
  const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D uField; uniform vec2 uSize; uniform float uDpr; uniform float uW[4]; uniform vec3 uC[4]; uniform float uBase, uDrop;
out vec4 o;
void main(){
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float d = texture(uField, p / uSize).r;
  float e = 0.; vec4 c = vec4(0.); float aa = .75 / uDpr;
  for (int i = 0; i < 4; i++) {
    if (uW[i] < .3) continue;
    float a = e, b = e + uW[i]; e = b;
    float k = (i == 0 || a == 0. ? 1. : smoothstep(a - aa, a + aa, d)) * (1. - smoothstep(b - aa, b + aa, d));
    c = c * (1. - k) + vec4(uC[i], 1.) * k;
  }
  float g = uBase + uDrop * pow(clamp((p.x / uSize.x - .45) / .55, 0., 1.), 2.2); float s = 1. + 1.6 * uDrop / uSize.x * clamp((p.x / uSize.x - .45) / .55, 0., 1.);
  o = c * (1. - smoothstep(g - aa * s, g + aa * s, p.y));
}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  /* The distances are filtered between their points. Many phones can't do that with 32-bit numbers, but every one can with 16. */
  let pr, format;
  let U;
  function begin() {
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindVertexArray(gl.createVertexArray()); const at = {}; U = n => at[n] ||= gl.getUniformLocation(pr, n);
    format = gl.getExtension("OES_texture_float_linear") ? gl.R32F : gl.R16F;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  begin();
  canvas.addEventListener("webglcontextlost", e => e.preventDefault()); canvas.addEventListener("webglcontextrestored", () => { begin(); seen = null; });

  let w = 0, h = 0, f, d, tmp, under, v, z, line, res, seen = null, stood = NaN;      // f: how far each square is from the marble or the ground; d: from the marble alone
  /* One row or column of the exact distance transform (Felzenszwalb and Huttenlocher). */
  function pass(n) {
    let k = 0; v[0] = 0; z[0] = -FAR; z[1] = FAR;
    for (let q = 1; q < n; q++) {
      let s;
      do { const r = v[k]; s = (line[q] + q * q - line[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = FAR;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; res[q] = (q - r) * (q - r) + line[r]; }
  }
  /* floor: the ground's height. The bands follow the marble down to it, turn, and run along it. */
  /* Nor is the ground a ruled line: it falls away behind the marble, so the colour leaves by the foot of the screen. */
  const drop = () => view.h * .42, ground = (x, floor) => floor + drop() * Math.pow(clamp((x / view.w - .45) / .55, 0, 1), 2.2);
  /* True when it has changed: the same outline over the same ground is left as it is. */
  function read(floor) {
    const o = Outline.take(), fresh = o !== seen;
    if (!o || gl.isContextLost() || !fresh && floor === stood) return false;
    if (fresh) { seen = o; if (w !== o.w || h !== o.h) size(o); around(o); }
    stood = floor;
    const K = view.w * .42;
    for (let x = 0; x < w; x++) under[x] = ground((x + .5) * Q, floor);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const b = under[x] - (y + .5) * Q, a = d[i], q = Math.max(0, K - Math.abs(a - b)) / K; f[i] = Math.min(a, b) - q * q * K / 4; }
    gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, gl.RED, gl.FLOAT, f);
    return true;
  }
  function size(o) {
    w = o.w; h = o.h; f = new Float32Array(w * h); d = new Float32Array(w * h); tmp = new Float32Array(w * h); under = new Float64Array(w);
    const m = Math.max(w, h) + 1; v = new Int32Array(m); z = new Float64Array(m + 1); line = new Float64Array(m); res = new Float64Array(m);
  }
  /* How far every square is from the marble. */
  function around(o) {
    const f = d;
    for (let i = 0; i < w * h; i++) { const a = o.a[i] / 255; f[i] = a >= .98 ? 0 : a > .02 ? (1 - a) * (1 - a) : 1e6; }
    // draped: under an arm the outline falls to the ground, rather than turning in to the leg
    for (let y = 0, edge = w; y < h; y++) {
      let x = 0; while (x < w && f[y * w + x] > .3) x++;
      if (edge < w && x > edge + .12) { x = edge + .12; for (let i = Math.ceil(x); i < w && f[y * w + i] > 0; i++) f[y * w + i] = 0; }
      if (x < w) edge = x;
    }
    for (let y = 0, edge = -1; y < h; y++) {      // and the same down its right side
      let x = w - 1; while (x >= 0 && f[y * w + x] > .3) x--;
      if (x >= 0 && edge >= 0 && x < edge - .12) {      // a row with no marble in it is left alone, or it would run across the whole screen
        x = edge - .12; for (let i = Math.floor(x); i >= 0 && f[y * w + i] > 0; i--) f[y * w + i] = 0; }
      if (x >= 0) edge = x;
    }
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) line[y] = f[y * w + x]; pass(h); for (let y = 0; y < h; y++) f[y * w + x] = res[y]; }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) line[x] = f[y * w + x]; pass(w); for (let x = 0; x < w; x++) f[y * w + x] = Math.sqrt(res[x]) * Q; }
    // softened a little, so the outline's grain doesn't show in the bands
    for (let n = 0; n < 3; n++) {
      for (let y = 0, i = 0; y < h; y++) {
        let a = f[i], b = a;
        for (let x = 1; x < w; x++, i++) { const c = f[i + 1]; tmp[i] = (a + 2 * b + c) * .25; a = b; b = c; }
        tmp[i++] = (a + 3 * b) * .25;
      }
      for (let y = 0, i = 0; y < h; y++) {
        const up = y ? -w : 0, dn = y < h - 1 ? w : 0;
        for (let x = 0; x < w; x++, i++) f[i] = (tmp[i + up] + 2 * tmp[i] + tmp[i + dn]) * .25;
      }
    }
  }
  function draw(widths, colours, base) {
    if (!w || gl.isContextLost()) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(view.w * dpr), H = Math.round(view.h * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H);
    gl.uniform2f(U("uSize"), view.w, view.h); gl.uniform1f(U("uDpr"), dpr); gl.uniform1fv(U("uW"), widths); gl.uniform3fv(U("uC"), colours.flat());
    gl.uniform1f(U("uBase"), base); gl.uniform1f(U("uDrop"), drop());
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const field = (x, y) => { const u = clamp(x / Q - .5, 0, w - 1.001), v = clamp(y / Q - .5, 0, h - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * w + i;
    return (f[o] * (1 - a) + f[o + 1] * a) * (1 - b) + (f[o + w] * (1 - a) + f[o + w + 1] * a) * b; };
  /* The line at distance D: in from the screen's left edge along the ground, up
     the marble's side and over the shoulder: what the lettering runs along.
     Walked a step at a time, then evened out, so letters don't crowd at a turn. */
  function contour(D, base) {
    if (!w) return null;
    if (base > view.h * 1.4) return null;
    let x = 0, y = base - 1;
    while (y > 0 && field(x, y) < D) y -= 2;
    if (y <= 0) return null;
    let P = [[x, y]];
    for (let n = 0; n < 420; n++) {
      const e = 5, gx = field(x + e, y) - field(x - e, y), gy = field(x, y + e) - field(x, y - e), l = Math.hypot(gx, gy) || 1;
      x += -gy / l * 5; y += gx / l * 5;
      const off = clamp(field(x, y) - D, -4, 4); x -= gx / l * off; y -= gy / l * off;
      if (x > view.w + 8 || y < 0 || y > base + 4) break;
      P.push([x, y]);
    }
    if (P.length < 3) return null;
    for (let n = 0; n < 16; n++) for (let i = 1, [ax, ay] = P[0]; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], [bx, by] = p; p[0] = (ax + 2 * bx + q[0]) / 4; p[1] = (ay + 2 * by + q[1]) / 4; ax = bx; ay = by; }
    return P;
  }
  const at = (x, y) => w ? f[clamp(Math.floor(y / Q), 0, h - 1) * w + clamp(Math.floor(x / Q), 0, w - 1)] : 1e4;
  return { canvas, read, draw, contour, at };
})();
