/** The pictures in Settings > Look: the same spot of the first place in every look. node tools/mb/packshots.mjs http://localhost:3210 */
import { createRequire } from "module"; const { chromium } = createRequire(import.meta.url)("playwright"); import { writeFileSync } from "fs";
const base = process.argv[2] ?? "http://localhost:3210", only = process.argv[3]?.split(",") ?? ["garden", "arcade", "chunky", "pocket", "neon", "candy", "ink"], dir = new URL("../../public/mb/packs/", import.meta.url).pathname;
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await (await b.newContext({ viewport: { width: 640, height: 360 }, hasTouch: true, isMobile: true })).newPage(); p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto(`${base}/mb?wire=local&q=high`, { timeout: 90000, waitUntil: "domcontentloaded" }); await p.waitForFunction(() => window.__start && window.__mb, null, { timeout: 90000 });
await p.addStyleTag({ content: ".mb > :not(.mb-pic), [data-cookie-box], nextjs-portal { visibility: hidden !important; }" });
await p.evaluate(() => window.__start(17)); await p.waitForFunction(() => window.__mb.playing && !window.__mb.getting, null, { timeout: 90000 });
for (const id of only) {
  await p.evaluate((id) => window.__look(id), id); await p.waitForFunction(() => !window.__mb.getting, null, { timeout: 90000 });
  await p.evaluate(() => { const w = window.__mb.w, h = w.p[0]; h.x = 33; for (let y = w.lv.h - 1; y > 0; y--) if (w.solid(33, y)) { h.y = y + 1.02; break; } h.vx = h.vy = 0; h.inv = 0; }); await p.waitForTimeout(id === "garden" ? 3500 : 1600);
  const png = await p.screenshot(), url = await p.evaluate(async (s) => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = 640; c.height = 360; c.getContext("2d").drawImage(i, 0, 0, 640, 360); return c.toDataURL("image/webp", 0.86); }, png.toString("base64")); writeFileSync(`${dir}${id}.webp`, Buffer.from(url.split(",")[1], "base64")); if (process.argv[4]) writeFileSync(`${process.argv[4]}${id}.png`, png); console.log(id);
}
await b.close();
