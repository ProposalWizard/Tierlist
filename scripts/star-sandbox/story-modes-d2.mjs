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
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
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
  // Find the ball on a screenshot of the phone (the match canvas is drawn tipped back in 3D, so its own
  // pixels do not map straight to the screen): a white disc with dark patches, grass all round.
  const shotB64 = (await pg.screenshot({ timeout: 60000 })).toString("base64");
  const ball = await pg.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight, k = W / innerWidth;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g2 = cv.getContext("2d"); g2.drawImage(img, 0, 0);
    const d = g2.getImageData(0, 0, W, H).data;
    const at = (px, py) => { const i = (Math.min(H - 1, Math.max(0, py | 0)) * W + Math.min(W - 1, Math.max(0, px | 0))) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    const bright = (px, py) => Math.min(...at(px, py)) > 165;
    const grassy = (q) => q[1] > q[0] + 25 && q[1] > q[2] + 15;
    // bright round blobs 3.5-14 css px across, grass all round, grey-black patches inside (a line has
    // grass between its dashes, a shirt has a body round it, the spot has no patches)
    const seen = new Uint8Array(W * H);
    const found = [];
    for (let y0 = Math.round(150 * k); y0 < H - 60 * k; y0++) for (let x0 = 4; x0 < W - 4; x0++) {
      if (seen[y0 * W + x0] || !bright(x0, y0)) continue;
      const st = [[x0, y0]]; seen[y0 * W + x0] = 1; const comp = [];
      while (st.length && comp.length < 5000) {
        const [a, b] = st.pop(); comp.push([a, b]);
        for (const [c, e] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (c >= 0 && c < W && e >= 0 && e < H && !seen[e * W + c] && bright(c, e)) { seen[e * W + c] = 1; st.push([c, e]); }
      }
      let x1 = 1e9, x2 = -1, y1 = 1e9, y2 = -1;
      for (const [a, b] of comp) { x1 = Math.min(x1, a); x2 = Math.max(x2, a); y1 = Math.min(y1, b); y2 = Math.max(y2, b); }
      const bw = (x2 - x1 + 1) / k, bh = (y2 - y1 + 1) / k;
      if (!(bw >= 3.5 && bw <= 14 && bh >= 3.5 && bh <= 14 && bw / bh >= 0.6 && bw / bh <= 1.6)) continue;
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, r = Math.max(bw, bh) * k / 2 + 3 * k;
      let gr = 0;
      for (let j = 0; j < 24; j++) if (grassy(at(cx + Math.cos(j / 24 * 2 * Math.PI) * r, cy + Math.sin(j / 24 * 2 * Math.PI) * r))) gr++;
      if (gr < 20) continue;
      let inner = 0; const ri = Math.max(bw, bh) * k / 2.6;
      for (let yy = y1; yy <= y2; yy++) for (let xx = x1; xx <= x2; xx++) { const q = at(xx, yy); if (Math.max(...q) < 175 && !grassy(q) && (xx - cx) ** 2 + (yy - cy) ** 2 < ri * ri) inner++; }
      if (inner >= 2) found.push({ x: cx / k, y: cy / k, inner });
    }
    if (!found.length) return null;
    found.sort((p, q) => q.inner - p.inner);
    return { x: found[0].x, y: found[0].y };
  }, shotB64).catch((e) => { console.log("finder", String(e).slice(0, 80)); return null; });
  const bx = ball?.x ?? cv.x + cv.width / 2, by = ball?.y ?? cv.y + cv.height * 0.7;
  if (process.env.DBG) console.log("ball", JSON.stringify(ball));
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
  ["charity", () => ballGame("testimonial-match", "testimonial-match", "arc-the-charity-match", "chm-1-ask", [/Put me down as captain/, /When do we kick off/], 16)],
  ["drive", drive],
  ["fives", () => ballGame("five-a-side", "five-a-side", "arc-wednesday-fives", "fas-1-short", /I.m in/, 18, 3)],
];
for (const [k, f] of RUNS) {
  if (ONLY && ONLY !== k) continue;
  try { await f(); } catch (e) { report.push({ mode: k, crash: String(e).slice(0, 300) }); }
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
