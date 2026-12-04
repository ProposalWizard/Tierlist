#!/usr/bin/env node
/**
 * 3D AUDIT STILLS (Dec 2026, docs/plans/3D_AUDIT.md): phone stills of every 3D place a player sees, through the
 * real test pages on a running dev server. The places the light page covers (shop, casino, office, signing,
 * crossbar, drills, gym, compound, farewell, ovation) are shot by scripts/look-moves.mjs instead.
 *   node scripts/audit3d/shots.mjs <port> [only,names]      AUDIT_TIER=high|low (default high)
 * Saves docs/plans/3d-audit/raw/<name>-<tier>.webp (390 x 844 at 2x) and prints the frame meter's numbers
 * (window.__frame3d: draws, triangles, fps on this machine) for each, also kept in raw/_cost-<tier>.json.
 * One browser per still (memory). Nothing in the game is changed.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const port = process.argv[2] ?? "3117", only = process.argv[3];
const tier = process.env.AUDIT_TIER ?? "high";
const OUT = path.resolve(process.env.AUDIT_OUT ?? "docs/plans/3d-audit/raw");
fs.mkdirSync(OUT, { recursive: true });

// a wide camera above and behind the walking player (place controllers' debugCamera)
const wideOf = (g, back, up) => `(() => { const c = window.${g}; const w = c.where(); const s = Math.sin(w.yaw ?? 0), k = Math.cos(w.yaw ?? 0);
  c.debugCamera([w.x - s * ${back} + k * ${back * 0.5}, ${up}, w.z - k * ${back} - s * ${back * 0.5}], [w.x + s * 4, 1, w.z + k * 4]); })()`;
// in front of him, looking back at his face (and the place behind him)
const faceOf = (g, d, up, at = 1.5) => `(() => { const c = window.${g}; const w = c.where(); const s = Math.sin(w.yaw ?? 0), k = Math.cos(w.yaw ?? 0);
  c.debugCamera([w.x + s * ${d}, ${up}, w.z + k * ${d}], [w.x, ${at}, w.z]); })()`;
const clickCard =(label) => `(() => { for (const c of document.querySelectorAll('.rt-card')) if (c.querySelector('.rt-ct')?.textContent?.trim() === ${JSON.stringify(label)}) c.querySelector('button')?.click(); })()`;
const clickText = (t) => `(() => { for (const b of document.querySelectorAll('button')) if (b.textContent?.includes(${JSON.stringify(t)})) { b.click(); break; } })()`;
/** Hold a night (Ballon d'Or, awards) at one beat: its own `seek`, the plan's time as an expression of `n`. */
const holdAt = (g, at) => `(() => { const n = window.${g}; if (n) n.seek(${at}); })()`;
const seek = (t) => `(() => window.__frameStep?.seek?.(${t}))()`;

/** [name, url, seconds to wait after load, js before the shot, seconds after the js, a second js, seconds after it]. */
const SHOTS = [
  ["garden", "/star-garden3d-dev?bare=1", 8],
  ["garden-wide", "/star-garden3d-dev?bare=1", 8, wideOf("__garden3d", 16, 11), 3],
  ["garden-levels", "/star-garden-levels-dev?level=3&bare=1", 10],
  ["house", "/star-home3d-dev?bare=1&tier=villa", 8],
  
  ["house-starter", "/star-home3d-dev?bare=1&tier=starter", 8],
  ["garden-face", "/star-garden3d-dev?bare=1", 8, faceOf("__garden3d", 1.6, 1.6), 3],
  ["house-face", "/star-home3d-dev?bare=1&tier=villa", 8, faceOf("__home3d", 1.6, 1.6), 3],
  ["house-room", "/star-home3d-dev?bare=1&tier=villa", 8, faceOf("__home3d", 4, 2.3, 1.1), 3],
  ["street-face", "/star-street-dev?bare=1", 8, faceOf("__street3d", 1.6, 1.6), 3],
  ["street", "/star-street-dev?bare=1", 8],
  ["street-wide", "/star-street-dev?bare=1", 8, wideOf("__street3d", 8, 16), 3],
  ["barber", "/star-street-dev?barber=1&bare=1&seated=1", 10],
  ["barber-room", "/star-street-dev?barber=1&bare=1", 10],
  ["drive", "/star-drive3d-dev?free=home&film=1", 12],
  ["drive-foot", "/star-drive3d-dev?free=highstreet&foot=1&film=1", 12],
  ["drive-moment", "/star-drive3d-dev?free=home&foot=1&moment=kickabout&film=1", 12],
  ["drive-map", "/star-drive3d-dev?career=1&map=1", 14],
  ["drive-town", "/star-drive3d-dev?career=1&towns=3&film=1", 14],
  ["compound-arrive", "/star-world3d-dev?place=compound&demo=arrive", 14],
  ["gym-bench", "/star-world3d-dev?place=gym&demo=bench", 14],
  ["world-lounge", "/star-world3d-dev?place=house&demo=sofa", 14],
  ["training3d", "/star-training3d-dev", 12],
  ["freeroam-bench", "/star-3d-bench-dev/scene?scene=play3d&clean=1", 12],
  ["ballondor", "/star-retirement-dev", 6, clickCard("You win · 3D"), 16],
  ["ballondor-late", "/star-retirement-dev", 6, clickCard("You win · 3D"), 34],
  ["awards", "/star-awards-night-dev", 5, clickText("Play the night"), 16],
  // audit fixes (docs/plans/audit-fixes/): the same beat every time, held with the night's own seek
  ["ballondor-pause", "/star-retirement-dev", 6, clickCard("You win · 3D"), 10, holdAt("__bdorNight", "n.plan.pauseAt + 0.8"), 4],
  ["awards-nominees", "/star-awards-night-dev", 5, clickText("Play the night"), 10, holdAt("__awardsNight", "n.plan.awards[0].nomineesAt + 1.2"), 4],
  ["awards-late", "/star-awards-night-dev", 5, clickText("Play the night"), 34],
  ...["signing", "goal", "trophy", "walkout", "press", "mentor", "farewell"].map((f) => [`cut-${f}`, `/star-3d-bench-dev/scene?scene=director&fixture=${f}&clean=1`, 10, seek(4), 3]),
  ["cut-goal-late", "/star-3d-bench-dev/scene?scene=director&fixture=goal&clean=1", 10, seek(8), 3],
  ["transition-car", "/star-transitions-dev?kind=garden-car&career=a&play=1&t=3", 10, seek(3), 3],
  ["transition-door", "/star-transitions-dev?kind=front-door&career=a&play=1&t=3", 10, seek(3), 3],
  ["home-player", "/star-3d-bench-dev/home", 10],
  ["talk3d", "/star-talk3d-dev", 14],
];

const cost = {};
const costFile = path.join(OUT, `_cost-${tier}.json`);
try { Object.assign(cost, JSON.parse(fs.readFileSync(costFile, "utf8"))); } catch {}
async function shoot([name, url, wait, js, after, js2, after2]) {
  const browser = await chromium.launch();
  const errs = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); localStorage.setItem("kib-cookie-ok", "1"); } catch {} }, tier);
    page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
    const sep = url.includes("?") ? "&" : "?";
    await page.goto(`http://localhost:${port}${url}${sep}fps=1&gov=0&q=${tier}`, { waitUntil: "domcontentloaded", timeout: 300000 });
    await page.waitForSelector("canvas", { timeout: 240000 }).catch(() => {});
    // the place is up when the frame meter counts a real scene (the loading screen draws a few calls only)
    if (!js) await page.waitForFunction(() => (window.__frame3d?.draws ?? 0) > 25, null, { timeout: 150000, polling: 500 }).catch(() => errs.push("never drew a full scene"));
    await page.waitForTimeout(wait * 1000);
    await page.evaluate(() => { for (const b of document.querySelectorAll("button")) if (b.textContent?.trim() === "No thanks") b.click(); }).catch(() => {});
    if (js) { await page.evaluate(js).catch((e) => errs.push(`js: ${String(e).slice(0, 120)}`)); await page.waitForTimeout((after ?? 3) * 1000);
      await page.evaluate(() => { for (const b of document.querySelectorAll("button")) if (b.textContent?.trim() === "No thanks") b.click(); }).catch(() => {}); await page.waitForTimeout(500); }
    // a second step (hold a night at one beat once it is up)
    if (js2) { await page.evaluate(js2).catch((e) => errs.push(`js2: ${String(e).slice(0, 120)}`)); await page.waitForTimeout((after2 ?? 3) * 1000); }
    const f = await page.evaluate(() => { const x = window.__frame3d; return x ? { draws: x.draws, tris: x.tris, fps: Math.round(x.fps), worstMs: Math.round(x.worstMs), shadow: x.shadowDraws, skinned: x.skinnedDraws, posts: x.posts, px: x.pixelRatio } : null; }).catch(() => null);
    await page.evaluate(() => { document.querySelectorAll("[data-frame-meter]").forEach((e) => { e.style.display = "none"; e.remove(); }); }).catch(() => {});
    const png = await page.screenshot({ type: "png" });
    const file = path.join(OUT, `${name}-${tier}.webp`);
    const tmp = file.replace(/\.webp$/, ".png"); fs.writeFileSync(tmp, png);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-quality", "80", file]); fs.unlinkSync(tmp);
    cost[name] = f; fs.writeFileSync(costFile, JSON.stringify(cost, null, 1));
    console.log(`${name}: ${JSON.stringify(f)}${errs.length ? `  errors: ${errs.slice(0, 2).join(" | ")}` : ""}`);
  } catch (e) {
    console.log(`${name}: failed ${String(e).slice(0, 160)}`);
  } finally { await browser.close().catch(() => {}); }
}
for (const s of SHOTS) {
  if (only && !only.split(",").includes(s[0])) continue;
  if (process.env.AUDIT_SKIP_DONE && fs.existsSync(path.join(OUT, `${s[0]}-${tier}.webp`))) continue;
  await shoot(s);
}
