// The whole town in your street's look (lib/star/drive3d/townPlan.ts, town.ts): in every sort of town the houses stand
// along the streets, never in a road, a bay or each other, the pavements stop where a road crosses, and what is drawn
// at once stays light however big the town is.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import * as THREE from "three";
import { offsetAt, ROAD_HALF, routeForTown } from "../../lib/star/drive3d/route";
import { buildRoadNet } from "../../lib/star/drive3d/freeRoads";
import { mapPlaces } from "../../lib/star/drive3d/mapPlaces";
import { lined, roadSkin } from "../../lib/star/drive3d/roadSkin";
import { HOUSE_OFF, HALF_DEEP, SHOPS } from "../../lib/star/drive3d/street";
import { frontages, inBox, offLine, overlap, planTown, townPaves, type Box2 } from "../../lib/star/drive3d/townPlan";
import { buildTown } from "../../lib/star/drive3d/town";
import { AREA_TYPES } from "../../lib/star/neighbourhood/areaTypes";
import { layoutWorld, REACH, worldMapFor } from "../../lib/star/neighbourhood/worldMap";
import type { ChunkFile } from "../../lib/star/neighbourhood/chunk";

const DIR = "public/star/neighbourhood", chunks: Record<string, ChunkFile> = {};
for (const f of readdirSync(DIR).filter((f) => f.endsWith(".json"))) { const c = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")); chunks[c.id] = c; }
const ZONES = ["home", "centre", "country"] as const;
let worst = 0, fewest = 99;
for (const A of Object.values(AREA_TYPES)) for (const seed of [undefined, 3, 41, 507]) {
  const name = `${A.id} ${seed ?? "standard"}`, R = routeForTown(seed), map = worldMapFor(R, A.id, seed ?? 1, { home: (chunks[A.chunks.home]?.anchorLen ?? 3000) / 10, centre: (chunks[A.chunks.centre]?.anchorLen ?? 2000) / 10 }, chunks);
  const L = layoutWorld(map, chunks, R, { reach: REACH.medium, maxTrees: 110, maxBldg: 200 }), all = ZONES.flatMap((z) => L.zones[z].roads), skin = roadSkin(R, all), net = buildRoadNet(R, all), places = mapPlaces(R, net, { shops: map.places.filter((p) => p.id === "shop" || p.id === "barber"), seed: seed ?? 1 });
  const roads = frontages(R, ZONES.map((zone) => ({ zone, roads: L.zones[zone].roads })), (s) => L.zoneAt(s), skin.behind, skin.runs);
  const taken: Box2[] = []; for (let s = 6; s < 95; s += 12.5) for (const side of [1, -1]) { const q = offsetAt(R, s, side * HOUSE_OFF); taken.push({ x: q.x, z: q.z, ry: q.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2), hx: 6.2, hz: HALF_DEEP + 3.6 }); }
  const bldg = ZONES.flatMap((zone) => L.zones[zone].bldg.map((b) => ({ zone, b }))), plan = planTown({ R, roads, ways: all.filter((r) => !lined(r)).map((r) => ({ pts: r.pts, half: r.w / 2, foot: r.kind === "path" })), bldg, taken, clear: places.map((p) => [p.x, p.z, 4.6]) });
  // a town is still a town, and most of its houses stand on a street
  assert.ok(plan.lots.length > bldg.length * 0.45, `${name}: ${plan.lots.length} houses for the map's ${bldg.length}`);
  assert.ok(plan.lots.some((l) => l.shop), `${name}: no high street`);
  { // the high street: a real row on both sides
    const S = plan.lots.filter((l) => l.shop), n = [1, -1].map((side) => S.filter((l) => l.side === side).length); fewest = Math.min(fewest, ...n);
    assert.ok(Math.min(...n) >= 3 && S.length >= 8, `${name}: the high street has ${n.join(" and ")} shops`);
    for (const l of S) assert.ok(l.ends !== undefined, "a shop knows which of its end walls show");
  }
  const box = (l: { x: number; z: number; ry: number }): Box2 => ({ x: l.x, z: l.z, ry: l.ry, hx: 5, hz: HALF_DEEP });
  for (let i = 0; i < plan.lots.length; i++) {
    const l = plan.lots[i], b = box(l);
    for (let j = i + 1; j < plan.lots.length; j++) assert.ok(!overlap(b, box(plan.lots[j]), 0.1), `${name}: two houses in one place at ${l.x.toFixed()}, ${l.z.toFixed()}`);
    for (const t of taken) assert.ok(!overlap(b, t, 0.3), `${name}: a house on your street's plots`);
    for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
      const [x, z] = inBox(b, u * b.hx, v * b.hz);
      for (const f of roads) if (f.kind !== "ring") assert.ok(offLine(f.pts, x, z) > f.half + 0.2, `${name}: a house in the road at ${x.toFixed()}, ${z.toFixed()} (${f.kind})`);
      for (const p of R.pts) assert.ok(Math.hypot(p.x - x, p.z - z) > ROAD_HALF + 0.3, `${name}: a house in the drive's road`);
      for (const p of places) assert.ok(Math.hypot(p.x - x, p.z - z) > 4.4, `${name}: a house in the bay of ${p.id}`);
    }
  }
  // the pavements: never across a road, never under your wheels
  const bits = townPaves(R, roads); let bad = 0, n = 0;
  for (const b of bits) for (let i = 0; i < b.top * 9; i += 9) { const x = (b.pos[i] + b.pos[i + 3] + b.pos[i + 6]) / 3, z = (b.pos[i + 2] + b.pos[i + 5] + b.pos[i + 8]) / 3; n++; if (roads.some((f) => f.kind !== "ring" && offLine(f.pts, x, z) < f.half - 0.6)) bad++; }
  assert.ok(n > 200 && bad / n < 0.02, `${name}: ${bad} of ${n} pieces of pavement in a road`);
  worst = Math.max(worst, plan.lots.length);
  if (seed !== undefined || A.id !== "city-suburb") continue;
  // what it costs: the picture from the end of your street and from the high street
  for (const low of [false, true]) {
    (globalThis as any).document = { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_, k) => (k === "getImageData" ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "createRadialGradient" || k === "createLinearGradient" ? () => ({ addColorStop() {} }) : () => undefined), set: () => true }) }) };
    const t = buildTown(THREE, { R, turn: null, plan, roads, seed: 1, step: 2, low, aniso: 4, boarded: 0, toLet: 0.05, paveM: new THREE.MeshBasicMaterial(), flagMetres: 2, reach: low ? 76 : 93, tex: () => new THREE.Texture(), paths: [], lamps: [], mouth: () => false, verges: [] }), m = new THREE.MeshBasicMaterial();
    const meshes = t.finish({ built: m, paint: m, green: m, sign: () => m }); assert.ok(meshes.length <= 6, `${meshes.length} draws for the town`);
    { // on foot: every garden has a way in
      const { buildWalkGround } = await import("../../lib/star/drive3d/walkGround"); const g = buildWalkGround(t.solids, [-200, -80, 200, 420]); let ok = 0, n = 0;
      for (const l of plan.lots) if (l.garden) { const a = inBox(l, 0, HALF_DEEP + 6.6), from = g.nearestClear(a[0], a[1], 0.32, 3); if (!from) continue;
        for (let x = -5.5; x < 5.6; x += 1.1) for (const z of [0.9, 1.8]) { const b = inBox(l, x, HALF_DEEP + z); if (g.blocked(b[0], b[1], 0.42)) continue; n++; const p = g.path(from[0], from[1], b[0], b[1]); if (p && Math.hypot(p[p.length - 1][0] - b[0], p[p.length - 1][1] - b[1]) < 1) ok++; } }
      assert.ok(n > 1000 && ok / n > 0.99, `only ${ok} of ${n} spots in front gardens can be walked to`); console.log(`  he can walk to ${ok} of ${n} spots in front gardens`); }
    const cam = new THREE.PerspectiveCamera(62, 390 / 844, 0.1, 400); let most = 0;
    for (let i = 0; i < R.pts.length; i += 6) for (const back of [0, Math.PI]) { const p = R.pts[i]; cam.position.set(p.x, 3, p.z); cam.lookAt(p.x + Math.sin(p.h + back) * 20, 1, p.z + Math.cos(p.h + back) * 20); t.update(cam); most = Math.max(most, t.drawn()); }
    console.log(`${low ? "low" : "medium"}: the town's most in one picture ${most} triangles, ${meshes.length} draws`);
    assert.ok(most < (low ? 7000 : 13000), `${low ? "low" : "medium"} ${most}`); t.dispose();
  }
}
assert.ok(SHOPS.length >= 7);
console.log(`town look: ok (up to ${worst} houses, at least ${fewest} shops on each side of a high street)`);
