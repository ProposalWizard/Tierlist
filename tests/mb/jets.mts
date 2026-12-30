/**
 * Every water jet, ridden by plain players who only hold right and jump, small and tall, whenever they happen to
 * arrive (Mikey, 26 Dec 2026: "I can get really close, but I can't actually get it"). worlds.mts proves a place CAN
 * be done; this proves a normal person does it.   npx tsx tests/mb/jets.mts
 */
import assert from "node:assert/strict";
import { LEVELS, OLD } from "../../lib/mb/levels"; import { REST, World } from "../../lib/mb/sim";
type How = { name: string; go: (p: { x: number; y: number; vy: number }, top: number, i: number, s: { off: number }) => { x: -1 | 0 | 1; jump: boolean } };
const HOW: How[] = [
  { name: "holds jump, leans right near the top", go: (p, top, i, s) => { if (p.y > top - 2.5 && !s.off) s.off = i; return { x: s.off && i > s.off + 18 ? 1 : 0, jump: i % 400 > 5 }; } },
  { name: "taps jump at the top", go: (p, top, i, s) => { if (p.y > top - 2 && !s.off) s.off = i; const u = s.off ? i - s.off : 0; return { x: u > 8 ? 1 : 0, jump: u ? u > 14 : false }; } },
  { name: "rides up, then just walks off", go: (p, top, i, s) => { if (p.y > top - 1.2 && !s.off) s.off = i; return { x: s.off && i > s.off + 24 ? 1 : 0, jump: s.off ? true : i % 60 > 40 }; } },
];
/** the middle of the first place to stand beyond the water: people look where they land */ const pad = (w: World, x0: number, y0: number) => { const on = (x: number, y: number) => w.solid(x, y) || w.tile(x, y) === "="; x0 = Math.ceil(x0); while (w.tile(x0, y0) === "=") x0++; for (let x = x0; x < w.lv.w; x++) for (let y = w.lv.h - 1; y > 2; y--) if (y < y0 + 12 && on(x, y - 1) && !on(x, y)) { let e = x; while (e < x + 5 && on(e + 1, y - 1)) e++; return { x0: x, x: (x + e + 1) / 2, y }; } return { x0, x: x0, y: y0 }; };
let worst = 1, hard = 0; /* beside flames you have to wait for your moment, so those may be harder */ for (const n of [1, 5, 9]) { const lv = { ...LEVELS[OLD + n], foes: [] }; for (const [k, j] of lv.jets!.entries()) { if (j.kind !== "lift" || j.cap) continue; /* a lid carries you: round13 */ for (const run of [false, true]) for (const how of HOW) { let ok = 0, all = 0; for (const big of [1, 2]) for (let w0 = 0; w0 < j.every; w0 += 0.25) {
  const w = new World(lv, [0], 1), p = w.p[0], st = { off: 0 }; w.t = w0 + 20; p.x = j.x + j.w / 2; p.y = j.y; p.hearts = big; all++; let done = false, wet = false; for (let i = 0; i < 9 * 120 && !done && !p.out; i++) { const c = how.go(p, j.y + j.h, i, st), to = pad(w, j.x + j.w + 1, j.y - 1), aim = to.x; if (st.off && !p.ground && p.x > aim - p.vx * 0.12) c.x = p.vx > 2 && p.x > aim ? -1 : 0; if (p.swim) { c.jump = i % 24 < 6; c.x = i > 60 ? 1 : 0; wet = true; } else if (wet && !st.off) c.x = 1; /* out of a pool: keeps pushing the way he was going */ w.step(() => ({ ...REST, ...c, run })); if (st.off && p.ground && p.x < to.x0 - 0.35) st.off = 0; done = p.rang > 0 || (p.ground && p.x > to.x0 - 0.35 && p.y >= Math.min(j.y - 3, to.y)) || (p.jet && p.x > to.x0 - 0.35) /* or riding the next one */; } if (done) ok++; }
  const r = ok / all; worst = Math.min(worst, r); const fire = lv.jets!.some((q) => q.kind === "burn" && q.x > j.x && q.x < j.x + 10), need = fire ? 0.5 : 0.85; if (r < need) hard++; if (r < need || process.env.ALL) console.log(`${r < need ? "HARD" : "ok  "} place ${n + 1} jet ${k} ${run ? "running" : "walking"}, ${how.name}: ${ok}/${all}`); } } }
console.log(`mb jets: the hardest is done ${Math.round(worst * 100)}% of the time`); assert.equal(hard, 0); process.exit(0);
