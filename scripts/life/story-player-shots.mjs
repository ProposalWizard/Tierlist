#!/usr/bin/env node
/**
 * Phone pictures of the story player (job Q) for docs/plans/story-world-shots/Q-*.webp: the grid, a story
 * mid-play, the controls with "the other answers" open, the map mid-walk, and the reply options before /
 * after (both taken on /star-life-dev's own screens: the old sizes put back for "before").
 * Run (a dev server on --base):  node scripts/life/story-player-shots.mjs --base http://localhost:3417 --out <folder>
 * Writes PNGs; convert with python3 (PIL) to webp.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "http://localhost:3105");
const OUT = path.resolve(arg("out", "story-player-shots"));
fs.mkdirSync(OUT, { recursive: true });
const HIDE = `nextjs-portal, .tr-float, button.fixed.left-0[class*="top-1/2"] { display: none !important; }`;
const b = await chromium.launch({ args: ["--disable-dev-shm-usage", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* */ } });
const p = await ctx.newPage();
p.on("pageerror", (e) => console.log("ERR", String(e).slice(0, 200)));
const shot = async (name) => { await p.screenshot({ path: path.join(OUT, `${name}.png`) }); console.log(name); };
const go = async (url) => { await p.goto(`${BASE}${url}`, { waitUntil: "networkidle", timeout: 400000 }); await p.waitForTimeout(1500); await p.addStyleTag({ content: HIDE }); };

const part = Number(arg("part", 1)); // start at this part (1 grid … 5 replies), for a run cut short
// 1. the grid
await go("/star-stories-dev");
if (part <= 3) {
await p.waitForSelector("[data-story-grid]");
await shot("grid");
// 2. a story mid-play: the kit man's offer, then the 3D talk on the training ground
await p.click('[data-story="arc-hundred-balls"]');
await p.waitForTimeout(2500);
await p.click('[data-step^="beat:"]');
await p.waitForTimeout(16000);
await shot("mid-play");
// 3. the controls and the other answers: answer, then open "Others"
await p.locator("[data-choice]").first().click();
await p.waitForTimeout(6000);
await p.click("[data-others]");
await p.waitForTimeout(900);
await shot("controls");
await p.click("[data-panel] .hd button");
}
// 4. the map mid-walk: a story with branches, map only, walking
if (part <= 4) {
if (part <= 3) { await p.click("[data-back]"); await p.waitForTimeout(800); } else await p.waitForSelector("[data-story-grid]");
await p.click('[data-story="arc-left-back"]');
await p.waitForTimeout(3000);
await p.click("[data-layout-btn]"); await p.click("[data-layout-btn]"); // split → scene → map
await p.evaluate(() => window.__sp.walk("walk", false));
await p.waitForTimeout(5200);
await shot("map-walk-1");
await p.waitForTimeout(3800);
await shot("map-walk-2");
await p.evaluate(() => window.__sp.walk(null));
await p.click("[data-layout-btn]"); // back to split
await p.waitForTimeout(2500);
await shot("split-walk");
}
// 5. the replies: each screen after (the new compact line), then before (the old sizes put back on the same
// screen, from decision.css as it was before job Q), so both pictures show the same moment
const OLD = `.dd-tt-col { gap: 10px !important; }
.dd-line { min-height: 56px !important; border-radius: 14px !important; gap: 10px !important; padding: 9px 14px 9px 20px !important; font-size: 16px !important; font-weight: 800 !important; line-height: 1.22 !important; }
.dd-line::before { width: 6px !important; box-shadow: 0 0 16px var(--tone) !important; }
.dd-line .t { padding-left: 8px !important; font-size: 10px !important; }
.dd-line .c { margin-top: 4px !important; font-size: 10.5px !important; }
.dd-silence { height: 46px !important; min-width: 200px !important; padding: 0 24px !important; border-radius: 23px !important; }`;
for (const [arc, beat, name] of [["arc-left-back", "oop-1-ask", "after-tactics"], ["arc-the-team-sheet", "tsh-1-dropped", "after-teamsheet"], ["arc-the-own-goal", "own-1-og", "after-talk3d"]]) {
  await go("/star-life-dev?full=1&shot=1&prep=fresh&clock=off");
  await p.waitForFunction(() => window.__shot);
  await p.evaluate((a) => window.__shot.begin(a), arc);
  await p.evaluate((x) => window.__shot.open(x), beat);
  await p.waitForTimeout(12000);
  await shot(name);
  const tag = await p.addStyleTag({ content: OLD });
  await p.waitForTimeout(400);
  await shot(name.replace("after", "before"));
  await tag.evaluate((e) => e.remove());
}
await b.close();
