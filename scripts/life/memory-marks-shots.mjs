/**
 * Job V: phone pictures (390 x 844) of "X will remember that." and of "X remembered: …" seasons later,
 * on the life test page (/star-life-dev, window.__shot). For a payoff the person is given the memory
 * with __shot.remember (as if the earlier story wrote it seasons ago), then the later story's beat is
 * opened and answered until the payoff line shows.
 *   node scripts/life/memory-marks-shots.mjs [--base http://localhost:3105]
 * Saves docs/plans/story-world-shots/V-<name>.webp.
 */
import fs from "node:fs";
import { chromium } from "playwright";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "http://localhost:3105");
const OUT = "docs/plans/story-world-shots";
fs.mkdirSync(OUT, { recursive: true });
const HIDE = `div.fixed.inset-x-0.bottom-0[class*="z-[200]"], .tr-float, .tr-vars, button.fixed.left-0[class*="top-1/2"], nextjs-portal { display: none !important; }`;

const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
await page.goto(`${BASE}/star-life-dev?full=1&shot=1&prep=fresh&clock=off`, { waitUntil: "networkidle", timeout: 600000 });
await page.addStyleTag({ content: HIDE });
await page.waitForFunction(() => !!window.__shot, null, { timeout: 120000 });
const S = (fn, ...a) => page.evaluate(([f, a]) => window.__shot[f](...a), [fn, a]);
const wait = (ms) => page.waitForTimeout(ms);

/** Answer through the beat (every path, depth first) until `sel` shows; leaves it on screen. */
async function find(sel, depth = 0) {
  await wait(700);
  if (await page.locator(sel).count()) return true;
  const st = await S("state");
  if (depth > 6 || !st.k) return false;
  if (st.k === "activity") { await S("dice"); return find(sel, depth + 1); }
  const ch = (st.choices ?? []).filter((c) => !c.locked);
  if (!ch.length) { if (st.k === "notices") { await S("next"); return find(sel, depth + 1); } return false; }
  const snap = await S("snap");
  for (const c of ch) {
    await S("restore", snap); await wait(300);
    await S("choose", c.id);
    if (await find(sel, depth + 1)) return true;
  }
  return false;
}

async function shot(name, story, beat, sel, seed) {
  const b = await S("begin", story);
  if (!b.ok) { console.log(name, "could not start", b.why); return; }
  await wait(600);
  if (seed) { await S("remember", ...seed); await wait(500); }
  if (!(await S("open", beat))) { console.log(name, "could not open", beat); return; }
  const ok = await find(sel);
  if (!ok) { console.log(name, "never showed", sel); return; }
  const text = await page.locator(sel).first().innerText();
  const op = await page.locator(sel).first().evaluate((e) => getComputedStyle(e).opacity + " " + JSON.stringify(e.getBoundingClientRect()));
  console.log(name, "opacity/box", op);
  await page.screenshot({ path: `${OUT}/V-${name}.png` });
  console.log(name, "→", text.replace(/\s+/g, " "));
}

if (!process.env.ONLY) await shot("mark-den-empty-chair", "arc-hundred-balls", "b6-the-night", "[data-remember]");
if (!process.env.ONLY) await shot("mark-rival-hospital", "arc-the-tackle", "tck-1-tackle", "[data-remember]");
await shot("payoff-den-kit-mans-goodbye", "arc-the-kit-mans-goodbye", process.env.KMG ?? "kg-1-call", "[data-payoff]", ["kitman", "the-empty-chair", 4]);
if (!process.env.ONLY) await shot("payoff-rival-last-derby", "arc-your-last-derby", "ld-1-photo", "[data-payoff]", ["rival", "came-to-see-me-in-hospital", 3]);
console.log(errors.length ? `page errors: ${errors.join(" | ")}` : "no page errors");
await browser.close();
