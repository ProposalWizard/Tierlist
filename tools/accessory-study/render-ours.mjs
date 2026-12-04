#!/usr/bin/env node
/**
 * The accessory photo study: OUR 3D people wearing an item, rendered through the real code (the accessory bench,
 * scripts/fit3d/bench-harness.ts), front, three-quarter and side, standing. The same measuring code as the photos
 * (tools/accessory-study/measure.py) then reads these renders.
 *
 *   node tools/accessory-study/render-ours.mjs OUT_DIR <item> [tag]
 *     BENCH_HEADS=h1,h3,…  BENCH_HAIR=w1:longLoose,…  (as scripts/fit3d/bench-sheet.mjs)
 *     STUDY_VIEWS=front,q,side  (q: three-quarter, the bench's own camera)
 *     STUDY_POSE=stand  (stand, stride, turned: the bench poses)
 *     STUDY_CAMUP=0.05  the camera's height over the head's middle (m): about eye level, as most photos are taken
 *
 * Writes OUT_DIR/<item>[-tag]/<head>-<view>.png (800 × 800).
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [outDir, item = "cap", tag = ""] = process.argv.slice(2);
if (!outDir) { console.error("usage: render-ours.mjs OUT_DIR <item> [tag]"); process.exit(1); }
const OUT = path.resolve(outDir, `${item}${tag ? `-${tag}` : ""}`);
fs.mkdirSync(OUT, { recursive: true });
const root = path.resolve(".");
let esbuild;
try { esbuild = require("esbuild"); } catch {
  const npx = path.join(os.homedir(), ".npm/_npx");
  const hit = fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d)) : null;
  if (!hit) { console.error("render-ours: esbuild not found (run `npx tsx -v` once to fetch it)."); process.exit(1); }
  esbuild = require(hit);
}
const bundle = fs.mkdtempSync(path.join(os.tmpdir(), "study-bench-"));
await esbuild.build({
  entryPoints: [path.join(root, "scripts/fit3d/bench-harness.ts")], bundle: true, format: "esm", splitting: true, outdir: bundle,
  platform: "browser", target: "es2020", jsx: "automatic", alias: { "@": root }, logLevel: "error", sourcemap: false,
  loader: { ".json": "json" },
  define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
});
process.on("exit", () => { try { fs.rmSync(bundle, { recursive: true, force: true }); } catch {} });
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".ktx2": "image/ktx2" };
const HTML = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#0b0d10}</style><div id="host"></div><script type="module" src="/_light/bench-harness.js"></script>`;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if (u === "/p" || u === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end(HTML); return; }
  const base = u.startsWith("/_light/") ? bundle : path.join(root, "public");
  const file = u.startsWith("/_light/") ? path.join(bundle, u.slice(8)) : path.join(root, "public", u);
  if (!file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const all = ["h1", "h2", "h3", "h4", "h5", "h6", "m1", "m2", "h7", "h8", "h9", "m3", "w1", "w2", "w3"];
const heads = process.env.BENCH_HEADS?.split(",") ?? all;
const views = (process.env.STUDY_VIEWS ?? "front,q").split(",");
for (const view of views) {
  for (let i = 0; i < heads.length; i += 5) {
    const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader"] });
    try {
      const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
      await page.goto(`http://127.0.0.1:${port}/p`, { waitUntil: "domcontentloaded", timeout: 240000 });
      await page.waitForFunction(() => window.__benchReady || window.__benchError, null, { timeout: 240000 });
      const le = await page.evaluate(() => window.__benchError);
      if (le) throw new Error(le);
      const rows = await page.evaluate((o) => window.__bench(o), { item, heads: heads.slice(i, i + 5), poses: [process.env.STUDY_POSE ?? "stand"], size: 800, view: view === "q" ? undefined : view, hair: process.env.BENCH_HAIR, camUp: process.env.STUDY_CAMUP ? Number(process.env.STUDY_CAMUP) : 0.05 });
      for (const r of rows) {
        const f = path.join(OUT, `${r.head}-${view}.png`);
        fs.writeFileSync(f, Buffer.from(r.shots[0].split(",")[1], "base64"));
        console.log(path.relative(root, f), r.ok ? "" : "(not worn)");
      }
    } finally { await browser.close().catch(() => {}); }
  }
}
server.close();
