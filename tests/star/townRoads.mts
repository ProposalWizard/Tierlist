/**
 * TOWNS v2: EVERY TOWN ITS OWN ROADS (3 Dec 2026; lib/star/drive3d/route.ts townPieces, docs/plans/FREE_DRIVE_AND_MAP.md §11).
 *  1. three clubs give three different main roads and three different street networks (not the same road
 *     with new side streets);
 *  2. each is one network: your house reaches the training ground, the high street, the casino and the stadium;
 *  3. each is drivable: a car that follows the route line from your house stops in every bay, never off the road;
 *  4. every one of the 997 seeds keeps its main road inside the fog's grid, and has the roundabout's two other roads;
 *  5. the same seed gives the same road; no seed is the old fixed road (DRIVE_IN);
 *  6. the stadium and casino, and the high street's side, are seeded too (not always the same side).
 *
 * Run: npx tsx tests/star/townRoads.mts
 */
import { readFileSync, readdirSync } from "node:fs";
import { routeForTown, townPieces, buildRoute, DRIVE_IN, TOWN_BOX, at } from "../../lib/star/drive3d/route";
import { buildRoadNet } from "../../lib/star/drive3d/freeRoads";
import { startFreeCar, stepFreeCar, followInput } from "../../lib/star/drive3d/freeCar";
import { mapPlaces, bayAt, type MapPlace } from "../../lib/star/drive3d/mapPlaces";
import { AREA_TYPES } from "../../lib/star/neighbourhood/areaTypes";
import { worldMapFor, layoutWorld, REACH, ZONES } from "../../lib/star/neighbourhood/worldMap";
import { mapForCareer } from "../../lib/star/neighbourhood/forCareer";
import { FOG_X0, FOG_Z0, FOG_CELL, FOG_COLS, FOG_ROWS, cellOf } from "../../lib/star/towns/fog";
import type { ChunkFile } from "../../lib/star/neighbourhood/chunk";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); else console.log(`  ✓ ${what}`); };
const DIR = "public/star/neighbourhood";
const chunks: Record<string, ChunkFile> = {};
for (const f of readdirSync(DIR).filter((f) => f.endsWith(".json"))) { const c = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")); chunks[c.id] = c; }
const STEP = 1 / 60;

function drive(net: ReturnType<typeof buildRoadNet>, from: { x: number; z: number; yaw: number }, to: MapPlace, places: MapPlace[]) {
  const c = startFreeCar(from.x, from.z, from.yaw);
  let pth = net.path(c.x, c.z, to.x, to.z);
  let t = 0, off = 0;
  while (pth && t < 240) {
    if (Math.round(t / STEP) % 60 === 0) pth = net.path(c.x, c.z, to.x, to.z) ?? pth;
    stepFreeCar(c, followInput(c, pth.pts.concat([to.x, to.z])), net, STEP);
    if (net.clamp(c.x, c.z, 0.9).hit) off++;
    t += STEP;
    if (bayAt(places, c.x, c.z, c.v)?.id === to.id) break;
  }
  return { c, t, off, there: bayAt(places, c.x, c.z, c.v)?.id === to.id };
}

const CLUBS = ["Crystal Palace", "Doncaster Rovers", "Middlesbrough"];
const sigs: string[] = [], nets: string[] = [];
for (const club of CLUBS) {
  const m = mapForCareer({ player: { club } });
  const R = routeForTown(m.seed);
  console.log(`\n${club}: seed ${m.seed}, ${m.area}, main road ${R.length.toFixed(0)} m, leaves the roundabout ${Math.abs(R.arms[1]) < 0.1 ? "right" : "straight over"}`);
  const A = AREA_TYPES[m.area];
  const map = worldMapFor(R, m.area, m.seed, { home: (chunks[A.chunks.home]?.anchorLen ?? 3000) / 10, centre: (chunks[A.chunks.centre]?.anchorLen ?? 2000) / 10 }, chunks);
  const L = layoutWorld(map, chunks, R, { reach: REACH.medium });
  const net = buildRoadNet(R, ZONES.flatMap((z) => L.zones[z].roads));
  const end = R.pts[R.pts.length - 1];
  sigs.push(`${R.length.toFixed(0)}|${end.x.toFixed(0)},${end.z.toFixed(0)}|${R.arms.map((a) => a.toFixed(2)).join(",")}`);
  nets.push(`${net.nodeCount}|${net.bounds.map((b) => b.toFixed(0)).join(",")}`);
  let reach = 0; for (let n = 0; n < net.nodeCount; n++) if (net.reachable(n)) reach++;
  console.log(`  ${net.lines.length} roads, ${net.nodeCount} points, ${(100 * reach / net.nodeCount).toFixed(0)}% reachable from your street`);
  check(reach / net.nodeCount > 0.5, `2. ${club}: most of the network is joined to your street`);
  // the fog keeps 16 m squares in one fixed box: a street outside it could never be seen
  let inBox = 0, all = 0;
  for (const l of net.lines) for (let i = 0; i + 3 < l.pts.length; i += 2) { const d = Math.hypot(l.pts[i + 2] - l.pts[i], l.pts[i + 3] - l.pts[i + 1]); all += d; if (cellOf((l.pts[i] + l.pts[i + 2]) / 2, (l.pts[i + 1] + l.pts[i + 3]) / 2) >= 0) inBox += d; }
  check(inBox / all > 0.97, `4. ${club}: ${(100 * inBox / all).toFixed(1)}% of the streets lie in the fog's grid`);
  const places = mapPlaces(R, net, { shops: L.map.places.filter((p) => p.id === "shop" || p.id === "barber"), seed: m.seed });
  const home = places.find((p) => p.id === "home")!;
  for (const p of places) if (p.id !== "home") { const w = net.path(home.x, home.z, p.x, p.z); check(!!w && w.length > 20, `2. ${club}: a way by road from your house to ${p.name} (${w ? w.length.toFixed(0) : "?"} m)`); }
  let pose = { x: home.x, z: home.z, yaw: home.h };
  for (const id of ["compound", "highstreet", "casino", "home", "stadium"]) {
    const to = places.find((p) => p.id === id)!;
    // the stadium: a fresh start from your front door, the way a drive starts (the test's follower cannot
    // three-point-turn at the very end of your street)
    if (id === "stadium") pose = { x: home.x, z: home.z, yaw: home.h };
    const r = drive(net, pose, to, places);
    check(r.there && r.off === 0, `3. ${club}: drove to ${to.name} and stopped in its bay (${r.t.toFixed(0)} s, off the road ${r.off} steps)`);
    pose = { x: r.c.x, z: r.c.z, yaw: r.c.yaw };
  }
  const mid = at(R, 40);
  check(!net.clamp(mid.x, mid.z).hit, `3. ${club}: the middle of your street is road`);
}
console.log("\nALL THREE");
check(new Set(sigs).size === 3, `1. three different main roads (${sigs.join("  /  ")})`);
check(new Set(nets).size === 3, `1. three different street networks (${nets.join("  /  ")})`);

console.log("\nEVERY SEED");
const fx1 = FOG_X0 + FOG_COLS * FOG_CELL, fz1 = FOG_Z0 + FOG_ROWS * FOG_CELL;
let inside = 0, twoArms = 0, right = 0, hsRight = 0, swapped = 0, fixed = 0;
const fixedLen = buildRoute(DRIVE_IN).pts.length;
for (let s = 1; s <= 997; s++) {
  const R = routeForTown(s);
  if (R.pts.every((p) => p.x > FOG_X0 + 60 && p.x < fx1 - 60 && p.z > FOG_Z0 + 60 && p.z < fz1 - 60) && Math.abs((R.pts[0].x + R.pts[R.pts.length - 1].x) / 2 - TOWN_BOX.cx) < TOWN_BOX.w) inside++;
  if (R.arms.length === 2) twoArms++;
  if (Math.abs(R.arms[1]) < 0.1) right++;
  if (R.pts.length === fixedLen) fixed++;
  const net = buildRoadNet(R);
  const P = mapPlaces(R, net, { seed: s });
  const hs = P.find((p) => p.id === "highstreet")!, st = P.find((p) => p.id === "stadium")!;
  if (Math.abs(Math.atan2(Math.sin(hs.h - at(R, R.pts.find((p) => p.kind === "link")!.s).h), Math.cos(hs.h - at(R, R.pts.find((p) => p.kind === "link")!.s).h))) > 2) hsRight++;
  const d0 = R.arms[0];
  const ang = Math.atan2(st.x - R.island.x, st.z - R.island.z);
  if (Math.abs(Math.atan2(Math.sin(ang - d0), Math.cos(ang - d0))) > 0.5) swapped++;
}
console.log(`  ${right} of 997 leave the roundabout to the right; ${hsRight} have the shops on the right; ${swapped} have the stadium on the other road; ${fixed} fall back to the old road`);
check(inside === 997, `4. every seed's main road is inside the fog's grid (${inside} of 997)`);
check(twoArms === 997, `4. every seed's roundabout has two other roads (${twoArms} of 997)`);
check(right > 200 && right < 800 && hsRight > 200 && hsRight < 800 && swapped > 200 && swapped < 800, "6. the way out of the roundabout, the shops' side and the stadium's road all vary");
check(fixed < 30, `5. only a few seeds fall back to the old road (${fixed})`);
check(JSON.stringify(townPieces(412)) === JSON.stringify(townPieces(412)) && JSON.stringify(routeForTown(412).pts) === JSON.stringify(routeForTown(412).pts), "5. the same seed gives the same road");
check(townPieces(undefined) === DRIVE_IN && routeForTown().town === undefined, "5. no seed: the old fixed road");

if (problems.length) { console.error(`\n✗ ${problems.length} problem(s):\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("\ntown roads: all good");
