// PEOPLE PORT STILLS: the same 22-man moment from the UCL video's moves page (match3d/moves/page/entry.ts, the
// game's play3d scene in look H), filmed as one wide shot and four head-and-shoulders close-ups.
//
//   node tools/people-port/stills.mjs <before|after> <outDir> [track.json] [t]
//
// "before": the looks as match3d/moves/lib.mjs lookFor made them before the port (six heads, the id trick).
// "after":  each man carries his raw likeness ({ skinTone, hairColour, hairStyle, facialHair }) and the page
//           resolves it with lib/star/people/likeness.ts (the game's own shared code).
// It bundles the page into its own folder (.recordings/people-port/www-<mode>), so the video's own page is untouched.
// Images go to <outDir> (git-ignored .recordings/); never commit them.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const require = createRequire("/home/user/Tierlist/package.json");
const { chromium } = require("playwright");

const ROOT = "/home/user/Tierlist";
const MOVES = `${ROOT}/docs/marketing/videos/ucl-imperialism/match3d/moves`;
const [mode = "after", out = `${ROOT}/.recordings/people-port/${mode}`, trackFile = `${ROOT}/.recordings/ucl-imperialism/moves-cache/tracks/finesse.json`, tArg] = process.argv.slice(2);
const WWW = `${ROOT}/.recordings/people-port/www-${mode}`;
fs.mkdirSync(WWW, { recursive: true });
fs.mkdirSync(out, { recursive: true });
if (!process.env.NOBUILD) {
  execFileSync("npx", ["--yes", "esbuild@0.23", `${MOVES}/page/entry.ts`, "--bundle", "--format=iife", "--target=es2020", "--minify",
    `--outfile=${WWW}/moves.js`, "--define:process.env.NODE_ENV=\"production\"", "--log-level=warning", `--alias:@=${ROOT}`], { stdio: "inherit", cwd: ROOT });
  fs.writeFileSync(`${WWW}/index.html`, `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#000}#stage{position:fixed;inset:0}</style></head><body><div id="stage"></div><script src="moves.js"></script></body></html>\n`);
}

// ── the cast: four test men, then the rest of the 22 from the likeness builder's own judgments (data, not code) ──
const TEST = [
  { skinTone: "dark", hairColour: "black", hairStyle: "bald", facialHair: "beard" },
  { skinTone: "brown", hairColour: "black", hairStyle: "afro", facialHair: "none" },
  { skinTone: "fair", hairColour: "lightBrown", hairStyle: "long", facialHair: "stubble" },
  { skinTone: "deep", hairColour: "black", hairStyle: "twists-or-dreads", facialHair: "beard" },
];
const LET = { P: "porcelain", F: "fair", L: "light", T: "tan", O: "olive", B: "brown", D: "deep", K: "dark" };
const HC = { bk: "black", db: "darkBrown", br: "brown", lb: "lightBrown", bl: "blond", gi: "ginger", gr: "grey" };
const FH = { n: "none", s: "stubble", b: "beard", m: "moustache", g: "goatee" };
const judged = fs.readFileSync(`${ROOT}/docs/marketing/videos/ucl-imperialism/likeness/judgments.txt`, "utf8").split("\n")
  .filter((l) => l && !l.startsWith("#")).map((l) => l.trim().split(/\s+/))
  .map(([, , s, h, st, f]) => ({ skinTone: LET[s], hairColour: h.startsWith("dy-") ? h.slice(3) : HC[h] ?? h, hairStyle: st, facialHair: FH[f] ?? f }));

// the look the video's lib.mjs made before the port (its lookFor, copied as it was on 17 Dec 2026)
const { idForHead, SKIN, HAIR } = await import(`${MOVES}/lib.mjs`);
function oldLook(lk) {
  const skin = SKIN[lk.skinTone] ?? SKIN.tan;
  const hc = String(lk.hairColour).toLowerCase();
  const hair = HAIR[hc] ?? (hc === "darkbrown" ? HAIR.dark : hc === "lightbrown" ? HAIR.brown : hc === "blonde" ? HAIR.blond : HAIR.black);
  const style = String(lk.hairStyle).toLowerCase(), beard = String(lk.facialHair).toLowerCase();
  let head = /curl|afro|coil|twist|dread/.test(style) ? "h1" : /bald|shav|buzz/.test(style) ? "h3" : /bun|long|ponytail|man.?bun/.test(style) ? "h4"
    : /fringe|mop|bowl/.test(style) ? "h5" : /quiff|slick|pomp|swept/.test(style) ? "h2" : /beard/.test(beard) ? "h6" : "h2";
  const hairCut = {};
  if (/bald|shav/.test(style)) hairCut.scalp = 1;
  if ((head === "h3" || head === "h6") && /none|clean/.test(beard)) hairCut.beard = 1;
  if (/stubble/.test(beard)) hairCut.stubble = 1;
  if (/beard/.test(beard) && !["h3", "h6"].includes(head) && /short|crop|fade/.test(style)) head = "h6";
  return { skin, hair, head, hairCut: Object.keys(hairCut).length ? hairCut : null };
}

const track = JSON.parse(fs.readFileSync(trackFile, "utf8"));
if (track.extraClipsFile) track.extraClips = "/extra/clips.glb";
const t = tArg != null ? +tArg : track.frames[Math.floor(track.frames.length * 0.32)].t;
const fr = track.frames.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
// the four test men: the outfield men nearest the ball, on both sides
const ball = fr.ball;
const near = fr.men.filter((s) => s.team !== "ref" && s.role !== "keeper").sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y)).slice(0, 4).map((s) => s.id);
let k = 0;
for (const m of track.men) {
  if (m.team === "ref") continue;
  const ti = near.indexOf(m.id);
  const lk = ti >= 0 ? TEST[ti] : judged[(k++ * 7) % judged.length];
  if (mode === "before") { const o = oldLook(lk); m.pid = idForHead(m.pid.split("~")[0], o.head); m.look = o; }
  else m.look = { ...m.look, likeness: lk };
}
// cameras (three coords: X = x − 34, Y up, Z = y): a wide broadcast view, then each test man from 2 m in front
const P3 = (x, y, z) => [x - 34, z, y];
const shots = [{ name: "wide", cam3: { pos: P3(ball.x - 30, ball.y + 6, 15), at: P3(ball.x, ball.y - 2, 0), fov: 34 } }];
near.forEach((id, i) => {
  const s = fr.men.find((q) => q.id === id);
  const x = s.rx ?? s.x, y = s.ry ?? s.y;
  const dx = Math.cos(s.facing + 0.35), dy = Math.sin(s.facing + 0.35);
  shots.push({ name: `close${i + 1}`, cam3: { pos: P3(x + dx * 2.1, y + dy * 2.1, 1.72), at: P3(x, y, 1.55), fov: 24 } });
});
track.frames = shots.map((s) => ({ ...fr, cam3: s.cam3, label: s.name }));
track.fps = 15;
track.tier = "high";

const types = { ".html": "text/html", ".js": "text/javascript", ".glb": "model/gltf-binary", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".ktx2": "image/ktx2", ".hdr": "application/octet-stream", ".wasm": "application/wasm" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const f = p === "/extra/clips.glb" ? track.extraClipsFile : p.startsWith("/star/") || p.startsWith("/shop/") ? path.join(ROOT, "public", p) : path.join(WWW, p === "/" ? "index.html" : p);
  fs.stat(f ?? "", (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "content-length": st.size });
    fs.createReadStream(f).pipe(res);
  });
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 300)));
page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); else if (/\[hair\]/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto(`http://localhost:${server.address().port}/index.html?gov=0&tod=night`);
await page.evaluate((tr) => { window.__track = tr; }, track);
await page.evaluate(() => window.__moves.boot());
await page.waitForTimeout(5000);
for (let i = 0; i < shots.length; i++) {
  await page.evaluate((i) => window.__moves.frame(i), i);
  await page.waitForTimeout(i === 0 ? 1500 : 300);
  await page.evaluate((i) => window.__moves.frame(i), i);
  await page.screenshot({ path: `${out}/${shots[i].name}.jpg`, type: "jpeg", quality: 92 });
}
fs.writeFileSync(`${out}/cast.json`, JSON.stringify({ mode, t: fr.t, test: near.map((id, i) => ({ id, likeness: TEST[i], look: track.men.find((m) => m.id === id).look })), errors: errs }, null, 1));
console.log(mode, "t", fr.t, "test men", near.join(","), "errors", errs.length ? errs.join(" | ") : "none");
await browser.close();
server.close();
// one sheet: the four close-ups 2 x 2
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...[1, 2, 3, 4].flatMap((i) => ["-i", `${out}/close${i}.jpg`]),
  "-filter_complex", "[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack", `${out}/closeups.jpg`]);
