/* Gathers the published site into dist/ (npm run build:site). Only what is
   listed here goes online: the repository also holds the Blender sculpture,
   tests and notes, and a new file must never be published by accident. The
   page itself needs no build; it still opens straight from disk.

   Here a script, a style or a font carries a mark of its contents in its name
   (js/app.js → js/app.3f9c1e07ab.js), and the pages ask for it by that name.
   So a browser may keep it for good (site/_headers) and a second visit asks for
   nothing but the page: a changed file has another name. The contents are the
   repository's, but for those names. */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const FOLDERS = { css: [".css"], js: [".js"], fonts: [".woff2", ".txt"] };
const FILES = { "index.html": "index.html", "phone.html": "phone.html", "LICENSE": "LICENSE.txt", "ASSETS-LICENSE.md": "ASSETS-LICENSE.txt", "site/_headers": "_headers" };

export function siteFiles(root = ROOT) {
  const files = Object.entries(FILES).map(([from, to]) => ({ from, to }));
  for (const [folder, kinds] of Object.entries(FOLDERS))
    for (const e of fs.readdirSync(path.join(root, folder), { recursive: true, withFileTypes: true })) {
      const p = path.relative(root, path.join(e.parentPath, e.name)).replaceAll("\\", "/");
      if (e.isDirectory()) continue;
      if (!e.isFile() || !kinds.includes(path.extname(e.name))) throw new Error(p + " is not a kind of file the site publishes");
      files.push({ from: p, to: p });
    }
  return files;
}

/** Kept for good by the browser, so named after its contents. A font's licence is not. */
const KEPT = /\.(js|css|woff2)$/;

export function buildSite(out = path.join(ROOT, "dist"), root = ROOT) {
  const files = siteFiles(root), named = new Map();
  const name = to => { const n = named.get(to); if (!n) throw new Error(to + " is asked for but not published"); return n; };
  // What a file asks for by name is named before it: the fonts, then the styles, then the pages.
  const points = {
    ".css": s => s.replace(/url\("\.\.\/(fonts\/[^"]+)"\)/g, (_, f) => 'url("../' + name(f) + '")'),
    ".html": s => s.replace(/(<(?:script|link)\b[^>]*?\s(?:src|href)=")([^":]+)"/g, (_, tag, f) => tag + name(f) + '"')
  };
  const order = f => Object.keys(points).indexOf(path.extname(f.to));
  fs.rmSync(out, { recursive: true, force: true });
  for (const f of [...files].sort((a, b) => order(a) - order(b))) {
    const point = points[path.extname(f.to)], bytes = fs.readFileSync(path.join(root, f.from));
    const data = point ? Buffer.from(point(bytes.toString("utf8"))) : bytes;
    if (KEPT.test(f.to)) {
      const mark = crypto.createHash("sha256").update(data).digest("hex").slice(0, 10);
      named.set(f.to, f.to.replace(KEPT, "." + mark + "$&"));
      f.to = named.get(f.to);
    }
    fs.mkdirSync(path.dirname(path.join(out, f.to)), { recursive: true });
    fs.writeFileSync(path.join(out, f.to), data);
  }
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log("dist/: " + buildSite().length + " files");
