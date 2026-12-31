/**
 * Break in, play their team, train one of your five; in a real browser, 390 by 844.
 *   node tools/club/page.mjs --tools=<esbuild folder> --out=<folder> --serve=3121 &
 *   node tests/club/football.mjs --at=http://localhost:3121 --pics=<folder>
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, at = arg("at", "http://localhost:3121"), pics = arg("pics", "/tmp/club-pics"), only = arg("only", "both"); fs.mkdirSync(pics, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage(), wrong = [];
page.on("pageerror", (e) => wrong.push(String(e))); page.on("console", (m) => { if (m.type() === "error") wrong.push(m.text()); });
const wait = (ms) => page.waitForTimeout(ms), snap = (n) => page.screenshot({ path: path.join(pics, `${n}.png`) }), ok = (m) => console.log(`ok  ${m}`), press = async (sel) => { const l = page.locator(sel).first(), r = await l.boundingBox(); assert(r, `no ${sel}`); assert(r.y >= 0 && r.y + r.height <= 845, `${sel} is off the screen`); await l.tap(); };
page.setDefaultTimeout(25000); const now = () => page.evaluate(() => { const s = window.club.get(); return { phase: s.trip?.phase, pitch: !!s.pitch, stars: s.club.stars, five: s.club.five, talent: s.club.talent, got: s.trip?.got?.score.stars, match: s.trip?.got?.match }; });
const open = async (put) => { await page.goto(`${at}?test&low`); await page.waitForFunction(() => window.club?.get().up, null, { timeout: 60000 }); await page.evaluate((p) => window.club.test.put(p), put); await wait(500); };
/** The computer's thumb plays it out, four times as fast. */
const playOut = async (name) => { await page.waitForFunction(() => window.day?.phase === "match", null, { timeout: 60000 }); await wait(700); await snap(`${name}-1`); await page.evaluate(() => { const { day, Thumb } = window, t = new Thumb(3); window.bot = setInterval(() => { if (day.phase === "over") return clearInterval(window.bot); for (let i = 0; i < 40 && day.m.phase !== "done"; i++) { t.step(day.m); day.m.step(); } day.show = null; }, 60); }); await wait(2600); await snap(`${name}-2`); await page.waitForFunction(() => window.day.phase === "over", null, { timeout: 60000 }); await wait(500); await snap(`${name}-3`); await page.waitForFunction(() => !window.club.get().pitch, null, { timeout: 30000 }); };
if (only !== "drill") {
  await open({ players: { sunday: 3, winger: 0, centrehalf: 0 } }); await page.evaluate(() => window.club.visit(0)); await wait(3500); const cash = await page.evaluate(() => window.club.get().club.cash);
  for (const [x, y] of [[43.5, 32], [43.5, 35], [43.5, 38]]) { await page.evaluate(([x, y]) => window.club.test.view.camera.set({ x, y }), [x, y]); await wait(600); const p = await page.evaluate(([x, y]) => window.club.test.view.project(x, y), [x, y]); await page.touchscreen.tap(p.x, p.y); await wait(200); }
  assert.equal((await now()).phase, "play"); for (let i = 0; i < 60 && !(await page.evaluate(() => window.club.get().trip.score.stadium)); i++) { await page.evaluate(() => window.club.test.rush(10)); await wait(120); } await wait(600); await snap("in-1-button"); await press(".cb-inside"); await wait(1500); await snap("in-2-broken-in"); assert.equal((await now()).phase, "in"); ok("the stadium is down and the way in is one tap");
  await press('[data-aim="kick"]'); await wait(500); await snap("in-3-loading"); await page.waitForFunction(() => window.day?.phase === "walk", null, { timeout: 60000 }).catch(() => 0); await snap("in-4-walk"); await playOut("match"); await wait(2600); await snap("in-5-full-time"); const s = await now(); console.log("    ", JSON.stringify(s)); assert.equal(s.phase, "end"); assert(s.got >= 1 && (s.got === 3) === (s.match[0] > s.match[1])); assert((await page.evaluate(() => window.club.get().club.cash)) > cash); ok("the match is played and the third star is the football"); await press(".cb-full .cb-go"); await wait(700); await snap("in-6-home");
}
if (only !== "match") {
  await open({ talent: 3000, five: [2, 0, 5, 0, 1] }); await page.evaluate(() => window.club.sheet("five")); await wait(500); await snap("five-1-locked"); await page.evaluate(() => { const g = window.club, c = g.test.club, at = { x: 30, y: 30 }; g.test.put({ stars: { 0: 3 }, buildings: [...c.buildings, { id: 901, type: "training", ...at, level: 2 }], obstacles: [] }); }); await wait(500); await snap("five-2");
  for (const i of [1, 5]) { const b = await now(); await press(`.cb-five li:nth-child(${i}) button`); await playOut(`drill-${i}`); await wait(500); await snap(`five-after-${i}`); const a = await now(); assert(a.five[i - 1] > b.five[i - 1] && a.talent < b.talent); } ok("a drill makes him better and costs talent");
  await page.evaluate(() => window.club.sheet("attack")); await wait(400); await snap("five-9-attack-page");
}
assert.deepEqual(wrong, []); ok("nothing went wrong on the page"); await browser.close();
