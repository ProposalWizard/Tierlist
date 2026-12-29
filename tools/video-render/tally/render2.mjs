// node render.mjs data.json out.mp4 [music.mp3]  (Mikey, 30 Nov 2026 (team of the week))
import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs"; import fs from "node:fs"; import { spawn } from "node:child_process"; import path from "node:path";
const [dataPath, out, music] = process.argv.slice(2); const D = JSON.parse(fs.readFileSync(dataPath, "utf8")); const FPS = 30;
const br = await chromium.launch({ args: ["--allow-file-access-from-files"] }); const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto("file://" + path.resolve(path.dirname(new URL(import.meta.url).pathname), process.env.HTML || "tally.html")); await p.evaluate(async (d) => window.setup(d), D);
const dur = await p.evaluate(() => window.DUR());
const args = ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-"]; if (music) args.push("-i", music);
args.push("-t", String(dur), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium"); if (music) args.push("-c:a", "aac", "-b:a", "160k", "-af", `afade=t=out:st=${dur - 1.2}:d=1.2`, "-shortest"); args.push("-movflags", "+faststart", out);
const ff = spawn("ffmpeg", args, { stdio: ["pipe", "inherit", "inherit"] });
if (process.env.STILLS) { for (const s of process.env.STILLS.split(",")) { await p.evaluate((t) => window.draw(t), +s); fs.writeFileSync(`still_${s}.jpg`, Buffer.from(await p.evaluate(() => document.getElementById("c").toDataURL("image/jpeg", 0.9).split(",")[1]), "base64")); } process.exit(0); }
const f0 = +(process.env.FROM || 0), f1 = Math.min(Math.ceil(dur * FPS), +(process.env.TO || 1e9)); // FROM/TO: render part of the video (frames)
for (let f = f0; f < f1; f++) { const b64 = await p.evaluate((t) => { window.draw(t); return document.getElementById("c").toDataURL("image/jpeg", 0.92).split(",")[1]; }, f / FPS); if (!ff.stdin.write(Buffer.from(b64, "base64"))) await new Promise(r => ff.stdin.once("drain", r)); }
ff.stdin.end(); await new Promise(r => ff.on("close", r)); await br.close(); console.log("done", out, dur.toFixed(1) + "s");
