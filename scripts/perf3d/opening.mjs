#!/usr/bin/env node
/**
 * THE FIRST BLACK SECONDS, SPLIT (25 Dec 2026): from the tap to the first picture of a story place, how long each part
 * took: the page's code, the place, the people, the props, the shaders, the first picture; and inside each part how
 * much was the processor working and how much was waiting for files.
 *
 *   node scripts/perf3d/opening.mjs --base=http://localhost:3129 --scene=rec-half [--net=4g|wifi|none] [--rate=1] [--draw=0]
 *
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
const { profile: pr } = await cdp.send("Profiler.stop");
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
