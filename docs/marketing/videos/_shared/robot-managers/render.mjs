// The robot managers, 2 seconds each. node render.mjs stills <out.jpg> [w h]  |  node render.mjs clips <out folder> [who-act ...]
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import { fileURLToPath } from "url"; import { spawn } from "child_process";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../../../../.."), { chromium } = createRequire(ROOT + "/")("playwright");
const uri = (p, m) => `data:${m};base64,` + fs.readFileSync(path.join(ROOT, p)).toString("base64");
const html = fs.readFileSync(HERE + "/scene.src.html", "utf8").replace("__THREE__", uri("node_modules/three/build/three.module.min.js", "text/javascript")).replace("__ANTON__", uri("tools/video-factory/assets/Anton.ttf", "font/ttf"))
  .replace("__CLAUDE__", uri(".recordings/thumbs/_logos/claude_w.svg", "image/svg+xml")).replace("__OPENAI__", uri(".recordings/thumbs/_logos/openai_w.svg", "image/svg+xml"));
const ALL = [...["claude", "chatgpt"].flatMap(w => ["up", "hands", "shout", "calm", "slump"].map(a => [w, a])), ["nobody", "still"], ["nobody", "gust"]];
const [mode, out, ...rest] = process.argv.slice(2), still = mode === "stills", W = still ? +(rest[0] || 640) : 1920, H = still ? +(rest[1] || 360) : 1080, tmp = fs.mkdtempSync("/dev/shm/robots-"); fs.writeFileSync(tmp + "/p.html", html);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: W, height: H } });
p.on("pageerror", e => console.log("ERR", e.message)); p.on("console", m => m.type() === "error" && console.log("ERR", m.text())); await p.goto("file://" + tmp + "/p.html"); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
if (still) { let n = 0; for (const [w, a] of ALL) for (const t of [.35, .8, 1.5]) { await p.evaluate(([w, a, t]) => draw(w, a, t), [w, a, t]); await p.screenshot({ path: `${tmp}/${String(n++).padStart(3, "0")}.jpg`, type: "jpeg", quality: 88 }); }
  await new Promise(r => spawn("ffmpeg", ["-v", "error", "-y", "-i", tmp + "/%03d.jpg", "-vf", "tile=6x6:padding=4", "-frames:v", "1", out]).on("close", r)); }
else { fs.mkdirSync(out, { recursive: true }); for (const [w, a] of ALL.filter(q => !rest.length || rest.includes(q.join("-")))) { const f = `${out}/${w}-${a}.mp4`, t0 = Date.now(), ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "15", "-preset", "medium", "-pix_fmt", "yuv420p", f + ".part.mp4"], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < 60; i++) { await p.evaluate(([w, a, t]) => draw(w, a, t), [w, a, i / 30]); if (!ff.stdin.write(await p.screenshot({ type: "jpeg", quality: 95 }))) await new Promise(r => ff.stdin.once("drain", r)); }
  ff.stdin.end(); await new Promise(r => ff.on("close", r)); fs.renameSync(f + ".part.mp4", f); console.log(path.basename(f), Math.round((Date.now() - t0) / 1000) + " s"); } }
await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
