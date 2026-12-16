// A night stadium shot from the game's own 3D match look (Look H, lib/star/style3d/real/),
// drawn through the perf3d harness (node scripts/perf3d/build.mjs; node scripts/perf3d/serve.mjs &).
// node stadium.mjs <out-dir> [--frames=150] [--from=0 --to=50] [--tier=high] [--probe]   -> <out>/stadium/f0000.png ...
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/user/Tierlist/package.json");
const { chromium } = require("playwright");
const out = process.argv[2];
const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const N = +flag("frames", "150"), probe = process.argv.includes("--probe");
fs.mkdirSync(`${out}/stadium`, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => {
  // a clock we can hold: real until __virt is set, then moved one film frame at a time
  const real = performance.now.bind(performance);
  window.__virt = null;
  performance.now = () => (window.__virt == null ? real() : window.__virt);
  localStorage.setItem("star-look-3d-camera", "new");
  localStorage.setItem("star-look-match-player-style", "real");
});
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror", String(e).slice(0, 300)));
await page.goto(`http://localhost:3502/index.html?gov=0&fps=0`);
await page.evaluate((tier) => {
  const frame = {
    t: 0, phase: "aim", kind: "one_on_one",
    cam: { viewport: { x1: 0, x2: 68, y1: 20, y2: 85 }, facing: "up", tilt: null, W: 1920, H: 1080 },
    ball: { x: 34, y: 52.5, z: 0.11, vx: 0, vy: 0, vz: 0, live: true, inNet: false }, landing: null,
    keeper: null, figures: [], aim: null, ring: null, goalSide: null, goalInView: true, orders: null,
  };
  window.__run = window.H.chance({ frame, tier, tod: "night" }).catch((e) => { window.__err = String(e); });
}, flag("tier", "high"));
await page.waitForFunction(() => window.__err || window.__M.ready, null, { timeout: 300000 });
console.log("err", await page.evaluate(() => window.__err));
await page.waitForTimeout(+flag("settle", "12000"));
// take over the match camera: find it at draw time, then set it ourselves before every draw
await page.evaluate(() => {
  const T = window.THREE, S = T.Scene.prototype, prev = S.onBeforeRender;
  window.__cam = null; window.__seen = [];
  S.onBeforeRender = function (r, s, c, rt) {
    if (c && c.isPerspectiveCamera && c.fov > 5 && !c.__ours) {
      c.__ours = true; window.__pc = c; window.__seen.push({ fov: c.fov, near: c.near, far: c.far, pos: c.position.toArray(), kids: s.children.length });
      const up = c.updateMatrixWorld.bind(c);
      c.updateMatrixWorld = (f) => {
        const k = window.__cam;
        if (k) { c.position.set(...k.pos); c.up.set(0, 1, 0); c.lookAt(...k.at); c.fov = k.fov; c.near = 0.5; c.far = 2000; c.clearViewOffset?.(); c.zoom = 1; c.updateProjectionMatrix(); }
        up(f);
      };
    }
    if (window.__cam) { r.clippingPlanes = []; s.traverse((o) => { const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) if (x.clippingPlanes && x.clippingPlanes.length) { x.clippingPlanes = null; x.needsUpdate = true; } o.frustumCulled = false; if (m && m.uniforms && m.uniforms.tSky) o.visible = false; }); if (!s.__bg && s.children.length) { s.background = new T.Color(+("0x" + (window.__sky || "040818"))); } }
    return prev.call(this, r, s, c, rt);
  };
});
await page.waitForTimeout(3000);
console.log("cams", JSON.stringify(await page.evaluate(() => window.__seen)));
const ease = (u) => u * u * (3 - 2 * u);
const camAt = (u) => { // a slow crane from the upper tier behind one goal: drifting sideways and sinking a little
  const e = ease(u), x = +flag("x0", "-9") + (+flag("x1", "9") - +flag("x0", "-9")) * e;
  return { pos: [x, +flag("h", "19") - 2 * e, +flag("z", "-24") + 5 * e], at: [x * 0.3, +flag("ay", "5"), +flag("az", "58")], fov: +flag("fov", "52") };
};
// --from/--to: a slice of the film, so several copies can share the work (the clock is fixed per frame, so slices join up)
const A0 = +flag("from", "0"), A1 = +flag("to", String(N));
const shots = probe ? [[0, 0], [1, 0.5], [2, 1]] : Array.from({ length: N }, (_, i) => [i, i / (N - 1)]).slice(A0, A1);
for (const [i, u] of shots) {
  if (!probe && fs.existsSync(`${out}/stadium/f${String(i).padStart(4, "0")}.png`)) continue; // already drawn
  await page.evaluate(([k, tt]) => { window.__cam = k; window.__virt = tt; }, [camAt(u), 600000 + i * 1000 / 30]);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const f = `${out}/stadium/${probe ? "probe" : "f"}${String(i).padStart(4, "0")}.png`;
  await page.screenshot({ path: f, timeout: 240000 });
  if (probe || i % 15 === 0) console.log("wrote", f);
}
await browser.close();
