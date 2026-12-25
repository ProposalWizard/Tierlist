#!/usr/bin/env node
/**
 * THE STILLS OF THE PLACES: what stands behind the story's score cards (and behind a scene until its 3D is there).
 * Each is a real picture of the story's own 3D place, upright and wide, with nobody of the cast in it.
 *
 *   node scripts/story-mode/places.mjs [--only=rec-rain,cage-night]
 *
 * Writes public/star/story/place-<place>-<mood>.webp and …-w.webp. It takes the graphics lock itself, one picture set at
 * a time. A new still needs its name in HAVE (components/star/storyMode/pictures.tsx).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "../.."), to = path.join(root, "public/star/story");
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")));
/** place-mood of the script → the 3D place and its light, the shot, and the finish (1 = as it is): the dark lifted, the colour
 *  richer (RUL-3D-014: vivid, never glare; the Rec in the rain stays as it is), the stadium's very bright grass calmed. */
const LIST = {
  "rec-rain": { set: "rec:rain-day", shot: "pitch", tall: "-24.4,1.95,-14.9>8,-2.3,-15.3:19.5", rich: 1.18 },
  "rec-golden": { set: "rec:golden-hour", shot: "pitch", tall: "-24.4,1.95,-14.9>8,-2.3,-15.3:19.5", rich: 1.15 },
  "street-night": { set: "terrace:street-night", cam: "-5.2,1.5,-19.6>-4.6,1.15,-9.6:34", light: 1.3, rich: 1.3 },
  "cage-night": { set: "cage:street-night", shot: "goal", light: 1.12, rich: 1.3 },
  "training-ground-overcast": { set: "city-training:overcast", shot: "corner", rich: 1.4 },
  "training-ground-day": { set: "city-training:day", shot: "corner", rich: 1.15 },
  "pitch-floodlit": { set: "pitch:floodlit-night", cam: "16,1.5,24>-3,3.6,-4:26", grass: 0.55 },
  "pitch-golden": { set: "pitch:golden-hour", cam: "16,1.5,24>-3,3.6,-4:26", grass: 0.7 },
  "wide-rec-rain": { set: "rec:rain-day" }, "wide-rec-golden": { set: "rec:golden-hour", rich: 1.1 }, "wide-street-night": { set: "terrace:street-night", light: 1.12, rich: 1.15 }, "wide-cage-night": { set: "cage:street-night", light: 1.1, rich: 1.15 },
  "pitch-day": { set: "pitch:day", cam: "16,1.5,24>-3,3.6,-4:26", grass: 0.7 },
};
const SAVE = `
import sys
from PIL import Image, ImageEnhance
src, out, w, light, grass, rich = sys.argv[1], sys.argv[2], int(sys.argv[3]), *map(float, sys.argv[4:7])
im = Image.open(src).convert("RGB")
if light != 1: im = im.point([min(255, round(255 * (i / 255) ** (1 / light))) for i in range(256)] * 3)
if grass != 1:
    calm = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(0.72)).enhance(grass)
    r, g, b = im.split()
    from PIL import ImageChops
    im.paste(calm, mask=ImageChops.subtract(g, ImageChops.lighter(r, b)).point(lambda v: min(255, v * 4)))
if rich != 1: im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(rich)).enhance(1.04)
im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
q = 80
while True:
    im.save(out, "WEBP", quality=q, method=6)
    import os
    if os.path.getsize(out) < 80_000 or q < 34: break
    q -= 4
print(out.split("/")[-1], im.size, round(os.path.getsize(out) / 1024), "KB")
`;
const tmp = arg.raw ? path.resolve(arg.raw) : fs.mkdtempSync(path.join(os.tmpdir(), "places-")); // --raw=<folder>: the big pictures are kept there, and used again if they are there
fs.mkdirSync(tmp, { recursive: true });
fs.mkdirSync(to, { recursive: true });
for (const [name, p] of Object.entries(LIST)) {
  if (arg.only && !arg.only.split(",").includes(name)) continue;
  for (const [end, size, dpr, w] of [["", "390x844", 2, 720], ["-w", "1440x900", 1, 1280]]) {
    const shoot = [path.join(here, "setbench/shoot.mjs"), `--set=${p.set}`, `--size=${size}`, `--dpr=${dpr}`, `--out=${path.join(tmp, name)}`, !end && p.tall ? `--cam=${p.tall}` : p.shot ? `--shot=${p.shot}` : p.cam ? `--cam=${p.cam}` : "--bare=1"];
    if (!fs.existsSync(path.join(tmp, `${name}-${size}-1.png`))) for (let go = 0; ; go++) try { execFileSync("flock", ["-w", "7200", path.resolve(root, "../gl.lock"), "timeout", "240", "nice", "-n", "10", process.execPath, ...shoot], { cwd: root, stdio: ["ignore", "ignore", "inherit"] }); break; } catch (e) { if (go) throw e; } // (a full machine: once more)
    process.stdout.write(execFileSync("python3", ["-I", "-c", SAVE, path.join(tmp, `${name}-${size}-1.png`), path.join(to, `${name.startsWith("wide-") ? "" : "place-"}${name}${end}.webp`), String(w), String(p.light ?? 1), String(p.grass ?? 1), String(p.rich ?? 1)], { encoding: "utf8" }));
  }
}
if (!arg.raw) fs.rmSync(tmp, { recursive: true, force: true });
