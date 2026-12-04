#!/usr/bin/env node
/**
 * THE ACCESSORY BENCH's contact sheets (docs/plans/ACCESSORY_FIT.md). No dev server: packs
 * scripts/fit3d/bench-harness.ts with esbuild and serves it with public/ (the scripts/people-options.mjs way).
 * One browser at a time.
 *
 *   node scripts/fit3d/bench-sheet.mjs sheet <item> [tag]            every head × 3 poses (stand, stride, turned):
 *                                                                    docs/plans/accessory-fit/bench-<item>[-tag].webp
 *   node scripts/fit3d/bench-sheet.mjs pick <tag> [item,item…]       4 heads, the stand and turned poses, for each item:
 *                                                                    docs/plans/accessory-fit/<item>-<tag>.webp
 * Items: helmet cap beanie glasses watch headphones phone. BENCH_HEADS=h1,h3,… to choose the heads.
 * BENCH_OUT=docs/plans/accessory-fit-v2 to write elsewhere; BENCH_VIEW=front|side|back for another camera on the head.
 * BENCH_HAIR=w1:longLoose,w2:pixie for other hair on some heads.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [mode = "sheet", a1 = "helmet", a2 = ""] = process.argv.slice(2);
const OUT = path.resolve(process.env.BENCH_OUT ?? "docs/plans/accessory-fit");
fs.mkdirSync(OUT, { recursive: true });
const root = path.resolve(".");
let esbuild;
try { esbuild = require("esbuild"); } catch {
  const npx = path.join(os.homedir(), ".npm/_npx");
  const hit = fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d)) : null;
  if (!hit) { console.error("bench-sheet: esbuild not found (run `npx tsx -v` once to fetch it)."); process.exit(1); }
  esbuild = require(hit);
}
const bundle = fs.mkdtempSync(path.join(os.tmpdir(), "fit-bench-"));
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
const webp = (png, file, q = 80) => { const tmp = file.replace(/\.webp$/, ".png"); fs.writeFileSync(tmp, png); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-quality", String(q), file]); fs.unlinkSync(tmp); };

async function run(opts) {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    await page.goto(`http://127.0.0.1:${port}/p`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await page.waitForFunction(() => window.__benchReady || window.__benchError, null, { timeout: 240000 });
    const le = await page.evaluate(() => window.__benchError);
    if (le) throw new Error(le);
    const r = await page.evaluate((o) => window.__bench(o), { view: process.env.BENCH_VIEW, hair: process.env.BENCH_HAIR, ...opts });
    if (errs.length) console.log(`  page errors: ${errs.slice(0, 3).join(" | ").slice(0, 400)}`);
    return r;
  } finally { await browser.close().catch(() => {}); }
}

async function sheet(file, title, rows, cols) {
  const html = `<style>body{margin:0;background:#101418;font-family:Arial,Helvetica,sans-serif;color:#fff}h1{font-size:24px;margin:10px 12px}.r{display:flex;gap:6px;padding:4px 10px;align-items:center}.l{width:150px;font-size:16px;font-weight:bold}.h{display:flex;gap:6px;padding:0 10px 0 170px;font-size:14px;opacity:.8}.h div{width:${rows[0]?.shots?.length ? 300 : 300}px}img{width:300px;display:block;border-radius:4px}</style><h1>${title}</h1><div class="h">${cols.map((c) => `<div>${c}</div>`).join("")}</div>${rows.map((r) => `<div class="r"><div class="l">${r.label}</div>${r.shots.map((s) => `<img src="${s}">`).join("")}</div>`).join("")}`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 170 + cols.length * 306 + 20, height: 100 }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.waitForTimeout(400);
    webp(await page.screenshot({ type: "png", fullPage: true }), file, 78);
  } finally { await browser.close().catch(() => {}); }
  console.log(`sheet: ${path.relative(root, file)}`);
}

const heads = process.env.BENCH_HEADS?.split(",");
if (mode === "sheet") {
  const item = a1, tag = a2 ? `-${a2}` : "";
  // every head, three poses (a few heads per browser: memory is shared with the other builders)
  const all = ["h1", "h2", "h3", "h4", "h5", "h6", "m1", "m2", "h7", "h8", "h9", "m3", "w1", "w2", "w3"].filter((h) => !heads || heads.includes(h));
  const rows = [];
  for (let i = 0; i < all.length; i += 5) rows.push(...(await run({ item, heads: all.slice(i, i + 5) })));
  await sheet(path.join(OUT, `bench-${item}${tag}.webp`), `${item}: every head, three poses${a2 ? ` (${a2})` : ""}`, rows, ["stand", "mid-stride", "head and wrist turned"]);
} else if (mode === "pick") {
  const tag = a1, items = (a2 || "helmet,cap,glasses,phone").split(",");
  const pick = heads ?? ["h3", "h1", "m1", "w1"];
  for (const item of items) {
    const rows = await run({ item, heads: pick, poses: ["stand", "turned"] });
    await sheet(path.join(OUT, `${item}-${tag}.webp`), `${item}, ${tag.toUpperCase()}: four heads, standing and turned`, rows, ["stand", "head and wrist turned"]);
  }
}
server.close();
