/**
 * The garden's blockers (beds, pots, lamps, shrubs: garden3d/recThings.ts SOLIDS; the new areas' things: recPlaces.ts
 * placeSolids) stop you walking through things and never close the way to a door. Harry's clip, 25 Dec 2026: he walked
 * through a flower bed. Run: npx tsx tests/star/gardenWalk.mts
 */
import { BEDS, POTS, SOLIDS } from "../../lib/star/garden3d/recThings";
import { PLACE_START, placeSolids } from "../../lib/star/garden3d/recPlaces";
import { inRect, jumpBoxes, solidBoxes, walkRects } from "../../lib/star/garden3d/levelLayout";

let bad = 0; const ok = (c: boolean, m: string) => { if (!c) bad++; console.log(`${c ? "ok  " : "FAIL"} ${m}`); };
const RR = 0.4, S = 0.1; // the tap-walk's own room (scene.ts RR 0.32 + 0.08)
type Box = [number, number, number, number];
// the big things scene.ts puts up itself: shop, casino, training fence, trophy cabinet, table, fountain, gazebo table
const big: Box[] = [[-6.2, 6.2, -17.7, -8.9], [7.4, 15.6, -17.8, -11.7], [-17, -7.5, -17.5, -10.1], [-8.85, -5.95, -7.45, -4.15], [5.7, 7.5, -5.15, -2.05]], round: [number, number, number][] = [[0, -2.2, 1.95]];
const free = (boxes: Box[], circles: [number, number, number][]) => (x: number, z: number) => !boxes.some(([a, b, c, d]) => x > a - RR && x < b + RR && z > c - RR && z < d + RR) && !circles.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + RR);
function reach(from: [number, number], can: (x: number, z: number) => boolean): (x: number, z: number) => boolean {
  const k = (a: number, b: number) => `${a},${b}`, s: [number, number] = [Math.round(from[0] / S), Math.round(from[1] / S)], seen = new Set([k(...s)]), q = [s];
  while (q.length) { const [a, b] = q.pop()!; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n: [number, number] = [a + i, b + j]; if (!seen.has(k(...n)) && can(n[0] * S, n[1] * S)) { seen.add(k(...n)); q.push(n); } } }
  return (x, z) => { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (seen.has(k(Math.round(x / S) + i, Math.round(z / S) + j))) return true; return false; };
}
const can = free([...big, ...SOLIDS.boxes], [...round, ...SOLIDS.circles]), garden = reach([0, 15.5], (x, z) => Math.abs(x) < 18.2 && Math.abs(z) < 18.2 && can(x, z));
for (const [n, x, z] of [["shop", 0, -8.3], ["casino", 11.5, -11], ["training", -10.1, -9.4], ["house", 17.2, 6.6], ["street gate", 0, 18], ["west gate", -18, -1.8]] as [string, number, number][]) ok(garden(x, z), `from the gate you can walk to the ${n}`);
ok(BEDS.every(([x, z]) => !can(x, z)), "you cannot walk through a flower bed"); ok(POTS.every(([x, z]) => !can(x, z)), "or a pot"); ok(!can(1.65, 6) && !can(-1.65, 13), "or a lamp post");
let clear = true; for (let z = 0.6; z < 18; z += 0.1) if (!can(0, z)) clear = false; ok(clear, "the middle of the path is clear from the gate to the fountain");
for (const level of [2, 3, 4, 5]) {
  const walk = walkRects(level), c2 = free([...solidBoxes(level), ...jumpBoxes(level), ...placeSolids(level)] as Box[], []), st = PLACE_START[level];
  ok(c2(st.x, st.z), `level ${level}: you start in the open`);
  ok(reach([st.x, st.z], (x, z) => walk.some((w) => inRect(x, z, w)) && c2(x, z))(-19.6, -1.8), `level ${level}: and can walk from there back to the garden`);
}
process.exit(bad ? 1 : 0);
