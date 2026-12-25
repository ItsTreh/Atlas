/* What goes online (tools/build-site.mjs, site/_headers): everything the page
   loads, nothing else, and the same security policy as the page's own. */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, test } from "vitest";
import { buildSite, siteFiles } from "../tools/build-site.mjs";

const read = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const PAGES = { "index.html": "css/styles.css", "phone.html": "css/phone.css" }, headers = read("site/_headers"), published = siteFiles().map(f => f.to);

describe("the published site", () => {
  test.each(Object.entries(PAGES))("has every file %s and its styles load, all from the site itself", (file, styles) => {
    const html = read(file);
    expect(html).toContain('href="' + styles + '"');
    const page = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !u.startsWith("data:"));
    const fonts = [...read(styles).matchAll(/url\("?([^")]+)"?\)/g)].map(m => m[1]).filter(u => !u.startsWith("data:")).map(u => u.replace(/^\.\.\//, ""));
    expect(page.length).toBeGreaterThan(20);
    expect(fonts.length).toBeGreaterThan(0);
    for (const f of [...page, ...fonts]) expect(published, f).toContain(f);
  });

  test.each(Object.keys(PAGES))("downloads %s's scripts side by side, not one after another", file => {
    // Chrome looks no further ahead than a Content-Security-Policy written in the page, so a script
    // without `defer` holds back the download of every one after it: 40 round trips in a row.
    const tags = [...read(file).matchAll(/<script\b[^>]*>/g)].map(m => m[0]);
    expect(tags.length).toBeGreaterThan(20);
    expect(tags.filter(t => !/\sdefer>$/.test(t))).toEqual(['<script src="js/boot.js">']);   // it sends a phone across before anything heavy loads
  });

  test("leaves out the sculpture's sources, the tests and the notes", () => {
    for (const f of published) expect(f).toMatch(/^(index\.html|phone\.html|LICENSE\.txt|ASSETS-LICENSE\.txt|_headers|css\/|js\/|fonts\/)/);
    expect(published.filter(f => /\.(blend|glb|png|json|mjs|md)$/.test(f))).toEqual([]);
  });

  test.each(Object.keys(PAGES))("sends %s's own content policy, and lets no other site frame it", file => {
    const own = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(read(file))[1];
    const sent = /Content-Security-Policy: (.+)/.exec(headers)[1].trim();
    expect(sent).toBe(own + "; frame-ancestors 'none'; upgrade-insecure-requests");
  });

  describe("keeps what it has sent", () => {
    const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "atlas-site-")), "dist"), built = buildSite(out);
    const at = f => path.join(out, f), kept = built.filter(f => /\.(js|css|woff2)$/.test(f.to));
    afterAll(() => fs.rmSync(path.dirname(out), { recursive: true, force: true }));

    test("names every script, style and font after its contents, so a changed one is never the old one", () => {
      expect(kept.length).toBeGreaterThan(50);
      for (const { to } of kept) {
        const mark = crypto.createHash("sha256").update(fs.readFileSync(at(to))).digest("hex").slice(0, 10);
        expect(path.basename(to).split(".").at(-2), to).toBe(mark);
      }
    });

    test.each(Object.keys(PAGES))("points %s and its styles at those names, and at nothing that isn't there", file => {
      const html = fs.readFileSync(at(file), "utf8");
      const asked = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !u.startsWith("data:"));
      const fonts = asked.filter(f => f.endsWith(".css")).flatMap(f => [...fs.readFileSync(at(f), "utf8").matchAll(/url\("\.\.\/([^"]+)"\)/g)].map(m => m[1]));
      expect(asked.length).toBeGreaterThan(20);
      expect(fonts.length).toBeGreaterThan(0);
      const names = new Set(kept.map(f => f.to));
      for (const f of [...asked, ...fonts]) expect(names.has(f), f).toBe(true);
    });

    test("changes nothing but the names: put back, every file is the repository's", () => {
      const back = s => built.reduce((t, f) => t.replaceAll(f.to, f.from), s);
      for (const { from, to } of built.filter(f => /\.(js|css|html)$/.test(f.to))) expect(back(fs.readFileSync(at(to), "utf8")) === read(from), from).toBe(true);
    });

    test("lets a browser keep those files for good, and never the pages", () => {
      const rules = [...headers.matchAll(/^(\/\S*)\n((?: {2}.+\n?)+)/gm)].map(m => ({ path: new RegExp("^" + m[1].replaceAll(".", "\\.").replace("*", ".*") + "$"), sets: m[2] }));
      const forGood = f => rules.some(r => r.path.test("/" + f) && /Cache-Control: public, max-age=31536000, immutable/.test(r.sets));
      for (const { to } of built) expect(forGood(to), to).toBe(kept.some(f => f.to === to));
    });
  });
});
