/**
 * The accessory photo study: our cap and beanie on every head, in millimetres, straight from the fit table and the
 * real fit code (lib/star/style3d/fit/rigid.ts fitCrown). Pairs with the photo measures (in face heights).
 *
 *   npx tsx tools/accessory-study/ours-fit.mts [cap|beanie]
 *
 * Columns: FH (nasion to chin, mm: the eye line + 10 mm to the chin), the band's front over the brow, the band's
 * back against the ears' middle, the crown's top over the top of the head cage (the cage holds baked hair), the
 * crown's width and depth, and the same heights in FH.
 */
import * as THREE from "three";
import fitData from "../../lib/star/style3d/fit/fitData.json";
import { BEANIE, CAP, fitCrown } from "../../lib/star/style3d/fit/rigid";
import { cageRadius, type HeadFit } from "../../lib/star/style3d/fit/measure";

const sp = process.argv[2] === "beanie" ? BEANIE : CAP;
const bodies = (fitData as unknown as { bodies: Record<string, { head: HeadFit }> }).bodies;
const rows: string[] = [];
for (const [name, b] of Object.entries(bodies)) {
  if (/-h3$/.test(name)) continue;
  const h = b.head;
  const f = fitCrown(THREE, h, sp);
  const FH = h.eye[1] + 10 - h.chin[1];
  const c = new THREE.Vector3(...h.c.map((v) => v / 1000) as [number, number, number]);
  // the band's front and back in bind space (the unit band's z = ±1 at y = 0)
  const front = new THREE.Vector3(0, 0, 1).applyMatrix4(f.m), back = new THREE.Vector3(0, 0, -1).applyMatrix4(f.m);
  const top = new THREE.Vector3(0, 1, 0).applyMatrix4(f.m);
  const cageTop = c.y + cageRadius(h, 0, 1, 0);
  const earY = (h.earL[1] + h.earR[1]) / 2000;
  const fr = (front.y * 1000 - h.brow[1]);
  rows.push([name.padEnd(10), FH.toFixed(0).padStart(4), fr.toFixed(0).padStart(5), ((back.y - earY) * 1000).toFixed(0).padStart(5),
    ((top.y - cageTop) * 1000).toFixed(0).padStart(5), (f.W * 2000).toFixed(0).padStart(5), (f.D * 2000).toFixed(0).padStart(5),
    (fr / FH).toFixed(2).padStart(6), ((top.y * 1000 - h.brow[1]) / FH).toFixed(2).padStart(6), (f.tilt * 180 / Math.PI).toFixed(0).padStart(5)].join(" "));
}
console.log(`${sp.id}: head        FH front  back  top-cage  W    D   front/FH top/FH tilt`);
console.log(rows.join("\n"));
