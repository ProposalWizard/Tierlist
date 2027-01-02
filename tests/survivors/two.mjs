/**
 * Two browsers that share nothing, a computer and a phone, play a whole match on the site's own page through the site's own live line.
 * The line goes to tests/survivors/line.mjs (see there for how to start the site), never to the real service.
 *   node tests/survivors/two.mjs --tools=<folder with esbuild> [--at=http://localhost:3312] [--fast=4] [--pics=<folder>]
 * --fast turns both pages' clocks up. Nothing is painted except for the pictures: two pictures at once are too much for a machine with no graphics card.
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { chromium } from "playwright";

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const at = arg("at", "http://localhost:3312"), fast = Number(arg("fast", 4)), pics = arg("pics", ""), ROOT = new URL("../../", import.meta.url).pathname;
const esbuild = createRequire(path.join(path.resolve(arg("tools", ROOT)), "noop.js"))("esbuild");
const thumb = (await esbuild.build({ stdin: { contents: 'import { Thumb } from "@/lib/survivors/thumb"; window.SvThumb = Thumb;', resolveDir: ROOT, loader: "ts" }, bundle: true, write: false, format: "iife", tsconfig: path.join(ROOT, "tsconfig.json") })).outputFiles[0].text;
const IDLE = process.argv.includes("--idle") ? "&idle" : "";
const save = { v: 1, cash: 0, better: {}, feats: { goals: 7, downs: 9500, bosses: 3, minutes: 900 }, who: "sonny", played: 4, best: 320, won: 1, met: [], learnt: ["run", "ball", "golden", "goal", "pick", "bag"] };
const t0 = Date.now(), tell = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, ...a), wrong = [];

async function player(name, who, size) {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), ctx = await browser.newContext(size);
  await ctx.addInitScript({ content: thumb });
  await ctx.addInitScript(({ save, fast }) => {
    if (!localStorage.getItem("kib-last-man-on")) localStorage.setItem("kib-last-man-on", JSON.stringify(save));
    if (fast > 1) { const now = performance.now.bind(performance); performance.now = () => now() * fast; window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 33 / fast); window.cancelAnimationFrame = clearTimeout; }
  }, { save: { ...save, who, name }, fast });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => wrong.push(`${name}: ${e}`));
  return { name, browser, page };
}
/** stop or start painting */
const paint = (p, on) => p.page.evaluate((on) => { const s = window.sv.stage; if (on) { delete s.draw; delete s.room; s.jump(); } else s.draw = s.room = () => {}; }, on);
const open = async (p, q = "") => { await p.page.goto(`${at}/last-man-on?test${IDLE}${q}`); await p.page.waitForFunction(() => window.sv?.get().up); await paint(p, false); await p.page.locator("[data-cookie-reject]").click({ timeout: 4000 }).catch(() => {}); };
const snap = async (p, n) => { if (!pics) return; await paint(p, true); await p.page.evaluate(() => { window.still = true; }); await p.page.waitForTimeout(1500); await p.page.screenshot({ path: path.join(pics, `${n}.png`) }); await p.page.evaluate(() => { window.still = false; }); await paint(p, false); };
const see = (p) => p.page.evaluate(() => { const g = window.sv, r = g.run; return { t: +r.t.toFixed(1), phase: r.phase, level: r.level, place: r.place, leg: r.leg, kit: Array.from(r.kit).join(""), downs: r.downs, goals: r.goals, bosses: r.bosses, won: r.won, decides: !!g.link?.decides, left: +(g.link?.left ?? 0).toFixed(2), picked: r.heroes.map((h) => h.picked), here: r.heroes.filter((h) => !h.gone).length, men: r.n, at: r.heroes.map((h) => [+h.x.toFixed(1), +h.y.toFixed(1)]), end: !!g.get().end }; });
const thumbOn = (p, seed) => p.page.evaluate((seed) => { const g = window.sv, th = new window.SvThumb(0.8, seed); const L = g.link, was = L.frame.bind(L); window.log = []; let last = 0, dec = L.decides; L.frame = (n) => { if (last && n - last > 900) window.log.push(`${g.run.t.toFixed(0)}: stall ${(n - last).toFixed(0)}`); last = n; was(n); if (L.decides !== dec) { dec = L.decides; window.log.push(`${g.run.t.toFixed(0)}: ${dec ? "leads" : "follows"}`); } }; g.auto = (r) => { if (window.still) r.hero.ix = r.hero.iy = 0; else th.step(r); for (const h of r.heroes) if (!h.gone) { h.hp = h.max; h.safe = Math.max(h.safe, 0.5); } }; if (!location.search.includes("idle")) setInterval(() => { const s = g.get(); if (s.screen !== "play" || g.run.hero.picked) return; if (g.run.phase === "level") g.take(Math.floor(Math.random() * 3)); else if (g.run.phase === "bag") g.carryOn(); }, 300); }, seed);
const reach = async (p, t) => { for (let i = 0; ; i++) { const s = await see(p); if (s.t >= t || s.end) return s; if (i % 60 === 59) tell("...", JSON.stringify(s)); await p.page.waitForTimeout(150); } };

const A = await player("Alex", "sonny", { viewport: { width: 1440, height: 900 } }), B = await player("Billie", "dot", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await open(A); await A.page.locator(".sv-on").click(); await A.page.locator(".sv-go", { hasText: "Make a room" }).click(); await A.page.locator(".sv-code b").nth(4).waitFor();
const code = (await A.page.locator(".sv-code b").allInnerTexts()).join(""); tell("Alex made room", code);
await open(B, `&join=${code}`); await B.page.locator(".sv-seats li:not([data-empty])").nth(1).waitFor(); tell("Billie came in by the link");
await B.page.locator(".sv-go", { hasText: "ready" }).click(); await A.page.locator(".sv-go:not([disabled])", { hasText: "Start" }).waitFor();
await snap(A, "online-room-pc"); await snap(B, "online-room-phone");
await A.page.locator(".sv-go", { hasText: "Start" }).click(); for (const p of [A, B]) await p.page.waitForFunction(() => window.sv.get().screen === "play"); await thumbOn(A, 7); await thumbOn(B, 8); tell("kick-off");
for (const t of [60, 150, 300]) {
  await reach(A, t); const [a, b] = await Promise.all([see(A), see(B)]); tell(`Alex ${JSON.stringify(a)}\n     Billie ${JSON.stringify(b)}`);
  for (const p of [A, B]) tell(p.name, (await p.page.evaluate(() => window.log.splice(0))).join(", ")); assert(Math.abs(a.t - b.t) < 2 * fast, `the same clock: ${a.t} and ${b.t}`); assert(a.decides !== b.decides, "one of them decides");
  a.at.forEach((q, i) => assert(Math.hypot(q[0] - b.at[i][0], q[1] - b.at[i][1]) < 5 * fast, "everybody stands where the other one sees him"));
  if (t === 150) { await fetch(`${arg("line", "http://127.0.0.1:3392")}/cut`); tell("the line is cut for both"); await A.page.waitForTimeout(4000); for (const p of [A, B]) assert.equal(await p.page.evaluate(() => window.sv.get().party.line), "on", "back on the line"); await A.page.evaluate(() => window.log.splice(0)).then((l) => tell("  ", l.join(", "))); }
  if (t === 60) { await snap(A, "online-play-pc"); await snap(B, "online-play-phone"); }
}
for (const p of [A, B]) await p.page.waitForFunction(() => window.sv.get().end, null, { timeout: 240000 });
const [a, b] = await Promise.all([see(A), see(B)]); tell(`full time\n     Alex ${JSON.stringify(a)}\n     Billie ${JSON.stringify(b)}`);
assert(a.won && b.won, "both won the final"); assert.deepEqual([a.downs, a.goals, a.bosses, a.place, a.kit], [b.downs, b.goals, b.bosses, b.place, b.kit], "the same result on both");
await snap(B, "online-end-phone"); await snap(A, "online-end-pc");
for (const p of [A, B]) await p.page.locator(".sv-go", { hasText: "Back to the room" }).click(); await B.page.locator(".sv-go", { hasText: "ready" }).click(); await A.page.locator(".sv-go:not([disabled])", { hasText: "Start" }).click();
for (const p of [A, B]) await p.page.waitForFunction(() => window.sv.get().screen === "play" && window.sv.run.t < 60); tell("round again together");
await B.page.close(); await A.page.waitForFunction(() => window.sv.run.heroes.filter((h) => !h.gone).length === 1, null, { timeout: 40000 }); tell("Billie shut the page; Alex plays on");
assert.deepEqual(wrong, []); console.log("ok"); await A.browser.close(); await B.browser.close();
