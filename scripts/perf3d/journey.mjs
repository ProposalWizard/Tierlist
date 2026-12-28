#!/usr/bin/env node
/**
 * A LONG WALK THROUGH THE PLACES (25 Dec 2026): does the memory come back, and where does the picture freeze?
 * Against a production build, like places.mjs (read its header).
 *
 *   node scripts/perf3d/journey.mjs story --base=http://localhost:3129 --ch=3 --q=medium --max=100
 *     a whole chapter of story mode, answered and tapped through at --pace ms a tap (matches are passed over)
 *   node scripts/perf3d/journey.mjs scenes --list=rec-half,roof,call,cage1 --times=20
 *     the same few places again and again, one chapter page after another, in one tab
 *
 * After every change of place, one line: live WebGL contexts, pictures and shapes held (MB), the page's own memory
 * after a clean-up (MB), and every block of more than --over ms with what WebGL was doing in it.
 */
import { chromium } from "playwright";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const mode = process.argv[2] ?? "story", base = flag("base", "http://localhost:3129"), q = flag("q", "medium"), pace = +flag("pace", "350"), max = +flag("max", "100"), rate = +flag("rate", "1"), over = +flag("over", "100");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-precise-memory-info"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36" });
await ctx.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); localStorage.setItem("kib-cookie-consent", "no"); } catch { /* private */ } }, q);
await ctx.addInitScript({ path: join(HERE, "glcount.js") });
await ctx.addInitScript(() => { window.__gl.noDraw = true; });
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), errs = [];
p.on("pageerror", (e) => errs.push("PAGE " + String(e.message).slice(0, 200)));
p.on("console", (m) => { if (/\[story\]|WebGL|context/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
const mb = (x) => +(x / 1048576).toFixed(1);
const read = async (since) => {
  await cdp.send("HeapProfiler.collectGarbage");
  const h = await cdp.send("Runtime.getHeapUsage");
  return p.evaluate(([since, over, heap]) => { const g = window.__gl, r = window.__cutsceneDebug?.renderer?.info;
    const long = g.long.filter(([s, d]) => s >= since && d >= over).map(([s, d]) => { const w = {}; for (const [t, n, x] of g.blocks) if (t >= s && t < s + d) w[n] = (w[n] ?? 0) + x; return [s, d, w]; });
    return { t: Math.round(performance.now()), ctx: g.live(), made: g.made, tex: g.tex, buf: g.buf, rb: g.rb, heap, geos: r?.memory.geometries, texs: r?.memory.textures, progs: r?.programs?.length, dom: document.getElementsByTagName("*").length, long }; }, [since, over, h.usedSize]);
};
const line = (name, r) => console.log(JSON.stringify({ at: name, s: +(r.t / 1000).toFixed(1), ctx: r.ctx, made: r.made, texMB: mb(r.tex), bufMB: mb(r.buf), rbMB: mb(r.rb), heapMB: mb(r.heap), geos: r.geos, texs: r.texs, progs: r.progs, dom: r.dom, long: r.long }));
const T0 = Date.now(), left = () => max * 1000 - (Date.now() - T0);
const st = () => p.evaluate(() => { const s = window.__story; return s ? { scene: s.view?.scene?.id ?? "", waiting: s.waiting, live: document.querySelector(".sty-play")?.getAttribute("data-3d") ?? "" } : { scene: "", waiting: "", live: "", page: document.querySelector("[data-story-mode]")?.getAttribute("data-story-mode") ?? "" }; });
const goOn = () => p.evaluate(() => { const s = window.__story; if (!s) return; if (s.waiting === "answer") { const a = s.view.answers?.find((x) => !x.silent && !x.locked) ?? s.view.answers?.[0]; if (a) s.pick(a.id); }
  else if (s.waiting === "match") { const m = s.view.match; s.match(Object.fromEntries((m?.moments ?? []).map((x) => [x.id, true]))); } else s.next(); });
let since = 0;
if (mode === "story") {
  await p.goto(`${base}/star-story-mode-dev?ch=${flag("ch", "3")}&bare=1&gov=0`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  let was = "";
  while (left() > 0) {
    const s = await st();
    if (await p.evaluate(() => document.querySelector("[data-story-mode]")?.getAttribute("data-story-mode") === "chapter-end")) { line("chapter end", await read(since)); break; }
    if (s.scene && s.scene !== was && s.live === "1") { await p.waitForTimeout(600); const r = await read(since); since = r.t; line(s.scene, r); was = s.scene; }
    await goOn(); await p.waitForTimeout(pace);
  }
} else {
  const list = flag("list", "rec-half,roof,call,cage1").split(","), times = +flag("times", "20");
  await p.goto(`${base}/star-story-mode-dev?scene=${list[0]}&bare=1&gov=0`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await p.waitForFunction(() => document.querySelector('.sty-play[data-3d="1"]'), null, { timeout: 60000, polling: 200 });
  await p.waitForTimeout(1000); let r = await read(0); since = r.t; line(list[0], r);
  for (let i = 1; i <= times && left() > 0; i++) {
    const id = list[i % list.length];
    // the same tab, the next place through the page's own address, as a tap on another scene does
    await p.evaluate((id) => { const pl = window.__story.player; const book = pl.o.book, sc = book.scenes[id]; pl.play({ ...pl.st, scene: id, chapter: sc.chapter, at: 0, }); }, id);
    await p.waitForTimeout(300);
    const ok = await p.waitForFunction((id) => window.__story.view?.scene?.id === id && document.querySelector('.sty-play[data-3d="1"]'), id, { timeout: 30000, polling: 200 }).then(() => true).catch(() => false);
    await p.waitForTimeout(3500); // (what the last place held is let go after 3 s)
    r = await read(since); since = r.t; line(`${i} ${id}${ok ? "" : " (did not open)"}`, r);
  }
}
if (errs.length) console.log("SAID", [...new Set(errs)].slice(0, 8).join(" | "));
await b.close();
