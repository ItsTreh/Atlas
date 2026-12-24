/* Gathers the published site into dist/ (npm run build:site). Only what is
   listed here goes online: the repository also holds the Blender sculpture,
   tests and notes, and a new file must never be published by accident. The
   page itself needs no build; it still opens straight from disk. */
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

export function buildSite(out = path.join(ROOT, "dist"), root = ROOT) {
  const files = siteFiles(root);
  fs.rmSync(out, { recursive: true, force: true });
  for (const { from, to } of files) {
    fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true });
    fs.copyFileSync(path.join(root, from), path.join(out, to));
  }
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log("dist/: " + buildSite().length + " files");
