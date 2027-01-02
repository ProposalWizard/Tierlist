/** "Score in two": you play a turn, he answers however he likes, and you score. Proven by trying everything. */
import { GOAL, MOUTH, PASSES, SQ, W, from, kindOf, legal, man, sideOf, to, type Kind, type Pos, type Side } from "./rules";
import { chance } from "./think";

/** Puzzles have no clock: nobody goes off. */
const NEVER = -100000;
const LETTERS = " KSWPTF";
/** a position as a short word: each man a letter (yours large) and his square, then the ball's square */
export function write(p: Pick<Pos, "men" | "ball">): string { let s = ""; for (let q = 0; q < SQ; q++) { const m = p.men[q]; if (m) { const c = LETTERS[kindOf(m)]; s += (sideOf(m) ? c.toLowerCase() : c) + String(q).padStart(2, "0"); } } return s + String(p.ball).padStart(2, "0"); }
export function read(s: string): Pos { const men = new Int8Array(SQ); for (let i = 0; i + 2 < s.length; i += 3) { const c = s[i], k = LETTERS.indexOf(c.toUpperCase()); men[Number(s.slice(i + 1, i + 3))] = man(c === c.toUpperCase() ? 0 : 1, k as Kind); } return { men, ball: Number(s.slice(-2)), turn: 0, passed: 0, clock: NEVER, gone: 0 }; }
/** the same position with the sides and the ends changed over */
export function swap(p: Pos): Pos { const men = new Int8Array(SQ); for (let q = 0; q < SQ; q++) if (p.men[q]) men[SQ - 1 - q] = p.men[q] ^ 8; return { men, ball: SQ - 1 - p.ball, turn: (1 - p.turn) as Side, passed: p.passed, clock: p.clock, gone: p.gone }; }

export interface Turn { moves: number[]; end: Pos }
/** plays a move that is not a goal */
export function after(p: Pos, m: number): Pos { const f = from(m), t = to(m), me = p.men[f], o = p.men[t]; if (o && o >> 3 === me >> 3) return { ...p, ball: t, passed: p.passed + 1 }; const men = p.men.slice(); men[f] = 0; men[t] = me; return { men, ball: p.ball === f ? t : p.ball, turn: (1 - p.turn) as Side, passed: 0, clock: p.clock, gone: p.gone }; }
/** every whole turn (passes, then a run) that is not a goal, one for each way things can stand afterwards; tackles first */
export function turns(p: Pos): Turn[] { const seen = new Set<string>(), out: Turn[] = []; const go = (q: Pos, had: number[]) => { for (const m of legal(q)) { if (to(m) >= GOAL) continue; const n = after(q, m); if (n.turn === q.turn) { go(n, [...had, m]); continue; } const k = write(n); if (seen.has(k)) continue; seen.add(k); out.push({ moves: [...had, m], end: n }); } }; go(p, []); const hot = (t: Turn) => (sideOf(t.end.men[t.end.ball]) === p.turn ? (sideOf(p.men[p.ball]) === p.turn ? 1 : 2) : 0); return out.sort((a, b) => hot(b) - hot(a)); }
const on = (p: Pos, s: Side) => sideOf(p.men[p.ball]) === s && chance(p.men, p.ball, PASSES);
/** After this, does he who just played score within `n` more turns whatever the other does? */
export function holds(end: Pos, n: number): boolean { const me = (1 - end.turn) as Side; if (on(end, end.turn)) return false; for (const r of turns(end)) if (!on(r.end, me) && (n <= 1 || !winners(r.end, n, true).length)) return false; return true; }
/** The first turns that force a goal in `n` (2 or 3) turns; `one` = stop at the first found. */
export function winners(p: Pos, n: number, one = false): Turn[] { const out: Turn[] = []; for (const t of turns(p)) if (holds(t.end, n - 1)) { out.push(t); if (one) break; } return out; }
/** The one solution, or null when there is a quicker goal, none, or more than one. */
export function only(p: Pos, n: number): Turn | null { if (on(p, p.turn)) return null; if (n > 2 && winners(p, n - 1, true).length) return null; let got: Turn | null = null; for (const t of turns(p)) if (holds(t.end, n - 1)) { if (got) return null; got = t; } return got; }
/** His most stubborn answer: one that makes you see the most (fewest ways left to score), a tackle before a block. */
export function stubborn(end: Pos, n: number, pickOne = 0): Turn | null {
  const me = (1 - end.turn) as Side, all = turns(end).map((t) => ({ t, v: score(t) })).sort((a, b) => a.v - b.v); return all.length ? all[Math.min(pickOne, all.length - 1)].t : null;
  function score(t: Turn) { const q = t.end; if (sideOf(q.men[q.ball]) !== me) return n > 1 ? 1 : -5; if (!on(q, me)) return n > 1 ? 0 : -9; let v = 0; const see = (b: number, left: number, seen: number[]) => { for (const m of legal({ ...q, ball: b, turn: me, passed: PASSES - left })) { if (from(m) !== b) continue; if (to(m) >= GOAL) v += 4 - seen.length; else if (left && q.men[to(m)] && sideOf(q.men[to(m)]) === me && !seen.includes(to(m))) see(to(m), left - 1, [...seen, b]); } }; see(q.ball, PASSES, []); return 10 + v; }
}
/** Today's number: days since the first puzzle, at midnight where you are. */
export const dayNumber = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 31)) / 86400000);
export { MOUTH, W };
