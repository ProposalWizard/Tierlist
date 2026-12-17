// The live 2D test (17 Dec): 20 s drawn frame by frame at 30 fps from the page, piped straight into ffmpeg (no frame folders).
//   node live-test.mjs [seed=5001] [dsf=1]   ->  .recordings/ucl-imperialism/video/live-test/test.mp4
// PRACTICE war only. Prints the time per frame so the full cut can be estimated before it is committed to.
import fs from "fs"; import path from "path"; import { spawn } from "child_process"; import { createRequire } from "module";
import { buildPlan } from "./plan.mjs";
const require = createRequire("/home/user/Tierlist/package.json");
const here = path.dirname(new URL(import.meta.url).pathname), REC = "/home/user/Tierlist/.recordings";
const [seed = "5001", dsf = "1"] = process.argv.slice(2);
const OUT = path.join(REC, "ucl-imperialism/video/live-test"); fs.mkdirSync(OUT, { recursive: true });
const { snaps, run, clubs, segments } = buildPlan(+seed); const ev = g => run.events[g - 1];
const id = k => clubs.findIndex(c => c.key === k);
const pairs = [["Real Madrid", "Bayern"], ["Liverpool", "PSG"], ["Barcelona", "Inter"]].map(p => p.map(id)).filter(p => p.every(i => i >= 0));
const gA = run.events.findIndex(e => e.landsTaken.length > 2) + 1, gW = run.events.findIndex(e => e.wildcard) + 1, eW = ev(gW);
const st = segments.find(s => s.kind === "steal"), eS = ev(st.game);
export const TEST = [
  { kind: "cold", snap: snaps[0], pairs, dur: 4 },
  { kind: "wheel", snap: snaps[gA - 1], wild: false, dur: 3 },
  { kind: "arrow", snap: snaps[gA - 1], dur: 2.5 },
  { kind: "after", snap: snaps[gA - 1], winner: ev(gA).winner, taken: ev(gA).landsTaken.length, dur: 3.5 },
  { kind: "wild", snap: snaps[gW - 1], club: eW.wildcard.club, holder: eW.wildcard.holder, body: `${clubs[eW.wildcard.club].short} were knocked out. One match to win their land back from ${clubs[eW.wildcard.holder].short}.`, dur: 3.5 },
  { kind: "steal", snap: snaps[st.game - 1], fromLand: eS.loser, toLand: eS.winner, winner: eS.winner, loser: eS.loser, ...st.steal, dur: 3.5 },
];
const { chromium } = require("playwright");
const base = JSON.parse(fs.readFileSync(path.join(REC, "ucl-imperialism/style-v5/work/scene.json"))); delete base.moment;
const assets = { fonts: "file://" + REC + "/fonts", badges: "file://" + REC + "/badges-ucl", brand: "file://" + REC + "/brand-kit", out: "file://" + path.join(REC, "ucl-imperialism/style-v5"), clean: false };
const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: +dsf });
page.on("pageerror", e => console.error("PAGE ERROR", e.message)); page.on("console", m => m.type() === "error" && console.error("CONSOLE", m.text()));
await page.goto("file://" + path.join(here, "page.html"));
const cdp = await page.context().newCDPSession(page);
const shot = async () => process.env.PW ? page.screenshot({ type: "jpeg", quality: 90 }) : Buffer.from((await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 90, optimizeForSpeed: true })).data, "base64");
const ff = spawn("nice", ["-n", "10", "ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-vf", "scale=1920:1080,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", "30", path.join(OUT, process.env.LIMIT ? "probe.mp4" : "test.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
// photograph the island once per state at 1.5x (see the bake in live.js), then hand the pictures back to the page
async function bake() {
  const n = await page.evaluate(() => window.bakeCount()); if (!n) return; const urls = [];
  for (let i = 0; i < n; i++) { const step = await page.evaluate(i => window.bakePrep(i), i);
    await cdp.send("Emulation.setDefaultBackgroundColorOverride", step === "A" ? {} : { color: { r: 0, g: 0, b: 0, a: 0 } });
    const { data } = await cdp.send("Page.captureScreenshot", { format: step === "A" ? "jpeg" : "png", quality: step === "A" ? 92 : undefined, optimizeForSpeed: true, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1.5 } });
    if (process.env.BAKEDUMP) fs.writeFileSync(path.join(OUT, `bake-${step}.${step === "A" ? "jpg" : "png"}`), Buffer.from(data, "base64"));
    urls.push(`data:image/${step === "A" ? "jpeg" : "png"};base64,${data}`); }
  await cdp.send("Emulation.setDefaultBackgroundColorOverride", {});
  await page.evaluate(u => window.bakeApply(u), urls);
  if (process.env.BAKEDUMP) console.log(await page.evaluate(() => { const i = document.querySelectorAll("img.abs"); return [...i].map(x => [x.naturalWidth, x.getBoundingClientRect().width, getComputedStyle(x).visibility, x.parentElement.className]); }));
}
const t0 = Date.now(); let n = 0; const cuts = [];
for (const d of TEST.filter(x => !process.env.ONLY || x.kind === process.env.ONLY)) {
  cuts.push(n / 30);
  await page.evaluate(([b, a, dd]) => window.drawOne(b, a, dd), [base, assets, { scr: "live", cam: true, ...d }]);
  await bake();
  if (process.env.DBG) { await page.evaluate(t => window.liveAt(t), 3); console.log(await page.evaluate(() => { const c = document.querySelector("img.abs").parentElement; return [...c.children].map(e => e.tagName + " " + (e.src ? e.src.slice(11, 16) : "") + " op=" + getComputedStyle(e).opacity + " anis=" + e.getAnimations().length); })); }
  if (process.env.PROF) { const T = async (lab, f) => { if (f) await page.evaluate(f); const t = Date.now(); for (let i = 0; i < 3; i++) { await page.evaluate(t => window.liveAt(t), 1 + i / 30); await shot(); } console.log(lab, ((Date.now() - t) / 3).toFixed(0)); };
    await T('full'); await page.evaluate(() => document.getAnimations().forEach(a => a.pause())); { const t = Date.now(); for (let i = 0; i < 3; i++) await shot(); console.log('static', ((Date.now() - t) / 3).toFixed(0)); }
    await T('no-badges', () => document.querySelectorAll('[data-l]').forEach(e => e.style.display = 'none'));
    await T('no-sea', () => document.querySelectorAll('.sea-w,.sea-g,.sea-f,.sea-c').forEach(e => e.style.display = 'none'));
    await T('no-hud', () => document.querySelectorAll('.abs').forEach(e => !e.closest('[style*=perspective]') && e.tagName !== 'IMG' && (e.style.display = 'none')));
    process.exit(0); }
  const F = process.env.LIMIT ? Math.min(+process.env.LIMIT, Math.round(d.dur * 30)) : Math.round(d.dur * 30); const ts = Date.now(), n0 = n;
  for (let i = 0; i < F; i++) {
    await page.evaluate(t => window.liveAt(t), i / 30);
    const buf = await shot();
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r));
    n++;
  }
  console.log(d.kind, `${F} frames`, `${((Date.now() - ts) / (n - n0)).toFixed(0)} ms/frame`);
}
ff.stdin.end(); await new Promise(r => ff.on("close", r)); await browser.close();
const ms = (Date.now() - t0) / n;
fs.writeFileSync(path.join(OUT, "test.json"), JSON.stringify({ seed, dsf, frames: n, msPerFrame: +ms.toFixed(1), cuts, games: { attack: gA, wild: gW, steal: st.game } }, null, 1));
console.log(`${n} frames, ${ms.toFixed(0)} ms/frame, games attack ${gA} wild ${gW} steal ${st.game}`);
