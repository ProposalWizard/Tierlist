/** The cards and the named moves they make. */
export type Kind = "pass" | "dribble" | "cross" | "shot";
export const KINDS: readonly Kind[] = ["pass", "dribble", "cross", "shot"];
export const KIND_NAME: Record<Kind, string> = { pass: "Pass", dribble: "Dribble", cross: "Cross", shot: "Shot" };
export type Extra = "gold" | "armband" | "spray" | "sponsor";
export const EXTRA: Record<Extra, { name: string; line: string }> = {
  gold: { name: "Gold boots", line: "{x1.5} when he scores in a move" },
  armband: { name: "Captain's armband", line: "Plays twice" },
  spray: { name: "Magic spray", line: "{p+40} when he plays" },
  sponsor: { name: "Shirt sponsor", line: "{c+1} when he plays" },
};
export interface Card { id: number; kind: Kind; num: number; extra?: Extra }

export type MoveId = "long" | "onetwo" | "double" | "triangle" | "team" | "style" | "overload" | "rondo" | "dream" | "telepathy" | "century";
export interface Move { id: MoveId; name: string; how: string; power: number; mult: number; upPower: number; upMult: number; secret?: boolean; show: [Kind, number][] }
/** Lowest first. */
export const MOVES: readonly Move[] = [
  { id: "long", name: "Long ball", how: "One card on its own", power: 5, mult: 1, upPower: 15, upMult: 1, show: [["shot", 11]] },
  { id: "onetwo", name: "One-two", how: "Two of the same number", power: 10, mult: 2, upPower: 15, upMult: 1, show: [["pass", 8], ["shot", 8]] },
  { id: "double", name: "Double one-two", how: "Two pairs of numbers", power: 20, mult: 2, upPower: 20, upMult: 1, show: [["pass", 6], ["cross", 6], ["dribble", 9], ["shot", 9]] },
  { id: "triangle", name: "Triangle", how: "Three of the same number", power: 30, mult: 3, upPower: 20, upMult: 2, show: [["pass", 10], ["dribble", 10], ["shot", 10]] },
  { id: "team", name: "Team move", how: "Five numbers in a row", power: 30, mult: 4, upPower: 30, upMult: 3, show: [["pass", 4], ["cross", 5], ["pass", 6], ["dribble", 7], ["shot", 8]] },
  { id: "style", name: "One style", how: "Five of the same action", power: 35, mult: 4, upPower: 20, upMult: 2, show: [["pass", 2], ["pass", 4], ["pass", 6], ["pass", 8], ["pass", 10]] },
  { id: "overload", name: "Overload", how: "A triangle and a one-two", power: 40, mult: 4, upPower: 25, upMult: 2, show: [["pass", 7], ["cross", 7], ["dribble", 7], ["pass", 9], ["shot", 9]] },
  { id: "rondo", name: "Rondo", how: "Four of the same number", power: 60, mult: 7, upPower: 30, upMult: 3, show: [["pass", 8], ["dribble", 8], ["cross", 8], ["shot", 8]] },
  { id: "dream", name: "Dream move", how: "Five in a row, all one action", power: 100, mult: 8, upPower: 40, upMult: 4, show: [["dribble", 5], ["dribble", 6], ["dribble", 7], ["dribble", 8], ["dribble", 9]] },
  { id: "telepathy", name: "Telepathy", how: "Five of the same number", power: 120, mult: 12, upPower: 40, upMult: 4, secret: true, show: [["pass", 10], ["pass", 10], ["cross", 10], ["dribble", 10], ["shot", 10]] },
  { id: "century", name: "Goal of the century", how: "Five the same number and action", power: 160, mult: 16, upPower: 50, upMult: 5, secret: true, show: [["shot", 9], ["shot", 9], ["shot", 9], ["shot", 9], ["shot", 9]] },
];
export const MOVE = Object.fromEntries(MOVES.map((m) => [m.id, m])) as Record<MoveId, Move>;
export const STYLE_NAME: Record<Kind, string> = { pass: "Tiki-taka", dribble: "Solo run", cross: "Wing play", shot: "Shooting spree" };
export const moveValue = (id: MoveId, level: number) => ({ power: MOVE[id].power + MOVE[id].upPower * (level - 1), mult: MOVE[id].mult + MOVE[id].upMult * (level - 1) });

/** Rules a manager can bend. */
export interface Bend { four?: boolean; gap?: boolean; both?: boolean }
export interface Read { move: MoveId; name: string; ids: number[]; pair: boolean; three: boolean; row: boolean; same: boolean }
const wide = (k: Kind, b: Bend): string => (b.both ? (k === "pass" || k === "cross" ? "a" : "b") : k);

/** Which move these cards make, and which of them are part of it. */
export function readMove(cards: readonly Card[], b: Bend = {}): Read {
  const by = new Map<number, Card[]>(); for (const c of cards) { const l = by.get(c.num); if (l) l.push(c); else by.set(c.num, [c]); }
  const groups = Array.from(by.values()).sort((x, y) => y.length - x.length || y[0].num - x[0].num), need = b.four ? 4 : 5;
  let same: Card[] = [], row: Card[] = [];
  if (cards.length >= need) {
    const kinds = new Map<string, Card[]>(); for (const c of cards) { const k = wide(c.kind, b), l = kinds.get(k); if (l) l.push(c); else kinds.set(k, [c]); }
    for (const l of Array.from(kinds.values())) if (l.length >= need) same = l;
    const nums = Array.from(by.keys()).sort((x, y) => x - y); let run: number[] = [];
    for (const n of nums) { if (run.length && n - run[run.length - 1] > (b.gap ? 2 : 1)) run = []; run.push(n); if (run.length >= need) row = run.map((k) => by.get(k)![0]); }
  }
  const g0 = groups[0]?.length ?? 0, g1 = groups[1]?.length ?? 0, base = { pair: g0 >= 2, three: g0 >= 3, row: row.length > 0, same: same.length > 0 };
  const make = (move: MoveId, use: Card[]): Read => { const keep = new Set(use.map((c) => c.id)); return { move, name: move === "style" && !b.both ? STYLE_NAME[same[0].kind] : MOVE[move].name, ids: cards.filter((c) => keep.has(c.id)).map((c) => c.id), ...base }; };
  if (g0 >= 5) return make(same.length >= 5 ? "century" : "telepathy", groups[0]);
  if (row.length && same.length) return make("dream", Array.from(new Set([...row, ...same])));
  if (g0 >= 4) return make("rondo", groups[0]);
  if (g0 >= 3 && g1 >= 2) return make("overload", [...groups[0], ...groups[1]]);
  if (same.length) return make("style", same);
  if (row.length) return make("team", row);
  if (g0 >= 3) return make("triangle", groups[0]);
  if (g0 >= 2 && g1 >= 2) return make("double", [...groups[0], ...groups[1]]);
  if (g0 >= 2) return make("onetwo", groups[0]);
  return make("long", groups.length ? [groups[0][0]] : []);
}
