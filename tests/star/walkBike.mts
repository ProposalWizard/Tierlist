/**
 * ON FOOT AND BY BIKE (3 Dec 2026; lib/star/drive3d/walkGround.ts, onFoot.ts, streetMoments.ts).
 *  1. the ground: the middle of a house is blocked, the pavement and the road are clear, a hedge that lies
 *     across a road is left out;
 *  2. walking: a walker pushed at 40 houses in turn for 6 s each (at a slant) never ends inside one, and most
 *     keep moving along the wall (he slides; a closed garden corner can still hold him until you turn);
 *  3. a random walk: 3 walkers wander for 5 minutes each with a new heading every 2 s; not one step ends
 *     inside a thing, and none leaves the town;
 *  4. tap to move: a path from the pavement to the far side of a house goes round it, and every leg is clear;
 *  5. the bike: tops out at 6 m/s (faster than a jog, slower than the car), leans into a turn (never past
 *     25 degrees), and ridden at a house it never ends inside it;
 *  6. moments: at most one at a time, never while held (a story with a deadline), at least 150 s apart,
 *     never the same one twice running, the same seed gives the same order; each stands off the road, clear
 *     of things, 28 to 75 m from you; every moment has 2 replies and 2 or 3 short lines.
 *
 * Run: npx tsx tests/star/walkBike.mts
 */
import { readFileSync, readdirSync } from "node:fs";
import { buildRoute, DRIVE_IN, at, offsetAt, ROAD_HALF } from "../../lib/star/drive3d/route";
import { buildRoadNet } from "../../lib/star/drive3d/freeRoads";
import { FREE } from "../../lib/star/drive3d/freeCar";
import { buildWalkGround, layoutSolids, boxSolid, barrierSolids, BODY_R, BIKE_R, type Solid } from "../../lib/star/drive3d/walkGround";
import { startWalker, stepWalker, startBike, stepBike, speedForPush, JOG_V, WALK_V, BIKE } from "../../lib/star/drive3d/onFoot";
import { STREET_MOMENTS, newMomentClock, dueMoment, endMoment, siteMoment, roadRun, NEXT_GAP, SITE_MIN, SITE_MAX, type MomentId } from "../../lib/star/drive3d/streetMoments";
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
const rng = (s: number) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };

for (const area of BUILT_AREA_TYPES) {
  console.log(`\nAREA ${area}`);
  const A = AREA_TYPES[area];
  const map = worldMapFor(R, area, 3, { home: (chunks[A.chunks.home]?.anchorLen ?? 3000) / 10, centre: (chunks[A.chunks.centre]?.anchorLen ?? 2000) / 10 }, chunks);
  const L = layoutWorld(map, chunks, R, { reach: REACH.medium });
  const net = buildRoadNet(R, ZONES.flatMap((z) => L.zones[z].roads));
  // the things: the map's own, and the drive's own street houses (as lib/star/drive3d/scene.ts places them)
  const solids: Solid[] = layoutSolids(ZONES.map((z) => ({ name: z, ...L.zones[z] })), net, "medium");
  const houses: { x: number; z: number; ry: number }[] = [];
  for (let s = 6; s < 100; s += 12.5) for (const side of [1, -1]) {
    const p = offsetAt(R, s, side * (ROAD_HALF + 2.2 + 5.5 + 4));
    if (at(R, s).kind !== "street") continue;
    const ry = p.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    houses.push({ x: p.x, z: p.z, ry });
    solids.push(boxSolid(p.x, p.z, 4.25, 3.75, ry));
  }
  const b = net.bounds;
  const ground = buildWalkGround(solids, [b[0] - 40, b[1] - 40, b[2] + 40, b[3] + 40]);
  console.log(`  ${solids.length} things (${solids.filter((s) => s.k === "poly").length} buildings, ${solids.filter((s) => s.k === "seg").length} hedge and wall pieces, ${solids.filter((s) => s.k === "circle").length} trees and posts), ${houses.length} street houses`);

  // 1. the ground
  const polys = solids.filter((s): s is Extract<Solid, { k: "poly" }> => s.k === "poly");
  const mids = polys.slice(0, 60).map((p) => { let x = 0, z = 0; const n = p.ring.length / 2; for (let i = 0; i < n; i++) { x += p.ring[i * 2]; z += p.ring[i * 2 + 1]; } return [x / n, z / n]; });
  check(houses.every((h) => ground.blocked(h.x, h.z)), "1. the middle of every street house is blocked");
  check(mids.filter(([x, z]) => ground.blocked(x, z)).length >= mids.length * 0.9, "1. the middle of the map's buildings is blocked");
  const road = at(R, 40), pave = offsetAt(R, 40, ROAD_HALF + 1.1);
  check(!ground.blocked(road.x, road.z) && !ground.blocked(pave.x, pave.z), "1. the road and the pavement are clear");
  { // a hedge drawn straight across your street: the pieces on the road are left out
    const a = offsetAt(R, 30, -12), c = offsetAt(R, 30, 12);
    const segs = barrierSolids([a.x, a.z, c.x, c.z], 0.35, net);
    const g2 = buildWalkGround(segs, ground.bounds);
    const m = at(R, 30);
    check(segs.length >= 2 && !g2.blocked(m.x, m.z) && g2.blocked(offsetAt(R, 30, 10.5).x, offsetAt(R, 30, 10.5).z), "1. a hedge across a road is cut where the road is");
  }

  // 2. straight at a house
  let inside = 0, stuck = 0, tried = 0;
  const targets = [...houses.map((h) => [h.x, h.z]), ...mids].slice(0, 40);
  for (const [hx, hz] of targets) {
    // start 9 m away, a little off line so he meets the wall at a slant
    const st = ground.nearestClear(hx + 9, hz + 2.5, BODY_R, 8);
    if (!st) continue;
    tried++;
    const w = startWalker(st[0], st[1], 0);
    let far = 0, moved = 0, lx = w.x, lz = w.z;
    // one heading, held: at the house, half a radian off square (so he meets the wall at a slant and slides)
    const yaw = Math.atan2(hx - w.x, hz - w.z) + 0.5;
    for (let t = 0; t < 6; t += STEP) {
      stepWalker(w, { yaw, push: 1 }, ground, STEP);
      if (ground.blocked(w.x, w.z, BODY_R * 0.98)) inside++;
      moved += Math.hypot(w.x - lx, w.z - lz); lx = w.x; lz = w.z;
      far = Math.max(far, Math.hypot(w.x - st[0], w.z - st[1]));
    }
    if (moved < 3) stuck++;
  }
  check(tried >= 20 && inside === 0, `2. pushed straight at ${tried} houses for 6 s each: inside a thing on ${inside} steps`);
  check(stuck <= tried * 0.4, `2. he keeps moving at a wall (slides): ${tried - stuck} of ${tried} covered over 3 m`);

  // 3. a random walk
  let bad = 0, out = 0, dist = 0;
  for (let k = 0; k < 3; k++) {
    const r = rng(101 + k * 77);
    const s0 = offsetAt(R, 20 + k * 30, ROAD_HALF + 1.1);
    const w = startWalker(s0.x, s0.z, 0);
    let yaw = 0, push = 1;
    for (let i = 0; i < 300 / STEP; i++) {
      if (i % 120 === 0) { yaw = r() * Math.PI * 2; push = r() < 0.3 ? 0.5 : 1; }
      stepWalker(w, { yaw, push }, ground, STEP);
      if (ground.blocked(w.x, w.z, BODY_R * 0.98)) bad++;
      if (w.x < ground.bounds[0] || w.x > ground.bounds[2] || w.z < ground.bounds[1] || w.z > ground.bounds[3]) out++;
    }
    dist += w.walked;
  }
  check(bad === 0 && out === 0, `3. three 5-minute random walks (${dist.toFixed(0)} m): inside a thing ${bad} steps, out of the town ${out} steps`);

  // 4. tap to move, round a house
  {
    const h = houses[2] ?? houses[0];
    const front = ground.nearestClear(h.x + Math.sin(h.ry) * 7, h.z + Math.cos(h.ry) * 7, BODY_R, 4)!;
    const back = ground.nearestClear(h.x - Math.sin(h.ry) * 7, h.z - Math.cos(h.ry) * 7, BODY_R, 4)!;
    const p = ground.path(front[0], front[1], back[0], back[1]);
    let clear = !!p, len = 0, at0 = front;
    if (p) for (const q of p) {
      const n = Math.ceil(Math.hypot(q[0] - at0[0], q[1] - at0[1]) / 0.2);
      for (let i = 1; i <= n; i++) if (ground.blocked(at0[0] + (q[0] - at0[0]) * i / n, at0[1] + (q[1] - at0[1]) * i / n, BODY_R * 0.9)) clear = false;
      len += Math.hypot(q[0] - at0[0], q[1] - at0[1]); at0 = q;
    }
    check(!!p && clear && p.length >= 2 && len > 14.5, `4. a tap behind a house: a path round it with ${p?.length ?? 0} corners, ${len.toFixed(0)} m, every leg clear`);
    // and he really walks it
    if (p) {
      const w = startWalker(front[0], front[1], 0);
      const path = p.slice(); let t = 0, in2 = 0;
      while (path.length && t < 60) {
        const [tx, tz] = path[0];
        if (Math.hypot(tx - w.x, tz - w.z) < 0.4) { path.shift(); continue; }
        stepWalker(w, { yaw: Math.atan2(tx - w.x, tz - w.z), push: 1 }, ground, STEP);
        if (ground.blocked(w.x, w.z, BODY_R * 0.98)) in2++;
        t += STEP;
      }
      check(!path.length && in2 === 0, `4. he walks that path and arrives (${t.toFixed(0)} s, inside a thing ${in2} steps)`);
    }
  }

  // 5. the bike
  {
    const s0 = at(R, 10);
    const bk = startBike(s0.x, s0.z, s0.h);
    let top = 0, lean = 0;
    for (let t = 0; t < 14; t += STEP) { stepBike(bk, { go: 1, turn: 0 }, ground, STEP); top = Math.max(top, bk.v); }
    check(top > JOG_V + 1.5 && top <= BIKE.maxV + 1e-6 && top < FREE.maxV / 2, `5. the bike tops out at ${top.toFixed(1)} m/s (a jog ${JOG_V}, the car ${FREE.maxV})`);
    const b2 = startBike(road.x, road.z, road.h); b2.v = 5;
    for (let t = 0; t < 1.2; t += STEP) { stepBike(b2, { go: 1, turn: 1 }, ground, STEP); lean = Math.max(lean, Math.abs(b2.lean)); }
    check(lean > 0.08 && lean <= 0.44 && b2.lean > 0, `5. it leans into a left turn (${(lean * 57.3).toFixed(0)} degrees at most)`);
    let inB = 0;
    for (const h of houses.slice(0, 8)) {
      const st = ground.nearestClear(h.x + Math.sin(h.ry) * 9, h.z + Math.cos(h.ry) * 9, BIKE_R, 5); if (!st) continue;
      const b3 = startBike(st[0], st[1], Math.atan2(h.x - st[0], h.z - st[1]));
      for (let t = 0; t < 6; t += STEP) { stepBike(b3, { go: 1, turn: 0.15 }, ground, STEP); if (ground.blocked(b3.x, b3.z, BIKE_R * 0.98)) inB++; }
    }
    check(inB === 0, `5. ridden at 8 houses: inside one on ${inB} steps`);
  }

  // 6. where a moment stands
  {
    const you = offsetAt(R, 20, ROAD_HALF + 1.1);
    let ok = 0, n = 0, runs = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = siteMoment(net, ground, you.x, you.z, seed);
      if (!s) continue;
      n++;
      const d = Math.hypot(s.x - you.x, s.z - you.z);
      const offRoad = net.clamp(s.x, s.z, -0.9).hit;
      if (offRoad && !ground.blocked(s.x, s.z, 1.2) && d > SITE_MIN - 8 && d < SITE_MAX + 8) ok++;
      if (roadRun(net, s, 70).length >= 8) runs++;
    }
    check(n >= 25 && ok === n, `6. ${n} of 30 seeds found a spot; ${ok} of them off the road, clear, ${SITE_MIN} to ${SITE_MAX} m away`);
    check(runs >= n * 0.5, `6. ${runs} of ${n} spots have 12 m or more of road beside them for the race`);
  }
}

console.log("\nSPEEDS");
check(speedForPush(0.05) === 0 && Math.abs(speedForPush(0.5) - WALK_V) < 0.5 && speedForPush(1) >= JOG_V * 0.98 && speedForPush(0.5) < speedForPush(1), `a gentle push walks (${speedForPush(0.5).toFixed(2)} m/s), a full push jogs (${speedForPush(1).toFixed(2)} m/s)`);

console.log("\nMOMENT PACING");
{
  const c = newMomentClock(7);
  const got: [number, MomentId][] = [];
  let two = 0, heldStart = 0;
  for (let t = 0; t < 3600; t += 1) {
    const held = t > 600 && t < 900; // a story with a deadline is waiting for five minutes
    const before = c.active;
    const id = dueMoment(c, t, held);
    if (id && before) two++;
    if (id) { got.push([t, id]); if (held) heldStart++; }
    // each one lasts 40 s
    if (c.active && got.length && t - got[got.length - 1][0] >= 40) endMoment(c, t);
  }
  const gaps = got.slice(1).map((g, i) => g[0] - (got[i][0] + 40));
  check(got.length >= 10 && got.length <= 20, `an hour of moving about: ${got.length} moments`);
  check(two === 0, "never two at once");
  check(heldStart === 0 && !got.some(([t]) => t > 600 && t < 900), "none starts while a story with a deadline is waiting");
  check(gaps.every((g) => g >= NEXT_GAP[0] - 1), `at least ${NEXT_GAP[0]} s between one ending and the next (shortest ${Math.min(...gaps).toFixed(0)} s)`);
  check(got.slice(1).every((g, i) => g[1] !== got[i][1]), "never the same one twice running");
  check(new Set(got.map((g) => g[1])).size >= 4, `variety: ${new Set(got.map((g) => g[1])).size} different ones in the hour`);
  const c2 = newMomentClock(7); const again: MomentId[] = [];
  for (let t = 0, last = -99; t < 3600; t += 1) { const id = dueMoment(c2, t, t > 600 && t < 900); if (id) { again.push(id); last = t; } if (c2.active && t - last >= 40) endMoment(c2, t); }
  check(again.join() === got.map((g) => g[1]).join(), "the same seed gives the same moments in the same order");
}
console.log("\nMOMENT DATA");
check(STREET_MOMENTS.length >= 6 && new Set(STREET_MOMENTS.map((m) => m.id)).size === STREET_MOMENTS.length, `${STREET_MOMENTS.length} moments, each with its own id`);
check(STREET_MOMENTS.every((m) => m.lines.length >= 2 && m.lines.length <= 3 && m.replies.length === 2 && m.cast >= 1 && m.cast <= 3), "each has 2 or 3 lines and 2 replies");
check(STREET_MOMENTS.every((m) => [m.call, ...m.lines, ...m.replies.flatMap((r) => [r.label, r.answer, r.good.line, r.bad?.line ?? ""]), m.ignored.line].every((l) => l.length <= 78)), "every line is short (78 letters at most)");
check(STREET_MOMENTS.every((m) => m.replies.some((r) => r.play !== "none")), "each has something to do behind one reply");
const small = (e: object) => Object.values(e).every((v) => Math.abs(Number(v)) <= 2);
check(STREET_MOMENTS.every((m) => small(m.ignored.effect) && m.replies.every((r) => small(r.good.effect) && (!r.bad || small(r.bad.effect)))), "every effect is small (2 at most)");

if (problems.length) { console.error(`\n✗ ${problems.length} problem(s):\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("\nwalk and bike: all good");
