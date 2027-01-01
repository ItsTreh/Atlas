/* The views keep their state and their methods in one object literal each. A
   value kept under a method's name takes the method away: `move: null` beside
   `move(e)` on Nutrition left the rainbow dead under the pointer, with an error
   on every pointermove. JavaScript allows it, so it is looked for here. */
import fs from "node:fs";
import { describe, expect, test } from "vitest";
import { parseAst } from "vitest/node";

const root = new URL("../", import.meta.url);
const files = fs.readdirSync(new URL("js", root), { recursive: true }).map(f => "js/" + f.replaceAll("\\", "/"))
  .filter(f => f.endsWith(".js") && f !== "js/anatomy-model-male-body.js");      // generated, and only data

const nameOf = p => p.type === "Property" && !p.computed ? String(p.key.name ?? p.key.value) : null;
const kids = n => Object.values(n).flat().filter(v => v && typeof v.type === "string");

/** The names `this.<name> =` sets inside `node`, for the same `this`: arrow functions keep it, others don't. */
function assigned(node, out = []) {
  const to = node.type === "AssignmentExpression" ? node.left : node.type === "UpdateExpression" ? node.argument : null;
  if (to && to.type === "MemberExpression" && !to.computed && to.object.type === "ThisExpression") out.push(to.property.name);
  for (const k of kids(node)) if (!/^(FunctionExpression|FunctionDeclaration|ClassExpression|ClassDeclaration)$/.test(k.type)) assigned(k, out);
  return out;
}

function mistakes(code) {
  const out = [];
  (function walk(node) {
    if (node.type === "ObjectExpression") {
      const seen = new Set(), methods = new Set(node.properties.filter(p => p.type === "Property" && p.method).map(nameOf));
      for (const p of node.properties) {
        const name = nameOf(p), kind = p.kind === "get" || p.kind === "set" ? p.kind + " " : "";
        if (name === null) continue;
        if (seen.has(kind + name)) out.push(name + " is there twice");
        seen.add(kind + name);
        if (p.value.type === "FunctionExpression")
          for (const a of assigned(p.value.body)) if (methods.has(a)) out.push(name + "() puts a value over the method " + a + "()");
      }
    }
    kids(node).forEach(walk);
  })(parseAst(code));
  return out;
}

describe("an object's state never takes the name of one of its methods", () => {
  test.each(files)("%s", file => expect(mistakes(fs.readFileSync(new URL(file, root), "utf8"))).toEqual([]));

  test("the check sees both ways it happens", () => {
    expect(mistakes("const R = { move: null, move(e) {} };")).toEqual(["move is there twice"]);
    expect(mistakes("const R = { reset() { this.move = null; }, move(e) {} };")).toEqual(["reset() puts a value over the method move()"]);
    expect(mistakes("const R = { get a() { return 1; }, set a(v) {}, b() { this.c = 1; } };")).toEqual([]);
  });
});
