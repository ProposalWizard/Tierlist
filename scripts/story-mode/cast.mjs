#!/usr/bin/env node
/** Everybody in the story, three at a time: flock … node scripts/story-mode/cast.mjs --out=/tmp/x [--ch=1] [--size=390x844] */
import fs from "node:fs";
import path from "node:path";
import { openBench, openBrowser } from "./bench/bench.mjs";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.join("=") || "1"]; }));
const [width, height] = (arg.size ?? "390x844").split("x").map(Number), bench = await openBench(), browser = await openBrowser();
fs.mkdirSync(arg.out, { recursive: true });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.log("page error:", e.message));
await page.addInitScript(() => { localStorage.setItem("kib-cookie-consent", "no"); localStorage.setItem("star-3d-quality", "medium"); });
for (const n of [0, 1, 2, 3, 4, 5]) {
  await page.goto(`${bench.base}/star-story-mode-dev?page=cast&n=${n}&ch=${arg.ch ?? 1}&turn=${arg.turn ?? 0}`);
  await page.waitForSelector('[data-ready="true"]', { timeout: 120000 }); await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(arg.out, `cast-${arg.ch ?? 1}-${n}${arg.turn ? `-${arg.turn}` : ""}.png`) }); console.log("cast", n);
}
await browser.close(); bench.close(); process.exit(0);
