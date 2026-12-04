// Probe the 3D talk on /star-talk3d-dev (job H): canvas size, ready flag, console. Needs `next dev -p 3217`.
import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on("console", (m) => { const t = m.text(); if (!/GPU stall|Team jobs|DevTools/.test(t)) console.log("console:", m.type(), t.slice(0, 300)); });
page.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 300)));
await page.goto(`http://localhost:3217/star-talk3d-dev?play=${process.argv[2] ?? 0}&shot=1`, { waitUntil: "domcontentloaded", timeout: 240000 });
await page.waitForTimeout(Number(process.argv[3] ?? 40000));
console.log(await page.evaluate(() => {
  const w = document.querySelector("[data-talk3d]");
  const cv = w?.querySelector("canvas");
  const r = cv?.getBoundingClientRect();
  const world = document.querySelector(".dd-world")?.getBoundingClientRect();
  const d = window.__talk3d;
  let err = null; try { d?.frameSeek(3); } catch (e) { err = String(e && e.stack || e).slice(0, 600); }
  return { err, pose: d?.cameraPose(), layout: d?.layout(), t: d?.time(), cams: d?.cameras().length, state: w?.getAttribute("data-talk3d"), canvas: cv ? [cv.width, cv.height, r?.width, r?.height] : null, world: world && [world.width, world.height], ready: window.__talk3dReady };
}));
const cv = await page.$("[data-talk3d] canvas");
if (cv) await cv.screenshot({ path: "/tmp/jh/talk3d-canvas.png" });
await browser.close();
