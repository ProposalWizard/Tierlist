#!/usr/bin/env node
/**
 * THE HEAD PICTURES (player maker, Settings → Your look): public/star/people3d/toon-<head>.webp, one for every head in
 * TOON_PLAYER_HEADS, shot from the real head files as your player wears them. Run it when a head is added or changed:
 *
 *   node scripts/people3d/head-pictures.mjs                 every head
 *   node scripts/people3d/head-pictures.mjs h24 h25         only these
 *   node scripts/people3d/head-pictures.mjs --sheet=x.png   also one sheet of all of them, with names
 *   then: node scripts/perf3d/asset-versions.mjs
 *
 * --out=DIR saves somewhere else (a try), --big=DIR also keeps each one 1024 px wide. No dev server needed. Give a new head its skin and hair in
 * head-pictures-page.ts (SHOWN) and look at the sheet. tests/star/headPictures.mts fails while a picture is missing.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const flag = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const only = args.filter((a) => !a.startsWith("--"));
const OUT = path.resolve(flag("out") ?? path.join(root, "public/star/people3d"));
const SIZE = 128; // the size of the first six
fs.mkdirSync(OUT, { recursive: true });

let esbuild;
try { esbuild = require("esbuild"); } catch {
  const npx = path.join(os.homedir(), ".npm/_npx");
  const hit = fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d)) : null;
  if (!hit) { console.error("head pictures: esbuild not found (run `npx tsx -v` once to fetch it)."); process.exit(1); }
  esbuild = require(hit);
}
const js = fs.mkdtempSync(path.join(os.tmpdir(), "head-pictures-"));
process.on("exit", () => fs.rmSync(js, { recursive: true, force: true }));
await esbuild.build({
  entryPoints: [path.join(root, "scripts/people3d/head-pictures-page.ts")], bundle: true, format: "esm", splitting: true, outdir: js,
  platform: "browser", target: "es2020", jsx: "automatic", alias: { "@": root }, logLevel: "error",
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
});
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".glb": "model/gltf-binary", ".wasm": "application/wasm" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if (u === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end('<!doctype html><meta charset="utf-8"><script type="module" src="/_js/head-pictures-page.js"></script>'); return; }
  const base = u.startsWith("/_js/") ? js : path.join(root, "public");
  const file = path.join(base, u.startsWith("/_js/") ? u.slice(5) : u);
  if (!file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let failed = 0;
try {
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
  page.on("pageerror", (e) => { failed++; console.log("page error:", e.message.slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.__heads, null, { timeout: 60000 });
  const all = await page.evaluate(() => window.__heads);
  for (const h of only) if (!all.some(([id]) => id === h)) { failed++; console.log(`${h}: not in TOON_PLAYER_HEADS`); }
  for (const [h, name] of all) {
    if (only.length && !only.includes(h)) continue;
    const shot = (size) => page.evaluate(([x, n]) => window.__headPicture(x, n), [h, size]).then((u) => Buffer.from(u.split(",")[1], "base64"));
    fs.writeFileSync(path.join(OUT, `toon-${h}.webp`), await shot(SIZE));
    if (flag("big")) { fs.mkdirSync(flag("big"), { recursive: true }); fs.writeFileSync(path.join(flag("big"), `${h}.webp`), await shot(1024)); }
    console.log(`toon-${h}.webp  ${name}`);
  }
  if (flag("sheet")) {
    const list = all.map(([h, name]) => [name, fs.existsSync(path.join(OUT, `toon-${h}.webp`)) ? `data:image/webp;base64,${fs.readFileSync(path.join(OUT, `toon-${h}.webp`)).toString("base64")}` : ""]);
    fs.writeFileSync(flag("sheet"), Buffer.from((await page.evaluate((l) => window.__headSheet(l), list)).split(",")[1], "base64"));
  }
} finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);
