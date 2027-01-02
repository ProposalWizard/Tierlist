/**
 * One kick as a strip of pictures: the opening, the pull, and the ball every so often until it is over.
 *   npx tsx tools/toss/strip.mts t10 <folder> [--size=390x844] [--every=0.5] [--star=3 (the kick that won that star)] [--url=…]
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { unpull } from "../../lib/toss/aim";
import { leg } from "../../lib/toss/legs";
import { LEVELS } from "../../lib/toss/worlds";
const [id, out] = process.argv.slice(2), arg = (n: string, d: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, [W, H] = arg("size", "390x844").split("x").map(Number), every = Number(arg("every", "0.5")), i = LEVELS.findIndex((l) => l.id === id), l = LEVELS[i], k = JSON.parse(readFileSync(new URL("./wins.json", import.meta.url), "utf8"))[id].slice(Number(arg("star", "1")) - 1).find(Boolean).kick; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on("pageerror", (e) => console.log("ERROR", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("ERROR", m.text().slice(0, 300)); });
await p.addInitScript(() => { (window as unknown as { __TOSS_EVERY: number }).__TOSS_EVERY = 1; }); await p.goto(`${arg("url", "http://localhost:3205/index.html")}?gov=0&film&level=${i + 1}`); await p.waitForSelector('.mw-over[data-at="play"]', { timeout: 60000 });
const time = (s: number) => p.evaluate((ms) => { const f = (window as unknown as { __frameStep(ms: number, blind: boolean): void }).__frameStep; for (let t = ms; t > 0; t -= 1000 / 60) f(Math.min(t, 1000 / 60), t > 1000 / 60); }, s * 1000); let n = 0; const pic = (w: string) => p.screenshot({ path: `${out}/${id}-${String(n++).padStart(2, "0")}-${w}.png` });
if (l.opens) { await time(0.3); await pic("open"); await time(l.opens.secs * 0.5); await pic("open"); await time(l.opens.secs * 0.5 + 0.6); } else await time(1); await pic("ready");
const { dx, dy } = unpull(leg(l, 0), k), x = W / 2 + 30, y = H * 0.66; await p.mouse.move(x, y); await p.mouse.down(); for (let q = 1; q <= 6; q++) await p.mouse.move(x + (dx * H * q) / 6, y + (dy * H * q) / 6); await time(0.25); await pic("pull"); await p.mouse.up();
for (let t = 0; t < 9; t += every) { await time(every); await pic("fly"); } await b.close();
