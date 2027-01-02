/** WHO PLAYS inside: the lads still standing (the best four), against what is left of the team their schools trained. */
import { LADS, type Lad } from "./data";
import type { Footballer } from "./pitch/men";
const NAMES = ["Rook", "Lund", "Vane", "Marsh", "Pike", "Cole", "Aske", "Drum", "Flint", "Stone", "Fern", "Hale", "Birk", "Moss", "Reed", "Tarn"], cap = (n: number) => Math.min(97, Math.round(n));
const BEST: Lad[] = ["kicker", "winger", "half", "header", "leaguer"];
/** Four at most, one of each kind first. */
export function four(lads: Lad[]): Lad[] { const left = [...lads], out: Lad[] = []; for (const k of BEST) { const i = left.indexOf(k); if (i >= 0 && out.length < 4) { out.push(k); left.splice(i, 1); } } for (const k of BEST) for (let i = left.indexOf(k); i >= 0 && out.length < 4; i = left.indexOf(k)) { out.push(k); left.splice(i, 1); } return out; }
export const usFor = (lads: Lad[], range: number): Footballer[] => [...four(lads).map((k, i) => ({ id: `${k}${i}`, name: LADS[k].name, short: LADS[k].name, role: k, good: "Shooting", skills: { ...LADS[k].skills, shot: cap(LADS[k].skills.shot + range * 9), pass: cap(LADS[k].skills.pass + range * 5) } })), { id: "spare", name: "Keeper", short: "Keeper", role: "keeper", good: "Saves", keeper: true as const, skills: { pace: 30, pass: 30, shot: 20, tackle: 20, keep: 40 } }];
/** Their back line grows with the stadium; a standing tackle yard adds a man and bite, a standing keeper school makes the keeper. */
export function themFor(stadium: number, keeper: number, tackle: number, seed: number): Footballer[] {
  const n = Math.min(4, 1 + stadium + (tackle ? 1 : 0)), t = 22 + stadium * 6 + tackle * 12, name = (i: number) => NAMES[(seed * 7 + i * 3) % NAMES.length];
  return [...Array.from({ length: n }, (_, i) => ({ id: `t${i}`, name: name(i), short: name(i), role: "stopper", good: "Tackling", skills: { pace: cap(24 + stadium * 7), pass: 30, shot: 30, tackle: cap(t), keep: 5 } })), { id: "gk", name: name(9), short: name(9), role: "keeper", good: "Saves", keeper: true as const, skills: { pace: 30, pass: 30, shot: 20, tackle: 20, keep: cap(14 + stadium * 8 + keeper * 18) } }];
}
/** Three chances, two goals wins. Flatten the whole ground first and there is a fourth. */
export const NEED = 2, chances = (all: boolean) => Array<boolean>(all ? 4 : 3).fill(true);
