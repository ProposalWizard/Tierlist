/**
 * FILM ONE REAL GOAL OF YOURS IN A CAREER MATCH, with only the parts of Leo's update you name switched on
 * (25 Dec 2026: Harry wants to see each part by itself before he decides it).
 *
 *   node scripts/film/scenes/leo-moment.mjs <base url> <save.json> <out dir> <name> [--on bigMoments,weather] [--big] [--view3d]
 *
 * save.json: a localStorage dump (scripts/star-sandbox/lunch-save.mts prints one). --big marks every chance as a late
 * big moment (window.__bigMomentNext, dev builds only). Every shot is a real drag and a real strike: nothing moves the
 * ball or sets a result. Writes <name>.mp4 (720 wide, with the game's own sound), <name>.jpg and <name>.json.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";
import { startRec, stopRec, showTouches } from "../rec.mjs";
import { installAudioTap } from "./audio-tap.mjs";
import { startPcm, stopPcm } from "./audio-pcm.mjs";

const [BASE, SAVE, OUT, NAME] = process.argv.slice(2);
const opt = (f, d) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : d; };
const ON = opt("--on", "").split(",").filter(Boolean), BIG = process.argv.includes("--big"), V3 = process.argv.includes("--view3d");
const ALL = [...fs.readFileSync("lib/star/leoUpdate.ts", "utf8").matchAll(/\{ id: "(\w+)", label/g)].map((m) => m[1]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(), at = () => (Date.now() - T0) / 1000, log = (...a) => console.log(at().toFixed(1), ...a);
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ["--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await showTouches(ctx);
await ctx.addInitScript(() => { addEventListener("play", (e) => { if (e.target instanceof HTMLMediaElement) e.stopPropagation(); }, true); });
await installAudioTap(ctx);
const save = JSON.parse(fs.readFileSync(SAVE, "utf8"));
await ctx.addInitScript(([save, off, big, v3]) => {
  if (big) window.__bigMomentNext = true;
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.clear();
  for (const [k, v] of Object.entries(save)) localStorage.setItem(k, v);
  localStorage.setItem("star-career-phase-v1::anon", JSON.stringify({ phase: "dashboard" }));
  localStorage.setItem("star-career-saved-at-v1::anon", String(Date.now() + 1e6));
  localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("kib-admin-mode", "off");
  localStorage.setItem("star-look-match-3d", v3 ? "on" : "off");
  localStorage.setItem("kib-update-leo-2026-10-24", JSON.stringify({ on: true, off }));
}, [save, ALL.filter((x) => !ON.includes(x)), BIG, V3]);
const pg = await ctx.newPage();
const errors = []; pg.on("pageerror", (e) => errors.push((e.stack || e.message).split("\n").slice(0, 6).join("\n")));
await pg.goto(`${BASE}/star-dev`, { waitUntil: "domcontentloaded", timeout: 300000 });

const NEXT = [/^\s*(thanks!?|got it|next ▸?|skip tour|skip|ok|not now|close)\s*$/i, /full time/i, /get out there/i, /play match|kick ?off/i, /team ?sheets/i, /second half|play on|resume/i, /^▶? ?play$/i, /continue|load/i];
const phase = () => pg.evaluate(() => window.__starMatch?.phase?.() ?? null).catch(() => null);
let rec = null, recAt = 0, pcm = null, tries = 0, done = false, lastShot = 0, peek = -1; const seen = [];
while (!done && at() < 1500) {
  const ph = await phase();
  if (!ph || ph === "feed") {
    if (rec) { rec.cdp.send("Page.stopScreencast").catch(() => {}); rec = null; }
    if (await pg.getByText("Something went wrong").count().catch(() => 0)) { await pg.getByText(/What went wrong/).click().catch(() => {}); await wait(300); log("THE GAME CRASHED:", await pg.evaluate(() => document.querySelector("details")?.innerText?.slice(0, 900)).catch(() => ""), errors.slice(0, 3).join(" | ")); break; }
    const intro = pg.locator("[data-intro-start]").first();
    if (await intro.isVisible().catch(() => false)) { await intro.click().catch(() => {}); log("tap to start"); await wait(1500); continue; }
    const tip = pg.getByText(/^\s*(Next ▸|Got it)\s*$/).first();
    if (await tip.isVisible().catch(() => false)) { await tip.click({ timeout: 2000 }).catch(() => {}); await wait(500); continue; }
    let hit = "";
    for (const re of NEXT) { const b = pg.locator("button:visible").filter({ hasText: re }).first(); if (await b.count()) { hit = (await b.innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 40); await b.click({ timeout: 2500 }).catch(() => {}); break; } }
    if (hit && seen[seen.length - 1] !== hit) { seen.push(hit); log("pressed", hit); }
    if (!hit) await pg.mouse.click(195, 420);
    if (process.env.PEEK && Math.floor(at() / 12) !== peek) { peek = Math.floor(at() / 12); await pg.screenshot({ path: path.join(OUT, `peek-${String(peek).padStart(2, "0")}.jpg`), type: "jpeg", quality: 60 }).catch(() => {}); }
    if (lastShot && at() - lastShot > 120) { log("match over, no goal"); break; }
    await wait(1000); continue;
  }
  if (!pcm) pcm = await startPcm(pg, at).catch((e) => { log("no sound:", e.message); return { none: true }; });
  if (!rec) { rec = await startRec(pg); recAt = at(); log("chance"); }
  if (ph !== "aim") { await wait(120); continue; }
  await wait(1500); if ((await phase()) !== "aim") continue;          // the build-up plays, the men settle
  const a = await pg.evaluate(() => {
    const f = window.__starMatch.frame(), by = (r) => f.men.find((m) => m.role === r), L = by("postL"), R = by("postR"), b = window.__starMatch.ball(), k = by("keeper");
    return L && R && b ? { L, R, b: { x: b.cx ?? b.x, y: b.cy ?? b.y }, k, sc: { u: f.sc.userScore } } : null;
  }).catch(() => null);
  if (!a) { await wait(300); continue; }
  tries++;
  const right = a.k ? a.k.x < 34 : Math.random() < 0.5, u = right ? 0.84 + Math.random() * 0.07 : 0.16 - Math.random() * 0.07;
  const tx = a.L.cx + (a.R.cx - a.L.cx) * u, ty = a.L.cy + (a.R.cy - a.L.cy) * u;
  let dx = a.b.x - tx, dy = a.b.y - ty; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  let pull = 40; const want = 0.82 + Math.random() * 0.12;
  for (let i = 0; i < 26; i++) { const p = await pg.evaluate(([x, y]) => window.__starMatch.power(x, y), [dx * pull, dy * pull]); if (p >= want) break; pull += 6; }
  await pg.mouse.move(a.b.x, a.b.y); await pg.mouse.down();
  for (let i = 1; i <= 16; i++) { await pg.mouse.move(a.b.x + (dx * pull * i) / 16, a.b.y + (dy * pull * i) / 16); await wait(28); }
  await wait(250); await pg.mouse.up(); await wait(500);
  const ball = pg.locator('div.cursor-pointer[style*="aspect-ratio"]').first();
  for (let i = 0; i < 12 && !(await ball.count()); i++) await wait(200);
  if (await ball.count()) { const bb = await ball.boundingBox(); if (bb) await pg.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); }
  lastShot = at();
  // a goal: the match's own GOAL word on the pitch or your goals going up on the scoreboard
  const goalsNow = () => pg.evaluate(() => { const m = document.body.innerText.match(/GOALS\s*\n?\s*(\d+)/i); return m ? +m[1] : null; }).catch(() => null);
  const g0 = await goalsNow(); let goal = false;
  for (let i = 0; i < 90; i++) { const g = await goalsNow(); if (g !== null && g0 !== null && g > g0) { goal = true; break; } const p = await phase(); if (i > 25 && (p === "aim" || p === "feed" || p === null)) break; await wait(100); }
  log("shot", tries, goal ? "GOAL" : "no goal");
  if (!goal) { rec.cdp.send("Page.stopScreencast").catch(() => {}); rec = null; await wait(600); continue; }
  const goalAt = at(); await pg.screenshot({ path: path.join(OUT, `${NAME}.jpg`), type: "jpeg", quality: 88 });
  await wait(5200);
  const from = recAt, frames = rec.frames.length; await stopRec(rec, path.join(OUT, `${NAME}-silent.mp4`)); rec = null;
  const end = at(); let wavAt = null;
  if (pcm && !pcm.none) wavAt = await stopPcm(pg, path.join(OUT, `${NAME}.wav`), pcm).catch(() => null);
  if (typeof wavAt === "number") {
    const off = from - wavAt;
    const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(OUT, `${NAME}-silent.mp4`), "-ss", Math.max(0, off).toFixed(3), "-i", path.join(OUT, `${NAME}.wav`), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", path.join(OUT, `${NAME}.mp4`)]);
    if (r.status !== 0) log("sound not joined:", r.stderr?.toString().slice(0, 200));
  }
  fs.writeFileSync(path.join(OUT, `${NAME}.json`), JSON.stringify({ on: ON, tries, frames, fps: +(frames / (end - from)).toFixed(1), goalAtS: +(goalAt - from).toFixed(2), lengthS: +(end - from).toFixed(1), errors: [...new Set(errors)].slice(0, 6) }, null, 1));
  done = true;
}
if (!done) await pg.screenshot({ path: path.join(OUT, `${NAME}-stuck.jpg`), type: "jpeg", quality: 80 }).catch(() => {});
log(done ? "FILMED" : "NOT FILMED", "pressed:", seen.join(" > "), errors.slice(0, 3).join(" | "));
await browser.close();
