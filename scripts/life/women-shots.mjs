/**
 * JOB U STILLS (28 Nov 2026): the women in the stories, at phone size (390x844, 2x), one browser per shot.
 *   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers BASE=http://localhost:3291 node scripts/life/women-shots.mjs [name,name]
 * Writes docs/plans/story-world-shots/U-<name>.webp.
 */
import fs from "node:fs";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";

const BASE = process.env.BASE ?? "http://localhost:3291";
const OUT = "docs/plans/story-world-shots";
const RAW = process.env.RAW ?? "/tmp/jobU-raw";
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
// [name, path + query, seconds to wait, extra: "answer" | "seek:<s>"]
const SHOTS = [
  ["mum-facetime", "/star-life-dev?story=arc-the-loan-abroad&beat=lab-2-mum&q=low&full=1&shot=1", 40, "answer"],
  ["canteen-lady", "/star-life-dev?story=arc-the-crumble&beat=cru-1-bowl&q=low", 45],
  ["physio-priya", "/star-life-dev?place=physio-room&spot=1&talk=1&q=low", 40],
  ["physio-story", "/star-life-dev?story=arc-play-through-it&beat=ptt-1-table&q=low", 45],
  ["mum-doorstep", "/star-3d-bench-dev/scene?scene=director&fixture=cs-doorstep&her=mum&clean=1", 20, "seek:3.3"],
  ["reporter", "/star-life-dev?story=arc-the-reporters-patch&beat=rpt-1-papers&q=low", 45],
];
const only = process.argv[2]?.split(",");
const HIDE = `[data-cookie-banner], nextjs-portal, [data-nextjs-toast], [class*="feedback"], button[aria-label*="eedback"] { display: none !important; }`;

for (const [name, q, wait, extra] of SHOTS) {
  if (only && !only.includes(name)) continue;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* none */ } });
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error" && /women3d|woman/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
    await page.goto(`${BASE}${q}`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    if (extra === "answer") { await page.waitForSelector("[data-phone-answer]", { timeout: 180000 }).catch(() => {}); await page.waitForTimeout(1500); await page.click("[data-phone-answer]").catch(() => console.log("no answer button")); }
    if (extra?.startsWith("seek:")) {
      await page.waitForFunction(() => window.__frameStep && window.__styleReady === true, null, { timeout: 300000 }).catch(() => {});
      await page.waitForTimeout(wait * 1000);
      await page.evaluate((t) => window.__frameStep.seek(t), Number(extra.slice(5)));
      await page.waitForTimeout(1500);
    } else {
      await page.waitForFunction(() => window.__talk3dReady || window.__storyPlace || window.__place3dReady, null, { timeout: 240000 }).catch(() => console.log(name, "3D ready flag never set"));
      await page.waitForTimeout(wait * 1000);
    }
    const raw = `${RAW}/${name}.png`;
    await page.screenshot({ path: raw });
    execFileSync("convert", [raw, "-quality", "82", `${OUT}/U-${name}.webp`]);
    const dbg = await page.evaluate(() => (window.__talk3dReady ? "talk3d" : window.__storyPlace ? "story place" : window.__place3dReady ?? "-")).catch(() => "-");
    console.log(name, "ok", dbg, errs.length ? `ERRORS: ${errs.slice(0, 3).join(" | ")}` : "");
  } catch (e) { console.log(name, "FAILED", String(e).slice(0, 200)); }
  await browser.close();
}
