/**
 * The accessory photo study: each head's top over its ears against its half width (the cage holds baked hair),
 * in mm and in face heights. `npx tsx tools/accessory-study/skull.mts`
 */
import fitData from "../../lib/star/style3d/fit/fitData.json";
import { cageRadius, type HeadFit } from "../../lib/star/style3d/fit/measure";

for (const [n, b] of Object.entries((fitData as unknown as { bodies: Record<string, { head: HeadFit }> }).bodies)) {
  const h = b.head;
  if (/-h3$/.test(n)) continue;
  const top = h.c[1] + cageRadius(h, 0, 1, 0) * 1000;
  const ear = (h.earL[1] + h.earR[1]) / 2;
  const FH = h.eye[1] + 10 - h.chin[1];
  const side = cageRadius(h, 1, 0, 0) * 1000;
  console.log(n.padEnd(10), "top-ear", (top - ear).toFixed(0), "halfW", side.toFixed(0), "ratio", ((top - ear) / side).toFixed(2),
    "topBrow/FH", ((top - h.brow[1]) / FH).toFixed(2), "brow-ear", (h.brow[1] - ear).toFixed(0), "FH", FH.toFixed(0),
    "back", (cageRadius(h, 0, 0, -1) * 1000).toFixed(0), "front", (cageRadius(h, 0, 0, 1) * 1000).toFixed(0));
}
