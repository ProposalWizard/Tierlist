// Copies the "late" data files (lib/star/lateData.ts LATE_FILES) from their one source in the
// repo to public/star/late/<name>.json, minified, so the browser can fetch them after the first
// screen instead of downloading them inside the page's code (lag plan K1, K3, K5, 28 Nov 2026).
//
// next.config.mjs runs this at the start of every build and dev server (before the 3D asset
// versions), and passes each file's content hash to the page as NEXT_PUBLIC_KIB_LATE_V, so the
// browser asks for /star/late/x.json?v=<hash>, which the site keeps for a year. The copies are
// not in git (.gitignore): never edit them, edit the source.
//   node scripts/late-data.mjs           (write the copies, print the hashes)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(root, "public/star/late");

/** The list, read from lib/star/lateData.ts (one home for it). */
export function lateFiles() {
  const src = fs.readFileSync(path.join(root, "lib/star/lateData.ts"), "utf8");
  const block = src.match(/export const LATE_FILES = \{([\s\S]*?)\} as const;/);
  if (!block) throw new Error("lib/star/lateData.ts: LATE_FILES not found");
  return Object.fromEntries([...block[1].matchAll(/"([a-z0-9-]+)":\s*"([^"]+\.json)"/g)].map((m) => [m[1], m[2]]));
}

/** Write each copy if it changed. Returns { name: hash }. */
export function writeLateData() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const versions = {};
  for (const [name, rel] of Object.entries(lateFiles())) {
    const text = JSON.stringify(JSON.parse(fs.readFileSync(path.join(root, rel), "utf8")));
    const out = path.join(OUT_DIR, `${name}.json`);
    let old = "";
    try { old = fs.readFileSync(out, "utf8"); } catch { /* new */ }
    if (old !== text) fs.writeFileSync(out, text);
    versions[name] = crypto.createHash("sha1").update(text).digest("hex").slice(0, 10);
  }
  return versions;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(writeLateData()));
}
