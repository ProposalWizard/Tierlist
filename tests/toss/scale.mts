/** Harry, 31 Dec 2026: the scale steadily increases. Inside a world no level is much smaller than the one before it, and every world starts and ends bigger than the last one did. */
import assert from "node:assert/strict";
import { LEVELS, WORLDS } from "../../lib/toss/worlds";
import { sizeOf } from "../../tools/toss/scale.mts";

const size = new Map(LEVELS.map((l, i) => [l.id, sizeOf(l, i + 1).size])), worlds = WORLDS.filter((w) => w.levels.length);
worlds.forEach((w, n) => {
  const s = w.levels.map((l) => size.get(l.id)!), was = n ? worlds[n - 1].levels.map((l) => size.get(l.id)!) : null;
  s.forEach((x, i) => { if (i) assert.ok(x > s[i - 1] * 0.95, `${w.levels[i].id} (${x.toFixed(1)}) is smaller than the level before it (${s[i - 1].toFixed(1)}). See npx tsx tools/toss/scale.mts`); });
  assert.equal(Math.max(...s), s[s.length - 1], `${w.id}: its last level is not its biggest`);
  if (was) { assert.ok(s[0] > was[0], `${w.id} starts smaller than the world before it`); assert.ok(s[s.length - 1] > was[was.length - 1], `${w.id} ends smaller than the world before it`); }
  console.log(`${w.id}: ${s[0].toFixed(1)} → ${s[s.length - 1].toFixed(1)}`);
});
console.log("scale: ok");
