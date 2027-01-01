/* Alt or Cmd with an arrow goes back a page, Ctrl and Cmd move through tabs and
   text: a page key with one of them held is the browser's, on every stage. */
import fs from "node:fs";
import { expect, test } from "vitest";

const read = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("every handler that takes the arrows lets a chord go by", () => {
  const files = [...fs.readdirSync(new URL("../js", import.meta.url)).map(f => "js/" + f), "js/phone/method.js"].filter(f => f.endsWith(".js"));
  const left = [];
  for (const f of files) for (const part of read(f).split(/addEventListener\("keydown"/).slice(1)) {
    const body = part.slice(0, part.search(/\n {0,4}\}\);/));
    if (/Arrow(Left|Right|Up|Down)/.test(body) && !/e\.metaKey/.test(body)) left.push(f + ": " + body.trim().slice(0, 80));
  }
  expect(left).toEqual([]);
});
