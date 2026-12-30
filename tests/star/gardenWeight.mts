/**
 * No garden level is heavier than the garden it replaced (Harry, 26 Dec 2026). Two halves:
 * 1. the measured first view of each level (gardenBudget.ts GARDEN_FIRST_VIEW, taken from the real scene) against the old one's;
 * 2. what each level's own place is BUILT from, counted here without a graphics card, held just over today's number: a new
 *    fence or a rounder balloon that adds weight fails this before anybody has to measure. If it fails, thin something, or
 *    measure the first view again (it must still be under the old one) and then move BUILT.
 * Run: npx tsx tests/star/gardenWeight.mts
 */
import * as T from "three";
import { Bag } from "../../lib/star/cutscene/storyOutKit";
import { PaintBag } from "../../lib/star/garden3d/recTown";
import { recPlace } from "../../lib/star/garden3d/recPlaces";
import { recLook } from "../../lib/star/garden3d/recLook";
import { GARDEN_FIRST_VIEW } from "../../lib/star/garden3d/gardenBudget";

let bad = 0; const ok = (c: boolean, m: string) => { if (!c) bad++; console.log(`${c ? "ok  " : "FAIL"} ${m}`); };
for (const v of GARDEN_FIRST_VIEW) ok(v.now[1] <= v.old[1] && v.now[0] <= 90, `level ${v.level} ${v.screen}: ${v.now[1]} triangles, the old one ${v.old[1]}; ${v.now[0]} draws`);
for (const level of [2, 3, 4, 5]) ok(GARDEN_FIRST_VIEW.some((v) => v.level === level && v.screen === "upright") && GARDEN_FIRST_VIEW.some((v) => v.level === level && v.screen === "wide"), `level ${level}: measured upright and wide`);

const BUILT: Record<number, number> = { 2: 2450, 3: 11_800, 4: 14_250, 5: 10_050 };
const kit = { mat: () => new T.MeshStandardMaterial() } as any, tris = (b: Bag) => b.ix.length / 3;
for (const level of [2, 3, 4, 5]) {
  const town = { brick: new Bag(T), slate: new Bag(T), paint: new PaintBag(T) }, marks = new Proxy({}, { get: (_t, _k, me) => () => me }) as any;
  const bags = { yard: new PaintBag(T), hills: new PaintBag(T), land: new Bag(T), paint: new PaintBag(T), soft: new PaintBag(T), green: new Bag(T), marks, town } as any;
  const place = recPlace(T, kit, level, recLook(8, "sun", "day", level), { shirt: "#ef0107", trim: "#ffffff" } as any, false, bags);
  let n = 0; for (const b of [bags.yard, bags.hills, bags.land, bags.paint, bags.soft, bags.green, town.brick, town.slate, town.paint]) n += tris(b);
  // and what moves in it (the race horses, the hens, the people by the rail)
  for (const o of place.movers) (o as any).traverse?.((m: any) => { if (m.isMesh) n += ((m.geometry.index ?? m.geometry.attributes.position).count / 3) * (m.isInstancedMesh ? m.count : 1); });
  ok(n > 500 && n <= BUILT[level], `level ${level}: its own place is built from ${n} triangles (at most ${BUILT[level]})`);
}
process.exit(bad ? 1 : 0);
