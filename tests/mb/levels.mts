/** Plays every level by searching real moves: the bell and all three seeds must be reachable by one player, with no power-ups. */
import assert from "node:assert/strict";
import { LEVELS } from "../../lib/mb/levels";
import { World, type Input } from "../../lib/mb/sim";
const only = process.argv[2], FOES = process.argv[3] === "foes"; // "foes": with every enemy in, and never touching one; the bell only
 const T: Input[] = [[1, 1, 1, 0], [1, 0, 1, 0], [-1, 1, 1, 0], [-1, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0, 0], [1, 1, 0, 0], [0, 0, 0, 1]].map(([x, j, r, d]) => ({ x, jump: !!j, run: !!r, down: !!d })); const N = 12;
let bad = 0;
for (const lv of LEVELS) {
  if (only && +only !== lv.id + 1) continue; assert.equal(lv.seeds.length, 3, lv.name); for (const r of lv.g) assert.ok(r.length === lv.w && r.every((c) => typeof c === "string"));
  const w = new World({ ...lv, foes: FOES ? lv.foes : [], boss: undefined, g: lv.g.map((r) => r.map((c) => (c === "G" || c === "K" ? " " : c))) }, [0], 1), p = w.p[0]; let seeds = 0, goal = false, far = 0, n = 0;
  type S = { p: typeof p; t: number; pots: string[] }; const seen = new Set<string>(); const key = () => `${Math.round(p.x * 2)},${Math.round(p.y * 2)},${Math.round(p.vx / 5)},${Math.round(p.vy / 6)},${p.ground ? 1 : 0}${p.held ? 1 : 0},${Array.from(w.marks).filter((m) => m[0] === "p").length}${FOES ? "," + (Math.floor(w.t * 2) % 8) : ""}${lv.lifts.some((l) => p.x > l.x - 8 && p.x < l.x + l.dx + 11) ? "," + (Math.floor(w.t * 1.6) % 24) : ""}`;
  const q: S[][] = Array.from({ length: lv.w + 2 }, () => []); q[4].push({ p: { ...p, held: false }, t: 0, pots: [] }); const end = Date.now() + 45000; let hi = 4, back = 0;
  while (Date.now() < end && !(goal && (FOES || seeds === 7))) {
    let s: S | undefined; // mostly push on; now and then look behind
    if (!goal && n % 3) { for (let i = hi; i >= 0 && !s; i--) s = q[i].pop(); } else { for (let i = 0; i <= lv.w && !s; i++) { back = (back + 1) % (lv.w + 1); s = q[back].shift(); } } if (!s) { for (let i = 0; i <= lv.w && !s; i++) s = q[i].pop(); } if (!s) break; n++;
    for (const k of T) {
      Object.assign(p, s.p); w.t = s.t; w.marks.clear(); w.items.clear(); w.deadAt.clear(); w.lamp = -1; w.won = 0; for (const m of s.pots) w.marks.add(m); w.seeds = 0; w.falls = 0; const hp = p.hearts;
      for (let i = 0; i < N && !p.out; i++) w.step(() => k); w.fx.length = 0; w.news.length = 0; seeds |= w.seeds; if (w.won) goal = true; if (p.out || p.hearts < hp || w.won) continue; p.power = ""; p.hearts = 3; p.inv = 0; const c = key(); if (seen.has(c)) continue; seen.add(c); if (p.x > far) far = p.x; const cell = Math.floor(p.x); hi = Math.max(hi, cell); q[cell].push({ p: { ...p }, t: w.t, pots: Array.from(w.marks).filter((m) => m[0] === "p") });
    }
  }
  const ok = goal && (FOES || seeds === 7); if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${lv.id + 1} ${lv.name}: ${lv.w} long · bell ${goal ? "yes" : `NO (got to ${far.toFixed(0)}, bell at ${lv.goal.x})`} · seeds ${[0, 1, 2].map((i) => (seeds & (1 << i) ? "✓" : `✗(${lv.seeds[i].x},${lv.seeds[i].y})`)).join(" ")} · ${n} tries`);
}
assert.equal(bad, 0);
