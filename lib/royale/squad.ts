/** WHO PLAYS inside: the lads still standing (the best four), against what is left of the team their schools trained. */
import { LADS, type Lad } from "./data";
import type { Footballer } from "./pitch/men";
const NAMES = ["Rook", "Lund", "Vane", "Marsh", "Pike", "Cole", "Aske", "Drum", "Flint", "Stone", "Fern", "Hale", "Birk", "Moss", "Reed", "Tarn"], cap = (n: number) => Math.min(97, Math.round(n));
const BEST: Lad[] = ["kicker", "winger", "half", "header", "leaguer"];
/** Four at most, one of each kind first. */
export function four(lads: Lad[]): Lad[] { const left = [...lads], out: Lad[] = []; for (const k of BEST) { const i = left.indexOf(k); if (i >= 0 && out.length < 4) { out.push(k); left.splice(i, 1); } } for (const k of BEST) for (let i = left.indexOf(k); i >= 0 && out.length < 4; i = left.indexOf(k)) { out.push(k); left.splice(i, 1); } return out; }
export const usFor = (lads: Lad[], range: number): Footballer[] => [...four(lads).map((k, i) => ({ id: `${k}${i}`, name: LADS[k].name, short: LADS[k].name, role: k, good: "Shooting", skills: { ...LADS[k].skills, shot: cap(LADS[k].skills.shot + range * 9), pass: cap(LADS[k].skills.pass + range * 5) } })), { id: "spare", name: "Keeper", short: "Keeper", role: "keeper", good: "Saves", keeper: true as const, skills: { pace: 30, pass: 30, shot: 20, tackle: 20, keep: 40 } }];
/** How worn out they are when you get in: nothing until a fifth of the ground is down, all in when it is flat. */
export const tired = (down: number) => Math.max(0, Math.min(1, (down - 0.2) / 0.8));
/** Their back line grows with the stadium; a standing tackle yard adds a man and bite, a standing keeper school makes the keeper. Half the ground down: a man short and the keeper slow. */
export function themFor(stadium: number, keeper: number, tackle: number, seed: number, down = 0): Footballer[] {
  const w = tired(down), n = Math.max(1, Math.min(4, 1 + stadium + (tackle ? 1 : 0) - (down >= 0.5 ? 1 : 0))), t = (22 + stadium * 6 + tackle * 12) * (1 - w * 0.4), name = (i: number) => NAMES[(seed * 7 + i * 3) % NAMES.length];
  return [...Array.from({ length: n }, (_, i) => ({ id: `t${i}`, name: name(i), short: name(i), role: "stopper", good: "Tackling", skills: { pace: cap(24 + stadium * 7), pass: 30, shot: 30, tackle: cap(t), keep: 5 } })), { id: "gk", name: name(9), short: name(9), role: "keeper", good: "Saves", keeper: true as const, skills: { pace: 30, pass: 30, shot: 20, tackle: 20, keep: cap(36 + stadium * 8 + keeper * 16 - w * 95 - (down >= 0.5 ? 12 : 0)) } }];
}
/** Your own back line and keeper, when it is your ground they break into. `keeper`, `tackle`: how good the schools have made them, 0 to 3. */
export function backFor(stadium: number, keeper: number, tackle: number, down = 0): Footballer[] { return themFor(stadium, keeper, tackle, 5, down * 0.6).map((f) => (f.keeper ? { ...f, id: "ours", name: "Keeper", short: "Keeper" } : { ...f, id: `b${f.id}`, skills: { ...f.skills, pace: f.skills.pace + 14 } })); }
/** Their best four, and nobody in goal who matters. */
export const guestsFor = (lads: Lad[], level: number): Footballer[] => usFor(lads, level * 0.6);
/** Two goals win. Three chances for getting in, one more for half the ground, one more when nothing is left standing but a hut or two. */
export const NEED = 2, MORE = [0.5, 0.8], chances = (down: number) => 3 + MORE.filter((m) => down >= m).length, goes = (down: number) => Array<boolean>(chances(down)).fill(true);
/** PRACTICE at a school, three goes: shoot at the range, dive at the keeper school, send your men in at the tackle yard. `power` is how good the school has made them. */
export function practice(k: "range" | "keeper" | "tackle", power: number, seed: number): { us: Footballer[]; them: Footballer[]; goes: boolean[] } {
  if (k === "range") return { us: usFor(["kicker", "winger", "leaguer"], power), them: themFor(1, 0.4 + power * 0.5, 0, seed), goes: [true, true, true] };
  const back = backFor(1, k === "keeper" ? power : 0, k === "tackle" ? 1 + power : 0); return k === "keeper" ? { us: back.filter((f) => f.keeper || f.id === "bt0"), them: usFor(["kicker", "winger"], 0.5), goes: [false, false, false] } : { us: [...back.filter((f) => !f.keeper).slice(0, 3), ...back.filter((f) => f.keeper)], them: usFor(["winger", "leaguer", "leaguer"], 0.3), goes: [false, false, false] };
}
