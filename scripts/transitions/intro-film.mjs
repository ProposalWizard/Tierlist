#!/usr/bin/env node
/**
 * THE OPENING INTRO'S PROOF (lib/star/loading/intro.ts, 28 Nov 2026): a fresh visit to /star-dev at phone
 * size; stills at fixed moments and a real-time film (Playwright's recorder) from the first frame until the
 * intro has gone, plus the moment each stage began (data-intro on the opening).
 *
 *   node scripts/transitions/intro-film.mjs [--base=http://localhost:3117] [--out=DIR] [--skip=1.4]
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const flag = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.split("=").slice(1).join("=") ?? d;
const BASE = flag("base", "http://localhost:3117");
const OUT = flag("out", "/tmp/intro");
const SKIP = flag("skip", "");
fs.mkdirSync(OUT, { recursive: true });
const exe = fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
// warm the server's build first (a dev server compiles on the first visit), so the film shows the real timing
const warm = await browser.newPage(); await warm.goto(`${BASE}/star-dev`, { waitUntil: "load", timeout: 300000 }); await warm.waitForTimeout(4000); await warm.close();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, recordVideo: { dir: OUT, size: { width: 390, height: 844 } } });
await ctx.addInitScript(() => {
  try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* fine */ }
  // the moment each stage of the intro began (performance.now(), ms)
  window.__introLog = [];
  const seen = new Set();
  const look = () => { const el = document.querySelector("[data-intro]"); const s = el ? el.getAttribute("data-intro") : "gone"; if (!seen.has(s)) { seen.add(s); window.__introLog.push([s, Math.round(performance.now())]); } requestAnimationFrame(look); };
  requestAnimationFrame(look);
});
const page = await ctx.newPage();
const t0 = Date.now();
await page.goto(`${BASE}/star-dev`, { waitUntil: "commit", timeout: 300000 });
const shots = [0.4, 1.0, 1.6, 2.4, 2.9, 3.4];
for (const s of shots) {
  const wait = s * 1000 - (Date.now() - t0);
  if (wait > 0) await page.waitForTimeout(wait);
  if (SKIP && s >= Number(SKIP) && !page.__tapped) { await page.mouse.click(195, 420).catch(() => {}); page.__tapped = true; }
  await page.screenshot({ path: path.join(OUT, `intro-${String(s).replace(".", "_")}s.png`) }).catch(() => {});
}
await page.waitForTimeout(3000);
const log = await page.evaluate(() => window.__introLog);
console.log("intro stages (ms from the page's start):", JSON.stringify(log));
await ctx.close();
await browser.close();
const vid = fs.readdirSync(OUT).filter((f) => f.endsWith(".webm")).map((f) => path.join(OUT, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
if (vid) { fs.renameSync(vid, path.join(OUT, `intro${SKIP ? "-skip" : ""}.webm`)); console.log("film", path.join(OUT, `intro${SKIP ? "-skip" : ""}.webm`)); }
