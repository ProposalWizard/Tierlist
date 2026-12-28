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
/** place-mood of the script → the 3D place and its light (as marks.ts moodFor has it: change them together), the shot, and the finish (1 = as it is): the dark lifted, the colour
 *  richer (RUL-3D-014: vivid, never glare; the Rec in the rain stays as it is), the stadium's very bright grass calmed. */
const LIST = {
  "rec-rain": { set: "rec:rain-day", shot: "pitch", tall: "-19.3,1.75,-19.2>6,-1.6,-13.3:20", rich: 1.18 },
  "rec-golden": { set: "rec:low-sun", shot: "pitch", tall: "-19.3,1.75,-19.2>6,-1.6,-13.3:20", rich: 1.15 },
  "street-night": { set: "terrace:street-night", cam: "-5.2,1.5,-19.6>-4.6,1.15,-9.6:34", light: 1.3, rich: 1.3 },
  "cage-night": { set: "cage:street-night", shot: "goal", light: 1.12, rich: 1.3 },
  "training-ground-overcast": { set: "city-training:clear-cold", shot: "corner", rich: 1.12 },
  "training-ground-day": { set: "city-training:golden-hour", shot: "corner", rich: 1.15 },
  "pitch-floodlit": { set: "pitch:floodlit-night", cam: "-6.5,1.55,15>2.5,5.4,-3:26", grass: 0.8, rich: 1.06 },
  "pitch-golden": { set: "pitch:low-sun", cam: "-6.5,1.55,15>2.5,5.4,-3:26", grass: 0.8, rich: 1.06 },
  "pitch-day": { set: "pitch:golden-hour", cam: "-6.5,1.55,15>2.5,5.4,-3:26", grass: 0.8, rich: 1.06 },
};
/** And the wide view of every place and light in the story, for the wait before a scene: worked out from the book, the way the stage does it. */
const ask = `import book from "./lib/star/storyMode/book.json"; import { setFor } from "./lib/star/storyMode/marks"; const o: any = {}; for (const x of Object.values((book as any).scenes) as any[]) { const f = setFor(x.place, x.mood); if (!f.instead) o["wide-" + x.place + "-" + x.mood] = f.location + ":" + f.mood; } console.log(JSON.stringify(o));`;
const DARK = { light: 1.12, rich: 1.12 };
if (!arg.only || arg.only.includes("wide")) for (const [k, set] of Object.entries(JSON.parse(execFileSync("npx", ["tsx", "-e", ask], { cwd: root }).toString()))) LIST[k] = { set, ...(/night/.test(k) ? DARK : k === "wide-rec-rain" ? {} : { rich: 1.06 }), ...(/pitch/.test(k) ? { cam: "5.2,1.6,55.1>-26,5.6,43.5:26", grass: 0.8 } : null) };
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
    if os.path.getsize(out) < 80_000 or im.width < 500: break
    q -= 4
    if q < 38: q = 62; im = im.resize((im.width * 4 // 5, im.height * 4 // 5), Image.LANCZOS)
print(out.split("/")[-1], im.size, round(os.path.getsize(out) / 1024), "KB")
`;
const tmp = arg.raw ? path.resolve(arg.raw) : fs.mkdtempSync(path.join(os.tmpdir(), "places-")); // --raw=<folder>: the big pictures are kept there, and used again if they are there
fs.mkdirSync(tmp, { recursive: true });
fs.mkdirSync(to, { recursive: true });
const ENDS = [["", "390x844", 2, 720], ["-w", "1440x900", 1, 1280]];
const mine = Object.entries(LIST).filter(([name]) => !arg.only || arg.only.split(",").some((x) => (x.endsWith("*") ? name.startsWith(x.slice(0, -1)) : x === name)));
const missing = () => mine.flatMap(([name, p]) => ENDS.filter(([, size]) => !fs.existsSync(path.join(tmp, `${name}-${size}-1.png`))).map(([end, size, dpr]) => [path.join(here, "setbench/shoot.mjs"), `--set=${p.set}`, `--size=${size}`, `--dpr=${dpr}`, `--out=${path.join(tmp, name)}`, !end && p.tall ? `--cam=${p.tall}` : p.shot ? `--shot=${p.shot}` : p.cam ? `--cam=${p.cam}` : "--bare=1"]));
// one turn of the graphics lock takes as many as fit in it
for (let was = Infinity, dry = 0; missing().length && dry < 3; ) {
  const left = missing(); dry = left.length < was ? 0 : dry + 1; was = left.length;
  const run = left.slice(0, 14).map((c) => `timeout 60 ${process.execPath} ${c.map((x) => `'${x}'`).join(" ")} >/dev/null 2>&1`).join("; ");
  try { execFileSync("flock", ["-w", "7200", path.resolve(root, "../gl.lock"), "timeout", "230", "nice", "-n", "10", "bash", "-c", run], { cwd: root, stdio: "ignore" }); } catch { /* the turn was over: the rest in the next one */ }
  console.log(`${left.length} to take, ${missing().length} left`);
}
for (const [name, p] of mine) for (const [end, size, , w] of ENDS) {
  const src = path.join(tmp, `${name}-${size}-1.png`);
  if (!fs.existsSync(src)) { console.log("NOT TAKEN", name, size); continue; }
  process.stdout.write(execFileSync("python3", ["-I", "-c", SAVE, src, path.join(to, `${name.startsWith("wide-") ? "" : "place-"}${name}${end}.webp`), String(w), String(p.light ?? 1), String(p.grass ?? 1), String(p.rich ?? 1)], { encoding: "utf8" }));
}
if (!arg.raw) fs.rmSync(tmp, { recursive: true, force: true });
// what there is, for the screens (components/star/storyMode/pictures.tsx)
fs.writeFileSync(path.join(root, "lib/star/storyMode/stills.json"), `${JSON.stringify(fs.readdirSync(to).filter((f) => /^(place|wide)-/.test(f) && !f.endsWith("-w.webp") && fs.existsSync(path.join(to, f.replace(".webp", "-w.webp")))).map((f) => f.replace(".webp", "")).sort(), null, 1)}\n`);
