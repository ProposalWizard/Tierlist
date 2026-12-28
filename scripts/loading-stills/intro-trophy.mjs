#!/usr/bin/env node
/**
 * THE OPENING'S STILLS (28 Nov 2026; Harry: "match the vibe of the app icon … the lifting of the trophy"): our own
 * 3D trophy lift (lib/star/cutscene/testScenes.ts "intro-trophy": you, the gold cup, the crowd, at the warm end
 * of the day) rendered at 9:16 and saved small for the opening (components/star/loading/BootScreen.tsx).
 *
 *   node scripts/loading-stills/intro-trophy.mjs [--base=http://localhost:3117] [--t=2.6,3.6] [--out=public/star/loading] [--only=tall|wide]
 *
 * TALL (phones) and WIDE (computers, card B2: "intro-trophy-wide", its own camera, so his head and the cup clear the
 * title; the tall stills cut on a wide screen showed neither). The wide ones are intro-trophy-<n>-wide.webp, 1600 x 900.
 *
 * Writes intro-trophy-1.webp (the cup going up) and intro-trophy-2.webp (the roar), 720 x 1280, about 50-60 KB
 * (3.4% cropped off each edge: the bench page's admin tab sits on the left edge). No paid service: the game's own
 * renderer, headless.
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.split("=").slice(1).join("=") ?? d;
const BASE = flag("base", "http://localhost:3117");
const OUT = flag("out", "public/star/loading");
const TS = flag("t", "2.6,3.6").split(",").map(Number);
const exe = fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const SHAPES = [
  { name: "tall", fixture: "intro-trophy", viewport: { width: 360, height: 640 }, scale: 2, suffix: "", quality: 72 },
  { name: "wide", fixture: "intro-trophy-wide", viewport: { width: 1280, height: 720 }, scale: 1.25, suffix: "-wide", quality: 74 },
].filter((x) => !flag("only") || flag("only") === x.name);
for (const shape of SHAPES) {
const ctx = await browser.newContext({ viewport: shape.viewport, deviceScaleFactor: shape.scale });
await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("star-3d-quality", "high"); } catch { /* fine */ } });
const page = await ctx.newPage();
await page.goto(`${BASE}/star-3d-bench-dev/scene?scene=director&fixture=${shape.fixture}&clean=1&cam=old`, { waitUntil: "load", timeout: 300000 });
await page.waitForFunction(() => window.__frameStep && window.__styleReady !== false, null, { timeout: 300000 });
await page.addStyleTag({ content: ".tr-float,[data-page-guide],[data-cookie-banner]{display:none!important}" });
await page.waitForTimeout(1500);
fs.mkdirSync(OUT, { recursive: true });
for (const [i, t] of TS.entries()) {
  await page.evaluate((t) => window.__frameStep.seek(t), t);
  await page.waitForTimeout(300);
  const png = path.join(OUT, `intro-trophy-${i + 1}${shape.suffix}.png`);
  await page.screenshot({ path: png });
  const webp = png.replace(/\.png$/, ".webp");
  execFileSync("python3", ["-I", "-c", `from PIL import Image; im=Image.open(${JSON.stringify(png)}).convert("RGB"); W,H=im.size; im=im.crop((int(W*0.034),int(H*0.034),int(W*0.966),int(H*0.966))).resize((W,H)); im.save(${JSON.stringify(webp)}, "WEBP", quality=${shape.quality}, method=6)`]);
  fs.unlinkSync(png);
  console.log(webp, Math.round(fs.statSync(webp).size / 1024), "KB");
}
await ctx.close();
}
await browser.close();
