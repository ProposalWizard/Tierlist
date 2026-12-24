/**
 * scripts/star-sandbox/story-fullscreen.mjs — one phone still (390x844) of each story game
 * once it is up, to check the game fills the screen (story world job D2, Harry 28 Nov:
 * "for the 3D training areas, make it FULL SCREEN").
 * Usage: node scripts/star-sandbox/story-fullscreen.mjs --tag before|after [--url http://localhost:3052] [--only gym]
 * Stills: docs/plans/story-world-shots/D2-fullscreen-<mode>-<tag>.png
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const argv = process.argv.slice(2);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const BASE = val("--url", "http://localhost:3052");
const TAG = val("--tag", "after");
const ONLY = val("--only", "");
const OUT = "docs/plans/story-world-shots";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

async function until(pg, re, ms = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await pg.locator("button:visible").filter({ hasText: re }).count()) return true;
    const cont = pg.locator("button:visible").filter({ hasText: /^(Continue|Next|Go on|…|Tap to continue)/i }).first();
    if (await cont.count()) { await cont.click().catch(() => {}); await pg.waitForTimeout(600); continue; }
    await pg.mouse.click(195, 700).catch(() => {});
    await pg.waitForTimeout(700);
  }
  return false;
}

// [name, arc, beat, reply, what shows the game is up, 3D?]
const GAMES = [
  ["penalties", "arc-ten-minutes", "fix-2-penalty", /Take it/, "[data-activity=penalties] canvas", false],
  ["gym", "arc-the-gym-board", "gym-1", /The plank\. Now/, "[data-hold-pad]", false],
  ["two-touch", "arc-keep-ups", "kup-1-bet", /You.re on/, "text=/TAP TO DROP IT/i", true],
  ["pace-sprint", "arc-the-race", "rce-1-race", /Line it up/, "[data-hold-pad]", false],
  ...(process.env.D2_NEW ? JSON.parse(process.env.D2_NEW) : []),
];
const report = [];
for (const [name, arc, beat, re, ready, light3d] of GAMES) {
  if (ONLY && ONLY !== name) continue;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: light3d ? 1 : 2 });
  if (light3d) await ctx.addInitScript(() => { try { localStorage.setItem("star-3d-quality", "low"); } catch {} });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  try {
    await pg.goto(`${BASE}/star-life-dev?prep=fresh&full=1&shot=1&clock=off&story=${arc}&beat=${beat}`, { waitUntil: "domcontentloaded", timeout: 300000 });
    await pg.locator("button:visible", { hasText: /No thanks/ }).first().click({ timeout: 60000 }).catch(() => {});
    await until(pg, typeof re === "string" ? new RegExp(re) : re);
    await pg.locator("button:visible").filter({ hasText: typeof re === "string" ? new RegExp(re) : re }).first().click();
    await pg.locator(ready).first().waitFor({ timeout: 240000 });
    if (light3d) await pg.locator("[data-play3d=ready]").first().waitFor({ timeout: 240000 }).catch(() => {});
    await pg.waitForTimeout(light3d ? 6000 : 2500);
    const p = `${OUT}/D2-fullscreen-${name}-${TAG}.png`;
    await pg.screenshot({ path: p, timeout: 120000 });
    // how much of the phone the game's picture covers
    const cover = await pg.evaluate(() => {
      const el = document.querySelector("[data-activity] canvas, [data-play3d] canvas, [data-hold-pad], [data-mode-stage]");
      const r = el?.getBoundingClientRect();
      return r ? { top: Math.round(r.top), height: Math.round(r.height), width: Math.round(r.width), scrollH: document.querySelector("[data-life-scroll]")?.scrollHeight ?? null } : null;
    });
    report.push({ name, saved: p, cover, errors });
  } catch (e) { report.push({ name, crash: String(e).slice(0, 200), errors }); }
  await ctx.close();
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
