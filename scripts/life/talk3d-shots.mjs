// Phone-size stills of the 3D talk, the phone-then-meet and the left-back board (job H). Needs `next dev -p 3217`.
// node scripts/life/talk3d-shots.mjs [all|3d|phone|board] [play index for 3d]
import { chromium } from "playwright";
const B = "http://localhost:3217";
const out = "/tmp/claude-0/wt/jobH/docs/plans/story-world-shots/";
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = [];
page.on("pageerror", (e) => errs.push(String(e)));
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text().slice(0, 200)); });
async function phoneShot(name) {
  // the cookie question covers the bottom of the phone: say no thanks
  await page.evaluate(() => document.querySelector("[data-cookie-reject]")?.click());
  await page.waitForTimeout(500);
  const el = await page.$("[data-talk3d-phone], [data-life-phone]");
  const box = await el.boundingBox();
  await page.screenshot({ path: out + `H-${name}.png`, clip: box, timeout: 120000 });
  console.log("saved", name);
}
const ready3d = () => page.waitForFunction(() => window.__talk3dReady === true, null, { timeout: 180000 }).catch(() => console.log("3d not ready"));
const which = process.argv[2] ?? "all";
if (which === "all" || which === "3d") {
  await page.goto(`${B}/star-talk3d-dev?play=${process.argv[3] ?? 0}&shot=1`, { waitUntil: "domcontentloaded", timeout: 240000 });
  await ready3d();
  await page.waitForTimeout(2500);
  await phoneShot("3d-beat");
}
if (which === "all" || which === "phone") {
  await page.goto(`${B}/star-talk3d-dev?play=5&shot=1`, { waitUntil: "domcontentloaded", timeout: 240000 });
  await page.waitForSelector("[data-telltale]", { timeout: 120000 });
  await page.waitForTimeout(1500);
  await phoneShot("phone-beat");
  const c = await page.$$("[data-choice]");
  if (c[0]) await c[0].click();
  await page.waitForSelector("[data-continue]", { timeout: 30000 });
  await page.waitForTimeout(800);
  for (let i = 0; i < 6; i++) {
    if (await page.$("[data-talk3d]")) break;
    const more = await page.$("[data-continue]");
    if (!more) break;
    await more.click();
    await page.waitForTimeout(700);
  }
  await ready3d();
  await page.waitForTimeout(2500);
  await phoneShot("phone-then-3d-meeting");
}
if (which === "all" || which === "board") {
  await page.goto(`${B}/star-talk3d-dev?play=6&shot=1`, { waitUntil: "domcontentloaded", timeout: 240000 });
  await page.waitForSelector("[data-game-screen=tactics]", { timeout: 120000 });
  await page.waitForTimeout(1500);
  await phoneShot("left-back-tactics");
  const yes = await page.$$("[data-choice]");
  if (yes[0]) await yes[0].click();
  await page.waitForSelector("[data-continue]", { timeout: 30000 });
  await page.waitForTimeout(800);
  await phoneShot("left-back-tactics-after");
  console.log("board:", await page.evaluate(() => document.querySelector("[data-board-note]")?.textContent));
}
console.log("errors:", errs.filter((e) => !/DevTools|supabase|Failed to load resource|favicon|posthog/i.test(e)).slice(0, 15));
await browser.close();
