/**
 * CAN YOU READ IT, CAN YOU HIT IT (X35; Harry, 30 Dec 2026): the ten most used career screens at phone size (390 x 844),
 * measured. For every piece of text: its size, and its contrast against what is really behind it (the picture of the
 * screen with the words made invisible). For every button: its size and whether it has a name.
 *
 *   node scripts/readable/measure.mjs <base url> <save.json {key: value} for localStorage> [out.json]
 *
 * Text passes at 4.5 to 1 (3 to 1 from 24 px, or 18.7 px bold). A button passes at 44 px on its short side,
 * counting any invisible margin that answers a finger.
 */
import { createRequire } from "module"; import fs from "fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [base, saveFile, out] = process.argv.slice(2);
const save = JSON.parse(fs.readFileSync(saveFile, "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--proxy-bypass-list=localhost"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await ctx.route("**/rest/v1/**", (r) => r.abort());
await ctx.addInitScript(() => { try { localStorage.setItem("kib-cookie-consent", "no"); } catch { /* fine */ } });
const p = await ctx.newPage(), lab = await ctx.newPage();
const tap = (re) => p.evaluate((t) => {
  const r = new RegExp(t, "i"); let best = null, A = 1e9;
  for (const e of document.querySelectorAll("button,a,[role=button],span,div")) { const x = (e.innerText || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim(); if (!r.test(x)) continue; const q = e.getBoundingClientRect(), cx = q.x + q.width / 2, cy = q.y + q.height / 2; if (!q.width || cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue; if (q.width * q.height < A) { A = q.width * q.height; best = [cx, cy]; } }
  return best;
}, re).then(async (q) => { if (!q) throw new Error(`no ${re}`); await p.mouse.click(q[0], q[1]); await sleep(1500); });
const nav = async (w) => { await p.locator(".sk-nav button").filter({ hasText: w }).first().click(); await sleep(2000); };
const open = async () => { await p.goto(`${base}/road-to-the-golden-ball`, { waitUntil: "domcontentloaded" }); await sleep(7000); };
await p.goto(`${base}/robots.txt`).catch(() => {});
await p.evaluate((o) => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, save);

const SCREENS = [
  ["Home", async () => { await open(); }],
  ["Stats", async () => { await tap("^Stats$|^‹? ?Stats"); }],
  ["League", async () => { await nav("League"); }],
  ["Training", async () => { await nav("Training"); }],
  ["Phone", async () => { await nav("Phone"); }],
  ["Relationships", async () => { await tap("^Relationships"); }],
  ["Shop", async () => { await nav("Home"); await tap("^Shop"); }],
  ["Match day", async () => { await open(); await tap("^Play$"); }],
  ["Settings", async () => { await open(); await p.locator("[aria-label*=ettings]").filter({ visible: true }).first().click(); await sleep(1500); }],
  ["New player", async () => { await p.evaluate(() => { localStorage.clear(); localStorage.setItem("star-sfx-on", "on"); }); await open(); }],
];
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const all = [];
for (const [name, go] of SCREENS) {
  try { await go(); } catch (e) { console.log(`${name}: ${String(e.message).split("\n")[0]}`); continue; }
  const seen = await p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || !r.height || s.visibility === "hidden" || +s.opacity === 0) return null; const cx = r.x + r.width / 2, cy = r.y + r.height / 2; if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return null; const top = document.elementFromPoint(cx, cy); return top && (e.contains(top) || top.contains(e)) ? r : null; };
    const texts = [], buttons = [];
    for (const e of document.querySelectorAll("body *")) {
      const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();
      if (own && /[A-Za-z0-9£]/.test(own) && !e.closest("svg,style,script,nextjs-portal,[data-admin-play]")) {
        const r = vis(e); if (!r) continue;
        const rg = document.createRange(); rg.selectNodeContents(e); const q = rg.getBoundingClientRect(), s = getComputedStyle(e);
        let op = 1; for (let n = e; n; n = n.parentElement) op *= +getComputedStyle(n).opacity;
        texts.push({ text: own.slice(0, 40), size: +parseFloat(s.fontSize).toFixed(1), bold: +s.fontWeight >= 700, color: s.color, clip: s.color === "rgba(0, 0, 0, 0)", op, shadow: s.textShadow, x: q.x, y: q.y, w: q.width, h: q.height, off: !!e.closest(":disabled,[aria-disabled=true]") });
      }
    }
    for (const e of document.querySelectorAll("button,a[href],[role=button],input,select")) {
      const r = vis(e); if (!r || e.closest("nextjs-portal,[data-admin-play]")) continue;
      const label = (e.getAttribute("aria-label") || e.innerText || e.getAttribute("title") || e.querySelector("img[alt]:not([alt=''])")?.alt || (e.labels?.[0]?.innerText ?? "") || e.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim();
      // What a finger can hit: from the middle outwards while the button still answers (an invisible margin counts).
      const mx = r.x + r.width / 2, my = r.y + r.height / 2, hit = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && e.contains(t); };
      const reach = (dx, dy) => { let n = 0; while (n < 200 && hit(mx + dx * (n + 1), my + dy * (n + 1))) n++; return n; };
      const w = Math.max(r.width, reach(1, 0) + reach(-1, 0)), h = Math.max(r.height, reach(0, 1) + reach(0, -1));
      buttons.push({ label: label.slice(0, 40), w: Math.round(w), h: Math.round(h), y: Math.round(r.y), named: /[A-Za-z0-9]/.test(label), html: e.outerHTML.slice(0, 110) });
    }
    return { texts, buttons };
  });
  const style = await p.addStyleTag({ content: "*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;transition:none!important;animation-play-state:paused!important}" });
  const png = (await p.screenshot({ type: "png" })).toString("base64");
  await style.evaluate((e) => e.remove());
  const px = await lab.evaluate(async ({ png, rects }) => {
    const im = new Image(); im.src = `data:image/png;base64,${png}`; await im.decode();
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0);
    return rects.map((r) => { const x = Math.max(0, r.x | 0), y = Math.max(0, r.y | 0), w = Math.max(1, Math.min(im.width - x, Math.ceil(r.w))), h = Math.max(1, Math.min(im.height - y, Math.ceil(r.h))); const d = g.getImageData(x, y, w, h).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; } return s.map((v) => v / (d.length / 4)); });
  }, { png, rects: seen.texts });
  seen.texts.forEach((t, i) => {
    const m = t.color.match(/[\d.]+/g).map(Number), a = (m[3] ?? 1) * t.op, bg = px[i];
    if (t.clip) { t.ratio = null; return; }
    // Words with a dark line drawn all round them (four or more shadows with no blur) are read against that line.
    const line = (t.shadow.match(/rgba?\([^)]+\)[^,]*/g) ?? []).filter((x) => / 0px$/.test(x.trim()) || / 1px$/.test(x.trim()));
    if (line.length >= 4) { t.ratio = 9; return; }
    const fg = [0, 1, 2].map((k) => m[k] * a + bg[k] * (1 - a)), L = [lum(fg), lum(bg)].sort((x, y) => y - x);
    t.ratio = +((L[0] + 0.05) / (L[1] + 0.05)).toFixed(2); t.bg = bg.map(Math.round).join(",");
  });
  const need = (t) => (t.size >= 24 || (t.bold && t.size >= 18.7) ? 3 : 4.5);
  const low = seen.texts.filter((t) => t.ratio !== null && !t.off && t.ratio < need(t)), tiny = seen.texts.filter((t) => t.size < 11), small = seen.buttons.filter((x) => Math.min(x.w, x.h) < 43), bare = seen.buttons.filter((x) => !x.named);
  all.push({ name, texts: seen.texts.length, buttons: seen.buttons.length, low, tiny, small, bare });
  console.log(`${name.padEnd(14)} words ${String(seen.texts.length).padStart(3)}  hard to read ${String(low.length).padStart(2)}  under 11 px ${String(tiny.length).padStart(2)}   buttons ${String(seen.buttons.length).padStart(2)}  under 44 px ${String(small.length).padStart(2)}  no name ${bare.length}`);
}
const sum = (k) => all.reduce((n, s) => n + (Array.isArray(s[k]) ? s[k].length : s[k]), 0);
console.log(`ALL            words ${sum("texts")}  hard to read ${sum("low")}  under 11 px ${sum("tiny")}   buttons ${sum("buttons")}  under 44 px ${sum("small")}  no name ${sum("bare")}`);
if (out) fs.writeFileSync(out, JSON.stringify(all, null, 1));
await b.close();
