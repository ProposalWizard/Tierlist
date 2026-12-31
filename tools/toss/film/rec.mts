/**
 * Films real kicks of Mind the Window for adverts: every frame a picture, every sound with the moment it played.
 *   node tools/toss/page.mjs --tools=<esbuild folder> --out=/tmp/mtw --serve=3111
 *   npx tsx tools/toss/film/rec.mts <out folder> <level id>:<star 1-3>[:watch][:after=2.5][:kick=power,yaw,sx,sy] ...
 * Kicks come from wins.json, or kick= for one that misses. watch = the game's own "Watch it back" film of it. 30 pictures a second, 1080x1920.
 */
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { unpull } from "../../../lib/toss/aim";
import { STEP } from "../../../lib/toss/sim";
import { leg, legOfStar, legsOf } from "../../../lib/toss/legs";
import { LEVELS } from "../../../lib/toss/worlds";
import type { Kick } from "../../../lib/toss/types";
const { chromium } = createRequire(import.meta.url)("playwright");
const [out, ...jobs] = process.argv.slice(2), W = 432, H = 768, FPS = 30;
const wins = JSON.parse(readFileSync(new URL("../wins.json", import.meta.url), "utf8")) as Record<string, ({ kick: Kick; wait: number } | null)[]>;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
/** A pretend sound card: writes down what was played, when, how loud and where. */
const EAR = `(()=>{const L=window.__heard=[];window.__vt=0;const names=new WeakMap(),of=window.fetch.bind(window);window.fetch=async(u,o)=>{const r=await of(u,o);if(!/\\.mp3/.test(String(u&&u.url||u)))return r;const ab=r.arrayBuffer.bind(r);r.arrayBuffer=async()=>{const a=await ab();a.__n=String(u);return a};return r};
const os=ArrayBuffer.prototype.slice;ArrayBuffer.prototype.slice=function(...a){const b=os.apply(this,a);if(this.__n)b.__n=this.__n;return b};
class P{constructor(v){this.value=v}setTargetAtTime(v){this.value=v;return this}setValueAtTime(v){this.value=v;return this}linearRampToValueAtTime(v){this.value=v;return this}exponentialRampToValueAtTime(v){this.value=v;return this}cancelScheduledValues(){return this}}
class N{constructor(){this.gain=new P(1);this.pan=new P(0);this.playbackRate=new P(1);for(const k of['threshold','ratio','attack','release','knee','frequency','Q','detune'])this[k]=new P(0)}connect(n){this.to=n;return n}disconnect(){}start(t=0,off=0){let g=1,p=0,n=this.to,i=0;while(n&&i++<3){g*=n.gain.value;p+=n.pan.value;n=n.to}L.push({t:window.__vt+Math.max(0,t-window.__vt),n:this.buffer&&this.buffer.n,g,p,r:this.playbackRate.value,loop:!!this.loop})}stop(){}}
window.AudioContext=window.webkitAudioContext=class{constructor(){this.state='running';this.sampleRate=48000;this.destination=new N()}get currentTime(){return window.__vt}resume(){return Promise.resolve()}suspend(){return Promise.resolve()}close(){return Promise.resolve()}createGain(){return new N()}createStereoPanner(){return new N()}createDynamicsCompressor(){return new N()}createBiquadFilter(){return new N()}createBufferSource(){return new N()}decodeAudioData(a){return Promise.resolve({n:a.__n,duration:1,length:48000,sampleRate:48000,numberOfChannels:1,getChannelData:()=>new Float32Array([1])})}}})()`;
for (const job of jobs) {
  const [id, st, ...ex] = job.split(":"), opt = Object.fromEntries(ex.map((e) => [e.split("=")[0], e.split("=")[1] ?? "1"])), i = LEVELS.findIndex((l) => l.id === id), l = LEVELS[i], s = Number(st) - 1, name = opt.name ?? `${id}_${st}${opt.watch ? "_watch" : ""}`, dir = `${out}/${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2.5 }); await page.addInitScript(EAR);
  await page.goto(`${process.env.URL_ ?? "http://localhost:3111/"}?gov=0&film&level=${i + 1}`); await page.waitForSelector('.mw-over[data-at="play"]', { timeout: 120000 });
  await page.evaluate(() => { const d = document.createElement("div"); d.id = "thumb"; d.style.cssText = "position:fixed;z-index:99999;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:rgba(255,255,255,.38);border:3px solid rgba(255,255,255,.95);box-shadow:0 3px 14px rgba(0,0,0,.35);pointer-events:none;opacity:0;left:0;top:0"; document.body.appendChild(d); });
  let n = 0; const at = () => page.evaluate(() => ({ ...(document.querySelector(".mw-over") as HTMLElement).dataset }) as Record<string, string>);
  const step = async (blind = false) => page.evaluate(([ms, b]: [number, boolean]) => { const w = window as any; for (let k = 0; k < 2; k++) { w.__vt += ms / 2000; w.__frameStep(ms / 2, b || k === 0); } }, [1000 / FPS, blind]);
  const snap = async () => { await step(); await page.screenshot({ path: `${dir}/${String(n++).padStart(4, "0")}.jpg`, type: "jpeg", quality: 93 }); };
  const thumb = (x: number, y: number, o: number) => page.evaluate(([a, b, c]: number[]) => { const d = document.getElementById("thumb")!; d.style.left = `${a}px`; d.style.top = `${b}px`; d.style.opacity = String(c); }, [x, y, o]);
  const moving = wins[leg(l, 0).id]?.[legOfStar(l, l.stars[s]) === 0 ? s : 0]?.wait ?? 0; for (let k = 0; k < (moving ? 0 : 40); k++) await step(true); // the picture settles (not when something moves: its clock is already running)
  let spin = "0,0"; const marks: Record<string, number> = {}, legs = legsOf(l), when = legOfStar(l, l.stars[s]);
  await page.evaluate(() => { (window as any).__heard.length = 0; (window as any).__v0 = (window as any).__vt; });
  for (let q = 0; q < legs; q++) {
    const g = leg(l, q), w = wins[g.id]![q === when ? s : 0]!, K: Kick = opt.kick && !q ? (([power, yaw, sx = 0, sy = 0]) => ({ power, yaw, sx, sy }))(opt.kick.split(",").map(Number)) : w.kick; let hold = (w.wait - 0.5) * STEP - 13 / FPS;
    if (q) { const secs = l.then![q - 1].secs ?? 1.5; for (let t = 0; t < secs; t += 1 / FPS) { await snap(); hold -= 1 / FPS; } }
    if (g.spin && `${K.sx},${K.sy}` !== spin) { const b = (await page.locator(".mw-spin").boundingBox())!; await page.mouse.click(b.x + b.width * (0.5 + K.sx * 0.36), b.y + b.height * (0.5 - K.sy * 0.36)); spin = `${K.sx},${K.sy}`; }
    if (!q && w.wait) { const show = Math.min(18, Math.floor(hold * FPS)), blind = hold - show / FPS; if (blind > 0) await page.evaluate((b: number) => { const x = window as any; x.__vt += b; for (let t = b * 1000; t > 1e-6; t -= 1000 / 60) x.__frameStep(Math.min(t, 1000 / 60), true); }, blind); hold = show / FPS; }
    for (; hold > 0.02; hold -= 1 / FPS) await snap();
    if (!q && !w.wait) for (let k = 0; k < 5; k++) await snap();
    const { dx, dy } = unpull(g, K), x = W / 2 + 26, y = H * 0.66, M = 11; await thumb(x, y, 1); await page.mouse.move(x, y); await page.mouse.down();
    for (let k = 1; k <= M; k++) { const e = 1 - (1 - k / M) ** 2.2; await page.mouse.move(x + dx * H * e, y + dy * H * e); await thumb(x + dx * H * e, y + dy * H * e, 1); await snap(); }
    await page.mouse.move(x + dx * H, y + dy * H); await snap(); await snap(); marks[`kick${q}`] = n; await page.mouse.up();
    const from = (await at()).leg; let end = -1; for (let k = 0; k < 14 * FPS; k++) { await thumb(x + dx * H, y + dy * H, Math.max(0, 1 - k / 5)); await snap(); const d = await at(); if (end < 0 && (!d.flying || d.leg !== from)) { end = k; marks[`down${q}`] = n; if (q < legs - 1 && d.leg !== from) break; } if (end >= 0 && k - end > Number(opt.after ?? 1.2) * FPS) break; }
  }
  let d = await at(); if (opt.watch) { n = 0; await page.evaluate(() => { (window as any).__heard.length = 0; (window as any).__v0 = (window as any).__vt; }); for (let k = 0; k < 20; k++) await step(true); await page.getByRole("button", { name: /watch it back/i }).click(); await page.evaluate(() => { (window as any).__v0 = (window as any).__vt; }); for (let k = 0; k < 16 * FPS; k++) { await snap(); if (k > 20 && (await at()).at !== "watch") break; } d = await at(); }
  const heard = await page.evaluate(() => (window as any).__heard.map((h: any) => ({ ...h, t: h.t - (window as any).__v0 }))); writeFileSync(`${dir}/clip.json`, JSON.stringify({ id, name: l.name, star: l.stars[s].say, frames: n, marks, got: d.got, at: d.at, heard })); console.log(name, l.name, "|", l.stars[s].say, "|", n, "frames", JSON.stringify(marks), d.at, d.got, heard.length, "sounds"); await page.close();
}
await browser.close();
