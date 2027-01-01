/* The dishes Nutrition shows are saved as they are shown. A new weight changes
   them with nothing pressed on the stage itself, and a reload used to work the
   day out again from the dishes before. The stage needs a page to run in, so
   its own function is taken out of the file and run with a stand-in save. */
import fs from "node:fs";
import { expect, test } from "vitest";

const src = fs.readFileSync(new URL("../js/nutrition-view.js", import.meta.url), "utf8");
const part = /let kept = "";\n {2}function keepDishes\(\) \{[\s\S]*?\n {2}\}/.exec(src);

test("Nutrition saves the dishes when they change as it draws, once, and only for someone who uses it", () => {
  const n = { answered: false, days: [{ shown: ["Kedgeree"] }] }, saved = [];
  const keep = new Function("nutrition", "saveRoutine", "routine", part[0] + "\nreturn keepDishes;")(() => n, r => saved.push(r), "plan");
  keep(); expect(saved).toEqual([]);                            // nothing taken up: nothing to keep
  n.answered = true; keep(); expect(saved).toEqual(["plan"]);
  keep(); expect(saved.length).toBe(1);                         // drawn again, the same dishes
  n.days[0].shown = ["Lentil dhal"]; keep(); expect(saved.length).toBe(2);
});

test("every drawing of the stage ends with it", () => {
  const draw = /\n {2}function render\(\) \{[\s\S]*?\n {2}\}/.exec(src)[0];
  expect(draw.trim().split("\n").at(-2).trim()).toBe("keepDishes();");
});
