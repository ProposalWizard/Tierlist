#!/usr/bin/env node
// scripts/drive3d/drive-film.mjs — THE CAR, DRIVEN AND FILMED (driving 1a, 30 Dec 2026; docs/plans/CITY_BUILD.md).
//
// Opens the free drive at phone size on the light page (scripts/drive3d/walk-shots-harness.tsx, bundled by esbuild: no
// dev server) and drives it with a real thumb on the screen, on the game's own clock stepped picture by picture
// (window.__frameStep). Two jobs:
//   node scripts/drive3d/drive-film.mjs --out dir --plan plan.mjs [--q medium] [--car hatch] [--view 390x844] [--scale 2]
// A plan's default export gets { pg, thumb, up, adv, shot, film, car, put, stats, log } and does what it likes.
//   --root dir   take the game's code from another folder (a copy of an older version: the "before" picture)
// Run it under the picture lock (gl2.lock) on the shared machine.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import http from "node:http";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const out = path.resolve(opt("out", "drive-film"));
const root = path.resolve(opt("root", "."));
const [vw, vh] = opt("view", "390x844").split("x").map(Number);
const scale = Number(opt("scale", "2"));
fs.mkdirSync(out, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const npx = path.join(os.homedir(), ".npm/_npx");
const require = createRequire(import.meta.url);
let esbuild; try { esbuild = require("esbuild"); } catch { esbuild = require(fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d))); }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "drive-film-"));
process.on("exit", () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* gone */ } });
fs.writeFileSync(path.join(dir, "stub.js"), "export default function LoadingCurtain() { return null; }\n");
await esbuild.build({
  entryPoints: [path.join(root, "scripts/drive3d/walk-shots-harness.tsx")], bundle: true, format: "esm", splitting: true, outdir: path.join(dir, "o"), preserveSymlinks: true,
  platform: "browser", target: "es2020", jsx: "automatic", logLevel: "error", define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
  plugins: [{ name: "at", setup(b) {
    b.onResolve({ filter: /^@\/components\/star\/loading\/LoadingCurtain$/ }, () => ({ path: path.join(dir, "stub.js") }));
    b.onResolve({ filter: /^@\// }, (a) => b.resolve("./" + a.path.slice(2), { resolveDir: root, kind: a.kind }));
  } }],
});
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#0b0d10;overflow:hidden}#host{position:fixed;inset:0}canvas{display:block;width:100%;height:100%}</style><div id="host"></div><script type="module" src="/_light/walk-shots-harness.js"></script>`;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if (u === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end(html); return; }
  const from = u.startsWith("/_light/") ? path.join(dir, "o") : path.join(root, "public");
  const file = path.join(from, u.startsWith("/_light/") ? u.slice(8) : u);
  if (!file.startsWith(from) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }); fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r)); server.unref();

const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: scale, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errors.push(`PAGEERROR ${e.message}`));
  pg.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load/.test(m.text())) errors.push(`CONSOLE ${m.text().slice(0, 300)}`); });
  let T = 0, down = false, n = 0;
  const adv = async (s) => { T += s; await pg.evaluate((t) => window.__frameStep.seek(t), T); };
  const base = [vw * (vw > vh ? 0.72 : 0.5), vh * (vw > vh ? 0.68 : 0.76)];
  const api = {
    pg, log, adv,
    open: async (q = opt("q", "medium"), extra = "") => {
      T = 0; down = false;
      await pg.goto(`http://127.0.0.1:${server.address().port}/?film=1&q=${q}&car=${opt("car", "hatch")}${extra}`, { waitUntil: "domcontentloaded", timeout: 240000 });
      await pg.waitForFunction(() => document.querySelector("[data-drive3d]")?.getAttribute("data-drive3d") === "ready" && (!!window.__drive?.free || location.search.includes("guided=1")) && !!window.__frameStep, null, { timeout: 300000 });
      await pg.waitForFunction(() => !window.__drive.foot || window.__drive.foot.ready(), null, { timeout: 240000 });
      await adv(0.5);
    },
    /** The thumb at (dx, dy) pixels from where it went down. */
    thumb: async (dx, dy) => { if (!down) { down = true; await pg.mouse.move(...base); await pg.mouse.down(); } await pg.mouse.move(base[0] + dx, base[1] + dy); },
    up: async () => { down = false; await pg.mouse.up(); },
    car: () => pg.evaluate(() => { const c = window.__drive.free.car; return { x: c.x, z: c.z, yaw: c.yaw, v: c.v, slide: c.slide, kerb: c.kerb }; }),
    put: (o) => pg.evaluate((p) => Object.assign(window.__drive.free.car, p), o),
    stats: () => pg.evaluate(() => window.__drive.stats()),
    shot: async (name) => { await adv(1 / 60); await pg.waitForTimeout(80); await pg.screenshot({ path: path.join(out, `${name}.jpg`), type: "jpeg", quality: 92 }); log("shot", name); },
    /** A film picture: the clock on by `s`, then the screen as it is. */
    film: async (s = 1 / 30) => { await adv(s); await pg.screenshot({ path: path.join(out, `f${String(n++).padStart(5, "0")}.jpg`), type: "jpeg", quality: 90 }); if (n % 30 === 0) log("film", n); },
    encode: (name, fps = 30) => { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", path.join(out, "f%05d.jpg"), "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(out, name)]); for (const f of fs.readdirSync(out)) if (/^f\d{5}\.jpg$/.test(f)) fs.unlinkSync(path.join(out, f)); },
  };
  await (await import(pathToFileURL(path.resolve(opt("plan"))).href)).default(api);
} finally { await browser.close(); }
if (errors.length) { console.log("ERRORS\n" + [...new Set(errors)].join("\n")); process.exitCode = 1; }
