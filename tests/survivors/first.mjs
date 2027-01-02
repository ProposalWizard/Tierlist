/**
 * Somebody's very first match, with a real thumb on the glass (or real keys): no help from the rules. Takes a picture each time a new tip shows.
 * Then an old save from before the new name is opened, and the frame rate is measured with the pitch as full as it gets.
 *   node tests/survivors/first.mjs --at=http://localhost:3312 --pics=<folder> [--pc] [--only=first,save,rate]
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, at = arg("at", "http://localhost:3312"), pics = arg("pics", "/tmp"), pc = process.argv.includes("--pc"), only = arg("only", "first,save,rate").split(","), n = pc ? "pc" : "phone";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), wrong = [];
const fresh = async (save) => { const ctx = await browser.newContext(pc ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.on("pageerror", (e) => wrong.push(String(e))); if (save) await ctx.addInitScript((s) => { if (!localStorage.getItem("kib-last-man-on")) localStorage.setItem("kib-last-man-on", s); }, JSON.stringify(save)); const t = Date.now(); await page.goto(`${at}/?test`); await page.waitForFunction(() => window.sv?.get().up); return { ctx, page, ms: Date.now() - t }; };

if (only.includes("first")) {
  const { ctx, page, ms } = await fresh(); assert.equal(await page.evaluate(() => window.sv.get().screen), "play", "straight on to the pitch"); console.log(`on the pitch after ${ms} ms`);
  const cdp = await ctx.newCDPSession(page), held = new Set(); let down = false; const seen = new Set(), from = Date.now();
  const thumb = async (x, y) => { const d = Math.hypot(x, y) || 1, p = { x: 195 + (x / d) * 50, y: 650 + (y / d) * 50 }; if (!down) { await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 195, y: 650 }] }); down = true; } await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [p] }); };
  const keys = async (x, y) => { const d = Math.hypot(x, y) || 1, want = new Set([x / d > 0.38 && "d", x / d < -0.38 && "a", y / d > 0.38 && "s", y / d < -0.38 && "w"].filter(Boolean)); for (const k of held) if (!want.has(k)) { await page.keyboard.up(k); held.delete(k); } for (const k of want) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); } };
  const off = async () => { if (down) { await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); down = false; } for (const k of held) await page.keyboard.up(k); held.clear(); };
  while (Date.now() - from < 85_000) {
    const s = await page.evaluate(() => { const g = window.sv, r = g.run, s = g.get(), h = r.hero; let to = null, d = 1e9; if (s.hint === "goal") to = { x: r.goal.x - h.x, y: r.goal.y - 7 - h.y }; else for (const l of r.loot) if (l.on && (s.hint !== "golden" || l.what === 7)) { const k = Math.hypot(l.x - h.x, l.y - h.y); if (k < d) { d = k; to = { x: l.x - h.x, y: l.y - h.y }; } } return { t: r.t, hint: s.hint, phase: r.phase, learnt: s.save.learnt, to, end: !!s.end }; });
    const key = s.phase === "level" ? "card" : s.phase === "bag" ? "bag" : s.hint; if (key && !seen.has(key)) { seen.add(key); console.log(`${((Date.now() - from) / 1000).toFixed(1)} s on the clock on the wall, ${s.t.toFixed(1)} s of play: tip "${key}"`); await page.waitForTimeout(250); await page.screenshot({ path: `${pics}/first-${key}-${n}.png` }); }
    if (s.end || (s.learnt.includes("goal") && s.learnt.includes("golden") && s.learnt.includes("pick"))) { console.log("learnt", s.learnt.join(", "), `after ${s.t.toFixed(0)} s of play`, s.end ? "(and then it was over)" : ""); break; }
    if (s.phase === "level") { await off(); await page.waitForTimeout(300); const c = page.locator(".sv-card").first(); if (pc) await page.keyboard.press("1"); else await c.tap({ timeout: 5000 }).catch(() => {}); } else if (s.phase === "bag") { await off(); await page.locator(".sv-bag .sv-go").click({ timeout: 5000 }).catch(() => {}); } else if (s.to) await (pc ? keys : thumb)(s.to.x, -s.to.y); await page.waitForTimeout(60);
  }
  await off(); assert(["run", "ball"].every((k) => seen.has(k)), "the first two tips were seen"); await ctx.close();
}
if (only.includes("save")) {
  // the very first shape of a save: none of the later parts
  const old = { v: 1, cash: 512, better: { power: 2 }, feats: { goals: 4, downs: 3000, bosses: 1, minutes: 400 }, who: "sonny", played: 3, best: 210, won: 0, met: ["sonny"] }, { ctx, page } = await fresh(old);
  const s = await page.evaluate(() => window.sv.get()); assert.equal(s.screen, "club"); assert.equal(s.save.cash, 512); assert.equal(s.save.better.power, 2); assert.equal(s.save.ground ?? "park", "park"); assert.equal(await page.locator("h1").innerText(), "Tackle Storm"); assert.equal(await page.title(), "Tackle Storm");
  await page.evaluate(() => { const g = window.sv; g.buy("stamina"); g.play(); g.leave(); }); await page.reload(); await page.waitForFunction(() => window.sv?.get().up); const b = await page.evaluate(() => window.sv.get().save); assert.equal(b.played, 4); assert.equal(b.better.stamina, 1); assert.equal(b.better.power, 2); console.log("an old save opens, buys, plays and is still there"); await ctx.close();
}
if (only.includes("rate")) {
  const { ctx, page } = await fresh({ v: 1, cash: 0, better: {}, feats: { goals: 0, downs: 0, bosses: 0, minutes: 0 }, who: "sonny", played: 4, best: 0, won: 0, met: [] });
  await page.evaluate(({ T }) => { const g = window.sv; g.play(); const s = document.createElement("script"); void s; window.T = T; }, { T: 420 });
  const r = await page.evaluate(async () => { const g = window.sv, r = g.run, th = new window.SvThumb(0.8, 5); let k = 0; while (r.t < 440 && k++ < 90000) { th.step(r); r.heard = 0; r.wait = false; r.hero.hp = r.hero.max; r.hero.safe = 1; if (r.t > 300 && r.n > 300 && r.phase === "play" && r.boss) break; r.step(); } g.auto = (q) => { th.step(q); q.hero.hp = q.hero.max; q.hero.safe = 1; if (q.phase !== "play") th.step(q); }; setInterval(() => { if (r.phase !== "play") th.step(r); }, 50); g.sync(); g.stage.jump(); g.stage.setQuality("high"); await new Promise((q) => setTimeout(q, 1500)); const c = g.cost; c.rules = c.draw = c.n = 0; let most = 0; const t0 = performance.now(); while (performance.now() - t0 < 9000) { most = Math.max(most, r.n); await new Promise((q) => setTimeout(q, 60)); } const out = { rules: c.rules / c.n, draw: c.draw / c.n, n: c.n, fps: c.n / ((performance.now() - t0) / 1000), most, t: r.t, info: g.stage.info }; return out; });
  console.log(`${n}: ${r.most} men on the pitch at ${r.t.toFixed(0)} s. Each picture: rules ${r.rules.toFixed(1)} ms, handing it to the graphics card ${r.draw.toFixed(1)} ms; ${r.info.calls} draws, ${r.info.triangles} triangles. With no graphics card at all: ${r.fps.toFixed(1)} pictures a second, ${r.info.quality}`);
  await page.screenshot({ path: `${pics}/full-${n}.png` }); await ctx.close();
}
assert.deepEqual(wrong, []); console.log("ok"); await browser.close();
