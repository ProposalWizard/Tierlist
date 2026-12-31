/** Two phones that stop and start together (Leo, 28 Dec 2026: "one player pausing pauses for both"), over a line that loses one word in eight. npx tsx tests/mb/lock.mts */
import assert from "node:assert/strict"; import { COUNT, Duo } from "../../lib/mb/duo"; import type { Wire } from "../../lib/gaffers/net/room";
let T = 0, sd = 5, cut = false; const rnd = () => (sd = (Math.imul(sd, 1103515245) + 12345) >>> 0) / 4294967296; let q: { at: number; to: Tin; m: string }[] = [], tins: Tin[] = [];
class Tin implements Wire { onMessage = (_: unknown) => {}; onState: Wire["onState"] = () => {}; constructor() { tins.push(this); } send(m: unknown) { if (!cut) for (const o of tins) if (o !== this && rnd() >= 0.12) q.push({ at: T + 40 + rnd() * 80, to: o, m: JSON.stringify(m) }); } wake() {} close() { tins = tins.filter((x) => x !== this); } }
class Phone { tin = new Tin(); d: Duo; ready = true; constructor(id: string) { this.d = new Duo("BCDFG", id, this.tin, id, 7, () => T); this.tin.onState("on"); } frame(dt: number) { this.d.tick(dt); const w = this.d.w; if (!w) return; if (this.ready) this.d.loaded = true; if (this.d.frozen) return; w.run(dt, () => ({ x: 0, jump: false, run: false, down: false }), this.d.rate); w.takeFx(); } get t() { return this.d.w!.t; } }
const run = (ps: Phone[], ms: number) => { const e = T + ms; while (T < e) { T += 1000 / 60; const due = q.filter((x) => x.at <= T); q = q.filter((x) => x.at > T); for (const x of due) if (tins.includes(x.to)) x.to.onMessage(JSON.parse(x.m)); for (const p of ps) p.frame(1 / 60); } };
const near = (s: string) => assert.ok(Math.abs(a.t - b.t) < 0.25, `${s}: clocks ${a.t.toFixed(2)} ${b.t.toFixed(2)}`);
const a = new Phone("aaa"); let b = new Phone("bbb"); run([a, b], 3000);
// The slow phone holds the quick one at the start.
b.ready = false; a.d.play(16); run([a, b], 4000); assert.ok(a.t < 0.05 && b.t < 0.05, "nobody starts early"); b.ready = true; run([a, b], 3000); assert.ok(a.t > 1.5); near("start");
// Either one stops both; either one starts both; then the same count for both.
for (const [x, y] of [[a, b], [b, a]]) { x.d.pause(true); run([a, b], 900); assert.ok(a.d.hold[1] && b.d.hold[1] && a.d.hold[2] === x.d.me); const ta = a.t, tb = b.t; run([a, b], 8000); assert.equal(a.t, ta); assert.equal(b.t, tb); y.d.pause(false); run([a, b], 500); assert.ok(a.d.count > 0 && b.d.count > 0, "both count"); assert.ok(Math.abs(a.d.count - b.d.count) < 700); assert.equal(a.t, ta); run([a, b], COUNT + 2500); assert.ok(a.t > ta + 1.5); near("after a pause"); }
// Both at once, and hammering it: they always end up the same.
a.d.pause(true); b.d.pause(true); run([a, b], 900); assert.ok(a.d.hold[1] && b.d.hold[1]); assert.deepEqual([a.d.hold[0], a.d.hold[1]], [b.d.hold[0], b.d.hold[1]]); for (let i = 0; i < 30; i++) { (rnd() < 0.5 ? a : b).d.pause(rnd() < 0.5); run([a, b], rnd() * 200); } run([a, b], 2500); assert.equal(a.d.hold[1], b.d.hold[1], "never one stopped and one playing"); a.d.pause(false); b.d.pause(false); run([a, b], 5000); assert.ok(!a.d.frozen && !b.d.frozen); near("after hammering");
// The line drops: both wait, and go on by themselves when it is back.
cut = true; run([a, b], 4500); assert.ok(a.d.lost && b.d.lost); const ta = a.t; run([a, b], 20000); assert.equal(a.t, ta); cut = false; run([a, b], 6000); assert.ok(!a.d.frozen && !b.d.frozen && a.t > ta); near("line back");
// One chose to play on: the other catches up with them, whichever of the two it was.
for (const [x, y] of [[a, b], [b, a]]) { cut = true; run([a, b], 4500); x.d.playOn(); const was = y.t; run([a, b], 6000); assert.ok(x.t > was + 4 && y.t === was); cut = false; run([a, b], 7000); near("caught up"); assert.ok(!x.d.alone, "locked together again"); }
// Leaves for good, then comes back into the same place.
b.d.leave(); run([a], 1500); assert.ok(a.d.lost && a.d.frozen); b = new Phone("bbb"); run([a, b], 9000); assert.ok(b.d.w && !a.d.frozen && !b.d.frozen); near("came back");
// He stopped the game and then closed it: playing on really plays on.
b.d.pause(true, 1); run([a, b], 700); b.d.leave(); run([a], 800); a.d.playOn(); { const was = a.t; run([a], 5000); assert.ok(a.t > was + 2); } b = new Phone("bbb"); run([a, b], 9000); assert.ok(!a.d.frozen && !b.d.frozen); near("back after that");
// A pause does not leak into the next place, and rubbish is dropped.
a.d.pause(true); run([a, b], 800); b.d.toMap(); run([a, b], 1500); a.d.play(17); run([a, b], 3500); assert.ok(!a.d.hold[1] && !b.d.hold[1] && a.t > 1); for (const hd of [null, 1, [9, 1], ["x", 1, 0, 0], [NaN, 1, 0, 0]]) a.tin.onMessage({ k: "s", f: "bbb", to: "aaa", q: a.d.q, t: 1, i: 0, m: [], g: 0, z: 0, ld: 1, hd }); assert.ok(!a.d.hold[1]);
console.log("mb lock: ok"); process.exit(0);
