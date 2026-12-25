/**
 * A LONG SHOT IS A GAMBLE THAT GROWS WITH YOU (card M17, lib/star/longShot.ts).
 *
 * The shot lab's human thumb (tests/star/shotLab.ts) on served long shots, an
 * average keeper (62), at a new player's skills and a top one's:
 *   1. a new player scores about 10 in 100 (it was 21), a top one about 19;
 *   2. of those, the ones YOU score yourself (not a team-mate running onto it)
 *      are few for a new player and grow a lot with skill;
 *   3. it no longer beats a shot from a tight angle for a new player;
 *   4. nothing else moved: close shots, passes, dead balls and team-mates'
 *      shots never read this file.
 * Table: npx tsx scripts/chances/longShots.mts
 */
import { shoot } from "./shotLab";
import { LONG_SHOT, longShotHold, longShotOf, longShotRead, longShotSpread } from "../../lib/star/longShot";
import type { Ball } from "../../lib/star/canvasEngine";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };
const N = 700;
function rates(kind: "long_range" | "tight_angle", skill: number) {
  let all = 0, yours = 0;
  for (let i = 0; i < N; i++) {
    let ball: Ball | null = null;
    const r = shoot(kind, 1000 + i * 7919, { skills: { power: skill, technique: skill }, afterLaunch: (b) => { ball = b; } });
    if (!r.goal) continue;
    all++; if ((ball as Ball | null)?.youStruckAtGoal) yours++;
  }
  return { all: (100 * all) / N, yours: (100 * yours) / N };
}
const fresh = rates("long_range", 40), top = rates("long_range", 90), tight = rates("tight_angle", 40);
console.log(`  long shots, goals in 100: new player ${fresh.all.toFixed(1)} (his own ${fresh.yours.toFixed(1)}), top ${top.all.toFixed(1)} (his own ${top.yours.toFixed(1)}); tight angle, new player ${tight.all.toFixed(1)}`);
ok(fresh.all >= 6 && fresh.all <= 13, "a new player: about 10 in 100");
ok(top.all >= 15 && top.all <= 23, "a top player: about 19 in 100");
ok(top.yours > fresh.yours * 2, "your own long shots more than double with skill");
ok(fresh.all < tight.all, "a new player's long shot scores less than his tight angle");

// What it must never touch.
const at = { x: 34, y: 27 }, goal = { x: 0, y: -1 };
ok(longShotOf("long_range", at, goal) === 1, "27 m out, at goal: a long shot");
ok(longShotOf("one_on_one", { x: 34, y: 14 }, goal) === 0, "14 m out: not one");
ok(longShotOf("midfield_pass", at, { x: 0.9, y: -0.3 }) === 0, "a pass across is not one");
for (const k of ["penalty", "free_kick", "corner", "byline_cross"]) ok(longShotOf(k, at, goal) === 0, `${k}: keeps its own rules`);
ok(longShotSpread(0, 40) === 1, "no long shot, no extra width");
const mate = { pos: at, vel: { x: 0, y: -20 }, shot: true, youStruckAtGoal: false, longShot: 1 };
ok(longShotRead(0.55, mate) === 0.55 && longShotHold(mate, 15) === 0, "a team-mate's shot is read and held as always");
ok(LONG_SHOT.from >= 18, "nothing inside 18 m");

if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log("\nall passed");
