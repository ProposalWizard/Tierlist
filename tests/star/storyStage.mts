/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STORY'S STAGE, WITHOUT A SCREEN: every scene that is played outside, in its real place (cutscene/storySetsOut.ts),
 * with the real player, blocking and camera (scripts/story-mode/rehearse.mts).
 *
 *  - Nobody with a simple body (the lads who play, people going by: no face, no fingers, one mesh for all of them) is
 *    ever nearer to the lens than 9 m, at any moment of any shot, or in front of somebody who is filmed.
 *  - There are such people in it at all: leaving everybody out would pass the first check.
 */
import * as T from "three";
import { MiniCanvas, MiniPath } from "../../scripts/story-mode/setbench/peek/minicanvas";
(globalThis as any).Path2D = MiniPath;
(globalThis as any).document = { createElement: () => new MiniCanvas(), createElementNS: () => new MiniCanvas(), addEventListener() {}, removeEventListener() {} };

const { Limbs } = await import("../../lib/star/cutscene/storyOutKit");
const { buildSet } = await import("../../lib/star/cutscene/locations3d");
const { isStoryOut, outsideControls } = await import("../../lib/star/cutscene/storySetsOut");
const { BOOK, rehearse } = await import("../../scripts/story-mode/rehearse.mts");
type Watch = import("../../scripts/story-mode/rehearse.mts").Watch;

const { MOODS } = await import("../../lib/star/cutscene/presets/moods");
const NEAR = 9;
/** Where everybody of every crowd was last put. */
const men = new Map<any, { x: number; z: number; y: number }[]>(), set0 = Limbs.prototype.set;
Limbs.prototype.set = function (this: any, i: number, p: any, ...rest: any[]) { const l = men.get(this) ?? []; l[i] = { x: p.x, z: p.z, y: p.y ?? 0 }; men.set(this, l); return (set0 as any).call(this, i, p, ...rest); };
const kit: any = { mat: (color: any, q: any = {}) => { const { rough: _r, metal: _m, ...rest } = q; void _r; void _m; return new T.MeshLambertMaterial({ color, ...rest }); }, def: {}, tier: "medium" };

const only = process.argv[2]?.split(","), sizes: [number, number][] = [[390, 844], [1440, 900]];
let fails = 0, scenes = 0, looks = 0, some = 0, least = Infinity;
const seenIn = new Map<string, number>();
for (const id of Object.keys(BOOK.scenes)) {
  if (only && !only.includes(id)) continue;
  for (const size of sizes) {
    const bad = new Map<string, string>(); let outside = false, there = 0, at = 0;
    const watch: Watch = {
      build(place) {
        const { location, mood, options } = place.script.set as any;
        men.clear();
        if (!isStoryOut(location)) return null;
        outside = true;
        const b: any = buildSet(T as any, kit, "medium", location, { shirt: "#f0a020", trim: "#141414", club: "Kingsmoor City", options, lamps: { ...(MOODS as any)[mood]?.lamps, mood } } as any), c = outsideControls();
        if (!c) { fails++; console.log(`FAIL ${id}: ${location} has no controls`); }
        return { controls: c as any, update: (t) => b.update(t), dispose: () => b.dispose() };
      },
      each(place, eye, t) {
        at++;
        let n = 0;
        men.forEach((list, who) => {
          if (who.mesh.name !== "men") return;
          list.forEach((m, i) => {
            if (m.y < -5) return;
            n++;
            const d = Math.hypot(m.x - eye[0], m.y + 1.2 - eye[1], m.z - eye[2]);
            least = Math.min(least, d);
            const shot = `${place.cam.ask?.on}@${place.cam.since.toFixed(1)}`;
            if (d < NEAR && !bad.has(shot)) bad.set(shot, `man ${i} is ${d.toFixed(1)} m from the lens at ${t.toFixed(1)} s`);
          });
        });
        there += n ? 1 : 0; looks++;
      },
    };
    await rehearse(id, { size, watch });
    if (!outside) break;
    if (size === sizes[0]) { scenes++; seenIn.set(id, there / Math.max(1, at)); if (there) some++; }
    for (const [shot, why] of Array.from(bad)) { fails++; console.log(`FAIL ${id} ${size.join("x")} [${shot}]: ${why}`); }
  }
}
if (scenes && !looks) { fails++; console.log("FAIL no moment of any scene was looked at: the place did not get built"); }
if (!only && !(some > scenes * 0.5)) { fails++; console.log(`FAIL only ${some} of ${scenes} outside scenes have anybody else in them`); }
console.log(`${scenes} scenes outside, ${looks} moments looked at, nearest simple body ${least.toFixed(1)} m`);
console.log("share of the time somebody else is about:", Array.from(seenIn).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(", "));
if (fails) { console.log(`${fails} FAILED`); process.exit(1); }
console.log("storyStage: ok");
