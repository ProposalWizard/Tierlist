#!/usr/bin/env node
/**
 * EVERY 3D PLACE, COUNTED IN THE REAL SITE (25 Dec 2026): what it draws, what it holds in graphics memory, what it
 * downloads, and how long the page's own work takes on a slowed-down processor. Runs against a production build
 * (`next build` + `next start`), so the numbers are the shipped code's.
 *
 *   node scripts/perf3d/places.mjs --base=http://localhost:3129 --places=rec,kitchen --q=medium --size=390x844 \
 *        --repeats=3 --out=results.jsonl [--shots=DIR] [--label=after] [--prof] [--what]
 * --what: which things the triangles belong to (first picture pass and shadow pass apart).
 * --prof: what the slow frames spend their time in (the code's own words, as built).
 *
 * Build it so a signed-out visitor can open the test pages: NEXT_PUBLIC_STAR_OFFLINE_DEV=1 (never on a live site).
 *
 * How to read it
 *  - draws, triangles, pictures (MB): counted at WebGL itself (glcount.js). True on any phone at the same quality.
 *  - ms a frame: the page's own work (the processor), with the drawing passed over. It is measured as processor time
 *    at full speed, then multiplied by 4 and 6 for a slower phone: other work on this machine barely moves it.
 *    (--throttle=4 slows the page for real instead: only on a quiet machine, a busy one makes it nonsense.)
 *  - This machine has no graphics chip. Nothing here says how fast a phone draws. scripts/perf-report.mts does.
 */
import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const base = flag("base", "http://localhost:3129"), q = flag("q", "medium"), label = flag("label", "after");
const [W, H] = flag("size", "390x844").split("x").map(Number);
const throttles = flag("throttle", "1").split(",").filter(Boolean).map(Number), repeats = +flag("repeats", "3"), secs = +flag("secs", "4");
const out = flag("out", ""), shots = flag("shots", "");

const clickText = (t) => async (p) => { await p.evaluate((t) => { [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === t)?.click(); }, t); };
const until = (f, ms = 60000) => async (p) => { await p.waitForFunction(f, null, { timeout: ms, polling: 200 }); };
const story = (scene) => ({ url: `/star-story-mode-dev?scene=${scene}&bare=1` });
/** Every place: its page, and what to press to be in it as a player is. */
export const PLACES = {
  "match-aim": { url: "/star-live-chances-dev?x=1", steps: [until(() => window.__starMatch?.phase), clickText("Live: Off (the game as now)"), clickText("No build-up (a made-up pass)"), until(() => window.__starMatch?.phase?.() === "aim" && document.querySelector('[data-career-3d="ready"]'))] },
  "match-dribble": { url: "/star-live-chances-dev?x=1", steps: [until(() => window.__starMatch?.phase), clickText("Live: Off (the game as now)"), clickText("No build-up (a made-up pass)"), until(() => window.__starMatch?.phase?.() === "aim" && document.querySelector('[data-career-3d="ready"]')),
    async (p) => { await p.evaluate(() => window.__starMatch.dribble()); await p.waitForTimeout(1500); await p.evaluate(() => { [...document.querySelectorAll("button")].find((b) => /^tap to start$/i.test(b.innerText.trim()))?.click(); }); await p.waitForTimeout(2500); }] },
  talk: { url: "/star-talk3d-dev?play=0&shot=1" },
  canteen: { url: "/star-talk3d-dev?play=1&shot=1" },
  garden: { url: "/star-garden3d-dev?bare=1" },
  "garden-new": { url: "/star-garden3d-dev?bare=1&rec=1" },
  house: { url: "/star-home3d-dev?bare=1" },
  shop: { url: "/star-shop3d-dev?bare=1" },
  casino: { url: "/star-garden3d-dev?bare=1&place=casino" },
  rec: story("rec-half"), street: story("roof"), kitchen: story("call"), cage: story("cage1"),
  carwash: story("carwash"), busstop: story("chips"), ground: story("gate"), carpark: story("radio"), van: story("van-home"),
  "dressing-room": story("peg"), office: story("paper"), lounge: story("telly"), pub: story("grill"), press: story("press"), tunnel: story("tunnel1"), "story-canteen": story("machine"), pitch: story("after"),
};
const names = flag("places", Object.keys(PLACES).join(",")).split(",");
const mb = (b) => +(b / 1048576).toFixed(1);
const pct = (a, k) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * k))] : null; };
const load = () => +os.loadavg()[0].toFixed(1);

async function frames(cdp, p, rate, ms) {
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await p.waitForTimeout(700);
  const ev = [], on = (e) => ev.push(...e.value);
  cdp.on("Tracing.dataCollected", on);
  await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["devtools.timeline", "toplevel"], excludedCategories: ["*"], recordMode: "recordUntilFull" } });
  const f0 = await p.evaluate(() => window.__gl.frames.length);
  await p.waitForTimeout(ms);
  const drawn = await p.evaluate((n) => window.__gl.frames.length - n, f0);
  const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.end"); await done;
  cdp.off("Tracing.dataCollected", on);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  // every animation callback of one screen frame belongs to the same task start; add those up
  const tids = {}; for (const e of ev) if (e.name === "FireAnimationFrame") tids[`${e.pid}:${e.tid}`] = (tids[`${e.pid}:${e.tid}`] ?? 0) + 1;
  const main = Object.entries(tids).sort((a, b) => b[1] - a[1])[0]?.[0];
  const mine = ev.filter((e) => e.ph === "X" && `${e.pid}:${e.tid}` === main).sort((a, b) => a.ts - b.ts);
  const tasks = mine.filter((e) => e.name.endsWith("RunTask")), raf = mine.filter((e) => e.name === "FireAnimationFrame");
  const per = []; let ti = 0;
  if (tasks.length) for (const t of tasks) { let has = false; while (ti < raf.length && raf[ti].ts < t.ts) ti++; while (ti < raf.length && raf[ti].ts < t.ts + t.dur) { has = true; ti++; } if (has) per.push([(t.tdur ?? t.dur) / 1000, t.dur / 1000]); }
  else for (const r of raf) per.push([(r.tdur ?? r.dur) / 1000, r.dur / 1000]);
  const cpu = per.map((x) => x[0]), wall = per.map((x) => x[1]);
  return { med: pct(cpu, 0.5), p95: pct(cpu, 0.95), wallMed: pct(wall, 0.5), n: per.length, drawn, threadTime: tasks[0]?.tdur !== undefined };
}

/** The frames over 3 times the usual: which code they are in, by the bit of source at each spot. */
async function profile(cdp, p) {
  await cdp.send("Debugger.enable"); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 250 });
  await cdp.send("Profiler.start"); await p.waitForTimeout(5000);
  const { profile: pr } = await cdp.send("Profiler.stop");
  const node = new Map(pr.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of pr.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  // stretches without idle are one piece of work
  const runs = []; let cur = null, t = pr.startTime;
  pr.samples.forEach((id, i) => { t += pr.timeDeltas[i]; const f = node.get(id).callFrame.functionName; if (f === "(idle)" || f === "(program)") { if (cur) runs.push(cur); cur = null; } else { cur ??= { a: t, ids: [] }; cur.b = t; cur.ids.push([id, pr.timeDeltas[i]]); } });
  if (cur) runs.push(cur);
  const len = runs.map((r) => (r.b - r.a) / 1000), med = pct(len.filter((x) => x > 1), 0.5), slow = runs.filter((r) => (r.b - r.a) / 1000 > Math.max(12, med * 3));
  const self = new Map(), incl = new Map();
  for (const r of slow) for (const [id, dt] of r.ids) { self.set(id, (self.get(id) ?? 0) + dt); const seen = new Set(); for (let k = id; k; k = up.get(k)) { const c = node.get(k).callFrame, key = `${c.scriptId}:${c.lineNumber}:${c.columnNumber}:${c.functionName}`; if (!seen.has(key)) { seen.add(key); incl.set(key, (incl.get(key) ?? 0) + dt); } } }
  const src = new Map(), say = async (key) => { const [sid, l, c, f] = key.split(":"); if (sid === "0") return f; if (!src.has(sid)) src.set(sid, (await cdp.send("Debugger.getScriptSource", { scriptId: sid })).scriptSource.split("\n")); return `${f}| ${src.get(sid)[+l]?.slice(+c, +c + 150)}`; };
  const byKey = new Map(); for (const [id, x] of self) { const c = node.get(id).callFrame, k = `${c.scriptId}:${c.lineNumber}:${c.columnNumber}:${c.functionName}`; byKey.set(k, (byKey.get(k) ?? 0) + x); }
  const top = async (m, n) => { const o = []; for (const [k, x] of [...m].sort((a, b) => b[1] - a[1]).slice(0, n)) o.push(`${(x / 1000 / Math.max(1, slow.length)).toFixed(1)}ms ${await say(k)}`); return o; };
  return { usual: +(med ?? 0).toFixed(1), slow: slow.length, at: slow.map((r) => [Math.round((r.a - pr.startTime) / 1000), Math.round((r.b - r.a) / 1000)]).slice(0, 30), incl: await top(incl, 22), self: await top(byKey, 12) };
}

/** (in the page) Every drawn thing of one picture: its name, whose it is, triangles, times drawn. */
async function whatsDrawn() {
  const rows = new Map(), undo = [];
  const label = (o) => { const up = []; for (let k = o; k && !k.isScene; k = k.parent) if (k.name) up.push(k.name); const m = Array.isArray(o.material) ? o.material[0] : o.material; return `${up.slice(0, 3).join(" < ") || "(no name)"} [${o.type}${o.isInstancedMesh ? " x" + o.count : ""}, ${m?.name || m?.type}]`; };
  const add = (o, kind, group) => { const g = o.geometry, all = g.index ? g.index.count : g.attributes.position?.count ?? 0, n = Math.min(group ? group.count : all, g.drawRange.count, all) / 3 * (o.isInstancedMesh ? o.count : 1); const k = kind + " " + label(o), r = rows.get(k) ?? [0, 0]; r[0] += Math.round(n); r[1]++; rows.set(k, r); };
  for (const s of window.__scenes) s.traverse((o) => { if (!o.geometry) return; const a = o.onBeforeRender, b = o.onBeforeShadow; o.onBeforeRender = function (r, sc, c, g, m, gr) { add(o, "seen", gr); return a.call(this, r, sc, c, g, m, gr); }; o.onBeforeShadow = function (r, o2, c, sc, g, m, gr) { add(o, "shadow", gr); return b.apply(this, arguments); }; undo.push(() => { o.onBeforeRender = a; o.onBeforeShadow = b; }); });
  const f = window.__gl.frames.length; while (window.__gl.frames.length === f) await new Promise((r) => setTimeout(r, 1));
  rows.clear(); const f1 = window.__gl.frames.length; while (window.__gl.frames.length < f1 + 1) await new Promise((r) => setTimeout(r, 0));
  undo.forEach((u) => u());
  return [...rows].map(([k, [n, d]]) => [n, d, k]).sort((a, b) => b[0] - a[0]).slice(0, 60);
}

async function one(name) {
  const pl = PLACES[name], b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-precise-memory-info", "--js-flags=--expose-gc"] });
  try {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: W < 900 ? 3 : 1, hasTouch: W < 900, isMobile: W < 900, ...(W < 900 ? { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36" } : {}) });
    await ctx.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); localStorage.setItem("star-look-match-3d", "on"); localStorage.setItem("kib-cookie-consent", "no"); } catch { /* private */ } }, q);
    await ctx.addInitScript(() => { const seen = (window.__scenes = []); window.__THREE_DEVTOOLS__ = new EventTarget(); window.__THREE_DEVTOOLS__.addEventListener("observe", (e) => { if (e.detail?.isScene) seen.push(e.detail); }); });
    await ctx.addInitScript({ path: join(HERE, "glcount.js") });
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), errs = [];
    p.on("pageerror", (e) => errs.push(String(e.message).slice(0, 160)));
    await cdp.send("Network.enable");
    let bytes = 0, files = 0; cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; files++; });
    // (with --shots the load is really drawn: a place's sky light is MADE by drawing while it loads, and passed over it is
    // black, so every picture came out with a near-black pitch: 25 Dec 2026)
    await ctx.addInitScript((shots) => { window.__gl.noDraw = !shots;
      const look = () => { if (window.__gl.firstBig !== null) { const c = document.querySelector("[data-loading-section]"); if (!c || getComputedStyle(c).visibility === "hidden" || +getComputedStyle(c).opacity < 0.5) { window.__shown = performance.now(); return; } } setTimeout(look, 50); }; look(); }, !!shots);
    const t0 = Date.now();
    await p.goto(`${base}${pl.url}&gov=0&q=${q}`, { waitUntil: "domcontentloaded", timeout: 90000 });
    await p.evaluate(() => { [...document.querySelectorAll("button")].find((x) => /^No thanks$/i.test(x.innerText.trim()))?.click(); });
    for (const s of pl.steps ?? []) await s(p);
    await p.waitForFunction(() => window.__gl.firstBig !== null, null, { timeout: 90000, polling: 200 });
    // settled: nothing new built or downloaded for 2.5 s
    let last = "", still = 0;
    for (let i = 0; i < 60 && still < 5; i++) { const s = `${await p.evaluate(() => `${window.__gl.progs}:${Math.round(window.__gl.tex / 1e5)}`)}:${files}`; still = s === last ? still + 1 : 0; last = s; await p.waitForTimeout(500); }
    if (shots) await p.evaluate(() => { window.__gl.noDraw = true; });
    const at = await p.evaluate(() => { const g = window.__gl; const f = g.frames.slice(-90); return { f, tex: g.tex, texPeak: g.texPeak, buf: g.buf, rb: g.rb, progs: g.progs, live: g.live(), made: g.made, shown: Math.round(window.__shown ?? -1), firstBig: Math.round(g.firstBig), long: g.long, heap: performance.memory?.usedJSHeapSize ?? 0, pr: [...document.querySelectorAll("canvas")].map((c) => `${c.width}x${c.height}`).slice(0, 4) }; });
    const d = at.f.map((x) => x[1]), t = at.f.map((x) => x[2]);
    const r = { label, place: name, q, size: `${W}x${H}`, draws: pct(d, 0.5), drawsMax: Math.max(...d), tris: pct(t, 0.5), texMB: mb(at.tex), texPeakMB: mb(at.texPeak), bufMB: mb(at.buf), rbMB: mb(at.rb), heapMB: mb(at.heap), shaders: at.progs, contexts: at.live, canvases: at.pr,
      netMB: mb(bytes), files, shownMs: at.shown, blockedMs: at.long.filter(([s]) => s < at.shown).reduce((a, [, x]) => a + x, 0), worstBlockMs: Math.max(0, ...at.long.map((x) => x[1])), settleS: Math.round((Date.now() - t0) / 1000) };
    for (const k of throttles) { const xs = []; for (let i = 0; i < repeats; i++) xs.push(await frames(cdp, p, k, secs * 1000)); xs.sort((a, b) => a.med - b.med); const m = xs[Math.floor(xs.length / 2)]; const o = { med: +m.med.toFixed(1), p95: +pct(xs.map((x) => x.p95), 0.5).toFixed(1), runs: xs.map((x) => +x.med.toFixed(1)), wall: +m.wallMed.toFixed(1), frames: m.n, thread: m.threadTime };
      if (k === 1) for (const n of [4, 6]) r[`ms${n}x`] = [+(m.med * n).toFixed(1), +(pct(xs.map((x) => x.p95), 0.5) * n).toFixed(1)];
      r[`ms${k}`] = o; }
    r.load = load();
    if (process.argv.includes("--what")) r.what = await p.evaluate(whatsDrawn);
    if (process.argv.includes("--prof")) r.slow = await profile(cdp, p);
    if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.evaluate(() => { window.__gl.noDraw = false; }); await p.waitForTimeout(2500); await p.screenshot({ path: join(shots, `${label}-${name}-${q}-${W}.png`), timeout: 60000 }).catch((e) => errs.push("shot: " + e.message.slice(0, 80))); }
    if (errs.length) r.errs = [...new Set(errs)].slice(0, 3);
    return r;
  } finally { await b.close(); }
}
for (const n of names) {
  if (!PLACES[n]) { console.error("no such place:", n); continue; }
  const r = await one(n).catch((e) => ({ label, place: n, q, size: `${W}x${H}`, failed: String(e.message).slice(0, 300) }));
  console.log(JSON.stringify(r)); if (out) fs.appendFileSync(out, JSON.stringify(r) + "\n");
}
