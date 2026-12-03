#!/usr/bin/env node
// scripts/drive3d/free-career-check.mjs — FREE DRIVING ON THE CAREER'S OWN DRIVE SCREEN, end to end (3 Dec 2026;
// docs/plans/FREE_DRIVE_AND_MAP.md).
//
// Opens /star-drive3d-dev?career=1: the career's drive screen (components/star/DriveToTraining.tsx) with a made-up
// career (app/star-drive3d-dev/CareerDrive.tsx), so no save and no sign-in are needed:
//
//   FREE DRIVE from your house (the training ground is already the destination) → drive there → "Get out here"
//   → the real training compound (its arrival, you at your car) → "‹ Drive home"
//   → FREE DRIVE from the compound → open the map, pick the High street, "Go here" → drive there → "Get out here"
//   → the real 3D shopping street.
//
// Not covered: the one line in app/star-dev/page.tsx that sends "high street" to its phase (street-3d), and the
// garden's training gate that opens this screen (scripts/drive3d/career-check.mjs walks that way in).
// The car is driven by the game's own route follower (window.__driveAuto, lib/star/drive3d/freeCar.ts followInput)
// with the clock run faster (window.__driveRate): software 3D draws only a few frames a second.
// Stills at each step at 390×844 @2x. Needs the dev server.
//
//   node scripts/drive3d/free-career-check.mjs --out DIR [--base http://localhost:3000]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const out = path.resolve(opt("out", "free-career-check"));
const base = opt("base", "http://localhost:3000");
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const errors = [];
const log = (...a) => console.log(new Date().toISOString().slice(14, 19), ...a);
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("kib-drive-to-training", "on"); } catch { /* fine */ } });
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errors.push(`PAGEERROR ${e.message}`));
  pg.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) errors.push(`CONSOLE ${m.text().slice(0, 200)}`); });
  const shot = async (name) => { await pg.addStyleTag({ content: ".tr-float,[data-cookie-banner],[class*=\"fixed left-0 top-1/2\"],[data-page-guide]{display:none!important}" }).catch(() => {}); await pg.screenshot({ path: path.join(out, `${name}.png`) }); log("shot", name); };
  const click = async (re, timeout = 6000) => { const b = pg.locator("button:visible").filter({ hasText: re }).first(); try { await b.waitFor({ state: "visible", timeout }); await b.click(); await pg.waitForTimeout(1500); return true; } catch { return false; } };
  await pg.goto(`${base}/star-drive3d-dev?career=1`, { waitUntil: "domcontentloaded", timeout: 240000 });

  const driveReady = async (stage) => {
    await pg.waitForSelector(`[data-drive-career=${stage}]`, { timeout: 90000 });
    await pg.waitForFunction(() => document.querySelector("[data-drive3d]")?.getAttribute("data-drive3d") === "ready" && !!window.__drive?.free, null, { timeout: 300000 });
    await pg.waitForTimeout(2500);
  };
  /** Let the game's own follower drive to the destination, until the "Get out here" button is up. */
  const driveThere = async (midShot) => {
    await pg.evaluate(() => { window.__driveAuto = true; window.__driveRate = 3; });
    let did = false;
    const t0 = Date.now();
    for (;;) {
      if (await pg.locator("[data-drive-getout]").count()) break;
      if (Date.now() - t0 > 480000) throw new Error("did not arrive in 8 minutes");
      const v = await pg.evaluate(() => Math.abs(window.__drive?.free?.car.v ?? 0));
      if (midShot && !did && v > 6 && Date.now() - t0 > 12000) { did = true; await shot(midShot); }
      await pg.waitForTimeout(700);
    }
    await pg.evaluate(() => { window.__driveAuto = false; });
    return (Date.now() - t0) / 1000;
  };

  // ── house → training ground ──
  await driveReady("in");
  log("free drive from your house: destination", await pg.evaluate(() => window.__drive.free.dest()), "·", await pg.locator("[data-drive-dest]").innerText());
  await shot("c1-career-leaving-your-house");
  log("drove to training in", (await driveThere("c2-career-on-the-way-to-training")).toFixed(0), "s (wall clock)");
  await shot("c3-career-at-the-training-ground-bay");
  await pg.click("[data-drive-getout]");
  await pg.waitForSelector("[data-drive-career=compound]", { timeout: 60000 });
  await pg.waitForFunction(() => document.querySelector("[data-world3d]")?.getAttribute("data-world3d") === "ready", null, { timeout: 300000 });
  await pg.waitForSelector("[data-drive-home]", { timeout: 180000 });
  await pg.waitForTimeout(2500);
  await shot("c4-career-out-of-the-car-at-the-compound");

  // ── training ground → high street (picked on the map) ──
  await pg.click("[data-drive-home]");
  await driveReady("back");
  log("free drive from the compound: destination", await pg.evaluate(() => window.__drive.free.dest()));
  await pg.locator("[data-drive-minimap]").tap();
  await pg.waitForSelector("[data-drive-fullmap]");
  await pg.locator("[data-map-row=highstreet]").tap();
  await pg.waitForTimeout(400);
  await shot("c5-career-map-high-street-picked");
  await pg.locator("[data-map-go]").tap();
  await pg.waitForTimeout(1500);
  log("destination now", await pg.evaluate(() => window.__drive.free.dest()), "·", await pg.locator("[data-drive-dest]").innerText());
  log("drove to the high street in", (await driveThere("c6-career-on-the-way-to-the-high-street")).toFixed(0), "s (wall clock)");
  await shot("c7-career-at-the-high-street-bay");
  await pg.click("[data-drive-getout]");
  await pg.waitForFunction(() => document.querySelector("[data-street3d]")?.getAttribute("data-street3d") === "ready", null, { timeout: 300000 });
  await pg.waitForTimeout(4000);
  await shot("c8-career-out-of-the-car-on-the-shopping-street");
  log("END TO END: house → training compound → high street, all reached by driving");
} catch (e) {
  console.log("FAILED:", String(e).slice(0, 400));
  process.exitCode = 1;
} finally {
  console.log(errors.length ? `ERRORS:\n${errors.slice(0, 12).join("\n")}` : "no page errors");
  await browser.close();
}
