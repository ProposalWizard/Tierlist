/**
 * JOB S STILLS (28 Nov 2026): phone-size stills (390x844, 2x) of the key items, from /star-life-dev
 * (components/star/life/KeyItemsPanel.tsx). One browser per shot (software 3D is heavy).
 *   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers BASE=http://localhost:3195 node scripts/life/key-items-shots.mjs [name,name]
 * Writes docs/plans/story-world-shots/S-<name>.webp.
 */
import fs from "node:fs";
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";

const BASE = process.env.BASE ?? "http://localhost:3195";
const OUT = "docs/plans/story-world-shots";
const RAW = process.env.RAW ?? "/tmp/jobS-raw";
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(RAW, { recursive: true });
// [name, query, seconds to wait after it is up, extra: "film:<t>" seek a moment to t seconds | "story" a story beat]
export const SHOTS = [
  ["pocket", "keys=ready&pocket=item-brass-key&still=1", 14],
  ["pocket-waiting", "keys=fresh&pocket=item-brass-key&still=1", 14],
  ["key-3d-ball-bag", "keys=ready&pocket=item-dens-ball-bag&still=1", 14],
  ["key-3d-watch", "keys=ready&pocket=item-stopped-watch&still=1", 14],
  ["key-turns-lock", "keymoment=key", 30, "film:3.4"],
  ["key-turns-door", "keymoment=key", 30, "film:5.6"],
  ["key-turns-inside", "keymoment=key", 30, "film:18.2"],
  ["old-club-room", "keys=used&keymoment=room", 30, "film:2.5"],
  ["old-club-room-other-end", "keys=used&keymoment=room", 30, "film:7"],
  ["old-club-room-board", "keys=used&keyplace=old-club-room&spot=1&talk=1", 32],
  ["watch-at-the-door", "keymoment=watch", 30, "film:3.2"],
  ["watch-your-chair", "keymoment=watch", 30, "film:9.5"],
  ["legends-lounge", "keys=used&keyplace=legends-lounge", 32],
  ["story-show-him-the-key", "keys=ready&keystory=1", 40, "story"],
];
const only = process.argv[2]?.split(",");
const done = new Set();
const HIDE = `[data-cookie-banner], nextjs-portal, [data-nextjs-toast], [class*="feedback"], button[aria-label*="eedback"] { display: none !important; }`;

// the machine is shared: a shot whose tab is killed for memory is tried again, three times at most
for (const [name, q, wait, extra] of SHOTS.flatMap((s) => [s, s, s])) {
  if (only && !only.includes(name)) continue;
  if (done.has(name)) continue;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--js-flags=--max-old-space-size=900", "--renderer-process-limit=1", "--disable-dev-shm-usage"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* none */ } });
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    const film = extra?.startsWith("film:");
    await page.goto(`${BASE}/star-life-dev?${q}&q=low${film ? "&film=1" : ""}${extra === "story" ? "&full=1&shot=1" : ""}`, { waitUntil: "domcontentloaded", timeout: 240000 });
    await page.addStyleTag({ content: HIDE }).catch(() => {});
    if (extra === "story") await page.waitForTimeout(8000);
    else await page.waitForFunction(() => (window).__storyPlace || document.querySelector("[data-key-3d] canvas"), null, { timeout: 240000 }).catch(() => {});
    await page.getByText("No thanks").click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(wait * 1000);
    if (film) {
      const t = Number(extra.slice(5));
      await page.evaluate((tt) => ((window).__storyPlaceSeek ?? (window).__frameStep?.seek)?.(tt), t).catch(() => {});
      await page.waitForTimeout(2500);
    }
    const raw = `${RAW}/${name}.png`;
    await page.screenshot({ path: raw });
    execFileSync("convert", [raw, "-quality", "82", `${OUT}/S-${name}.webp`]);
    done.add(name);
    console.log(name, "ok", errs.length ? `ERRORS: ${errs.slice(0, 2).join(" | ")}` : "");
  } catch (e) { console.log(name, "FAILED", String(e).slice(0, 200)); await new Promise((r) => setTimeout(r, 20000)); }
  await browser.close();
}
