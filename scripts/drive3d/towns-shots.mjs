#!/usr/bin/env node
// scripts/drive3d/towns-shots.mjs — STILLS OF THE TOWNS (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "Towns").
//
// The fog on the mini-map and the full map, the reveal while driving, moving day (4 frames), the training ground in
// the old and the new club's colours, the Towns list, a visit to an old town with its kart track, and back home.
// Phone size (390 x 844, 2x), webp. Real time, not frame-stepped (the career drive has no film clock); moving day
// is held with window.__townMove.seek.
//
// No dev server: it bundles scripts/drive3d/towns-shots-harness.tsx with esbuild (the test page's career drive
// without Next.js) and serves it itself, like walk-shots.mjs.
//
//   node scripts/drive3d/towns-shots.mjs [--out docs/plans/towns-shots] [--only fog,move,compound,towns]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import http from "node:http";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const out = path.resolve(opt("out", "docs/plans/towns-shots"));
const only = opt("only", "").split(",").filter(Boolean);
const want = (k) => !only.length || only.includes(k);
fs.mkdirSync(out, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(14, 19), ...a);

// ── the light page ──
const require = createRequire(import.meta.url);
const root = path.resolve(".");
let esbuild;
try { esbuild = require("esbuild"); } catch {
  const npx = path.join(os.homedir(), ".npm/_npx");
  const hit = fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d)) : null;
  if (!hit) { console.error("towns-shots: esbuild not found (run `npx tsx -v` once to fetch it)."); process.exit(1); }
  esbuild = require(hit);
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "towns-shots-"));
fs.writeFileSync(path.join(dir, "curtain-stub.js"), "export default function LoadingCurtain() { return null; }\n");
// next/dynamic without Next.js: React.lazy in a Suspense
fs.writeFileSync(path.join(dir, "dynamic-stub.js"), `import React from "react";
export default function dynamic(load) { const L = React.lazy(() => load().then((m) => ({ default: m.default ?? m }))); return (p) => React.createElement(React.Suspense, { fallback: null }, React.createElement(L, p)); }
`);
fs.writeFileSync(path.join(dir, "nav-stub.js"), "export const useRouter = () => ({ push() {}, replace() {}, back() {}, prefetch() {} }); export const useSearchParams = () => new URLSearchParams(location.search); export const usePathname = () => location.pathname;\n");
// next/font without Next.js: every font is a blank class (the system font draws instead)
fs.writeFileSync(path.join(dir, "font-stub.js"), "const f = () => ({ className: '', variable: '', style: {} });\nexport default new Proxy(f, { get: () => f });\nexport const Bebas_Neue = f, Inter = f, Oswald = f, Anton = f, Roboto = f, Roboto_Condensed = f, Barlow = f, Barlow_Condensed = f, Teko = f, Archivo = f, Archivo_Black = f, Space_Grotesk = f, Manrope = f, Montserrat = f, Poppins = f, Rubik = f, Saira = f, Saira_Condensed = f, Russo_One = f, Black_Ops_One = f, Bungee = f, Kanit = f, Chakra_Petch = f, Orbitron = f, Exo_2 = f, Titillium_Web = f, DM_Sans = f, Outfit = f, Sora = f, Lexend = f, Figtree = f, Plus_Jakarta_Sans = f, Permanent_Marker = f, Caveat = f, Press_Start_2P = f, VT323 = f, Silkscreen = f, Staatliches = f, Alfa_Slab_One = f, Graduate = f, Racing_Sans_One = f;\n");
await esbuild.build({
  entryPoints: [path.join(root, "scripts/drive3d/towns-shots-harness.tsx")], bundle: true, format: "esm", splitting: true, outdir: path.join(dir, "o"),
  platform: "browser", target: "es2020", jsx: "automatic", logLevel: "error", sourcemap: false,
  nodePaths: [path.dirname(path.dirname(require.resolve("react/package.json", { paths: [root] })))], external: ["/star/*", "/sfx/*", "/fonts/*"],
  define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
  plugins: [{ name: "at", setup(b) {
    b.onResolve({ filter: /^@\/components\/star\/loading\/LoadingCurtain$/ }, () => ({ path: path.join(dir, "curtain-stub.js") }));
    b.onResolve({ filter: /^next\/dynamic$/ }, () => ({ path: path.join(dir, "dynamic-stub.js") }));
    b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: path.join(dir, "nav-stub.js") }));
    b.onResolve({ filter: /^next\/font\// }, () => ({ path: path.join(dir, "font-stub.js") }));
    b.onResolve({ filter: /^@\// }, (a) => b.resolve("./" + a.path.slice(2), { resolveDir: root, kind: a.kind }));
  } }],
});
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".hdr": "application/octet-stream", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };
const css = fs.existsSync(path.join(dir, "o/towns-shots-harness.css")) ? `<link rel="stylesheet" href="/_light/towns-shots-harness.css">` : "";
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}<style>html,body{margin:0;height:100%;background:#0b0d10;overflow:hidden}#host{position:fixed;inset:0}</style><div id="host"></div><script type="module" src="/_light/towns-shots-harness.js"></script>`;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if (u === "/star-drive3d-dev" || u === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end(html); return; }
  const from = u.startsWith("/_light/") ? path.join(dir, "o") : path.join(root, "public");
  const file = path.join(from, u.startsWith("/_light/") ? u.slice(8) : u);
  if (!file.startsWith(from) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
process.on("exit", () => { if (process.env.KEEP) return console.log("kept", dir); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* gone */ } });
server.unref();
log("light page at", base);

if (process.env.BUILD_ONLY) process.exit(0);
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const errors = [];
const webp = (png, to = png.replace(/\.png$/, ".webp")) => { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-quality", "82", to]); fs.unlinkSync(png); };
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("kib-transition-clips", "off"); } catch { /* fine */ } });
  let pg;
  const newPage = async () => {
    if (pg) await pg.close().catch(() => {});
    pg = await ctx.newPage();
    pg.on("pageerror", (e) => errors.push(`PAGEERROR ${e.message} ${(e.stack ?? "").split("\n").slice(1, 4).join(" | ")}`));
    pg.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) errors.push(`CONSOLE ${m.text().slice(0, 300)}`); });
  };
  const shot = async (name) => { await pg.waitForTimeout(150); const f = path.join(out, `${name}.png`); await pg.screenshot({ path: f }); webp(f); log("shot", name); };
  const ready = () => pg.waitForFunction(() => document.querySelector("[data-drive3d]")?.getAttribute("data-drive3d") === "ready" && !!window.__drive?.free, null, { timeout: 150000 });
  const open = async (q) => {
    await newPage();
    await pg.goto(`${base}/star-drive3d-dev?career=1&freedrive=1&q=medium${q}`, { waitUntil: "domcontentloaded", timeout: 240000 });
  };
  const hold = async (key, ms) => { await pg.keyboard.down(key); await pg.waitForTimeout(ms); await pg.keyboard.up(key); };
  const fullMap = async () => { await pg.click("[data-drive-minimap]"); await pg.waitForSelector("[data-drive-fullmap]"); await pg.waitForTimeout(4500); };
  const fogCount = () => pg.evaluate(() => window.__fog?.count() ?? -1);

  if (want("fog")) {
    await open(""); await ready(); await pg.waitForTimeout(2500);
    log("fog at the start", await fogCount());
    await shot("01-fog-minimap-start");
    // drive: the squares ahead lift as you pass; catch one mid-lift
    await pg.keyboard.down("KeyW");
    let before = await fogCount(), caught = false;
    for (let i = 0; i < 60 && !caught; i++) {
      await pg.waitForTimeout(120);
      const now = await fogCount();
      if (now > before + 3 && i > 12) { await pg.waitForTimeout(140); await pg.keyboard.up("KeyW"); await shot("02-reveal-while-driving"); caught = true; }
      before = now;
    }
    await pg.keyboard.up("KeyW");
    if (!caught) await shot("02-reveal-while-driving");
    await hold("KeyS", 1500);
    log("fog after a short drive", await fogCount());
    await fullMap();
    await shot("03-fog-full-map");
  }

  if (want("move")) {
    await open("&move=1");
    await pg.waitForFunction(() => { const a = document.querySelector("[data-town-move]")?.getAttribute("data-town-move"); return a && a !== "wait"; }, null, { timeout: 300000 });
    const frames = [[0.6, "04-moving-day-1-old-town"], [1.85, "05-moving-day-2-tipping-away"], [3.3, "06-moving-day-3-new-town-rising"], [5.6, "07-moving-day-4-new-town-card"]];
    for (const [t, name] of frames) { await pg.evaluate((s) => window.__townMove.seek(s), t); await pg.waitForTimeout(900); await shot(name); }
    await pg.click("[data-town-go]");
    await ready(); await pg.waitForTimeout(2500);
    await shot("08-new-town-first-drive");
  }

  if (want("compound")) {
    for (const [club, name] of [["Doncaster Rovers", "old"], ["Aston Villa", "new"]]) {
      await newPage();
      await pg.goto(`${base}/star-drive3d-dev?compound=${encodeURIComponent(club)}&q=medium`, { waitUntil: "domcontentloaded", timeout: 240000 });
      await pg.waitForFunction(() => /ready|play|done/.test(document.querySelector("[data-world3d]")?.getAttribute("data-world3d") ?? ""), null, { timeout: 300000 }).catch(() => log("compound state", "not ready"));
      await pg.waitForTimeout(3500);
      await pg.screenshot({ path: path.join(dir, `compound-${name}.png`) });
    }
    const f = path.join(out, "09-training-ground-old-v-new.png");
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(dir, "compound-old.png"), "-i", path.join(dir, "compound-new.png"), "-filter_complex", "[0][1]hstack=inputs=2,scale=iw/2:ih/2", f]);
    webp(f); log("shot", "09-training-ground-old-v-new");
  }

  if (want("towns")) {
    await open("&towns=3"); await ready(); await pg.waitForTimeout(2000);
    await fullMap();
    await pg.click("[data-map-towns]"); await pg.waitForTimeout(500);
    await shot("10-towns-list");
    const first = await pg.$$eval("[data-map-town]", (b) => b.map((x) => [x.getAttribute("data-map-town"), x.hasAttribute("disabled")]));
    log("towns", JSON.stringify(first));
    const old = first.find(([, d]) => !d)?.[0];
    const oldest = first.filter(([, d]) => !d).at(-1)?.[0] ?? old;
    await pg.click(`[data-map-town="${oldest}"]`);
    await pg.waitForSelector("[data-town-trip]"); await pg.waitForTimeout(650);
    await shot("11-trip-to-old-town");
    await pg.waitForSelector(`[data-drive-town="${oldest}"]`, { timeout: 60000 });
    await ready(); await pg.waitForTimeout(2500);
    await shot("12-old-town-drive");
    await fullMap();
    const kart = await pg.$("[data-map-place=\"kart-track\"]");
    if (kart) { await kart.click(); await pg.waitForTimeout(600); }
    await shot("13-old-town-kart-track-on-map");
    await pg.click("[data-drive-map-close]").catch(() => {}); await pg.waitForTimeout(1200);
    await pg.click("[data-drive-town-back]");
    await pg.waitForSelector("[data-town-trip]"); await pg.waitForTimeout(650);
    await shot("14-trip-back-home");
    await pg.waitForFunction(() => !document.querySelector("[data-town-trip]"), null, { timeout: 30000 });
    await ready(); await pg.waitForTimeout(2500);
    await shot("15-back-home");
  }

  // ── TOWNS v2 (docs/plans/towns-v2/) ──
  const v2 = path.resolve(opt("v2out", "docs/plans/towns-v2"));
  fs.mkdirSync(v2, { recursive: true });
  const tmp = (n) => path.join(dir, `${n}.png`);
  const stack = (names, to, scale = 2) => {
    const f = path.join(v2, `${to}.png`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...names.flatMap((n) => ["-i", tmp(n)]), "-filter_complex", `${names.map((_, i) => `[${i}]`).join("")}hstack=inputs=${names.length},scale=iw/${scale}:ih/${scale}`, f]);
    webp(f); log("shot", to);
  };
  const cam = async (n) => { for (let i = 0; i < n; i++) { await pg.keyboard.press("KeyC"); await pg.waitForTimeout(500); } };

  if (want("upkeep")) {
    // the same street at the four steps: your street from your gate, and the high street from its bay
    for (const [where, q] of [["street", ""], ["highstreet", "&at=highstreet"]]) {
      const names = [];
      for (const u of [0, 1, 2, 3]) {
        await open(`&fog=0&upkeep=${u}${q}`); await ready(); await pg.waitForTimeout(3500);
        await cam(2); await pg.waitForTimeout(1200);
        const n = `up-${where}-${u}`; await pg.screenshot({ path: tmp(n) }); names.push(n);
        log("upkeep", where, u, JSON.stringify(await pg.evaluate(() => window.__drive?.stats?.())));
        if (u === 0 || u === 3) { fs.copyFileSync(tmp(n), path.join(v2, `upkeep-${where}-${u}.png`)); webp(path.join(v2, `upkeep-${where}-${u}.png`)); }
      }
      stack(names, `upkeep-${where}-0123`);
    }
  }

  if (want("layouts")) {
    // three clubs' towns: the mini-map at the start, and the 3D full map with no fog
    const clubs = (opt("clubs", "Arsenal,Doncaster Rovers,Crystal Palace")).split(",");
    const minis = [], boards = [];
    for (const [i, club] of clubs.entries()) {
      await open(`&fog=0&club=${encodeURIComponent(club)}`); await ready(); await pg.waitForTimeout(3000);
      const n = `mini-${i}`; await pg.screenshot({ path: tmp(n) }); minis.push(n);
      await fullMap();
      log("layout", club, await pg.evaluate(() => document.querySelector("[data-drive-fullmap]")?.getAttribute("data-drive-fullmap")));
      const b = `board-${i}`; await pg.screenshot({ path: tmp(b) }); boards.push(b);
    }
    stack(minis, "layouts-minimap-3-towns");
    stack(boards, "layouts-fullmap-3-towns");
    fs.copyFileSync(tmp(boards[0]), path.join(v2, "fullmap-3d.png")); webp(path.join(v2, "fullmap-3d.png"));
  }
} finally {
  await browser.close();
  if (errors.length) { console.log(`\n${errors.length} page error(s):`); for (const e of [...new Set(errors)].slice(0, 20)) console.log(" ", e); }
}
process.exit(0);
