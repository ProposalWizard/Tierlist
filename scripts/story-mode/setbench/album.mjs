#!/usr/bin/env node
/**
 * THE ALBUM: many pictures from a list, in one go, without the website. For one quick look at a place use shoot.mjs.
 *
 *   flock -w 600 /home/user/wt/gl.lock nice -n 10 node scripts/story-mode/setbench/album.mjs \
 *     --list=scripts/story-mode/setbench/lists/inside.mjs [--only=kitchen,van-rain] [--size=390x844,1440x900] \
 *     --out=/tmp/album [--tier=medium] [--webp=docs/research/pictures/…] [--with=/folder/of/changed/files]
 *
 * A list is a file with `export default [ { name, set, mood, options, cast, props, holds, shots, … } ]` (album.ts `Order`).
 * `--with`: another builder's changed files (same paths under it), used instead of ours: see your place with their people
 * before anything is merged. Hold the lock for two minutes at most: ask for a few pictures at a time (`--only`).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
const arg = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const req = createRequire(import.meta.url);
const t0 = Date.now();

function findEsbuild() {
  for (const f of [process.env.ESBUILD, path.join(root, "node_modules/esbuild")].filter(Boolean)) if (fs.existsSync(path.join(f, "package.json"))) return req(f);
  const npx = path.join(os.homedir(), ".npm/_npx");
  for (const d of fs.existsSync(npx) ? fs.readdirSync(npx) : []) { const f = path.join(npx, d, "node_modules/esbuild"); if (fs.existsSync(path.join(f, "package.json"))) return req(f); }
  throw new Error("esbuild not found: run `npx tsx --version` once (it brings it), or set ESBUILD=<folder>");
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "album-"));
const bundle = path.join(tmp, "b");
// another builder's files over ours: a tree of links to our own files, with theirs put in their place
let src = root;
const over = typeof arg.with === "string" ? path.resolve(arg.with) : null;
if (over) {
  src = path.join(tmp, "src"); fs.mkdirSync(src);
  for (const d of ["lib", "scripts", "components"]) execFileSync("cp", ["-rs", path.join(root, d), path.join(src, d)]);
  for (const f of ["tsconfig.json", "package.json"]) fs.copyFileSync(path.join(root, f), path.join(src, f));
  fs.symlinkSync(fs.realpathSync(path.join(root, "node_modules")), path.join(src, "node_modules"));
  execFileSync("cp", ["-r", "--remove-destination", `${over}/.`, src]);
}
await findEsbuild().build({
  entryPoints: [path.join(src, "scripts/story-mode/setbench/album.ts")], bundle: true, splitting: true, format: "esm", outdir: bundle, sourcemap: false, logLevel: "error", preserveSymlinks: !!over,
  tsconfig: path.join(src, "tsconfig.json"), nodePaths: [path.join(root, "node_modules")], target: "es2022", define: { "process.env.NODE_ENV": '"development"' }, loader: { ".mp3": "dataurl", ".png": "dataurl" },
});
const types = { ".js": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".hdr": "application/octet-stream" };
const page0 = `<!doctype html><meta charset="utf-8"><style>html,body,#stage{margin:0;width:100%;height:100%;background:#0b0d10;overflow:hidden}#stage{position:fixed;inset:0}</style><div id="stage"></div><script>window.process={env:{}}</script><script type="module" src="/__b/album.js"></script>`;
const pub = path.join(root, "public");
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (u === "/") { r.setHeader("content-type", "text/html"); return r.end(page0); }
  let f = u.startsWith("/__b/") ? path.join(bundle, u.slice(5)) : path.join(pub, u);
  if (!f.startsWith(bundle) && !f.startsWith(pub)) { r.statusCode = 403; return r.end(); }
  if (over && f.startsWith(pub) && fs.existsSync(path.join(over, "public", u))) f = path.join(over, "public", u);
  fs.readFile(f, (e, b) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", types[path.extname(f)] ?? "application/octet-stream"); r.end(b); });
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));

const list = (await import(pathToFileURL(path.resolve(String(arg.list))).href)).default;
const only = typeof arg.only === "string" ? arg.only.split(",") : null;
const orders = list.filter((o) => !only || only.some((n) => (n.endsWith("*") ? o.name.startsWith(n.slice(0, -1)) : o.name === n)));
if (!orders.length) throw new Error(`nothing in the list called ${arg.only}: ${list.map((o) => o.name).join(", ")}`);
const { chromium } = req("playwright");
const exe = fs.existsSync("/opt/pw-browsers/chromium") && fs.statSync("/opt/pw-browsers/chromium").isFile() ? { executablePath: "/opt/pw-browsers/chromium" } : {};
const browser = await chromium.launch({ ...exe, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const out = String(arg.out ?? "/tmp/album"), files = [];
fs.mkdirSync(path.dirname(out), { recursive: true });
let bad = 0;
try {
  for (const size of String(arg.size ?? "390x844").split(",")) {
    const [w, h] = size.split("x").map(Number);
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => { bad++; console.log("page error:", e.message); });
    page.on("console", (m) => { if (m.type() === "error" && !/favicon|404/.test(m.text())) { bad++; console.log("console:", m.text().slice(0, 400)); } });
    page.on("response", (r) => { if (r.status() === 404 && !/favicon/.test(r.url())) console.log("missing file:", new URL(r.url()).pathname); });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.__benchReady, null, { timeout: 60000 });
    for (const o of orders) {
      const { name, ...rest } = o;
      const made = await page.evaluate((x) => window.__bench.open(x), { cast: [], shots: [], ...rest, tier: arg.tier ?? rest.tier ?? "medium", light: arg.light ?? rest.light });
      await page.waitForTimeout(Number(arg.settle ?? 700));
      for (let i = 0; i < made.shots; i++) {
        await page.evaluate((k) => { window.__bench.draw(k); window.__bench.draw(k, 0.05); }, i);
        const label = rest.shots?.[i]?.name ?? (made.shots > 1 ? String(i + 1) : ""), f = `${out}-${name}${label ? `-${label}` : ""}-${w}x${h}.png`;
        await page.screenshot({ path: f, timeout: 120000 });
        files.push({ f, name: `${name}${label ? `-${label}` : ""}`, w, h });
      }
      const c = await page.evaluate((s) => window.__bench.counts(s), o.set);
      console.log(`${name} ${w}x${h}: ${made.shots} picture${made.shots > 1 ? "s" : ""}, built in ${(made.ms / 1000).toFixed(1)} s. The place: ${c.set ? `${c.set.draws} draws, ${c.set.tris} triangles` : "?"}`);
      if (arg.counts) console.log(JSON.stringify(c, null, 1));
    }
    await page.close();
  }
} finally { await browser.close(); server.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
fs.writeFileSync(`${out}-files.json`, JSON.stringify(files));
if (typeof arg.webp === "string") {
  fs.mkdirSync(path.resolve(root, arg.webp), { recursive: true });
  execFileSync("python3", ["-c", "import sys,json,os\nfrom PIL import Image\nfor x in json.load(open(sys.argv[1])):\n  im=Image.open(x['f']).convert('RGB')\n  if x['w']>1000: im=im.resize((1000,round(x['h']*1000/x['w'])),Image.LANCZOS)\n  im.save(os.path.join(sys.argv[2],x['name']+('' if x['w']<x['h'] else '-wide')+'.webp'),quality=78,method=6)", `${out}-files.json`, path.resolve(root, arg.webp)]);
}
console.log(`${files.length} pictures (${out}-…) in ${Math.round((Date.now() - t0) / 1000)} s${bad ? `, ${bad} errors` : ""}`);
process.exit(bad ? 1 : 0);
