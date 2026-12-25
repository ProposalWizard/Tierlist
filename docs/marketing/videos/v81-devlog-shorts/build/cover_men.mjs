// v81 covers: the pictures of the game's own men, big, see-through round them.
//   node build/cover_men.mjs <shots.json> <out folder>      -> <name>.png + <name>.json (where his head and feet are), and <name>-over.png (a trophy alone, to go over the red ring)
// Bundles cover_scene.mjs with the game's own files (read only) and opens it in a headless browser. Free, offline.
// Needs esbuild: it comes with tsx (npx tsx). ESBUILD=/path/to/esbuild if it is somewhere else.
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { createRequire } from "node:module";
const ROOT = "/home/user/Tierlist", HERE = path.dirname(new URL(import.meta.url).pathname), { chromium } = createRequire(ROOT + "/package.json")("playwright");
const npx = os.homedir() + "/.npm/_npx", esbuild = process.env.ESBUILD ?? fs.readdirSync(npx).map((d) => `${npx}/${d}/node_modules/.bin/esbuild`).find((f) => fs.existsSync(f));
const js = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "v81-")), "s.js");
const b0 = spawnSync(esbuild, [HERE + "/cover_scene.mjs", "--bundle", "--format=iife", "--platform=browser", `--alias:@=${ROOT}`, "--define:process.env.NODE_ENV=\"production\"", "--define:process.env={}", "--log-level=error", "--outfile=" + js], { stdio: "inherit", env: { ...process.env, NODE_PATH: ROOT + "/node_modules" } });
if (b0.status) process.exit(1);
const TYPE = { ".js": "text/javascript; charset=utf-8", ".glb": "model/gltf-binary", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".wasm": "application/wasm" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname); if (u === "/") { r.writeHead(200, { "content-type": "text/html; charset=utf-8" }); r.end("<!doctype html><meta charset=utf-8><script src=/s.js></script>"); return; }
  fs.readFile(u === "/s.js" ? js : path.join(ROOT, "public", path.normalize(u)), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TYPE[path.extname(u)] ?? "application/octet-stream" }); r.end(d); });
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"] });
const p = await b.newPage(); p.on("console", (m) => { if (process.env.LOUD) console.log("page:", m.text().slice(0, 200)); }); p.on("pageerror", (e) => console.log("PAGE ERROR", e.message.slice(0, 300))); p.setDefaultTimeout(300000);
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.ready81);
const out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
for (const j of JSON.parse(fs.readFileSync(process.argv[2], "utf8"))) {
  const t0 = Date.now();
  try { const { png, over, ...rest } = await p.evaluate((x) => window.shot(x), j), save = (n, d) => fs.writeFileSync(`${out}/${n}.png`, Buffer.from(d.split(",")[1], "base64")); save(j.name, png); if (over) save(j.name + "-over", over); fs.writeFileSync(`${out}/${j.name}.json`, JSON.stringify(rest)); console.log(j.name, ((Date.now() - t0) / 1000).toFixed(1) + " s", JSON.stringify(rest)); }
  catch (e) { console.log(j.name, "FAILED", String(e).slice(0, 500)); }
}
await b.close(); srv.close(); process.exit(0);
