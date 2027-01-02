/**
 * The maps as pictures: what you see of a place on the map until the real one is there. One for phones (map.webp, 1180x1688)
 * and one for everything wider (map-wide.webp, 2340x1080), taken from the game itself, so the change-over cannot be seen.
 * Run it after any change to a map's camera, a place's scenery or its light.
 *
 *   node tools/toss/page.mjs --tools=<node folder> --out=<dir> --folder      then serve <dir>, and
 *   node tools/toss/maps.mjs --url=http://localhost:3205/index.html [--only=garden,street] [--out=public/mind-the-window]
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, url = arg("url", "http://localhost:3205/index.html"), out = arg("out", "public/mind-the-window"), only = arg("only", "")?.split(",").filter(Boolean);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [name, width, height] of [["map", 590, 844], ["map-wide", 1170, 540]]) {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 2 }), first = `${url}?gov=0&film`; await p.goto(first); await p.waitForFunction(() => globalThis.__toss && !["load", "broken"].includes(__toss.snap.at), null, { timeout: 90000 });
  const all = await p.evaluate(() => __toss.places()); for (const id of only.length ? only : all) {
    await p.evaluate((w) => __toss.map(w), id); await p.waitForFunction((w) => __toss.snap.at === "map" && __toss.snap.world === w, id, { timeout: 110000 }); await p.evaluate(() => { __toss.stage.setTier(0); __toss.fit(); });
    const data = await p.evaluate(() => { for (let i = 0; i < 15; i++) __frameStep(16, true); __toss.mapAt = __toss.wall + 0.016; __frameStep(16); return __toss.stage.gl.domElement.toDataURL("image/webp", 0.8); }); // the same turn as the drawing: the picture is gone after it
    const f = path.join(out, id, `${name}.webp`); fs.writeFileSync(f, Buffer.from(data.split(",")[1], "base64")); console.log(f, Math.round(fs.statSync(f).size / 1024), "KB");
  } await p.close();
}
await b.close();
