/**
 * What makes a phone slow, measured per world. Needs the page served (README).
 *   npx tsx tools/toss/slow.mts --url=http://localhost:3471/index.html [--out=before.json] [--size=390x844 --dpr=2.6] [worlds]
 * For every level: things drawn and triangles (the picture and the live shadow), and the pixels. For the heaviest level of each
 * world: how long the game itself works on a frame with the processor slowed 1, 4 and 6 times, and how long the whole picture
 * takes to draw with no graphics chip at all (only good for comparing before with after).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { LEVELS, WORLDS } from "../../lib/toss/worlds";
const opt = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, want = process.argv.slice(2).filter((a) => !a.startsWith("--")), [W, H] = opt("size", "390x844").split("x").map(Number), url = opt("url", "http://localhost:3471/index.html");
const wins = JSON.parse(readFileSync(new URL("./wins.json", import.meta.url), "utf8"));
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--js-flags=--expose-gc"] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(opt("dpr", "2.6")), hasTouch: true, isMobile: W < 700, ...(W < 700 ? { userAgent: "Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36" } : {}) }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
await p.addInitScript(() => { const g = window as unknown as { __TOSS_EVERY: number; __name: unknown }; g.__TOSS_EVERY = 1; g.__name = (f: unknown) => f; localStorage.setItem("kib-gov-place-v1", "{}"); });
interface G { __frameStep(ms: number, blind?: boolean): void; __toss: { snap: { at: string; i: number; place?: string | null }; W: number; H: number; open(i: number): void; down(id: number, x: number, y: number): void; move(id: number, x: number, y: number): void; up(id: number, x: number, y: number): void; shoot(k: unknown): void; stage: { art: { id: string }; tier: number; stale: boolean; setTier(t: number): void; gl: { getContext(): WebGL2RenderingContext; info: { render: { calls: number; triangles: number } } } } } }
await p.goto(`${url}?gov=0&film&level=1${W < 700 ? "&phone" : ""}`); await p.waitForSelector('.mw-over[data-at="play"]', { timeout: 90000 }); const rows: Record<string, unknown>[] = [];
for (const w of WORLDS.filter((x) => x.levels.length && (!want.length || want.includes(x.id)))) {
  let worst = { i: -1, tri: 0 }, sum = { calls: 0, tri: 0 }, top = { calls: 0, tri: 0 };
  for (const l of w.levels) { const i = LEVELS.indexOf(l); await p.evaluate((n) => (window as unknown as G).__toss.open(n), i); await p.waitForFunction((n) => { const t = (window as unknown as G).__toss; return t.snap.at === "play" && t.snap.i === n; }, i, { timeout: 90000 }); const o = await p.evaluate(() => { const g = window as unknown as G; for (let k = 0; k < 20; k++) g.__frameStep(16, true); g.__toss.stage.stale = true; g.__frameStep(16); const r = g.__toss.stage.gl.info.render; return { calls: r.calls, tri: r.triangles }; }); sum.calls += o.calls; sum.tri += o.tri; top = { calls: Math.max(top.calls, o.calls), tri: Math.max(top.tri, o.tri) }; if (o.tri > worst.tri && !l.dash) worst = { i, tri: o.tri }; }
  await p.evaluate((n) => (window as unknown as G).__toss.open(n), worst.i); await p.waitForTimeout(300);
  const mem = await p.evaluate(() => { const g = (window as unknown as G).__toss.stage as unknown as { scene: { traverse(f: (o: unknown) => void): void }; post: unknown; pics: { image?: { width: number; height: number }; generateMipmaps: boolean; format: number }[]; gl: { domElement: HTMLCanvasElement } }; let px = 0; for (const t of g.pics) if (t.image) px += t.image.width * t.image.height * (t.format === 1028 ? 1 : 4) * (t.generateMipmaps ? 1.33 : 1); const c = g.gl.domElement; return { pictures: +(px / 1e6).toFixed(0), screen: `${c.width}x${c.height}` }; });
  const work: Record<string, number> = {}; for (const rate of [1, 4, 6]) { await cdp.send("Emulation.setCPUThrottlingRate", { rate }); const t = await p.evaluate((kick) => {
      // everything the processor does for a frame: the game, the grass, the mirror, and telling the graphics chip what to draw (the chip itself does nothing here)
      const g = window as unknown as G, T = g.__toss, gl = T.stage.gl.getContext() as unknown as Record<string, unknown>, mid = (a: number[], q: number) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * q)]; for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) gl[k] = () => undefined;
      const time = (n: number, f?: (k: number) => void) => { const o: number[] = []; for (let k = 0; k < n; k++) { const a = performance.now(); f?.(k); g.__frameStep(16); o.push(performance.now() - a); } return o; };
      T.open(T.snap.i); time(8); const rest = time(40), X = T.W / 2 + 20, Y = T.H * 0.64; T.down(9, X, Y); const drag = time(40, (k) => T.move(9, X + Math.sin(k * 0.3) * 20, Y + 20 + k * 2)); T.up(9, X + 30, Y); T.shoot(kick); const fly = time(110);
      for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) delete gl[k]; return { rest: mid(rest, 0.5), drag: mid(drag, 0.5), fly: mid(fly, 0.5), "fly slow": mid(fly, 0.95), "fly worst": mid(fly, 1) };
    }, wins[LEVELS[worst.i].id]?.find(Boolean)?.kick ?? { power: 0.6, yaw: 0, sx: 0, sy: 0 }); for (const [k, v] of Object.entries(t)) work[`${k} x${rate}`] = +v.toFixed(1); }
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const draw = await p.evaluate(() => { const g = window as unknown as G, gl = g.__toss.stage.gl.getContext(), px = new Uint8Array(4), o: number[] = []; for (let k = 0; k < 5; k++) { const a = performance.now(); g.__frameStep(16); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); o.push(performance.now() - a); } return o.sort((a, c) => a - c)[2]; });
  const n = w.levels.length, row = { world: w.id, heaviest: LEVELS[worst.i].id, things: Math.round(sum.calls / n), "things most": top.calls, "triangles k": Math.round(sum.tri / n / 1000), "most k": Math.round(top.tri / 1000), "pictures MB": mem.pictures, screen: mem.screen, ...work, "draw, no chip": Math.round(draw) }; rows.push(row); console.log(JSON.stringify(row));
}
const out = opt("out", ""); if (out) writeFileSync(out, JSON.stringify(rows, null, 1)); await b.close();
