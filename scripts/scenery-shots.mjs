#!/usr/bin/env node
/**
 * SCENERY SHOTS: phone stills of the outdoor 3D areas for a before/after of the house scenery (trees, the
 * far backdrop, the sky: docs/plans/LOOK_FOUNDATION.md "Scenery"). It is scripts/material-shots.mjs with a
 * wide camera, the sky stills, and the cost of a frame (draw calls, triangles) printed for each still.
 *   node scripts/scenery-shots.mjs <before|after|name> light [only,names]
 * LOOK_OUT=<folder> saves somewhere else (docs/plans/ground-shots for the ground pass).
 * `light`: no dev server (the script packs scripts/scenery-shots-harness.ts and serves it). LOOK_TIER=low
 * in front gives the Low stills. Saves docs/plans/scenery-shots/<name>-<tag>.webp, 390 x 844 at 2x.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { execFileSync } from "node:child_process";

const tag = process.argv[2] ?? "after", only = process.argv[4];
let port = process.argv[3] ?? "3000";
const light = port === "light";
const OUT = path.resolve(process.env.LOOK_OUT ?? "docs/plans/scenery-shots");
fs.mkdirSync(OUT, { recursive: true });
/** area → the test page's address, the frame-step second. */
const SHOTS = [
  ["karting", "/star-life-dev?kart=story&bot=0.6", 9],
  ["karting-wide", "/star-life-dev?kart=story&bot=0.6&cam=-6,9,-78,10,2,0", 9],
  ["karting-paddock", "/star-life-dev?kart=story&bot=0.6&cam=-27,4.2,50,-4,0,41", 9],
  ["park-pitch", "/star-life-dev?place=park-pitch&bare=1", 2],
  ["cage-pitch", "/star-life-dev?place=cage-pitch&bare=1", 2],
  ["den-corner", "/star-life-dev?place=den-corner&bare=1", 2],
  ["town-mural", "/star-life-dev?place=town-mural&bare=1", 2],
  ["park-pitch-day", "/star-life-dev?place=park-pitch&bare=1&time=day", 2],
  // the same places, the camera lifted to look over the walls (what is past the place's edge)
  ["park-pitch-up", "/star-life-dev?place=park-pitch&bare=1&cam=-2,1.7,15,2,6.5,-17", 2],
  ["cage-pitch-up", "/star-life-dev?place=cage-pitch&bare=1&cam=0,1.7,13.5,-9,7,-11", 2],
  ["den-corner-up", "/star-life-dev?place=den-corner&bare=1&cam=0.5,1.7,6.2,-1,4.6,-7", 2],
  ["town-mural-up", "/star-life-dev?place=town-mural&bare=1&cam=8,1.7,9.5,-6,6.5,-6", 2],
  // standing-height close-ups of the ground (docs/plans/ground-shots: the kerb and gutter, a grass and path edge, a slab)
  ["close-kerb", "/star-life-dev?place=town-mural&bare=1&cam=2.5,1.7,-1.2,5.2,0,2.6", 2],
  ["close-edge", "/star-life-dev?place=park-pitch&bare=1&cam=-13.5,1.7,16.2,-16.5,0,12.4", 2],
  ["close-slab", "/star-life-dev?place=cage-pitch&bare=1&cam=2.6,1.7,11.2,0.2,0,7.6", 2],
  ["sky-day", "/star-life-dev?sky=day", 1],
  ["sky-goldenHour", "/star-life-dev?sky=goldenHour", 1],
  ["sky-evening", "/star-life-dev?sky=evening", 1],
  ["sky-night", "/star-life-dev?sky=night", 1],
  ["sky-floodlit", "/star-life-dev?sky=floodlit", 1],
];
// ── the light page: esbuild bundle + a small file server (public/ for the models and pictures) ──
let server = null;
if (light) {
  const http = await import("node:http"), os = await import("node:os");
  const root = path.resolve(".");
  let esbuild;
  try { esbuild = require("esbuild"); } catch {
    const npx = path.join(os.homedir(), ".npm/_npx");
    const hit = fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d)) : null;
    if (!hit) { console.error("scenery-shots: esbuild not found (run `npx tsx -v` once to fetch it, or use a dev server port)."); process.exit(1); }
    esbuild = require(hit);
  }
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "scenery-shots-"));
  await esbuild.build({
    entryPoints: [path.join(root, "scripts/scenery-shots-harness.ts")], bundle: true, format: "esm", splitting: true, outdir: out,
    platform: "browser", target: "es2020", jsx: "automatic", alias: { "@": root }, logLevel: "error", sourcemap: false,
    define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
  });
  const TYPES = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".hdr": "application/octet-stream", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#0b0d10;overflow:hidden}#host{position:fixed;inset:0}canvas{display:block;width:100%;height:100%}</style><div id="host"></div><script type="module" src="/_light/scenery-shots-harness.js"></script>`;
  server = http.createServer((req, res) => {
    const u = decodeURIComponent((req.url ?? "/").split("?")[0]);
    if (u === "/star-life-dev" || u === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end(html); return; }
    const file = u.startsWith("/_light/") ? path.join(out, u.slice(8)) : path.join(root, "public", u);
    if (!file.startsWith(u.startsWith("/_light/") ? out : path.join(root, "public")) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  port = String(server.address().port);
  process.on("exit", () => { try { fs.rmSync(out, { recursive: true, force: true }); } catch {} });
}
const extra = `&gov=0${process.env.LOOK_Q ? `&${process.env.LOOK_Q}` : ""}`;
const ready = (page) => page.waitForFunction(() => !!window.__frameStep, null, { timeout: 240000 });
async function shoot(name, url, t) {
  const browser = await chromium.launch();
  const errs = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); } catch {} }, process.env.LOOK_TIER ?? "high");
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    await page.goto(`http://localhost:${port}${url}${extra}`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await ready(page);
    // in development React builds a place twice: let the second one settle
    await page.waitForTimeout(2500);
    await ready(page);
    await page.evaluate(() => { for (const b of document.querySelectorAll("button")) if (b.textContent?.trim() === "No thanks") b.click(); });
    for (let s = 0.5; s <= t; s += 0.5) { await ready(page); await page.evaluate((x) => window.__frameStep.seek(x), s); }
    // the photo maps arrive after the place opens: wait, then draw the same moment again
    await page.waitForTimeout(1500);
    await page.evaluate((x) => window.__frameStep.seek(x), t);
    const png = await page.screenshot({ type: "png" });
    const low = (process.env.LOOK_TIER ?? "high") !== "high" ? `-${process.env.LOOK_TIER}` : "";
    const file = path.join(OUT, `${name}-${tag}${low}.webp`);
    const tmp = file.replace(/\.webp$/, ".png"); fs.writeFileSync(tmp, png); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-quality", "82", file]); fs.unlinkSync(tmp);
    const info = await page.evaluate(() => JSON.stringify({ look: window.__look3d?.lighting ?? null, drawn: window.__drawn ?? null, scenery: window.__houseScenery ?? null }));
    console.log(`${name}: ${path.relative(process.cwd(), file)}  ${info}${errs.length ? `  errors: ${errs.slice(0, 3).join(" | ").slice(0, 300)}` : ""}`);
    return true;
  } catch (e) {
    console.log(`${name}: try failed: ${String(e).slice(0, 160)}${errs.length ? `  errors: ${errs.slice(0, 3).join(" | ").slice(0, 300)}` : ""}`);
    return false;
  } finally { await browser.close().catch(() => {}); }
}
for (const [name, url, t] of SHOTS) {
  if (only ? !only.split(",").some((o) => name === o) : name.startsWith("sky-") && tag === "before") continue;
  if (process.env.LOOK_SKIP_DONE && fs.existsSync(path.join(OUT, `${name}-${tag}.webp`))) continue;
  for (let k = 0; k < 2; k++) if (await shoot(name, url, t)) break;
}
server?.close();
