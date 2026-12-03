#!/usr/bin/env node
/**
 * PEOPLE STILLS IN THE PHYSIO ROOM (docs/plans/PEOPLE_OPTIONS.md): the story room's own light (the house
 * look, indoors), the same second as scripts/look-shots.mjs's still.
 *   node scripts/people-options.mjs man <tag> [port]   the room's own physio: physio-man-<tag>-{room,side,three,front,head}.webp
 *   node scripts/people-options.mjs sheet [port]       the darker-skinned presets and the cornrow / braid styles beside
 *                                                      3 lighter ones, each front, side and face, WITHOUT and WITH the
 *                                                      dark-skin light (toon/shader.ts TOON_DARK_SKIN) on the same page:
 *                                                      dark-presets-sheet-{before,after}.webp, skin-range-{before,after}.webp
 * Needs `npm run dev` on the port (default 3000). One browser, one page at a time, two people a page (memory;
 * PEOPLE_CACHE=<folder> keeps each pair, so a rerun carries on). The test hooks are
 * lib/star/world3d/storyPlaces/peopleTest.ts (?ppl=A&pset=<preset,preset>; window.__peopleShot(kind, i)).
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [mode = "man", a2, a3] = process.argv.slice(2);
const tag = mode === "man" ? a2 ?? "after" : "", port = (mode === "man" ? a3 : a2) ?? "3000";
const OUT = path.resolve("docs/plans/people-options");
fs.mkdirSync(OUT, { recursive: true });

/** [preset id, what he is on the sheet, in the six-across-the-range sheet]. Skin: 7 Dark, 6 Deep, 5 Brown (playerIdentity.ts SKIN_TONES). */
const SHEET = [
  ["ply-13", "Dark · waves, beard", 1], ["ply-20", "Dark · cornrows", 0],
  ["trk-fitness", "Dark · shaved", 0], ["ply-04", "Dark · short afro", 0],
  ["ply-03", "Deep · shaved, beard", 1], ["ply-16", "Deep · shoulder locs", 0],
  ["prs-pundit", "Brown · cornrows, beard", 1], ["ply-02", "Brown · braids, beard", 0],
  ["ply-46", "Olive · cornrows", 0], ["ply-52", "Tan · cornrows (compare)", 1],
  ["trk-physio", "Light (compare)", 1], ["trk-kit-man", "Porcelain (compare)", 1],
];

const ready = (page) => page.waitForFunction(() => !!window.__frameStep && !!window.__peopleShot, null, { timeout: 300000 });
const webp = (png, file, q = 82) => { const tmp = file.replace(/\.webp$/, ".png"); fs.writeFileSync(tmp, png); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-quality", String(q), file]); fs.unlinkSync(tmp); };

/** Open the room (its own physio, or these presets), step to second 2; `fn(page, looks)` takes the stills. A fresh browser each time (memory). */
async function room(presets, view, fn) {
  for (let k = 0; k < 6; k++) {
    const browser = await chromium.launch();
    const errs = [];
    try {
      const page = await browser.newPage({ viewport: view.viewport, deviceScaleFactor: view.dsf });
      await page.addInitScript(() => { try { localStorage.setItem("star-3d-quality", "high"); } catch {} });
      page.on("pageerror", (e) => errs.push(String(e)));
      await page.goto(`http://localhost:${port}/star-life-dev?place=physio-room&bare=1&gov=0&ppl=A${process.env.PEOPLE_Q ? `&${process.env.PEOPLE_Q}` : ""}${presets ? `&pset=${presets.join(",")}` : ""}`, { waitUntil: "domcontentloaded", timeout: 300000 });
      await ready(page);
      await page.waitForTimeout(2500);
      await ready(page);
      await page.evaluate(() => { for (const b of document.querySelectorAll("button")) if (b.textContent?.trim() === "No thanks") b.click(); });
      for (let s = 0.5; s <= 2; s += 0.5) { await ready(page); await page.evaluate((x) => window.__frameStep.seek(x), s); }
      await page.waitForTimeout(500);
      await page.evaluate(() => window.__frameStep.seek(2));
      const looks = await page.evaluate(() => { const d = window.__storyPlace?.debug?.(); return (d?.looks ?? []).map((l, i) => ({ stands: d.idles?.[i], ...(d.women?.[i] ? { woman: true, ...d.women[i] } : l) })); });
      const r = await fn(page, looks);
      if (errs.length) console.log(`  page errors: ${errs.slice(0, 2).join(" | ").slice(0, 300)}`);
      return r;
    } catch (e) { console.log(`  try ${k + 1} failed: ${String(e).slice(0, 140)}${errs.length ? ` | ${errs[0].slice(0, 200)}` : ""}`); await new Promise((r) => setTimeout(r, 25000)); } finally { await browser.close().catch(() => {}); }
  }
  return null;
}
const shot = async (page, kind, i = 0) => { await page.evaluate(([k, n]) => window.__peopleShot(k, n), [kind, i]); await page.waitForTimeout(200); return page.screenshot({ type: "png" }); };
const PHONE = { viewport: { width: 390, height: 844 }, dsf: 2 };
const CELL = { viewport: { width: 300, height: 400 }, dsf: 1 };

async function page3(file, title, cells, which) {
  const html = `<style>body{margin:0;background:#101418;font-family:Arial,Helvetica,sans-serif;color:#fff}h1{font-size:30px;margin:10px 12px}.w{display:flex;flex-wrap:wrap;gap:10px;padding:10px}.c{width:606px;background:#1b2128;border-radius:8px;padding:6px}.l{font-size:22px;font-weight:bold;padding:4px}.l span{font-weight:normal;font-size:14px;opacity:.8;margin-left:8px}.i{display:flex;gap:3px}img{width:200px;display:block}</style><h1>${title}</h1><div class="w">${cells.map(({ r, got }) => `<div class="c"><div class="l">${r[1]}<span>${r[0]}${got?.look ? ` · head ${got.look.head} · ${got.look.hairMesh ?? "own hair"} · stands: ${got.look.stands}` : ""}</span></div>${got ? `<div class="i">${got[which].map((b) => `<img src="data:image/png;base64,${b}">`).join("")}</div>` : "did not render"}</div>`).join("")}</div>`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 3 * 628 + 14, height: 100 }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.waitForTimeout(800);
    webp(await page.screenshot({ type: "png", fullPage: true }), file, 80);
  } finally { await browser.close().catch(() => {}); }
  console.log(`sheet: ${path.relative(process.cwd(), file)}`);
}

if (mode === "man") {
  await room(null, PHONE, async (page, looks) => {
    console.log(`physio: ${JSON.stringify(looks[0])}`);
    webp(await page.screenshot({ type: "png" }), path.join(OUT, `physio-man-${tag}-room.webp`));
    for (const k of ["side", "three", "front", "head"]) webp(await shot(page, k), path.join(OUT, `physio-man-${tag}-${k}.webp`));
  });
} else {
  const cells = [];
  const cacheDir = process.env.PEOPLE_CACHE;
  for (let b = 0; b < SHEET.length; b += 2) {
    const part = SHEET.slice(b, b + 2);
    const cf = cacheDir ? path.join(cacheDir, `pair-${part.map((r) => r[0]).join("+")}.json`) : null;
    const got = cf && fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf, "utf8")) : await room(part.map((r) => r[0]), CELL, async (page, looks) => {
      const out = part.map((_, i) => ({ look: looks[i], before: [], after: [] }));
      // the same page, the same people, the same frame: the dark-skin light off, then on
      for (const which of ["before", "after"]) {
        await page.evaluate((on) => { const D = window.__peopleTest; if (on) D.darkSkin(...D.darkSkinDefault, 1); else D.darkSkin(0, 0, 0, 0); }, which === "after");
        for (let i = 0; i < part.length; i++) for (const k of ["front", "side", "head"]) out[i][which].push((await shot(page, k, i)).toString("base64"));
      }
      return out;
    });
    if (cf && got) fs.writeFileSync(cf, JSON.stringify(got));
    part.forEach((r, i) => { cells.push({ r, got: got?.[i] ?? null }); console.log(`  ${r[0]}: ${got?.[i] ? JSON.stringify(got[i].look) : "FAILED"}`); });
  }
  for (const which of ["before", "after"]) {
    const word = which === "before" ? "BEFORE (as the game was)" : "AFTER (the dark-skin light on)";
    await page3(path.join(OUT, `dark-presets-sheet-${which}.webp`), `Darker skin tones, cornrows and braids in the physio room's light, ${word}: front, side, face`, cells, which);
    await page3(path.join(OUT, `skin-range-${which}.webp`), `Six people across the skin range, ${word}: nobody lighter may change`, cells.filter((c) => c.r[2]).reverse(), which);
  }
}
