// Phone-size stills (390x844) of /star-talk3d-dev for docs/plans/story-world-shots/H-<name>.png (job H).
// Needs `next dev -p 3217` and PLAYWRIGHT_BROWSERS_PATH set to an installed Chromium.
//   node scripts/life/talk3d-shots.mjs [all|den|canteen|home|video|board|meet|office]
import { chromium } from "playwright";
const B = "http://localhost:3217";
const out = new URL("../../docs/plans/story-world-shots/", import.meta.url).pathname;
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(process.env.DSF ?? 1) });
const errs = [];
page.on("pageerror", (e) => errs.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); });

async function shot(name) {
  await page.evaluate(() => document.querySelector("[data-cookie-reject]")?.click());
  await page.waitForTimeout(300);
  const box = await (await page.$("[data-talk3d-phone]")).boundingBox();
  await page.screenshot({ path: `${out}H-${name}.png`, clip: box, timeout: 120000 });
  console.log("saved", name);
}
const open = async (n) => {
  await page.goto(`${B}/star-talk3d-dev?play=${n}&shot=1&visit=crowd1`, { waitUntil: "domcontentloaded", timeout: 240000 });
  await page.waitForSelector("[data-telltale], [data-story-card]", { timeout: 180000 });
};
const at3d = (t) => page.waitForFunction((tt) => window.__talk3dReady === true && (window.__talk3dT ?? 0) >= tt, t, { timeout: 240000 }).catch(() => console.log("3D not ready by", t));
const answer = async () => {
  // first answer each time until the talk ends (a talk can have more than one exchange)
  for (let i = 0; i < 5; i++) {
    await page.waitForSelector("[data-choice], [data-continue]", { timeout: 90000 });
    if (await page.$("[data-continue]")) break;
    await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelector("[data-choice]:not([disabled])")?.click());
    await page.waitForTimeout(1500);
  }
  await page.waitForSelector("[data-continue]", { timeout: 90000 });
  await page.waitForTimeout(800);
};
const which = process.argv[2] ?? "all";
const want = (k) => which === "all" || which === k;

const hold = (t) => page.evaluate((tt) => { window.__talk3dHold = tt; }, t);
if (want("den")) {
  await page.addInitScript(() => { window.__talk3dHold = 1.9; });
  await open(0); await at3d(1.9); await page.waitForTimeout(1500); await shot("den-walks-up");
  await hold(6); await at3d(6); await page.waitForTimeout(1500); await shot("den-on-the-training-ground");
  await hold(null);
}
const place3d = (k, extra = 8000) => page.waitForFunction((kk) => window.__place3dReady === kk || window[kk] === true, k, { timeout: 300000 }).then(() => page.waitForTimeout(extra)).catch(() => console.log(k, "not ready"));
if (want("canteen")) { await open(1); await place3d("__world3dTalkReady", 9000); await shot("canteen-talk"); }
if (want("home")) { await open(2); await place3d("__home3dTalkTo", 4000); console.log("frame:", JSON.stringify(await page.evaluate(() => window.__home3dFrame))); await shot("home-talk"); }
if (want("video")) {
  // it rings over you in your 3D car, then his 3D face (one 3D picture at a time)
  await page.addInitScript(() => { window.__videoRingHold = true; });
  await open(3); await page.waitForSelector("[data-video-call=ringing] [data-drive-pad]", { timeout: 300000 }).catch(() => console.log("car not ready"));
  await page.waitForTimeout(6000); await shot("video-call-ringing-in-the-car");
  await page.evaluate(() => { window.__videoRingHold = false; });
  await page.waitForSelector("[data-video-call=on]", { timeout: 30000 }); await at3d(1); await page.waitForTimeout(8000); await shot("video-call-driving");
}
if (want("text")) { await open(9); await page.waitForSelector("[data-telltale], [data-story-card]", { timeout: 120000 }); await place3d("__home3dTalkReady", 9000); await shot("text-at-home"); }
if (want("office")) { await open(4); await page.waitForFunction(() => window.__office3dReady === true, null, { timeout: 240000 }).catch(() => console.log("office not ready")); await page.waitForTimeout(3000); await shot("office-3d"); }
if (want("tunnel")) { await open(5); await at3d(5); await shot("3d-beat"); }
if (want("transition")) {
  // the last moment of the talk (after your answer), then 1.6 s into the cut scene in the same scene
  await open(7); await at3d(5); await answer();
  await hold(38.6); await page.waitForFunction(() => window.__talk3dT === 38.6, null, { timeout: 120000 }); await page.waitForTimeout(1500); await shot("transition-the-tunnel-before");
  await hold(41.6); await page.waitForFunction(() => window.__talk3dT === 41.6, null, { timeout: 120000 }); await page.waitForTimeout(1500); await shot("transition-the-tunnel-after");
  await hold(null);
}
if (want("meet")) {
  await page.addInitScript(() => { window.__videoRingHold = true; });
  await open(6); await place3d("__home3dTalkReady", 6000); await shot("phone-beat");
  await page.evaluate(() => { window.__videoRingHold = false; });
  await answer();
  for (let i = 0; i < 6 && !(await page.evaluate(() => window.__office3dReady === true)); i++) { const more = await page.$("[data-continue]"); if (!more) break; await page.evaluate(() => document.querySelector("[data-continue]")?.click()); await page.waitForTimeout(700); }
  await page.waitForFunction(() => window.__office3dReady === true, null, { timeout: 240000 }).catch(() => console.log("meeting not ready"));
  await page.waitForTimeout(3000); await shot("phone-then-3d-meeting");
}
if (want("board")) {
  await open(8); await page.waitForSelector("[data-game-screen=tactics]"); await page.waitForTimeout(1000); await shot("left-back-tactics");
  await answer(); await shot("left-back-tactics-after");
  console.log("board:", await page.evaluate(() => document.querySelector("[data-board-note]")?.textContent));
}
console.log("errors:", errs.filter((e) => !/DevTools|supabase|Failed to load resource|favicon|posthog|Team jobs/i.test(e)).slice(0, 10));
await browser.close();
