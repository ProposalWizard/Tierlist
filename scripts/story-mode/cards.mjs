#!/usr/bin/env node
/** Pictures of the score cards, no 3D: node scripts/story-mode/cards.mjs --out=/tmp/x --match=firsthalf,cage1 [--to=3-0] [--at=400,2600] [--size=390x844,844x390,1440x900] [--root=<another checkout>] [--calm] */
import fs from "node:fs";
import path from "node:path";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.join("=") || "1"]; }));
const { openBench, openBrowser } = await import(arg.root ? path.resolve(arg.root, "scripts/story-mode/bench/bench.mjs") : "./bench/bench.mjs");
const bench = await openBench(), url = bench.url ?? bench.base ?? bench.address ?? bench, browser = await openBrowser();
fs.mkdirSync(arg.out, { recursive: true });
for (const size of (arg.size ?? "390x844,844x390,1440x900").split(",")) for (const m of arg.match.split(",")) {
  const [width, height] = size.split("x").map(Number), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: width > 1000 ? 1 : 2, reducedMotion: arg.calm ? "reduce" : "no-preference" });
  page.on("pageerror", (e) => console.log("page error:", e.message));
  page.on("console", (c) => { if (c.type() === "error") console.log("console:", c.text().slice(0, 200)); });
  await page.goto(`${String(url).replace(/\/$/, "")}/?page=card&match=${m}${arg.to ? `&to=${arg.to}` : ""}`);
  await page.waitForSelector("[data-sm-card]");
  let was = 0;
  for (const at of (arg.at ?? "900").split(",").map(Number)) { await page.waitForTimeout(at - was); was = at; const f = path.join(arg.out, `${m}-${size}${arg.at ? `-${at}` : ""}.png`); await page.screenshot({ path: f }); console.log(f); }
  await page.close();
}
await browser.close(); bench.close(); process.exit(0);
