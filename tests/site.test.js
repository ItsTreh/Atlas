/* What goes online (tools/build-site.mjs, site/_headers): everything the page
   loads, nothing else, and the same security policy as the page's own. */
import fs from "node:fs";
import { describe, expect, test } from "vitest";
import { siteFiles } from "../tools/build-site.mjs";

const read = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const html = read("index.html"), headers = read("site/_headers"), published = siteFiles().map(f => f.to);

describe("the published site", () => {
  test("has every file the page and its styles load, all from the site itself", () => {
    const page = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !u.startsWith("data:"));
    const fonts = [...read("css/styles.css").matchAll(/url\("?([^")]+)"?\)/g)].map(m => m[1]).filter(u => !u.startsWith("data:")).map(u => u.replace(/^\.\.\//, ""));
    expect(page.length).toBeGreaterThan(20);
    expect(fonts.length).toBeGreaterThan(0);
    for (const f of [...page, ...fonts]) expect(published, f).toContain(f);
  });

  test("leaves out the sculpture's sources, the tests and the notes", () => {
    for (const f of published) expect(f).toMatch(/^(index\.html|LICENSE\.txt|ASSETS-LICENSE\.txt|_headers|css\/|js\/|fonts\/)/);
    expect(published.filter(f => /\.(blend|glb|png|json|mjs|md)$/.test(f))).toEqual([]);
  });

  test("sends the page's own content policy, and lets no other site frame it", () => {
    const own = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
    const sent = /Content-Security-Policy: (.+)/.exec(headers)[1].trim();
    expect(sent).toBe(own + "; frame-ancestors 'none'; upgrade-insecure-requests");
  });
});
