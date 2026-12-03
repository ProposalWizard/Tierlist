#!/usr/bin/env node
// scripts/drive3d/walk-shots.mjs — STILLS OF WALKING, THE BIKE AND THE STREET MOMENTS
// (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "On foot and by bike"; lib/star/drive3d/footScene.ts).
//
// Opens the free drive from home at phone size (390 x 844, 2x), frame-stepped (window.__frameStep.seek): nothing
// moves until this script asks, so every picture is the same each run and a walk or pedal cycle can be caught at
// exact points. Buttons are pressed through the scene's own controller (window.__drive.foot), the same calls the
// screen's buttons make; driving and walking use the keyboard keys.
//
// By default it needs NO dev server: it bundles scripts/drive3d/walk-shots-harness.tsx with esbuild (the drive's
// real screen, no Next.js) and serves it itself. The dev server needs about 4 GB for this page.
//
//   node scripts/drive3d/walk-shots.mjs [--out docs/plans/walk-bike-shots] [--only stats,out,walk,bike,moments,peds] [--q medium]
//   node scripts/drive3d/walk-shots.mjs --base http://localhost:3000     (the dev server's own test page instead)
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import http from "node:http";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const out = path.resolve(opt("out", "docs/plans/walk-bike-shots"));
let base = opt("base", "light");
const only = opt("only", "").split(",").filter(Boolean);
const Q = opt("q", "medium");
const want = (k) => !only.length || only.includes(k);
fs.mkdirSync(out, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(14, 19), ...a);

// ── the light page: an esbuild bundle and a small file server (public/ for the models and the map) ──
if (base === "light") {
  const require = createRequire(import.meta.url);
  const root = path.resolve(".");
  let esbuild;
  try { esbuild = require("esbuild"); } catch {
    const npx = path.join(os.homedir(), ".npm/_npx");
    const hit = fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d)) : null;
    if (!hit) { console.error("walk-shots: esbuild not found (run `npx tsx -v` once to fetch it, or pass --base with a dev server)."); process.exit(1); }
    esbuild = require(hit);
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "walk-shots-"));
  // the loading curtain uses the site's font loader (Next.js only): a blank stands in for it here
  fs.writeFileSync(path.join(dir, "curtain-stub.js"), "export default function LoadingCurtain() { return null; }\n");
  await esbuild.build({
    entryPoints: [path.join(root, "scripts/drive3d/walk-shots-harness.tsx")], bundle: true, format: "esm", splitting: true, outdir: path.join(dir, "o"),
    platform: "browser", target: "es2020", jsx: "automatic", logLevel: "error", sourcemap: false,
    define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
    plugins: [{ name: "at", setup(b) {
      b.onResolve({ filter: /^@\/components\/star\/loading\/LoadingCurtain$/ }, () => ({ path: path.join(dir, "curtain-stub.js") }));
      b.onResolve({ filter: /^@\// }, (a) => b.resolve("./" + a.path.slice(2), { resolveDir: root, kind: a.kind }));
    } }],
  });
  const TYPES = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".hdr": "application/octet-stream", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };
  const css = fs.existsSync(path.join(dir, "o/walk-shots-harness.css")) ? `<link rel="stylesheet" href="/_light/walk-shots-harness.css">` : "";
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}<style>html,body{margin:0;height:100%;background:#0b0d10;overflow:hidden}#host{position:fixed;inset:0}canvas{display:block;width:100%;height:100%}</style><div id="host"></div><script type="module" src="/_light/walk-shots-harness.js"></script>`;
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
  base = `http://127.0.0.1:${server.address().port}`;
  process.on("exit", () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* gone */ } });
  server.unref();
  log("light page at", base);
}

const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const errors = [];
const webp = (png) => { const to = png.replace(/\.png$/, ".webp"); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-vf", "scale=iw*0.75:ih*0.75:flags=lanczos", "-quality", "82", to]); fs.unlinkSync(png); };
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* fine */ } });
  let pg;
  const newPage = async () => {
    if (pg) await pg.close().catch(() => {});
    pg = await ctx.newPage();
    pg.on("pageerror", (e) => errors.push(`PAGEERROR ${e.message}`));
    pg.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) errors.push(`CONSOLE ${m.text().slice(0, 300)}`); if (m.type() === "warning" && /drive|foot/.test(m.text())) errors.push(`WARN ${m.text().slice(0, 300)}`); });
  };
  await newPage();
  const tidy = () => pg.addStyleTag({ content: ".tr-float,[data-cookie-banner],[class*=\"fixed left-0 top-1/2\"],[data-page-guide]{display:none!important}" }).catch(() => {});
  let T = 0;
  /** Move the clock on by `s` seconds (60 steps a second), then draw once. */
  const adv = async (s) => { T += s; await pg.evaluate((t) => window.__frameStep.seek(t), T); await pg.waitForTimeout(50); };
  const shot = async (name) => { await tidy(); await adv(1 / 60 + 1e-6); await pg.waitForTimeout(120); const f = path.join(out, `${name}.png`); await pg.screenshot({ path: f }); webp(f); log("shot", name); };
  const foot = (code) => pg.evaluate(`(() => { const f = window.__drive.foot, d = window.__drive; ${code} })()`);
  const state = () => pg.evaluate(() => window.__drive.foot.debug.state());
  const stats = async (label) => { await adv(0.02); const s = await pg.evaluate(() => ({ ...window.__drive.stats(), foot: window.__drive.foot?.debug.stats() })); log("STATS", label, JSON.stringify(s)); return s; };
  const open = async (q = Q, extra = "") => {
    T = 0;
    await pg.goto(`${base}/star-drive3d-dev?free=home&bare=1&film=1&call=none&event=none&q=${q}${extra}`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await pg.waitForFunction(() => document.querySelector("[data-drive3d]")?.getAttribute("data-drive3d") === "ready" && !!window.__drive?.free && !!window.__frameStep, null, { timeout: 300000 });
    if (!/nofoot/.test(extra)) await pg.waitForFunction(() => window.__drive.foot?.ready(), null, { timeout: 240000 });
    await adv(0.5);
  };
  const KEY = { up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD" };
  /** Hold keys for `s` seconds of the game's clock. */
  const hold = async (keys, s) => { for (const k of keys) await pg.keyboard.down(KEY[k]); await adv(s); for (const k of keys) await pg.keyboard.up(KEY[k]); await adv(0.02); };
  /** Brake until the car stands still. */
  const stop = async () => { await pg.keyboard.down(KEY.down); for (let i = 0; i < 80; i++) { await adv(0.05); if (await pg.evaluate(() => Math.abs(window.__drive.free.car.v) < 0.25)) break; } await pg.keyboard.up(KEY.down); await adv(0.4); };
  const SCENES = {};

  SCENES.stats = async () => {
    for (const q of ["low", "medium"]) {
      await open(q, "&nofoot=1"); await hold(["up"], 3); await stop();
      await stats(`${q} car, before this work (nofoot)`);
      await open(q); await hold(["up"], 3); await stop();
      await stats(`${q} car, now`);
      await foot("f.getOut()"); await adv(2.5);
      await stats(`${q} on foot`);
      await foot("f.bike()"); await adv(0.6); await foot("f.bike()"); await adv(1);
      await stats(`${q} on the bike`);
      await foot("f.bike()"); await adv(0.5);
      await foot("f.debug.spawn('kickabout', 9)"); await adv(1.0);
      await stats(`${q} on foot with a moment`);
    }
  };

  SCENES.out = async () => {
    await open();
    await hold(["up"], 5); await stop();
    await shot("01-stopped-mid-street-get-out-button");
    await foot("f.getOut()");
    await adv(0.12); await shot("02-getting-out-1-door-side");
    await adv(0.5); await shot("03-getting-out-2-stepping-away");
    await adv(1.4); await shot("04-getting-out-3-walk-camera");
    log("state", JSON.stringify(await state()));
  };

  /** Advance until `test(state)` is true (or `max` seconds of the game's clock). */
  const until = async (test, max = 20, step = 0.25) => { for (let t = 0; t < max; t += step) { await adv(step); const s = await state(); if (test(s)) return s; } return state(); };
  const walkTo = async (x, z, max = 25) => { const ok = await foot(`return f.debug.walkTo(${x}, ${z})`); if (!ok) log("  no path to", x, z); await adv(0.1); return until((s) => !s.walking, max); };
  /** Push the walking stick toward a world heading (radians; 0 = +z). */
  const push = async (yaw, mag, s) => { const st = await state(); const a = yaw - st.camYaw; await foot(`f.stick(${-Math.sin(a) * mag}, ${-Math.cos(a) * mag})`); await adv(s); };
  const view = (v) => foot(`f.debug.view(${JSON.stringify(v)})`);
  const SIDE = { yaw: Math.PI / 2, back: 3.4, up: 1.05, lookY: 0.95, fov: 40 };
  const ROAD = { ...SIDE, yaw: -Math.PI / 2 };
  const outOfCar = async (driveS = 5, q = Q) => { await open(q); if (driveS) { await hold(["up"], driveS); await stop(); } await foot("f.getOut()"); await adv(1.4); return state(); };
  /** How fast a planted foot moves over the ground (it should not): sampled every step for 1.5 s. */
  const feet = async (what) => {
    const fs2 = []; for (let i = 0; i < 90; i++) { await adv(1 / 60); fs2.push(await foot("return f.debug.feet()")); }
    let worst = 0, sum = 0, n = 0;
    for (const o of [0, 3]) { const lo = Math.min(...fs2.map((f) => f[o + 1])); for (let i = 1; i < fs2.length; i++) if (fs2[i][o + 1] < lo + 0.012 && fs2[i - 1][o + 1] < lo + 0.012) { const v = Math.hypot(fs2[i][o] - fs2[i - 1][o], fs2[i][o + 2] - fs2[i - 1][o + 2]) * 60; worst = Math.max(worst, v); sum += v; n++; } }
    log(`FEET ${what}: a planted foot slides ${(sum / Math.max(1, n)).toFixed(3)} m/s on average, ${worst.toFixed(3)} at worst (${n} samples; he moves at ${(await state()).W.v.toFixed(2)} m/s)`);
  };

  SCENES.walk = async () => {
    const s0 = await outOfCar();
    const z0 = s0.W.z;
    await walkTo(-4.75, z0 + 3);
    await push(0, 0.5, 3.2);
    await shot("05-walking-on-the-pavement-over-the-shoulder");
    // the stride from the side (the camera in the road), four points of it; and the feet measured: a planted foot must not move
    await view(ROAD);
    for (let i = 0; i < 4; i++) { await adv(0.15); await shot(`06-walk-stride-${i + 1}-of-4-side`); }
    await feet("walking");
    await view(null); await adv(0.5);
    await foot("f.cycleCam()"); await adv(0.8); await shot("07-walking-first-person");
    await foot("f.cycleCam()"); await adv(1.2); await shot("08-walking-wide");
    await foot("f.cycleCam()"); await adv(0.6);
    // a jog: the stick pushed all the way
    await push(0, 1, 1.6); await view(ROAD);
    for (let i = 0; i < 3; i++) { await adv(0.11); await shot(`09-jog-stride-${i + 1}-of-3-side`); }
    await feet("jogging");
    await view(null); await foot("f.stick(0, 0)"); await adv(1.2);
    // tap to move: a real tap on the picture; the marker and the dashed path
    await pg.mouse.click(60, 470); await adv(0.5);
    await shot("10-tap-to-move-marker-and-path");
    log("  after the tap, walking there:", JSON.stringify((await state()).walking));
    await until((s) => !s.walking, 25);
    // a path round a house: to the back garden of the house beside you
    { const s = await state(); const ok = await foot(`return f.debug.walkTo(${s.W.x < 0 ? -21 : 21}, ${s.W.z + 4})`); await foot("f.cycleCam(); f.cycleCam()"); await adv(1.5); log("  path round a house:", ok); await shot("11-tap-to-move-path-round-a-house-wide"); await foot("f.cycleCam()"); }
    await until((s) => !s.walking, 40);
    // pushed at a house wall, at a slant: he slides along it and never ends inside
    { const s = await state(); const side = s.W.x < 0 ? 1 : -1; let inside = 0; const from = [s.W.x, s.W.z];
      for (let i = 0; i < 16; i++) { await push(side * Math.PI / 2 + 0.55, 1, 0.25); if ((await state()).inside) inside++; if (i === 5) await shot("12-pushed-at-a-house-he-slides-along-the-wall"); }
      const e = await state(); await foot("f.stick(0, 0)");
      log(`BLOCKED: pushed at the house for 4 s: inside it ${inside} times of 16; he moved ${Math.hypot(e.W.x - from[0], e.W.z - from[1]).toFixed(1)} m along it`);
      await adv(0.5); await shot("13-after-the-wall-still-outside"); }
  };

  SCENES.bike = async () => {
    await outOfCar(0);
    const b = (await state()).bikeAt;
    await walkTo(b.x - 0.9, b.z - 2.6);
    await push(0.3, 0.3, 0.4); await foot("f.stick(0,0)"); await adv(0.8);
    await shot("20-the-bike-outside-your-house");
    await walkTo(b.x - 0.95, b.z - 0.4);
    await adv(0.3); await shot("21-at-the-bike-ride-button");
    await foot("f.bike()"); await adv(0.8);
    log("  on the bike:", (await state()).mode);
    // the rider held still at four points of the pedal turn, from the side; then the other side and the front
    await view({ ...SIDE, back: 3.0 });
    for (const [i, a] of [0, Math.PI / 2, Math.PI, Math.PI * 1.5].entries()) { await foot(`f.debug.holdCrank(${a})`); await shot(`22-rider-pedals-${i + 1}-of-4-left-side`); }
    await view({ ...SIDE, yaw: -Math.PI / 2, back: 3.0 }); await foot(`f.debug.holdCrank(${Math.PI / 2})`); await shot("23-rider-right-side");
    await view({ yaw: Math.PI - 0.35, back: 3.0, up: 1.3, lookY: 1.0, fov: 40 }); await shot("24-rider-front");
    await view({ yaw: 0.0, back: 2.6, up: 2.6, lookY: 0.9, fov: 44 }); await shot("25-rider-from-above-behind");
    await foot("f.debug.holdCrank(null)"); await view(null);
    await hold(["up"], 3.2);
    await shot("26-riding-from-behind");
    await pg.keyboard.down(KEY.up); await view({ ...SIDE, back: 4.2 }); await adv(0.3); await shot("27-riding-from-the-side"); await view(null);
    await pg.keyboard.down(KEY.right); await adv(0.75);
    log("  in the turn:", JSON.stringify((({ v, lean, steer }) => ({ v, lean, steer }))((await state()).BK)));
    await shot("28-leaning-in-a-turn-from-behind");
    await view({ yaw: Math.PI, back: 4.2, up: 1.25, lookY: 0.95, fov: 40 }); await shot("29-leaning-in-a-turn-from-the-front"); await view(null);
    await pg.keyboard.up(KEY.right); await adv(0.5); await pg.keyboard.down(KEY.left); await adv(0.9); await pg.keyboard.up(KEY.left); await adv(1.2);
    await pg.keyboard.up(KEY.up);
    await pg.keyboard.down(KEY.down); await until((s) => Math.abs(s.BK.v) < 0.3, 8, 0.1); await pg.keyboard.up(KEY.down); await adv(0.3);
    await foot("f.bike()"); await adv(0.6);
    const s1 = await state(); log("  stepped off:", s1.mode, "inside a thing:", s1.inside);
    await walkTo(s1.W.x + (s1.W.x > 0 ? -2.2 : 2.2), s1.W.z - 9); await adv(0.6);
    await shot("30-stepped-off-the-bike-stays");
    { await tidy(); const bx = await pg.locator("[data-drive-minimap]").boundingBox(); const f = path.join(out, "31-mini-map-on-foot-car-and-bike-marked.png"); await pg.screenshot({ path: f, clip: { x: bx.x - 8, y: bx.y - 8, width: bx.width + 16, height: bx.height + 16 } }); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", f, "-vf", "scale=iw*1.5:ih*1.5:flags=lanczos", "-quality", "90", f.replace(/\.png$/, ".webp")]); fs.unlinkSync(f); log("shot 31-mini-map"); }
    // ridden round through the gardens: it never ends inside a thing
    const s2 = await state(); await walkTo(s2.bikeAt.x + (s2.bikeAt.x > s2.W.x ? -0.95 : 0.95), s2.bikeAt.z - 0.3); await foot("f.bike()"); await adv(0.5);
    let inside = 0; await pg.keyboard.down(KEY.up); await pg.keyboard.down(KEY.left); for (let i = 0; i < 24; i++) { await adv(0.25); if ((await state()).inside) inside++; } await pg.keyboard.up(KEY.up); await pg.keyboard.up(KEY.left);
    log(`BIKE BLOCKED (${(await state()).mode}): ridden hard left through the gardens for 6 s: inside a thing ${inside} times of 24`);
    await shot("32-bike-stopped-by-a-thing");
  };

  /** One street moment from the marker to the goodbye. `n`: the picture number; `reply`: 0 or 1; `play(live)`: what you do. */
  const moment = async (n, id, reply, play, q = Q) => {
    await outOfCar(4, q);
    const ok = await foot(`return f.debug.spawn(${JSON.stringify(id)}, 11)`);
    await adv(0.8);
    let s = await state();
    log(`  ${id}: started ${ok}, stage ${s.live?.stage}`);
    await shot(`${n}a-${id}-marker-in-the-street`);
    // walk up to them: 1.7 m short, on your side of them
    const d = Math.hypot(s.live.x - s.W.x, s.live.z - s.W.z);
    await walkTo(s.live.x + (s.W.x - s.live.x) / d * 1.7, s.live.z + (s.W.z - s.live.z) / d * 1.7);
    s = await until((x) => x.live?.stage === "talk", 6);
    await adv(0.9);
    await shot(`${n}b-${id}-talk-two-replies`);
    await foot(`f.reply(${reply})`); await adv(1.0);
    await shot(`${n}c-${id}-their-answer`);
    s = await until((x) => x.live?.stage !== "answer", 5, 0.1);
    if (s.live?.stage === "play") await play(s);
    s = await until((x) => x.live?.stage === "result" || !x.live, 60);
    await adv(0.9);
    await shot(`${n}e-${id}-how-it-went`);
    log(`  ${id}: result "${await pg.locator("[data-moment-result]").innerText().then((t) => t.replace(/\n/g, " | ")).catch(() => "?")}"`);
    await foot("f.next()"); await adv(1.3);
    await shot(`${n}f-${id}-goodbye-wave`);
    await adv(5);
    await shot(`${n}g-${id}-they-walk-off`);
    s = await until((x) => !x.live, 14);
    log(`  ${id}: over, next moment not before ${Math.round(s.nextAt - s.T)} s from now`);
  };
  SCENES.photo = () => moment(40, "photo", 0, async () => { await adv(1.6); await shot("40d-photo-side-by-side"); });
  SCENES.keepups = () => moment(41, "kickabout", 0, async () => {
    await foot("f.debug.auto(true)");
    for (let i = 0; i < 3; i++) { await adv(0.55); await shot(`41d-kickabout-keep-ups-${i + 1}-of-3`); }
    await view({ yaw: Math.PI / 2 + 0.5, back: 3.0, up: 1.2, lookY: 0.9, fov: 42 }); await adv(0.4); await shot("41d-kickabout-keep-ups-close"); await view(null);
  });
  SCENES.shot = () => moment(42, "kickabout", 1, async () => {
    await foot("f.debug.auto(true)");
    await adv(1.2);
    const k = await until((x) => x.live?.ppl?.some((p) => Math.hypot(p[0] - x.live.d.gx, p[1] - x.live.d.gz) < 0.9), 14, 0.25);
    log("  the keeper in goal after", (k.T).toFixed(1), "s on the clock:", JSON.stringify(k.live?.ppl));
    await shot("42d-one-shot-1-the-coats-and-the-keeper");
    const s = await until((x) => x.live?.d?.shot >= 0, 8, 0.05);
    await adv(0.25); await shot("42d-one-shot-2-the-strike");
    await adv(0.35); await shot("42d-one-shot-3-the-ball-in-the-air");
    await adv(0.5); await shot("42d-one-shot-4-in");
    log("  the shot:", JSON.stringify({ at: s.live?.d?.at, out: (await state()).live?.d?.out, goal: [s.live?.d?.gx, s.live?.d?.gz], people: s.live?.ppl }));
  });
  SCENES.sign = () => moment(43, "sign-shirt", 0, async () => { await adv(1.3); await shot("43d-sign-shirt-signing"); await view({ yaw: Math.PI / 2, back: 2.6, up: 1.35, lookY: 1.15, fov: 38 }); await adv(0.2); await shot("43d-sign-shirt-signing-close"); await view(null); });
  SCENES.fetch = () => moment(44, "lost-ball", 0, async (s) => {
    await adv(0.6); await shot("44d-lost-ball-1-where-it-went");
    await walkTo(s.live.d.bx - 0.5, s.live.d.bz - 0.5, 40);
    const s2 = await until((x) => x.live?.d?.have, 6); log("  has the ball:", !!s2.live?.d?.have);
    await adv(0.5); await shot("44d-lost-ball-2-picked-up");
    await foot(`f.debug.walkTo(${s.live.x + 1.2}, ${s.live.z + 1.2})`); await adv(1.6);
    await view({ yaw: Math.PI - 0.6, back: 3.0, up: 1.3, lookY: 1.0, fov: 42 }); await shot("44d-lost-ball-3-carrying-it-back"); await view(null);
  });
  SCENES.race = () => moment(45, "bike-race", 0, async (s) => {
    // face the flag, bring the bike in the countdown, get on, ride
    const yaw = Math.atan2(s.live.d.fx - s.W.x, s.live.d.fz - s.W.z);
    await push(yaw, 0.4, 0.5); await foot("f.stick(0,0); f.bike()"); await adv(0.5); await foot("f.bike()"); await adv(0.5);
    await shot("45d-bike-race-1-countdown");
    await until((x) => x.live?.d?.t >= 3, 5, 0.1);
    await pg.keyboard.down(KEY.up);
    for (let i = 0; i < 40; i++) {
      const x = await state(); if (x.live?.stage !== "play") break;
      const want = Math.atan2(x.live.d.fx - x.BK.x, x.live.d.fz - x.BK.z); let da = want - x.BK.yaw; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      const key = da > 0.06 ? KEY.left : da < -0.06 ? KEY.right : null;
      if (key) await pg.keyboard.down(key); await adv(0.25); if (key) await pg.keyboard.up(key);
      if (i === 7) await shot("45d-bike-race-2-racing");
      if (i === 8) { await view({ yaw: Math.PI / 2 + 0.6, back: 6.5, up: 1.8, lookY: 0.9, fov: 46 }); await shot("45d-bike-race-3-racing-from-the-side"); await view(null); }
    }
    await pg.keyboard.up(KEY.up);
  });
  SCENES.parcel = () => moment(46, "parcel", 0, async (s) => {
    await adv(0.5); await shot("46d-parcel-1-the-door-marked");
    await foot(`f.debug.walkTo(${s.live.d.door[0]}, ${s.live.d.door[1]})`); await adv(2.0);
    await shot("46d-parcel-2-carrying-it");
    await view({ yaw: Math.PI - 0.7, back: 2.8, up: 1.35, lookY: 1.05, fov: 40 }); await shot("46d-parcel-3-carrying-it-front"); await view(null);
  });
  SCENES.ignore = async () => {
    await outOfCar(4);
    await foot(`return f.debug.spawn("photo", 11)`); await adv(1);
    const s = await state();
    // walk away from them, more than 34 m off: legs of 12 m straight away from them, turning a little when a leg has no path
    let e = s;
    for (let leg = 0; leg < 8 && e.live && e.live.stage !== "bye"; leg++) {
      const a0 = Math.atan2(e.W.x - e.live.x, e.W.z - e.live.z);
      for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { if (await foot(`return f.debug.walkTo(${e.W.x + Math.sin(a0 + da) * 12}, ${e.W.z + Math.cos(a0 + da) * 12})`)) break; }
      e = await until((x) => !x.walking || !x.live || x.live.stage === "bye", 14, 0.5);
    }
    log("  walked away:", e.live?.stage ?? "over", "toast:", e.toast);
    await shot("47-ignored-walking-away-also-counts");
  };
  /** The mini-map on foot: the parked car behind you, the bike outside your house. */
  SCENES.minimap = async () => {
    // (the marks hide within 9 pixels of you: walk well away from the car first)
    const s = await outOfCar(6);
    await push(s.camYaw, 1, 7); await foot("f.stick(0,0)"); await adv(0.8);
    log("  minimap: you", JSON.stringify((await state()).W), "marks", JSON.stringify(await foot("return window.__drive.foot.marks()")));
    await tidy(); const bx = await pg.locator("[data-drive-minimap]").boundingBox(); const f = path.join(out, "31-mini-map-on-foot-car-and-bike-marked.png"); await pg.screenshot({ path: f, clip: { x: bx.x - 8, y: bx.y - 8, width: bx.width + 16, height: bx.height + 16 } }); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", f, "-vf", "scale=iw*1.5:ih*1.5:flags=lanczos", "-quality", "90", f.replace(/\.png$/, ".webp")]); fs.unlinkSync(f); log("shot 31-mini-map");
  };
  SCENES.peds = async () => {
    await outOfCar(2);
    const s = await state();
    log("  pedestrians:", JSON.stringify(s.peds.map((p) => [Math.round(p[0] * 10) / 10, Math.round(p[1]), p[2]])));
    await foot("f.cycleCam(); f.cycleCam()"); await adv(1.5);
    await shot("50-pedestrians-on-the-pavements-wide");
    await foot("f.cycleCam()");
    // stand in one's way on the pavement: they step round you
    const p = s.peds.slice().sort((a, b) => Math.abs(a[1] - s.W.z) - Math.abs(b[1] - s.W.z))[0];
    await walkTo(p[0], p[1] + (p[1] > s.W.z ? -6 : 6), 30);
    let nearest = 9, off = 0;
    for (let i = 0; i < 40; i++) { await adv(0.25); const x = await state(); for (const q of x.peds) { const d = Math.hypot(q[0] - x.W.x, q[1] - x.W.z); if (d < nearest) nearest = d; if (d < 2.5) off = Math.max(off, Math.abs(q[0] - p[0])); } if (i === 6 || i === 12 || i === 18) await shot(`51-a-pedestrian-comes-past-${i / 6}-of-3`); }
    log(`PEDS: the nearest one came within ${nearest.toFixed(2)} m of you (bodies are 0.3 m each); stepped ${off.toFixed(2)} m off their line`);
  };
  SCENES.low = async () => {
    await outOfCar(3, "low");
    await shot("60-low-on-foot");
    await foot(`return f.debug.spawn("sign-shirt", 9)`); await adv(1); await shot("61-low-a-moment-painted-people");
    await foot("f.bike()"); await adv(0.6); await foot("f.bike()"); await adv(0.4); await hold(["up"], 2); await shot("62-low-on-the-bike");
  };

  // (the build machine is shared: when memory runs out the page is killed; wait and run that scene again)
  for (const [k, run] of Object.entries(SCENES)) if (want(k)) {
    for (let go = 1; go <= 4; go++) {
      log("──", k, go > 1 ? `(try ${go})` : "");
      try { await run(); break; } catch (e) { if (!/crash|closed/i.test(String(e)) || go === 4) throw e; log("  the page was killed (memory); waiting 25 s"); await new Promise((r) => setTimeout(r, 25000)); await newPage(); }
    }
  }
  if (errors.length) { console.log("ERRORS:"); for (const e of errors.slice(0, 12)) console.log("  " + e); }
} finally { await browser.close(); }
