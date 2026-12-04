#!/usr/bin/env node
/**
 * CROWD STILLS AND COSTS (docs/plans/CROWD.md): the five crowd scenes at phone size (390 x 844 at 2x, webp),
 * through a light page (scripts/crowd3d/harness.ts, esbuild + a small file server; no dev server).
 *   node scripts/crowd3d/shots.mjs <tag> [only,names]        CROWD_TIER=high|medium|low (default high)
 *   CROWD_Q="crowd=0" adds to every address (crowd=0: the scenes as before the crowd kit).
 * Saves docs/plans/crowd/<name>-<tag>-<tier>.webp and docs/plans/crowd/_cost-<tag>-<tier>.json:
 * draw calls, triangles, skinned meshes drawn, and the scene's texture memory (estimated from its textures).
 * The build machine has no graphics chip: frame times mean nothing, these counts do.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const tag = process.argv[2] ?? "after", only = process.argv[3];
const tier = process.env.CROWD_TIER ?? "high";
const OUT = path.resolve(process.env.CROWD_OUT ?? "docs/plans/crowd");
fs.mkdirSync(OUT, { recursive: true });
/** [name, address, moment (s), extra wait (s)] */
const SHOTS = [
  ["farewell", "?area=farewell&t=4", 1],
  ["farewell-wide", "?area=farewell&t=4&cam=0,2.2,9,0,3,-30", 1],
  ["ovation", "?area=ovation&t=6", 1],
  ["ovation-wide", "?area=ovation&t=6&cam=6,2,10,-4,4,-30", 1],
  ["ballondor", "?area=ballondor&t=8", 1],
  ["ballondor-reveal", "?area=ballondor&t=15", 1],
  ["ballondor-wide", "?area=ballondor&t=1", 1],
  ["awards", "?area=awards&t=16", 1],
  ["awards-late", "?area=awards&t=34", 1],
  ["bench", "?area=bench", 1],
  ["bench-cards", "?area=bench&near=0", 1],
  ["bench-sit", "?area=bench&sit=1&smart=1&full=1", 1],
  ["bench-atlas", "?area=bench&atlas=1", 1],
  ["bench-rear", "?area=bench&atlas=1&sit=1&smart=1&side=rear&near=0", 1],
  ["karting", "?area=karting", 0, 9],
  ["karting-wide", "?area=karting&cam=-6,9,-78,10,2,0", 0, 9],
];

// ── the light page ──
const http = await import("node:http"), os = await import("node:os");
const root = path.resolve(".");
let esbuild;
try { esbuild = require("esbuild"); } catch {
  const npx = path.join(os.homedir(), ".npm/_npx");
  const hit = fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d)) : null;
  if (!hit) { console.error("crowd shots: esbuild not found (run `npx tsx -v` once to fetch it)."); process.exit(1); }
  esbuild = require(hit);
}
const out = fs.mkdtempSync(path.join(os.tmpdir(), "crowd-shots-"));
await esbuild.build({
  entryPoints: [path.join(root, "scripts/crowd3d/harness.ts")], bundle: true, format: "esm", splitting: true, outdir: out,
  platform: "browser", target: "es2020", jsx: "automatic", alias: { "@": root }, logLevel: "error", sourcemap: false,
  define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
});
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".hdr": "application/octet-stream", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#0b0d10;overflow:hidden}#host{position:fixed;inset:0}canvas{display:block;width:100%;height:100%}</style><div id="host"></div><script type="module" src="/_light/harness.js"></script>`;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if (u === "/crowd" || u === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end(html); return; }
  const file = u.startsWith("/_light/") ? path.join(out, u.slice(8)) : path.join(root, "public", u);
  if (!file.startsWith(u.startsWith("/_light/") ? out : path.join(root, "public")) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
process.on("exit", () => { try { fs.rmSync(out, { recursive: true, force: true }); } catch {} });

const extra = `&gov=0${process.env.CROWD_Q ? `&${process.env.CROWD_Q}` : ""}`;
const costFile = path.join(OUT, `_cost-${tag}-${tier}.json`);
const cost = {};
try { Object.assign(cost, JSON.parse(fs.readFileSync(costFile, "utf8"))); } catch {}
async function shoot(name, url, t, wait = 0) {
  const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--ignore-gpu-blocklist"] });
  const errs = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); localStorage.setItem("kib-cookie-ok", "1"); } catch {} }, tier);
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    page.on("response", (r) => { if (r.status() === 404) errs.push(`404 ${r.url().replace(/^https?:\/\/[^/]+/, "")}`); });
    await page.goto(`http://127.0.0.1:${port}/crowd${url}&q=${tier}${extra}`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await page.waitForFunction(() => !!window.__frameStep || !!window.__lightError, null, { timeout: 300000 });
    const fail = await page.evaluate(() => window.__lightError);
    if (fail) throw new Error(fail);
    await page.waitForTimeout(2500);
    for (let s = 0.5; s <= t; s += 0.5) await page.evaluate((x) => window.__frameStep.seek(x), s);
    if (wait) await page.waitForTimeout(wait * 1000);
    await page.waitForTimeout(1500);
    if (t) await page.evaluate((x) => window.__frameStep.seek(x), t);
    // CROWD_PRE=<file>: a page expression run just before the still (hide a part to see what is behind it)
    if (process.env.CROWD_PRE) { await page.evaluate(fs.readFileSync(process.env.CROWD_PRE, "utf8")); await page.evaluate((x) => window.__frameStep.seek(x), t || 0.5); }
    await page.waitForTimeout(300);
    const png = await page.screenshot({ type: "png" });
    const file = path.join(OUT, `${name}-${tag}-${tier}.webp`);
    const tmp = file.replace(/\.webp$/, ".png"); fs.writeFileSync(tmp, png);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-quality", "80", file]); fs.unlinkSync(tmp);
    const c = await page.evaluate(() => ({ ...(window.__drawn ?? {}), tex: window.__texMem?.(), crowd: window.__crowd3d?.stats?.() ?? null }));
    // CROWD_PROBE=<file>: a page expression in a file, its answer printed (a quick look inside a scene)
    if (process.env.CROWD_PROBE) console.log("probe:", JSON.stringify(await page.evaluate(fs.readFileSync(process.env.CROWD_PROBE, "utf8"))));
    cost[name] = c; fs.writeFileSync(costFile, JSON.stringify(cost, null, 1));
    console.log(`${name}: ${JSON.stringify(c)}${errs.length ? `  errors: ${errs.slice(0, 3).join(" | ").slice(0, 300)}` : ""}`);
    return true;
  } catch (e) {
    console.log(`${name}: failed ${String(e).slice(0, 200)}${errs.length ? `  errors: ${errs.slice(0, 3).join(" | ").slice(0, 300)}` : ""}`);
    return false;
  } finally { await browser.close().catch(() => {}); }
}
for (const [name, url, t, wait] of SHOTS) {
  if (only ? !only.split(",").includes(name) : name.startsWith("bench")) continue;
  for (let k = 0; k < 2; k++) if (await shoot(name, url, t, wait)) break;
}
server.close();
