/** YOU AGAINST A FRIEND: you raid his ground while he raids yours, at the same time, with the same squad. What comes over the line is checked here before anything believes it. */
import { at, KINDS, LAD_IDS, MAP, THINGS, type Call, type Kind, type Lad } from "./data";
import type { Base, Placed } from "./raid";
export const FRIEND_GAME = "raiders", FRIEND_RULES = 1;
/** the same coach for both, whatever each has trained */
export const SQUAD: Record<Lad, number> = { leaguer: 10, half: 3, header: 4, kicker: 4, winger: 2 }, BENCH: Record<Call, number> = { sponge: 1, roar: 1, smoke: 1 }, PITCH = 2;
export interface Score { stars: number; down: number; t: number; over: boolean }
const num = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
/** Small enough to send in one go: kind, level, x, y in a row. */
export const packBase = (b: Base) => b.things.flatMap((t) => [KINDS.indexOf(t.kind), t.level, t.x, t.y]);
/** A ground from somebody else's phone, or null: real buildings, no more than the game allows, nothing on top of anything. */
export function openBase(raw: unknown, name: string, /** your own, from your own log: no need to count */ own = false): Base | null {
  if (!Array.isArray(raw) || raw.length % 4 || raw.length > 4 * 170 || !raw.every((v) => Number.isInteger(v))) return null; const things: Placed[] = [], used = new Set<number>(), n = new Map<Kind, number>();
  for (let i = 0; i < raw.length; i += 4) { const kind = KINDS[raw[i]], level = raw[i + 1], x = raw[i + 2], y = raw[i + 3]; if (!kind) return null; const s = THINGS[kind].size; if (!num(level, 1, THINGS[kind].hp.length) || !num(x, 0, MAP - s) || !num(y, 0, MAP - s)) return null; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) { const k = (y + b) * MAP + x + a; if (used.has(k)) return null; used.add(k); } n.set(kind, (n.get(kind) ?? 0) + 1); things.push({ kind, level, x, y }); }
  const home = things.filter((t) => t.kind === "stadium"); if (home.length !== 1) return null; if (!own) for (const [k, v] of Array.from(n)) if (v > at(THINGS[k].most, home[0].level)) return null; return { name, seed: 1, things, cash: 0, talent: 0 };
}
export const openScore = (m: unknown): Score | null => { const s = m as Score; return s && typeof s === "object" && num(s.stars, 0, 3) && Number.isInteger(s.stars) && num(s.down, 0, 1) && num(s.t, 0, 1000) ? { stars: s.stars, down: s.down, t: s.t, over: s.over === true } : null; };
/** more stars, then more of the ground, then the quicker: 1 you, -1 him, 0 level */
export const judge = (a: Score, b: Score) => a.stars !== b.stars ? Math.sign(a.stars - b.stars) : Math.abs(a.down - b.down) > 0.005 ? Math.sign(a.down - b.down) : Math.abs(a.t - b.t) > 0.5 ? Math.sign(b.t - a.t) : 0;
export const noLads = () => Object.fromEntries(LAD_IDS.map((l) => [l, 0])) as Record<Lad, number>;
