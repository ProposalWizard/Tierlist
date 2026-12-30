/** Every kind of round: its words, what it trains, and which day gets which. */
import type { Kind } from "./moment";

export type Round = "goal" | "next" | "pen" | "bend" | "pass" | "keeper" | "dark" | "chance" | "trick" | "which" | "land" | "bounce" | "skill" | "name" | "tackle" | "line" | "flag";
export type Skill = "Reading" | "Flight" | "Body language" | "Angles" | "Memory";
/** old = a round the first version asked and this one does not: only its name is kept, for marks already saved */
export interface Info { title: string; ask: string; hint: string; go: string; skill: Skill; /** from a real match */ real: boolean; /** 1 easy .. 3 hard */ hard: number; code: string; how?: string }
export const ROUNDS: Record<Round, Info> = {
  goal: { title: "Real goal", ask: "Who scores it?", hint: "", go: "", skill: "Reading", real: true, hard: 1, code: "g" },
  next: { title: "What next?", ask: "What happens next?", hint: "The real picture as he hits it", go: "", skill: "Reading", real: true, hard: 2, code: "n" },
  pen: { title: "Penalty", ask: "Which way do you go?", hint: "A real penalty. You are the keeper", go: "", skill: "Body language", real: true, hard: 1, code: "p" },
  bend: { title: "Free kick", ask: "Where does it cross the line?", hint: "Tap the spot in the goal", go: "There", skill: "Flight", real: true, hard: 3, code: "b" },
  pass: { title: "The pass", ask: "Who did he pass to?", hint: "Tap a white shirt", go: "Pass", skill: "Reading", real: true, hard: 2, code: "P" },
  keeper: { title: "The keeper", ask: "Where does the keeper stand?", hint: "Tap the spot, then drag", go: "Set", skill: "Angles", real: true, hard: 3, code: "K" },
  dark: { title: "Lights out", ask: "Where were the reds?", hint: "Tap a spot for each one", go: "Lights on", skill: "Memory", real: true, hard: 3, code: "S" },
  chance: { title: "Best chance", ask: "Which chance is best?", hint: "Three real shots", go: "", skill: "Reading", real: true, hard: 2, code: "c" },
  trick: { title: "Trick shot", ask: "Where does it end up?", hint: "One of them gets it", go: "", skill: "Flight", real: false, hard: 2, code: "t" },
  which: { title: "Three kicks", ask: "Which one goes in?", hint: "The other two miss", go: "", skill: "Flight", real: false, hard: 2, code: "w" },
  land: { title: "Long ball", ask: "Where does it land?", hint: "Tap the grass", go: "There", skill: "Flight", real: false, hard: 3, code: "l" },
  bounce: { title: "The bounce", ask: "How high does it bounce?", hint: "Tap the height", go: "That high", skill: "Flight", real: false, hard: 1, code: "o" },
  skill: { title: "The dribbler", ask: "Which way is he going?", hint: "Watch his feet and hips", go: "", skill: "Body language", real: false, hard: 2, code: "s" },
  name: { title: "The skill", ask: "What is that called?", hint: "", go: "", skill: "Body language", real: false, hard: 1, code: "m" },
  tackle: { title: "The tackle", ask: "When do you go in?", hint: "Tap when the ball is too far from him", go: "Tackle!", skill: "Body language", real: false, hard: 1, code: "k" },
  line: { title: "Goal line", ask: "Is it over the line?", hint: "All of it must be over", go: "", skill: "Angles", real: false, hard: 1, code: "i" },
  flag: { title: "Offside", ask: "Flag up?", hint: "Look at the moment he passes", go: "", skill: "Angles", real: false, hard: 2, code: "f" },
};
export const ALL = Object.keys(ROUNDS) as Round[];
export const SKILLS: Skill[] = ["Reading", "Flight", "Body language", "Angles", "Memory"];
/** The five rounds every test had before 26 December 2026, in their order. */
export const OLD: { title: string; skill: Skill }[] = [{ title: "The ball", skill: "Reading" }, { title: "The pass", skill: "Reading" }, { title: "The defender", skill: "Angles" }, { title: "The keeper", skill: "Angles" }, { title: "Lights out", skill: "Memory" }];
export const LETTER: Partial<Record<Round, Kind>> = { pass: "P", keeper: "K", dark: "S", next: "N" };
const REAL = ALL.filter((r) => ROUNDS[r].real), MADE = ALL.filter((r) => !ROUNDS[r].real), OFF: Round[] = ["trick", "bounce", "skill", "name", "tackle"];

/** What test n is made of: five different kinds, three from real matches, none that the day before had, easy first. */
export interface Card { kind: Round; /** which question of that kind, 0, 1, 2 ... */ i: number }
const made: Record<"d" | "p", { cards: Card[][]; used: Map<Round, number>; last: Map<Round, number>; seed: number }> = { d: { cards: [], used: new Map(), last: new Map(), seed: 205907 }, p: { cards: [], used: new Map(), last: new Map(), seed: 4711 } };
export function cardsOf(n: number, daily: boolean): Card[] {
  const m = made[daily ? "d" : "p"], rnd = () => (m.seed = (m.seed * 48271) % 2147483647) / 2147483647;
  while (m.cards.length < Math.max(1, n)) {
    const day = m.cards.length, before = m.cards[day - 1]?.map((c) => c.kind) ?? [], take = (pool: Round[], k: number, out: Round[] = []) => {
      // the one that has waited longest, with a little luck; never one from yesterday
      const free = pool.filter((r) => !before.includes(r) && !out.includes(r)).map((r) => ({ r, w: Math.min(9, day - (m.last.get(r) ?? -3 - rnd() * 3)) + rnd() * 1.6 })).sort((a, b) => b.w - a.w); return [...out, ...free.slice(0, k).map((x) => x.r)];
    };
    const real = take(REAL, 3), off = day % 4 !== 3 ? take(OFF, 1) : take(MADE, 1), rest = take(MADE.filter((r) => !(off[0] === "skill" && r === "name") && !(off[0] === "name" && r === "skill")), 1, off), five = [...real, ...rest];
    // easy first, hard last
    five.sort((a, b) => ROUNDS[a].hard - ROUNDS[b].hard || (rnd() < 0.5 ? -1 : 1));
    m.cards.push(five.map((kind) => { const i = m.used.get(kind) ?? (daily ? 0 : 1000); m.used.set(kind, i + 1); m.last.set(kind, day); return { kind, i }; }));
  }
  return m.cards[Math.max(1, n) - 1];
}
