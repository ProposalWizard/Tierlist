/**
 * HOW THE CAR FEELS (driving 1a, 30 Dec 2026; docs/plans/CITY_BUILD.md; lib/star/drive3d/{freeCar,thumb,driveCam}.ts).
 *  1. every car is quick: 0 to 30 mph, a corner with the thumb held over, stopping; and no two cars drive the same;
 *  2. kerbs: a slant or head-on, the car turns along it, never stops, never wobbles, even with the thumb held into it;
 *  3. a shaky thumb drives a straight line, in the quickest car too, and holds a corner without a twitch;
 *  4. the thumb: a slide that drifts down is not the brake, the ring follows, the other way is instant;
 *  5. the camera: the car is a quarter to a third of an upright phone's width, the road ahead is in the picture, it never
 *     whips round, the car never leaves the picture, and it never sits in a house;
 *  6. a real town with a careless driver: never off the road, never stuck.
 *
 * Run: npx tsx tests/star/driveFeel.mts
 */
import { readFileSync, readdirSync } from "node:fs";
import { routeForTown, at } from "../../lib/star/drive3d/route";
import { buildRoadNet } from "../../lib/star/drive3d/freeRoads";
import { startFreeCar, stepFreeCar, HANDLING, type FreeCar } from "../../lib/star/drive3d/freeCar";
import { DRIVE_CAR_IDS, DRIVE_CARS } from "../../lib/star/drive3d/cars";
import { moveThumb, thumbInput, type Thumb } from "../../lib/star/drive3d/thumb";
import { camView, carShare, startChase, stepChase, CHASE } from "../../lib/star/drive3d/driveCam";
import { AREA_TYPES } from "../../lib/star/neighbourhood/areaTypes";
import { worldMapFor, layoutWorld, REACH, ZONES } from "../../lib/star/neighbourhood/worldMap";
import { buildWalkGround, layoutSolids } from "../../lib/star/drive3d/walkGround";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); else console.log(`  ✓ ${what}`); };
const D = 1 / 60, MPH = 2.237, DEG = 180 / Math.PI;
type Clamp = ReturnType<typeof buildRoadNet>["clamp"];
const open = { clamp: ((x, z) => ({ x, z, hit: false, nx: 0, nz: 0, tx: 0, tz: 0 })) as Clamp };
/** A straight 7 m road along z. */
const road = { clamp: ((x, z, m = 0.95) => { const r = 3.5 - m; return Math.abs(x) <= r ? { x, z, hit: false, nx: 0, nz: 0, tx: 0, tz: 1 } : { x: Math.sign(x) * r, z, hit: true, nx: -Math.sign(x), nz: 0, tx: 0, tz: 1 }; }) as Clamp };
let seed = 42; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

console.log("\nTHE CARS");
const rows: string[] = [];
for (const id of DRIVE_CAR_IDS) {
  const H = HANDLING[id];
  const go = (c: FreeCar, g: number, t: number) => stepFreeCar(c, { go: g, turn: t }, open, D, H);
  let c = startFreeCar(0, 0, 0), t = 0;
  while (c.v < 13.41 && t < 9) { go(c, 1, 0); t += D; }
  const zip = t, z0 = c.z;
  while (c.v > 0.05) go(c, -1, 0);
  const stop = c.z - z0;
  c = startFreeCar(0, 0, 0); c.v = 15; t = 0; let slip = 0, slow = 99;
  while (c.yaw < Math.PI / 2 && t < 9) { go(c, 1, 1); t += D; slip = Math.max(slip, Math.abs(Math.atan2(c.side, c.v))); slow = Math.min(slow, c.v); }
  rows.push([zip, stop, t, slip].map((n) => n.toFixed(2)).join("|"));
  check(zip < 2.6 && stop < 10 && t < 1.8 && c.z < 18 && slow > 8, `1. ${id}: 0 to 30 in ${zip.toFixed(1)} s, stops from 30 in ${stop.toFixed(0)} m, a corner in ${t.toFixed(1)} s and ${c.z.toFixed(0)} m coming out at ${(c.v * MPH).toFixed(0)} mph, tail out ${(slip * DEG).toFixed(0)} degrees`);
}
check(new Set(rows).size === DRIVE_CAR_IDS.length, "1. no two cars drive the same");
{ // the nose first, then the way it travels
  const c = startFreeCar(0, 0, 0); c.v = 13;
  let nose = 0, path = 0; for (let i = 1; i <= 60; i++) { const x = c.x, z = c.z; stepFreeCar(c, { go: 1, turn: 1 }, open, D); if (!nose && c.yaw > 0.25) nose = i; if (!path && Math.atan2(c.x - x, c.z - z) > 0.25) path = i; }
  check(nose > 0 && path > nose + 2, `1. the nose turns first and the car follows (${((path - nose) * 1000 / 60).toFixed(0)} ms later)`);
}

console.log("\nKERBS");
for (const id of ["hatch", "suv", "super"] as const) for (const [deg, held] of [[12, 0], [35, 1], [85, 0], [60, 1]]) {
  const c = startFreeCar(held ? 1.7 : -1, 0, deg / DEG); c.v = 13;
  let slow = 99, flips = 0, dir = 0, touched = false, back = 0;
  for (let i = 0; i < 240; i++) {
    const y = c.yaw; stepFreeCar(c, { go: 1, turn: held }, road, D, HANDLING[id]);
    if (c.kerb > 0) touched = true;
    slow = Math.min(slow, c.v); if (c.v < 9) back = 0; else if (!back) back = (i + 1) / 60;
    const d = c.yaw - y; if (Math.abs(d) > 4e-3) { if (dir && Math.sign(d) !== dir) flips++; dir = Math.sign(d); }
  }
  check(slow > 3 && flips <= 2 && back > 0 && Math.abs(c.yaw) < 0.12, `2. ${id} at ${deg} degrees${held ? ", thumb held into it" : ""}: slowest ${(slow * MPH).toFixed(0)} mph, 20 mph or more from ${back.toFixed(1)} s, ends along the kerb (${(c.yaw * DEG).toFixed(0)} degrees), ${flips} change of mind`);
}

console.log("\nA SHAKY THUMB");
for (const id of ["hatch", "super"] as const) {
  // a phone held in a moving hand: up to 5 px of shake, new 20 times a second, and a slow drift of up to 5 px
  const c = startFreeCar(1.75, 0, 0), H = HANDLING[id];
  let t: Thumb = { x0: 200, y0: 640, x: 200, y: 640 }, sx = 0, sy = 0, worst = 0, off = 0, brakes = 0, kerb = 0;
  for (let i = 0; i < 60 * 12; i++) {
    if (i % 3 === 0) { sx = (rnd() - 0.5) * 10 + Math.sin(i / 90) * 5; sy = (rnd() - 0.5) * 10; }
    t = moveThumb(t, 200 + sx, 640 + sy); const inp = thumbInput(t);
    if (inp.go < 0) brakes++;
    stepFreeCar(c, inp, road, D, H);
    worst = Math.max(worst, Math.abs(c.yawRate)); off = Math.max(off, Math.abs(c.yaw)); if (c.kerb) kerb++;
  }
  check(off * DEG < 3 && brakes === 0 && kerb === 0, `3. ${id} at ${(c.v * MPH).toFixed(0)} mph: never more than ${(off * DEG).toFixed(1)} degrees off straight, quickest twitch ${(worst * DEG).toFixed(0)} degrees a second, never brakes, never touches the kerb`);
  // in a corner: the same shake on a half-lock hold
  const c2 = startFreeCar(0, 0, 0); c2.v = 12; let t2: Thumb = { x0: 200, y0: 640, x: 200, y: 640 }; const rates: number[] = [];
  for (let i = 0; i < 150; i++) { if (i % 3 === 0) { sx = (rnd() - 0.5) * 8; sy = (rnd() - 0.5) * 8; } t2 = moveThumb(t2, 170 + sx, 645 + sy); stepFreeCar(c2, thumbInput(t2), open, D, H); if (i > 60) rates.push(c2.yawRate); }
  const mean = rates.reduce((a, b) => a + b, 0) / rates.length, dev = Math.max(...rates.map((r) => Math.abs(r - mean)));
  check(mean > 0.3 && dev < mean * 0.45, `3. ${id} in a bend with a shaky thumb: turns ${(mean * DEG).toFixed(0)} degrees a second, never more than ${(dev * DEG).toFixed(0)} off that`);
}

console.log("\nTHE THUMB");
{
  let t: Thumb = { x0: 200, y0: 600, x: 200, y: 600 };
  check(thumbInput(t).go === 1 && thumbInput(t).turn === 0, "4. a finger down is go, straight on");
  for (let i = 0; i <= 40; i++) t = moveThumb(t, 200 + i * 2, 600 + i * 0.9);
  check(thumbInput(t).go === 1 && thumbInput(t).turn === -1, "4. a slide to the right that sinks 36 px is full right and still go");
  let px = 0; const x1 = t.x; while (thumbInput(t).turn <= 0 && px < 200) { px++; t = moveThumb(t, x1 - px, t.y); }
  check(px <= 62, `4. from full right the other way starts after ${px} px`);
  t = { x0: 200, y0: 600, x: 200, y: 600 }; t = moveThumb(t, 204, 634);
  check(thumbInput(t).go < 0, "4. pulled straight down is the brake");
  for (let y = 634; y < 760; y += 6) t = moveThumb(t, 204, y);
  px = 0; const y1 = t.y; while (thumbInput(t).go < 0 && px < 200) { px++; t = moveThumb(t, 204, y1 - px); }
  check(px <= 46, `4. and it goes again after ${px} px back up`);
}

console.log("\nTHE CAMERA");
for (const [w, h, lo, hi] of [[390, 844, 0.24, 0.34], [360, 640, 0.2, 0.34], [844, 390, 0.08, 0.2]]) for (const k of [0, 1]) {
  const v = camView(w / h, k), share = carShare(v, w / h, 1.8, DRIVE_CARS.hatch.length);
  check(share > lo && share < hi, `5. ${w}x${h} ${k ? "at top speed" : "standing"}: the car is ${(share * 100).toFixed(0)}% of the width`);
  const horizon = 0.5 - Math.tan(v.pitch) / Math.tan((v.fov * Math.PI) / 360) / 2;
  check(horizon > 0.18 && horizon < 0.4, `5. ${w}x${h}: the road ahead ends ${(horizon * 100).toFixed(0)}% down the screen`);
}
{
  const c = startFreeCar(0, 0, 0), cam = startChase(0); let rate = 0, jerk = 0, y0 = 0, r0 = 0, side = 0, into = 0;
  for (let i = 0; i < 60 * 9; i++) {
    const turn = i < 90 ? 0 : i < 170 ? 1 : i < 200 ? 0 : i < 260 ? -1 : i < 330 ? 0 : Math.sin(i / 14) > 0 ? 1 : -1;
    stepFreeCar(c, { go: 1, turn }, open, D);
    const q = stepChase(cam, { ...c, k: c.v / HANDLING.hatch.top }, camView(390 / 844, c.v / HANDLING.hatch.top), D);
    const r = Math.atan2(Math.sin(q.yaw - y0), Math.cos(q.yaw - y0)) / D; y0 = q.yaw;
    if (i > 1) { rate = Math.max(rate, Math.abs(r)); jerk = Math.max(jerk, Math.abs(r - r0)); } r0 = r;
    const a = Math.atan2(c.x - q.x, c.z - q.z) - q.yaw; side = Math.max(side, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))));
    if (i === 160) into = Math.atan2(Math.sin(q.yaw - c.yaw), Math.cos(q.yaw - c.yaw));
  }
  const half = Math.atan(Math.tan((camView(390 / 844, 0.4).fov * Math.PI) / 360) * 390 / 844);
  check(rate < CHASE.maxTurn + 0.75, `5. thrown left and right: the view never turns faster than ${(rate * DEG).toFixed(0)} degrees a second`);
  check(jerk < 0.5, `5. and never jumps (${(jerk * DEG).toFixed(0)} degrees a second between two pictures)`);
  check(side < half * 0.62, `5. the car stays in the picture (${(100 * side / half).toFixed(0)}% of the way to the edge at worst)`);
  check(into > 0, `5. in a held corner it looks ${(into * DEG).toFixed(0)} degrees further into it than the car points`);
}

console.log("\nA CARELESS DRIVER IN A REAL TOWN");
const DIR = "public/star/neighbourhood"; const chunks: any = {};
for (const f of readdirSync(DIR).filter((f) => f.endsWith(".json"))) { const c = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")); chunks[c.id] = c; }
for (const [area, town] of [["city-suburb", 412], ["lower-league-town", 77]] as const) {
  const R = routeForTown(town), A = AREA_TYPES[area];
  const map = worldMapFor(R, area, town, { home: (chunks[A.chunks.home]?.anchorLen ?? 3000) / 10, centre: (chunks[A.chunks.centre]?.anchorLen ?? 2000) / 10 }, chunks);
  const L = layoutWorld(map, chunks, R, { reach: REACH.medium });
  const net = buildRoadNet(R, ZONES.flatMap((z) => L.zones[z].roads));
  const b = net.bounds, tall = layoutSolids(ZONES.map((z) => ({ name: z, ...L.zones[z] })), null as any, "medium" as any).filter((s) => s.k === "poly");
  const g = buildWalkGround(tall, [b[0] - 60, b[1] - 60, b[2] + 60, b[3] + 60]);
  const p = at(R, 20), c = startFreeCar(p.x, p.z, p.h), cam = startChase(p.h);
  let off = 0, stuck = 0, worst = 0, inHouse = 0, far = 0, turn = 0, n = 0, wob = 0, dir = 0;
  for (let i = 0; i < 60 * 240; i++) {
    // changes his mind every second or so; a third of the time straight on
    if (i % 60 === 0) turn = rnd() < 0.35 ? 0 : (rnd() < 0.5 ? -1 : 1) * (0.3 + rnd() * 0.7);
    const y = c.yaw; stepFreeCar(c, { go: 1, turn }, net, D);
    const d = c.yaw - y; if (Math.abs(d) > 0.02) { if (dir && Math.sign(d) !== dir) wob++; dir = Math.sign(d); }
    if (net.clamp(c.x, c.z, 0.9).hit) off++;
    if (c.v < 2.5 && i > 60) stuck++; else stuck = 0; worst = Math.max(worst, stuck); far += c.v * D;
    const q = stepChase(cam, { ...c, k: c.v / 26 }, camView(390 / 844, c.v / 26), D, (x, z, r) => g.depth(x, z, r).d > 0);
    // (a few map houses stand right on a side street's kerb: with the wall under 2 m from your door there is nowhere to stand)
    if (g.depth(c.x, c.z, 0).d < -2 && g.depth(q.x, q.z, 0).d > 0) inHouse++; n++;
  }
  check(off === 0, `6. ${area}: 4 minutes and ${far.toFixed(0)} m of careless driving, never off the road`);
  check(worst < 90, `6. ${area}: never slower than 6 mph for more than 1.5 s (longest ${(worst / 60).toFixed(1)} s)`);
  check(wob < 260, `6. ${area}: ${wob} hard changes of direction in 4 minutes (he changes his mind 240 times)`);
  check(inHouse / n < 0.001, `6. ${area}: the camera was inside a house in ${inHouse} of ${n} pictures`);
}

if (problems.length) { console.error(`\n✗ ${problems.length} problem(s):\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("\ndrive feel: all good");
