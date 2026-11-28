/**
 * THE TRANSITION CLIPS (lib/star/transitions/plan.ts; Harry, 28 Nov 2026).
 *  - native: what you wear (wornAt for that place), your car (the one the drive loads), your house's
 *    tier all come from the career; two different careers give two different clips
 *  - each clip is 2-4 s, a clean script (lintScript), starts and ends in a fade, built by the one builder
 *  - nobody passes through anything (RUL-3D-005), measured on the plan: your body (a 0.25 m round body
 *    at the hips, 0.17 m at the feet) never inside the car's body outside the door's gap, never in the
 *    swinging door, never in the front wall outside its opening; the hand's target (the handle) within
 *    reach of the shoulder while it grips
 *  - skip from the first frame; the loading screen stays down under a clip; the setting is off in the
 *    career and on on the test page
 * The browser's own measure of the real meshes (hand on the handle <= 1 cm, the body against the car's
 * triangles) is scripts/transitions/contacts.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { LIFESTYLE_LEVELS, baseIdOf } from "../../lib/star/shopDefaults";
import { wornAt } from "../../lib/star/home3d/outfits";
import { carFromShop } from "../../lib/star/drive3d/cars";
import { homeTierOf } from "../../lib/star/home3d/homes";
import {
  TRANSITION_KINDS, TRANSITION_DATA, CAR_FIT, FRONT_DOORS, CLIP_MIN, CLIP_MAX, CAR_DOOR_OPEN, HOUSE_DOOR_OPEN, WALL_T, DOOR_T,
  nativeFor, transitionScript, spotsFor, onDoor, onFrontDoor, doorHandle, frontHandle, type TransitionKind,
} from "../../lib/star/transitions/plan";
import { compileScript, rootAt, lintScript } from "../../lib/star/cutscene/timeline";
import type { CareerState, StarPlayer } from "../../lib/star/types";
import type { PoseTrack, PropTrack, ReachTrack } from "../../lib/star/cutscene/types";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const root = path.resolve(new URL(".", import.meta.url).pathname, "../..");
const own = (base: string, level: number) => { const it = LIFESTYLE_LEVELS.find((l) => baseIdOf(l) === base && (l.level ?? 1) === level); return it ? [{ ...it }] : []; };
const careerOf = (a: boolean): CareerState => {
  const c = makeInitialCareer({ firstName: "T", lastName: a ? "A" : "B", age: 23, skinTone: a ? "light" : "dark", club: a ? "Arsenal" : "Manchester City", position: "ST", nationality: "England", startYear: 2027 } as unknown as StarPlayer, [...PREMIER_LEAGUE_CLUBS], "premier");
  c.ownedItems = a ? [...own("cap", 3), ...own("shades", 2)] : [...own("car-4", 3), ...own("villa", 1), ...own("gold", 3)];
  c.outfit = a ? { wear: "casual", casual: "hoodie", kit: "home", boots: "own" } : { wear: "casual", casual: "shirt", kit: "home", boots: "own" };
  return c;
};
const A = careerOf(true), B = careerOf(false);

// ── native ──
for (const k of TRANSITION_KINDS) {
  for (const c of [A, B]) {
    const n = nativeFor(c, k);
    const place = k === "bay-out" ? "training" : "garden";
    check(JSON.stringify(n.worn) === JSON.stringify(wornAt(c, place)), `${k}: wears what wornAt(${place}) says`);
    check(n.car === carFromShop(c.ownedItems.map((it) => baseIdOf(it))), `${k}: your car is the drive's car`);
    check(n.tier === homeTierOf(c.ownedItems), `${k}: your house's tier`);
  }
  const na = nativeFor(A, k), nb = nativeFor(B, k);
  if (k !== "bay-out") check(JSON.stringify(na.worn) !== JSON.stringify(nb.worn), `${k}: two careers, the same clothes`);
  else check(na.worn.kind === "kit" && !na.cloth, "bay-out: the compound's painted training kit");
  check(na.car !== nb.car && na.tier !== nb.tier, `${k}: two careers, the same car or house`);
  const extras = (n: typeof na) => (n.worn.extras ?? []).map((e) => e.slot).sort().join(",");
  if (k !== "bay-out") check(/eyes/.test(extras(na)) && /head/.test(extras(na)), `${k}: career A's cap and sunglasses are worn (${extras(na)})`);
}

// ── every clip, every car / house: a clean 2-4 s script, nobody through anything ──
const cars = Object.keys(CAR_FIT) as (keyof typeof CAR_FIT)[];
const tiers = Object.keys(FRONT_DOORS) as (keyof typeof FRONT_DOORS)[];
const report: string[] = [];
for (const k of TRANSITION_KINDS) {
  const variants = k === "front-door" ? tiers.map((tier) => ({ ...nativeFor(A, k), tier })) : cars.map((car) => ({ ...nativeFor(A, k), car }));
  let worstBody = 0, worstDoor = 0, worstReach = 0;
  for (const n of variants) {
    const s = transitionScript(n);
    const tag = `${k}/${k === "front-door" ? n.tier : n.car}`;
    check(s.duration >= CLIP_MIN && s.duration <= CLIP_MAX, `${tag}: ${s.duration} s (2-4)`);
    const lint = lintScript(s);
    check(lint.length === 0, `${tag}: ${lint.join("; ")}`);
    check(s.tracks.some((t) => t.type === "transition" && t.kind === "fade-in" && t.at === 0) && s.tracks.some((t) => t.type === "transition" && t.kind === "fade-out"), `${tag}: fades in and out`);
    check(s.cast.length === 1 && s.cast[0].id === "you", `${tag}: only you`);
    const C = compileScript(s);
    // the door's opening at t (degrees), from its place tracks
    const doorTr = s.tracks.filter((t): t is PropTrack => t.type === "prop" && t.action === "place").sort((a, b) => a.at - b.at);
    const doorAt = (t: number) => { let d = 0; for (const tr of doorTr) { if (t < tr.at) break; const k2 = Math.min(1, (t - tr.at) / (tr.dur ?? 0.01)); const e = k2 * k2 * (3 - 2 * k2); d = d + ((tr.yaw ?? 0) - d) * e; } return d; };
    const reaches = s.tracks.filter((t): t is ReachTrack => t.type === "reach" && "prop" in t.target);
    for (let t = 0; t <= s.duration; t += 1 / 60) {
      const r = rootAt(C, "you", t);
      const [x, y, z] = r.pos;
      const deg = doorAt(t);
      if (k !== "front-door") {
        const f = CAR_FIT[n.car];
        const hw = f.width / 2, hl = f.length / 2;
        // the body (hips) vs the car's sides outside the door's gap: inside the footprint only through the gap's z span
        const inX = x > -hw - 0.25 && x < hw, inZ = z > -hl && z < hl;
        const inGap = z - 0.25 >= f.door.z1 - 0.02 && z + 0.25 <= f.door.z0 + 0.02;
        if (inX && inZ && !inGap) { const pen = Math.min(x - (-hw - 0.25), hw - x); worstBody = Math.max(worstBody, pen); if (pen > 0.01) problems.push(`${tag} t=${t.toFixed(2)}: body ${(pen * 100).toFixed(0)} cm into the car outside the door's gap`); }
        // the body vs the door panel (a line from the hinge to its back edge, at this opening)
        const L = f.door.z0 - f.door.z1;
        const h0 = onDoor(f, [0, 0, 0], deg), h1 = onDoor(f, [0, 0, -L], deg);
        const d = segDist([x, z], [h0[0], h0[2]], [h1[0], h1[2]]);
        if (Math.abs(deg) > 3) { const pen = 0.25 - d; worstDoor = Math.max(worstDoor, pen); if (pen > 0.01) problems.push(`${tag} t=${t.toFixed(2)}: body ${(pen * 100).toFixed(0)} cm into the open door (${deg.toFixed(0)}°)`); }
        // seated or standing in the car: your feet never under its floor
        if (inX && inZ && inGap && x > -hw + 0.05) check(y >= f.floor - 0.03, `${tag} t=${t.toFixed(2)}: feet ${(f.floor - y).toFixed(2)} m under the cabin floor`);
      } else {
        const d = FRONT_DOORS[n.tier];
        // the wall: from z 0 to WALL_T, outside the opening x0..x1 (the body 0.25 m round)
        if (z > -0.25 && z < WALL_T + 0.25) { const pen = Math.max(d.hingeX - (x - 0.25), (x + 0.25) - (d.hingeX + d.width)); worstBody = Math.max(worstBody, pen); if (pen > 0.01) problems.push(`${tag} t=${t.toFixed(2)}: body ${(pen * 100).toFixed(0)} cm into the wall by the door`); }
        const h0 = onFrontDoor(d, [0, 0, -DOOR_T / 2], deg), h1 = onFrontDoor(d, [d.width, 0, -DOOR_T / 2], deg);
        const dd = segDist([x, z], [h0[0], h0[2]], [h1[0], h1[2]]);
        const pen = 0.25 + DOOR_T / 2 - dd; worstDoor = Math.max(worstDoor, pen); if (pen > 0.01) problems.push(`${tag} t=${t.toFixed(2)}: body ${(pen * 100).toFixed(0)} cm into the door (${deg.toFixed(0)}°)`);
      }
      // the hand's target within reach of the shoulder (1.38 m up, 0.19 m to that side) while it grips
      for (const rc of reaches) {
        if (t < rc.at + 0.3 || t > Math.max(rc.at + 0.32, rc.at + rc.dur - 0.35)) continue;
        const local = rc.target && "handle" in rc.target ? (k === "front-door" ? frontHandle(FRONT_DOORS[n.tier]) : rc.target.handle === "edge" ? [0.2, CAR_FIT[n.car].height * 0.6, -(CAR_FIT[n.car].door.z0 - CAR_FIT[n.car].door.z1) + 0.06] as [number, number, number] : doorHandle(CAR_FIT[n.car])) : [0, 0, 0];
        const hp = k === "front-door" ? onFrontDoor(FRONT_DOORS[n.tier], local, deg) : onDoor(CAR_FIT[n.car], local, deg);
        const side = rc.hand === "R" ? -1 : 1;
        // bent to a low handle (the lean-in pose: 0.3 rad an amount, about the hips 0.95 m up): the shoulder forward and down
        const lean = s.tracks.filter((p): p is PoseTrack => p.type === "pose" && p.pose === "lean-in" && t >= p.at + 0.3 && t <= p.at + p.dur - 0.35).reduce((a2, p) => a2 + 0.3 * (p.amount ?? 1), 0);
        const fwd = Math.sin(lean) * 0.43, down = (1 - Math.cos(lean)) * 0.43;
        const sh = [x + Math.cos(r.yaw) * 0.19 * side + Math.sin(r.yaw) * fwd, y + 1.38 - down, z - Math.sin(r.yaw) * 0.19 * side + Math.cos(r.yaw) * fwd];
        const reach = Math.hypot(hp[0] - sh[0], hp[1] - sh[1], hp[2] - sh[2]);
        worstReach = Math.max(worstReach, reach);
        if (reach > 0.72) problems.push(`${tag} t=${t.toFixed(2)}: the handle is ${(reach * 100).toFixed(0)} cm from his ${rc.hand} shoulder (arm 0.62 m)`);
      }
    }
  }
  report.push(`${k}: body into a solid ${Math.max(0, worstBody * 100).toFixed(1)} cm, into the door ${Math.max(0, worstDoor * 100).toFixed(1)} cm, handle reach ${(worstReach * 100).toFixed(0)} cm`);
}
function segDist(p: number[], a: number[], b: number[]) {
  const abx = b[0] - a[0], abz = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * abz) / (abx * abx + abz * abz || 1)));
  return Math.hypot(p[0] - (a[0] + abx * k), p[1] - (a[1] + abz * k));
}
check(CAR_DOOR_OPEN > 45 && HOUSE_DOOR_OPEN < -70, "the doors open wide enough to pass");
void TRANSITION_DATA; void spotsFor;

// ── skip, the loading screen under a clip, the setting ──
const src = (f: string) => fs.readFileSync(path.join(root, f), "utf8");
const clip = src("components/star/TransitionClip.tsx");
check(/data-transition-skip onClick=\{\(\) => finish\(true\)\}/.test(clip) && !/state === "playing" &&[^\n]*data-transition-skip/.test(clip), "Skip is there from the first frame (also while it builds)");
check(/useEffect\(\(\) => transitionUp\(\), \[\]\)/.test(clip), "a clip says it is up from its first frame (the loading screen waits under it)");
check(/placeStillLoading\(\)/.test(clip), "the clip hands over only once the place under it is ready");
check(/ownRenderer: true/.test(clip) && /youWear: wearFor/.test(clip) && /camera: "old"/.test(clip), "its own renderer, you by the places' wearer, the script's own shots");
const { transitionsOn } = await import("../../lib/star/transitions/flag");
check(transitionsOn(false) === false && transitionsOn(true) === true, "off in the career, on on the test page (no window: the defaults)");
check(/useTransitionUp\(\)/.test(src("components/star/loading/LoadingCurtain.tsx")), "the loading screen stays down under a clip");

if (problems.length) {
  console.error(`transitions: ${problems.length} problem(s)\n  ` + problems.slice(0, 40).join("\n  "));
  process.exit(1);
}
console.log("transitions: ok\n  " + report.join("\n  "));
