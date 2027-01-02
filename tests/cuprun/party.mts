/** The party cup: every cup ends, a cut short or doctored list changes nothing, and everybody works out the same cup. npx tsx tests/cuprun/party.mts */
import assert from "node:assert"; import { Book, alive, TIES, type Act, type Entry } from "../../lib/cuprun/party"; import { bestAttack } from "../../lib/cuprun/bot";
const play = (n: number, seed: string, odd = false) => {
  const b = new Book(seed, n), put = (s: number, a: Act) => { const e: Entry = [b.cup.tie, b.cup.phase as 0 | 1, a]; return b.add(s, b.lists[s].length, e); }; let guard = 0;
  while (b.cup.phase !== 2 && guard++ < 900) for (const s of alive(b.cup)) { const q = b.cup.seats[s]; if (q.done || b.cup.phase === 2 || q.out) continue; if (odd && guard % 9 === 0) { put(s, ["attack", [999]]); put(s, ["buy", 77]); put(s, ["sell", 5] as Act); } if (b.cup.phase === 0) put(s, ["attack", s === 0 ? bestAttack(q.run, 8).ids : q.run.m.hand.slice(0, (s + guard) % 3 ? 5 : 1 + (guard % 5))]); else { if (!q.used && b.cup.tie > 0) put(s, ["sab", s % 2 ? "kick" : "hush", alive(b.cup).find((x) => x !== s)!]); if (q.run.managers.length < 3) put(s, ["buy", 0]); put(s, ["ready"]); } }
  return b;
};
for (const n of [2, 3, 4]) for (let i = 0; i < 4; i++) { const b = play(n, `p${i}`, i % 2 === 1); assert.equal(b.cup.phase, 2); assert.ok(b.cup.winner >= 0); assert.equal(b.cup.took.length, TIES); assert.equal(b.cup.seats.filter((s) => !s.out).length, 1); const fin = b.cup.seats.filter((s) => s.rounds[TIES - 1] !== undefined).length; assert.equal(fin, 2, `the final is for two, not ${fin}`);
  // the same lists in another order of arrival give the same cup
  const c = new Book(`p${i}`, n); for (let s = n - 1; s >= 0; s--) b.lists[s].forEach((e, k) => assert.ok(c.add(s, k, e))); assert.deepEqual(JSON.parse(JSON.stringify(c.cup)), JSON.parse(JSON.stringify(b.cup)));
  // everybody had the same first deal
}
{ const b = new Book("gone", 3); b.add(1, 0, [0, 0, ["left"]]); assert.ok(b.cup.seats[1].out); b.add(0, 0, [0, 0, ["auto"]]); assert.equal(b.cup.phase, 0); b.add(2, 0, [0, 0, ["auto"]]); assert.equal(b.cup.phase, 1); b.add(2, 1, [0, 1, ["left"]]); assert.equal(b.cup.phase, 2); assert.equal(b.cup.winner, 0); }
{ const b = new Book("same", 4); assert.deepEqual(b.cup.seats[0].run.m.hand, b.cup.seats[3].run.m.hand); }
console.log("party cup: ok");
