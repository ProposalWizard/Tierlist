/**
 * Harry, 31 Dec 2026: the scale steadily increases. Inside a world every level is about as big as the one before it or
 * bigger, never by a leap; a world starts about where the middle of the last one was and climbs past its top. Only the
 * last level of a world may leap, and it must: it is the huge one.
 */
import assert from "node:assert/strict";
import { LEVELS, WORLDS } from "../../lib/toss/worlds";
import { sizeOf } from "../../tools/toss/scale.mts";

const size = new Map(LEVELS.map((l, i) => [l.id, sizeOf(l, i + 1).size])), worlds = WORLDS.filter((w) => w.levels.length), wrong: string[] = [], ok = (x: boolean, say: string) => { if (!x) wrong.push(say); };
let was: number[] | null = null;
for (const w of worlds) {
  const plain = w.levels.filter((l) => !l.finale && !l.dash && !l.turn), s = plain.map((l) => size.get(l.id)!), big = size.get(w.levels[w.levels.length - 1].id)!;
  s.forEach((x, i) => { if (!i) return; const at = `${plain[i].id} (${x.toFixed(1)})`, b = `${plain[i - 1].id} (${s[i - 1].toFixed(1)})`; ok(x > s[i - 1] * 0.95, `${at} is smaller than ${b} before it`); ok(x < s[i - 1] * 1.6 + 1, `${at} is a leap from ${b}`); });
  ok(big > s[s.length - 1] * 1.3, `${w.id}: its last level (${big.toFixed(1)}) is not far bigger than the rest (${s[s.length - 1].toFixed(1)})`);
  if (was && !w.secret) { const mid = was[Math.floor(was.length / 2)], top = was[was.length - 1]; ok(s[0] > mid * 0.9 && s[0] < top * 1.2, `${w.id} starts at ${s[0].toFixed(1)}; the middle of the last world was ${mid.toFixed(1)}, its top ${top.toFixed(1)}`); ok(s[s.length - 1] > top, `${w.id} does not climb past the last world`); } /* the Moon is a place of its own */
  was = s; console.log(`${w.id}: ${s.map((x) => x.toFixed(0)).join(" ")}, then ${big.toFixed(0)}`);
}
assert.deepEqual(wrong, [], "See npx tsx tools/toss/scale.mts"); console.log("scale: ok");
