/* What goes online (tools/build-site.mjs, site/_headers): everything the page
   loads, nothing else, and the same security policy as the page's own. */
import fs from "node:fs";
import { describe, expect, test } from "vitest";
import { siteFiles } from "../tools/build-site.mjs";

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
});
