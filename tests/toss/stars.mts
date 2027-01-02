/** Every star of every level can still be won, with the very kick the robot found. `npx tsx tests/toss/stars.mts` */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEVELS, WORLDS } from "../../lib/toss/worlds";
import { leg, legFrom, legOfStar, legsOf } from "../../lib/toss/legs";
import { play } from "../../lib/toss/play";
import type { Kick } from "../../lib/toss/types";

const wins: Record<string, { kick: Kick; wait: number; steady: number }[]> = JSON.parse(readFileSync(new URL("../../tools/toss/wins.json", import.meta.url), "utf8"));
for (const w of WORLDS) for (const l of w.levels) assert.equal(l.set, w.id, `${l.id} is in the wrong world`); assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length, "two levels share an id");
let n = 0;
for (const L of LEVELS.filter((l) => !l.dash)) for (let k = 0; k < legsOf(L); k++) {
  const l = leg(L, k);
  assert.ok(wins[l.id], `${l.id}: no winning kicks saved. Run npx tsx tools/toss/robot.mts --write`);
  l.stars.forEach((s, i) => { const w = wins[l.id][i]; assert.ok(w, `${l.id} star ${i + 1}: nobody has won it`); const run = () => { let sim = play(leg(L, 0), wins[L.id][3].kick, wins[L.id][3].wait).sim; for (let j = 1; j < k; j++) { const u = wins[leg(L, j).id][3]; sim = play(legFrom(L, j, sim), u.kick, u.wait).sim; } return legFrom(L, k, sim); }, f = k === 1 ? wins[L.id][legOfStar(L, s) === 0 ? i : 0] : null, g = f ? legFrom(L, k, play(leg(L, 0), f.kick, f.wait).sim) : k ? run() : l; // a second kick starts where the first one really stopped
    assert.ok(play(g, w.kick, w.wait).stars[i], `${l.id} ${l.name}, star ${i + 1} (${s.say}): the saved kick no longer wins it. Run the robot again.`); n++; });
  assert.ok(!play(l, { power: 0.02, yaw: 0, sx: 0, sy: 0 }).in, `${l.id}: a tap wins it`);
}

// ---- all three in ONE go, for every level: stars stack, they never fight each other
/** How steady a thumb the one perfect go needs, 0..1: it still works this often when the pull is shaken by three pixels. Easier early, harder in the last shots. */
const FLOOR: Record<string, number> = { garden: 0.4, playground: 0.25, street: 0.2, rooftops: 0.2, stadium: 0.2, dam: 0.2, moon: 0.12 }, soft: string[] = [];
for (const L of LEVELS.filter((l) => !l.dash)) { // (the run home has its own: dash.mts)
  let sim: ReturnType<typeof play>["sim"] | null = null, steady = 1; const got = new Set<number>();
  for (let k = 0; k < legsOf(L); k++) {
    const own = leg(L, k), w = wins[own.id][3]; assert.ok(w, `${own.id}: no single go wins all three stars`); const g = k ? legFrom(L, k, sim!) : own, r = play(g, w.kick, w.wait); sim = r.sim; steady *= w.steady;
    assert.ok(r.stars.every(Boolean), `${own.id} ${L.name}: the saved go no longer wins all three at once`); L.stars.forEach((s, i) => { if (legOfStar(L, s) === k) got.add(i); });
  }
  assert.equal(got.size, 3, `${L.id}: one run has to win all three`); if (steady < FLOOR[L.set]) soft.push(`${L.id} ${Math.round(steady * 100)}% (needs ${FLOOR[L.set] * 100}%)`);
  // dares that can never be true of the same kick
  for (let k = 0; k < legsOf(L); k++) { const need = L.stars.filter((s) => legOfStar(L, s) === k).flatMap((s) => s.need), n = need.flatMap((x) => ("bounces" in x ? [x.bounces] : [])), straight = need.some((x) => "straight" in x), off = need.flatMap((x) => ("off" in x ? [x.off] : [])), not = need.flatMap((x) => ("not" in x ? x.not : [])); const most = need.flatMap((x) => ("most" in x ? [x.most] : [])); /* `bounces` is "this many or more" */ assert.ok(!n.length || !most.length || Math.max(...n) <= Math.min(...most), `${L.id}: at least ${n} bounces, and at most ${most}`); assert.ok(!(straight && n.some((x) => x > 0)), `${L.id}: no bounce, and a bounce`); assert.ok(!off.some((x) => not.includes(x)), `${L.id}: hit it and do not touch it`); }
}
assert.deepEqual(soft, [], "these are too hard to do in one go");
// ---- the last level of a world: there is one, it is last, and its lock can be opened without its own stars
let share = 0; for (const w of WORLDS.filter((x) => x.levels.length)) { const last = w.levels[w.levels.length - 1]; assert.ok(last.finale, `${w.id} does not end on a big one`); assert.equal(w.levels.filter((l) => l.finale).length, 1); const can = (w.levels.length - 1) * 3, q = (w.lock ?? 0) / can; assert.ok(q > 0.35 && q < 0.75, `${w.id}: the lock asks for ${w.lock} of ${can}`); if (!w.secret) { assert.ok(q >= share, `${w.id}: its lock is easier than the one before it`); share = q; } }
console.log(`stars: ok (${n} stars, each won by the robot's own kick; every level has one go that wins all three)`);
