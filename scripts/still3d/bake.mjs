#!/usr/bin/env node
/**
 * THE READY-MADE PICTURES OF THE 3D PLAYER (card E8; read README.md beside this file).
 *
 *   node scripts/still3d/bake.mjs                    every head, every pose (about a minute a head)
 *   node scripts/still3d/bake.mjs h24 --pose=home    only this
 *   node scripts/still3d/bake.mjs h11 --check=DIR    no baking: real 3D and painted, side by side, into DIR
 *   node scripts/still3d/bake.mjs --missing          only the ones not there yet
 *   node scripts/still3d/bake.mjs --keep             all again, but the patterns and the number's place as they are
 *   node scripts/still3d/bake.mjs --ball             the ball at his feet
 *   node scripts/still3d/bake.mjs --office           the signing office with nobody in it
 *   node scripts/still3d/bake.mjs --gala=ball|awards  the Golden Ball's stage, the awards room: empty
 *   node scripts/still3d/bake.mjs --prizes           the Star Pass prizes that are live 3D
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const flag = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const only = args.filter((a) => !a.startsWith("--"));
const OUT = path.resolve(flag("out") ?? path.join(root, "public/star/still3d"));
fs.mkdirSync(OUT, { recursive: true });

let esbuild;
try { esbuild = require("esbuild"); } catch {
  const npx = path.join(os.homedir(), ".npm/_npx");
  const hit = fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d)) : null;
  if (!hit) { console.error("head pictures: esbuild not found (run `npx tsx -v` once to fetch it)."); process.exit(1); }
  esbuild = require(hit);
}
const js = fs.mkdtempSync(path.join(os.tmpdir(), "still3d-"));
process.on("exit", () => fs.rmSync(js, { recursive: true, force: true }));
await esbuild.build({
  entryPoints: [path.join(root, "scripts/still3d/page.ts")], bundle: true, format: "esm", splitting: true, outdir: js,
  platform: "browser", target: "es2020", jsx: "automatic", alias: { "@": root }, logLevel: "error",
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
});
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".glb": "model/gltf-binary", ".wasm": "application/wasm" };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if (u === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end('<!doctype html><meta charset="utf-8"><script type="module" src="/_js/page.js"></script>'); return; }
  const base = u.startsWith("/_js/") ? js : path.join(root, "public");
  const file = path.join(base, u.startsWith("/_js/") ? u.slice(5) : u);
  if (!file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const poses = (flag("pose") ?? "home,back,bust,suit").split(",");
const WEARS = JSON.parse(flag("wear") ?? "null") ?? { skin: "#6b3d1f", hair: "#17110d", shirt: "#d2122e", trim: "#ffffff", shorts: "#111111", socks: "#d2122e", number: 11, name: "Mendes" };
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let failed = 0;
const bytes = (u) => Buffer.from(u.split(",")[1], "base64");
/** Packs one picture with python's Pillow (webp): soft with its colours kept under the see-through dots, or lossless. */
function pack(png, file, how) {
  const tmp = path.join(js, "x.png"); fs.writeFileSync(tmp, png);
  const r = spawnSync("python3", ["-c", `import sys
from PIL import Image
im=Image.open(sys.argv[1]); how=sys.argv[3]
if how=="lossless": im.convert("RGB").save(sys.argv[2],"WEBP",lossless=True,quality=100,method=6)
elif how=="light": im.convert("RGB").save(sys.argv[2],"WEBP",quality=int(sys.argv[4]),method=6)
else: im.save(sys.argv[2],"WEBP",quality=int(sys.argv[4]),method=6,exact=True,alpha_quality=100)`, tmp, file, how, how === "light" ? "90" : "92"], { encoding: "utf8" });
  if (r.status) throw new Error(r.stderr);
  return fs.statSync(file).size;
}
try {
  const page = await browser.newPage({ viewport: { width: 400, height: 420 }, deviceScaleFactor: args.includes("--prizes") || args.includes("--office") || flag("gala") ? 2 : 1 });
  page.on("pageerror", (e) => { failed++; console.log("page error:", e.message.slice(0, 300)); });
  page.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text().slice(0, 300)); });
  page.setDefaultTimeout(600000);
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.__heads, null, { timeout: 60000 });
  const gala = flag("gala"); // ball | awards, "--gala=ball:12.5" for another moment
  if (gala) {
    const [which, t] = gala.split(":");
    await page.setViewportSize({ width: 480, height: 1000 });
    console.log(await page.evaluate(([a, b]) => window.__gala(a, b), [which, t === undefined ? -1 : +t]));
    const f = path.join(js, "gala.png"); await page.locator("#office").screenshot({ path: f, timeout: 90000 });
    console.log(which, (pack(fs.readFileSync(f), path.join(OUT, `gala-${which}.webp`), "light") / 1024).toFixed(0), "KB");
  } else if (args.includes("--office")) {
    await page.setViewportSize({ width: 480, height: 1000 });
    console.log(await page.evaluate(() => window.__office()));
    const f = path.join(js, "office.png"); await page.locator("#office").screenshot({ path: f, timeout: 60000 });
    console.log("office", (pack(fs.readFileSync(f), path.join(OUT, "office.webp"), "light") / 1024).toFixed(0), "KB");
  } else if (args.includes("--prizes")) {
    for (let i = 0; ; i++) {
      const name = await page.evaluate((n) => window.__prize(n), i);
      if (!name) break;
      const f = path.join(js, "prize.png"); await page.locator("#prize").screenshot({ path: f, omitBackground: true });
      console.log(name, (pack(fs.readFileSync(f), path.join(OUT, name), "clear") / 1024).toFixed(0), "KB");
    }
  } else if (args.includes("--ball")) { // his ball, cut to its own box (the box is BALL_AT in lib/star/still3d/still.ts)
    const f = path.join(js, "ball.png"); fs.writeFileSync(f, bytes(await page.evaluate(() => window.__stillBall())));
    const r = spawnSync("python3", ["-c", "import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]); b=im.getbbox(); print(b, b[2]-b[0], b[3]-b[1]); im.crop(b).save(sys.argv[2],'WEBP',quality=90,method=6)", f, path.join(OUT, "ball.webp")], { encoding: "utf8" });
    console.log("ball", r.stdout, r.stderr);
    for (const h of ["h11", "h1", "h16"]) console.log(h, JSON.stringify(await page.evaluate((x) => window.__stillBones(x), h)));
  } else for (const h of (await page.evaluate(() => window.__heads))) for (const pose of poses) {
    if (only.length && !only.includes(h)) continue;
    if (pose === "suit" && !(await page.evaluate(() => window.__suits)).includes(h)) continue; // (the boss, the chairman, your agent)
    const t0 = Date.now();
    if (flag("check")) {
      fs.mkdirSync(flag("check"), { recursive: true });
      for (const kind of ["True", "Painted"]) { const u = await page.evaluate(([k, a, b, c]) => window[`__still${k}`](a, b, c), [kind, h, pose, WEARS]); if (u) fs.writeFileSync(path.join(flag("check"), `${h}-${pose}-${kind.toLowerCase()}.png`), bytes(u)); }
    } else {
      if (h === "h21" && pose !== "bust" && pose !== "suit") continue; // (older men: never your player)
      for (const hair of ["dark", "fair"]) for (const shaven of [false, true]) {
        if (shaven && (pose === "back" || !(await page.evaluate(() => window.__bearded)).includes(h))) continue;
        if (hair === "fair" && ((h === "h21" && pose !== "suit") || (await page.evaluate(() => window.__darkOnly)).includes(h))) continue;
        const mid = (hair === "fair" ? "fair-" : "") + (shaven ? "shaven-" : ""), there = (k) => fs.existsSync(path.join(OUT, `${h}-${pose}-${k}.webp`));
        if (args.includes("--missing") && there(`${mid}l`)) continue;
        const got = await page.evaluate(([a, b, c, d, e]) => window.__still(a, b, c, d, e), [h, pose, hair, shaven, pose !== "suit" && hair === "dark" && !shaven && !(args.includes("--keep") && there("stripes"))]);
        const sizes = Object.entries(got).map(([k, u]) => `${k} ${(pack(bytes(u), path.join(OUT, `${h}-${pose}-${k.length === 1 && k !== "n" ? mid : ""}${k}.webp`), k === "l" ? "light" : k === "c" ? "clear" : "lossless") / 1024).toFixed(0)}`);
        console.log(`${h} ${pose} ${mid || "dark"}: ${sizes.join(", ")} KB`);
      }
    }
    console.log(`  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
} finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);
