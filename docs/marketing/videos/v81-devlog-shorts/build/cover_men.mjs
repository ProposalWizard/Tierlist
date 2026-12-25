// v81 covers: the game's own little man, big. One pose per picture, see-through round him, plus a mask of his kit.
//   node build/cover_men.mjs <jobs.json> <out folder>
// Uses the game's sprite tool as it is (tools/sprites/new/bake-new.html, the same body, light and poses as the 2D match);
// one extra function is added on the way to the browser. Nothing in tools/ or public/ is written.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const ROOT = "/home/user/Tierlist", TOOL = ROOT + "/tools/sprites/new", require = createRequire(ROOT + "/package.json");
const THREE = path.resolve(path.dirname(require.resolve("three")), ".."), { chromium } = require("playwright");
const EXTRA = `
window.coverShot = async ({ who = "player", file, t = 0, frac = null, face = 90, tilt = 70, ppm = 420, view = { l: -1.3, r: 1.3, t: 2.3, b: -0.7 } }) => {
  await ready; show(who); if (chars[who].holder.parent !== scene) scene.add(chars[who].holder);
  Object.assign(CFG.view, view); setCamera(tilt);
  const w = Math.round((view.r - view.l) * ppm * 2), h = Math.round((view.t - view.b) * ppm * 2); renderer.setSize(w, h, false);
  const clip = await reskinClip({ file }); pose(chars[who], clip, frac != null ? frac * clip.duration : t, (face * Math.PI) / 180, null);
  const out = {};
  for (const [n, m] of [["color", 0], ["mask", 1]]) {
    chars[who].uniforms.uMode.value = m; renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    const c = small(w / 2, h / 2), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(renderer.domElement, 0, 0, w / 2, h / 2); out[n] = c.toDataURL("image/png");
  }
  chars[who].uniforms.uMode.value = 0; out.ax = (-view.l / (view.r - view.l)) * w / 2; out.ay = (view.t / (view.t - view.b)) * h / 2; out.dur = clip.duration; return out;
};
`;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".wasm": "application/wasm" };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname), f = u.startsWith("/three/") ? path.join(THREE, u.slice(7)) : u.startsWith("/star/") ? path.join(ROOT, "public", u) : path.join(TOOL, path.basename(u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
    if (f.endsWith("bake-new.html")) { const s = d.toString(), i = s.lastIndexOf("</script>"); d = s.slice(0, i) + EXTRA + s.slice(i); }
    r.writeHead(200, { "content-type": TYPE[path.extname(f)] ?? "application/octet-stream" }); r.end(d); });
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"] });
const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
for (const body of [...new Set(jobs.map((j) => j.body ?? "toon-p1"))]) {
  const p = await b.newPage({ viewport: { width: 800, height: 800 } }); p.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/bake-new.html?file=/star/people3d/${body}.glb`); await p.waitForFunction(() => window.bakerReady === true, null, { timeout: 180000 });
  for (const j of jobs.filter((j) => (j.body ?? "toon-p1") === body)) {
    const t0 = Date.now();
    try {
      const r = await p.evaluate((x) => window.coverShot(x), j);
      for (const k of ["color", "mask"]) fs.writeFileSync(`${out}/${j.name}${k === "mask" ? ".mask" : ""}.png`, Buffer.from(r[k].split(",")[1], "base64"));
      fs.writeFileSync(`${out}/${j.name}.json`, JSON.stringify({ ax: r.ax, ay: r.ay, dur: r.dur, job: j })); console.log(j.name, ((Date.now() - t0) / 1000).toFixed(1) + " s");
    } catch (e) { console.log(j.name, "FAILED", String(e).slice(0, 200)); }
  }
  await p.close();
}
await b.close(); srv.close(); process.exit(0);
