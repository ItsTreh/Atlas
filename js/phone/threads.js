/* The marble's own lines as threads. On Make it yours each chosen muscle keeps
   the app's coloured traces, bolder and fixed in the stone: their number no
   longer changes with the camera, only their thickness. A muscle put out has
   its threads pulled from the point touched, each line at its own speed; one
   taken back draws them in again from there. Under a finger they bend.

   The sculpture itself has none of this: it is added to its shader as the
   shader is compiled, on the phone's page only (tests/phone.test.js checks that
   it still fits). Loaded before method.js. */
"use strict";
/* The sculpture's geometry unpacked, once for everything here that reads it. */
let meshOnce = null;
const meshBytes = m => meshOnce || (meshOnce = anatomyModelBytes(m));
const Threads = (() => {
  const source = WebGL2RenderingContext.prototype.shaderSource;
  const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error("threads.js: the sculpture's shader changed near “" + a.slice(0, 50) + "”"); return s.replace(a, () => b); };
  WebGL2RenderingContext.prototype.shaderSource = function (sh, s) {
    if (s.includes("uniform float uTraceVivid;")) {
      s = swap(s, "out vec4 outColor;", `out vec4 outColor;
uniform highp sampler2D uThreads; uniform float uThread, uThreadW; uniform vec2 uQuiet; uniform vec3 uPress;`);
      s = swap(s, "void main() {\n  vec3 n = normalize(vNormal);", `void main() {
  vec4 tAt = texelFetch(uThreads, ivec2(int(vRegionId + 0.5), 0), 0), tInk = texelFetch(uThreads, ivec2(int(vRegionId + 0.5), 1), 0);
  bool threaded = uThread > 0.0 && tInk.a > 0.5;
  vec3 n = normalize(vNormal);`);
      s = swap(s, "if (vMapState == vec3(0.0) && vFocus == 0.0 && uTechnique", "if (!threaded && vMapState == vec3(0.0) && vFocus == 0.0 && uTechnique");
      s = swap(s, "if (!(vMapState == vec3(0.0) && vFocus == 0.0)) {", "if (threaded || !(vMapState == vec3(0.0) && vFocus == 0.0)) {");
      // how far along its thread a point lies from the point touched (the touch, mirrored, works the other side too)
      s = swap(s, "  float along = flow.z;\n", `  float along = flow.z;
  vec3 tp = vec3(abs(tAt.x) * (vSurface.x < 0.0 ? -1.0 : 1.0), tAt.yz);
  vec3 tq = vec3(abs(tp.x), tp.yz) - center.xyz, tv = q - tq;
  float run = abs(clamp(along, -2.0, 2.0) - clamp(dot(tq, axis.xyz) / axis.w, -1.4, 1.4));
  float beside = length(tv - axis.xyz * dot(tv, axis.xyz)) / axis.w;
`);
      s = swap(s, "    along = mix(along, vertical / lengthwise.w, blend);\n", `    along = mix(along, vertical / lengthwise.w, blend);
    float up = abs(clamp(vertical / lengthwise.w, -2.0, 2.0) - clamp(dot(tp - origin.xyz, lengthwise.xyz) / lengthwise.w, -1.4, 1.4));
    float over = abs(lateral - dot(tp - origin.xyz, across.xyz)) / lengthwise.w;
    bool level = isKind(origin.w, KIND_PELVIS) || isKind(origin.w, KIND_SPINE);   // their lines run across the body
    run = mix(run, level ? over : up, blend); beside = mix(beside, level ? up : over, blend);
`);
      s = swap(s, "  float breath = max(hover, selected);", "  float breath = max(max(hover, selected), threaded ? uThread : 0.0);");
      s = swap(s, "  float footprint = max(length(", `  float spun = 0.0, tip = 0.0;
  if (threaded) {
    vec2 o2 = screen - uPress.xy, g2 = vec2(dFdx(phase), -dFdy(phase)) * uDpr;
    phase += 0.5 * uPress.z * exp(-dot(o2, o2) / (78.0 * 78.0)) * dot(g2, o2) / ((length(g2) + 1e-4) * (length(o2) + 14.0));
    float id = floor(phase + 0.5), odd = fract(sin(id * 12.9898 + vRegionId * 4.1) * 43758.5453);
    float far = (run + 0.4 * min(beside, 1.5)) * (0.7 + 0.6 * odd), front = tAt.w;
    float busy = step(0.001, front) * (1.0 - step(5.99, front));
    tip = exp(-pow((far - front) / 0.16, 2.0)) * busy;
    spun = tInk.a > 1.5 ? smoothstep(front - 0.05, front + 0.05, far) : 1.0 - smoothstep(front - 0.05, front + 0.05, far);
    if (front <= 0.001) spun = tInk.a > 1.5 ? 1.0 : 0.0;
    if (front >= 5.99) spun = tInk.a > 1.5 ? 0.0 : 1.0;
    // the loose end swings, less toward the gap between two threads, where one line's speed meets the next's
    phase += 0.3 * tip * sin(odd * 6.28 + far * 5.0) * (1.0 - smoothstep(0.2, 0.45, abs(fract(phase + 0.5) - 0.5)));
    if (abs(vFlowGuide) < 0.5) spun *= smoothstep(0.25, 0.9, abs(vSurface.x));   // open at the midline, not pinched shut
  }
  float footprint = max(length(`);
      s = swap(s, "mix(1.0, sqrt(uMarkWeight), selected);", "mix(1.0, sqrt(uMarkWeight), selected);\n  if (threaded) weight = mix(weight, uThreadW * (1.0 + 0.7 * tip), uThread);");
      s = swap(s, "  float tint = vMapTint, vivid = tint * uTraceVivid;", `  if (threaded) etched = mix(etched, trace * visible * spun * (0.5 + 0.22 * current + 0.3 * tip) * (1.0 - 0.94 * uQuiet.y * (1.0 - smoothstep(uQuiet.x - 26.0, uQuiet.x + 10.0, screen.y))), uThread);
  float tint = vMapTint, vivid = tint * uTraceVivid;`);
      s = swap(s, "  c = mix(c, ink, min(1.0, etched * (1.0 + 0.35 * vivid)));", `  if (threaded) ink = mix(ink, toLinear(tInk.rgb), uThread);
  c = mix(c, ink, min(1.0, etched * (1.0 + 0.35 * vivid * (threaded ? 1.0 - uThread : 1.0))));`);
    }
    return source.call(this, sh, s);
  };

  const N = 512, data = new Float32Array(N * 2 * 4), FULL = 6, MS = 1150, state = new Map();
  const quiet = { y: 0, v: 0, to: 0 };
  const press = { x: 0, y: 0, v: 0, to: 0 };
  let tex = null, show = 0, weight = 1, dirty = true;
  const eased = k => k <= 0 ? 0 : k >= 1 ? FULL : (1 - Math.pow(1 - k, 2.2)) * 4.4;
  /* Which leg is nearer the eye at a turn: 1 the figure's left, -1 its right.
     It changes over a few degrees late, so a small drift never flickers. */
  let shins = null, near = 0;
  function nearLeg(sculpt, az) {
    if (!shins) {
      const m = sculpt.model, b = meshBytes(m), v = new DataView(b.buffer, b.byteOffset, b.byteLength), { min, max } = m.bounds, s = { 1: [0, 0, 0], "-1": [0, 0, 0] };
      for (let i = 0; i < m.vertexCount; i += 40) { const o = i * m.vertexBytes, y = v.getUint16(o + 2, true) / 65535; if (y < .08 || y > .24) continue;
        const x = (v.getUint16(o, true) / 65535 - .5) * (max[0] - min[0]), q = s[x > 0 ? 1 : -1]; q[0] += x; q[1] += min[2] + v.getUint16(o + 4, true) / 65535 * (max[2] - min[2]); q[2]++; }
      shins = [s[1][0] / s[1][2] - s[-1][0] / s[-1][2], s[1][1] / s[1][2] - s[-1][1] / s[-1][2]];
    }
    const a = (az ?? sculpt.live().az) * Math.PI / 180, d = (shins[0] * Math.sin(a) + shins[1] * Math.cos(a)) / Math.hypot(...shins);
    if (az != null) return d > 0 ? 1 : -1;
    if (!near || Math.abs(d) > .06) near = d > 0 ? 1 : -1;
    return near;
  }
  /* Runs the sculpture's own drawing with one leg's triangles only, below the hips,
     and of those only what the eye sees of them with the whole body there. */
  let legs = {};
  function legOnly(sculpt, side, draw) {
    const gl = sculpt.gl;
    if (!legs[side]) {
      const m = sculpt.model, b = meshBytes(m), st = m.vertexBytes, vb = m.vertexCount * st, v = new DataView(b.buffer, b.byteOffset, vb);
      const ix = m.wideIndices ? new Uint32Array(b.slice(vb).buffer) : new Uint16Array(b.slice(vb).buffer), keep = [];
      for (let t = 0; t < m.indexCount; t += 3) { const o = ix[t] * st; if (v.getUint16(o + 2, true) < .5 * 65535 && (v.getUint16(o, true) > 32767) === side > 0) keep.push(ix[t], ix[t + 1], ix[t + 2]); }
      gl.bindVertexArray(null);
      legs[side] = { buffer: gl.createBuffer(), n: keep.length };
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, legs[side].buffer); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(keep), gl.STATIC_DRAW);
    }
    const leg = legs[side];
    gl.drawElements = function (mode, ...all) {
      const whole = legs.whole ||= gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);      // asked for once: every question to the graphics chip waits for it
      gl.colorMask(false, false, false, false);
      WebGL2RenderingContext.prototype.drawElements.call(gl, mode, ...all);
      gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, leg.buffer);
      WebGL2RenderingContext.prototype.drawElements.call(gl, mode, leg.n, gl.UNSIGNED_INT, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, whole); gl.depthFunc(gl.LESS);
    };
    try { draw(); } finally { delete gl.drawElements; }
  }
  /* A phone may take the drawing context away in the background; what was made in it is made again. */
  function renew() { tex = null; legs = {}; dirty = true; }
  /* Before the sculpture draws. */
  function bind(sculpt) {
    const gl = sculpt.gl, p = sculpt.shade && sculpt.shade.p;
    if (!gl || !p) return;
    const u = sculpt.shade.u;
    gl.useProgram(p);
    gl.uniform1f(u.uThread, show); gl.uniform1f(u.uThreadW, weight); gl.uniform3f(u.uPress, press.x, press.y, press.v);
    gl.uniform2f(u.uQuiet, quiet.y, quiet.v); gl.uniform1i(u.uThreads, 7);
    gl.activeTexture(gl.TEXTURE7);
    if (!tex) {
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (dirty) {
      dirty = false;
      sculpt.muscleOf.forEach((id, r) => {
        const s = id && state.get(id);
        data.set(s ? [...s.at, eased(s.k)] : [0, 0, 0, 0], r * 4);
        data.set(s ? [...s.rgb, s.on ? 1 : 2] : [0, 0, 0, 0], (N + r) * 4);
      });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 2, 0, gl.RGBA, gl.FLOAT, data);
    }
    gl.activeTexture(gl.TEXTURE0);
  }
  /* A muscle in or out, from a point on its surface; without one, at once. */
  function set(id, on, rgb, at) {
    const s = state.get(id);
    if (s && s.on === on && !at) return;
    state.set(id, { rgb, on, at: at || [0, 0, 0], k: at ? s && s.k < 1 ? 1 - s.k : 0 : 1 });
    dirty = true;
  }
  /* One step; true while anything moves. */
  function step(dt) {
    let busy = false;
    for (const s of state.values()) if (s.k < 1) { s.k = Math.min(1, s.k + dt * 1000 / MS); busy = dirty = true; }
    if (press.v !== press.to) { press.v += (press.to - press.v) * (1 - Math.exp(-dt / (press.to ? .07 : .2))); if (Math.abs(press.to - press.v) < .01) press.v = press.to; busy = true; }
    if (quiet.v !== quiet.to) { quiet.v += (quiet.to - quiet.v) * (1 - Math.exp(-dt / .16)); if (Math.abs(quiet.to - quiet.v) < .01) quiet.v = quiet.to; busy = true; }
    return busy;
  }
  /* How dark a muscle's lines are drawn. */
  function tone(id, rgb) { const s = state.get(id); if (s && s.rgb.some((v, i) => Math.abs(v - rgb[i]) > .004)) { s.rgb = rgb; dirty = true; return true; } return false; }
  return { bind, renew, tone, nearLeg, legOnly, set, step, press, hush(y) { quiet.to = y ? 1 : 0; if (y) quiet.y += quiet.v < .02 ? y - quiet.y : (y - quiet.y) * .16; }, clear() { state.clear(); dirty = true; },
           get show() { return show; }, set show(v) { show = v; }, set weight(v) { weight = v; } };
})();
