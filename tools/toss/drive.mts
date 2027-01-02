/**
 * THE DRIVER. Opens the real game on a phone-size screen and plays it from the title to the last
 * level, pulling back and letting go like a thumb: all three stars of each in one go, and never once a menu.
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
import { type Sim, STEP } from "../../lib/toss/sim";
import { LEVELS } from "../../lib/toss/worlds";
import { leg, legFrom, legOfStar, legsOf } from "../../lib/toss/legs";
import { play } from "../../lib/toss/play";
import type { Kick, Level } from "../../lib/toss/types";

const arg = (n: string, d = "") => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, has = (n: string) => process.argv.includes(`--${n}`);
const url = arg("url", "http://localhost:3111/"), real = has("real"), stills = arg("stills"), dpr = Number(arg("dpr", "1")), [W, H] = arg("size", "390x844").split("x").map(Number), only = arg("levels").split(",").filter(Boolean).flatMap((x) => (/^\d+$/.test(x) ? [Number(x)] : LEVELS.flatMap((l, i) => (l.set === x || l.id === x ? [i + 1] : []))));
const wins = JSON.parse(readFileSync(new URL("./wins.json", import.meta.url), "utf8")) as Record<string, ({ kick: Kick; wait: number } | null)[]>;
if (stills) mkdirSync(stills, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page: Page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr }), bad: string[] = [];
await page.addInitScript(() => { (window as unknown as { __TOSS_EVERY: number }).__TOSS_EVERY = 1; }); page.on("console", (m) => { const t = m.text(); if (m.type() === "error" || (/GL_|WebGL:|shader/i.test(t) && !/GPU stall|swiftshader|KHR_parallel/i.test(t))) bad.push(t.slice(0, 300)); }); page.on("pageerror", (e) => bad.push(`error: ${e.message.slice(0, 300)}`)); page.on("response", (r) => { if (r.status() >= 400) bad.push(`missing: ${r.url()}`); });
await page.goto(`${url}?gov=0${real ? "" : "&film"}`); await page.waitForSelector('.mw-over[data-at="title"]', { timeout: 120000 });

const at = () => page.evaluate(() => ({ ...(document.querySelector(".mw-over") as HTMLElement).dataset }) as Record<string, string>);
const time = async (secs: number) => { if (real) await page.waitForTimeout(secs * 1000); else await page.evaluate((ms) => { const s = (window as unknown as { __frameStep(ms: number, blind: boolean): void }).__frameStep; for (let t = ms; t > 0; t -= 1000 / 60) s(Math.min(t, 1000 / 60), t > 1000 / 60); }, secs * 1000); };
const shot = async (name: string) => { if (stills) await page.screenshot({ path: `${stills}/${name}.png` }); };
const click = async (label: string) => { await page.getByRole("button", { name: label, exact: true }).first().click(); };

/** One kick. `wait`: how long after the level's clock started to let go (only matters when something moves). */
async function kick(l: Level, k: Kick, wait: number, pic = ""): Promise<Record<string, string>> {
  const { dx, dy } = unpull(l, k), x = W / 2 + 30, y = H * 0.66;
  await page.mouse.move(x, y); await page.mouse.down(); for (let n = 1; n <= 6; n++) { await page.mouse.move(x + (dx * H * n) / 6, y + (dy * H * n) / 6); if (real) await time(0.03); }
  if (real) await time(0.12); else if (wait) await time((wait - 0.5) * STEP); else await time(0.25);
  await shot(pic && `${pic}_pull`); await page.mouse.up();
  const from = (await at()).leg; for (let t = 0; t < 24; t += 0.25) { await time(0.25); if (pic && t === 0.25) await shot(`${pic}_air`); const d = await at(); if (!d.flying || d.leg !== from) return d; }
  return at();
}

const again = () => page.locator("[data-again]").first().click({ timeout: 5000 }).catch(() => undefined);
let kicks = 0, stars = 0, missed = 0; const lost: string[] = [];
const todo = LEVELS.map((_, i) => i).filter((i) => !LEVELS[i].dash && (!only.length || only.includes(i + 1)));
if (!only.length) { await time(0.6); await shot("title"); await click("Play"); }
for (const i of todo) {
  const l = LEVELS[i], got = [false, false, false]; if (only.length) { await page.goto(`${url}?gov=0${real ? "" : "&film"}&level=${i + 1}`); await page.waitForSelector('.mw-over[data-at="play"]', { timeout: 120000 }); }
  if (l.set === "moon" && LEVELS[i - 1]?.set !== "moon" && !only.length) { const m = page.getByRole("button", { name: "The Moon", exact: true }); await m.click().catch(() => undefined); await time(1); await page.getByRole("button", { name: l.name }).first().click().catch(() => undefined); } // the secret world is not on the way
  await page.waitForSelector('.mw-over[data-at="play"]', { timeout: 120000 }).catch(() => undefined); if (l.opens && !(await at()).gone) await time(l.opens.secs + 0.5); /* the camera flies in first: a kick before it lands goes somewhere else */ let d = await at(); if (d.at !== "play" || Number(d.level) !== i + 1) { lost.push(`${l.id}: did not open (${JSON.stringify(d)})`); break; }
  const pic = `${String(i + 1).padStart(2, "0")}_${l.name.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  for (let go = 0; go < (real ? 6 : 3) && !got.every(Boolean); go++) { // one go wins all three
    if (go) { if ((await at()).at === "won") await click("Replay"); else await time(1); } else if (stills && !wins[l.id]?.[3]?.wait) { await time(1); await shot(pic); }
    if (!go && wins[l.id]?.[3]?.wait) await again(); /* its clock starts now */ const legs = legsOf(l); let through = true, was: Sim | undefined;
    for (let n = 0; n < legs && through; n++) {
      const g: Level = n ? legFrom(l, n, was!) : leg(l, 0), W_ = wins[g.id]?.[3]; if (!W_) { lost.push(`${g.id}: no kick known`); break; }
      if (n) { const secs = l.then![n - 1].secs ?? 1.5; await time(W_.wait ? Math.min(secs, W_.wait * STEP + 0.01) : secs + 1.2); } /* the clock runs while the camera flies */
      d = await kick(g, W_.kick, n && W_.wait ? Math.max(0.5, W_.wait - Math.min((l.then![n - 1].secs ?? 1.5), W_.wait * STEP + 0.01) / STEP) : W_.wait, go === 0 ? `${pic}${n ? `_${n + 1}` : ""}` : ""); kicks++; if (n < legs - 1) was = play(g, W_.kick, W_.wait).sim; through = n === legs - 1 ? d.at === "won" : Number(d.leg) === n + 1;
    }
    if (d.at === "won") { d.got.split("").forEach((c, n) => { if (c === "1") got[n] = true; }); if (go === 0 && !d.join) { await time(1.2); await shot(`${pic}_won`); } } else missed++;
  }
  if (!got.every(Boolean) && !real) lost.push(`${l.id} ${got.map(Number).join("")}`);
  stars += got.filter(Boolean).length; console.log(`${l.id} ${l.name.padEnd(18)} ${got.map((g) => (g ? "*" : "-")).join(" ")}`);
  if (only.length) continue; const next = LEVELS[i + 1]; // the one big button, no menu, straight through from world to world
  for (let t = 0; t < 40; t += 0.25) { const n = await at(); if (n.at === "won" && !n.join && Number(n.level) === i + 1) { const b = page.locator(".mw-won .mw-go"); if (await b.count()) { await b.click(); await time(0.3); continue; } } if (n.at === "end") { await click("Levels"); await time(0.5); await shot("map"); break; } if (n.at !== "won" && n.at !== "play") { lost.push(`after ${l.id} it stopped at "${n.at}"`); break; } if (next && Number(n.level) === i + 2 && n.at === "play" && !n.gone) break; if (n.cover === "on") await page.waitForTimeout(250); else await time(0.25); }
}
const saved = await page.evaluate(() => Object.values((JSON.parse(localStorage.getItem("mind-the-window:v1") ?? "{}").stars ?? {}) as Record<string, boolean[]>).flat().filter(Boolean).length);
console.log(`${stars} stars won with ${kicks} kicks (${missed} missed), ${saved} remembered by the phone${lost.length ? `\nNOT WON: ${lost.join(", ")}` : ""}${bad.length ? `\nPAGE ERRORS:\n${[...new Set(bad)].join("\n")}` : "\nno page errors"}`);
await browser.close(); process.exit(lost.length || bad.length ? 1 : 0);
