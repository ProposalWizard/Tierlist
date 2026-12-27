/** Two players, one pot: two things come out, and what you see is what is there on both phones (Mikey and Leo, 28 Dec 2026: he ran through it and it stayed on Leo's screen). */
import assert from "node:assert/strict"; import { LEVELS } from "../../lib/mb/levels"; import { World, type Input } from "../../lib/mb/sim";
const K = (o: Partial<Input> = {}) => ({ x: 0, jump: false, run: false, down: false, ...o }) as Input; const lv = LEVELS.find((l) => l.g.some((r) => Array.from(r as ArrayLike<string>).includes("B")))!; let pot = [0, 0]; lv.g.forEach((r, y) => Array.from(r as ArrayLike<string>).forEach((c, x) => { if (c === "B" && !pot[0]) pot = [x, y]; })); const [X, Y] = pot;
for (const late of [0, 6, 30, 90]) for (const who of ["one each", "one takes both", "both at once"]) {
  const a = new World(lv, [0], 2), b = new World(lv, [1], 2); a.p[0].x = b.p[0].x = 2; a.p[1].x = b.p[1].x = 2; const q: { at: number; to: World; m: string; by: number }[] = []; let n = 0;
  const go = (f: number) => { for (let i = 0; i < f; i++) { n++; a.step(() => K()); b.step(() => K()); for (const m of a.takeNews()) q.push({ at: n + late, to: b, m, by: 0 }); for (const m of b.takeNews()) q.push({ at: n + late, to: a, m, by: 1 }); for (const x of q.filter((x) => x.at === n)) x.to.mark(x.m, x.by); } };
  const put = (w: World, i: 0 | 1, id: string) => { const o = w.rolling.get(id), p = w.p[i]; if (!o) return; p.x = o.x; p.y = o.y; p.vy = 0; p.vx = 0; }, away = () => { a.p[0].x = b.p[1].x = 2; };
  go(5); const T = Math.round(a.t * 100); for (const m of [`v${X},${Y},1,0,${T}`, `p${X},${Y}`]) a.mark(m); go(50 + late); const I = `i${X},${Y}`, J = `j${X},${Y}`; assert.deepEqual(Array.from(a.items.keys()), [I, J]); assert.deepEqual(Array.from(b.items.keys()), [I, J], "both phones show both"); assert.ok(a.rolling.get(I)!.vx * a.rolling.get(J)!.vx < 0, "one each way");
  a.p[0].hearts = 1; b.p[1].hearts = 1; const seen = [a.p[0].hearts, b.p[1].hearts];
  put(a, 0, I); if (who === "both at once") put(b, 1, I); go(3); away(); go(late + 2); assert.ok(a.p[0].hearts > seen[0]);
  if (who === "both at once") { if (late > 3) assert.ok(b.p[1].hearts > seen[1], "both keep it"); }
  else { assert.deepEqual(Array.from(a.items.keys()), [J], "gone for the one who took it"); assert.deepEqual(Array.from(b.items.keys()), [J], "and gone on the friend's screen"); if (who === "one each") { put(b, 1, J); go(3); assert.ok(b.p[1].hearts > seen[1]); } else { const h = a.drops; put(a, 0, J); go(3); assert.ok(a.p[0].hearts > 1 || a.drops > h); assert.equal(b.p[1].hearts, 1); } away(); go(late + 2); }
  if (who !== "both at once" || late > 3) { assert.equal(a.items.size, 0, `${who}, ${late}: nothing left`); } assert.deepEqual(Array.from(a.items.keys()), Array.from(b.items.keys()), "the same on both phones");
}
const solo = new World(lv, [0], 1); solo.mark(`p${X},${Y}`); assert.equal(solo.items.size, 1, "alone: one"); console.log("mb share: ok");
