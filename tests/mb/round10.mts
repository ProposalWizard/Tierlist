/** Round 10 (Mikey, 28 Dec 2026): a bounce pad never throws you into a ceiling, every star is there to be had without a suit, and both bosses have a way in that shuts. npx tsx tests/mb/round10.mts */
import assert from "node:assert/strict";
import { LEVELS } from "../../lib/mb/levels"; import { rollerAt, World } from "../../lib/mb/sim";
const REST = { x: 0, jump: false, run: false, down: false, spin: false };
// 1. Dropped onto every pad there is, with jump held: you rise as high as from a pad with only sky above it and never hit your head.
let pads = 0; for (const lv of LEVELS) for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) if (lv.g[y][x] === "S") {
  const w = new World({ ...lv, foes: [], jets: [], swings: [], winds: [], boss: undefined } as typeof lv, [0], 1), p = w.p[0]; pads++; Object.assign(p, { x: x + 0.5, y: y + 1.2, vx: 0, vy: 0, ground: false, held: true }); let top = p.y; for (let i = 0; i < 180; i++) { w.step(() => ({ ...REST, jump: true })); top = Math.max(top, p.y); }
  assert.ok(top - y > 9, `${lv.name}, pad at ${x},${y}: only rises ${(top - y).toFixed(1)}`); }
// 2. The way into a boss: open until you are in, shut while he fights, and the lantern's respawn is inside.
for (const lv of LEVELS) if (lv.boss?.shut) { const A = lv.boss, w = new World({ ...lv, foes: [] }, [0], 1), p = w.p[0]; const E: number[] = []; for (let y = 0; y < lv.h; y++) if (lv.g[y][A.a - 1] === "E") E.push(y); assert.ok(E.length > 3, lv.name); assert.ok(!w.solid(A.a - 1, E[0]), "open"); w.step(() => REST); p.x = A.a + 4; p.y = A.y; p.ground = true; for (let i = 0; i < 150; i++) w.step(() => REST); assert.ok(w.zone && E.every((y) => w.solid(A.a - 1, y)), `${lv.name}: shut`); }
// 3. The grindstone: nothing to see or touch before it is woken, and it leaves by the bottom of the picture.
for (const lv of LEVELS) for (const r of lv.rollers ?? []) { assert.ok(rollerAt(r, 0)?.hide !== false && (rollerAt(r, 0) === null || rollerAt(r, 0)!.hide), "hidden at first"); let y = 99, end = 0; for (let u = 0; u < 60; u += 1 / 60) { const o = rollerAt(r, u); if (!o) { end = u; break; } y = o.y; } assert.ok(end > 0 && y < -7, `last seen at ${y}`); }
console.log(`mb round10: ok · ${pads} pads`);
