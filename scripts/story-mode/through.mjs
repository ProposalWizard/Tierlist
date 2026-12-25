#!/usr/bin/env node
/**
 * A scene, its card, the kick, the card again, the next scene: run in real time, every painted frame kept with its time, and
 * every dark or empty one named.
 *   flock -w 7200 <gl.lock> timeout 240 nice -n 10 node scripts/story-mode/through.mjs --scene=rec-late --out=/tmp/x [--size=390x844] [--calm]
 * Writes run.json (the steps and frames), strip.png (each step's first and last frame, and any bad one).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { openBench, openBrowser } from "./bench/bench.mjs";
import { playMatch } from "./kick.mjs";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.join("=") || "1"]; }));
const out = path.resolve(arg.out), [width, height] = (arg.size ?? "390x844").split("x").map(Number), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, "f"), { recursive: true });
const bench = await openBench(), browser = await openBrowser(), ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: arg.calm ? "reduce" : "no-preference" }), page = await ctx.newPage();
page.on("pageerror", (e) => console.log("page error:", e.message));
if (arg.rebuild) await page.addInitScript(() => { window.__storyRebuild = true; });
await page.addInitScript(() => {
  localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("star-3d-quality", "medium");
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 700) (window.__long ??= []).push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ["longtask"] });
  const log = (window.__steps = []); let was = "";
  const see = () => {
    const S = window.__story, m = document.querySelector("[data-story-match-root]"), c = document.querySelector("[data-sm-card]"), ph = m?.dataset.phase, st = m?.dataset.stage;
    const now = c ? `card ${c.dataset.smCard}` : m ? `match ${st}${st === "live" ? ` ${ph}` : ""}` : S ? (S.waiting === "place" ? "place loading" : "scene") : "page";
    if (now !== was) { was = now; log.push({ at: performance.timeOrigin + performance.now(), step: now, scene: S?.view?.scene?.id ?? null }); }
    requestAnimationFrame(see);
  };
  requestAnimationFrame(see);
});
const frames = [], cdp = await ctx.newCDPSession(page);
cdp.on("Page.screencastFrame", (f) => { const n = String(frames.length).padStart(5, "0"); frames.push(f.metadata.timestamp * 1000); fs.writeFileSync(path.join(out, "f", `${n}.jpg`), Buffer.from(f.data, "base64")); void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
await page.goto(`${bench.base}/star-story-mode-dev?bare=1&scene=${arg.scene ?? "rec-late"}`);
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 55, everyNthFrame: 1 });
const waiting = () => page.evaluate(() => window.__story?.waiting ?? "page"), t0 = Date.now();
let played = false, after = 0;
while (Date.now() - t0 < 200000) {
  const w = await waiting();
  if (w === "match" && !played) { await playMatch(page, async () => {}, { goals: arg.goals !== "0" }).catch((e) => console.log(String(e))); played = true; }
  else if (played && ++after > 24) break;
  else if (!played && w === "line") { await sleep(1200); await page.evaluate(() => window.__story.next()); }
  await sleep(250);
}
const steps = await page.evaluate(() => window.__steps);
console.log("freezes over 0.7 s [at, ms]:", JSON.stringify(await page.evaluate(() => window.__long ?? [])));
await browser.close(); bench.close();
fs.writeFileSync(path.join(out, "run.json"), JSON.stringify({ steps, frames }));
execFileSync("python3", ["-I", "-c", `
import json, sys, glob
from PIL import Image, ImageStat, ImageDraw
out = sys.argv[1]; r = json.load(open(out + "/run.json")); fr = r["frames"]; st = r["steps"]; t0 = st[0]["at"]
F = [f"{out}/f/{i:05d}.jpg" for i in range(len(fr))]
look = []
for f in F:
    s = ImageStat.Stat(Image.open(f).convert("L").resize((98, 211))); look.append((s.mean[0], s.stddev[0]))
bad = [i for i, (m, d) in enumerate(look) if m < 16 or d < 7]
pick = []
for k, s in enumerate(st):
    end = st[k + 1]["at"] if k + 1 < len(st) else fr[-1] + 1
    ii = [i for i, t in enumerate(fr) if s["at"] <= t < end]; b = [i for i in ii if i in bad]
    print(f"{(s['at'] - t0) / 1000:7.1f}s  {s['step']:<18} {(end - s['at']) / 1000:6.1f}s  {len(ii):4d} frames  {'DARK OR EMPTY: ' + str(len(b)) if b else 'ok'}")
    if ii: pick += [(ii[0], s["step"]), (ii[-1], "end")] if len(ii) > 1 else [(ii[0], s["step"])]
    if b: pick += [(b[len(b) // 2], "BAD")]
pick = pick[:40]; W, H = 195, 422; cols = 10
sheet = Image.new("RGB", (cols * (W + 4), -(-len(pick) // cols) * (H + 18)), (14, 14, 16)); d = ImageDraw.Draw(sheet)
for k, (i, n) in enumerate(pick):
    x, y = k % cols * (W + 4), k // cols * (H + 18); im = Image.open(F[i]).convert("RGB"); im.thumbnail((W, H)); sheet.paste(im, (x, y + 14)); d.text((x + 2, y + 1), f"{(fr[i] - t0) / 1000:.1f}s {n}", fill=(255, 210, 90))
sheet.save(out + "/strip.png"); print(len(fr), "frames,", len(bad), "dark or empty")
`, out], { stdio: "inherit" });
process.exit(0);
