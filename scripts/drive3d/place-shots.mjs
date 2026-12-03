#!/usr/bin/env node
// scripts/drive3d/place-shots.mjs — STILLS OF THE PLACES A STORY ADDS TO THE DRIVING MAP (3 Dec 2026;
// docs/plans/FREE_DRIVE_AND_MAP.md "Places a story adds").
//
// Opens the career's own drive screen with a made-up career (/star-drive3d-dev?career=1 and the flags in
// app/star-drive3d-dev/CareerDrive.tsx) at phone size and takes:
//   perm    a place opens for good (the kart track): the reveal in four frames, the map after, its bay,
//           the kart race opened from the bay, back in the car
//   mission a story's temporary place (the screen test's studio): its name card, its card with the deadline,
//           the mini-map and the drive with the destination pill, the bay, the story's scene opening
//   expire  its time is up: it sinks, and the map without it
//   stories the story test page: the "On the map" chip and the preview
// The 3D map is held still for each picture through window.__map3d.hold (lib/star/drive3d/map3d.ts).
//
//   node scripts/drive3d/place-shots.mjs --out docs/plans/map-places-shots [--base http://localhost:3000] [--only perm|mission|expire|stories]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const out = path.resolve(opt("out", "docs/plans/map-places-shots"));
const base = opt("base", "http://localhost:3000");
const only = opt("only", "");
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const errors = [];
const log = (...a) => console.log(new Date().toISOString().slice(14, 19), ...a);
const webp = (png, scale) => {
  const to = png.replace(/\.png$/, ".webp");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, ...(scale ? ["-vf", `scale=iw*${scale}:ih*${scale}:flags=lanczos`] : []), "-quality", "86", to]);
  fs.unlinkSync(png);
};
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript((QUALITY) => { try { localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("star-3d-quality", QUALITY); } catch { /* fine */ } }, opt("quality", "medium"));
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errors.push(`PAGEERROR ${e.message}`));
  pg.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) errors.push(`CONSOLE ${m.text().slice(0, 300)}`); });
  const tidy = () => pg.addStyleTag({ content: ".tr-float,[data-cookie-banner],[class*=\"fixed left-0 top-1/2\"],[data-page-guide]{display:none!important}" }).catch(() => {});
  const shot = async (name, clip, scale) => { await tidy(); const f = path.join(out, `${name}.png`); await pg.screenshot({ path: f, ...(clip ? { clip } : {}) }); webp(f, scale); log("shot", name); };
  const frames = (n = 3) => pg.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res(1) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n).then(() => pg.waitForTimeout(350));
  const open = async (q) => {
    await pg.goto("about:blank"); await pg.waitForTimeout(400);
    await pg.goto(`${base}/star-drive3d-dev?career=1&${q}`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await pg.waitForFunction(() => document.querySelector("[data-drive3d]")?.getAttribute("data-drive3d") === "ready" && !!window.__drive?.free, null, { timeout: 300000 });
    await pg.waitForSelector("[data-drive-minimap]", { timeout: 60000, state: "attached" });
  };
  const map3d = () => pg.waitForFunction(() => document.querySelector("[data-drive-fullmap]")?.getAttribute("data-drive-fullmap") === "3d" && !!window.__map3d, null, { timeout: 90000 });
  const hold = (h) => pg.evaluate((h) => { window.__map3d.hold = h; }, h).then(() => frames(4));
  const mini = async (name) => { const b = await pg.locator("[data-drive-minimap]").boundingBox(); await shot(name, { x: b.x - 8, y: b.y - 8, width: b.width + 16, height: b.height + 16 }, 1.5); };
  const closeMap = async () => { await pg.locator("[data-drive-map-close]").click(); await pg.waitForTimeout(900); };
  const openMap = async () => { await pg.locator("[data-drive-minimap]").click(); await pg.waitForSelector("[data-drive-fullmap]", { timeout: 20000 }); await map3d(); };
  /** The reveal has played (the place's record is marked as shown). */
  const played = () => pg.waitForFunction(() => !window.__map3d.hold && !document.querySelector("[data-map-moment]"), null, { timeout: 120000 }).then(() => pg.waitForTimeout(600));
  const driveThere = async () => {
    await pg.evaluate(() => { window.__driveAuto = true; window.__driveRate = 2; });
    const t0 = Date.now();
    while (!(await pg.locator("[data-drive-getout]").count())) { if (Date.now() - t0 > 480000) throw new Error("did not arrive in 8 minutes"); await pg.waitForTimeout(700); }
    await pg.evaluate(() => { window.__driveAuto = false; window.__driveRate = 1; });
    log(`drove there in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  };

  if (!only || only === "perm") {
    await open("open=kart-track");
    await pg.waitForSelector("[data-drive-fullmap]", { timeout: 30000 }); await map3d();
    // the reveal, four frames: the camera glides, the track rises, the burst, its name
    for (const [i, t] of [0.45, 1.25, 1.85, 2.9].entries()) { await hold({ open: 1, yaw: 0.2, pitch: 0.9, zoom: 1, seq: { id: "kart-track", kind: "rise", t } }); await shot(`01-reveal-${i + 1}-of-4`); }
    await hold(null); await played();
    await pg.locator("[data-map-row=kart-track]").click(); await pg.waitForTimeout(900); await frames(6);
    await shot("02-kart-track-on-the-map-for-good");
    // "Go here", drive there (the game's own follower), and what getting out opens
    await pg.locator("[data-map-go]").click(); await pg.waitForTimeout(1200);
    await driveThere(); await pg.waitForTimeout(1200);
    await shot("08-at-the-kart-track-bay");
    await pg.locator("[data-drive-getout]").click();
    await pg.waitForSelector("[data-kart-race]", { timeout: 120000 }); await pg.waitForTimeout(9000); await frames(6);
    await shot("09-the-kart-race-opened-from-the-bay");
    // leaving (the race's own button) puts you back in the car at the bay
    await pg.locator("[data-kart-race] [data-stop], [data-kart-race] [data-continue]").first().click();
    await pg.waitForFunction(() => document.querySelector("[data-drive-career]")?.getAttribute("data-drive-career") === "back" && document.querySelector("[data-drive3d]")?.getAttribute("data-drive3d") === "ready", null, { timeout: 300000 });
    await pg.waitForTimeout(3500);
    await shot("10-back-in-the-car-at-the-kart-track");
  }
  if (!only || only === "mission" || only === "arrive") {
   if (only !== "arrive") {
    await open("mission=studio");
    await pg.waitForSelector("[data-drive-fullmap]", { timeout: 30000 }); await map3d();
    await hold({ open: 1, yaw: 0.2, pitch: 0.9, zoom: 1, seq: { id: "m-po-2-studio", kind: "rise", t: 2.9 } }); await shot("03-mission-appears-name-card");
    await hold(null); await played();
    await pg.locator("[data-map-row=m-po-2-studio]").click(); await pg.waitForTimeout(900); await frames(6);
    await shot("04-full-map-mission-with-deadline");
    await hold({ open: 1, yaw: 0.9, pitch: 0.75, zoom: 2 }); await shot("04b-mission-marker-close");
    await hold(null);
    await closeMap(); await pg.waitForTimeout(1500);
    await mini("05-mini-map-mission-star-and-route");
    await shot("06-drive-with-the-destination-pill");
   }
    // arriving: a fresh page (the map already seen), the route to the studio is offered; the game's own follower drives
    await open("mission=studio&seen=1");
    await driveThere(); await pg.waitForTimeout(1500);
    await shot("07-arrived-get-out-here-with-deadline");
    await pg.locator("[data-drive-getout]").click();
    await pg.waitForSelector("[data-mission-scene]", { timeout: 120000 }); await pg.waitForTimeout(9000);
    await shot("07b-the-storys-scene-opens");
  }
  if (!only || only === "expire") {
    await open("mission=studio&expire=1");
    await pg.waitForSelector("[data-drive-fullmap]", { timeout: 30000 }); await map3d();
    for (const [i, t] of [1.3, 2.9].entries()) { await hold({ open: 1, yaw: 0.2, pitch: 0.9, zoom: 1, seq: { id: "m-po-2-studio", kind: "sink", t } }); await shot(`11-deadline-passed-it-sinks-${i + 1}-of-2`); }
    await hold(null); await played();
    await hold({ open: 1, yaw: 0.2, pitch: 0.9, zoom: 1 }); await shot("12-gone-after-the-deadline");
    await hold(null); await closeMap(); await mini("12b-mini-map-after-it-left");
  }
  if (!only || only === "stories") {
    await pg.goto(`${base}/star-stories-dev`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await pg.waitForSelector("[data-story-grid] [data-story]", { timeout: 120000 });
    await pg.locator(".sg-pill", { hasText: "On the map" }).click(); await pg.waitForTimeout(600);
    await shot("13-story-test-page-on-the-map-chips");
    await pg.locator("[data-story-map=arc-the-pundit-offer]").click();
    await pg.waitForFunction(() => document.querySelector("[data-drive3d]")?.getAttribute("data-drive3d") === "ready", null, { timeout: 300000 });
    await pg.waitForSelector("[data-drive-fullmap]", { timeout: 30000 }); await map3d(); await pg.waitForTimeout(2500); await frames(8);
    await shot("14-story-test-page-map-preview");
  }
} catch (e) { console.error(e); errors.push(String(e)); } finally { await browser.close(); }
if (errors.length) { console.log("\nERRORS:"); for (const e of [...new Set(errors)]) console.log(" ", e); process.exitCode = 1; } else console.log("\nno errors");
