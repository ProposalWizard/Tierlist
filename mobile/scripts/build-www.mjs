/**
 * mobile/scripts/build-www.mjs — MAKE THE APP'S FILES (mobile/www).
 *
 *   cd mobile && npm run www            (after `npm run pack`)
 *   node mobile/scripts/build-www.mjs --skip-build   (reuse the last app build)
 *   node mobile/scripts/build-www.mjs --test         (with the robots' helpers on; never for a real upload)
 *
 * 1. Builds the game alone as plain files (KIB_APP_BUILD=1, next.config.mjs:
 *    only `*.app.tsx` pages, no server) into .next-app/.
 * 2. Copies it to mobile/www, leaving out what only the website uses (admin
 *    videos and pictures, the homepage's art).
 * 3. Adds the packed data and pictures (mobile/packed, from pack.mts).
 * Capacitor then puts mobile/www inside the app (`npx cap sync`).
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MOBILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(MOBILE, "..");
const BUILT = path.join(ROOT, ".next-app");
const WWW = path.join(MOBILE, "www");
// The test helpers go in only when asked for by name: a flag left in .env.local must never reach a player's phone (28 Dec 2026).
const TEST = process.argv.includes("--test");
const PACKED = path.join(MOBILE, "packed");

// Website-only files in public/: never read by the game (checked 5 Nov 2026).
const LEAVE_OUT = [
  "admin/motion-refs", "admin/previews", "admin/app-icon-180.png", "admin/app-icon-192.png",
  "admin/app-icon-512.png", "admin/app-icon-maskable-512.png", "admin/team-sw.js", "admin-app.webmanifest",
  "Bruno Fernandes.png", "Petr Cech.png", "Jose Mourinho.png", "Erling Haaland.png", "Klopp and Pep.png",
  "Arsenal Invincibles.png", "United 9-0.png", "draft-hero.jpg",
  "ChatGPT Image Aug 28, 2026, 03_55_20 AM.png", "ChatGPT Image Jul 26, 2026, 09_48_46 PM-Photoroom.png",
  "f3d83465-95e8-48a7-b770-8bedcd65e0c1-Photoroom.png",
];

if (!fs.existsSync(path.join(PACKED, "index.json"))) {
  console.error("No packed data: run `npm run pack` first (mobile/README.md).");
  process.exit(1);
}
if (!process.argv.includes("--skip-build")) {
  // Next 14 builds an exported site in .next (the website's own build folder)
  // and only copies the result to distDir. Park the website's .next for the
  // length of the app build, so a local `next start` still serves the website.
  const SITE = path.join(ROOT, ".next"), PARKED = path.join(ROOT, ".next-site-parked");
  fs.rmSync(PARKED, { recursive: true, force: true });
  if (fs.existsSync(SITE)) fs.renameSync(SITE, PARKED);
  try {
    execSync("npx next build", { cwd: ROOT, stdio: "inherit", env: { ...process.env, KIB_APP_BUILD: "1", NEXT_PUBLIC_STAR_OFFLINE_DEV: TEST ? "1" : "0" } });
  } finally {
    fs.rmSync(SITE, { recursive: true, force: true });
    if (fs.existsSync(PARKED)) fs.renameSync(PARKED, SITE);
  }
}
fs.rmSync(WWW, { recursive: true, force: true });
fs.cpSync(BUILT, WWW, { recursive: true });
for (const f of LEAVE_OUT) fs.rmSync(path.join(WWW, f), { recursive: true, force: true });
// A .png that has a .webp twin and that no code names any more is the old
// copy of a picture the game now loads as WebP (10 Nov 2026: 5 MB of them).
const SOURCE_DIRS = ["app", "components", "lib"].map((d) => path.join(ROOT, d));
// (not assetVersions.ts: a generated list of every file in public/star, so it names them all)
const sourceText = [];
const readAll = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) readAll(f); else if (/\.(tsx?|css|json)$/.test(e.name) && e.name !== "assetVersions.ts") sourceText.push(fs.readFileSync(f, "utf8")); } };
SOURCE_DIRS.forEach(readAll);
const allSource = sourceText.join("\n");
let dropped = 0;
const dropOldPngs = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== "_next" && e.name !== "packed") dropOldPngs(f); continue; }
    if (!e.name.endsWith(".png") || !fs.existsSync(f.replace(/\.png$/, ".webp"))) continue;
    if (allSource.includes(e.name)) continue; // still named somewhere (by file name, so a built-up path counts)
    dropped += fs.statSync(f).size;
    fs.rmSync(f);
  }
};
dropOldPngs(WWW);
console.log(`left out ${(dropped / 1e6).toFixed(1)} MB of old .png copies`);
fs.cpSync(PACKED, path.join(WWW, "packed"), { recursive: true });
fs.rmSync(path.join(WWW, "packed", "problems.txt"), { force: true });

const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`mobile/www ready: ${(size(WWW) / 1e6).toFixed(0)} MB`);
