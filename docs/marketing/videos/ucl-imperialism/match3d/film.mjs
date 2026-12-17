// Draw one take of one goal (make-tracks.mts wrote it) in the game's own night 3D match look (Look H), frame by
// frame, through the perf3d harness (node scripts/perf3d/build.mjs; node scripts/perf3d/serve.mjs &), the same
// way ../style/stadium.mjs does: the page's clock is held still and moved one film frame at a time, and the match
// camera is replaced by ours before every draw. The engine view (lib/star/style3d/engineView.ts) is not changed:
// it is handed engine frames, exactly as the real match hands them over.
//
//   node film.mjs <take.json> <out-dir> [--from=0 --to=N] [--tier=high] [--probe=0,40,80] [--warm=12]
//   -> <out-dir>/f0000.jpg ...  (a frame already on disk is skipped, so slices and re-runs join up)
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/user/Tierlist/package.json");
const { chromium } = require("playwright");
const [takeFile, out] = process.argv.slice(2);
const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const take = JSON.parse(fs.readFileSync(takeFile, "utf8"));
const probe = flag("probe", "");
fs.mkdirSync(out, { recursive: true });
const T0 = Date.now();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: +flag("w", "1920"), height: +flag("h", "1080") }, deviceScaleFactor: 1 }); // --w=960 --h=540 to iterate
await ctx.addInitScript(() => {
  const real = performance.now.bind(performance);
  window.__virt = null;
  performance.now = () => (window.__virt == null ? real() : window.__virt);
  localStorage.setItem("star-look-3d-camera", "new");
});
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror", String(e).slice(0, 300)));
await page.goto(`http://localhost:3502/index.html?gov=0&fps=0`);
const first = take.frames[0].frame;
await page.evaluate(([frame, tier]) => {
  window.__run = window.H.chance({ frame, tier, tod: "night" }).catch((e) => { window.__err = String(e); });
}, [first, flag("tier", "high")]);
await page.waitForFunction(() => window.__err || (window.__M && window.__M.ready), null, { timeout: 300000 });
const err = await page.evaluate(() => window.__err);
if (err) { console.log("err", err); process.exit(1); }
await page.waitForTimeout(+flag("settle", "10000"));

// Our camera (as stadium.mjs) and the shirts' patterns: PSV's stripes, Stuttgart's chest band. The band is a new
// pattern (5) added to the shirt shader in THIS page only, through the material's own onBeforeCompile.
const patterns = [take.kits.atk, take.kits.def].filter((k) => k.pattern).map((k) => ({ shirt: k.shirt, kind: k.pattern.kind, colour: k.pattern.colour }));
await page.evaluate(([patterns, band]) => {
  const T = window.THREE, S = T.Scene.prototype, prev = S.onBeforeRender;
  window.__cam = null;
  const lin = (hex) => new T.Color(hex);
  const pats = patterns.map((p) => ({ ...p, c: lin(p.shirt), c2: lin(p.colour) }));
  const near = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.03;
  const patch = (m) => {
    if (m.__kib || !m.customProgramCacheKey || !String(m.customProgramCacheKey()).startsWith("people3d-toon")) return;
    m.__kib = true;
    const ob = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      ob.call(m, sh, r);
      sh.fragmentShader = sh.fragmentShader.replace("if (pk < 1.5) pat =", "if (pk > 4.5) pat = (1.0 - onArm) * step(uPattern.z, uKit2.x - r.y) * step(uKit2.x - r.y, uPattern.w);\n      else if (pk < 1.5) pat =");
      m.__u = sh.uniforms;
    };
    m.customProgramCacheKey = () => key + "-kib-band";
    m.needsUpdate = true;
  };
  S.onBeforeRender = function (r, s, c, rt) {
    if (c && c.isPerspectiveCamera && c.fov > 5 && !c.__ours) {
      c.__ours = true;
      const up = c.updateMatrixWorld.bind(c);
      c.updateMatrixWorld = (f) => {
        const k = window.__cam;
        if (k) { c.position.set(...k.pos); c.up.set(0, 1, 0); c.lookAt(...k.at); c.fov = k.fov; c.near = 0.3; c.far = 2000; c.clearViewOffset?.(); c.zoom = 1; c.updateProjectionMatrix(); }
        up(f);
      };
    }
    if (window.__cam) {
      r.clippingPlanes = [];
      s.traverse((o) => {
        const m = o.material;
        if (m) for (const x of Array.isArray(m) ? m : [m]) {
          if (x.clippingPlanes && x.clippingPlanes.length) { x.clippingPlanes = null; x.needsUpdate = true; }
          patch(x);
          // director.mjs close-ups: the post pass's soft focus moved onto the subject's distance (cam.dof), else the game's own
          if (x.uniforms && x.uniforms.dofNear) {
            const u = x.uniforms, d = window.__cam.dof;
            if (!x.__dof0) x.__dof0 = [u.dof.value, u.dofNear.value, u.dofFar.value];
            [u.dof.value, u.dofNear.value, u.dofFar.value] = d ? [d.amount, d.near, d.far] : x.__dof0;
          }
          const u = x.__u;
          if (u && u.uPattern && u.uShirt) {
            const p = pats.find((q) => near(q.c, u.uShirt.value));
            if (p) {
              if (p.kind === "stripes") u.uPattern.value.set(1, 0.1, 0, 0); else u.uPattern.value.set(5, 0, band[0], band[1]);
              u.uPat2.value.copy(p.c2);
            }
          }
        }
        o.frustumCulled = false;
        if (m && m.uniforms && m.uniforms.tSky) o.visible = false;
      });
      if (s.children.length) s.background = new T.Color(0x040818);
    }
    return prev.call(this, r, s, c, rt);
  };
}, [patterns, flag("band", "0.13,0.27").split(",").map(Number)]);

const raf = (n) => page.evaluate((n) => new Promise((r) => { const go = (k) => (k ? requestAnimationFrame(() => go(k - 1)) : r()); go(n); }), n);
const step = async (fr, n = 3) => {
  await page.evaluate(([f, cam]) => { window.__cam = cam; window.__virt = f.t * 1000; window.__M.setFrame(f); }, [fr.frame, fr.cam]);
  await raf(n);
};
// warm up: hold the first frame and walk the clock up to it, so every man is placed and standing before frame 0
const warm = +flag("warm", "12");
for (let i = warm; i > 0; i--) await step({ frame: { ...first, t: first.t - i / 30 }, cam: take.frames[0].cam }, 2);
console.log(`ready in ${((Date.now() - T0) / 1000).toFixed(0)} s`);

const A0 = +flag("from", "0"), A1 = Math.min(take.frames.length, +flag("to", String(take.frames.length)));
const list = probe ? probe.split(",").map(Number) : Array.from({ length: A1 - A0 }, (_, i) => A0 + i);
// a probe jumps: walk every frame from the start up to each probe frame so the men move as they would
let at = 0;
const t1 = Date.now();
for (const i of list) {
  const f = `${out}/${probe ? "probe" : "f"}${String(i).padStart(4, "0")}.jpg`;
  if (!probe && fs.existsSync(f)) continue;
  for (let j = at; j < i; j++) await step(take.frames[j], 2);
  await step(take.frames[i], 2);
  await page.screenshot({ path: f, type: "jpeg", quality: 92, timeout: 240000 });
  at = i + 1;
  if (probe || i % 15 === 0) console.log("wrote", f, `${((Date.now() - t1) / 1000).toFixed(0)} s`);
}
console.log(`done ${list.length} frames in ${((Date.now() - t1) / 1000).toFixed(0)} s (+ load ${((t1 - T0) / 1000).toFixed(0)} s)`);
await browser.close();
