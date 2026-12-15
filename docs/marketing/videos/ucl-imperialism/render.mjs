// Render frames of render.html with headless Chromium, straight into ffmpeg.
// node render.mjs <run.json> <out.mp4|stills-dir> [--from s] [--to s] [--fps 30] [--stills t1,t2,...] [--events n] [--tier k]
import fs from "fs"; import path from "path"; import { spawn } from "child_process";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const [runFile, out] = args;
const LIBS = process.env.UCLIMP_LIBS; // folder holding node_modules with d3, topojson-client, world-atlas
const work = path.join(process.env.UCLIMP_WORK || "/tmp/uclimp-work");
fs.mkdirSync(path.join(work, "lib"), { recursive: true }); fs.mkdirSync(path.join(work, "fonts"), { recursive: true });
fs.copyFileSync(path.join(here, "render.html"), path.join(work, "render.html"));
fs.copyFileSync(path.join(LIBS, "node_modules/d3/dist/d3.min.js"), path.join(work, "lib/d3.min.js"));
fs.copyFileSync(path.join(LIBS, "node_modules/topojson-client/dist/topojson-client.min.js"), path.join(work, "lib/topojson-client.min.js"));
for (const f of ["Poppins-ExtraBold.ttf", "Poppins-SemiBold.ttf"]) fs.copyFileSync(path.join(here, "../../../../.recordings/fonts", f), path.join(work, "fonts", f));
const run = JSON.parse(fs.readFileSync(runFile));
if (opt("--events")) run.maxEvents = +opt("--events");
if (opt("--tier")) run.forceTier = +opt("--tier");
if (opt("--intro")) run.intro = +opt("--intro");
const world = JSON.parse(fs.readFileSync(path.join(LIBS, "node_modules/world-atlas/countries-50m.json")));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on("pageerror", e => console.error("PAGE ERROR", e.message));
await page.goto("file://" + path.join(work, "render.html"));
await page.evaluate(([d, w]) => window.setup(d, w), [run, world]);
await page.evaluate(async () => { await document.fonts.load('800 40px P'); await document.fonts.load('600 40px P'); await document.fonts.ready; });
const total = await page.evaluate(() => window.TOTAL);
console.log("timeline length", total.toFixed(1), "s");
const shot = async t => { await page.evaluate(t => window.drawAt(t), t); return page.screenshot({ type: "jpeg", quality: 92 }); };

if (opt("--stills")) {
  fs.mkdirSync(out, { recursive: true });
  for (const t of opt("--stills").split(",").map(Number)) fs.writeFileSync(path.join(out, `t${String(t).padStart(6, "0")}.jpg`), await shot(t));
} else {
  const fps = +(opt("--fps") || 30), from = +(opt("--from") || 0), to = Math.min(total, +(opt("--to") || total));
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium", out], { stdio: ["pipe", "inherit", "inherit"] });
  const n = Math.round((to - from) * fps);
  for (let i = 0; i < n; i++) { const buf = await shot(from + i / fps); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r)); if (i % 300 === 0) console.log(`frame ${i}/${n}`); }
  ff.stdin.end(); await new Promise(r => ff.on("close", r));
}
await browser.close();
