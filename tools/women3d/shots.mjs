#!/usr/bin/env node
/**
 * Phone stills of the women's test page (390x844, device scale 2), saved as WebP.
 *   node tools/women3d/shots.mjs <base url> <out dir> [shot[:t] ...]   e.g. lineup cards faces walk:0.3 walk:0.8 sit talk:1.2
 *   QS="wface=painted" is added to every page's query; NAME=<prefix> names the files (default M-women)
 */
import { chromium } from "playwright";
import path from "node:path";
import { createRequire } from "node:module";
// sharp from the repo or SHRINK_TOOLS=<dir> (the same tools folder the 3D scripts use)
const sharp = (() => { for (const d of [process.env.SHRINK_TOOLS, "."].filter(Boolean)) { try { return createRequire(path.join(path.resolve(d), "noop.js"))("sharp"); } catch { /* next */ } } throw new Error("sharp missing: set SHRINK_TOOLS"); })();
const [base, out, ...want] = process.argv.slice(2);
const shots = want.length ? want : ["lineup", "cards", "faces", "walk:0.3", "walk:0.85", "sit", "talk:0.8", "talk:2.0"];
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
page.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text().slice(0, 300)); });
page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 300)));
for (const s of shots) {
  const [shot, t] = s.split(":");
  await page.goto(`${base}/star-people-women-dev?shot=${shot}${t ? `&t=${t}` : ""}${process.env.QS ? `&${process.env.QS}` : ""}`, { waitUntil: "domcontentloaded", timeout: 180000 });
  await page.waitForFunction(() => window.__women?.ready, null, { timeout: 240000 });
  const no = page.getByRole("button", { name: "No thanks" });
  if (await no.count()) await no.first().click().catch(() => {});
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => window.__women.stats);
  const name = `${out}/${process.env.NAME ?? "M-women"}-${shot}${t ? `-${t.replace(".", "_")}` : ""}`;
  const png = await page.screenshot({ fullPage: false });
  await sharp(png).webp({ quality: 82 }).toFile(`${name}.webp`);
  const el = await page.$("#women-canvas");
  if (el) await sharp(await el.screenshot()).webp({ quality: 86 }).toFile(`${name}-view.webp`);
  console.log(name, JSON.stringify(info).slice(0, 400));
}
await browser.close();
