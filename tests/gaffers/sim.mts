import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CARDS, CARD_IDS, STARTER_DECK, DECK_SIZE, levelMult } from "../../lib/gaffers/cards";
import { DT, NERVE, TEMPO_MAX, HALF_L, HALF_W, canPlace, digest, newMatch, play, step, type Match, type Order } from "../../lib/gaffers/sim";
import { BOT_DECKS, botThink, newBot } from "../../lib/gaffers/bot";

const full = (seed: number, sa = 0.9, sb = 0.9, da = STARTER_DECK, db = BOT_DECKS[3].deck, watch?: (m: Match) => void) => {
  const m = newMatch({ seed, decks: [da, db] }), a = newBot(0, sa, seed + 1), b = newBot(1, sb, seed + 2);
  const log: [number, Order[]][] = [], marks: number[] = [];
  while (m.phase !== "over" && m.tick < 9000) {
    const o = [botThink(a, m, DT), botThink(b, m, DT)].filter(Boolean) as Order[];
    if (o.length) log.push([m.tick, o]);
    step(m, o); watch?.(m);
    if (m.tick % 100 === 0) marks.push(digest(m));
  }
  return { m, log, marks };
};
// 1. The other device: same seed + same orders = the same match, step for step.
for (const seed of [3, 77, 4242]) {
  const { m, log, marks } = full(seed);
  assert.equal(m.phase, "over", "every match ends");
  const n = newMatch({ seed, decks: [STARTER_DECK, BOT_DECKS[3].deck] }); let i = 0; const again: number[] = [];
  while (n.phase !== "over") { const o = log[i]?.[0] === n.tick ? log[i++][1] : []; step(n, o); if (n.tick % 100 === 0) again.push(digest(n)); }
  assert.deepEqual(again, marks); assert.equal(digest(n), digest(m));
}
// 2. No sums that differ between browsers.
const src = readFileSync(new URL("../../lib/gaffers/sim.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
assert.ok(!/Math\.(sin|cos|tan|atan|atan2|hypot|pow|exp|log|random)\b|\*\*/.test(src), "only + - * / and sqrt in the engine");
// 3. Nothing ever leaves the cage, goes negative or turns to NaN.
let ballSeen = 0;
for (let k = 0; k < 24; k++) full(100 + k, 0.8, 0.5, BOT_DECKS[k % 8].deck, BOT_DECKS[(k * 3 + 1) % 8].deck, (m) => {
  assert.ok(Math.abs(m.ball.x) <= HALF_W && Math.abs(m.ball.y) <= HALF_L + 1.2 && m.ball.z >= 0, `ball ${m.ball.x},${m.ball.y}`); ballSeen++;
  for (const t of m.teams) { assert.ok(t.tempo >= -1e-6 && t.tempo <= TEMPO_MAX && t.nerve >= 0 && t.nerve <= NERVE); assert.equal(new Set([...t.hand, ...t.next]).size, DECK_SIZE); assert.equal(t.hand.length, 4); }
  for (const u of m.units) assert.ok(Math.abs(u.x) <= HALF_W && Math.abs(u.y) <= HALF_L && u.hp > 0 && Number.isFinite(u.fx + u.fy));
  if (m.ball.owner) assert.ok(m.units.some((u) => u.id === m.ball.owner), "the ball's owner is on the pitch");
});
// 4. The Line: own half only, until your man carries it upfield.
const m = newMatch({ seed: 5, decks: [STARTER_DECK, STARTER_DECK] }); while (m.phase !== "play") step(m);
assert.ok(canPlace(m, 0, "engine", 0, -3) && !canPlace(m, 0, "engine", 0, 3) && canPlace(m, 1, "engine", 0, 3) && !canPlace(m, 1, "engine", 0, -3));
assert.ok(canPlace(m, 0, "bottles", 0, 12), "tactics go anywhere");
m.teams[0].line = 6; assert.ok(canPlace(m, 0, "engine", 0, 5) && !canPlace(m, 0, "engine", 0, 6.5));
// 5. You pay, the card cycles, you can't play what you haven't got.
const q = newMatch({ seed: 9, decks: [STARTER_DECK, STARTER_DECK] }); while (q.phase !== "play") step(q);
const c = q.teams[0].hand.find((x) => CARDS[x].stats.kind === "player")!, had = q.teams[0].tempo;
assert.ok(play(q, { side: 0, card: c, x: 0, y: -4 })); assert.ok(Math.abs(q.teams[0].tempo - (had - CARDS[c].cost)) < 1e-9);
assert.ok(!q.teams[0].hand.includes(c) && q.teams[0].next.at(-1) === c); assert.ok(!play(q, { side: 0, card: c, x: 0, y: -4 }));
// 6. Better gaffers win more; higher levels help but don't decide it.
let w = 0, lv = 0; const N = 80;
for (let k = 0; k < N; k++) {
  const deck = BOT_DECKS[k % 8].deck;
  if (full(900 + k, k % 2 ? 0.95 : 0.15, k % 2 ? 0.15 : 0.95, deck, deck).m.winner === (k % 2 ? 0 : 1)) w++;
}
assert.ok(w / N > 0.62, `skill wins (${w}/${N})`);
assert.equal(levelMult(1), 1); assert.ok(CARD_IDS.length >= 20 && BOT_DECKS.every((b) => new Set(b.deck).size === 8));
console.log(`gaffers sim: ok · ${ballSeen} steps checked · the better gaffer wins ${Math.round((w / N) * 100)}%`);
