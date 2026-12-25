// Film a moment track (generate.mts) on the moves page (page/entry.ts, bundled by build-page.mjs), frame by frame,
// in software GL. Serves the page and the game's public/ files itself (no other server needed).
//
//   node film-moves.mjs <track.json> <out-dir> [--w=960 --h=540] [--from=0 --to=N] [--every=1] [--tier=high]
//   node film-moves.mjs --measure <clipdb.json> [--extra=<clips.glb>]   every clip's joints on one body (clipdb)
// A frame already on disk is skipped, so re-runs resume. Frames: <out-dir>/f0000.jpg ...
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const require = createRequire("/home/user/Tierlist/package.json");
const { chromium } = require("playwright");
// --www=<dir>: another war's own copy of the moves page (PL Past & Present builds its own, so two renders never share one)
const WWW = (process.argv.find((x) => x.startsWith("--www=")) || "").slice(6) || "/home/user/Tierlist/.recordings/ucl-imperialism/moves-www";
const PUB = "/home/user/Tierlist/public";
const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const measure = process.argv.includes("--measure");

const types = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg" };
const extraFiles = {};
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const f = extraFiles[p] ?? (p.startsWith("/star/") || p.startsWith("/shop/") ? path.join(PUB, p) : path.join(WWW, p === "/" ? "index.html" : p));
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "content-length": st.size, "cache-control": "no-store" });
    fs.createReadStream(f).pipe(res);
  });
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const extra = flag("extra", "");
if (extra) extraFiles["/extra/clips.glb"] = extra;

const T0 = Date.now();
const W = +flag("w", "960"), H = +flag("h", "540");
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { localStorage.setItem("star-look-3d-camera", "new"); });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror", String(e).slice(0, 300)));
page.on("console", (m) => { if (m.type() === "error") console.log("console", m.text().slice(0, 200)); });
await page.goto(`http://localhost:${port}/index.html?gov=0&tod=night`);

if (measure) {
  const db = await page.evaluate((u) => window.__moves.measure(u), extra ? "/extra/clips.glb" : undefined);
  fs.writeFileSync(args[0], JSON.stringify(db));
  console.log("clips", Object.keys(db.clips).length, "bones", db.bones.join(","), `${((Date.now() - T0) / 1000).toFixed(0)} s`);
  await browser.close(); server.close(); process.exit(0);
}

const [trackFile, out] = args;
const track = JSON.parse(fs.readFileSync(trackFile, "utf8"));
if (track.extraClipsFile) { extraFiles["/extra/clips.glb"] = track.extraClipsFile; track.extraClips = "/extra/clips.glb"; }
track.tier = flag("tier", track.tier ?? "high");
fs.mkdirSync(out, { recursive: true });
// The cameras: the director's shot list (../director.mjs, another builder's) when it is there, else the page's plain
// default view. The director can ask for any time (slow-motion replays), so track frames are blended between the two
// nearest. --segs=live,replay1 picks segments; --fps sets the film rate.
const FPS = +flag("fps", "15");
let film = null;
if (flag("cam", "") !== "top") try { const D = await import("../director.mjs"); film = D.shotsFor(track, { fps: FPS, seed: flag("seed", "moves") }); } catch (e) { console.log("no director, plain camera:", String(e).slice(0, 120)); }
const lerp = (a, b, k) => a + (b - a) * k;
const lerpAng = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
function frameAt(t) {
  const F = track.frames, dt = F[1].t - F[0].t;
  const f = Math.max(0, Math.min(F.length - 1.0001, t / dt)), i = Math.floor(f), k = f - i;
  const A = F[i], B = F[i + 1] ?? A;
  if (k < 1e-3) return A;
  const byB = Object.fromEntries(B.men.map((m) => [m.id, m]));
  const men = A.men.map((a) => {
    const b = byB[a.id]; if (!b) return a;
    const m = { ...a };
    for (const key of ["x", "y", "z", "rx", "ry", "rz"]) if (a[key] != null && b[key] != null) m[key] = lerp(a[key], b[key], k);
    m.facing = lerpAng(a.facing, b.facing, k);
    if (a.clip === b.clip && b.clipT >= a.clipT && b.clipT - a.clipT < 0.5) m.clipT = lerp(a.clipT, b.clipT, k);
    if (a.blend && b.blend && a.blend.clip === b.blend.clip) m.blend = { ...a.blend, w: lerp(a.blend.w, b.blend.w, k) };
    return m;
  });
  const ball = {}; for (const key of Object.keys(A.ball)) ball[key] = typeof A.ball[key] === "number" ? lerp(A.ball[key], B.ball[key], k) : A.ball[key];
  return { t, men, ball };
}
if (flag("cam", "") === "top") film = null;
// the ball's trail on a strike (page draws it, Harry 17 Dec: "subtle glow/trail"): where it was over the last 0.22 s
const trailAt = (t) => { const out = []; for (let k = 1; k <= 9; k++) { const tt = t - k * 0.025; if (tt < 0) break; const b = frameAt(tt).ball; out.push([+b.x.toFixed(3), +b.y.toFixed(3), +b.z.toFixed(3)]); } return out; };
// the FIFA-style name tag (Harry: "toggleable ... over the man on the ball"): on the wider cameras only, the man with
// the ball (or the one nearest a loose ball at his feet), held 0.6 s after he lets it go
const TAG_SHOTS = new Set(["broadcast", "reverse", "spider", "wideWait"]);
const team = Object.fromEntries(track.men.map((m) => [m.id, m.team]));
let lastTag = null, lastTagT = -9;
const tagAt = (f, type) => {
  if (!TAG_SHOTS.has(type) || flag("tag", "1") === "0") return null;
  let who = f.ball.owner && team[f.ball.owner] !== "ref" && team[f.ball.owner] !== "staff" ? f.ball.owner : null;
  if (!who && f.ball.z < 1.2) { let bd = 1.2; for (const m of f.men) { if (team[m.id] === "ref" || team[m.id] === "staff") continue; const d = Math.hypot(m.x - f.ball.x, m.y - f.ball.y); if (d < bd) { bd = d; who = m.id; } } }
  if (who) { lastTag = who; lastTagT = f.t; return who; }
  return f.t - lastTagT < 0.6 && f.t >= lastTagT ? lastTag : null;
};
const want = flag("segs", "all");
const render = [];
if (film) {
  for (const sg of film.segments) {
    if (want !== "all" && !want.split(",").includes(sg.name)) continue;
    for (const fr of sg.frames) { const f = frameAt(fr.t), type = sg.shots[fr.shot]?.type ?? ""; render.push({ ...f, cam3: fr.cam, label: `${sg.name} ${type}`, trail: trailAt(fr.t), tag: tagAt(f, type) }); }
  }
  fs.writeFileSync(`${out}/film.json`, JSON.stringify({ ...film, segments: film.segments.map((s) => ({ ...s, frames: s.frames.length })) }, null, 1));
} else {
  const T = track.frames.at(-1).t;
  const top = flag("cam", "") === "top";
  for (let t = +flag("t0", "0"); t <= +flag("t1", String(T)); t += 1 / FPS) { const f = frameAt(t); render.push({ ...f, label: "plain", ...(top ? { cam3: { pos: [f.ball.x - 34, 14, f.ball.y + 6], at: [f.ball.x - 34, 0, f.ball.y], fov: 40 } } : {}) }); }
}
console.log(`${render.length} frames to film at ${FPS} fps (${film ? film.segments.map((s) => `${s.name} ${s.frames.length}`).join(", ") : "plain"})`);
track.frames = render;
track.fps = FPS;
await page.evaluate((t) => { window.__track = t; }, track);
const info = await page.evaluate(() => window.__moves.boot());
if (info.missing.length) console.log("clips missing on the body (shown as idle):", info.missing.join(", "));
await page.waitForTimeout(+flag("settle", "4000"));
console.log(`ready in ${((Date.now() - T0) / 1000).toFixed(0)} s`);
const A0 = +flag("from", "0"), A1 = Math.min(track.frames.length, +flag("to", String(track.frames.length))), every = +flag("every", "1");
// --slow-every=2: in a replay (slow motion) only every second picture is drawn, and the edit holds each one for two (25 Dec 2026)
const slow = +flag("slow-every", "1"), skipSlow = []; if (slow > 1) { let k = 0, was = ""; track.frames.forEach((f, i) => { const seg = String(f.label ?? "").split(" ")[0]; k = seg === was ? k + 1 : 0; was = seg; skipSlow[i] = seg.startsWith("replay") && k % slow !== 0; }); }
const t1 = Date.now();
let n = 0, last = -1;
const cutBetween = (a, b) => { if (a < 0) return true; for (let k = a + 1; k <= b; k++) { const p = track.frames[k - 1], q = track.frames[k]; if (p.label !== q.label) return true; const u = p.cam3, v = q.cam3; if (u && v && Math.hypot(...[0, 1, 2].map((i) => u.pos[i] - v.pos[i])) > 1.2) return true; } return false; };
for (let i = A0; i < A1; i++) {
  const f = `${out}/f${String(i).padStart(4, "0")}.jpg`;
  if ((i - A0) % every || skipSlow[i] || fs.existsSync(f)) continue;
  // IMP_WARM=1: the very first picture has no shadows yet (30% brighter) and the first one after a camera cut has a dark stand, both for
  // exactly one picture (MEASURED, 25 Dec 2026): that picture is drawn twice and the first one is thrown away
  if (process.env.IMP_WARM === "1" && cutBetween(last, i)) await page.evaluate((i) => window.__moves.frame(i), i);
  last = i;
  await page.evaluate((i) => window.__moves.frame(i), i);
  await page.screenshot({ path: f, type: "jpeg", quality: 90, timeout: 240000 });
  n++;
  if (n % 10 === 0) console.log("wrote", f, `${((Date.now() - t1) / 1000).toFixed(0)} s`);
}
// the lens guard's record (page guard): who was hidden on which frame, goal parts hidden, the largest other body
const gs = await page.evaluate(() => window.__guardStats ?? []);
const seen = new Map(); for (const g of gs) seen.set(g.i, g);
fs.writeFileSync(`${out}/guard.json`, JSON.stringify([...seen.values()]));
console.log(`guard: ${[...seen.values()].filter((g) => g.hidden.length).length} frames hid a body, ${[...seen.values()].filter((g) => g.posts).length} hid goal parts, largest other body ${Math.max(0, ...[...seen.values()].map((g) => g.worst)).toFixed(2)} of the frame`);
console.log(`done ${n} frames in ${((Date.now() - t1) / 1000).toFixed(0)} s (${n ? ((Date.now() - t1) / 1000 / n).toFixed(1) : 0} s/frame, + load ${((t1 - T0) / 1000).toFixed(0)} s)`);
await browser.close();
server.close();
