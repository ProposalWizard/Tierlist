// TELEPORT PROBE (Harry, 17 Dec 2026: "players shouldn't teleport or 'fast glitch/travel' from one spot to the
// next just to meet where the generator says they should be").
//
// Plays the REAL match (the 3D bench's "Real game": EnginePlay serving Infinite Highlights' chances, drawn by
// lib/star/style3d/engineView.ts) on a virtual clock (?clock=virtual, 1/60 s steps), takes every chance for real
// (a drag from the ball, a tap on the strike screen), and logs every man's DRAWN 3D spot and the 2D spot the
// match handed over, every step (window.__ev3dDiag.trace). Then reports top speed, acceleration, every step
// faster than a sprint (9.5 m/s) and every snap. Needs a Next dev server.
//
//   node scripts/cam3d/teleportProbe.mjs --port 3791 --kinds one_on_one,through_ball --seed 7 --secs 30 --out DIR [--shots 0.25]
//
// --shots S: a screenshot every S game-seconds (frame strips), into DIR/frames/. Writes DIR/trace.json + DIR/report.json.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const port = opt("port", "3791"), seed = opt("seed", "7"), kinds = opt("kinds", ""), secs = +opt("secs", "30");
const out = path.resolve(opt("out", "/tmp/teleport")), shotsEvery = +opt("shots", "0");
const passing = args.includes("--pass");
const strips = +opt("strips", "0");
let lastPh = null, chanceNo = 0, stripLeft = null;
const from = +opt("from", "0"), to = +opt("to", "1e9");
fs.mkdirSync(out, { recursive: true });
if (shotsEvery || args.includes("--strips")) fs.mkdirSync(`${out}/frames`, { recursive: true });

// --report: only the report, from DIR/trace.json (a run already made)
let trace, url = "(from trace.json)";
if (args.includes("--report")) trace = JSON.parse(fs.readFileSync(`${out}/trace.json`, "utf8"));
else {
const exe = fs.existsSync("/opt/pw-browsers/chromium") && fs.statSync("/opt/pw-browsers/chromium").isFile() ? "/opt/pw-browsers/chromium" : undefined;
  const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { localStorage.setItem("kib-admin-mode", "off"); localStorage.setItem("star-3d-quality", "low"); localStorage.setItem("kib-cookie-consent", "no"); });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("[page error]", e.message.slice(0, 200)));
  url = `http://localhost:${port}/star-3d-bench-dev/scene?scene=real&style=real&clock=virtual&seed=${seed}&clean=1${kinds ? `&kinds=${kinds}` : ""}`;
  console.log("loading", url);
  await page.goto(url, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => window.__frameStep && window.__styleReady === true && window.__starMatch, null, { timeout: 300000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { window.__ev3dDiag = { trace: [] }; });
  
  const FPS = 30;
  let t = 0, aimSince = null, contactSince = null, shot = 0, nextShot = from;
  const step = async () => {
    t += 1 / FPS;
    await page.evaluate(async (tt) => { await window.__frameStep.seek(tt); }, t);
  };
  const state = () => page.evaluate(() => {
    const m = window.__starMatch; if (!m) return null;
    const f = m.frame?.();
    const get = (r) => f?.men?.find((x) => x.role === r);
    const mates = (f?.men ?? []).filter((x) => x.role === "runner" || x.role === "mate" || x.role === "runner2");
    return { phase: m.phase(), kind: m.kind(), ball: m.ball(), postL: get("postL"), postR: get("postR"), mates };
  });
  const sel = 'div.cursor-pointer[style*="aspect-ratio"]';
  let aims = 0;
  while (t < secs) {
    await step();
    if (shotsEvery && t >= nextShot - 1e-6 && t <= to) {
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.screenshot({ path: `${out}/frames/f_${String(shot++).padStart(4, "0")}_${t.toFixed(2)}.jpg`, type: "jpeg", quality: 80 });
      nextShot += shotsEvery;
    }
    const s = await state();
    if (!s) continue;
    // --strips N: for the first N chances, a picture every 0.1 s for 1 s from each chance's first frame and each strike screen
    if (strips && s.phase !== lastPh) {
      if ((s.phase === "aim" && (lastPh === "result" || lastPh === null)) || s.phase === "contact") {
        if (s.phase === "aim") chanceNo++;
        if (chanceNo <= strips) stripLeft = { n: 10, tag: `c${chanceNo}-${s.phase === "aim" ? "start" : "strike"}`, k: 0 };
      }
      lastPh = s.phase;
    }
    if (stripLeft && stripLeft.n > 0 && (stripLeft.k++ % 3 === 0)) {
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.screenshot({ path: `${out}/frames/${stripLeft.tag}_${String(10 - stripLeft.n).padStart(2, "0")}.jpg`, type: "jpeg", quality: 80 });
      stripLeft.n--;
    }
    if (s.phase === "aim") {
      aimSince ??= t;
      if (t - aimSince > 1.2 && s.ball && s.postL) {
        // a real shot: pull back from the ball, away from a spot on the goal line
        // --pass: every other chance a pass to the team-mate nearest the goal (the run after it plays on by itself)
        const n = aims++;
        const aim = [0.2, 0.8, 0.5, 0.1, 0.9][n % 5];
        let tx = s.postL.cx + (s.postR.cx - s.postL.cx) * aim, ty = s.postL.cy + (s.postR.cy - s.postL.cy) * aim;
        const mate = passing && n % 2 === 0 ? [...s.mates].sort((a, b) => a.y - b.y)[0] : null;
        if (mate) { tx = mate.cx; ty = mate.cy; }
        let ux = s.ball.x - tx, uy = s.ball.y - ty; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
        const pull = 90;
        await page.mouse.move(s.ball.x, s.ball.y); await page.mouse.down();
        for (let i = 1; i <= 6; i++) { await page.mouse.move(s.ball.x + ux * pull * i / 6, s.ball.y + uy * pull * i / 6); await step(); }
        await page.mouse.up();
        aimSince = null;
      }
    } else aimSince = null;
    if (s.phase === "contact") {
      contactSince ??= t;
      if (t - contactSince > 0.4) {
        const bb = await page.locator(sel).first().boundingBox().catch(() => null);
        if (bb) { const r = bb.width / 2; await page.mouse.click(bb.x + r, bb.y + r * 1.2); }
        contactSince = null;
      }
    } else contactSince = null;
  }
  trace = await page.evaluate(() => window.__ev3dDiag.trace);
  await browser.close();
  fs.writeFileSync(`${out}/trace.json`, JSON.stringify(trace));
}
// ── the report ──
const SPRINT = 9.5;
const per = new Map(); // sid → [{t, x, y, tx, ty, kind, phase, st, cut}]
// a CUT: the first frame of a new chance (after a result), where the camera cuts too (engineView.ts chanceCut)
let prevPh = null, cuts = 0;
for (const fr of trace) {
  const cut = (prevPh === "result" || prevPh === "postmatch") && fr.phase !== prevPh;
  if (cut) cuts++;
  prevPh = fr.phase;
  for (const [sid, x, y, tx, ty, st] of fr.m) {
    if (!per.has(sid)) per.set(sid, []);
    per.get(sid).push({ t: fr.t, x, y, tx, ty, kind: fr.kind, phase: fr.phase, st, cut });
  }
}
let maxV = 0, maxVWho = "", maxA = 0, maxAWho = "", maxTV = 0, maxTVWho = "";
const fast = [], snaps = [], tfast = [];
for (const [sid, pts] of per) {
  let pv = null;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dt = b.t - a.t;
    if (!(dt > 0) || dt > 0.2 || b.cut) { pv = null; continue; }
    const d = Math.hypot(b.x - a.x, b.y - a.y), v = d / dt;
    const td = Math.hypot(b.tx - a.tx, b.ty - a.ty), tv = td / dt;
    if (tv > maxTV) { maxTV = tv; maxTVWho = `${sid} t=${b.t.toFixed(2)} ${b.kind}/${b.phase}`; }
    if (tv > SPRINT) tfast.push({ sid, t: +b.t.toFixed(3), kind: b.kind, phase: b.phase, v: +tv.toFixed(1), d: +td.toFixed(2) });
    if (d > 3.5) { snaps.push({ sid, t: +b.t.toFixed(3), kind: b.kind, phase: b.phase, d: +d.toFixed(2) }); pv = null; continue; }
    if (v > maxV) { maxV = v; maxVWho = `${sid} t=${b.t.toFixed(2)} ${b.kind}/${b.phase} ${b.st}`; }
    if (v > SPRINT) fast.push({ sid, t: +b.t.toFixed(3), kind: b.kind, phase: b.phase, v: +v.toFixed(1), lag: +Math.hypot(b.tx - b.x, b.ty - b.y).toFixed(2), st: b.st });
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt;
    if (pv) { const acc = Math.hypot(vx - pv[0], vy - pv[1]) / dt; if (acc > maxA) { maxA = acc; maxAWho = `${sid} t=${b.t.toFixed(2)} ${b.kind}/${b.phase}`; } }
    pv = [vx, vy];
  }
}
// group the fast frames into events (one man, consecutive frames)
const events = [];
for (const e of fast) {
  const l = events[events.length - 1];
  if (l && l.sid === e.sid && e.t - l.t1 < 0.05) { l.t1 = e.t; l.frames++; l.vmax = Math.max(l.vmax, e.v); l.lagMax = Math.max(l.lagMax, e.lag); }
  else events.push({ sid: e.sid, t0: e.t, t1: e.t, frames: 1, kind: e.kind, phase: e.phase, vmax: e.v, lagMax: e.lag, st: e.st });
}
const tevents = [];
for (const e of tfast) {
  const l = tevents[tevents.length - 1];
  if (l && l.sid === e.sid && e.t - l.t1 < 0.05) { l.t1 = e.t; l.frames++; l.vmax = Math.max(l.vmax, e.v); l.dist += e.d; }
  else tevents.push({ sid: e.sid, t0: e.t, t1: e.t, frames: 1, kind: e.kind, phase: e.phase, vmax: e.v, dist: e.d });
}
const report = {
  url, frames: trace.length, chanceCuts: cuts, men: per.size, kindsSeen: [...new Set(trace.map((f) => f.kind))],
  drawn: { maxSpeed: +maxV.toFixed(2), maxSpeedWho: maxVWho, maxAccel: +maxA.toFixed(1), maxAccelWho: maxAWho, framesOverSprint: fast.length, eventsOverSprint: events.length, snaps: snaps.length },
  target2d: { maxSpeed: +maxTV.toFixed(1), maxSpeedWho: maxTVWho, framesOverSprint: tfast.length, eventsOverSprint: tevents.length },
  events: events.slice(0, 80), snaps: snaps.slice(0, 80), targetEvents: tevents.filter((e) => e.dist < 60).slice(0, 80),
};
fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify({ ...report, events: report.events.slice(0, 25), snaps: report.snaps.slice(0, 25), targetEvents: report.targetEvents.slice(0, 25) }, null, 1));
