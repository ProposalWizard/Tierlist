/** Round 7: the trellis games can be played through by climbing, for one and two players, and the squeezed voice survives lost packets. Run: npx tsx tests/mb/trellis.mts */
import assert from "node:assert/strict";
import { table, type Game } from "../../lib/mb/map";
import { climb, nearest, spot, type Climber } from "../../lib/mb/trellis";
import { open, squeeze } from "../../lib/mb/relay";
const man = (x: number): Climber => ({ x, y: -4, vx: 0, vy: 0, dir: 1, hit: 0, far: 0 });
let slow = 0;
for (const kind of ["pairs", "gift"] as const) for (const players of [1, 2]) for (let seed = 1; seed <= 40; seed++) {
  const g: Game = { kind, seed: seed * 7919, moves: [] }, n = table(g, players).pots.length, p = [man(-1), man(1)].slice(0, players); let turns = 0, r = seed * 7919; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
  while (!table(g, players).over) {
    const t = table(g, players), free = t.won.map((w, i) => (w < 0 && !t.up.includes(i) ? i : -1)).filter((i) => i >= 0), want = free[Math.floor(rnd() * free.length)], s = spot(want, n); let time = 0;
    while (nearest(p[t.turn].x, p[t.turn].y, n) !== want || Math.hypot(p[t.turn].x - s.x, p[t.turn].y - s.y) > 0.7) { p.forEach((c, i) => climb(c, i === t.turn ? { x: (s.x - c.x) * 3, y: (s.y - c.y) * 3, hit: false } : { x: Math.sin(time * 3), y: Math.cos(time * 2), hit: false }, p[1 - i] ?? null, n, 1 / 60)); time += 1 / 60; assert(time < 12, `${kind} ${players}p seed ${seed}: cannot reach disc ${want}`); }
    slow = Math.max(slow, time); g.moves.push(t.turn * 100 + want); assert(++turns < 900, "never ends");
  }
}
const x = Float32Array.from({ length: 1920 * 8 }, (_, i) => 0.3 * Math.sin(i * 0.17) + 0.15 * Math.sin(i * 0.61)), st = { p: 0, i: 0 }; let e = 0, s = 0;
for (let k = 0; k < 8; k++) { const part = x.subarray(k * 1920, (k + 1) * 1920), from = { ...st }, b = squeeze(part, st); if (k % 3 === 1) continue; const y = open(b, from); for (let i = 200; i < 1920; i++) { e += (part[i] - y[i]) ** 2; s += part[i] ** 2; } }
const db = 10 * Math.log10(s / e); assert(db > 20, `voice ${db} dB`);
console.log(`ok trellis: 160 games finished, longest climb ${slow.toFixed(1)} s; voice ${db.toFixed(0)} dB with every third packet lost`);
