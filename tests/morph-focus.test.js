/* morph() (js/render.js) matches children by their place. A press that makes
   something above its own button come or go ("Hide calories") used to put
   another button in its place, and the keyboard's user back at the top of the
   page. A handful of a document, just enough for it. */
import { describe, expect, test } from "vitest";
import { loadApp } from "./load-app.js";

const doc = { activeElement: null, addEventListener() {}, querySelector: () => null, body: { dataset: {} } };
let next = null;
class El {
  constructor(name, data = {}, ...kids) { this.nodeName = name; this.nodeType = 1; this.dataset = data; this.childNodes = []; this.parent = null; kids.forEach(k => this.appendChild(k)); }
  get attributes() { return Object.entries(this.dataset).map(([k, value]) => ({ name: "data-" + k, value })); }
  getAttribute(n) { return this.dataset[n.slice(5)] ?? null; }
  hasAttribute(n) { return n.slice(5) in this.dataset; }
  setAttribute(n, v) { this.dataset[n.slice(5)] = v; }
  removeAttribute(n) { delete this.dataset[n.slice(5)]; }
  get isConnected() { return this.root || !!(this.parent && this.parent.isConnected); }
  contains(x) { for (; x; x = x.parent) if (x === this) return true; return false; }
  querySelector() { return this.childNodes.find(k => k.nodeName === "H1") || null; }
  querySelectorAll() { return this.childNodes.flatMap(k => ["act" in k.dataset ? k : [], ...k.querySelectorAll()].flat()); }
  /** A browser drops the focus of an element taken out of the page. */
  gone() { this.parent = null; if (doc.activeElement && !doc.activeElement.isConnected) doc.activeElement = doc.body; }
  appendChild(k) { if (k.parent) k.parent.childNodes.splice(k.parent.childNodes.indexOf(k), 1); k.parent = this; this.childNodes.push(k); }
  replaceChild(k, old) { k.parent.childNodes.splice(k.parent.childNodes.indexOf(k), 1); this.childNodes[this.childNodes.indexOf(old)] = k; k.parent = this; old.gone(); }
  get lastChild() { return this.childNodes[this.childNodes.length - 1]; }
  remove() { this.parent.childNodes.splice(this.parent.childNodes.indexOf(this), 1); this.gone(); }
  set innerHTML(_) { next.forEach(k => this.appendChild(k)); }
  focus() { doc.activeElement = this; }
}
doc.createElement = name => new El(name.toUpperCase());
const { morph } = loadApp({ extra: ["js/render.js"], exports: ["morph"], globals: { document: doc } });

const button = (act, more) => new El("BUTTON", { act, ...more });
const page = (...kids) => { const p = new El("DIV", {}, ...kids); p.root = true; return p; };
const morphTo = (p, ...kids) => { next = kids; morph(p, ""); };

describe("morph keeps the focus on the button that has it", () => {
  test("when something above it goes, and comes back", () => {
    const p = page(new El("DIV"), new El("H2"), new El("P", {}, button("idea", { i: "0" }), button("mealkcal")));
    p.querySelectorAll()[1].focus();
    morphTo(p, new El("H2"), new El("P", {}, button("idea", { i: "0" }), button("mealkcal")));
    expect(doc.activeElement.dataset).toEqual({ act: "mealkcal" });
    expect(doc.activeElement.isConnected).toBe(true);
    morphTo(p, new El("DIV"), new El("H2"), new El("P", {}, button("idea", { i: "0" }), button("mealkcal")));
    expect(doc.activeElement.dataset).toEqual({ act: "mealkcal" });
  });

  test("when a button beside it goes, and it moves up a place", () => {
    const p = page(button("day", { d: "1" }), button("day", { d: "3" }), button("day", { d: "5" }));
    p.childNodes[1].focus();
    morphTo(p, button("day", { d: "3" }), button("day", { d: "5" }));
    expect(doc.activeElement.dataset.d).toBe("3");
  });

  test("or on the new screen's title, when the button went with the old one", () => {
    const p = page(new El("H1"), new El("P", {}, button("go", { k: "2" })));
    p.querySelectorAll()[0].focus();
    morphTo(p, new El("H1"), new El("DIV", {}, button("idea")));
    expect(doc.activeElement).toBe(p.childNodes[0]);
  });

  test("and leaves it alone where that button is gone, or was never in the part redrawn", () => {
    const p = page(button("a"), button("b"));
    p.childNodes[1].focus();
    morphTo(p, button("a"));
    expect(doc.activeElement).toBe(doc.body);
    const other = page(button("a"));
    other.childNodes[0].focus();
    morphTo(p, button("b"), button("a"));
    expect(doc.activeElement).toBe(other.childNodes[0]);
  });
});
