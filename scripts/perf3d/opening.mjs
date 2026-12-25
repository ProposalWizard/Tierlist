#!/usr/bin/env node
/**
 * THE FIRST BLACK SECONDS, SPLIT (25 Dec 2026): from the tap to the first picture of a story place, how long each part
 * took: the page's code, the place, the people, the props, the shaders, the first picture; and inside each part how
 * much was the processor working and how much was waiting for files.
 *
 *   node scripts/perf3d/opening.mjs --base=http://localhost:3129 --scene=rec-half [--net=4g|wifi|none] [--rate=1] [--draw=0]
 *
 * --again: then the match takes the screen for 8 s and the same place is built again (a story place only).
 * --rest: the place is set aside for 8 s and woken (director rest and wake). --pics=PATH with --draw=1: its picture before and after.
 * --part=people: what the processor did in that part, by function (needs a build with names or short code to read).
 * --net: a phone's line (4g = 12 Mbit/s, 60 ms away). --rate: a slower processor. --draw=0 passes over the drawing
 * itself, which this machine does without a graphics chip (a phone does not).
 */
import { chromium } from "playwright";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const base = flag("base", "http://localhost:3129"), url = flag("url", `/star-story-mode-dev?scene=${flag("scene", "rec-half")}&bare=1&q=${flag("q", "medium")}`);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
await ctx.addInitScript((q) => { localStorage.setItem("star-3d-quality", q); localStorage.setItem("kib-cookie-consent", "no"); }, flag("q", "medium"));
await ctx.addInitScript({ path: join(dirname(fileURLToPath(import.meta.url)), "glcount.js") });
await ctx.addInitScript((nd) => { window.__gl.noDraw = nd; performance.setResourceTimingBufferSize(2000); }, flag("draw", "0") === "0");
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
await cdp.send("Network.enable"); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 1000 });
const net = { "4g": [60, 12e6 / 8], wifi: [15, 50e6 / 8] }[flag("net", "none")];
if (net) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: net[0], downloadThroughput: net[1], uploadThroughput: net[1] / 3 });
await cdp.send("Emulation.setCPUThrottlingRate", { rate: +flag("rate", "1") });
await cdp.send("Profiler.start");
await p.goto(base + url, { waitUntil: "commit", timeout: 90000 });
await p.waitForFunction(() => window.__gl.firstBig !== null && performance.getEntriesByName("place:asked").length, null, { timeout: 150000, polling: 100 });
await p.waitForTimeout(300);
const one = await cdp.send("Profiler.stop"), pr = one.profile;
let again = null, rested = null;
if (process.argv.includes("--rest")) rested = await p.evaluate(async () => {
  const s = window.__story.stage, d = s.on.dir, g = window.__gl, m = (x) => +(x / 1048576).toFixed(1), mem = () => ({ pictures: m(g.tex), shapes: m(g.buf), shaders: g.progs });
  s.pause(true); d.frameSeek(1, performance.now()); const was = d && window.__cutsceneDebug.renderer.domElement.toDataURL("image/jpeg", 0.9), on = mem();
  d.rest(); await new Promise((r) => setTimeout(r, 8000)); const away = mem(), n = g.progs, t = performance.now();
  const ok = await d.wake(), ready = performance.now(); d.frameSeek(1, performance.now()); const end = performance.now();
  window.__pics = [was, window.__cutsceneDebug.renderer.domElement.toDataURL("image/jpeg", 0.9)];
  return { ok, on, away, back: mem(), newShaders: g.progs - n, wakeMs: Math.round(ready - t), firstPictureMs: Math.round(end - ready) };
});
if (rested && flag("pics", "")) { const fs = await import("node:fs"); (await p.evaluate(() => window.__pics)).forEach((x, i) => fs.writeFileSync(`${flag("pics", "")}-${i ? "after" : "before"}.jpg`, Buffer.from(x.split(",")[1], "base64"))); }
if (process.argv.includes("--again")) {
  again = await p.evaluate(async () => {
    const s = window.__story.stage, g = window.__gl, m = (x) => +(x / 1048576).toFixed(1), was = { pictures: m(g.tex), shapes: m(g.buf), shaders: g.progs, heap: m(performance.memory?.usedJSHeapSize ?? 0) };
    s.leave(); await new Promise((r) => setTimeout(r, 8000));
    const away = { pictures: m(g.tex), shapes: m(g.buf), shaders: g.progs, heap: m(performance.memory?.usedJSHeapSize ?? 0) };
    performance.clearMarks(); const t = performance.now(), n = g.progs, f = performance.getEntriesByType("resource").length;
    await s.back(); const end = performance.now();
    return { was, away, t, end, newShaders: g.progs - n, files: performance.getEntriesByType("resource").length - f, marks: performance.getEntriesByType("mark").filter((x) => x.name.startsWith("place:")).map((x) => [x.name.slice(6), x.startTime]) };
  });
}
const srcs = new Map(), wantPart = flag("part", "");
if (wantPart) { await cdp.send("Debugger.enable"); for (const id of new Set(pr.nodes.map((n) => n.callFrame.scriptId))) if (id !== "0") srcs.set(id, (await cdp.send("Debugger.getScriptSource", { scriptId: id }).catch(() => ({ scriptSource: "" }))).scriptSource.split("\n")); }
const got = await p.evaluate(() => ({ now: performance.now(), first: window.__gl.firstBig, marks: performance.getEntriesByType("mark").filter((m) => m.name.startsWith("place:")).map((m) => [m.name.slice(6), m.startTime]), files: performance.getEntriesByType("resource").map((r) => [r.name.split("/").slice(-1)[0].split("?")[0], r.startTime, r.responseEnd, r.encodedBodySize]) }));
await b.close();
// the profile's clock against the page's: both end together
const busy = []; { const node = new Map(pr.nodes.map((n) => [n.id, n])); let t = pr.startTime; const end = pr.endTime / 1000; pr.samples.forEach((id, i) => { t += pr.timeDeltas[i]; const f = node.get(id).callFrame; if (f.functionName !== "(idle)" && f.functionName !== "(program)") busy.push([t / 1000 - end + got.now, pr.timeDeltas[i] / 1000, id]); }); }
const work = (a, z) => busy.reduce((s, [t, d]) => s + (t >= a && t < z ? d : 0), 0);
const seen = new Set(), first = got.marks.filter(([n]) => !seen.has(n) && seen.add(n));
let at = 0; const rows = [];
for (const [n, t] of [...first.filter(([, t]) => t <= got.first), ["first picture", got.first]]) { const files = got.files.filter(([, , e]) => e > at && e <= t); rows.push({ part: n, s: +((t - at) / 1000).toFixed(2), working: +(work(at, t) / 1000).toFixed(2), files: files.length, KB: Math.round(files.reduce((x, f) => x + f[3], 0) / 1024) }); at = t; }
console.table(rows); console.log("tap to first picture", (got.first / 1000).toFixed(2), "s;", got.files.length, "files", Math.round(got.files.reduce((x, f) => x + f[3], 0) / 1024), "KB");
if (process.argv.includes("--files")) console.log(got.files.sort((a, c) => c[3] - a[3]).slice(0, 25).map((f) => `${Math.round(f[3] / 1024)} KB ${f[0]} ${Math.round(f[1])}-${Math.round(f[2])}`).join("\n"));
if (rested) console.log("\nSET ASIDE 8 s, then back:", JSON.stringify(rested));
if (wantPart) {
  const k = first.findIndex(([n]) => n === wantPart), a = first[k - 1][1], z = first[k][1];
  const node = new Map(pr.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of pr.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const key = (id) => { const c = node.get(id).callFrame; return `${c.scriptId}:${c.lineNumber}:${c.columnNumber}:${c.functionName}`; }, incl = new Map(), self = new Map();
  for (const [t, d, id] of busy) if (t >= a && t < z) { self.set(key(id), (self.get(key(id)) ?? 0) + d); const did = new Set(); for (let x = id; x; x = up.get(x)) { const q = key(x); if (!did.has(q)) { did.add(q); incl.set(q, (incl.get(q) ?? 0) + d); } } }
  const show = (m, n) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map(([q, d]) => { const [sid, l, c, f] = q.split(":"); return `${Math.round(d)} ms ${f} | ${(srcs.get(sid)?.[+l] ?? "").slice(+c, +c + 130)}`; }).join("\n");
  console.log(`\nWITH WHAT IT CALLS\n${show(incl, 34)}\n\nITSELF\n${show(self, 14)}`);
}
if (again) {
  let from = again.t; const rows = []; for (const [n, t] of [...again.marks, ["first picture", again.end]]) { rows.push({ part: n, s: +((t - from) / 1000).toFixed(2) }); from = t; }
  console.log("\nBUILT AGAIN after 8 s away:", ((again.end - again.t) / 1000).toFixed(2), "s;", again.newShaders, "shaders,", again.files, "files. In memory (MB) while on:", JSON.stringify(again.was), "while away:", JSON.stringify(again.away)); console.table(rows);
}
