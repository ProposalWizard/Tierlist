/**
 * THE DRIVER. Opens the real game on a phone-size screen and plays it from the title to the last
 * level, pulling back and letting go like a thumb, until every star of every level is won.
 *
 *   node tools/toss/page.mjs --tools=<esbuild folder> --out=<folder> --serve=3111     (in another window)
 *   npx tsx tools/toss/drive.mts --url=http://localhost:3111/                         all levels, all stars
 *   ... --levels=3,8        only these    ... --stills=<folder>   keep pictures (--dpr=2 for phone sharpness)
 *   ... --real              in real time, one star a level, as a person would (slow without a graphics card)
 *
 * The kicks come from tools/toss/wins.json (the robot wrote them). Time is stepped frame by frame
 * (?film), so a slow computer plays exactly like a fast phone. Any console error fails the run.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { unpull } from "../../lib/toss/aim";
import { STEP } from "../../lib/toss/sim";
import { LEVELS } from "../../lib/toss/worlds";
import { leg, legOfStar, legsOf } from "../../lib/toss/legs";
import type { Kick, Level } from "../../lib/toss/types";

const arg = (n: string, d = "") => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, has = (n: string) => process.argv.includes(`--${n}`);
const url = arg("url", "http://localhost:3111/"), real = has("real"), stills = arg("stills"), dpr = Number(arg("dpr", "1")), [W, H] = arg("size", "390x844").split("x").map(Number), only = arg("levels").split(",").filter(Boolean).flatMap((x) => (/^\d+$/.test(x) ? [Number(x)] : LEVELS.flatMap((l, i) => (l.set === x || l.id === x ? [i + 1] : []))));
const wins = JSON.parse(readFileSync(new URL("./wins.json", import.meta.url), "utf8")) as Record<string, ({ kick: Kick; wait: number } | null)[]>;
if (stills) mkdirSync(stills, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page: Page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr }), bad: string[] = [];
page.on("console", (m) => { const t = m.text(); if (m.type() === "error" || (/GL_|WebGL:|shader/i.test(t) && !/GPU stall|swiftshader|KHR_parallel/i.test(t))) bad.push(t.slice(0, 300)); }); page.on("pageerror", (e) => bad.push(`error: ${e.message.slice(0, 300)}`)); page.on("response", (r) => { if (r.status() >= 400) bad.push(`missing: ${r.url()}`); });
await page.goto(`${url}?gov=0${real ? "" : "&film"}`); await page.waitForSelector('.mw-over[data-at="title"]', { timeout: 120000 });

const at = () => page.evaluate(() => ({ ...(document.querySelector(".mw-over") as HTMLElement).dataset }) as Record<string, string>);
const time = async (secs: number) => { if (real) await page.waitForTimeout(secs * 1000); else await page.evaluate((ms) => { const s = (window as unknown as { __frameStep(ms: number, blind: boolean): void }).__frameStep; for (let t = ms; t > 0; t -= 1000 / 60) s(Math.min(t, 1000 / 60), t > 1000 / 60); }, secs * 1000); };
const shot = async (name: string) => { if (stills) await page.screenshot({ path: `${stills}/${name}.png` }); };
const click = async (label: string) => { await page.getByRole("button", { name: label, exact: true }).click(); };

let spin = "0,0";
/** One kick. `wait`: how long after the level's clock started to let go (only matters when something moves). */
async function kick(l: Level, k: Kick, wait: number, pic = ""): Promise<Record<string, string>> {
  const { dx, dy } = unpull(l, k), x = W / 2 + 30, y = H * 0.66, want = `${k.sx},${k.sy}`;
  if (l.spin && want !== spin) { const b = (await page.locator(".mw-spin").boundingBox())!; await page.mouse.click(b.x + b.width * (0.5 + k.sx * 0.36), b.y + b.height * (0.5 - k.sy * 0.36)); spin = want; }
  await page.mouse.move(x, y); await page.mouse.down(); for (let n = 1; n <= 6; n++) { await page.mouse.move(x + (dx * H * n) / 6, y + (dy * H * n) / 6); if (real) await time(0.03); }
  if (real) await time(0.12); else if (wait) await time((wait - 0.5) * STEP); else await time(0.25);
  await shot(pic && `${pic}_pull`); await page.mouse.up();
  const from = (await at()).leg; for (let t = 0; t < 16; t += 0.25) { await time(0.25); if (pic && t === 0.25) await shot(`${pic}_air`); const d = await at(); if (!d.flying || d.leg !== from) return d; }
  return at();
}

let kicks = 0, stars = 0, missed = 0; const lost: string[] = [];
const todo = LEVELS.map((_, i) => i).filter((i) => !only.length || only.includes(i + 1));
if (!only.length) { await time(0.6); await shot("title"); await click("Play"); }
for (const i of todo) {
  const l = LEVELS[i], got = [false, false, false]; if (only.length) { await page.goto(`${url}?gov=0${real ? "" : "&film"}&level=${i + 1}`); await page.waitForSelector('.mw-over[data-at="play"]', { timeout: 120000 }); }
  await page.waitForSelector('.mw-over[data-at="play"]', { timeout: 120000 }).catch(() => undefined); let d = await at(); spin = "0,0"; if (d.at !== "play" || Number(d.level) !== i + 1) { lost.push(`${l.id}: did not open (${JSON.stringify(d)})`); break; }
  const pic = `${String(i + 1).padStart(2, "0")}_${l.name.toLowerCase().replace(/[^a-z]+/g, "-")}`; let fresh = true;
  for (let s = 0; s < (real ? 1 : 3); s++) {
    if (got[s]) continue; const w = wins[l.id]?.[s]; if (!w) { lost.push(`${l.id} star ${s + 1}: no kick known`); continue; }
    for (let go = 0; go < (real ? 6 : 2) && !got[s]; go++) {
      if (!fresh) await click("Again"); fresh = false; if (stills && s === 0 && go === 0 && !w.wait) { await time(1); await shot(pic); }
      const legs = legsOf(l), at_ = legOfStar(l, l.stars[s]); let through = true;
      for (let n = 0; n < legs && through; n++) { // every kick of the level, one after another
        const g = leg(l, n), W_ = wins[g.id]?.[n === at_ ? s : 0]; if (!W_) { lost.push(`${g.id}: no kick known`); break; } spin = n ? "0,0" : spin;
        if (n) { const secs = l.then![n - 1].secs ?? 1.5; await time(W_.wait ? Math.min(secs, W_.wait * STEP + 0.01) : secs + 0.05); /* a thumb does nothing until the camera is there */ /* the clock runs while the camera flies */ if (stills && s === 0 && go === 0) { await time(0.02); } }
        d = await kick(g, W_.kick, n ? Math.max(0.5, W_.wait - Math.min((l.then![n - 1].secs ?? 1.5), W_.wait * STEP + 0.01) / STEP) : W_.wait, s === 0 && go === 0 ? `${pic}${n ? `_${n + 1}` : ""}` : ""); kicks++; through = n === legs - 1 ? d.at === "won" : Number(d.leg) === n + 1;
      }
      if (d.at === "won") { d.got.split("").forEach((c, n) => { if (c === "1") got[n] = true; }); if (s === 0) { await time(1.2); await shot(`${pic}_won`); } } else { missed++; fresh = true; }
    }
    if (!got[s] && !real) lost.push(`${l.id} star ${s + 1}`);
  }
  stars += got.filter(Boolean).length; console.log(`${l.id} ${l.name.padEnd(18)} ${got.map((g) => (g ? "*" : "-")).join(" ")}`);
  if ((await at()).at === "won" && !only.length) { await time(1.4); if (process.env.DEBUG) { console.log(JSON.stringify(await at())); await page.screenshot({ path: process.env.DEBUG }); } if (LEVELS[i + 1]) await click("Next"); else { await click("Levels"); await time(0.5); await shot("map"); } }
}
const saved = await page.evaluate(() => Object.values((JSON.parse(localStorage.getItem("mind-the-window:v1") ?? "{}").stars ?? {}) as Record<string, boolean[]>).flat().filter(Boolean).length);
console.log(`${stars} stars won with ${kicks} kicks (${missed} missed), ${saved} remembered by the phone${lost.length ? `\nNOT WON: ${lost.join(", ")}` : ""}${bad.length ? `\nPAGE ERRORS:\n${[...new Set(bad)].join("\n")}` : "\nno page errors"}`);
await browser.close(); process.exit(lost.length || bad.length ? 1 : 0);
