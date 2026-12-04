#!/usr/bin/env node
/**
 * LOOK MOVES: phone stills of a 3D area before and after it moves onto the house look (startArea3d, the house
 * materials, scenery and ground: docs/plans/LOOK_FOUNDATION.md "Moving the areas"). scripts/scenery-shots.mjs
 * with its own list of areas and its own light page (scripts/look-moves-harness.ts).
 *   node scripts/look-moves.mjs <before|after|name> light [only,names]
 * `light`: no dev server. LOOK_TIER=low|medium in front gives those stills. Saves
 * docs/plans/look-moves/<name>-<tag>.webp, 390 x 844 at 2x. LOOK_OUT=<folder> saves somewhere else.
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
const OUT = path.resolve(process.env.LOOK_OUT ?? "docs/plans/look-moves");
fs.mkdirSync(OUT, { recursive: true });
/** area → the test page's address, the frame-step second. */
const SHOTS = [
  ["crossbar", "/star-life-dev?area=crossbar", 3],
  ["crossbar-wide", "/star-life-dev?area=crossbar&cam=9,2.2,26,-4,2.5,-6", 3],
  ["farewell", "/star-life-dev?area=farewell&t=4", 1],
  ["farewell-wide", "/star-life-dev?area=farewell&t=4&cam=0,2.2,9,0,3,-30", 1],
  ["ovation", "/star-life-dev?area=ovation&t=6", 1],
  ["ovation-wide", "/star-life-dev?area=ovation&t=6&cam=6,2,10,-4,4,-30", 1],
  ["drills", "/star-life-dev?area=drills&drill=free-roam", 1],
  ["drills-wide", "/star-life-dev?area=drills&drill=free-roam&cam=22,3,40,-6,2,-10", 1],
  ["drills-two-touch", "/star-life-dev?area=drills&drill=two-touch", 1],
  ["gym", "/star-life-dev?area=gym", 3],
  ["compound", "/star-life-dev?area=compound", 3],
  ["shop", "/star-life-dev?area=shop", 2],
  ["shop-wide", "/star-life-dev?area=shop&cam=3.4,2.6,5.2,-1.5,1,-2", 2],
  ["casino", "/star-life-dev?area=casino", 2],
  ["casino-wide", "/star-life-dev?area=casino&cam=4,2.6,6,-1,1,-3", 2],
  // the shop's cars, jewellery and the casino from three views (Harry 3 Dec 2026: bloom on the cars, jewellery massive, casino flat)
  ...["0", "1", "2", "3", "4", "5", "6", "7"].map((i) => [`shop-car${i}`, `/star-life-dev?area=shop&sel=car,${i}&place=-3,5.5,3.14&cam=-0.9,1.6,3.0,2.35,0.8,-1.75`, 2]),
  ["shop-jewellery", "/star-life-dev?area=shop&place=-5,5,3.14&cam=0,1.7,-3.0,0,1.6,-7.5", 2],
  ["shop-jewellery-close", "/star-life-dev?area=shop&place=1.5,-5.2,3.14&cam=-0.6,1.7,-4.6,0.4,1.45,-7.6", 2],
  ["shop-jewellery-card", "/star-life-dev?area=shop&sel=counter,2&place=-0.5,-5.3,3.14&card=1", 3],
  ["shop-watch-card", "/star-life-dev?area=shop&sel=counter,4&place=1.5,-5.3,3.14&card=1", 3],
  ["shop-boots", "/star-life-dev?area=shop&place=-2.4,0.2,-1.57&cam=-1.6,1.75,2.2,-4.6,1.0,-0.8", 2],
  ["casino-view2", "/star-life-dev?area=casino&cam=-4.5,2.3,5.5,2,1.2,-3", 2],
  ["casino-view3", "/star-life-dev?area=casino&cam=5.4,2.3,6.2,-3.5,1.2,-4.5", 2],
  // the dressing's new pieces (3 Dec 2026): the slot banks and rope lane at the doors, the cashier cage
  ["casino-doors", "/star-life-dev?area=casino&place=0,-2,0&cam=-1.5,2.3,0.5,2.5,1.2,7.8", 2],
  ["casino-cage", "/star-life-dev?area=casino&place=0,2,0&cam=0.5,2.2,1.5,6.8,1.1,-4.3", 2],
  // round 6 (4 Dec 2026): a necklace card, a wall niche close, the casino's long view and a pillar's mirror
  ["shop-necklace-card", "/star-life-dev?area=shop&sel=counter,3&place=0.5,-5.3,3.14&card=1", 3],
  ["shop-niche", "/star-life-dev?area=shop&place=-4,-3,0&cam=0.1,1.95,-5.7,0,1.66,-7.8", 2],
  ["casino-long", "/star-life-dev?area=casino&place=0,6,3.14&cam=0,2.3,7.6,0,0.4,-5", 2],
  ["casino-pillar", "/star-life-dev?area=casino&place=3,-1,0&cam=2.6,1.75,-1.6,1.2,1.75,-4.3", 2],
  ["office", "/star-life-dev?area=office&shot=talk", 1],
  ["office-reply", "/star-life-dev?area=office&shot=reply", 1],
  ["signing", "/star-life-dev?area=signing&shot=contract", 1],
  ["signing-talk", "/star-life-dev?area=signing&shot=talk", 1],
  // the 3D audit (docs/plans/3D_AUDIT.md): his face, close, in the shop and the casino
  ["shop-face", "/star-life-dev?area=shop&place=0,2,0&cam=0,1.6,3.5,0,1.45,2", 2],
  ["casino-face", "/star-life-dev?area=casino&place=0,2,0&cam=0,1.6,3.5,0,1.45,2", 2],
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
    entryPoints: [path.join(root, "scripts/look-moves-harness.ts")], bundle: true, format: "esm", splitting: true, outdir: out,
    platform: "browser", target: "es2020", jsx: "automatic", alias: { "@": root }, logLevel: "error", sourcemap: false,
    define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
  });
  const TYPES = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".hdr": "application/octet-stream", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#0b0d10;overflow:hidden}#host{position:fixed;inset:0}canvas{display:block;width:100%;height:100%}</style><div id="host"></div><script type="module" src="/_light/look-moves-harness.js"></script>`;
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
    page.on("response", (r) => { if (r.status() === 404) errs.push(`404 ${r.url().replace(/^https?:\/\/[^/]+/, "")}`); });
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
    const info = await page.evaluate(() => JSON.stringify({ look: window.__look3d?.lighting ?? null, drawn: window.__drawn ?? null, scenery: window.__houseScenery ?? null, contact: window.__contactShadows ?? null }));
    console.log(`${name}: ${path.relative(process.cwd(), file)}  ${info}${errs.length ? `  errors: ${errs.slice(0, 3).join(" | ").slice(0, 300)}` : ""}`);
    return true;
  } catch (e) {
    console.log(`${name}: try failed: ${String(e).slice(0, 160)}${errs.length ? `  errors: ${errs.slice(0, 3).join(" | ").slice(0, 300)}` : ""}`);
    return false;
  } finally { await browser.close().catch(() => {}); }
}
for (const [name, url, t] of SHOTS) {
  if (only ? !only.split(",").some((o) => name === o) : false) continue;
  if (process.env.LOOK_SKIP_DONE && fs.existsSync(path.join(OUT, `${name}-${tag}.webp`))) continue;
  for (let k = 0; k < 2; k++) if (await shoot(name, url, t)) break;
}
server?.close();
