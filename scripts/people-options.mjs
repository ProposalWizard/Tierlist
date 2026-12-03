#!/usr/bin/env node
/**
 * PEOPLE STILLS (docs/plans/PEOPLE_OPTIONS.md). No dev server: the script packs
 * scripts/people-options-harness.ts with esbuild and serves it with public/ (the scripts/material-shots.mjs
 * `light` way; the Next dev server needs about 4 GB for these pages). One browser at a time.
 *   node scripts/people-options.mjs man <tag>     the physio room's own physio, the room's own light:
 *                                                 docs/plans/people-options/physio-man-<tag>-{room,side,three,front,head}.webp
 *   node scripts/people-options.mjs sheet         dark-skinned presets and cornrow / braid / coily styles beside 3 lighter
 *                                                 ones, front, side and face, the dark-skin light (toon/shader.ts
 *                                                 TOON_DARK_SKIN) OFF then ON on the same page and frame:
 *                                                 dark-presets-sheet-{before,after}.webp, skin-range-{before,after}.webp
 *   node scripts/people-options.mjs kart <tag>    karting: the race camera and close shots of your kart
 *                                                 (tag "before" draws the old box figures, ?kdriver=box):
 *                                                 karting-drivers-<tag>.webp (+ -close, -side, -low)
 * PEOPLE_Q=<more address words> is added to every page (e.g. darkskin=0).
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [mode = "man", tag = "after"] = process.argv.slice(2);
const OUT = path.resolve("docs/plans/people-options");
fs.mkdirSync(OUT, { recursive: true });

// ── the light page: esbuild bundle + a small file server (public/ for the models and pictures) ──
const root = path.resolve(".");
let esbuild;
try { esbuild = require("esbuild"); } catch {
  const npx = path.join(os.homedir(), ".npm/_npx");
  const hit = fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")).find((d) => fs.existsSync(d)) : null;
  if (!hit) { console.error("people-options: esbuild not found (run `npx tsx -v` once to fetch it)."); process.exit(1); }
  esbuild = require(hit);
}
const bundle = fs.mkdtempSync(path.join(os.tmpdir(), "people-options-"));
await esbuild.build({
  entryPoints: [path.join(root, "scripts/people-options-harness.ts")], bundle: true, format: "esm", splitting: true, outdir: bundle,
  platform: "browser", target: "es2020", jsx: "automatic", alias: { "@": root }, logLevel: "error", sourcemap: false,
  define: { "process.env.NODE_ENV": '"development"', "process.env": "{}" },
});
process.on("exit", () => { try { fs.rmSync(bundle, { recursive: true, force: true }); } catch {} });
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".hdr": "application/octet-stream", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };
const HTML = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#0b0d10;overflow:hidden}#host{position:fixed;inset:0}canvas{display:block;width:100%;height:100%}</style><div id="host"></div><script type="module" src="/_light/people-options-harness.js"></script>`;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if (u === "/p" || u === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end(HTML); return; }
  // WOMEN_SERVE=<folder>: test files at /_w/ (the women options' MakeHuman file with the female shape)
  const wdir = process.env.WOMEN_SERVE ? path.resolve(process.env.WOMEN_SERVE) : null;
  const base = u.startsWith("/_light/") ? bundle : wdir && u.startsWith("/_w/") ? wdir : path.join(root, "public");
  const file = u.startsWith("/_light/") ? path.join(bundle, u.slice(8)) : wdir && u.startsWith("/_w/") ? path.join(wdir, u.slice(4)) : path.join(root, "public", u);
  if (!file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { if (process.env.SHOW_404) console.error("404", u); res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const extra = `&gov=0${process.env.PEOPLE_Q ? `&${process.env.PEOPLE_Q}` : ""}`;

const webp = (png, file, q = 82) => { const tmp = file.replace(/\.webp$/, ".png"); fs.writeFileSync(tmp, png); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-quality", String(q), file]); fs.unlinkSync(tmp); };
const PHONE = { viewport: { width: 390, height: 844 }, dsf: 2 };
const CELL = { viewport: { width: 300, height: 400 }, dsf: 1 };

/** Open one page, step to second `t`, then `fn(page)`. A fresh browser each time (memory); two tries. */
async function open(query, view, t, fn, tier = "high") {
  for (let k = 0; k < 2; k++) {
    const browser = await chromium.launch();
    const errs = [];
    try {
      const page = await browser.newPage({ viewport: view.viewport, deviceScaleFactor: view.dsf });
      await page.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); } catch {} }, tier);
      page.on("pageerror", (e) => errs.push(String(e)));
      page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
      await page.goto(`http://127.0.0.1:${port}/p?${query}${extra}`, { waitUntil: "domcontentloaded", timeout: 240000 });
      await page.waitForFunction(() => !!window.__frameStep || !!window.__lightError, null, { timeout: 240000 });
      const le = await page.evaluate(() => window.__lightError);
      if (le) throw new Error(le);
      for (let s = 0.5; s <= t; s += 0.5) await page.evaluate((x) => window.__frameStep.seek(x), s);
      await page.waitForTimeout(1500);
      await page.evaluate((x) => window.__frameStep.seek(x), t);
      const r = await fn(page);
      if (errs.length) console.log(`  page errors: ${errs.slice(0, 3).join(" | ").slice(0, 400)}`);
      return r;
    } catch (e) { console.log(`  try ${k + 1} failed: ${String(e).slice(0, 200)}${errs.length ? ` | ${errs[0].slice(0, 300)}` : ""}`); } finally { await browser.close().catch(() => {}); }
  }
  return null;
}
const shot = async (page, kind, i = 0) => { await page.evaluate(([k, n]) => window.__peopleShot(k, n), [kind, i]); await page.waitForTimeout(150); return page.screenshot({ type: "png" }); };
const debugOf = (page) => page.evaluate(() => { const d = window.__storyPlace?.debug?.(); return (d?.looks ?? []).map((l, i) => (d.women?.[i] ? { woman: true, ...d.women[i], stands: d.idles?.[i] } : { ...l, stands: d.idles?.[i] })); });

/** [preset id, what he is, in the six-across-the-range sheet]. Skin: Dark, Deep, Brown, Olive, Tan, Light, Porcelain (playerIdentity.ts SKIN_TONES). */
const SHEET = [
  ["ply-13", "Dark · waves", 1], ["ply-20", "Dark · cornrows", 0],
  ["trk-fitness", "Dark · shaved", 0], ["ply-04", "Dark · short afro", 0],
  ["mgr-locs-boss", "Dark · long locs", 0], ["ply-07", "Dark · curly top", 0],
  ["ply-03", "Deep · shaved, beard", 1], ["ply-16", "Deep · shoulder locs", 0],
  ["ply-09", "Deep · high-top", 0], ["ply-19", "Deep · twists", 0],
  ["prs-pundit", "Brown · cornrows, beard", 1], ["ply-02", "Brown · braids, beard", 0],
  ["ply-46", "Olive · cornrows", 0], ["ply-52", "Tan · cornrows", 1],
  ["trk-physio", "Light (compare)", 1], ["trk-kit-man", "Porcelain (compare)", 1],
];

async function sheetPage(file, title, cells, which) {
  const html = `<style>body{margin:0;background:#101418;font-family:Arial,Helvetica,sans-serif;color:#fff}h1{font-size:28px;margin:10px 12px}.w{display:flex;flex-wrap:wrap;gap:10px;padding:10px}.c{width:606px;background:#1b2128;border-radius:8px;padding:6px}.l{font-size:22px;font-weight:bold;padding:4px}.l span{font-weight:normal;font-size:14px;opacity:.8;margin-left:8px}.i{display:flex;gap:3px}img{width:200px;display:block}</style><h1>${title}</h1><div class="w">${cells.map(({ r, got }) => `<div class="c"><div class="l">${r[1]}<span>${r[0]}${got?.look ? ` · ${got.look.skinId ?? ""} · head ${got.look.head} · ${got.look.hairMesh ?? (got.look.cut?.scalp ? "shaved" : "own cut")}` : ""}</span></div>${got ? `<div class="i">${got[which].map((b) => `<img src="data:image/png;base64,${b}">`).join("")}</div>` : "did not render"}</div>`).join("")}</div>`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 3 * 628 + 14, height: 100 }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.waitForTimeout(500);
    webp(await page.screenshot({ type: "png", fullPage: true }), file, 80);
  } finally { await browser.close().catch(() => {}); }
  console.log(`sheet: ${path.relative(root, file)}`);
}

if (mode === "man") {
  await open("place=physio-room&bare=1&ppl=A", PHONE, 2, async (page) => {
    console.log(`physio: ${JSON.stringify((await debugOf(page))[0])}`);
    webp(await page.screenshot({ type: "png" }), path.join(OUT, `physio-man-${tag}-room.webp`));
    for (const k of ["side", "three", "front", "head"]) webp(await shot(page, k), path.join(OUT, `physio-man-${tag}-${k}.webp`));
  });
} else if (mode === "sheet") {
  const cells = [];
  const only = process.env.PEOPLE_ONLY?.split(",");
  for (let b = 0; b < SHEET.length; b += 2) {
    const part = SHEET.slice(b, b + 2);
    if (only && !part.some((r) => only.includes(r[0]))) continue;
    // PEOPLE_CACHE=<folder>: keep each pair's pictures, so a rerun only redoes the ones that failed
    const cf = process.env.PEOPLE_CACHE ? path.join(process.env.PEOPLE_CACHE, `pair-${part.map((r) => r[0]).join("+")}.json`) : null;
    const got = cf && fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf, "utf8")) : await open(`place=physio-room&bare=1&ppl=A&pset=${part.map((r) => r[0]).join(",")}`, CELL, 2, async (page) => {
      const looks = await debugOf(page);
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
    await sheetPage(path.join(OUT, `dark-presets-sheet-${which}.webp`), `Darker skin, cornrows, braids, locs and coily hair in the physio room's light, ${word}: front, side, face`, cells, which);
    await sheetPage(path.join(OUT, `skin-range-${which}.webp`), `Six people across the skin range, ${word}: the lighter ones must not change`, cells.filter((c) => c.r[2]), which);
  }
} else if (mode === "women") {
  // node scripts/people-options.mjs women <A|B|C> [wfile]: the physio (a woman) in the physio room, docs/plans/WOMEN_REBUILD.md.
  // A and C draw her Style A body as the files stand (C: after tools/women3d/build_women.mjs is re-run); B the MakeHuman human
  // with its female shape (?wfile=/_w/human-f.glb with WOMEN_SERVE). Stills: docs/plans/women-options/<tag>-<shot>.webp
  const WOUT = path.resolve("docs/plans/women-options");
  fs.mkdirSync(WOUT, { recursive: true });
  const wq = `place=physio-room&bare=1&ppl=A&wopt=${tag === "B" ? "B" : "A"}${process.argv[4] ? `&wfile=${process.argv[4]}` : ""}`;
  const save = (png, k) => webp(png, path.join(WOUT, `${tag}-${k}.webp`));
  if (!process.env.WOMEN_ONLY_HAIR) await open(wq, PHONE, 2, async (page) => {
    console.log(`  her: ${JSON.stringify((await debugOf(page))[0])}`);
    save(await page.screenshot({ type: "png" }), "room");
    for (const k of ["front", "three", "side", "head"]) save(await shot(page, k), k);
    // the whole body on the open floor by the door (the bed stands in front of her own spot), then a walking frame
    await page.evaluate(() => window.__peoplePlace(0));
    await page.evaluate(() => window.__frameStep.seek(2.2));
    save(await shot(page, "full"), "full");
    const t0 = await page.evaluate(() => { window.__peopleShot(null); return window.__peopleWalk(0); });
    console.log(`  walking: ${t0}`);
    for (const t of [2.4, 2.8, 3.1]) await page.evaluate((x) => window.__frameStep.seek(x), t);
    save(await shot(page, "walk"), "walk");
  });
  // three hairstyles made for her, each on a woman whose hair it suits (RUL-3D-010)
  // WOMEN_HAIRS="style:heritage,…" to look at others (WOMEN_ONLY_HAIR=1: skip the room shots)
  const hairs = process.env.WOMEN_HAIRS ? process.env.WOMEN_HAIRS.split(",").map((x) => x.split(":")) : [["ponytail", "white"], ["locsLong", "black"], ["bob", "southAsian"]];
  for (const [hair, her] of hairs) {
    await open(`${wq}&whair=${hair}&wher=${her}`, PHONE, 2, async (page) => {
      save(await shot(page, "head"), `hair-${hair}`);
      save(await shot(page, "three"), `hair-${hair}-three`);
    });
  }
} else if (mode === "wsheet") {
  // the contact sheet: node scripts/people-options.mjs wsheet "A,B,C" → docs/plans/women-options/women-options-sheet.webp
  const WOUT = path.resolve("docs/plans/women-options");
  const opts = tag.split(",");
  const NAME = { A: "A  Current", B: "B  MakeHuman woman", C: "C  Rebuilt Style A woman", D: "D  Free pack woman" };
  const shots = ["front", "three", "side", "full", "walk", "head", "hair 1", "hair 2", "hair 3"];
  // each option's three hairstyles (long tied back, shoulder locs, a bob): A and B wear the styles they have, C its new ones
  const HAIRS = { A: ["ponytail", "locsLong", "bob"], B: ["ponytail", "locsLong", "bob"], C: ["longTied", "locsLongW", "bobW"] };
  const hairOf = (o, s) => (HAIRS[o] ?? [])[Number(s.slice(5)) - 1];
  const file = (o, s) => (s.startsWith("hair ") ? `${o}-hair-${hairOf(o, s)}.webp` : `${o}-${s}.webp`);
  const cap = (o, s) => (s.startsWith("hair ") ? `<i>${hairOf(o, s) ?? ""}</i>` : "");
  const WHY = { D: "no free woman model in the repo" };
  const img = (f, c, why) => fs.existsSync(f) ? `<b class="c"><img src="data:image/webp;base64,${fs.readFileSync(f).toString("base64")}">${c}</b>` : `<div class="no">${why ?? "not made"}</div>`;
  const html = `<style>body{margin:0;background:#101418;font-family:Arial,Helvetica,sans-serif;color:#fff}h1{font-size:44px;margin:14px 18px}.r{display:flex;align-items:center;gap:6px;padding:8px 12px}.L{width:300px;font-size:96px;font-weight:bold;line-height:1}.L span{display:block;font-size:26px;font-weight:normal;opacity:.85;margin-top:8px}.c{position:relative;display:block}.c i{position:absolute;left:0;right:0;bottom:6px;text-align:center;font-style:normal;font-size:18px;background:#000a;padding:3px 0}img,.no{width:195px;height:422px;object-fit:cover;border-radius:6px;display:block}.no{background:#222;display:flex;align-items:center;justify-content:center;text-align:center;font-size:18px;padding:0 10px;box-sizing:border-box}.h{display:flex;gap:6px;padding:0 12px 0 318px;font-size:20px;opacity:.8}.h div{width:195px;text-align:center}</style><h1>Women options: the physio, the same room, the same frame</h1><div class="h">${shots.map((s) => `<div>${s}</div>`).join("")}</div>${opts.map((o) => `<div class="r"><div class="L">${o}<span>${NAME[o]?.slice(3) ?? ""}</span></div>${shots.map((s) => img(path.join(WOUT, file(o, s)), cap(o, s), WHY[o])).join("")}</div>`).join("")}`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 330 + shots.length * 201, height: 100 }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await page.waitForTimeout(500);
    webp(await page.screenshot({ type: "png", fullPage: true }), path.join(WOUT, "women-options-sheet.webp"), 80);
  } finally { await browser.close().catch(() => {}); }
  console.log("sheet: docs/plans/women-options/women-options-sheet.webp");
} else if (mode === "eval") {
  // node scripts/people-options.mjs eval '<page address words>' '<expression>' [shot.webp]: a number out of a page (checks)
  const [, q, expr, file] = process.argv.slice(2);
  await open(q, PHONE, 9, async (page) => {
    console.log(JSON.stringify(await page.evaluate(expr), null, 1));
    if (file) webp(await page.screenshot({ type: "png" }), path.resolve(file));
  });
} else if (mode === "kart") {
  const box = tag === "before" ? "&kdriver=box" : "";
  const shots = [["", "", "high"], ["-close", "&kcam=close", "high"], ["-side", "&kcam=side", "high"], ["-low", "", "low"]];
  for (const [suf, cam, tier] of shots) {
    if (tag === "before" && suf === "-side") continue;
    await open(`kart=1&bot=0.6${box}${cam}`, PHONE, 9, async (page) => {
      const file = path.join(OUT, `karting-drivers-${tag}${suf}.webp`);
      webp(await page.screenshot({ type: "png" }), file);
      console.log(`kart: ${path.relative(root, file)}`);
    }, tier);
  }
  // the frame time of the race on this machine (software GL: only a relative number)
  await open(`kart=1&bot=0.6${box}`, PHONE, 9, async (page) => {
    const ms = await page.evaluate(async () => { const t0 = performance.now(); for (let i = 0; i < 20; i++) await window.__frameStep.seek(9 + i * 0.05); return (performance.now() - t0) / 20; });
    console.log(`kart frame (software GL, ${tag}): ${ms.toFixed(1)} ms`);
  }, "medium");
}
server.close();
