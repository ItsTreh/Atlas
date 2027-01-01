/* The cartography's flow: how the surface traces run over each region. It is
 * worked out when the model is built (tools/anatomy/flow.js) and unpacked here.
 * Classic script, no DOM or imports.
 */

/* How a flow guide draws its curves, by name. The fragment shader gets
 * them as KIND_* defines (flowGuideDefines), so the two sides share names,
 * never bare numbers. The values only need to be distinct and positive.
 *   pelvis     a fan rising from the pelvis's mirror plane (gluteus maximus)
 *   trapezius  broad upper curves that straighten into a narrow lower tail
 *   scapula    the upper back's shared field round each shoulder blade
 *   limb       lengthwise along a posed limb (forearm, thigh groups)
 *   spine      open sweeps across the lower back, with no pole at the spine
 *   lat        each lat bowing along a direction the torso sets
 */
const FLOW_GUIDE_KINDS = Object.freeze({ pelvis: 1, trapezius: 2, scapula: 3, limb: 4, spine: 5, lat: 6 });

/** The kinds as GLSL defines: KIND_PELVIS 1.0, … */
function flowGuideDefines() {
  return Object.entries(FLOW_GUIDE_KINDS).map(([name, value]) =>
    "#define KIND_" + name.toUpperCase() + " " + value.toFixed(1) + "\n").join("");
}

/**
 * The flow a model carries: `frames`, each region's centre and axis, and
 * `guides`, each region's guide slot, then the guides themselves. Four floats
 * an item, one for a slot.
 */
function anatomyFlow(model) {
  const floats = new Float32Array(base64Bytes(model.flow).slice().buffer), R = model.regions.length;
  const G = (floats.length - R * 9) / 12;
  let at = 0;
  const take = n => floats.subarray(at, at += n);
  return {
    frames: { centers: take(R * 4), axes: take(R * 4) },
    guides: { regions: take(R), origins: take(G * 4), across: take(G * 4), along: take(G * 4) }
  };
}
