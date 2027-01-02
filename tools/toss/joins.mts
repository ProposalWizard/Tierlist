/**
 * THE WAY FROM ONE WORLD INTO THE NEXT, as strips of pictures: kicks the last level of a world, then films what follows
 * until you can pull back again in the new one. Somebody has to look at them.
 *   npx tsx tools/toss/joins.mts --url=http://localhost:3111/ --out=<folder> g14 p14 s12
 *   ... --slow     the next world's files come slowly     --fail    they never come: it must end up on the map, still working
 *   ... --skip     a tap while it is flying               --calm    reduced motion
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { unpull } from "../../lib/toss/aim";
import { leg, legFrom, legsOf } from "../../lib/toss/legs";
import { play } from "../../lib/toss/play";
import { STEP, type Sim } from "../../lib/toss/sim";
import type { Kick, Level } from "../../lib/toss/types";
import { after, LEVELS, worldOf } from "../../lib/toss/worlds";
const arg = (n: string, d = "") => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, has = (n: string) => process.argv.includes(`--${n}`), ids = process.argv.slice(2).filter((a) => !a.startsWith("--")), url = arg("url", "http://localhost:3111/"), out = arg("out", "."), H = 844, W = 390;
const wins = JSON.parse(readFileSync(new URL("./wins.json", import.meta.url), "utf8")) as Record<string, ({ kick: Kick; wait: number } | null)[]>; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); let bad = 0;
for (const id of ids) {
  const cx = await browser.newContext({ viewport: { width: W, height: H }, reducedMotion: has("calm") ? "reduce" : "no-preference" }), page = await cx.newPage(), errs: string[] = [], first = LEVELS.find((l) => l.id === id)!, tag = `${id}${["slow", "fail", "skip", "calm"].filter(has).map((x) => `-${x}`).join("")}`; let shut = false;
  page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); });
  await page.addInitScript(() => { (window as unknown as { __TOSS_EVERY: number }).__TOSS_EVERY = 1; });
  await page.route(/mind-the-window\/(?!sound|balls)/, async (r) => { if (shut && has("fail")) return r.abort(); if (shut && has("slow")) await new Promise((ok) => setTimeout(ok, 2500)); return r.continue(); });
  await page.goto(`${url}?gov=0&film&level=${id}`); await page.waitForSelector('.mw-over[data-at="play"]', { timeout: 120000 }); shut = true;
  const step = (s: number) => page.evaluate((ms) => { const f = (window as unknown as { __frameStep(ms: number, blind: boolean): void }).__frameStep; for (let t = ms; t > 0; t -= 1000 / 60) f(1000 / 60, t > 1000 / 60); }, s * 1000), at = () => page.evaluate(() => ({ ...(document.querySelector(".mw-over") as HTMLElement).dataset }) as Record<string, string>);
  let was: Sim | undefined, n = 0; const shot = async (what: string) => page.screenshot({ path: `${out}/${tag}_${String(n++).padStart(2, "0")}_${what}.png` });
  for (let k = 0; k < legsOf(first); k++) {
    const g: Level = k ? legFrom(first, k, was!) : leg(first, 0), w = wins[g.id][3] ?? wins[g.id][0]!, { dx, dy } = unpull(g, w.kick), x = W / 2 + 30, y = H * 0.66; was = play(g, w.kick, w.wait, undefined, true).sim;
    await page.mouse.move(x, y); await page.mouse.down(); for (let q = 1; q <= 6; q++) await page.mouse.move(x + (dx * H * q) / 6, y + (dy * H * q) / 6); await step(w.wait ? ((k ? Math.max(0.5, w.wait - Math.min(first.then![k - 1].secs ?? 1.5, w.wait * STEP + 0.01) / STEP) : w.wait) - 0.5) * STEP : 0.25); await page.mouse.up(); for (let t = 0; t < 26; t += 0.25) { await step(0.25); if (t % 1 === 0.5) await shot(`fly${k + 1}`); const d = await at(); if (d.join || d.at !== "play" || Number(d.leg) > k) break; } if (k + 1 < legsOf(first)) for (let t = 0; t < 12; t += 0.25) { await step(0.25); if (!(await at()).flying) break; }
  }
  const t0 = Date.now(); let end = "", done = 0; for (let t = 0; t < 60; t += 0.3) {
    const d = await at(); if (d.cover !== "on" || n % 3 === 0) await shot(d.cover === "on" ? "cover" : d.join ? "out" : "in"); if (has("skip") && t > 0.8 && !done) { done = 1; await page.mouse.click(W / 2, H / 2); }
    if (d.at === "play" && !d.gone && !d.flying && Number(d.level) - 1 !== LEVELS.indexOf(first)) { end = `ready in ${LEVELS[Number(d.level) - 1].id}`; break; } if (d.place === "gate") { for (let j = 0; j < 4; j++) { await step(1.1); await shot("ring"); } end = "the end"; break; } if (d.at === "end") { await page.waitForTimeout(1500); await step(2.2); end = "the end"; break; } if (["map", "broken", "unlock", "title"].includes(d.at)) { end = d.at; break; } if (d.cover === "on") await page.waitForTimeout(300); else await step(0.3);
  }
  await page.waitForTimeout(700); await step(0.6); await shot("end"); const real = errs.filter((e) => !(has("fail") && /Failed to load|fetch|ERR_FAILED|did not/i.test(e))), ok = after(worldOf(first)) < 0 ? end === "the end" : has("fail") ? end === "map" : end.startsWith("ready"); if (!ok || real.length) bad++;
  console.log(`${tag}: ${ok ? "ok" : "WRONG"}, ends ${end || "nowhere"} after ${((Date.now() - t0) / 1000).toFixed(0)}s of this computer, ${n} pictures ${real.slice(0, 3).join(" | ")}`); await cx.close();
}
await browser.close(); process.exit(bad ? 1 : 0);
