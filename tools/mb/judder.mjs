// Does everything move the same distance in every picture? Plays the same run on screens of 60, 90, 120 and 144 pictures a second, by hand,
// and says how uneven the steps are: 0% is perfectly even, and above about 10% you feel it. Needs a build with the test hooks (dev, or the lab build).
// node tools/mb/judder.mjs http://localhost:3210
import { createRequire } from "module"; const { chromium } = createRequire(import.meta.url)("playwright"); const [, , url = "http://localhost:3210"] = process.argv;
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: 390, height: 300 } }); p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 300)));
await p.goto(`${url}/mb?wire=local&q=low`, { waitUntil: "domcontentloaded", timeout: 90000 }); await p.waitForFunction(() => window.__mb && window.__start && !window.__mb.getting, null, { timeout: 60000 });
await p.evaluate(() => window.__start(17)); await p.waitForFunction(() => window.__mb.playing && !window.__mb.getting, null, { timeout: 60000 }); await p.waitForTimeout(500);
const r = await p.evaluate(() => {
  const e = window.__mb, v = e.view, out = []; window.requestAnimationFrame = () => 0; cancelAnimationFrame(e.raf); v.r.render = () => {}; if (v.glass) v.glass.render = () => {}; v.ease = () => {}; v.r.shadowMap.enabled = false;
  const w = e.w, h = w.p[w.mine[0]]; w.lv.foes.length = 0; for (let x = 0; x < w.lv.w; x++) for (let y = 0; y < w.lv.h; y++) w.lv.g[y][x] = y < 2 ? "#" : " "; w.lv.lifts.length = 0;
  let seed = 7; const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296; let t = performance.now() + 100;
  for (const [hz, how] of [[60, "chrome"], [60, "safari"], [90, "chrome"], [120, "chrome"], [144, "chrome"]]) {
    const read = e.keys.read; e.keys.read = () => [{ x: 1, run: true, jump: false }].map((o) => ({ ...read.call(e.keys, false)[0], ...o })); h.x = 6; h.y = 2; h.vx = h.vy = 0; h.inv = 99; const xs = [], cs = []; const P = 1000 / hz, t0 = t;
    for (let i = 0; i < hz * 6; i++) { t = t0 + i * P; const n = how === "safari" ? Math.round(t) : t + (rnd() - 0.5) * 0.25; e.frame(n); if (i > hz * 3) { xs.push(v.px ? v.lastX ?? h.x : v.heroes[0].root.position.x); cs.push(v.cx); } }
    const un = (a) => { const d = a.slice(1).map((x, i) => x - a[i]), m = d.reduce((x, y) => x + y, 0) / d.length; return [(Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / d.length) / m) * 100, (Math.max(...d) - Math.min(...d)) / m * 100].map((x) => +x.toFixed(1)); };
    e.keys.read = read; const sc = xs.map((x, i) => x - cs[i]); out.push({ hz, how, "you: uneven %": un(xs)[0], "worst step %": un(xs)[1], "view: uneven %": un(cs)[0], "you on the glass, shake in px": +((Math.max(...sc.slice(-60).map((x, i, a) => (i ? Math.abs(x - a[i - 1]) : 0)))) * 300 / 14.6).toFixed(2), speed: +((xs.at(-1) - xs[0]) / ((xs.length - 1) / hz)).toFixed(2) });
  } return out;
}); console.table(r); await b.close();
