/**
 * JOB K REVIEW (28 Nov 2026): one phone-size still (390x844, 2x) of each 3D area, from its test page.
 * One browser per area (software 3D is heavy). Skips an area whose still already exists.
 *   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node scripts/life/review/area-shots.mjs [name,name]
 * Writes docs/plans/review-shots/area-<name>.webp.
 */
import fs from "node:fs"; import { chromium } from "playwright"; import { execFileSync } from "node:child_process";
const BASE = process.env.BASE ?? "http://localhost:3121", OUT = "docs/plans/review-shots", RAW = "/tmp/jobK-scratch/raw";
fs.mkdirSync(RAW, { recursive: true });
const HIDE = `div.fixed.inset-x-0.bottom-0[class*="z-[200]"], .tr-float, .tr-vars, button.fixed.left-0[class*="top-1/2"], nextjs-portal { display: none !important; }`;
// [name, url, seconds to wait, optional button text to press first]
export const AREAS = [
  ["home3d", "/star-home3d-dev?tier=house&bare=1&q=low", 35],
  ["garden3d", "/star-garden3d-dev?bare=1", 40],
  ["gym3d", "/star-world3d-dev?place=gym&bare=1&q=low", 35],
  ["compound", "/star-world3d-dev?place=compound&sky=day&bare=1&q=low", 45],
  ["compound-reception", "/star-world3d-dev?place=reception&q=low", 40],
  ["compound-canteen", "/star-world3d-dev?place=canteen&q=low", 45],
  ["home-gym-villa", "/star-world3d-dev?place=gym&homeGym=villa&q=low", 40],
  ["compound-arrive", "/star-world3d-dev?place=compound&demo=arrive&bare=1&q=low", 45],
  ["world3d-house-talk", "/star-world3d-dev?place=house&demo=talk&bare=1&q=low", 35],
  ["shop3d", "/star-shop3d-dev?bare=1", 40],
  ["street3d", "/star-street-dev?bare=1", 40],
  ["barber3d", "/star-street-dev?barber=1&seated=1", 40],
  ["casino3d", "/star-garden3d-dev?place=casino", 40],
  ["drive3d", "/star-drive3d-dev?bare=1&q=low", 40],
  ["drive3d-call", "/star-drive3d-dev?bare=1&call=1&q=low", 40],
  ["office3d", "/star-3d-area-dev/office", 35],
  ["signing3d", "/star-3d-area-dev/signing", 35],
  ["phone3d", "/star-phone3d-dev", 30],
  ["awards-night", "/star-awards-night-dev", 35],
  ["training3d", "/star-training3d-dev", 25],
  ["bench3d", "/star-3d-bench-dev", 30],
  ["tunnel-walkout", "/star-3d-bench-dev/scene?scene=director&fixture=walkout&clean=1", 35],
  ["cutscene-mentor", "/star-3d-bench-dev/scene?scene=director&fixture=mentor&clean=1", 35],
  ["cutscene-farewell", "/star-3d-bench-dev/scene?scene=director&fixture=farewell&clean=1", 35],
  ["scene-editor", "/star-scene-editor-dev?place=director", 35],
  ["people3d", "/star-people-dev", 30],
  ["people-sheet", "/star-3d-bench-dev/people", 35],
  ["retirement-menu", "/star-retirement-dev", 20],
];
const only = process.argv[2] ? new Set(process.argv[2].split(",")) : null;
async function serverUp() {
  for (let i = 0; i < 120; i++) { try { const r = await fetch(BASE + "/favicon.ico", { signal: AbortSignal.timeout(5000) }); if (r.status) return; } catch {} await new Promise((r) => setTimeout(r, 5000)); }
}
async function shoot(name, url, wait, dsf) {
  await serverUp();
  const browser = await chromium.launch({ args: ["--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dsf });
    await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("kib-3d-view", "third"); } catch {} });
    const page = await ctx.newPage();
    await page.goto(BASE + url, { waitUntil: "domcontentloaded", timeout: 400000 });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    await page.waitForTimeout(wait * 1000);
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    const png = `${RAW}/${name}.png`;
    await page.screenshot({ path: png, timeout: 120000, animations: "disabled", caret: "hide" });
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-vf", "scale=780:-1", "-quality", "72", `${OUT}/area-${name}.webp`]);
    console.log(name, "ok", `${dsf}x`);
    return true;
  } catch (e) { console.log(name, "FAIL", `${dsf}x`, String(e).split("\n")[0].slice(0, 140)); return false; }
  finally { await browser.close().catch(() => {}); }
}
for (const [name, url, wait] of AREAS) {
  if (only ? !only.has(name) : fs.existsSync(`${OUT}/area-${name}.webp`)) continue;
  // 2x first; a page that crashes the software 3D at 2x is shot at 1x (and scaled to the same size).
  if (!(await shoot(name, url, wait, 2))) await shoot(name, url, wait, 1);
}
