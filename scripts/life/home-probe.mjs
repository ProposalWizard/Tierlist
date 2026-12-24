// Probe the house talk on /star-talk3d-dev (job H): who is where (lifeDebug), where you are. Needs next dev -p 3217.
import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("http://localhost:3217/star-talk3d-dev?play=2&shot=1&visit=crowd1", { waitUntil: "domcontentloaded", timeout: 240000 });
await page.waitForFunction(() => window.__home3dTalkTo === true, null, { timeout: 300000 }).catch(() => console.log("no talk"));
await page.waitForTimeout(6000);
console.log(JSON.stringify(await page.evaluate(() => { const c = window.__home3dCtrl; return { you: c?.where(), room: c?.room(), cam: c?.cameraPose(), life: c?.lifeDebug?.() }; }), null, 1).slice(0, 3000));
await browser.close();
