// Style tests, step 2: draw the stills. node render.mjs <work/scene.json> <out-dir> [A,B,C] [board,wheel,card]
import fs from "fs"; import path from "path"; import { createRequire } from "module";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const here = path.dirname(new URL(import.meta.url).pathname);
const [sceneFile, out, opts = "A,B,C", screens = "board,wheel,card"] = process.argv.slice(2);
const rec = path.resolve(here, "../../../../../.recordings");
const scene = JSON.parse(fs.readFileSync(sceneFile));
const assets = { fonts: "file://" + rec + "/fonts", badges: "file://" + rec + "/badges-ucl", brand: "file://" + rec + "/brand-kit", out: "file://" + path.resolve(out) };
const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on("pageerror", e => console.error("PAGE ERROR", e.message)); page.on("console", m => m.type() === "error" && console.error("console:", m.text()));
for (const o of opts.split(",")) for (const s of screens.split(",")) {
  await page.goto("file://" + path.join(here, "page.html"));
  await page.evaluate(([sc, as, o, s]) => window.draw(sc, as, o, s), [scene, assets, o, s]);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); });
  await page.waitForTimeout(350);
  const f = path.join(out, `${s}-${o}.png`); await page.screenshot({ path: f }); console.log("wrote", f);
}
await browser.close();
