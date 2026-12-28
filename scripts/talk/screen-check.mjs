/**
 * IS EVERY TALK READABLE ON EVERY SCREEN? (Harry, 25 Dec 2026: "every scene must work full screen on PC and mobile")
 * Opens one real talk in every place the director has, at six screen sizes, and fails when: an answer is off the
 * screen or too small to tap · the answers take too much of the screen · a bubble or subtitle leaves the screen or
 * covers a face · the head of the one who speaks is cut off, tiny, or fills the picture · something in the set hides him.
 *
 *   flock -w 3000 /home/user/wt/gl.lock nice -n 10 node scripts/talk/screen-check.mjs <out folder> [--sets=office,pub] [--sizes=390x844,…] [--pics]
 *
 * --pics keeps a picture of every line and every set of answers; without it only of what failed. No website needed.
 */
import fs from "node:fs";
import { openBench, openBrowser } from "./bench/bench.mjs";

const out = process.argv[2], arg = Object.fromEntries(process.argv.slice(3).map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.join("=") || true]; }));
if (!out || out.startsWith("--")) { console.log("usage: screen-check.mjs <out folder> [--sets=…] [--sizes=…] [--pics]"); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const SIZES = String(arg.sizes ?? "390x844,360x640,844x390,1024x768,1440x900,1920x1080").split(",").map((s) => s.split("x").map(Number));
const bench = await openBench(), browser = await openBrowser(), t0 = Date.now(), fails = [];
let seen = 0;

/** What is on the screen, and what is wrong with it. */
const look = () => {
  const W = innerWidth, H = innerHeight, bad = [], box = (e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
  const u = document.querySelector("[data-talkui]"), phase = u?.dataset.phase, heads = window.__talkHeads?.() ?? [], cue = window.__talkStage?.last;
  const off = (b) => b.x < -1 || b.y < -1 || b.r > W + 1 || b.b > H + 1;
  const answers = [...document.querySelectorAll("[data-choice]")].map((e) => ({ id: e.dataset.choice, ...box(e) }));
  for (const a of answers) { if (off(a)) bad.push(`answer ${a.id} is off the screen`); if (a.h < 43) bad.push(`answer ${a.id} is ${Math.round(a.h)} px tall`); }
  const all = document.querySelector("[data-talk-answers]");
  if (all && answers.length) { const b = box(all), share = (b.w * b.h) / (W * H); if (share > 0.345) bad.push(`answers take ${Math.round(share * 100)}% of the screen`); }
  const words = document.querySelector("[data-talk-words]");
  const touch = (b, h) => { const x = Math.max(b.x, Math.min(h.x, b.r)), y = Math.max(b.y, Math.min(h.y, b.b)); return Math.hypot(x - h.x, y - h.y) < h.r * 0.8; };
  if (words) { const b = box(words); if (off(b)) bad.push("the words leave the screen"); for (const h of heads) if (h.face > 0.3 && touch(b, h)) bad.push(`the words cover ${h.id}'s face`); }
  if (all && answers.length) for (const h of heads) if (h.face > 0.3 && answers.some((a) => touch(a, h))) bad.push(`an answer covers ${h.id}'s face`);
  const on = heads.find((h) => h.id === cue?.who);
  if (phase === "line" && cue?.kind === "say") {
    if (!on) bad.push("the one who speaks is not in the picture");
    else {
      if (on.x - on.r < 0 || on.x + on.r > W || on.y - on.r < 0 || on.y + on.r > H) bad.push(`${on.id}'s head is cut off`);
      if (on.r * 2 < Math.min(W, H) * 0.09) bad.push(`${on.id}'s head is tiny (${Math.round(on.r * 2)} px)`);
      if (on.r * 2 > H * 0.6) bad.push(`${on.id}'s head fills the picture`);
      if (on.face < 0.12) bad.push(`${on.id} speaks with his back to us`);
    }
  }
  return { phase, bad, layout: u?.dataset.layout, words: u?.dataset.words, shot: window.__talkShot?.()?.size, heads: heads.map((h) => [h.id, Math.round(h.x), Math.round(h.y), Math.round(h.r), +h.face.toFixed(2)]) };
};

let places = null;
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < 900, hasTouch: w < 900 });
  await ctx.addInitScript(() => { try { localStorage.setItem("star-3d-quality", "medium"); localStorage.setItem("cookie-consent", "declined"); } catch {} window.__talkHold = true; window.__talkWait = 120; });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => fails.push(`${w}x${h}: page error ${String(e).slice(0, 160)}`));
  await page.goto(`${bench.base}/star-talk3d-dev?shot=1`);
  await page.waitForFunction(() => window.__talkTest?.places, null, { timeout: 120000 });
  places ??= (await page.evaluate(() => window.__talkTest.places())).filter((p) => !arg.sets || String(arg.sets).split(",").includes(p.set));
  for (const p of places) {
    const name = `${p.set}-${w}x${h}`;
    const say = async (step) => {
      const s = await page.evaluate(look); seen++;
      console.log(JSON.stringify({ name, step, ...s }));
      for (const b of s.bad) fails.push(`${name} ${step}: ${b}`);
      if (arg.pics || s.bad.length) await page.screenshot({ path: `${out}/${name}-${step}.png`, timeout: 45000 });
    };
    try {
      await page.evaluate((q) => { window.__talk3dReady = false; window.__talkTest.open(q.arc, q.beat); }, p);
      // (a beat can open with a cut scene: skip it)
      await page.waitForFunction(() => { const b = [...document.querySelectorAll("button")].find((x) => /^Skip/.test(x.textContent ?? "")); if (b) { b.click(); return false; } return true; }, null, { timeout: 45000, polling: 500 });
      await page.waitForFunction(() => { [...document.querySelectorAll("button")].find((x) => /^Skip/.test(x.textContent ?? ""))?.click(); return window.__talk3dReady && ["line", "answers"].includes(document.querySelector("[data-talkui]")?.dataset.phase); }, null, { timeout: 60000, polling: 500 });
      const on = (secs) => page.evaluate((s) => new Promise((done) => { window.__talkSkip(s); requestAnimationFrame(() => requestAnimationFrame(done)); }), secs);
      await on(1.6); await say("line");
      for (let k = 0; k < 40; k++) {
        if ((await page.evaluate(() => document.querySelector("[data-talkui]")?.dataset.phase)) === "answers") break;
        await page.evaluate(() => document.querySelector("[data-talk-go]")?.click());
        await page.waitForTimeout(250);
      }
      await on(1.6); await say("answers");
    } catch (e) { fails.push(`${name}: ${String(e).slice(0, 160)}`); await page.screenshot({ path: `${out}/${name}-failed.png` }).catch(() => {}); }
  }
  await ctx.close();
}
await browser.close(); bench.close();
console.log(fails.length ? `\n${fails.length} wrong:\n${fails.join("\n")}` : "\nnothing wrong");
console.log(`${places?.length ?? 0} places, ${SIZES.length} sizes, ${seen} pictures judged in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(fails.length ? 1 : 0);
