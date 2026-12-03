/**
 * FREE DRIVING AND THE MAP (3 Dec 2026; lib/star/drive3d/freeRoads.ts, freeCar.ts, mapPlaces.ts).
 *  1. the street network: for every built area type, the drive's own road plus the map's streets is one
 *     network with real side streets you can reach, and no footpath is in it;
 *  2. the kerb: a spot on the road stays where it is, a spot off it is moved back onto the road;
 *  3. the places: your house, the training ground, the high street, the casino and the stadium each have a
 *     bay on a road, and there is a way by road from your house to every one of them;
 *  4. a story's places appear only when the career has them, each on a road you can reach;
 *  5. really driving: a car that follows the route line from your house reaches the training ground's bay and
 *     stops in it, never leaving the road; and from there to the high street, the casino and home again;
 *  6. you are free: turning off into a side street works (the car ends up over 25 m from the drive's road).
 *
 * Run: npx tsx tests/star/freeDrive.mts
 */
import { readFileSync, readdirSync } from "node:fs";
import { buildRoute, DRIVE_IN, at } from "../../lib/star/drive3d/route";
import { buildRoadNet } from "../../lib/star/drive3d/freeRoads";
import { startFreeCar, stepFreeCar, followInput } from "../../lib/star/drive3d/freeCar";
import { mapPlaces, bayAt, mapPlaceForWord, MAP_UNLOCKS, type MapPlace } from "../../lib/star/drive3d/mapPlaces";
import { AREA_TYPES, BUILT_AREA_TYPES } from "../../lib/star/neighbourhood/areaTypes";
import { worldMapFor, layoutWorld, REACH, ZONES } from "../../lib/star/neighbourhood/worldMap";
import type { ChunkFile } from "../../lib/star/neighbourhood/chunk";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); else console.log(`  ✓ ${what}`); };
const DIR = "public/star/neighbourhood";
const chunks: Record<string, ChunkFile> = {};
for (const f of readdirSync(DIR).filter((f) => f.endsWith(".json"))) { const c = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")); chunks[c.id] = c; }
const R = buildRoute(DRIVE_IN);
const STEP = 1 / 60;

function drive(net: ReturnType<typeof buildRoadNet>, from: { x: number; z: number; yaw: number }, to: MapPlace, places: MapPlace[]) {
  const c = startFreeCar(from.x, from.z, from.yaw);
  let pth = net.path(c.x, c.z, to.x, to.z);
  let t = 0, off = 0, kerb = 0;
  while (pth && t < 240) {
    if (Math.round(t / STEP) % 60 === 0) pth = net.path(c.x, c.z, to.x, to.z) ?? pth;
    const line = pth.pts.concat([to.x, to.z]);
    const inp = followInput(c, line);
    stepFreeCar(c, inp, net, STEP);
    if (net.clamp(c.x, c.z, 0.9).hit) off++;
    if (c.kerb > 0) kerb++;
    t += STEP;
    if (bayAt(places, c.x, c.z, c.v)?.id === to.id) break;
  }
  return { c, t, off, kerb, there: bayAt(places, c.x, c.z, c.v)?.id === to.id };
}

for (const area of BUILT_AREA_TYPES) {
  console.log(`\nAREA ${area}`);
  const A = AREA_TYPES[area];
  const map = worldMapFor(R, area, 3, { home: (chunks[A.chunks.home]?.anchorLen ?? 3000) / 10, centre: (chunks[A.chunks.centre]?.anchorLen ?? 2000) / 10 }, chunks);
  const L = layoutWorld(map, chunks, R, { reach: REACH.medium });
  const roads = ZONES.flatMap((z) => L.zones[z].roads);
  const net = buildRoadNet(R, roads);
  const side = net.lines.filter((l) => !l.main);
  let reach = 0; for (let n = 0; n < net.nodeCount; n++) if (net.reachable(n)) reach++;
  const km = net.lines.reduce((a, l) => { let d = 0; for (let i = 0; i + 3 < l.pts.length; i += 2) d += Math.hypot(l.pts[i + 2] - l.pts[i], l.pts[i + 3] - l.pts[i + 1]); return a + d; }, 0) / 1000;
  console.log(`  ${net.lines.length} roads, ${km.toFixed(1)} km, ${net.nodeCount} points, ${(100 * reach / net.nodeCount).toFixed(0)}% reachable from your street, ${net.deadEnds().length} dead ends`);
  check(side.length >= 10 && reach / net.nodeCount > 0.5, "1. side streets are in the network and most of it can be reached");
  check(!net.lines.some((l) => l.kind === "path"), "1. no footpath is drivable");
  const mid = at(R, 40);
  check(!net.clamp(mid.x, mid.z).hit, "2. the middle of your street is road");
  const offR = net.clamp(mid.x + 30, mid.z);
  check(offR.hit && !net.clamp(offR.x, offR.z, 0.9).hit, "2. a spot off the road is moved back onto it");

  const shops = L.map.places.filter((p) => p.id === "shop" || p.id === "barber");
  const base = mapPlaces(R, net, { shops, seed: 3 });
  check(["home", "compound", "highstreet", "casino", "stadium"].every((id) => base.some((p) => p.id === id)) && base.length === 5, "3. the five places that are always there, and no story place without its unlock");
  const home = base.find((p) => p.id === "home")!;
  for (const p of base) if (p.id !== "home") { const w = net.path(home.x, home.z, p.x, p.z); check(!!w && w.length > 20, `3. a way by road from your house to ${p.name} (${w ? w.length.toFixed(0) : "?"} m)`); }
  const all = mapPlaces(R, net, { shops, seed: 3, unlocked: MAP_UNLOCKS, wanted: "cage-pitch" });
  check(MAP_UNLOCKS.every((id) => all.some((p) => p.id === id && p.unlocked)), "4. every story place appears once the career has it");
  check(all.filter((p) => p.unlocked).every((p) => !!net.path(home.x, home.z, p.x, p.z)), "4. each story place is on a road you can reach");
  check(all.find((p) => p.id === "cage-pitch")?.wanted === true, "4. the place a story wants you at is flagged");
  check(new Set(all.map((p) => `${p.x.toFixed(0)},${p.z.toFixed(0)}`)).size === all.length, "4. no two places share a spot");

  // 5. really driving
  let pose = { x: home.x, z: home.z, yaw: home.h };
  for (const id of ["compound", "highstreet", "casino", "home"] as const) {
    const to = base.find((p) => p.id === id)!;
    const r = drive(net, pose, to, base);
    check(r.there && r.off === 0, `5. drove to ${to.name} and stopped in its bay (${r.t.toFixed(0)} s, off the road ${r.off} steps, touching a kerb ${(r.kerb * STEP).toFixed(1)} s)`);
    pose = { x: r.c.x, z: r.c.z, yaw: r.c.yaw };
  }
  // 6. off down a side street
  const ends = net.deadEnds().sort((a, b) => b.far - a.far);
  if (ends.length) {
    const e = ends[0];
    const fake: MapPlace = { ...home, id: "the-rec", x: e.x, z: e.z };
    const r = drive(net, { x: home.x, z: home.z, yaw: home.h }, fake, [fake]);
    check(r.there && e.far > 25, `6. turned off the drive's road and reached a dead end ${e.far.toFixed(0)} m from it (${r.t.toFixed(0)} s)`);
  } else check(false, "6. there is a dead end to drive to");
}
console.log("\nWORDS");
check(mapPlaceForWord("compound:canteen") === "compound" && mapPlaceForWord("home:sofa") === "home" && mapPlaceForWord("town:cage-pitch") === "cage-pitch" && mapPlaceForWord("stadium:tunnel") === "stadium" && mapPlaceForWord("driving") === null, "a story beat's place word finds its place on the map");

if (problems.length) { console.error(`\n✗ ${problems.length} problem(s):\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("\nfree drive: all good");
