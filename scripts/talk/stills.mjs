/**
 * PICTURES OF A TALK, step by step, at any screen size (Harry, 25 Dec 2026). No website needed: it opens the talk
 * bench (scripts/talk/bench/bench.mjs) by itself; SITE=http://localhost:3000 uses a running site instead.
 *
 *   flock -w 600 /home/user/wt/gl.lock nice -n 10 node scripts/talk/stills.mjs <out folder> "<what> <width>x<height> <answer>[ <steps>]" …
 *
 * <what>   a number: the test page's button (/star-talk3d-dev ?play=n); or arc:beat, any beat of any story.
 * <answer> which answer is picked each time, 1 to 9, 0 says nothing.
 * <steps>  which pictures, joined with commas: line, answers, you, next, end (default: line,answers,you,next).
 * Each picture is <out>/<what>-<size>-<n>-<step>.png, and one line of JSON says where the head and the words were.
 * This machine draws about a frame a second, so the scene is moved on by its own clock (window.__talkSkip) before each
 * picture: SKIP=<seconds> into each step (default 1.3).
 */
import fs from "node:fs";
import { openBench, openBrowser } from "./bench/bench.mjs";

const [out, ...jobs] = process.argv.slice(2);
if (!out || !jobs.length) { console.log("usage: stills.mjs <out> \"<what> <w>x<h> <answer>[ steps]\" …"); process.exit(1); }
const bench = process.env.SITE ? null : await openBench();
const base = process.env.SITE ?? bench.base;
fs.mkdirSync(out, { recursive: true });
const Q = process.env.Q ?? "medium", WAIT = Number(process.env.WAIT ?? 90), SKIP = Number(process.env.SKIP ?? 1.3);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await openBrowser();
let bad = 0;
for (const job of jobs) {
  const [what, size, ans, steps = "line,answers,you,next"] = job.split(" ");
  const [w, h] = size.split("x").map(Number), want = steps.split(",");
  const name = `${what.replace(/[^a-z0-9-]+/gi, "_")}-${size}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 900 ? 2 : 1, isMobile: w < 900, hasTouch: w < 900, reducedMotion: process.env.CALM ? "reduce" : "no-preference" });
  await ctx.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); localStorage.setItem("cookie-consent", "declined"); } catch {} window.__talkHold = true; window.__talkWait = 120; }, Q);
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  const t0 = Date.now();
  const url = /^\d+$/.test(what) ? `${base}/star-talk3d-dev?shot=1&play=${what}` : `${base}/star-talk3d-dev?shot=1&arc=${what.split(":")[0]}&beat=${what.split(":")[1]}`;
  let n = 0;
  // the scene on by so many seconds, then two drawn frames
  const go = (secs) => page.evaluate((s) => new Promise((done) => { window.__talkSkip?.(s); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))); }), secs);
  const shot = async (step) => {
    n++;
    await go(SKIP);
    if (!want.includes(step)) return;
    await page.evaluate(() => document.querySelectorAll("[data-cookie-banner],[data-team-bubble]").forEach((e) => { e.style.display = "none"; }));
    const info = await page.evaluate(() => {
      const u = document.querySelector("[data-talkui]"), b = document.querySelector("[data-talk-words]")?.getBoundingClientRect();
      const s = window.__talkStage;
      return { words: u?.dataset.words, phase: u?.dataset.phase, text: document.querySelector("[data-talk-words]")?.textContent?.slice(0, 90), at: b ? [b.left, b.top, b.width, b.height].map(Math.round) : null, cue: s?.last ? { kind: s.last.kind, who: s.last.who, feel: s.last.feel, big: s.last.big } : null, shot: window.__talkShot?.() ?? null, heads: (window.__talkHeads?.() ?? []).map((q) => `${q.id.slice(-9)} ${Math.round(q.x)},${Math.round(q.y)} r${Math.round(q.r)} f${q.face.toFixed(1)}`) };
    });
    // RINGS=1: where the talk screen thinks the heads are (yellow: a face, grey: the back of a head)
    if (process.env.RINGS) await page.evaluate(() => {
      document.getElementById("rings")?.remove();
      const o = document.createElement("div"); o.id = "rings"; o.style.cssText = "position:fixed;inset:0;z-index:9999;pointer-events:none";
      for (const h of window.__talkHeads?.() ?? []) { const d = document.createElement("i"); d.style.cssText = `position:absolute;left:${h.x - h.r}px;top:${h.y - h.r}px;width:${2 * h.r}px;height:${2 * h.r}px;border:2px solid ${h.face > -0.15 ? "#ff0" : "#999"};border-radius:50%`; o.appendChild(d); }
      document.body.appendChild(o);
    });
    const file = `${out}/${name}-${n}-${step}.png`;
    await page.screenshot({ path: file, timeout: 90000 });
    console.log(JSON.stringify({ file, t: Math.round((Date.now() - t0) / 100) / 10, ...info }));
  };
  const ui = "[data-talkui]";
  // a clip before the talk (you driving when the phone goes): on to the talk
  const skipCut = () => page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /^Skip/.test(x.textContent.trim())); b?.click(); return !!b; });
  const toPhase = async (p, max = 40) => {
    for (let k = 0; k < max; k++) {
      const now = await page.evaluate((s) => document.querySelector(s)?.dataset.phase, ui);
      if (now === p) return true;
      await skipCut();
      const on = await page.$("[data-talk-go]");
      if (on) await on.click({ force: true, timeout: 5000 }).catch(() => {});
      await sleep(320);
    }
    return false;
  };
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120000 });
    // a story that opens with your phone going: pick it up
    const ring = await page.waitForSelector(`[data-ring], ${ui}`, { timeout: WAIT * 1000 });
    if (await ring.evaluate((e) => e.hasAttribute("data-ring"))) { await sleep(1500); await page.evaluate(() => { const b = [...document.querySelectorAll("[data-ring] button")]; b[b.length - 1]?.click(); }); }
    for (let k = 0; k < 14; k++) { await sleep(1000); if (await skipCut()) { await sleep(1500); break; } if (await page.evaluate((s) => { const u = document.querySelector(s); return !!u && u.dataset.phase !== "hidden"; }, ui)) break; }
    await page.waitForFunction((s) => { const u = document.querySelector(s); return u && u.dataset.phase !== "hidden"; }, ui, { timeout: WAIT * 1000 });
    await sleep(300);
    await shot("line");
    if (want.some((s) => s !== "line")) {
      if (!(await toPhase("answers"))) throw new Error("no answers came up");
      await sleep(300);
      await shot("answers");
      const btn = ans === "0" ? "[data-silent]" : `[data-choice]:nth-of-type(${ans})`;
      const el = (await page.$(btn)) ?? (await page.$("[data-choice]:not([disabled])"));
      await el.click({ force: true });
      await sleep(400);
      await shot("you");
      await page.evaluate(() => { const g = document.querySelector("[data-talk-go]"); if (g) g.click(); });
      await sleep(900);
      await shot("next");
      if (want.includes("end")) {
        for (let k = 0; k < 30; k++) {
          const p = await page.evaluate((s) => document.querySelector(s)?.dataset.phase, ui);
          if (p === "end") break;
          if (p === "answers") { const e = (await page.$(btn)) ?? (await page.$("[data-choice]:not([disabled])")); await e?.click({ force: true }); await sleep(900); }
          const on = await page.$("[data-talk-go]"); if (on) await on.click({ force: true, timeout: 5000 }).catch(() => {});
          await sleep(350);
        }
        await sleep(600);
        await shot("end");
      }
    }
  } catch (e) { bad++; console.log(JSON.stringify({ job, failed: String(e).slice(0, 300) })); await page.screenshot({ path: `${out}/${name}-failed.png` }).catch(() => {}); }
  if (errs.length) console.log(JSON.stringify({ job, errors: errs.slice(0, 4) }));
  await ctx.close();
}
await browser.close();
bench?.close();
process.exit(bad ? 1 : 0);
