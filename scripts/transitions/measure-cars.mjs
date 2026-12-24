#!/usr/bin/env node
/**
 * MEASURE YOUR CARS (the transition clips' CAR_FIT, lib/star/transitions/plan.ts): opens each of the six cars
 * on /star-transitions-dev (?car=…) and prints what carProp.ts measured off the real file: its box, its wheel
 * hubs, the roof's height over the driver's seat, and how many triangles went into the door.
 *
 *   node scripts/transitions/measure-cars.mjs [--base=http://localhost:3117]
 */
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.argv.find((a) => a.startsWith("--base="))?.slice(7) ?? "http://localhost:3117";
const exe = fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const car of (process.argv.slice(2).filter((a) => !a.startsWith("--")).length ? process.argv.slice(2).filter((a) => !a.startsWith("--")) : ["hatch", "family", "suv", "sports", "classic", "super"])) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/star-transitions-dev?kind=garden-car&car=${car}&play=1&t=3.8`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction((c) => !!window.__carFit?.[c] && !!window.__transition && !!window.__frameStep, car, { timeout: 300000 });
  await page.waitForTimeout(500);
  const m = await page.evaluate(async (c) => {
    const f = window.__carFit[c];
    const D = window.__cutsceneDebug;
    // the head's top while seated (the clip's end), against the roof
    window.__frameStep.seek(3.8);
    const you = D.cast.get("you").actor;
    const crown = you.point("crown"), hips = you.point("hips"), feet = you.point("feet");
    return { ...f, crown: +crown.y.toFixed(3), hips: hips.toArray().map((v) => +v.toFixed(3)), feet: +feet.y.toFixed(3) };
  }, car);
  console.log(car, JSON.stringify({ min: m.min.map((v) => +v.toFixed(2)), max: m.max.map((v) => +v.toFixed(2)), roofAtSeat: m.roofAtSeat && +m.roofAtSeat.toFixed(3), skinX: +m.skinX.toFixed(3), crown: m.crown, hips: m.hips, feet: m.feet, doorTris: m.doorTris, tris: m.tris, wheels: m.wheels.map((w) => w.map((v) => +v.toFixed(2))) }));
  await ctx.close();
}
await browser.close();
