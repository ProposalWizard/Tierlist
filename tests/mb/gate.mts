/** The item game: the rules, two phones smacking at once, every panel reached by really jumping and holding on, the way out, the bag; and the squeezed voice survives lost packets. Run: npx tsx tests/mb/gate.mts */
import assert from "node:assert/strict";
import { bagOf, fillBag, isThief, ITEMS, join, later, LEAVE, livesIn, newTrip, panels, putOn, spend, table, tap, type Game } from "../../lib/mb/map";
import { atDoor, canHold, DOOR, nearest, newClimber, spot, step, type Climber, type Press } from "../../lib/mb/gate";
import { open, squeeze } from "../../lib/mb/relay";
const game = (seed: number): Game => ({ kind: "gift", seed, moves: [] }), most = new Map<string, number>(); let lost = 0, all = 0;
for (let seed = 1; seed <= 600; seed++) {
  const p = panels(game(seed * 7919)), n = (q: string) => p.filter((x) => x === q).length; assert.equal(p.length, 18); assert.equal(n("magpie"), 2); assert.equal(n("beetle"), 2); for (const i of ITEMS) { assert(n(i) % 2 === 0 && n(i) <= 6, `${i} ${n(i)}`); most.set(i, Math.max(most.get(i) ?? 0, n(i))); }
  // One of each thief is safe, and everything can be won without a second one.
  let g = game(seed * 7919); g = tap(tap(g, 0, p.indexOf("magpie")), 1, p.indexOf("beetle")); assert(!table(g).over); p.forEach((q, i) => { if (!isThief(q)) g = tap(g, i % 2, i); }); let t = table(g); assert(t.over && !t.lost && t.won.length === 7); all++;
  // The same thief twice: over, with nothing.
  g = game(seed * 7919); const a = p.findIndex((q) => !isThief(q)); g = tap(tap(g, 0, a), 0, p.lastIndexOf(p[a])); if (p.filter((q) => q === p[a]).length === 2) assert.equal(table(g).won.length, 1); g = tap(tap(g, 0, p.indexOf("beetle")), 0, p.lastIndexOf("beetle")); t = table(g); assert(t.over && t.lost === "beetle" && !t.won.length); lost++;
  // The door keeps what you have.
  g = tap(tap(tap(game(seed * 7919), 0, a), 0, p.lastIndexOf(p[a])), 0, LEAVE); t = table(g); assert(t.over && t.left && !t.lost && t.won.length === 1);
}
// Two phones, no turns, late news: always the same gate in the end, whatever order it arrives in.
let r = 99; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
for (let k = 0; k < 400; k++) { let a = game(k + 5), b = game(k + 5); const post: [0 | 1, Game][] = []; for (let i = 0; i < 26; i++) { if (rnd() < 0.5) { if (!table(a).over) { a = tap(a, 0, Math.floor(rnd() * 18)); post.push([1, a]); } } else if (!table(b).over) { b = tap(b, 1, Math.floor(rnd() * 18)); post.push([0, b]); } while (post.length && rnd() < 0.6) { const [to, g] = post.splice(Math.floor(rnd() * post.length), 1)[0]; if (rnd() < 0.3) continue; if (to) b = later(b, g)!; else a = later(a, g)!; } } a = later(a, b)!; b = later(b, a)!; assert.deepEqual(a, b); assert.equal(new Set(a.moves.map((m) => m % 100)).size, a.moves.length); }
// Every panel, from the floor, by pressing the buttons: run under it, jump, hold, climb, smack range.
const none: Press = { x: 0, y: 0, jump: false, hold: false, hit: false }; let slow = 0;
const run = (c: Climber, f: (t: number) => Partial<Press>, till: () => boolean, max: number, what: string) => { let t = 0; while (!till()) { step(c, { ...none, ...f(t) }, null, 1 / 120); t += 1 / 120; assert(t < max, `${what}: too slow (${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.on})`); } return t; };
for (let i = 0; i < 18; i++) { const c = newClimber(0), s = spot(i); let first = true; let t = run(c, () => { const j = first; first = false; return { jump: j }; }, () => c.on === 1, 1, "jump"); t += run(c, () => ({ hold: canHold(c) }), () => c.on === 2, 1, "grab"); t += run(c, () => ({ x: (s.x - c.x) * 2, y: (s.y - 0.72 - c.y) * 2 }), () => nearest(c.x, c.y) === i && Math.hypot(s.x - c.x, s.y - 0.72 - c.y) < 0.5, 6, `panel ${i}`); slow = Math.max(slow, t); step(c, { ...none, hold: true }, null, 1 / 120); assert.equal(c.on, 1, "hold again lets go"); t = run(c, () => ({}), () => c.on === 0, 3, "fall"); }
{ const c = newClimber(0); run(c, () => ({ x: Math.sign(DOOR - c.x) }), () => atDoor(c), 4, "door"); assert(!canHold({ ...c, y: 3 }), "no mesh at the door"); for (let k = 0; k < 400; k++) step(c, { ...none, x: 1 }, null, 1 / 60); assert(c.x < 10.6); }
{ const c = newClimber(0); step(c, { ...none, hold: true }, null, 1 / 60); assert.equal(c.on, 0, "too low to grab from the floor"); c.on = 2; c.y = 4; step(c, none, null, 1 / 60, true); assert.equal(c.on, 1, "thrown off when it is lost"); }
// The team's bag: one for everybody. A hut fills it once, however often the news comes; using one takes one out; two phones never lose or double anything.
{ const won = ["life", "wing", "bean", "wing"] as const; let t = fillBag(newTrip(), [...won], 77); t = fillBag(t, [...won], 77); assert.deepEqual(bagOf(t), { bean: 1, chilli: 0, wing: 2, pebble: 0 }); assert.equal(livesIn([...won]), 1);
  const a = spend(t, "wing", 0), b = spend(t, "wing", 3); assert.equal(bagOf(a).wing, 1); assert.deepEqual(join(a, b), join(b, a)); assert.equal(bagOf(join(a, b)).wing, 0, "each took one at the same moment"); assert.equal(bagOf(join(join(a, b), a)).wing, 0); const late = fillBag(b, ["wing", "wing"], 78); assert.equal(bagOf(join(late, a)).wing, 2);
  const me = { h: 1, p: "" as import("../../lib/mb/sim").Power }; assert.deepEqual(putOn(me, "wing"), { h: 2, p: "wing" }, "small, and straight into the suit"); assert.deepEqual(putOn(me, "bean"), { h: 2, p: "" }); assert.equal(putOn({ h: 2, p: "" as const }, "bean"), null); assert.equal(putOn({ h: 2, p: "wing" as const }, "wing"), null); }
const x = Float32Array.from({ length: 1920 * 8 }, (_, i) => 0.3 * Math.sin(i * 0.17) + 0.15 * Math.sin(i * 0.61)), st = { p: 0, i: 0 }; let e = 0, s = 0;
for (let k = 0; k < 8; k++) { const part = x.subarray(k * 1920, (k + 1) * 1920), from = { ...st }, b = squeeze(part, st); if (k % 3 === 1) continue; const y = open(b, from); for (let i = 200; i < 1920; i++) { e += (part[i] - y[i]) ** 2; s += part[i] ** 2; } }
const db = 10 * Math.log10(s / e); assert(db > 20, `voice ${db} dB`);
console.log(`ok gate: ${all} won, ${lost} lost, up to ${Math.max(...most.values())} of one thing; slowest panel ${slow.toFixed(1)} s from the floor; voice ${db.toFixed(0)} dB with every third packet lost`);
