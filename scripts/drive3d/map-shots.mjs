#!/usr/bin/env node
// scripts/drive3d/map-shots.mjs — STILLS OF THE DRIVING MAP (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "The map").
//
// Opens /star-drive3d-dev?free=home (every story place on, one wanted) at phone size and takes:
//   the mini-map, cropped and 3 times its size · the 3D full map from three angles · a place picked ·
//   a route shown · four frames of the opening · the flat map a weak phone gets (?q=low).
// The 3D map is held still for each picture through window.__map3d.hold (lib/star/drive3d/map3d.ts).
// Software 3D draws only a few frames a second, so every step waits for frames, not for time alone.
//
//   node scripts/drive3d/map-shots.mjs --out docs/plans/map-shots [--base http://localhost:3000]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const out = path.resolve(opt("out", "docs/plans/map-shots"));
const base = opt("base", "http://localhost:3000");
const only = opt("only", "");
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const errors = [];
const log = (...a) => console.log(new Date().toISOString().slice(14, 19), ...a);
const webp = (png, scale) => {
  const to = png.replace(/\.png$/, ".webp");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, ...(scale ? ["-vf", `scale=iw*${scale}:ih*${scale}:flags=lanczos`] : []), "-quality", "88", to]);
  fs.unlinkSync(png);
};
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* fine */ } });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errors.push(`PAGEERROR ${e.message}`));
  pg.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) errors.push(`CONSOLE ${m.text().slice(0, 300)}`); });
  const tidy = () => pg.addStyleTag({ content: ".tr-float,[data-cookie-banner],[class*=\"fixed left-0 top-1/2\"],[data-page-guide]{display:none!important}" }).catch(() => {});
  const shot = async (name, clip, scale) => { await tidy(); const f = path.join(out, `${name}.png`); await pg.screenshot({ path: f, ...(clip ? { clip } : {}) }); webp(f, scale); log("shot", name); };
  const frames = (n = 3) => pg.evaluate((n) => new Promise((res) => { const s = window.__drive?.stats; let k = 0; const f = () => (++k >= n ? res(1) : requestAnimationFrame(f)); void s; requestAnimationFrame(f); }), n).then(() => pg.waitForTimeout(350));
  const open = async (q) => {
    await pg.goto(`${base}/star-drive3d-dev?free=home&unlocks=all&wanted=cage-pitch&bare=1&call=none&event=none${q ? `&q=${q}` : ""}`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await pg.waitForFunction(() => document.querySelector("[data-drive3d]")?.getAttribute("data-drive3d") === "ready" && !!window.__drive?.free, null, { timeout: 300000 });
    await pg.waitForSelector("[data-drive-minimap]", { timeout: 60000 });
    await pg.waitForTimeout(2500);
  };
  const mini = async (name) => {
    const b = await pg.locator("[data-drive-minimap]").boundingBox();
    await shot(name, { x: b.x - 8, y: b.y - 8, width: b.width + 16, height: b.height + 16 }, 1.5); // 2x capture x 1.5 = 3 times its size
  };
  const openMap = async () => { await pg.locator("[data-drive-minimap]").click(); await pg.waitForSelector("[data-drive-fullmap]", { timeout: 20000 }); };
  const hold = (h) => pg.evaluate((h) => { window.__map3d.hold = h; }, h).then(() => frames(4));

  if (!only || only === "3d") {
    await open("medium");
    // drive a little so the mini-map is not the first frame: the game's own follower, to the training ground
    await pg.evaluate(() => { window.__driveRate = 3; });
    await mini("02-mini-map-after");
    await pg.evaluate(() => { window.__drive.free.car.x; });
    await openMap();
    await pg.waitForFunction(() => document.querySelector("[data-drive-fullmap]")?.getAttribute("data-drive-fullmap") === "3d" && !!window.__map3d, null, { timeout: 60000 });
    // the opening, four frames
    for (const [i, o] of [0.02, 0.35, 0.7, 1].entries()) { await hold({ open: o, yaw: 0, pitch: 0.96, zoom: 1 }); await shot(`10-opening-${i + 1}-of-4`); }
    await hold({ open: 1, yaw: 0, pitch: 0.96, zoom: 1 }); await shot("04-full-map-3d-north-up");
    await hold({ open: 1, yaw: 0.9, pitch: 0.8, zoom: 1 }); await shot("05-full-map-3d-turned");
    await hold({ open: 1, yaw: -2.2, pitch: 1.15, zoom: 1.5 }); await shot("06-full-map-3d-other-side-closer");
    // a place picked: tap its chip (the same as tapping its model)
    await hold({ open: 1, yaw: 0.35, pitch: 0.9, zoom: 1.25 });
    await pg.locator("[data-map-row=highstreet]").click(); await pg.waitForTimeout(900); await frames(6);
    await shot("07-place-picked");
    // a place not built yet
    await pg.locator("[data-map-row=stadium]").click(); await pg.waitForTimeout(900); await frames(6);
    await shot("07b-place-not-built-yet");
    // a tap on a model itself picks it
    const hit = await pg.evaluate(() => { const d = window.__map3d; const r = document.querySelector("[data-drive-fullmap]").getBoundingClientRect(); let best = null; for (let y = 120; y < 600; y += 10) for (let x = 20; x < 380; x += 10) { const id = d.pick(x, y); if (id === "compound") { best = { x: x + r.left, y: y + r.top }; } } return best; });
    if (hit) { await pg.mouse.click(hit.x, hit.y); await pg.waitForTimeout(700); log("tap on the training ground's model picked:", await pg.locator("[data-map-card]").innerText().then((t) => t.split("\n")[0]).catch(() => "nothing")); } else log("no spot on screen picks the training ground");
    // a route: Go here, then open the map again
    await pg.locator("[data-map-row=compound]").click(); await pg.waitForTimeout(500);
    await pg.locator("[data-map-go]").click(); await pg.waitForTimeout(1500);
    await mini("02b-mini-map-after-with-route");
    await shot("09-driving-with-the-new-mini-map");
    await openMap();
    await pg.waitForFunction(() => !!window.__map3d, null, { timeout: 60000 });
    await hold({ open: 1, yaw: 0.25, pitch: 0.92, zoom: 1 }); await shot("08-route-shown");
    await hold({ open: 1, yaw: 0.6, pitch: 0.7, zoom: 2.2 }); await shot("08b-route-close-up");
    await pg.locator("[data-drive-map-close]").click(); await pg.waitForTimeout(800);
    await shot("09b-back-to-the-drive");
  }
  if (!only || only === "flat") {
    await open("low");
    await openMap(); await pg.waitForTimeout(1200);
    await shot("11-flat-map-on-a-weak-phone");
    await pg.locator("[data-map-row=casino]").click(); await pg.waitForTimeout(400);
    await pg.locator("[data-map-go]").click(); await pg.waitForTimeout(1500);
    await openMap(); await pg.waitForTimeout(1200);
    await shot("11b-flat-map-with-route");
  }
} catch (e) { console.error(e); errors.push(String(e)); } finally { await browser.close(); }
if (errors.length) { console.log("\nERRORS:"); for (const e of [...new Set(errors)]) console.log(" ", e); process.exitCode = 1; } else console.log("\nno errors");
