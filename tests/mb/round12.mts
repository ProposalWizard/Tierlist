/** Round 12 (Mikey, 29 Dec 2026, "do it all"): the new pieces of the eight-worlds plan, each tried by hand in the real places. npx tsx tests/mb/round12.mts */
import assert from "node:assert/strict";
import { LEVELS } from "../../lib/mb/levels"; import { Make } from "../../lib/mb/make"; import { liftAt, World, type Input } from "../../lib/mb/sim";
const K = (o: Partial<Input>): Input => ({ x: 0, jump: false, run: false, down: false, spin: false, ...o });
const go = (w: World, s: number, k: (i: number) => Partial<Input>, each?: () => void) => { for (let i = 0; i < s * 120; i++) { w.step(() => K(k(i / 120))); each?.(); } };
const top = (lv: { g: string[][] | string[]; h: number }, x: number) => { let y = 0; while (y < lv.h && lv.g[y][x] !== " ") y++; return y; };
const flat = (f?: (m: Make) => void, seats = [0]) => { const m = new Make(30); m.land(90, 3); f?.(m); m.goal = { x: 88.5, y: 3 }; return new World(m.done(0, "t", "cave"), seats as [0], seats.length as 1); };
// 1. Pea Pod Row: slide from the very top of the highest hill, through the crates, and the second seed is yours. Walking up to them does nothing.
{ const lv = LEVELS[16], s = lv.seeds[1]; let b = s.x; for (let x = s.x - 60; x < s.x; x++) if (top(lv, x) > top(lv, b)) b = x; for (const slide of [true, false]) { const w = new World({ ...lv, foes: [] }, [0], 1), p = w.p[0]; Object.assign(p, { x: b + 1, y: top(lv, b) + 0.1 }); go(w, 8, () => ({ x: 1, run: true, down: slide && p.x > b + 5 })); assert.equal(!!(w.seeds & 2), slide, `slide ${slide}: got to ${p.x.toFixed(1)}`); } }
// 2. The Water Butt: touch the plug, the water goes, the hatch opens, and another phone sees the same from the same words.
{ const lv = LEVELS[21], mk = () => new World({ ...lv, foes: [] }, [0, 1], 2), a = mk(), c = mk(), p = a.p[0], q = lv.pulls![0]; assert.equal(q.look, "plug"); const [x, y] = lv.doors!.find((d) => d.pull === 0)!.tiles[0]; assert.ok(a.solid(x, y)); Object.assign(p, { x: q.x + 1.5, y: q.y + 1 }); const h0 = a.lv.waters[0].h; go(a, 10, () => ({}), () => { for (const n of a.takeNews()) c.mark(n, 1); c.step(() => K({})); }); assert.ok(a.pullAt[0] > 0 && !a.solid(x, y) && !c.solid(x, y)); assert.ok(h0 > 20 && a.lv.waters[0].h < 2, `water ${a.lv.waters[0].h}`); assert.ok(Math.abs(a.lv.waters[0].h - c.lv.waters[0].h) < 0.2); }
// 3. A great stone: three slams alone, one together.
{ let i = 0; const w = flat((m) => { i = m.pull("stone", 30, 3, 3); }), p = w.p[0]; for (let n = 1; n <= 3; n++) { Object.assign(p, { x: 31.5, y: 3 }); go(w, 1.6, (t) => ({ jump: t > 0.1 && t < 0.4, down: t > 0.5 && t < 0.7 })); assert.equal(w.pulled(i), n === 3, `slam ${n}`); } }
// 4. A ride waits for you, goes its way, and carries you.
{ const w = flat((m) => m.rideOn("cart", [[30, 5], [50, 9], [70, 5]], 6, 4)), p = w.p[0]; const X = () => liftAt(w.lv.lifts[0], w.t).x, x0 = X(); go(w, 2, () => ({})); assert.equal(X(), x0, "waits"); Object.assign(p, { x: x0 + 2, y: 5.4, vy: 0 }); go(w, 5, () => ({})); assert.ok(X() > x0 + 12 && p.x > x0 + 12 && !p.out, `ride ${X().toFixed(1)} him ${p.x.toFixed(1)}`); }
// 5. Thrown while standing still: straight up, and high enough for the friends' ledge.
{ const w = flat((m) => m.land(1, 3), [0, 1]), [p, q] = w.p; Object.assign(p, { x: 20, y: 3 }); Object.assign(q, { x: 20.8, y: 3 }); let best = 0; for (let i = 0; i < 480; i++) { w.step((id) => (id === 0 ? K({ act: i > 30 && i < 40, spin: i > 100 && i < 110 }) : K({}))); best = Math.max(best, q.y); } assert.ok(best > 8.5, `thrown to ${best.toFixed(1)}`); assert.ok(Math.abs(q.x - p.x) < 2); }
// 6. Every place of World 1 before the castle has something for friends, and a stone that one can break too.
for (const lv of LEVELS.slice(16, 23)) { assert.ok(lv.duets.length || lv.pulls?.some((q) => q.look === "stone"), lv.name); assert.ok(lv.pulls!.some((q) => q.look === "stone"), lv.name); }
assert.deepEqual(LEVELS.slice(16, 24).map((l) => !!l.sly), [false, false, true, true, false, false, false, false]);
console.log("mb round 12: ok");
