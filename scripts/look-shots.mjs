#!/usr/bin/env node
/**
 * LOOK SHOTS: phone stills of a 3D area for a before/after of the house look (docs/plans/LOOK_FOUNDATION.md).
 *   node scripts/look-shots.mjs <before|after|name> [port] [only]
 * Needs `npm run dev` on the port (default 3000). One page at a time (memory). Frames are stepped
 * (window.__frameStep) so before and after are the same moment. Saves docs/plans/look-shots/<area>-<tag>.webp.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { execFileSync } from "node:child_process";

const tag = process.argv[2] ?? "after", port = process.argv[3] ?? "3000", only = process.argv[4];
const OUT = path.resolve("docs/plans/look-shots");
fs.mkdirSync(OUT, { recursive: true });
/** area → the test page's address, the frame-step second, and extra URL words. */
const SHOTS = [
  ["karting", "/star-life-dev?kart=story&bot=0.6", 9],
  ["story-physio-room", "/star-life-dev?place=physio-room&bare=1", 2],
  ["story-kit-room", "/star-life-dev?place=kit-room&bare=1", 2],
  ["story-park-pitch", "/star-life-dev?place=park-pitch&bare=1", 2],
  ["story-hotel-night", "/star-life-dev?place=hotel-room&bare=1", 2],
  ["story-cage-pitch", "/star-life-dev?place=cage-pitch&bare=1", 2],
];
const extra = `&gov=0${process.env.LOOK_Q ? `&${process.env.LOOK_Q}` : ""}`;
const ready = (page) => page.waitForFunction(() => !!window.__frameStep, null, { timeout: 240000 });
async function shoot(name, url, t) {
  const browser = await chromium.launch();
  const errs = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    // the same quality on every still (High: the pass, shadows and outlines at their fullest), and no stepping down
    await page.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); } catch {} }, process.env.LOOK_TIER ?? "high");
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    await page.goto(`http://localhost:${port}${url}${extra}`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await ready(page);
    // in development React builds a place twice: let the second one settle
    await page.waitForTimeout(2500);
    await ready(page);
    // the cookie card off the picture
    await page.evaluate(() => { for (const b of document.querySelectorAll("button")) if (b.textContent?.trim() === "No thanks") b.click(); });
    for (let s = 0.5; s <= t; s += 0.5) { await ready(page); await page.evaluate((x) => window.__frameStep.seek(x), s); }
    await page.waitForTimeout(600);
    await page.evaluate((x) => window.__frameStep.seek(x), t);
    const png = await page.screenshot({ type: "png" });
    const file = path.join(OUT, `${name}-${tag}.webp`);
    const tmp = file.replace(/\.webp$/, ".png"); fs.writeFileSync(tmp, png); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-quality", "82", file]); fs.unlinkSync(tmp);
    const info = await page.evaluate(() => window.__look3d ? JSON.stringify(window.__look3d) : "no helper");
    console.log(`${name}: ${path.relative(process.cwd(), file)}  (${info})${errs.length ? `  errors: ${errs.slice(0, 3).join(" | ").slice(0, 300)}` : ""}`);
    return true;
  } catch (e) {
    console.log(`${name}: try failed: ${String(e).slice(0, 160)}${errs.length ? `  errors: ${errs.slice(0, 3).join(" | ").slice(0, 300)}` : ""}`);
    return false;
  } finally { await browser.close().catch(() => {}); }
}
for (const [name, url, t] of SHOTS) {
  if (only && !name.includes(only)) continue;
  if (process.env.LOOK_SKIP_DONE && fs.existsSync(path.join(OUT, `${name}-${tag}.webp`))) continue;
  for (let k = 0; k < 3; k++) if (await shoot(name, url, t)) break;
}
