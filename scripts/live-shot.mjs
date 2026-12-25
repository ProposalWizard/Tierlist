#!/usr/bin/env node
/**
 * scripts/live-shot.mjs — one picture of a page of this repo's own copy of the
 * site, for showing a change during a live share (scripts/live-watch.mts
 * starts that copy on localhost:3100).
 *
 *   node scripts/live-shot.mjs /admin
 *   node scripts/live-shot.mjs /star-dev --click "Continue" --click "Shop" --out shop.jpg
 *
 * --click <words>  press the button or link with those words (as often as needed)
 * --wide           laptop size (admin pages are, by themselves); else a phone
 * --to <words>     scroll until those words are in the middle
 * --port <n>       another port
 */
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2), all = (n) => args.flatMap((a, i) => (a === `--${n}` && args[i + 1] ? [args[i + 1]] : []));
const page = args.find((a) => a.startsWith("/")) ?? "/", port = all("port")[0] ?? 3100, wide = args.includes("--wide") || page.startsWith("/admin");
const out = path.resolve(all("out")[0] ?? path.join(os.tmpdir(), "kib-live", `shot${page.replace(/\W+/g, "-")}.jpg`));

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch().catch(() => chromium.launch({ executablePath: "/opt/pw-browsers/chromium" })).catch(() => chromium.launch({ channel: "chrome" }));
try {
  const tab = await browser.newPage(wide ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const problems = [];
  tab.on("pageerror", (e) => problems.push(e.message));
  // The first look at a page that isn't ready yet can take a minute or two.
  await tab.goto(`http://localhost:${port}${page}`, { waitUntil: "domcontentloaded", timeout: 180_000 });
  await tab.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  for (const words of all("click")) {
    await tab.getByText(words, { exact: false }).filter({ visible: true }).first().click({ timeout: 20_000 });
    await tab.waitForTimeout(700);
  }
  const to = all("to")[0];
  if (to) await tab.getByText(to).filter({ visible: true }).first().evaluate((el) => el.scrollIntoView({ block: "center" }));
  await tab.waitForTimeout(400);
  await tab.screenshot({ path: out, type: "jpeg", quality: 85 });
  console.log(out + (problems.length ? `\nThe page also reported ${problems.length} problem(s): ${problems.slice(0, 3).join(" | ")}` : ""));
} finally { await browser.close(); }
