// The players in the opening: the game's own 3D men (match3d/moves page: real kit, likeness, name on the back), cut
// out on a clear background so they can stand on the island. Names and clubs come from the opening (opening.mjs / the
// war's config), never from a war result, so this has no spoiler and one set serves every seed.
//   node stars.mjs [--force]     -> <out>/stars/<club-name>/f00.webp ... (about 1 MB a man) + sheet.jpg
import fs from "fs"; import path from "path"; import http from "http"; import { createRequire } from "module"; import { execFileSync } from "child_process";
const require = createRequire("/home/user/Tierlist/package.json");
const here = path.dirname(new URL(import.meta.url).pathname), REC = "/home/user/Tierlist/.recordings";
const CFG = process.env.IMP_CFG ? (await import(process.env.IMP_CFG)).default : {};
if (CFG.dataDir) process.env.IMP_DATA = CFG.dataDir;
const { lookFor, idForHead } = await import("../match3d/moves/lib.mjs");
const { theOpening, starsOf, starId } = await import("./opening.mjs");
const WWW = process.env.IMP_WWW || CFG.movesWww || path.join(REC, "ucl-imperialism/moves-www"), PUB = "/home/user/Tierlist/public";
const DIR = path.join(CFG.stars || path.join(REC, "ucl-imperialism/video"), "stars");
const stars = starsOf(theOpening());
const REAL = JSON.parse(fs.readFileSync(path.join(here, "kits-real.json"), "utf8")), RED = { Liverpool: ["#C8102E", "#F2F4F7"], "Man United": ["#DA291C", "#F2F4F7"] };   // the same two gaps batch3d.mjs fills
const kitOf = k => { if (CFG.kits) return CFG.kits[k].home; const r = REAL[k]?.home || {}, shirt = r.shirtHex || RED[k][0], trim = r.trimHex || RED[k][1], w = (r.pattern || "").toLowerCase();
  return { shirt, trim, shorts: k === "Man United" ? "#f2f4f7" : shirt, socks: shirt, pattern: /stripes/.test(w) ? { kind: "stripes", colour: trim } : /stripe/.test(w) ? { kind: "band", colour: trim } : null }; };
const FPS = 15, NF = 36, CLIP = process.env.STAR_CLIP || "idle", W = 560, H = 1000, TURN = +(process.env.STAR_TURN || 0.62);
const only = process.argv.find(a => a.startsWith("--only="))?.slice(7);
const todo = stars.filter(s => (process.argv.includes("--force") || !fs.existsSync(path.join(DIR, starId(s.club, s.name), `f${String(NF - 1).padStart(2, "0")}.webp`))) && (!only || starId(s.club, s.name).includes(only)));
if (!todo.length) { console.log("stars: all", stars.length, "on disk"); process.exit(0); }
const types = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".ktx2": "image/ktx2" };
const server = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = p.startsWith("/star/") || p.startsWith("/shop/") ? path.join(PUB, p) : path.join(WWW, p === "/" ? "index.html" : p);
  fs.stat(f, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "content-length": st.size }); fs.createReadStream(f).pipe(r); }); });
await new Promise(r => server.listen(0, r));
const { chromium } = require("playwright");
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
page.on("pageerror", e => console.log("pageerror", String(e).slice(0, 300)));
await page.goto(`http://localhost:${server.address().port}/index.html?gov=0&tod=day`);
// one line of men 6 m apart on an empty pitch; the camera visits each in turn. A man on the left of the screen looks right, and the other way round
const men = todo.map((s, i) => { const look = lookFor(s.club, s.name); return { id: `m${i}`, pid: idForHead(`m${i}`, look.head), team: i ? "def" : "att", role: "", name: s.name, club: s.club, kit: kitOf(s.club), look }; });
const frames = [];
men.forEach((m, i) => { for (let f = 0; f < NF; f++) { const t = f / FPS, x = 10 + i * 6;
  frames.push({ t, men: men.map((k, j) => ({ id: k.id, x: 10 + j * 6, y: 50, z: 0, facing: -Math.PI / 2 + (todo[j].side ? TURN : -TURN), clip: CLIP, clipT: t + (j % 3) * 0.4 })), ball: { x: 60, y: 90, z: 0.11, vx: 0, vy: 0, vz: 0 },
    cam3: { pos: [x - 34, 1.25, 50 - 7.2], at: [x - 34, 0.98, 50], fov: 18, who: men.map(k => k.id) } }); } });
const track = { id: "stars", fps: FPS, tod: "day", tier: "high", men, kits: { att: men[0].kit, def: men[0].kit }, shirtNames: false, nameTag: false, ballGlow: false, frames };
await page.evaluate(t => { window.__track = t; }, track);
console.log("missing clips:", (await page.evaluate(() => window.__moves.boot())).missing.join(",") || "none"); await page.waitForTimeout(4000);
// everything that is not one of these men goes; the background turns pure green, then is keyed out
await page.evaluate(() => { const s = window.__movesScene.built, keep = new Set(s.bodies.map(b => b.p.root));
  const has = o => { if (keep.has(o)) return true; return o.children.some(has); };
  const walk = o => { for (const c of o.children) { if (keep.has(c) || c.isLight || c.isCamera) continue; if (has(c)) walk(c); else { let light = false; c.traverse(x => { if (x.isLight) light = true; }); if (light) c.traverse(x => { if (x.isMesh || x.isSprite || x.isPoints) x.visible = false; }); else c.visible = false; } } };
  window.__clear = () => { walk(s.scene); s.scene.background = new s.THREE.Color(0, 1, 0); s.scene.fog = null; }; window.__clear(); });
const tmp = path.join(DIR, "_tmp"); fs.mkdirSync(tmp, { recursive: true });
for (let i = 0; i < todo.length; i++) { const id = starId(todo[i].club, todo[i].name), d = path.join(DIR, id); fs.mkdirSync(d, { recursive: true });
  for (let f = 0; f < (process.env.STAR_PROBE ? 1 : NF); f++) { await page.evaluate(n => { window.__clear(); return window.__moves.frame(n); }, i * NF + f); await page.screenshot({ path: path.join(tmp, `f${String(f).padStart(2, "0")}.png`), timeout: 240000 }); }
  if (process.env.STAR_PROBE) { fs.renameSync(path.join(tmp, "f00.png"), path.join(DIR, `probe-${id}.png`)); fs.rmdirSync(d); continue; }
  execFileSync("python3", [path.join(here, "stars_key.py"), tmp, d]); console.log(id); }
fs.rmSync(tmp, { recursive: true, force: true });
await browser.close(); server.close();
