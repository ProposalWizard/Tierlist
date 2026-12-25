/** Every star of every level can still be won, with the very kick the robot found. `npx tsx tests/toss/stars.mts` */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEVELS, WORLDS } from "../../lib/toss/worlds";
import { play } from "../../lib/toss/play";
import type { Kick } from "../../lib/toss/types";

const wins: Record<string, { kick: Kick; wait: number; steady: number }[]> = JSON.parse(readFileSync(new URL("../../tools/toss/wins.json", import.meta.url), "utf8"));
assert.equal(WORLDS[0].levels.length, 12); assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length, "two levels share an id");
let n = 0;
for (const l of LEVELS) {
  assert.ok(wins[l.id], `${l.id}: no winning kicks saved. Run npx tsx tools/toss/robot.mts --write`);
  l.stars.forEach((s, i) => { const w = wins[l.id][i]; assert.ok(w, `${l.id} star ${i + 1}: nobody has won it`); assert.ok(play(l, w.kick, w.wait).stars[i], `${l.id} ${l.name}, star ${i + 1} (${s.say}): the saved kick no longer wins it. Run the robot again.`); n++; });
  assert.ok(!play(l, { power: 0.02, yaw: 0, sx: 0, sy: 0 }).in, `${l.id}: a tap wins it`);
}
console.log(`stars: ok (${n} stars, each won by the robot's own kick)`);
