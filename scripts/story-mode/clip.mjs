#!/usr/bin/env node
/**
 * A few seconds of the story as a film, one picture at a time on a clock that waits for this machine (scripts/film/vclock.mjs).
 *   flock <gl.lock> timeout 560 node scripts/story-mode/clip.mjs --scene=chips --ch=2 --from="They've given me" --secs=10 --out=/tmp/x/talk.mp4
 * --from: filming starts when these words are on the screen (none: with the scene's first picture). It taps on till then.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { installVClock, vStart, vCapture, vStep, vUntil } from "../film/vclock.mjs";
import { openBench, openBrowser } from "./bench/bench.mjs";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.join("=") || "1"]; }));
const secs = Number(arg.secs ?? 10), fps = 24, out = path.resolve(arg.out), dir = `${out}.frames`, wide = 720, limit = Number(arg.limit ?? 480) * 1000, t0 = Date.now();
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const bench = process.env.SITE ? { base: process.env.SITE, close() {} } : await openBench(), browser = await openBrowser();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: wide / 390, hasTouch: true, isMobile: true });
await installVClock(ctx, { fps });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("page error:", e.message));
await page.addInitScript(() => { localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("star-3d-quality", "medium"); });
await page.goto(`${bench.base}/star-story-mode-dev?bare=1&gov=0&scene=${arg.scene}${arg.ch ? `&ch=${arg.ch}` : ""}${arg.flags ? `&flags=${encodeURIComponent(arg.flags)}` : ""}`);
await page.waitForFunction(() => window.__story && window.__story.waiting !== "place", null, { timeout: 150000, polling: 50 });
console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s the place is up`);
const says = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
if (arg.from) {
  let was = "";
  for (let i = 0; i < 400; i++) {
    const now = await says();
    if (now.includes(arg.from)) break;
    if (now !== was) { was = now; await page.waitForTimeout(260); }
    await page.mouse.click(195, 700); await page.waitForTimeout(120);
  }
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s at the words`);
}
await vStart(page); await vCapture(page, dir);
let n = 0, up = 0;
for (; n < secs * fps && Date.now() - t0 < limit; n++) {
  await vStep(page, 1);
  // (--answer: the answers are up for two seconds, then the first one is given)
  if (arg.answer && up >= 0 && (await page.evaluate(() => /answers/.test(document.querySelector("[data-talkui]")?.dataset.phase ?? ""))) && ++up > 50) { up = -1; await page.evaluate(() => { const v = window.__story.view.answers, b = [...document.querySelectorAll("[data-talkui] button")].find((x) => x.innerText.includes(v[0].text)); (b ?? document.querySelector("[data-talkui] button")).click(); }); }
  if (n % 24 === 0) console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s ${n / 24}  ${(await says()).slice(0, 90)}`);
}
await browser.close(); bench.close();
const f = fs.readdirSync(dir).filter((x) => /\.(png|jpe?g)$/.test(x)).sort(), ext = path.extname(f[0]);
fs.writeFileSync(path.join(dir, "list.txt"), f.map((x) => `file '${path.join(dir, x)}'\nduration ${1 / fps}`).join("\n"));
execFileSync("ffmpeg", ["-y", "-v", "error", "-r", String(fps), "-f", "concat", "-safe", "0", "-i", path.join(dir, "list.txt"), "-vf", `scale=${wide}:-2,format=yuv420p`, "-r", String(fps), "-c:v", "libx264", "-preset", "slow", "-crf", arg.crf ?? "24", "-maxrate", "2300k", "-bufsize", "4600k", "-movflags", "+faststart", out]);
console.log(`${n} pictures (${ext}), ${(fs.statSync(out).size / 1e6).toFixed(2)} MB, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
process.exit(0);
