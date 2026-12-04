#!/usr/bin/env node
// scripts/drive3d/neighbourhood-shots.mjs — STILLS (and a short film) OF THE DRIVE WITH ITS NEIGHBOURHOOD
// (lib/star/neighbourhood) on a 390×844 phone, deviceScaleFactor 1: your street, the roundabout, the high street
// and the lane, before (?nb=0, the old open fields) and after, for each area type; the map's own draws and
// triangles printed per still.
//
//   node scripts/drive3d/neighbourhood-shots.mjs --out DIR [--base http://localhost:3119] [--q medium]
//        [--areas city-suburb,lower-league-town,leafy-suburb] [--before 1] [--film 15] [--leg in|back]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && i + 1 < args.length ? args[i + 1] : d; };
const outDir = path.resolve(opt("out", "neighbourhood-shots"));
const base = opt("base", "http://localhost:3119");
const q = opt("q", "medium");
const leg = opt("leg", "in");
const areas = opt("areas", "city-suburb,lower-league-town,leafy-suburb").split(",");
const before = opt("before", "1") === "1";
const filmS = Number(opt("film", "0"));
const filmArea = opt("filmarea", areas[0]);
fs.mkdirSync(outDir, { recursive: true });
// where to stop for a still: metres along the drive (in) and a label
const SPOTS = leg === "in"
  ? [[8, "1-street"], [55, "2-street-on"], [100, "3-roundabout"], [136, "4-high-street"], [250, "5-lane"]]
  : [[60, "1-lane"], [200, "2-high-street"], [236, "3-roundabout"], [300, "4-street"]];
const exe = fs.existsSync("/opt/pw-browsers/chromium") && fs.statSync("/opt/pw-browsers/chromium").isFile() ? "/opt/pw-browsers/chromium" : undefined;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl", "--disable-dev-shm-usage", "--hide-scrollbars"] });

async function open(extra) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* fine */ } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("pageerror", e.message));
  page.on("console", (m) => { if (m.type() === "warning" && /neighbourhood/.test(m.text())) console.error("warn", m.text()); });
  await page.goto(`${base}/star-drive3d-dev?film=1&bare=1&car=hatch&call=none&event=none&q=${q}&leg=${leg}${extra}`, { waitUntil: "domcontentloaded", timeout: 240000 });
  await page.waitForFunction(() => !!window.__drive && !!window.__frameStep, null, { timeout: 300000 });
  await page.addStyleTag({ content: ".tr-float,[data-cookie-banner],[class*=\"fixed left-0 top-1/2\"],[data-page-guide],[data-pageguide],.page-guide{display:none!important}" });
  await page.waitForTimeout(1500);
  return { ctx, page };
}

async function stills(tag, extra) {
  const { ctx, page } = await open(extra);
  let t = 0;
  for (const [s, name] of SPOTS) {
    for (let k = 0; k < 400; k++) {
      const cs = await page.evaluate(() => window.__drive.S.car.s);
      if (cs >= s) break;
      t += 0.25; await page.evaluate((tt) => window.__frameStep.seek(tt), t);
    }
    await page.waitForTimeout(300);
    const file = path.join(outDir, `${tag}-${name}.png`);
    await page.screenshot({ path: file });
    const st = await page.evaluate(() => window.__drive.stats());
    console.log(`${tag} ${name}: scene ${st.calls} draws ${st.triangles} tris; map ${st.nb ? `${st.nb.draws} draws ${st.nb.triangles} tris` : "-"}`);
  }
  if (extra.includes("nb=0") === false) {
    const map = await page.evaluate(() => window.__drive.map);
    if (map) console.log(`${tag} places:`, map.places.map((p) => p.id).join(", "), JSON.stringify(map.counts));
  }
  await ctx.close();
}

// the transition clip garden → car (lib/star/transitions): a few moments, with and without the neighbourhood
async function clip(tag, extra) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript((qq) => { try { localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("star-3d-quality", qq); } catch { /* fine */ } }, q);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("pageerror", e.message));
  await page.goto(`${base}/star-transitions-dev?kind=garden-car&career=a&play=1&t=0${extra}`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => !!window.__transition && !!window.__frameStep, null, { timeout: 300000 });
  await page.addStyleTag({ content: "[data-cookie-banner],[data-chat-badge],#kib-cookie,.kib-chat-badge,.tr-float,[data-page-guide]{display:none!important}" });
  await page.waitForTimeout(800);
  for (const t of [0.5, 1.5, 2.55, 3.55]) {
    await page.evaluate((tt) => window.__frameStep.seek(tt), t);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(outDir, `${tag}-t${t}.png`) });
  }
  await ctx.close();
}

try {
  if (opt("clip", "0") === "1") { await clip(`clip-before-${q}`, "&nb=0"); await clip(`clip-after-${q}`, ""); }
  if (opt("drive", "1") === "1" && before) await stills(`before-${q}`, "&nb=0");
  if (opt("drive", "1") === "1") for (const a of areas) await stills(`after-${a}-${q}`, `&area=${a}`);
  if (filmS > 0) {
    const { ctx, page } = await open(`&area=${filmArea}&demo=1`);
    const fdir = path.join(outDir, "film-frames"); fs.mkdirSync(fdir, { recursive: true });
    const fps = 15;
    for (let i = 0; i < filmS * fps; i++) {
      await page.evaluate((tt) => window.__frameStep.seek(tt), 0.5 + i / fps);
      await page.screenshot({ path: path.join(fdir, `f${String(i).padStart(4, "0")}.png`) });
    }
    await ctx.close();
    try {
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", path.join(fdir, "f%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "24", path.join(outDir, `drive-${filmArea}-${q}.mp4`)]);
      console.log("film:", path.join(outDir, `drive-${filmArea}-${q}.mp4`));
    } catch (e) { console.error("ffmpeg:", e.message); }
  }
} finally { await browser.close(); }
