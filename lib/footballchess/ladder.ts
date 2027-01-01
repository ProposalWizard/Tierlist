/** The regulars at the park table, gentlest first. Made up, every one. */
import { GOAL, PASSES, copy, from, legal, play, to, type Game } from "./rules";
import { Thinker, chance, type Limits } from "./think";

export interface Rival { name: string; line: string; /** the man on his card */ face: 1 | 2 | 3 | 4 | 5 | 6; depth: number; nodes: number; /** how far from the best move he may stray */ stray: number; /** how often he does not see a goal coming, either way */ blind: number }
export const RIVALS: Rival[] = [
  { name: "Little Ned", line: "Learnt it this morning.", face: 5, depth: 1, nodes: 3000, stray: 260, blind: 0.6 },
  { name: "Doreen", line: "Plays while her tea cools.", face: 1, depth: 1, nodes: 4000, stray: 150, blind: 0.35 },
  { name: "The Postman", line: "Always in a hurry.", face: 3, depth: 1, nodes: 6000, stray: 80, blind: 0.15 },
  { name: "Big Clive", line: "Takes everything he can.", face: 2, depth: 2, nodes: 10000, stray: 60, blind: 0.05 },
  { name: "Miss Abara", line: "Never plays the same way twice.", face: 4, depth: 2, nodes: 20000, stray: 30, blind: 0 },
  { name: "The Twins", line: "Two heads, one board.", face: 5, depth: 3, nodes: 40000, stray: 18, blind: 0 },
  { name: "The Professor", line: "Has written a book about it.", face: 4, depth: 5, nodes: 90000, stray: 8, blind: 0 },
  { name: "Old Walter", line: "Has not lost since the bandstand burnt down.", face: 6, depth: 12, nodes: 260000, stray: 0, blind: 0 },
];
const SURE = 29000;
/** One move for the side to play. `ms` is the most he may take: he answers with the best he has by then. */
export function choose(T: Thinker, g: Game, r: Rival, past: number[], rnd: () => number = Math.random, ms = 700): number {
  const all = legal(g); if (all.length === 1) return all[0]; const mine = (g.men[g.ball] >> 3) === g.turn, asleep = rnd() < r.blind; const o: Limits = { depth: r.depth, nodes: r.nodes, ms, past, wide: r.stray };
  const l = T.rank(g, o); if (!l.length) return all[0];
  if (asleep) { // he misses it: his own goal, or yours
    const plain = l.filter((x) => to(x.m) < GOAL && (mine || x.v < SURE)); if (mine && l[0].v >= SURE && plain.length) return plain[Math.floor(rnd() * plain.length)].m; if (!mine && chance(g.men, g.ball, PASSES)) return l[Math.floor(rnd() * l.length)].m;
  }
  if (l[0].v >= SURE) return l[0].m; const good = l.filter((x) => x.v >= l[0].v - r.stray && x.v > -SURE); return (good.length ? good[Math.floor(rnd() ** 1.4 * good.length)] : l[0]).m;
}
/** The positions of this kick-off so far, for `past`. */
export function history(T: Thinker, start: Game, moves: number[]): number[] { const g = copy(start); let out: number[] = []; for (const m of moves) { if (!g.passed) { if (!g.clock) out = []; out.push(T.keyOf(g)); } play(g, m); } if (!g.passed) { if (!g.clock) out = []; out.push(T.keyOf(g)); } return out; }
export { from };
