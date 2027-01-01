/* The cartography's flow ships inside the model, worked out by the build
   (tools/anatomy/flow.js), so no visit waits for it. What the page unpacks must
   be exactly what flow.js makes of the same geometry today: after a change to
   flow.js, or to FLOW_GUIDE_KINDS, this fails until the model is built again. */
import { expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const app = loadApp({ extra: ["js/anatomy-model-male-body.js", "tools/anatomy/flow.js"],
  exports: ["ANATOMY_MODEL_MALE_BODY", "anatomyFlow", "buildAnatomyCartography", "buildAnatomyFlowFrames", "buildAnatomyFlowGuides"] });

test("the model's flow is what flow.js works out (npm run build:anatomy-authored)", () => {
  const model = app.ANATOMY_MODEL_MALE_BODY, { frames, guides } = app.anatomyFlow(model);
  const samples = app.buildAnatomyCartography(model, app.anatomyModelBytes(model));
  const now = { ...app.buildAnatomyFlowFrames(model, samples), ...app.buildAnatomyFlowGuides(model, samples) };
  const shipped = { ...frames, ...guides };
  expect(Object.keys(shipped).sort()).toEqual(Object.keys(now).sort());
  for (const k of Object.keys(now)) {
    expect(shipped[k].length, k).toBe(now[k].length);
    // Near enough, not to the last bit: Math.hypot may round its last digit another way in another Node.
    for (let i = 0; i < now[k].length; i++) expect(shipped[k][i], k + " " + i).toBeCloseTo(now[k][i], 3);
  }
});
