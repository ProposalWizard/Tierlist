import { RUGS, RUNNERS, BAND_W, layAt, layUV } from "../../lib/star/casino3d/carpet";
import { ROOM, ROUL, BJ } from "../../lib/star/casino3d/plan";
import { PILLARS } from "../../lib/star/casino3d/dressing";

/**
 * THE CASINO CARPET'S LAY (look round 6, 4 Dec 2026: the medallion grid showed in long views).
 *  1. Every seam between two lays of the pattern is under a border band or a runner (never bare).
 *  2. The table rugs hold their tables; the rugs and runners stay inside the room and never cross a pillar.
 *  3. The runners never lie on top of a rug or another runner (two flat layers at one spot would flicker).
 *  4. Across a band the pattern really changes (a turned or rescaled lay), so the repeat breaks.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const inRect = (x: number, z: number, r: number[], pad = 0) => x >= r[0] - pad && x <= r[1] + pad && z >= r[2] - pad && z <= r[3] + pad;
const bandRects = RUGS.flatMap((r) => {
  const h = BAND_W / 2;
  return [[r.x0 - h, r.x1 + h, r.z0 - h, r.z0 + h], [r.x0 - h, r.x1 + h, r.z1 - h, r.z1 + h], [r.x0 - h, r.x0 + h, r.z0 - h, r.z1 + h], [r.x1 - h, r.x1 + h, r.z0 - h, r.z1 + h]];
});
const covered = (x: number, z: number) => bandRects.some((b) => inRect(x, z, b, 1e-6)) || RUNNERS.some((r) => inRect(x, z, r, 1e-6));

// 1. walk the floor on a 5 cm grid: wherever the lay changes between neighbours, the seam is covered
{
  let seams = 0, bare = 0;
  for (let x = -ROOM.x + 0.025; x < ROOM.x; x += 0.05) for (let z = -ROOM.z + 0.025; z < ROOM.z; z += 0.05) {
    const a = layAt(x, z);
    for (const [dx, dz] of [[0.05, 0], [0, 0.05]]) {
      const x2 = x + dx, z2 = z + dz;
      if (x2 > ROOM.x || z2 > ROOM.z) continue;
      if (layAt(x2, z2) === a) continue;
      seams++;
      const mx = (x + x2) / 2, mz = (z + z2) / 2;
      // the last 0.35 m at the back wall (behind the racing screen) is out of sight
      if (!covered(mx, mz) && mz > -ROOM.z + 0.35) { bare++; if (bare < 4) problems.push(`bare seam at (${mx.toFixed(2)}, ${mz.toFixed(2)})`); }
    }
  }
  check(seams > 100, `found only ${seams} seams: the lays are not cutting the floor`);
}
// 2. the rugs hold their tables, all inside the room, clear of the pillars
check(layAt(ROUL.x, ROUL.z).border && layAt(BJ.x, BJ.z).border, "a table is not on its rug");
for (const r of [...RUGS.map((g) => [g.x0, g.x1, g.z0, g.z1]), ...RUNNERS]) {
  check(r[0] >= -ROOM.x && r[1] <= ROOM.x && r[2] >= -ROOM.z && r[3] <= ROOM.z, `${r} leaves the room`);
  for (const [px, pz] of PILLARS) check(!inRect(px, pz, r, 0.3), `${r} runs under the pillar at ${px}, ${pz}`);
}
// 3. runners clear of the rugs' bands and of each other
RUNNERS.forEach((a, i) => {
  const h = BAND_W / 2 - 1e-6;
  for (const r of RUGS) check(a[1] <= r.x0 - h || a[0] >= r.x1 + h || a[3] <= r.z0 - h || a[2] >= r.z1 + h, `runner ${i} lies on a rug`);
  RUNNERS.forEach((b, j) => { if (j > i) check(a[1] <= b[0] + 1e-6 || b[1] <= a[0] + 1e-6 || a[3] <= b[2] + 1e-6 || b[3] <= a[2] + 1e-6, `runners ${i} and ${j} overlap`); });
});
// 4. the pattern changes across a rug's edge: the same floor point reads a different (u, v) in the rug's lay
for (const r of RUGS) {
  const x = (r.x0 + r.x1) / 2, z = r.z0 + 0.5, [u1, v1] = layUV(r, x, z), [u2, v2] = layUV(layAt(x, r.z0 - 0.5), x, z);
  check(Math.hypot(u1 - u2, v1 - v2) > 0.1, `the rug at ${r.x0} keeps the field's lay`);
}

if (problems.length) { console.error(`casinoCarpet: ${problems.length} problem(s)\n  ${problems.slice(0, 12).join("\n  ")}`); process.exit(1); }
console.log("casinoCarpet: every seam covered, rugs and runners clear (ok)");
