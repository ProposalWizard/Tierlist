/**
 * JOB K REVIEW: 30 stories played on /star-life-dev at phone size (390x844, 2x), every beat opened,
 * one still each, and what is on screen recorded (backdrop picture, any 3D canvas, any person picture).
 *   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node scripts/life/review/story-sample-shots.mjs [base]
 * Writes /tmp/jobK-scratch/stories/<id>/NN.png and /tmp/jobK-scratch/stories.json.
 */
import fs from "node:fs"; import path from "node:path"; import { chromium } from "playwright";
const BASE = process.argv[2] ?? "http://localhost:3121", OUT = "/tmp/jobK-scratch/stories";
const DIR = "lib/star/life/book/arcs/";
const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
const pick = new Set(["hundred-balls.json", "the-wages.json"]);
for (let i = 3; pick.size < 30; i += 7) pick.add(files[i % files.length]);
const arcs = [...pick].map((f) => JSON.parse(fs.readFileSync(DIR + f, "utf8")));
const HIDE = `div.fixed.inset-x-0.bottom-0[class*="z-[200]"], .tr-float, .tr-vars, button.fixed.left-0[class*="top-1/2"], nextjs-portal { display: none !important; }`;
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
const page = await ctx.newPage();
await page.goto(`${BASE}/star-life-dev?full=1&shot=1&prep=fresh&clock=off`, { waitUntil: "networkidle", timeout: 400000 });
await page.addStyleTag({ content: HIDE });
await page.waitForFunction(() => window.__shot, null, { timeout: 200000 });
const call = (fn, ...a) => page.evaluate(([f, args]) => window.__shot[f](...args), [fn, a]);
const result = [];
for (const arc of arcs) {
  const slug = arc.id.replace(/^arc-/, ""); fs.mkdirSync(path.join(OUT, slug), { recursive: true });
  const b0 = await call("begin", arc.id);
  const row = { id: arc.id, title: arc.title, begun: b0, beats: [] };
  let k = 0;
  for (const b of arc.beats.slice(0, 8)) {
    const ok = await call("open", b.id);
    if (!ok) { row.beats.push({ beat: b.id, opened: false }); continue; }
    await page.waitForTimeout(900);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 6000 }).catch(() => {});
    const st = await call("state");
    const dom = await page.evaluate(() => {
      const imgs = [...document.images].filter((i) => i.getBoundingClientRect().width > 60).map((i) => i.getAttribute("src"));
      const canv = [...document.querySelectorAll("canvas")].filter((c) => c.getBoundingClientRect().width > 120).length;
      const svgFaces = document.querySelectorAll("[data-life-face], svg[data-face]").length;
      return { imgs, canv, svgFaces, text: document.body.innerText.slice(0, 160).replace(/\s+/g, " ") };
    });
    const file = path.join(OUT, slug, `${String(k).padStart(2, "0")}-${b.id}.png`);
    await page.screenshot({ path: file });
    row.beats.push({ beat: b.id, place: b.event.place, template: b.event.template, screen: b.event.screen, view: st.k, ...dom, file });
    k++;
    await call("close");
  }
  result.push(row); console.log(slug, row.beats.length, JSON.stringify(b0));
  fs.writeFileSync("/tmp/jobK-scratch/stories.json", JSON.stringify(result, null, 1));
}
await browser.close();
