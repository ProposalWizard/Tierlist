/**
 * JOB W STILLS (28 Nov 2026): phone-size (390x844, 2x) stills from /star-life-dev of a callback line, the
 * end-of-career path tree and the DRAFT car anchor in two flavours.
 *   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers BASE=http://localhost:3297 node scripts/life/w-shots.mjs [name,name]
 * Writes docs/plans/story-world-shots/W-<name>.webp.
 */
import fs from "node:fs";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";

const BASE = process.env.BASE ?? "http://localhost:3297";
const OUT = "docs/plans/story-world-shots";
const RAW = process.env.RAW ?? "/tmp/jobW-raw";
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
const SHOTS = [
  ["callback-dads-last-note", "story=arc-dads-last-note&beat=dln-1-book&told=arc-dads-notes:ninth-one&full=1&shot=1&talk3d=0", 10],
  ["path-tree", "path=1&seasons=20", 20],
  ["path-tree-later", "path=1&seasons=20", 20, "scroll:2600"],
  ["draft-car-fast-with-mate", "draft=1&car=5&pass=80&story=arc-draft-the-long-drive&beat=dld-1-car-park&full=1&shot=1&talk3d=0", 10],
  ["draft-car-old-mate", "draft=1&car=1&pass=50&story=arc-draft-the-long-drive&beat=dld-1-car-park&full=1&shot=1&talk3d=0", 25],
];
const only = process.argv[2]?.split(",");
const HIDE = `[data-cookie-banner], nextjs-portal, [data-nextjs-toast], [class*="feedback"], button[aria-label*="eedback"] { display: none !important; }`;
for (const [name, q, wait, extra] of SHOTS) {
  if (only && !only.includes(name)) continue;
  const browser = await chromium.launch({ args: ["--js-flags=--max-old-space-size=900", "--renderer-process-limit=1", "--disable-dev-shm-usage"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* none */ } });
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await page.goto(`${BASE}/star-life-dev?${q}`, { waitUntil: "domcontentloaded", timeout: 300000 });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    await page.waitForTimeout(wait * 1000);
    await page.getByText("No thanks").click({ timeout: 3000 }).catch(() => {});
    if (extra?.startsWith("scroll:")) { await page.evaluate((y) => window.scrollTo(0, y), Number(extra.slice(7))); await page.waitForTimeout(800); }
    const raw = `${RAW}/${name}.png`;
    await page.screenshot({ path: raw });
    execFileSync("convert", [raw, "-quality", "82", `${OUT}/W-${name}.webp`]);
    console.log(`W-${name}.webp${errs.length ? ` (page errors: ${errs.slice(0, 2).join(" | ")})` : ""}`);
  } catch (e) { console.log(`${name}: ${String(e).slice(0, 200)}`); }
  await browser.close();
}
