/**
 * Plays the club builder in a real browser at phone size with real touches, and takes pictures.
 *   node tools/club/page.mjs --tools=<esbuild folder> --out=<folder> --serve=3121 &
 *   node tests/club/play.mjs --at=http://localhost:3121 --pics=<folder> [--boxes] [--sharp]
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, at = arg("at", "http://localhost:3121"), pics = arg("pics", "/tmp/club-pics"), url = `${at}?test&low${process.argv.includes("--boxes") ? "&boxes" : ""}`;
fs.mkdirSync(pics, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: process.argv.includes("--sharp") ? 2 : 1, hasTouch: true, isMobile: true })).newPage(), wrong = [];
page.on("pageerror", (e) => wrong.push(String(e))); page.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.text())) wrong.push(m.text()); });
const cdp = await page.context().newCDPSession(page), wait = (ms) => page.waitForTimeout(ms), snap = (n) => page.screenshot({ path: path.join(pics, `${n}.png`) });
const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
const tap = async (x, y) => { await touch("touchStart", [[x, y]]); await wait(40); await touch("touchEnd", []); await wait(160); };
const drag = async (a, b, { hold = 0, steps = 14 } = {}) => { await touch("touchStart", [a]); await wait(hold || 20); for (let i = 1; i <= steps; i++) { await touch("touchMove", [[a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps]]); await wait(16); } await wait(60); await touch("touchEnd", []); await wait(120); };
const press = async (sel) => { const r = await page.locator(sel).first().boundingBox(); assert(r, `no ${sel}`); assert(r.x >= 0 && r.y >= 0 && r.x + r.width <= 390.5 && r.y + Math.min(r.height, 40) <= 664.5, `${sel} is off the screen`); await tap(r.x + r.width / 2, r.y + Math.min(r.height / 2, 40)); };
const S = () => page.evaluate(() => { const s = window.club.get(), c = s.club; return { cash: c.cash, talent: c.talent, tickets: c.tickets, sel: s.sel, sheet: s.sheet, placing: s.placing, lesson: s.lesson?.id ?? null, stadium: c.buildings.find((b) => b.type === "stadium").level, kinds: c.buildings.map((b) => ({ id: b.id, type: b.type, x: b.x, y: b.y, level: b.level, job: !!b.job })), men: c.players.sunday, toast: s.toast?.text, away: !!s.away, party: s.party, trip: s.trip?.phase ?? null }; });
const spot = (id) => page.evaluate((id) => { const g = window.club, v = g.test.view, b = g.test.club.buildings.find((k) => k.id === id) ?? g.test.club.obstacles.find((k) => k.id === id), t = v.top(String(id)); const [w, h] = g.test.foot(b.type), p = v.project(b.x + w / 2, b.y + h / 2, Math.min(0.6, t / 2)); return [p.x, p.y]; }, id);
const cam = () => page.evaluate(() => window.club.test.view.camera.get()), jump = (s) => page.evaluate((s) => window.club.skip(s / 3600), s), ok = (m) => console.log(`ok  ${m}`);

await page.goto(url); await page.waitForFunction(() => window.club?.get().up, null, { timeout: 90000 }); await wait(1300); await snap("01-first");
assert.equal((await S()).lesson, "attack"); await press('[data-aim="build"]'); assert.equal((await S()).sheet, "build"); await wait(500); await snap("02-build-menu");
await press('[data-aim="buy-turnstiles"]'); await wait(500); let s = await S(); assert(s.placing?.ok); await snap("03-placing");

// Carry it: the building follows the finger, the camera stays still.
const ghostAt = () => page.evaluate(() => { const g = window.club, p = g.get().placing, q = g.test.view.project(p.x + 1.5, p.y + 1.5, 1); return [q.x, q.y]; });
let a = await ghostAt(), before = await cam(); await drag(a, [a[0] + 60, a[1] - 40]); let p2 = (await S()).placing; assert(p2.x !== s.placing.x || p2.y !== s.placing.y, "did not move"); let now = await cam(); assert(Math.hypot(now.x - before.x, now.y - before.y) < 0.05, "the camera moved while carrying"); ok("carrying a building moves the building, not the camera");
// Onto the stadium: red, and the tick refuses.
const st = s.kinds.find((k) => k.type === "stadium"); a = await ghostAt(); const over = await page.evaluate(({ x, y }) => { const q = window.club.test.view.project(x + 9, y + 9, 1); return [q.x, q.y]; }, st); await drag(a, [Math.max(20, over[0]), Math.max(110, over[1])]); p2 = (await S()).placing; assert.equal(p2.ok, false, "it should not fit on the stadium"); await wait(100); await snap("04-red"); await press('[data-aim="tick"]'); assert((await S()).placing, "a red spot must be refused"); ok("red squares on the stadium, and the tick says no");
// Two fingers while something is in hand: the camera, never the building.
p2 = (await S()).placing; before = await cam(); await touch("touchStart", [[150, 480]]); await touch("touchStart", [[150, 480], [240, 480]]); for (let i = 1; i <= 10; i++) { await touch("touchMove", [[150 - i * 5, 480], [240 + i * 5, 480]]); await wait(16); } await touch("touchEnd", []); await wait(150); now = await cam(); await wait(300); now = await cam(); assert(now.zoom > before.zoom + 0.05, `pinch did not zoom: ${JSON.stringify([before, now, await page.evaluate(() => Array.from(window.club.touches))])}`); assert.deepEqual([(await S()).placing.x, (await S()).placing.y], [p2.x, p2.y]); ok("pinching zooms and leaves the building where it was");
await press(".cb-x"); assert.equal((await S()).placing, null);
// The rest of the first lessons, always pressing what the hand points at.
const t0 = Date.now(), seen = []; let trained = false;
for (let i = 0; i < 90; i++) {
  s = await S(); if (!s.lesson) break; if (seen.at(-1) !== s.lesson) { seen.push(s.lesson); await wait(250); await snap(`05-lesson-${seen.length}-${s.lesson}`); }
  const to = await page.evaluate(() => { const h = document.querySelector(".cb-hand"); if (!h || h.style.opacity !== "1") return null; const m = h.style.transform.match(/translate3d\(([-\d.]+)px, ?([-\d.]+)px/); return [Number(m[1]), Number(m[2]), h.dataset.from]; });
  if (to) { assert(to[0] >= 0 && to[0] <= 390 && to[1] >= 0 && to[1] <= 664, `the hand points off the screen in ${s.lesson}: ${to}`); const inDom = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest("button"), to); await tap(to[0], inDom ? to[1] : to[1] + (to[2] === "above" ? 10 : 14)); if (s.lesson === "train" && !trained && (await S()).sel) { trained = true; await snap("06-training"); } }
  else if (s.trip === "end") { await snap("06-full-time"); await press(".cb-full .cb-go"); } else if (s.trip) { await page.evaluate(() => window.club.test.rush()); await wait(1500); } else if (s.placing) await press(".cb-x"); else { const full = await page.evaluate(() => [...document.querySelectorAll(".cb-bub")].map((e) => e.getBoundingClientRect()).filter((r) => r.y > 60 && r.y < 580 && r.x > 0 && r.x < 350).map((r) => [r.x + 23, r.y + 23])[0]); if (s.sel && s.lesson === "stadium" && s.cash < 600) await tap(20, 100); else if (full) await tap(...full); await jump(8); await wait(60); }
}
s = await S(); await snap("05-last"); console.log("    lessons:", seen.join(", ")); assert.equal(s.lesson, null, `stuck on ${s.lesson}`); ok(`every lesson done by following the hand (${((Date.now() - t0) / 1000).toFixed(0)} s here)`);
await wait(200); await snap("07-stadium-going-up"); await jump(61); await wait(700); assert.equal((await S()).stadium, 2); await wait(900); await snap("08-stadium-2"); ok("stadium 2");
await wait(4800); await page.evaluate(() => window.club.pick(null)); await snap("09-stadium-2-later");
// The first piece of land: the board at the edge, the card, bought at once, and the camera draws back.
const land = () => page.evaluate(() => ({ land: window.club.test.club.land, cash: window.club.test.club.cash, sheet: window.club.get().sheet })); await page.evaluate(() => { const g = window.club; g.test.put({ cash: Math.max(g.test.club.cash, 450) }); g.test.view.camera.set({ zoom: -9 }); }); await wait(900); for (let i = 0; i < 4 && await page.locator(".cb-moment button").count(); i++) { await press(".cb-moment button"); await wait(500); }
const L0 = await land(); assert.equal(L0.land, 0); await press(".cb-sale"); await wait(300); assert.equal((await land()).sheet, "land"); await snap("09a-for-sale"); await press(".cb-land"); await wait(350); await snap("09b-confetti"); const L1 = await land(); assert.equal(L1.land, 1); assert(L1.cash < L0.cash && L1.sheet === null); await wait(2000); await snap("09c-more-land"); ok("the For sale board sells the first piece of land");

// Drag, glide, bounds.
before = await cam(); await page.evaluate(() => window.club.test.view.camera.set({ zoom: 0.2 })); before = await cam(); await drag([200, 450], [120, 300], { steps: 7 }); now = await cam(); assert(Math.hypot(now.x - before.x, now.y - before.y) > 1); await wait(700); ok("dragging the land moves the camera"); for (let i = 0; i < 6; i++) await drag([60, 140], [330, 540], { steps: 5 }); await wait(900); now = await cam(); assert(now.x > 0 && now.y > 0, "went off the land"); await snap("10-edge"); ok("the camera stops at the edge of the land");
await page.evaluate(() => { const v = window.club.test.view, b = [...window.club.test.club.buildings].filter((k) => !["stadium", "hut", "cannon"].includes(k.type)).sort((a, b) => b.x + b.y - a.x - a.y)[0]; v.camera.set({ x: b.x + 1, y: b.y + 1, zoom: 0.4 }); }); await wait(300);
// Hold and drag.
s = await S(); const scout = [...s.kinds].filter((k) => !["stadium", "hut", "cannon"].includes(k.type)).sort((a, b) => b.x + b.y - a.x - a.y)[0]; /* the one nearest the camera, so nothing stands in front of it */ a = await spot(scout.id); await drag(a, [a[0] - 60, a[1] + 60], { hold: 420 }); p2 = (await S()).placing; assert.equal(p2?.of, scout.id, "holding did not pick it up"); await snap("11-moving"); if (p2.ok) { await press('[data-aim="tick"]'); s = await S(); const m = s.kinds.find((k) => k.id === scout.id); assert(m.x !== scout.x || m.y !== scout.y); ok("hold, drag, tick: moved"); } else { await press(".cb-x"); ok("hold and drag picked it up (no room there)"); }
// Tap for its panel.
await page.evaluate(() => { const g = window.club; for (const b of g.test.club.buildings) if (b.type === "pies") g.pick(b.id); }); await wait(250); await snap("12-panel-pies"); await page.evaluate(() => window.club.pick(null));
await page.evaluate(() => { const g = window.club, o = g.test.club.obstacles.find((k) => k.type === "skip"); g.pick(o.id); }); await wait(200); await snap("13-panel-skip"); await page.evaluate(() => window.club.pick(null));
await press(".cb-goal"); await wait(250); await snap("14-goals"); await page.locator(".cb-shade").tap({ position: { x: 100, y: 60 } }); assert.equal((await S()).sheet, null);
// Away for eight hours, and after a reload.
await page.evaluate(() => window.club.put?.call); const money = await S(); await jump(8 * 3600); await wait(500); assert((await S()).away); await snap("15-away"); await press(".cb-away .cb-go"); await wait(1500); s = await S(); assert(s.cash > money.cash); await snap("16-collected"); ok("eight hours away, then collect it all");
const kept = await S(); await page.reload(); await page.waitForFunction(() => window.club?.get().up, null, { timeout: 90000 }); s = await S(); assert.equal(s.kinds.length, kept.kinds.length); assert(s.cash >= kept.cash); await wait(500); assert((await page.evaluate(() => window.club.test.view.stats().draws)) > 25, "the land came back empty"); await snap("16b-back"); ok("still there after closing the page");
// Text sizes, contrast and speed.
const small = await page.evaluate(() => [...document.querySelectorAll(".cb *")].filter((e) => e.childElementCount === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => e.textContent)); assert.deepEqual(small, []);
console.log("    picture:", JSON.stringify(await page.evaluate(() => window.club.test.view.stats())));
await page.setViewportSize({ width: 320, height: 568 }); await wait(400); await snap("17-small-phone"); await page.setViewportSize({ width: 1280, height: 720 }); await wait(500); await snap("18-computer"); await page.mouse.move(600, 350); before = await cam(); await page.mouse.wheel(0, -300); await wait(300); assert((await cam()).zoom > before.zoom); ok("mouse wheel zooms");
assert.deepEqual(wrong, [], "errors on the page"); ok("no errors on the page"); await browser.close();
