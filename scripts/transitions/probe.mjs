import { chromium } from "playwright";
const [kind, career, ...ts] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
await page.goto(`http://localhost:3117/star-transitions-dev?kind=${kind}&career=${career}&play=1&t=0`, { waitUntil: "load", timeout: 300000 });
await page.waitForFunction(() => !!window.__transition && !!window.__frameStep, null, { timeout: 300000 });
await page.waitForTimeout(400);
for (const t of ts.map(Number)) {
  const r = await page.evaluate((t) => {
    window.__frameStep.seek(t);
    const a = window.__cutsceneDebug.cast.get("you").actor;
    const f = (p) => a.point(p).toArray().map((v) => +v.toFixed(2));
    const b = (n) => { const o = a.bone(n); if (!o) return null; const v = o.getWorldPosition(new (a.root.position.constructor)()); return v.toArray().map((x) => +x.toFixed(2)); };
    return { t, root: a.root.position.toArray().map((v) => +v.toFixed(2)), yaw: +a.root.rotation.y.toFixed(2), hips: f("hips"), head: f("head"), crown: f("crown"), handL: f("hand.L"), handR: f("hand.R"), footL: b("LeftFoot"), footR: b("RightFoot"), kneeL: f("knee.L") };
  }, t);
  console.log(JSON.stringify(r));
}
await browser.close();
