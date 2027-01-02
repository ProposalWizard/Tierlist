/** What every level costs: how many things are drawn, and how long the computer works on each frame of the robot's kick (no drawing counted).  npx tsx tools/toss/lag.mts [levels or places] */
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { unpull } from "../../lib/toss/aim";
import { leg } from "../../lib/toss/legs";
import { LEVELS } from "../../lib/toss/worlds";
const want = process.argv.slice(2).filter((x) => !x.startsWith("--")), W = 390, H = 844, wins = JSON.parse(readFileSync(new URL("./wins.json", import.meta.url), "utf8"));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: W, height: H } }); await p.addInitScript(() => { (window as unknown as { __TOSS_EVERY: number }).__TOSS_EVERY = 1; });
const run = (s: number) => p.evaluate((n) => { const f = (window as never as { __frameStep(ms: number, blind: boolean): void }).__frameStep, o: number[] = []; for (let i = 0; i < n; i++) { const a = performance.now(); f(1000 / 60, i < n - 1); if (i < n - 1) o.push(performance.now() - a); } return o; }, Math.round(s * 60));
for (const l of LEVELS.filter((l) => !want.length || want.includes(l.id) || want.includes(l.set))) { await p.goto(`http://localhost:3205/index.html?gov=0&film&level=${LEVELS.indexOf(l) + 1}`); await p.waitForSelector('.mw-over[data-at="play"]', { timeout: 60000 }); await run((l.opens?.secs ?? 0) + 1);
  const k = wins[l.id]?.find(Boolean)?.kick; if (!k) continue; const { dx, dy } = unpull(leg(l, 0), k), x = W / 2 + 30, y = H * 0.66; await p.mouse.move(x, y); await p.mouse.down(); for (let q = 1; q <= 5; q++) await p.mouse.move(x + (dx * H * q) / 5, y + (dy * H * q) / 5); await run(0.2); await p.mouse.up(); const t = (await run(4)).sort((a, c) => a - c);
  const i = await p.evaluate(() => { const s = (window as never as { __toss: { stage: { gl: { info: { render: { calls: number; triangles: number }; memory: { textures: number; geometries: number }; programs: unknown[] } } } } }).__toss.stage.gl.info; return { c: s.render.calls, t: s.render.triangles, x: s.memory.textures, g: s.memory.geometries, p: s.programs.length }; });
  console.log(`${l.id}  things ${i.c}  triangles ${(i.t / 1000).toFixed(0)}k  pictures ${i.x}  work: usual ${t[t.length >> 1].toFixed(1)} ms, slow 1 in 20 ${t[Math.floor(t.length * 0.95)].toFixed(1)}, worst ${t[t.length - 1].toFixed(1)}`); }
await b.close();
