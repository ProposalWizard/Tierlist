#!/usr/bin/env node
// Stills of the story cut scenes (job I) at phone size, through the real director's frame step.
//   node scripts/cutscene/story-stills.mjs <base url> <jobs.json>
// jobs.json: [[file name, fixture id, second, "old"|"new"], ...]  → docs/plans/story-world-shots/<file>.png
import { chromium } from "playwright";
import fs from "node:fs";

const [base, jobsFile] = process.argv.slice(2);
const jobs = JSON.parse(fs.readFileSync(jobsFile, "utf8"));
const exe = fs.existsSync("/opt/pw-browsers/chromium") && fs.statSync("/opt/pw-browsers/chromium").isFile() ? "/opt/pw-browsers/chromium" : undefined;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const byFixture = new Map();
for (const j of jobs) { const k = `${j[1]}|${j[3]}`; if (!byFixture.has(k)) byFixture.set(k, []); byFixture.get(k).push(j); }
for (const [k, list] of byFixture) {
  const [fixture, cam] = k.split("|");
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.log("pageerror", fixture, e.message));
  // no cookie banner over the still (the choice "no", as a visitor who said no thanks)
  await page.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch {} });
  try {
    await page.goto(`${base}/star-3d-bench-dev/scene?scene=director&fixture=${fixture}&cam=${cam}&clean=1`, { waitUntil: "load", timeout: 240000 });
    await page.waitForFunction(() => window.__frameStep && window.__styleReady !== false, null, { timeout: 300000 });
    await page.waitForTimeout(1200);
    for (const [name, , t] of list) {
      await page.evaluate((t) => window.__frameStep.seek(Number(t)), t);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `docs/plans/story-world-shots/${name}.png` });
      console.log("still", name, t);
    }
  } catch (e) { console.log("failed", fixture, String(e).slice(0, 200)); }
  await page.close();
}
await browser.close();
