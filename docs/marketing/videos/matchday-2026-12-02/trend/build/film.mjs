// Film the trend clone frame by frame (the frames3d.mjs pattern: window.__frameStep.seek(t), one screenshot per 1/30 s).
// Before filming it hands the dance clips (dance.json, built by dance_build.py) to every actor of the test scene
// lib/star/cutscene/testScenes.ts "trend-dance". Nothing here is in the game.
//   node film.mjs <base url> --out DIR [--stills 1,4.5,8] [--from F] [--to F]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const HERE = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const base = args[0];
const out = path.resolve(opt("out"));
fs.mkdirSync(out, { recursive: true });
const fps = 30, W = 360, H = 640, dsf = 3;
const url = `${base}/star-3d-bench-dev/scene?scene=director&fixture=trend-dance&cam=old&clean=1`;
const dance = JSON.parse(fs.readFileSync(path.join(HERE, "dance.json"), "utf8"));
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl", "--disable-dev-shm-usage", "--hide-scrollbars"] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: true, isMobile: true });
await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch {} });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.error("[page error]", e.message));
console.log("loading", url);
await page.goto(url, { waitUntil: "load", timeout: 240000 });
await page.waitForFunction(() => window.__frameStep && window.__cutsceneDebug && window.__styleReady === true, null, { timeout: 300000 });
await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(2000);
await page.addStyleTag({ content: "[data-page-guide]{display:none !important}" });
// everything over the picture (the ADMIN tab, the chat button): hidden, so a frame is the 3D alone
await page.evaluate(() => { const cv = document.querySelector("canvas"); for (const el of Array.from(document.querySelectorAll("body *"))) { const st = getComputedStyle(el); if ((st.position === "fixed" || st.position === "absolute") && !el.contains(cv) && el !== cv && !cv.contains(el)) el.style.visibility = "hidden"; } });
const got = await page.evaluate((dance) => {
  const D = window.__cutsceneDebug, T = D.T, done = [];
  for (const c of D.cast.values()) {
    const p = c.actor.person;
    if (!p) { done.push(`${c.id}: no person`); continue; }
    const hipsRest = p.rest?.get(p.bones.Hips)?.[0].y ?? p.bones.Hips.position.y;
    const k = hipsRest / (dance.hipsY || hipsRest);
    for (const j of dance.clips) {
      const clip = T.AnimationClip.parse(j);
      for (const tr of clip.tracks) if (tr.name.endsWith(".position")) { const v = tr.values.slice(); for (let i = 0; i < v.length; i++) v[i] *= k; tr.values = v; }
      const a = p.mixer.clipAction(clip); a.enabled = true; a.play(); a.setEffectiveWeight(0);
      p.actions[j.name] = a; c.clipSet.add(j.name);
    }
    done.push(`${c.id}: k=${k.toFixed(4)}`);
  }
  return done;
}, dance);
console.log("clips handed over:", got.join(" | "));
const dur = await page.evaluate(() => window.__frameStep.duration);
const shoot = async (t, file) => {
  await page.evaluate(async (tt) => { await window.__frameStep.seek(tt); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, t);
  await page.locator("canvas").first().screenshot({ path: file + ".part", type: "png" }); fs.renameSync(file + ".part", file);
};
if (opt("stills")) {
  for (const t of opt("stills").split(",").map(Number)) await shoot(t, path.join(out, `still_${t.toFixed(2)}.png`));
} else {
  const total = Math.ceil(dur * fps), from = Number(opt("from", "0")), to = Math.min(total, Number(opt("to", String(total))));
  const t0 = Date.now(); let n = 0;
  for (let i = from; i < to; i++) {
    const f = path.join(out, `frame_${String(i).padStart(5, "0")}.png`);
    if (fs.existsSync(f)) continue;
    await shoot(i / fps, f); n++;
    if (n % 10 === 0) console.log(`frame ${i + 1}/${to} ${((Date.now() - t0) / 1000 / n).toFixed(2)} s/frame`);
  }
  console.log("done", n, "frames; duration", dur);
}
await browser.close();
