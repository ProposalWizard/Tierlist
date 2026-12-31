/**
 * THE SKIN OF ONE THIGH NEVER GOES THROUGH THE OTHER'S (RUL-3D-005; 30 Dec 2026): every head in use, on every build, in the
 * separate cloth kit, walking and jogging. Counts where one leg's skin pierces the other's (scripts/walk3d/lib.mts crossings): 0.
 * BARE SKIN ONLY. It does NOT cover:
 *  - the shorts: high between the legs their two sides do go through each other, and so does the kit painted on the body;
 *  - the faces that join the two legs at the crotch (a face with a corner on each leg, or on the hips);
 *  - the full sprint clip of the cut scenes, which still crosses.
 * So a pass here is not "no legs cross". It runs beside gaitWidth's own thigh measure, which is still red on h6 (README.md).
 */
import { crossings, dur, loadAll, person, pose, snapshot, wp } from "../../scripts/walk3d/lib.mts";
import { TOON_OLDER_HEADS, TOON_PLAYER_HEADS } from "../../lib/star/style3d/toon/bodies";

const F = await loadAll(), N = 36;
let fails = 0;
for (const head of [...TOON_PLAYER_HEADS, ...TOON_OLDER_HEADS]) for (const build of ["c1", "c2", "c3"] as const) {
  const m = await person(F, head, build), B = m.p.bones;
  pose(m, "idle", 0.5);
  const top = Math.min(wp(B.LeftUpLeg).y, wp(B.RightUpLeg).y) - 0.12, low = Math.max(wp(B.LeftLeg).y, wp(B.RightLeg).y) + 0.05;
  for (const clip of ["walk", "walk_relaxed", "walk_formal", "jog"]) {
    let bad = 0;
    for (let i = 0; i < N; i++) { pose(m, clip, (i / N) * dur(m, clip)); if (crossings(m, snapshot(m), low, top)) bad++; }
    if (bad) { fails++; console.error(`  ✗ ${head} ${build} ${clip}: the skin of the thighs goes through itself in ${bad} of ${N} pictures`); }
  }
}
if (fails) { console.error(`\n${fails} failed`); process.exit(1); }
console.log("  ✓ BARE SKIN ONLY: walk, relaxed walk, formal walk and jog: the skin of one thigh never goes through the other's, on any head or build (the shorts and the crotch are not measured)\n\nall good");
