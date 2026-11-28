// Phone-size stills (390 x 844, deviceScaleFactor 2) of the story's phone beats on the 3D phone (job P),
// for docs/plans/story-world-shots/P-<name>.webp. Plays /star-talk3d-dev's phone buttons.
// Needs `next dev -p 3291` (PORT env to change) and PLAYWRIGHT_BROWSERS_PATH set to an installed Chromium.
//   node scripts/life/phone/phone-shots.mjs [all|text-car|text-sofa|call|facetime|feed|call-car]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const B = `http://localhost:${process.env.PORT ?? 3291}`;
const out = new URL("../../../docs/plans/story-world-shots/", import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = [];
page.on("pageerror", (e) => errs.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); });

// the PLAYS index of each phone button on the test page
const PLAY = { "text-car": 10, "text-sofa": 11, call: 12, facetime: 13, feed: 14, "call-car": 15 };
async function shot(name) {
  await page.evaluate(() => document.querySelector("[data-cookie-reject]")?.click());
  await page.waitForTimeout(300);
  const el = await page.$("[data-talk3d-phone]");
  await el.scrollIntoViewIfNeeded();
  const box = await el.boundingBox();
  const png = `${out}P-${name}.png`;
  await page.screenshot({ path: png, clip: box, timeout: 120000 });
  execFileSync("python3", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],'WEBP',quality=82)", png, png.replace(/\.png$/, ".webp")]);
  fs.unlinkSync(png);
  console.log("saved", name);
}
const open = async (k) => {
  await page.goto(`${B}/star-talk3d-dev?play=${PLAY[k]}&shot=1`, { waitUntil: "domcontentloaded", timeout: 240000 });
  await page.waitForSelector("[data-story-phone]", { timeout: 240000 });
  // a beat that opens on a cut scene (the sofa text) plays it first: skip it to the phone
  await page.waitForTimeout(1500);
  if (await page.$("[data-story-cutscene]")) {
    await page.click("[data-story-cutscene] button[aria-label^='Skip']").catch(() => {});
    await page.waitForSelector("[data-story-cutscene]", { state: "detached", timeout: 30000 }).catch(() => console.log("cut scene still up"));
  }
};
const place = (extra = 7000) => page.waitForFunction(() => !!window.__place3dReady || !!document.querySelector("[data-place-still], [data-drive-talk] [data-drive-pad], [data-drive-talk] canvas"), null, { timeout: 240000 })
  .then(() => page.waitForTimeout(extra)).catch(() => console.log("3D place not ready"));
const ready = () => page.waitForSelector("[data-story-phone][data-phone-ready='1'] [data-phone-replies]", { timeout: 60000 }).catch(() => console.log("replies not up"));
const which = process.argv[2] ?? "all";
const want = (k) => which === "all" || which === k;

if (want("text-car")) {
  await page.addInitScript(() => { if (location.search.includes("play=10&")) window.__storyPhoneHoldWide = true; });
  await open("text-car"); await place(9000); await shot("text-in-the-car-wide");
  await page.evaluate(() => { window.__storyPhoneHoldWide = false; });
  await ready(); await page.waitForTimeout(1200); await shot("text-thread-in-the-car");
}
if (want("text-sofa")) {
  await open("text-sofa"); await place(9000); await ready(); await page.waitForTimeout(800); await shot("text-on-the-sofa");
  // leave it on read: the answer, and the phone eases back for the result
  await page.click("[data-silent]"); await page.waitForTimeout(2500); await ready(); await page.waitForTimeout(800); await shot("text-left-on-read");
  // then say sorry: your bubble goes, the phone eases back, the result under it
  await page.click("[data-phone-replies] [data-choice]:not([data-silent])"); await page.waitForSelector("[data-continue]", { timeout: 30000 }); await page.waitForTimeout(1500); await shot("text-reply-sent");
}
if (want("call")) {
  await open("call"); await place(9000); await page.waitForSelector("[data-phone-ringing]"); await shot("call-ringing");
  await page.evaluate(() => document.querySelector("[data-phone-answer]").click()); await ready(); await page.waitForTimeout(1200); await shot("call-answered-transcript");
}
if (want("facetime")) {
  await open("facetime"); await place(9000); await page.waitForSelector("[data-phone-ringing]"); await shot("facetime-ringing");
  await page.evaluate(() => document.querySelector("[data-phone-answer]").click());
  await page.waitForFunction(() => window.__talk3dReady === true, null, { timeout: 240000 }).catch(() => console.log("his 3D not ready"));
  await ready(); await page.waitForTimeout(5000); await shot("facetime");
}
if (want("feed")) { await open("feed"); await place(9000); await ready(); await page.waitForTimeout(800); await shot("feed-post"); }
if (want("call-car")) {
  await open("call-car"); await place(); await page.waitForSelector("[data-phone-ringing]"); await shot("call-in-the-car-ringing");
  await page.evaluate(() => document.querySelector("[data-phone-answer]").click()); await ready(); await page.waitForTimeout(1200); await shot("call-in-the-car-on-speaker");
}
if (errs.length) console.log("errors:", [...new Set(errs)].slice(0, 8));
await browser.close();
