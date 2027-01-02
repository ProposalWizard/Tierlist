/** What you see before each kick.  npx tsx tools/toss/ready.mts <folder> p01,t10 [--size=390x844] [--url=…] */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { LEVELS } from "../../lib/toss/worlds";
const [out, ids] = process.argv.slice(2), arg = (n: string, d: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, [W, H] = arg("size", "390x844").split("x").map(Number); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on("pageerror", (e) => console.log("ERROR", e.message)); await p.addInitScript(() => { (window as unknown as { __TOSS_EVERY: number }).__TOSS_EVERY = 1; });
for (const id of ids.split(",")) { const i = LEVELS.findIndex((l) => l.id === id || l.set === id), l = LEVELS[i]; await p.goto(`${arg("url", "http://localhost:3205/index.html")}?gov=0&film&level=${i + 1}`); await p.waitForSelector('.mw-over[data-at="play"]', { timeout: 60000 });
  await p.evaluate((ms) => { const f = (window as unknown as { __frameStep(ms: number, blind: boolean): void }).__frameStep; for (let t = ms; t > 0; t -= 1000 / 60) f(Math.min(t, 1000 / 60), t > 1000 / 60); }, ((l.opens?.secs ?? 0) + 1.2) * 1000); await p.screenshot({ path: `${out}/${l.id}-${W}.png` }); }
await b.close();
