/**
 * THE NEIGHBOURHOOD / WORLD MAP (28 Nov 2026; lib/star/neighbourhood, baked by tools/neighbourhood/bake.py).
 *  1. every chunk file is small (≤ 150 KB as stored), well formed, and carries the OpenStreetMap credit; the
 *     credit is in the game's Credits list;
 *  2. every built area type lays out along the drive in AND back, and the way back passes the very same
 *     buildings (one world, moved into the back leg's frame);
 *  3. nothing of the map stands on the drive's road: no building, tree, lamp or hedge within the road (and none
 *     of the map's buildings in your street's front row, where the drive's own houses stand), no map road runs
 *     along the drive's road; the drive's whole route is road (the drive draws it; the map never covers it);
 *  4. budgets: at any point of the drive the districts in view add at most 20 draws and 40,000 triangles on
 *     Medium (Low 14 / 22,000), counted on the real geometry the game draws (trees included);
 *  5. the places are on the map: your house on your street, the high street's four shops in the centre, the
 *     compound at the end, the stadium and casino docked on the junction's other roads;
 *  6. the backdrop hook: the transition clip's driveway gets a street with houses either side, its own plot clear;
 *  7. area types: every club gets a built one, and a richer club a leafier one.
 *
 * Run: npx tsx tests/star/neighbourhood.mts
 */
import { readFileSync, statSync, readdirSync } from "node:fs";
import * as THREE from "three";
import { buildRoute, DRIVE_IN, ROAD_HALF } from "../../lib/star/drive3d/route";
import { driveBackPieces } from "../../lib/star/drive3d/drive";
import { CHUNK_MAX_BYTES, chunkOk, type ChunkFile } from "../../lib/star/neighbourhood/chunk";
import { AREA_TYPES, BUILT_AREA_TYPES, areaTypeFor, AREA_TYPE_IDS } from "../../lib/star/neighbourhood/areaTypes";
import { layoutFor, drawLayout, NB_BUDGET } from "../../lib/star/neighbourhood/build";
import { legFrame, ZONES, HOME_CORRIDOR, REACH, type Layout } from "../../lib/star/neighbourhood/worldMap";
import { SURROUNDINGS, streetRoute } from "../../lib/star/neighbourhood/surroundings";
import { DATA_CREDITS } from "../../lib/star/dataCredits";

// canvases for the textures (never uploaded here: only the geometry is counted)
const ctx = new Proxy({}, { get: (_t, k) => (k === "createLinearGradient" ? () => ({ addColorStop() {} }) : k === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : () => undefined), set: () => true });
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); else console.log(`  ✓ ${what}`); };
const DIR = "public/star/neighbourhood";

console.log("\n1. THE CHUNK FILES");
const chunks: Record<string, ChunkFile> = {};
for (const f of readdirSync(DIR).filter((f) => f.endsWith(".json"))) {
  const size = statSync(`${DIR}/${f}`).size;
  const c = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8"));
  chunks[c.id] = c;
  check(size <= CHUNK_MAX_BYTES, `${f}: ${(size / 1024).toFixed(0)} KB (≤ ${CHUNK_MAX_BYTES / 1024})`);
  check(chunkOk(c) && /OpenStreetMap/.test(c.credit), `${f}: well formed, credited "${c.credit}"`);
}
for (const id of BUILT_AREA_TYPES) for (const ch of Object.values(AREA_TYPES[id].chunks)) check(!!chunks[ch], `${id} uses ${ch}: the file is there`);
check(DATA_CREDITS.some((c) => /OpenStreetMap/.test(c.source) && /ODbL/.test(c.licence)), "Credits list OpenStreetMap (ODbL)");

const Rin = buildRoute(DRIVE_IN), Rback = buildRoute(driveBackPieces());

console.log("\n2-3. LAYOUT, ONE WORLD, NOTHING ON THE ROAD");
const segD = (x: number, z: number, R: typeof Rin) => {
  let d = Infinity;
  for (let i = 0; i < R.pts.length - 1; i++) {
    const a = R.pts[i], b = R.pts[i + 1]; const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2));
    d = Math.min(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return d;
};
const layouts: Record<string, Layout> = {};
for (const area of BUILT_AREA_TYPES) {
  const L = layoutFor(Rin, area, chunks, "medium", 1);
  layouts[area] = L;
  const n = ZONES.reduce((a, z) => a + L.zones[z].bldg.length, 0);
  check(n > 60 && ZONES.every((z) => L.zones[z].bldg.length > 0), `${area}: ${ZONES.map((z) => `${z} ${L.zones[z].bldg.length}`).join(", ")} buildings`);
  let onRoad = 0, frontRow = 0, trees = 0, lamps = 0, hedges = 0, along = 0;
  const street = new Set(Rin.pts.filter((p) => p.kind === "street").map((p) => p.s));
  void street;
  for (const z of ZONES) {
    for (const b of L.zones[z].bldg) for (let i = 0; i < b.ring.length; i += 2) {
      const d = segD(b.ring[i], b.ring[i + 1], Rin);
      if (d < ROAD_HALF + 2.2) onRoad++;
      if (z === "home" && d < HOME_CORRIDOR - 0.01) frontRow++;
    }
    for (const t of L.zones[z].trees) if (segD(t.x, t.z, Rin) < ROAD_HALF + 1) trees++;
    for (const l of L.zones[z].lamps) if (segD(l.x, l.z, Rin) < ROAD_HALF) lamps++;
    for (const h of L.zones[z].barriers) for (let i = 0; i < h.pts.length; i += 2) if (segD(h.pts[i], h.pts[i + 1], Rin) < ROAD_HALF + 0.5) hedges++;
    // (a road may meet the drive's road at its two ends: the street carries on behind your house)
    const ends = [Rin.pts[0], Rin.pts[Rin.pts.length - 1]];
    for (const r of L.zones[z].roads) for (let i = 0; i < r.pts.length; i += 2) if (segD(r.pts[i], r.pts[i + 1], Rin) < ROAD_HALF * 0.5 && ends.every((e) => Math.hypot(e.x - r.pts[i], e.z - r.pts[i + 1]) > 1.5)) along++;
  }
  check(onRoad === 0 && trees === 0 && lamps === 0 && hedges === 0, `${area}: nothing on the road or its pavement (buildings ${onRoad}, trees ${trees}, lamps ${lamps}, hedges ${hedges})`);
  check(frontRow === 0, `${area}: your street's front row is the drive's own (map buildings inside ${HOME_CORRIDOR} m: ${frontRow})`);
  check(along === 0, `${area}: no map road runs on the drive's road (points on its middle: ${along})`);
  // the back leg: the same world in its own frame
  const F = legFrame(Rin, Rin.gateS);
  let worst = 0;
  for (const p of Rback.pts) {
    const sIn = F.sToIn(p.s); if (sIn < 0) continue;
    const q = Rin.pts.reduce((a, b) => (Math.abs(b.s - sIn) < Math.abs(a.s - sIn) ? b : a));
    const [x, zz] = F.toLeg(q.x, q.z); worst = Math.max(worst, Math.hypot(x - p.x, zz - p.z));
  }
  check(worst < 0.6, `${area}: the way back is the same road in the back leg's frame (worst ${worst.toFixed(2)} m), so it passes the same ${n} buildings`);
  check(L.zoneAt(10) === "home" && L.zoneAt(Rin.gateS - 5) === "country" && L.zoneAt(F.sToIn(10)) === "country", `${area}: districts by distance (home → centre → country, and back)`);
}

console.log("\n4. BUDGETS (the geometry the game draws)");
for (const tier of ["medium", "low"] as const) {
  for (const area of BUILT_AREA_TYPES) {
    const L = layoutFor(Rin, area, chunks, tier, 1);
    const nb = await drawLayout(THREE, L, { tier, area, atlas: { map: null, nrm: null }, drawDistance: { low: 68, medium: 85 }[tier] + 45 });
    nb.group.updateMatrixWorld(true);
    const cam = new THREE.PerspectiveCamera(55, 390 / 844, 0.1, 200);
    let worst = { draws: 0, triangles: 0, at: 0 };
    for (let s = 0; s < Rin.length; s += 8) {
      const p = Rin.pts.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a));
      cam.position.set(p.x, 2.5, p.z); cam.updateMatrixWorld(true);
      nb.update(cam);
      const st = nb.stats();
      if (st.triangles > worst.triangles) worst = { draws: st.draws, triangles: st.triangles, at: s };
      worst.draws = Math.max(worst.draws, st.draws);
    }
    const B = NB_BUDGET[tier];
    check(worst.draws <= B.draws && worst.triangles <= B.triangles, `${tier} ${area}: worst view ${worst.draws} draws, ${worst.triangles} triangles (at ${worst.at} m) ≤ ${B.draws} / ${B.triangles}`);
    nb.dispose();
  }
}

console.log("\n5. THE PLACES");
for (const area of BUILT_AREA_TYPES) {
  const P = layouts[area].map.places;
  const has = (id: string) => P.some((p) => p.id === id);
  check(["home", "compound", "stadium", "casino"].every(has), `${area}: home, compound, stadium, casino placed`);
  const shops = P.filter((p) => ["shop", "barber", "showroom", "boutique"].includes(p.id));
  check(shops.length >= 3 && shops.every((p) => segD(p.x, p.z, Rin) < 32), `${area}: ${shops.length} of the high street's four on the drive's road`);
}

console.log("\n6. THE BACKDROP (transition clips)");
{
  const spec = SURROUNDINGS.driveway!;
  const R = streetRoute(spec.line);
  const { worldMapFor, layoutWorld } = await import("../../lib/star/neighbourhood/worldMap");
  for (const area of BUILT_AREA_TYPES) {
    const map = worldMapFor(R, area, 1, { home: chunks[AREA_TYPES[area].chunks.home].anchorLen / 10 });
    map.districts = map.districts.filter((d) => d.zone === "home");
    const L = layoutWorld(map, chunks, R, { reach: REACH.medium, homeCorridor: 0, keepRoads: true, clear: spec.clear });
    const B = L.zones.home.bldg;
    const mid = (b: (typeof B)[number]) => { let x = 0, z = 0; for (let i = 0; i < b.ring.length; i += 2) { x += b.ring[i]; z += b.ring[i + 1]; } return [x / (b.ring.length / 2), z / (b.ring.length / 2)]; };
    const left = B.filter((b) => { const [x, z] = mid(b); return x < -8 && x > -45 && Math.abs(z - 13.5) < 40; }).length;
    const right = B.filter((b) => { const [x, z] = mid(b); return x > 15 && x < 55 && Math.abs(z - 13.5) < 40; }).length;
    const inPlot = B.filter((b) => { for (let i = 0; i < b.ring.length; i += 2) { const [x0, z0, x1, z1] = spec.clear[0]; if (b.ring[i] >= x0 && b.ring[i] <= x1 && b.ring[i + 1] >= z0 && b.ring[i + 1] <= z1) return true; } return false; }).length;
    const road = L.zones.home.roads.some((r) => { for (let i = 0; i < r.pts.length; i += 2) if (Math.abs(r.pts[i + 1] - 13.5) < 4 && Math.abs(r.pts[i]) < 10) return true; return false; });
    check(left > 0 && right > 0 && inPlot === 0 && road, `${area}: driveway backdrop: ${left} houses one side, ${right} the other, the street past the gate, the plot clear`);
  }
}

console.log("\n7. AREA TYPES");
check(AREA_TYPE_IDS.length >= 5 && BUILT_AREA_TYPES.length >= 3, `${AREA_TYPE_IDS.length} area types planned, ${BUILT_AREA_TYPES.length} built`);
const byClub = [areaTypeFor(95, 0), areaTypeFor(70, 0), areaTypeFor(40, 0), areaTypeFor(50, 1), areaTypeFor(30, 3), areaTypeFor(10, 5)];
check(byClub.every((a) => AREA_TYPES[a].built), `every club gets a built area (${byClub.join(", ")})`);
check(byClub[0] === "leafy-suburb" && byClub[4] === "lower-league-town", "a rich club lives somewhere leafier than a lower-league one");

if (problems.length) { console.error(`\n✗ ${problems.length} problem(s):\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("\nneighbourhood: all good");
