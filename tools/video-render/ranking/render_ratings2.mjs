// v2 (Team of the Night): same renderer, page = ratings2.html. EVENTS=path also writes the sound moments.
// node render_ratings.mjs data.json out.mp4 [music.mp3] [--stills 1,5,9 DIR] (Harry, 2 Dec 2026): the matchday ratings video, frame by frame,
// in 4 pages at once. Same frame-by-frame idea as render.mjs (Mikey's ranking), page = ratings.html. SAFE=1 draws the safe box.
import { chromium } from "playwright"; import fs from "node:fs"; import { spawn } from "node:child_process"; import path from "node:path";
const a = process.argv.slice(2), si = a.indexOf("--stills"), [dataPath, out, music] = si >= 0 ? [a[0], null, null] : a;
const D = JSON.parse(fs.readFileSync(dataPath, "utf8")); const FPS = 30, N = +(process.env.PAGES || 4);
const html = "file://" + path.resolve(path.dirname(new URL(import.meta.url).pathname), (process.env.PAGE || "ratings2.html"));
const br = await chromium.launch({ args: ["--allow-file-access-from-files"] });
async function page() { const p = await br.newPage({ viewport: { width: 1080, height: 1920 } }); p.on("pageerror", e => console.log("ERR", e.message));
  await p.goto(html); if (process.env.SAFE) await p.evaluate(() => { window.SAFE = 1; }); await p.evaluate(async d => window.setup(d), D); return p; }
const shot = (p, t) => p.evaluate(t => { window.draw(t); return document.getElementById("c").toDataURL("image/jpeg", 0.92).split(",")[1]; }, t);
if (si >= 0) { const dir = a[si + 2]; fs.mkdirSync(dir, { recursive: true }); const p = await page();
  for (const t of a[si + 1].split(",").map(Number)) fs.writeFileSync(`${dir}/t${t.toFixed(2).padStart(6, "0")}.jpg`, Buffer.from(await shot(p, t), "base64"));
  await br.close(); process.exit(0); }
const p0 = await page(); if (process.env.EVENTS) fs.writeFileSync(process.env.EVENTS, JSON.stringify(await p0.evaluate(() => window.events()))); const dur = await p0.evaluate(() => window.total()); const NF = Math.ceil(dur * FPS);
const pages = [p0]; for (let i = 1; i < N; i++) pages.push(await page());
const frames = new Array(NF); let next = 0;
await Promise.all(pages.map(async p => { while (true) { const f = next++; if (f >= NF) break; frames[f] = Buffer.from(await shot(p, f / FPS), "base64"); } }));
const args = ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-"]; if (music) args.push("-i", music);
args.push("-t", String(dur), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium"); if (music) args.push("-c:a", "aac", "-b:a", "160k", "-shortest"); args.push("-movflags", "+faststart", out);
const ff = spawn("ffmpeg", args, { stdio: ["pipe", "inherit", "inherit"] });
for (const b of frames) if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once("drain", r));
ff.stdin.end(); await new Promise(r => ff.on("close", r)); await br.close(); console.log("done", out, dur.toFixed(1) + "s", NF, "frames");
