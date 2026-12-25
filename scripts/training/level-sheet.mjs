/**
 * A STILL OF EVERY LEVEL OF A TRAINING GAME, to look at by eye (the rule: anything made outside the drawings is
 * checked by eye). Opens the Training levels page and steps through with ▶.
 *
 *   node scripts/training/level-sheet.mjs <base> <out folder> <skill words> [from] [to] [wait ms]
 *   node scripts/training/level-sheet.mjs http://localhost:3170 /tmp/levels "free kick" 31 90
 */
import { chromium } from "playwright"; import fs from "node:fs";
const [BASE, OUT, SKILL, FROM = "31", TO = "90", WAIT = "700"] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.addInitScript(() => localStorage.setItem("kib-cookie-consent", "no"));
await p.goto(BASE + "/star-training-dev"); await p.waitForSelector(".tr-tab");
await p.locator(".tr-tab", { hasText: new RegExp(`^${SKILL}$`, "i") }).click();
await p.locator(`[data-set="${Math.ceil(Number(FROM) / 30)}"]`).click();
const tile = p.locator(`[data-level="${FROM}"]`); await tile.click(); if (await tile.count()) await tile.click().catch(() => {});
for (let n = Number(FROM); n <= Number(TO); n++) {
  await p.waitForTimeout(Number(WAIT)); await p.screenshot({ path: `${OUT}/${String(n).padStart(2, "0")}.jpg`, type: "jpeg", quality: 80 });
  if (n < Number(TO)) await p.locator('[aria-label="Next level"]').click();
}
console.log(SKILL, "done, page errors:", errs.length, errs.slice(0, 2).join(" | ").slice(0, 200)); await b.close();
