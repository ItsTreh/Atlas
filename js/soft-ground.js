/* ===========================================================================
   Soft ground that takes footprints: the floor of Nutrition's "How much do
   you move?" step (js/nutrition-walk.js has the prints).

   Two passes. press() works out how high the ground stands everywhere: each
   print pushes in the sculpture's own sole (js/marble-sole.js) and raises a
   low rim round it, and ground walked over again and again sinks as a whole.
   see() films that ground through the stage's camera, lit low from the left.

   Only what differs from flat ground is drawn, as shade or as light, so
   untouched ground is exactly the page. Lengths are in cm.

   It needs WebGL2 that can draw into half floats; without it the constructor
   throws and the step does without its prints.
   ========================================================================= */
const GROUND_QUAD = `#version 300 es
in vec4 aAt; in vec2 aHow;            // the print's place and heading; which foot, how deep
uniform vec3 uBox; uniform vec2 uHalf;
out vec2 vP; out float vDeep;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., h = aAt.zw;
  vP = q * uHalf; vDeep = aHow.y;
  vec2 w = aAt.xy + vec2(-h.y, h.x) * vP.x * aHow.x + h * vP.y;
  gl_Position = vec4((w - uBox.xy) / uBox.z * 2., 0., 1.);
}`;

/* A print: pressed in with a rounded lip (r), and the rim of what it pushed out (g, kept negative so that MIN keeps the highest). */
const GROUND_PRESS = `#version 300 es
precision highp float;
in vec2 vP; in float vDeep;
uniform sampler2D uSole; uniform vec2 uHalf; uniform float uSlope;
out vec4 o;
void main() {
  if (vDeep < .01) discard;
  float c = texture(uSole, vP / uHalf * .5 + .5).r - vDeep, away = c / uSlope;
  float press = -.5 * (sqrt(c * c + .16) - c), rim = .2 * vDeep * smoothstep(-.6, .9, away) * exp(-max(away, 0.) * .62);
  vec2 e = abs(vP) / uHalf; float edge = 1. - smoothstep(.8, .99, max(e.x, e.y));
  o = vec4(press * edge, -rim * edge, 0., 0.);
}`;

const GROUND_WEAR = `#version 300 es
precision highp float;
in vec2 vP; in float vDeep;
uniform vec2 uHalf;
out vec4 o;
void main() { float r = length(vP / uHalf); o = vec4(vDeep * exp(-r * r * 4.) * (1. - smoothstep(.8, 1., r)), 0., 0., 0.); }`;

const GROUND_SCREEN = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const GROUND_SEE = `#version 300 es
precision highp float;
uniform sampler2D uMap, uWear;
uniform vec3 uBox, uEye, uAhead, uRight, uUp, uLight, uLens;
uniform vec4 uPlate;
uniform float uCells, uDark;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y) - .5;
}
vec2 cell(vec2 w) { return (w - uBox.xy) / uBox.z + .5; }
float worn(vec2 t) { float s = min(texture(uWear, t).r, 1.); return 2.6 * s * s * (3. - 2. * s); }
// How high the ground stands at w before it is roughened, and how rough it is there.
vec2 pressed(vec2 w, float l) {
  vec2 t = cell(w);
  if (t.x < 0. || t.y < 0. || t.x > 1. || t.y > 1.) return vec2(0.);
  vec2 m = textureLod(uMap, t, l).rg;
  float s = worn(t);
  return vec2(m.r - m.g * smoothstep(-1.4, -.1, m.r) - s, clamp(-m.r * .6 - m.g * 2. + s * .5, 0., 1.));
}
// Ground that was stepped on is never quite smooth: up to ROUGH higher or lower.
float rough(vec2 w, vec2 g) { return g.y > 0. ? g.x + g.y * (noise(w * .3) * .3 + noise(w * 1.1) * .1 + noise(w * 3.6) * .035) : g.x; }
float ground(vec2 w, float l) { return rough(w, pressed(w, l)); }
/* Most of the work is asking whether a point is under the ground, and the
   roughness is most of that: it is worked out only where it could change the
   answer. No ground stands higher than TOP (a rim is at most a fifth of the
   deepest print: tests/soft-ground.test.js). */
const float ROUGH = .22, TOP = .9;
bool under(vec3 q) {
  if (q.y > TOP) return false;
  vec2 g = pressed(q.xz, 0.);
  return abs(q.y - g.x) > ROUGH * g.y ? q.y < g.x : q.y < rough(q.xz, g);
}
void main() {
  vec2 p = vec2((gl_FragCoord.x - uPlate.x) / uPlate.z, (uPlate.w - gl_FragCoord.y - uPlate.y) / uPlate.z);
  vec3 d = normalize(uAhead + uRight * (p.x - uLens.x) / uLens.z + uUp * (uLens.y - p.y) / uLens.z);
  if (d.y > -.03) discard;
  // Nothing pressed in near here: flat ground, which is the page.
  vec2 flat0 = cell((uEye - d * uEye.y / d.y).xz);
  if (max(abs(flat0.x - .5), abs(flat0.y - .5)) > .5) discard;
  vec2 about = textureLod(uMap, flat0, log2(uCells / uBox.z * 24.)).rg;
  if (-about.r - about.g < 1e-4 && worn(flat0) < 1e-3) discard;

  float t0 = (1.2 - uEye.y) / d.y, t1 = (-6.5 - uEye.y) / d.y, st = (t1 - t0) / 40., t = t0; vec3 q;
  for (int i = 0; i < 40; i++) { q = uEye + d * t; if (under(q)) break; t += st; }
  float a = t - st, b = t;
  for (int i = 0; i < 6; i++) { float m = (a + b) * .5; q = uEye + d * m; if (under(q)) b = m; else a = m; }
  q = uEye + d * b;
  float h = ground(q.xz, 0.), e = max(b / uLens.z / uPlate.z, .16) * 1.1, l = log2(max(1., e / 1.1 * uCells / uBox.z));
  vec3 n = normalize(vec3(ground(q.xz - vec2(e, 0), l) - ground(q.xz + vec2(e, 0), l), 2. * e, ground(q.xz - vec2(0, e), l) - ground(q.xz + vec2(0, e), l)));

  float lit = 1.;
  for (int i = 1; i <= 22; i++) {
    float s = float(i) * float(i) * .035 + .12, soft = .07 + s * .12; vec3 r = q + uLight * s;
    if (r.y > TOP) break;                                    // over everything, and rising
    vec2 g = pressed(r.xz, 1.);
    if (g.x + ROUGH * g.y < r.y) continue;                         // in the light here, however rough
    if (g.x - ROUGH * g.y - r.y > soft) { lit = 0.; break; }       // in the dark, and it can't get darker
    lit = min(lit, 1. - clamp((rough(r.xz, g) - r.y) / soft, 0., 1.));
  }
  float wide = log2(uCells / uBox.z);   // the levels a cell is about 6 cm and 2 cm at
  float open = 1. - clamp((ground(q.xz, wide + 2.57) - h) * .16, 0., .42) - clamp((ground(q.xz, wide + 1.07) - h) * .14, 0., .3);
  float k = max(0., dot(n, uLight)) / uLight.y, v = (.44 * (.6 + .4 * n.y) + .56 * k * lit) * open - 1.;
  v = mix(v, 0., smoothstep(uBox.z * .45, uBox.z * .5, max(abs(q.x - uBox.x), abs(q.z - uBox.y))));

  vec3 ink = mix(vec3(.20, .165, .125), vec3(0.), uDark), chalk = mix(vec3(1.), vec3(.78, .73, .65), uDark);
  float s = v < 0. ? (1. - pow(1. + max(v, -1.), mix(.92, 1.6, uDark))) * mix(.86, .95, uDark) : 0., g = v > 0. ? min(1., v * mix(1.1, 1.25, uDark)) : 0.;
  o = vec4(ink * s + chalk * g, max(s, g));
}`;

/** Pressing the prints in, how worn the way is, and the ground as it is seen: a vertex and a fragment shader each. */
const GROUND_PROGRAMS = [[GROUND_QUAD, GROUND_PRESS], [GROUND_QUAD, GROUND_WEAR], [GROUND_SCREEN, GROUND_SEE]];

class SoftGround {
  /**
   * `sole` is MARBLE_SOLE, `cells` how many the ground is worked out in from
   * side to side. `changed` is called when the browser has taken the drawing
   * away or given it back: everything must be pressed and seen again.
   * `begun` is what begin() gave for this canvas, if it was called.
   */
  constructor(canvas, sole, cells, changed = () => {}, begun = null) {
    this.canvas = canvas; this.sole = sole; this.want = cells;
    this.gl = SoftGround.context(canvas); this.begun = begun;
    if (!this.gl) throw new Error("no WebGL2");
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); this.ready = false; changed(); });
    canvas.addEventListener("webglcontextrestored", () => { try { this.build(); } catch { this.ready = false; } changed(); });
    this.build();
  }

  static context(canvas) { return canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false }); }
  /**
   * Starts the browser on the three programs a ground is drawn with, for a
   * page that has a moment to spare before it needs one: they can take it half
   * a second, which building the ground at once would stand still for. Wait
   * until ready() is true, then hand this to the constructor. Null without WebGL2.
   */
  static begin(canvas) {
    const gl = SoftGround.context(canvas); if (!gl) return null;
    return { gl, ext: gl.getExtension("KHR_parallel_shader_compile"), programs: GROUND_PROGRAMS.map(([v, f]) => SoftGround.start(gl, v, f)) };
  }
  static ready({ gl, ext, programs }) { return !ext || gl.isContextLost() || programs.every(p => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)); }
  /** A program the browser has been given to make, not asked about yet. */
  static start(gl, vertex, fragment) {
    const p = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, "aAt"); gl.bindAttribLocation(p, 1, "aHow"); gl.linkProgram(p);
    return p;
  }

  build() {
    const gl = this.gl, S = this.sole;
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no half-float drawing");
    this.cells = Math.min(this.want, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const texture = (format, w, h, from, type, data, min) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, from, type, data);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const target = t => {
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("no half-float drawing");
      return f;
    };
    const bytes = Uint8Array.from(atob(S.data), c => c.charCodeAt(0));
    this.soleMap = texture(gl.R16F, S.w, S.h, gl.RED, gl.FLOAT, Float32Array.from(new Uint16Array(bytes.buffer), v => v / 65535 * S.most), gl.LINEAR);
    // The ground itself is up to 90 MB of the graphics card: held from the first press until rest().
    this.map = null;
    this.lay = () => { this.map = texture(gl.RG16F, this.cells, this.cells, gl.RG, gl.HALF_FLOAT, null, gl.LINEAR_MIPMAP_LINEAR); this.mapAt = target(this.map); };
    this.lay();
    this.wear = texture(gl.R16F, 256, 256, gl.RED, gl.HALF_FLOAT, null, gl.LINEAR); this.wearAt = target(this.wear);
    const early = this.begun && !gl.isContextLost() ? this.begun.programs : []; this.begun = null;      // a context given back wants new ones
    [this.pressing, this.wearing, this.seeing] = GROUND_PROGRAMS.map(([v, f], i) => this.program(early[i] || SoftGround.start(gl, v, f)));
    this.prints = gl.createBuffer(); this.printsOf = gl.createVertexArray(); this.nothing = gl.createVertexArray();
    this.ready = true;
  }
  program(p) {
    const gl = this.gl;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("ground shader: " + [...gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p)].filter(Boolean).join(" "));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }

  /** Presses `prints` (NUTRITION_WALK.lay(), each with how far in it is, `a` 0 to 1) into flat ground, the square `box` ([x, z, size]). */
  press(prints, box) {
    if (!this.ready) return;
    const gl = this.gl, S = this.sole, on = prints.filter(p => p.a > .01), rows = depth => new Float32Array(on.flatMap(p => [p.x, p.z, p.hx, p.hz, p.left ? 1 : -1, depth(p) * p.a]));
    if (!this.map) this.lay();
    this.box = box;
    gl.bindVertexArray(this.printsOf); gl.bindBuffer(gl.ARRAY_BUFFER, this.prints);
    for (const [i, size, from] of [[0, 4, 0], [1, 2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 24, from); gl.vertexAttribDivisor(i, 1); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
    const pass = ({ p, u }, at, cells, blend, half, depth) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, at); gl.viewport(0, 0, cells, cells); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(p); gl.blendEquation(blend); gl.uniform3fv(u.uBox, box); gl.uniform2f(u.uHalf, ...half);
      if (u.uSole) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.soleMap); gl.uniform1i(u.uSole, 0); gl.uniform1f(u.uSlope, S.slope); }
      gl.bufferData(gl.ARRAY_BUFFER, rows(depth), gl.DYNAMIC_DRAW);
      if (on.length) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, on.length);
    };
    pass(this.pressing, this.mapAt, this.cells, gl.MIN, [S.w / S.k / 2, S.h / S.k / 2], p => p.deep);
    pass(this.wearing, this.wearAt, 256, gl.FUNC_ADD, [62, 62], p => p.wear);
    gl.bindTexture(gl.TEXTURE_2D, this.map); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND);
  }

  /** Films it into a W x H canvas through MEASURE_RING.view(). `plate` is [left, top, scale] in canvas px. */
  see(view, plate, W, H, dark) {
    if (!this.ready || !this.box || !this.map) return;
    const gl = this.gl, { p, u } = this.seeing;
    this.size(W, H);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(p); gl.bindVertexArray(this.nothing);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.wear); gl.uniform1i(u.uWear, 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.map); gl.uniform1i(u.uMap, 0);
    for (const [name, v] of [["uBox", this.box], ["uEye", view.C], ["uAhead", view.F], ["uRight", view.R], ["uUp", view.U], ["uLight", this.light(view, dark)], ["uLens", [view.cx, view.cy, view.f]]]) gl.uniform3fv(u[name], v);
    gl.uniform4f(u.uPlate, ...plate, H); gl.uniform1f(u.uCells, this.cells); gl.uniform1f(u.uDark, dark ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** The light comes from the left and behind, wherever the camera stands; lower in the dark, where shade alone would not show. */
  light({ R, F }, dark) {
    const v = [-.62, dark ? .36 : .56, -.42], l = Math.hypot(...v), flat = Math.hypot(F[0], F[2]);
    return [(R[0] * v[0] - F[0] / flat * v[2]) / l, v[1] / l, (R[2] * v[0] - F[2] / flat * v[2]) / l];
  }
  size(W, H) { const c = this.canvas; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } }
  /** Nothing to see: wipes the picture and keeps everything, so it costs nothing in the middle of a move. */
  clear() { if (!this.ready) return; const gl = this.gl; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  /** Nothing to see until the next press: gives back the drawing and the ground, and keeps the programs. */
  rest() {
    this.size(0, 0);
    if (!this.ready || !this.map) return;
    this.gl.deleteFramebuffer(this.mapAt); this.gl.deleteTexture(this.map); this.map = this.mapAt = null;
  }
}
