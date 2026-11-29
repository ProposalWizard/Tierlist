/**
 * scripts/star-sandbox/story-modes-d2.mjs — plays job D2's six story games once each on
 * /star-life-dev at phone size (390x844) and saves a still mid-play and at the result.
 * Usage: node scripts/star-sandbox/story-modes-d2.mjs [--url http://localhost:3052] [--only drive]
 * Stills: docs/plans/story-world-shots/D2-<mode>-<n>.png (1 mid-play, 2 the result, 3 the talk after)
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const argv = process.argv.slice(2);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const BASE = val("--url", "http://localhost:3052");
const ONLY = val("--only", "");
const OUT = "docs/plans/story-world-shots";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || "/opt/pw-browsers/chromium", args: ["--disable-gpu", "--renderer-process-limit=1", "--disable-dev-shm-usage"] });
const report = [];

async function open(arc, beat) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(`PAGEERROR: ${e.message.slice(0, 200)}`));
  pg.on("console", (m) => { if (m.type() === "error" && !/supabase|Failed to load resource|ERR_|favicon|posthog|sentry/i.test(m.text())) errors.push(`CONSOLE: ${m.text().slice(0, 200)}`); });
  await pg.goto(`${BASE}/star-life-dev?prep=fresh&full=1&shot=1&clock=off&talk3d=0&story=${arc}&beat=${beat}`, { waitUntil: "domcontentloaded", timeout: 300000 });
  await pg.locator("button:visible", { hasText: /No thanks/ }).first().click({ timeout: 60000 }).catch(() => {});
  return { ctx, pg, errors };
}
async function until(pg, re, ms = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await pg.locator("button:visible").filter({ hasText: re }).count()) return true;
    // a cut scene: skip it (the software renderer here is slow and can run out of memory)
    const skip = pg.locator("button:visible").filter({ hasText: /^Skip/ }).first();
    if (await skip.count()) { await skip.click({ force: true }).catch(() => {}); await pg.waitForTimeout(700); continue; }
    // a story that starts as a call or a text (job L's shapes): answer it
    const ans = pg.locator("[data-choice=answer], [data-phone-answer]").first();
    if (await ans.count()) { await ans.evaluate((el) => el.click()).catch(() => {}); await pg.waitForTimeout(900); continue; }
    const cont = pg.locator("button:visible").filter({ hasText: /^(Continue|Next|Go on|…|Tap to continue)/i }).first();
    if (await cont.count()) { await cont.click().catch(() => {}); await pg.waitForTimeout(600); continue; }
    await pg.mouse.click(195, 700).catch(() => {});
    await pg.waitForTimeout(700);
  }
  return false;
}
async function reply(pg, re) {
  if (!(await until(pg, re))) { await pg.screenshot({ path: `${OUT}/../D2-debug-noreply.png` }).catch(() => {}); throw new Error(`no reply ${re} · on screen: ${(await pg.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 200)}`); }
  // the element's own click: a reply on the tilted 3D phone is a real button, but a pointer lands off it
  const onPhone = pg.locator("[data-story-phone] button[data-choice]").filter({ hasText: re }).first();
  const target = (await onPhone.count()) ? onPhone : pg.locator("button:visible").filter({ hasText: re }).first();
  await target.evaluate((el) => el.click());
  await pg.waitForTimeout(900);
}
async function shot(pg, mode, n) { const p = `${OUT}/D2-${mode}-${n}.png`; try { await pg.screenshot({ path: p, timeout: 120000 }); console.log("saved", p); } catch (e) { console.log("NO STILL", p, String(e).slice(0, 80)); } }
const isOver = async (pg) => (await pg.locator("[data-mode-result]").count()) > 0;

/** One kick on the engine: find the ball (white pixels), drag back from it, then tap the contact ball if it asks. */
async function kick(pg, mode, aimX = 0) {
  const cv = await pg.locator(`[data-activity=${mode}] canvas`).first().boundingBox();
  if (!cv) return false;
  const ball = await pg.evaluate(({ sel, x, y, w, h }) => {
    const c = document.querySelector(sel);
    if (!c) return null;
    const g = c.getContext("2d"); const sx = c.width / w, sy = c.height / h;
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const px = (xx, yy) => { const i = (Math.floor(yy * sy) * c.width + Math.floor(xx * sx)) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    // your player's star (the gold marker over your head): the ball is the white blob nearest it
    let star = null, starN = 0;
    for (let yy = h * 0.1; yy < h * 0.98; yy += 2) for (let xx = 2; xx < w - 2; xx += 2) {
      const [r, gg, b] = px(xx, yy);
      if (r > 230 && gg > 180 && gg < 235 && b < 90) { let n = 0; for (let dy = -4; dy <= 4; dy += 2) for (let dx = -4; dx <= 4; dx += 2) { const q = px(Math.min(w - 1, Math.max(0, xx + dx)), Math.min(h - 1, Math.max(0, yy + dy))); if (q[0] > 230 && q[1] > 180 && q[2] < 90) n++; } if (n > starN) { starN = n; star = { x: xx, y: yy }; } }
    }
    let best = null, bestScore = -1e9;
    for (let yy = h * 0.18; yy < h * 0.98; yy += 2) for (let xx = 3; xx < w - 3; xx += 2) {
      const [r, gg, b] = px(xx, yy);
      if (!(r > 235 && gg > 235 && b > 235)) continue;
      // a ball: white with a dark patch inside 4 px, and not a long line
      let dark = 0, white = 0;
      for (let dy = -4; dy <= 4; dy += 2) for (let dx = -4; dx <= 4; dx += 2) { const q = px(Math.min(w - 1, Math.max(0, xx + dx)), Math.min(h - 1, Math.max(0, yy + dy))); if (q[0] < 70 && q[1] < 70 && q[2] < 70) dark++; if (q[0] > 225 && q[1] > 225 && q[2] > 225) white++; }
      if (white < 3 || white > 20) continue;
      // grass all round it (a shirt or shorts have a body round them, a ball has the pitch)
      let grass = 0;
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const q = px(Math.min(w - 1, Math.max(0, xx + Math.cos(a) * 9)), Math.min(h - 1, Math.max(0, yy + Math.sin(a) * 9))); if (q[1] > q[0] + 25 && q[1] > q[2] + 15) grass++; }
      if (grass < 12) continue;
      if (dark < 1) continue; // the spot and the lines are plain white; a ball has black patches
      const score = dark * 10 + yy * 0.3;
      if (score > bestScore) { bestScore = score; best = { x: x + xx, y: y + yy }; }
    }
    return best;
  }, { sel: `[data-activity=${mode}] canvas`, x: cv.x, y: cv.y, w: cv.width, h: cv.height }).catch(() => null);
  const bx = ball?.x ?? cv.x + cv.width / 2, by = ball?.y ?? cv.y + cv.height * 0.7;
  if (process.env.DBG) console.log("ball", ball, "canvas", cv);
  await pg.mouse.move(bx, by); await pg.mouse.down();
  for (let i = 1; i <= 14; i++) { await pg.mouse.move(bx - aimX * i / 14, by + 110 * i / 14); await pg.waitForTimeout(18); }
  await pg.mouse.up();
  // the strike screen ("Tap the part of the ball you want to kick"): wait for it, tap just under the middle
  const cball = pg.locator('div.cursor-pointer[style*="aspect-ratio"]').first();
  await cball.waitFor({ state: "visible", timeout: 3500 }).catch(() => {});
  if (await cball.count()) { await pg.waitForTimeout(250); const b = await cball.boundingBox(); if (b) await pg.mouse.click(b.x + b.width / 2, b.y + b.height * 0.6); }
  // a header asks "Head it?": press it
  const head = pg.locator("button:visible").filter({ hasText: /Head it|Volley|Hit it/i }).first();
  if (await head.count()) await head.click().catch(() => {});
  await pg.waitForTimeout(2600);
  return true;
}

/** Ball games: kick until the result, a still at kick `midAt`. */
async function ballGame(name, mode, arc, beat, re, maxKicks, midAt = 2) {
  const { ctx, pg, errors } = await open(arc, beat);
  for (const r of [].concat(re)) await reply(pg, r);
  for (let i = 0; i < 60 && !(await pg.locator(`[data-activity=${mode}] canvas`).count()); i++) {
    const skip = pg.locator("button:visible").filter({ hasText: /^Skip/ }).first();
    if (await skip.count()) await skip.click({ force: true }).catch(() => {});
    await pg.waitForTimeout(1000);
  }
  try { await pg.locator(`[data-activity=${mode}] canvas`).first().waitFor({ timeout: 120000 }); }
  catch (e) { await pg.screenshot({ path: `${OUT}/../D2-debug-nocanvas.png` }).catch(() => {}); throw new Error(`no pitch · on screen: ${(await pg.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 300)}`); }
  await pg.waitForTimeout(2500);
  let kicks = 0;
  const t0 = Date.now();
  while (!(await isOver(pg)) && kicks < maxKicks && Date.now() - t0 < 900000) {
    if (await pg.locator("[data-his-go]").count()) { await pg.waitForTimeout(700); continue; }
    if (!(await pg.locator(`[data-activity=${mode}] canvas`).count())) { await pg.waitForTimeout(800); continue; }
    await kick(pg, mode, [0, 30, -30, 15][kicks % 4]);
    kicks++;
    if (kicks === midAt) await shot(pg, name, 1);
  }
  await pg.locator("[data-mode-result]").waitFor({ timeout: 60000 }).catch(() => {});
  await pg.waitForTimeout(800);
  await shot(pg, name, 2);
  const res = await pg.locator("[data-mode-result]").getAttribute("data-mode-result").catch(() => null);
  const board = await pg.locator("[data-mode-result]").innerText().catch(() => "");
  if (res) { await pg.locator("[data-continue]").click(); await pg.waitForTimeout(1800); await shot(pg, name, 3); }
  report.push({ mode, kicks, result: res, card: board.replace(/\s+/g, " ").slice(0, 160), errors });
  await ctx.close();
}

async function drive() {
  const { ctx, pg, errors } = await open("arc-the-lift", "lft-1-ask");
  await reply(pg, /Half seven/);
  await reply(pg, /Drive him in/);
  await pg.locator("[data-activity=drive] [data-hold-pad]").waitFor({ timeout: 60000 });
  const pad = await pg.locator("[data-hold-pad]").boundingBox();
  const mid = { x: pad.x + pad.width / 2, y: pad.y + pad.height * 0.45 };
  await pg.mouse.move(mid.x, mid.y);
  let down = false, shotMid = false;
  const LIGHTS = [190, 470], VAN = 320, VAN_LEN = 7;
  const t0 = Date.now();
  while (!(await isOver(pg)) && Date.now() - t0 < 240000) {
    const st = await pg.evaluate(() => {
      const p = document.querySelector("[data-activity=drive] [data-hold-pad]");
      return p ? { d: +p.getAttribute("data-d"), v: +p.getAttribute("data-v"), lane: +p.getAttribute("data-lane"), lights: [...document.querySelectorAll("[data-light]")].map((e) => e.getAttribute("data-light")) } : null;
    });
    if (!st) break;
    let go = true;
    LIGHTS.forEach((at, i) => { const gap = at - st.d; if (gap > 0 && gap < st.v * st.v / 15 + 8 && st.lights[i] !== "green") go = false; });
    const toVan = VAN - st.d;
    if (st.lane === 0 && toVan < 24 && toVan > -VAN_LEN) { if (down) { await pg.mouse.up(); down = false; } await pg.locator("[data-steer=right]").dispatchEvent("pointerdown"); }
    else if (st.lane === 1 && st.d > VAN + VAN_LEN + 7) { if (down) { await pg.mouse.up(); down = false; } await pg.locator("[data-steer=left]").dispatchEvent("pointerdown"); }
    if (go && !down) { await pg.mouse.move(mid.x, mid.y); await pg.mouse.down(); down = true; }
    if (!go && down) { await pg.mouse.up(); down = false; }
    await pg.waitForTimeout(60);
    if (!shotMid && (await pg.locator("[data-said]").count())) { await shot(pg, "drive", 1); shotMid = true; }
  }
  if (down) await pg.mouse.up();
  if (!shotMid) await shot(pg, "drive", 1);
  await pg.locator("[data-mode-result]").waitFor({ timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(1200);
  await shot(pg, "drive", 2);
  const res = await pg.locator("[data-mode-result]").getAttribute("data-mode-result").catch(() => null);
  const card = await pg.locator("[data-mode-result]").innerText().catch(() => "");
  if (res) { await pg.locator("[data-continue]").click(); await pg.waitForTimeout(1800); await shot(pg, "drive", 3); }
  report.push({ mode: "drive", result: res, card: card.replace(/\s+/g, " ").slice(0, 160), errors });
  await ctx.close();
}

const RUNS = [
  ["duel", () => ballGame("duel-1v1", "duel-1v1", "arc-legends-boots", "lgb-1-ring", [/You.re on/, /Just for pride/, /Step into the box/], 12)],
  ["head", () => ballGame("head-tennis", "head-tennis", "arc-head-tennis", "htn-1", /Serve it/, 40, 3)],
  ["charity", () => ballGame("testimonial-match", "testimonial-match", "arc-the-charity-match", "chm-1-ask", [/Put me down as captain/, /When do we kick off/], 10)],
  ["drive", drive],
  ["fives", () => ballGame("five-a-side", "five-a-side", "arc-wednesday-fives", "fas-1-short", /I.m in/, 16, 3)],
];
for (const [k, f] of RUNS) {
  if (ONLY && ONLY !== k) continue;
  try { await f(); } catch (e) { report.push({ mode: k, crash: String(e).slice(0, 300) }); }
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
