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
 *  6. you are free: turning off into a side street works (the car ends up over 25 m from the drive's road);
 *  7. PLACES AS DATA (3 Dec 2026; placeDefs.ts): every definition in the registry gets a spot of the kind it asks
 *     for, on a road you can reach, never in another place's bay; a temporary place and one that has ended are
 *     flagged; the same map gives the same spots; and no two places' models stand on each other, nor on a house
 *     that the 3D map does not take away.
 *
 * Run: npx tsx tests/star/freeDrive.mts
 */
import { readFileSync, readdirSync } from "node:fs";
import { buildRoute, DRIVE_IN, at } from "../../lib/star/drive3d/route";
import { buildRoadNet, keepOn, leftLane } from "../../lib/star/drive3d/freeRoads";
import { startFreeCar, stepFreeCar, followInput } from "../../lib/star/drive3d/freeCar";
import { mapPlaces, bayAt, mapPlaceForWord, siteModels, modelUnit, BAY_APART, MAP_UNLOCKS, type MapPlace, type PlacedInput } from "../../lib/star/drive3d/mapPlaces";
import { PLACE_DEFS } from "../../lib/star/drive3d/placeDefs";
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
  // as the scene does it: the left lane, kept until the car leaves it
  const way = (was?: { pts: number[] } | null) => { const on = was && keepOn(was.pts, c.x, c.z); if (on) return { pts: on }; const w = net.path(c.x, c.z, to.x, to.z), l = w && leftLane(w.pts, w.half); return l && { pts: keepOn(l, c.x, c.z, 1e9) ?? l }; };
  let pth = way();
  let t = 0, off = 0, kerb = 0;
  while (pth && t < 240) {
    if (Math.round(t / STEP) % 60 === 0) pth = way(pth) ?? pth;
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
  { // England: the left lane, and round the roundabout with the island on your right, both ways
    for (const back of [false, true]) {
      const A = at(R, 20), B = at(R, 200), w = back ? net.path(B.x, B.z, A.x, A.z)! : net.path(A.x, A.z, B.x, B.z)!, l = leftLane(w.pts, w.half); let left = 0, n = 0, round = 0;
      for (let i = 0; i + 3 < l.length; i += 2) {
        const x = l[i], z = l[i + 1], ix = x - R.island.x, iz = z - R.island.z, dx = l[i + 2] - x, dz = l[i + 3] - z;
        if (Math.hypot(ix, iz) < R.island.ringOuter) { round += ix * dz - iz * dx; continue; }
        let q = R.pts[0]; for (const p of R.pts) if (Math.hypot(p.x - x, p.z - z) < Math.hypot(q.x - x, q.z - z)) q = p;
        const o = ((x - q.x) * Math.cos(q.h) - (z - q.z) * Math.sin(q.h)) * (back ? -1 : 1); n++; if (o > 0.9 && o < 2.6) left++;
      }
      check(left / n > 0.9 && round > 0, `2. the way ${back ? "home" : "there"} keeps left (${left} of ${n} points) and goes round the island the right way`);
    }
  }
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

  // 7. places as data
  const extra: PlacedInput[] = PLACE_DEFS.filter((d) => !d.always && !d.unlock).map((d) => ({ def: d.id }));
  extra.push({ def: "tv-studio", key: "m-test", name: "Pike Lane Studios", temp: { by: "Be there: Sunday", left: "1 week left" }, wanted: true, opens: { kind: "story" } });
  extra.push({ def: "hotel", key: "m-over", gone: true });
  extra.push({ def: { id: "own-warehouse", name: "A warehouse", icon: "studio", site: "edge" }, key: "m-own" });
  const opts = { shops, seed: 3, unlocked: MAP_UNLOCKS, extra, fresh: ["kart-track"] };
  const full = mapPlaces(R, net, opts);
  const want = 5 + MAP_UNLOCKS.length + extra.length;
  check(full.length === want, `7. every place in the registry has a spot (${full.length} of ${want})`);
  check(full.every((p) => p.id === "home" || !!net.path(home.x, home.z, p.x, p.z)), "7. every one is on a road you can reach from your house");
  let near = Infinity; for (const a of full) for (const b of full) if (a !== b) near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z));
  check(near >= BAY_APART - 0.5, `7. no two bays are nearer than ${BAY_APART} m (nearest ${near.toFixed(0)} m)`);
  const t = full.find((p) => p.id === "m-test"), g = full.find((p) => p.id === "m-over");
  check(!!t?.temp && t.wanted === true && t.built && t.name === "Pike Lane Studios", "7. a temporary place carries its deadline and its own name, and you can get out there");
  check(g?.gone === true && bayAt(full, g.x, g.z, 0)?.id !== "m-over", "7. a place that has ended is flagged and has no bay to stop in");
  check(full.find((p) => p.id === "kart-track")?.fresh === true && full.filter((p) => p.fresh).length === 1, "7. only the new place is flagged new");
  check(JSON.stringify(mapPlaces(R, net, opts)) === JSON.stringify(full), "7. the same map gives the same spots");
  const bldg = ZONES.flatMap((z) => L.zones[z].bldg).filter((b) => b.ring.length >= 6);
  const covered = siteModels(full, { bounds: net.bounds, lines: net.lines, bldg });
  const U = modelUnit(net.bounds);
  let closest = Infinity; for (const a of full) for (const b of full) if (a !== b) closest = Math.min(closest, Math.hypot(a.mx! - b.mx!, a.mz! - b.mz!));
  check(full.every((p) => Number.isFinite(p.mx) && Number.isFinite(p.mz)), "7. every place has a spot for its model");
  check(closest >= U * 0.8, `7. no model stands in another's (nearest two are ${(closest / U).toFixed(2)} model widths apart)`);
  const cov = Object.values(covered).reduce((a, b) => a + b, 0);
  console.log(`  ${cov} ordinary houses stand under the ${full.length - 5} added models (the 3D map takes them off the board)`);
}
console.log("\nWORDS");
check(mapPlaceForWord("compound:canteen") === "compound" && mapPlaceForWord("home:sofa") === "home" && mapPlaceForWord("town:cage-pitch") === "cage-pitch" && mapPlaceForWord("stadium:tunnel") === "stadium" && mapPlaceForWord("driving") === null, "a story beat's place word finds its place on the map");

if (problems.length) { console.error(`\n✗ ${problems.length} problem(s):\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("\nfree drive: all good");
