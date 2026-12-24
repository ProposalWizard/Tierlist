/**
 * JOB N STILLS (28 Nov 2026): one phone-size still (390x844, 2x) of each story place, story moment and the
 * karting race, from /star-life-dev. One browser per shot (software 3D is heavy).
 *   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers BASE=http://localhost:3187 node scripts/life/story-places-shots.mjs [name,name]
 * Writes docs/plans/story-world-shots/N-<name>.webp.
 */
import fs from "node:fs";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";

const BASE = process.env.BASE ?? "http://localhost:3187";
const OUT = "docs/plans/story-world-shots";
const RAW = process.env.RAW ?? "/tmp/jobN-raw";
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
// [name, query, seconds to wait, extra: "tap:<id>" | "talk" | "kart" | "offer"]
export const SHOTS = [
  ["kit-room", "place=kit-room", 30],
  ["kit-room-talk", "place=kit-room&talk=1&spot=1", 30],
  ["kit-room-chalk-moment", "place=kit-room&moment=the-chalk", 34, "film:5.6"],
  ["physio-room", "place=physio-room&spot=1", 30],
  ["cafe", "place=cafe", 30],
  ["hotel-room", "place=hotel-room&spot=1&talk=1", 30],
  ["hotel-two-am-moment", "place=hotel-room&moment=two-am", 32, "film:6.4"],
  ["team-coach", "place=team-coach&spot=1&talk=1", 30],
  ["park-pitch", "place=park-pitch", 32],
  ["away-tunnel", "place=away-tunnel&moment=up-the-steps", 32, "film:6.5"],
  ["den-corner", "place=den-corner", 32],
  ["cage-pitch", "place=cage-pitch", 32],
  ["town-mural", "place=town-mural&moment=the-reveal", 32, "film:4.5"],
  ["kart-race", "kart=track&bot=1", 32, "film:14"],
  ["kart-offer", "offer=kart-track", 20],
  // a real story talk held in its place (job H's live 3D talk, area "story"): the boot room, the physio room
  ["story-talk-boot-room", "story=arc-his-boots&beat=hbt-1", 40],
  ["story-talk-physio-room", "story=arc-play-through-it&beat=ptt-1-table", 40],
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
    await page.goto(`${BASE}/star-life-dev?${q}&q=low${extra?.startsWith("film:") ? "&film=1" : ""}`, { waitUntil: "domcontentloaded", timeout: 180000 });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    // wait for the place (or the race) to be running, then its own settle time
    await page.waitForFunction(() => (window).__storyPlace || (window).__kart || document.querySelector("[data-build-offer]"), null, { timeout: q.startsWith("story=") ? 90000 : 240000 }).catch(() => {});
    await page.getByText("No thanks").click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(wait * 1000);
    if (extra?.startsWith("film:")) {
      const t = Number(extra.slice(5));
      await page.evaluate((tt) => ((window).__storyPlaceSeek ?? (window).__frameStep?.seek)?.(tt), t).catch(() => {});
      await page.waitForTimeout(1500);
    }
    const raw = `${RAW}/${name}.png`;
    await page.screenshot({ path: raw });
    execFileSync("convert", [raw, "-quality", "82", `${OUT}/N-${name}.webp`]);
    const dbg = await page.evaluate(() => { const c = (window).__storyPlace; return c ? JSON.stringify(c.debug().stats) : (window).__kart ? "kart" : "-"; }).catch(() => "-");
    console.log(name, "ok", dbg, (await page.evaluate(() => document.querySelector("[data-story-place] div[style*='rgba(127,29,29']")?.textContent ?? "").catch(() => "")), errs.length ? `ERRORS: ${errs.slice(0, 2).join(" | ")}` : "");
  } catch (e) { console.log(name, "FAILED", String(e).slice(0, 200)); }
  await browser.close();
}
