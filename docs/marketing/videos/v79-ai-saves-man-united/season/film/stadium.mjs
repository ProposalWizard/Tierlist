// One browser for all the goals. Opens the shared 3D page (nothing in it changed), draws a frame and reads the picture straight
// off the canvas in the same breath, so there is no second pass through the browser's own painter.
import { createRequire } from "module"; import http from "http"; import fs from "fs"; import path from "path";
const { chromium } = createRequire("/home/user/Tierlist/package.json")("playwright");
const PUB = "/home/user/Tierlist/public", types = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".ktx2": "image/ktx2" };
const lerp = (a, b, k) => a + (b - a) * k, ang = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
/** The track is written at one rate and the cameras may ask for any time, so a frame is blended from its two neighbours */
export function frameAt(track, t) {
  const F = track.frames, dt = F[1].t - F[0].t, f = Math.max(0, Math.min(F.length - 1.0001, t / dt)), i = Math.floor(f), k = f - i, A = F[i], B = F[i + 1] ?? A; if (k < 1e-3) return A;
  const by = Object.fromEntries(B.men.map(m => [m.id, m])), men = A.men.map(a => { const b = by[a.id]; if (!b) return a; const m = { ...a }; for (const q of ["x", "y", "z", "rx", "ry", "rz"]) if (a[q] != null && b[q] != null) m[q] = lerp(a[q], b[q], k); m.facing = ang(a.facing, b.facing, k); if (a.clip === b.clip && b.clipT >= a.clipT && b.clipT - a.clipT < 0.5) m.clipT = lerp(a.clipT, b.clipT, k); if (a.blend && b.blend && a.blend.clip === b.blend.clip) m.blend = { ...a.blend, w: lerp(a.blend.w, b.blend.w, k) }; return m; });
  const ball = {}; for (const q of Object.keys(A.ball)) ball[q] = typeof A.ball[q] === "number" ? lerp(A.ball[q], B.ball[q], k) : A.ball[q]; return { t, men, ball };
}
export async function open(www, w, h) {
  const read = new Set(), server = http.createServer((q, res) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = p.startsWith("/star/") || p.startsWith("/shop/") ? path.join(PUB, p) : path.join(www, p === "/" ? "index.html" : p); fs.stat(f, (e, s) => { if (e || !s.isFile()) { res.writeHead(404); return res.end(); } if (f.startsWith(PUB)) read.add(p); res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "content-length": s.size, "cache-control": "no-store" }); fs.createReadStream(f).pipe(res); }); });
  await new Promise(r => server.listen(0, r)); const port = server.address().port, browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  return {
    /** every model and picture of the game the page has asked for since the last goal was loaded (late/ is lists of the game itself, nothing that is seen here) */
    read: () => [...read].filter(p => !p.startsWith("/star/late/")).sort(),
    async load(track, frames, { tier = "high", settle = 3500, log = console.log } = {}) {
      read.clear();
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await ctx.addInitScript(() => { localStorage.setItem("star-look-3d-camera", "new"); }); const page = await ctx.newPage(); page.on("pageerror", e => log("page error", String(e).slice(0, 300)));
      await page.goto(`http://localhost:${port}/index.html?gov=0&tod=night`); await page.evaluate(t => { window.__track = t; }, { ...track, tier, fps: 30, frames }); const info = await page.evaluate(() => window.__moves.boot()); if (info.missing.length) log("moves the body does not have:", info.missing.join(", ")); await page.waitForTimeout(settle);
      // several frames in one call: on a busy machine most of a frame's time is waiting for a turn, and each call is a turn
      const shots = (list, q = 0.93) => page.evaluate(async ([list, q]) => { const c = () => [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0], out = []; for (const i of list) { const p = window.__moves.frame(i), u = c().toDataURL("image/jpeg", q); await p; out.push(u.slice(u.indexOf(",") + 1)); } return out; }, [list, q]).then(a => a.map(s => Buffer.from(s, "base64")));
      return { shots, shot: async (i, q) => (await shots([i], q))[0], raw: page, close: () => ctx.close() };
    },
    async close() { await browser.close(); server.close(); },
  };
}
