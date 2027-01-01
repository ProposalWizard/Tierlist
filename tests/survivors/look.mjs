/**
 * Plays it in a real browser at 390 by 844 with the computer's thumb and takes the pictures.
 *   node tools/survivors/page.mjs --tools=<esbuild folder> --out=<folder> --serve=3141 &
 *   node tests/survivors/look.mjs --pics=<folder> [--only=start,60,180,360,level,goal,boss,result,club]
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, at = arg("at", "http://localhost:3141"), pics = arg("pics", "/tmp/survivors-pics"), only = arg("only", "")?.split(",").filter(Boolean), seed = Number(arg("seed", 5)), W = Number(arg("w", 390)), H = Number(arg("h", 844)); fs.mkdirSync(pics, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(arg("dpr", 2)), hasTouch: true, isMobile: true }), page = await ctx.newPage(), wrong = [];
page.on("pageerror", (e) => wrong.push(String(e))); page.on("console", (m) => { if (m.type() === "error" || /THREE|shader/i.test(m.text())) wrong.push(m.text()); });
const want = (n) => !only.length || only.includes(n), wait = (ms) => page.waitForTimeout(ms), snap = async (n) => { await page.screenshot({ path: path.join(pics, `${n}.png`), timeout: 60000 }); console.log("pic", n, JSON.stringify(await page.evaluate(() => ({ t: +window.sv.run.t.toFixed(1), men: window.sv.run.n, phase: window.sv.run.phase, ...window.sv.stage.info })))); };
const load = async (save) => { await page.addInitScript((s) => { if (s) localStorage.setItem("kib-last-man-on", s); else localStorage.removeItem("kib-last-man-on"); }, save ? JSON.stringify(save) : null); await page.goto(`${at}/?test`); await page.waitForFunction(() => window.sv?.get().up, null, { timeout: 60000 }); await page.evaluate(() => { window.sv.stage.setQuality("high"); window.sv.quality = "low"; }); }; // full picture, however slow this machine draws
/** run the rules on to a time (or until something is true) without drawing, then draw a little */
const on = (t, what = "false", skill = 0.8) => page.evaluate(({ t, what, skill, seed }) => { const g = window.sv, r = g.run, th = (window.th ??= new window.SvThumb(skill, seed)), stop = new Function("r", `return ${what}`); r.hero.hp = r.hero.max; let k = 0; while (r.t < t && !stop(r) && r.phase !== "over" && k++ < 60000) { th.step(r); r.heard = 0; r.hero.hp = Math.max(r.hero.hp, r.hero.max * 0.4); r.step(); } g.hint = false; g.auto = (q) => { window.th.step(q); }; g.tell({ hint: false }); g.sync(); g.stage.jump(); return r.t; }, { t, what, skill, seed });
const draws = (ms = 900) => wait(ms);
page.setDefaultTimeout(40000); await load(null);
if (want("start")) { await wait(1500); await snap("start"); }
for (const t of [60, 180, 360, 450]) if (want(String(t))) { await on(t); await draws(1400); await page.evaluate(() => { const r = window.sv.run; for (let i = 0; i < 9 && r.phase !== "play"; i++) window.th.step(r); }); await draws(500); await snap(`at-${t}`); }
if (want("level")) { await load(null); await on(400, 'r.phase === "level" && r.level > 6'); await draws(); await snap("level"); const b = await page.locator(".sv-level .sv-scarf").first().boundingBox(); assert(b && b.y > 0 && b.y + b.height < H); }
if (want("goal")) { await load(null); await on(400, "r.goal.on && r.goal.near && r.goal.shots > 0"); await draws(300); await snap("goal-1"); await on(400, "r.goal.scored >= 0"); await draws(500); await snap("goal-2"); await page.waitForFunction(() => window.sv.run.phase === "bag", null, { timeout: 20000 }).catch(() => 0); await draws(300); await snap("bag"); }
if (want("arrow")) { await load(null); await on(400, "r.goal.on && !r.goal.near && r.goal.t > 0.5"); await draws(900); await snap("arrow"); }
if (want("boss")) { await load(null); await on(470, "r.boss && r.boss.act === 1"); await draws(350); await snap("boss-1"); await on(470, "r.boss && r.boss.kind === 7 && r.boss.act === 1"); await draws(350); await snap("boss-2"); await on(470, "r.boss && r.boss.kind === 8 && r.boss.act === 1"); await draws(350); await snap("boss-3"); }
if (want("result")) { await load(null); await on(233); await page.evaluate(() => { window.sv.run.hero.hp = -1; window.sv.run.hero.hp = 0.001; window.sv.run.hit(999, 0, 0); }); await wait(600); await snap("down"); await page.waitForFunction(() => window.sv.get().end, null, { timeout: 30000 }); await wait(400); await snap("result"); await page.locator(".sv-result .sv-go").tap(); await wait(1500); await snap("club-after"); }
if (want("club")) { await load({ v: 1, cash: 430, better: { stamina: 2, power: 1, touch: 1 }, feats: { goals: 7, downs: 1500, bosses: 1, minutes: 900 }, who: "dot", played: 4, best: 320, won: 0, met: ["sonny", "dot"] }); await wait(1500); await snap("club"); await page.locator('.sv-men button[aria-label="Next player"]').tap(); await wait(900); await snap("club-locked"); }
if (want("pause")) { await load(null); await on(200); await draws(500); await page.evaluate(() => { const r = window.sv.run; for (let i = 0; i < 9 && r.phase !== "play"; i++) window.th.step(r); }); await wait(300); await page.locator(".sv-right button").tap(); await wait(300); await snap("pause"); }
console.log(wrong.length ? "WRONG\n" + [...new Set(wrong)].slice(0, 6).join("\n").slice(0, 3000) : "nothing went wrong on the page"); await browser.close(); process.exit(wrong.length ? 1 : 0);
