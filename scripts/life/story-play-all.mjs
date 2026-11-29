#!/usr/bin/env node
/**
 * PLAY EVERY STORY (job Q): drives the story player (/star-stories-dev, window.__sp) in one headless Chromium
 * at a phone's size (390 x 844), 3D on (swiftshader), and plays every story in the book to an ending:
 * the first answer each time ("walk"), then, for stories with a cut scene hung off an answer, the last
 * answer each time ("last": another branch, other cut scenes). Records where each run ended, broke
 * (a crash, a story that stops, a beat that cannot open: red) or left a note (a 3D place with no picture,
 * an error on the page: amber), with a phone picture of every break.
 *
 * Run (a dev server on --base):  node scripts/life/story-play-all.mjs --base http://localhost:3417 --out <folder> [--only id,id] [--from N --to N]
 * Writes <out>/results.json (one row per run) and <out>/broke-*.png. Re-run skips stories already in it.
 * Then: node scripts/life/story-play-report.mjs <out>/results.json  → docs/plans/story-play-report.md
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "http://localhost:3105");
const OUT = path.resolve(arg("out", "story-play-out"));
const only = arg("only", "") ? new Set(arg("only").split(",")) : null;
const from = Number(arg("from", 0)), to = Number(arg("to", 9999));
const STEP_LIMIT = Number(arg("limit", 240)); // seconds a run may take
fs.mkdirSync(OUT, { recursive: true });
const RES = path.join(OUT, "results.json");
const results = fs.existsSync(RES) ? JSON.parse(fs.readFileSync(RES, "utf8")) : [];
const done = new Set(results.map((r) => `${r.arc}|${r.mode}`));
const save = () => fs.writeFileSync(RES, JSON.stringify(results, null, 1));

const browser = await chromium.launch({ args: ["--disable-dev-shm-usage", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* */ } });
let page, errs = [], loads = 0;
async function load() {
  if (page) await page.close().catch(() => {});
  page = await ctx.newPage();
  errs = [];
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 240)));
  await page.goto(`${BASE}/star-stories-dev`, { waitUntil: "domcontentloaded", timeout: 240000 });
  await page.waitForFunction(() => window.__spOpen, null, { timeout: 120000 });
  loads++;
}
await load();
await page.waitForSelector("[data-story]", { timeout: 120000 });
const list = await page.evaluate(() => [...document.querySelectorAll("[data-story]")].map((e) => ({ id: e.getAttribute("data-story"), cut: e.textContent.includes("🎬"), waiting: e.textContent.includes("game not built") })));
console.log(`${list.length} stories`);

async function play(id, mode) {
  errs = [];
  // the grid opens the player (loaded on demand); after that the player starts each story itself
  await page.evaluate((x) => (window.__sp ? window.__sp.start(x) : window.__spOpen(x)), id);
  await page.waitForFunction(() => window.__sp, null, { timeout: 120000 });
  await page.waitForTimeout(400);
  await page.evaluate((m) => window.__sp.walk(m, true), mode);
  const t0 = Date.now();
  let last = "", same = 0, st = null;
  const seenNodes = new Set();
  while ((Date.now() - t0) / 1000 < STEP_LIMIT) {
    await page.waitForTimeout(700);
    st = await page.evaluate(() => window.__sp.state());
    if (st.node) seenNodes.add(st.node);
    const k = `${st.node}|${st.view}|${st.between}|${st.path}`;
    same = k === last ? same + 1 : 0;
    last = k;
    if (!st.walking || st.broke) break;
    if (same > 40) break; // ~28 s on one screen: stuck
  }
  const secs = Math.round((Date.now() - t0) / 1000);
  const row = { arc: id, mode, secs, end: st?.end ?? null, broke: st?.broke ?? null, issues: st?.issues ?? [], node: st?.node, nodes: seenNodes.size, errors: errs.slice(0, 4) };
  if (!row.end && !row.broke) row.broke = { where: st?.node ?? "?", why: same > 40 ? `stuck on one screen (${st?.view ?? st?.between})` : "took too long", red: true };
  if (row.broke) row.trail = await page.evaluate(() => ({ debug: window.__sp.debug(), screens: (window.__spv || []).join(" > ") })).catch(() => null);
  if (row.broke) await page.screenshot({ path: path.join(OUT, `broke-${id}-${mode}.png`) }).catch(() => {});
  await page.evaluate(() => window.__sp.walk(null)).catch(() => {});
  return row;
}

let n = 0;
for (const [i, s] of list.entries()) {
  if (i < from || i > to || (only && !only.has(s.id))) continue;
  for (const mode of s.cut ? ["walk", "last"] : ["walk"]) {
    if (done.has(`${s.id}|${mode}`)) continue;
    let row;
    for (let attempt = 0; attempt < 4 && !row; attempt++) {
      try { row = await Promise.race([play(s.id, mode), new Promise((_, no) => setTimeout(() => no(new Error("no answer from the page for 6 minutes")), 360000))]); } catch (e) {
        // the browser tab died (memory on a busy machine): a fresh one, and one more try
        if (attempt === 3) row = { arc: s.id, mode, secs: 0, end: null, broke: { where: "?", why: `the browser tab died four times (out of memory on a busy machine): ${String(e).slice(0, 120)}`, red: true, memory: true }, issues: [], errors: errs.slice(0, 4) };
        await new Promise((r) => setTimeout(r, 5000));
        await load().catch(() => {});
      }
    }
    // the dev server went away (killed for memory): stop, so a re-run picks up from here, not record false breaks
    if ([...(row.errors ?? []), ...(row.issues ?? []), row.broke?.why ?? ""].some((x) => /Loading chunk|ERR_CONNECTION_REFUSED|net::ERR/.test(x))) {
      console.log(`${s.id} ${mode}: the dev server stopped answering; stopping (run again to carry on)`);
      await browser.close();
      process.exit(2);
    }
    row.waiting = s.waiting;
    results.push(row); save();
    console.log(`${i} ${s.id} ${mode}: ${row.end ? `ended ${row.end}` : `BROKE at ${row.broke?.where}: ${row.broke?.why}`} (${row.secs}s${row.issues.length ? `, ${row.issues.length} notes` : ""})`);
    if (++n % 8 === 0) await load(); // a fresh page now and then (3D memory)
  }
}
await browser.close();
console.log(`done: ${results.length} runs in ${RES}`);
