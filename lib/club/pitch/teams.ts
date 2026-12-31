/**
 * THE TWO FIVES. Yours get better on the training pitch (one drill each); theirs are as good as their ground is hard.
 * Every skill is 0 to 100, shown on screen only as a bar.
 */
export interface Skills { pace: number; pass: number; shot: number; tackle: number; keep: number }
export interface Footballer { id: string; name: string; short: string; role: string; good: string; skills: Skills; keeper?: true }
const f = (id: string, name: string, short: string, role: string, good: string, pace: number, pass: number, shot: number, tackle: number, keep: number, keeper?: true): Footballer => ({ id, name, short, role, good, skills: { pace, pass, shot, tackle, keep }, keeper });
export const MAIN = { Shooting: "shot", Speed: "pace", Passing: "pass", Tackling: "tackle", Saves: "keep" } as const;
export const main = (p: Footballer) => MAIN[p.good as keyof typeof MAIN];
/** Your five on their first morning. */
export const MINE: Footballer[] = [
  f("dax", "Dax Merrow", "Merrow", "Striker", "Shooting", 54, 42, 56, 24, 12),
  f("ike", "Ike Tolland", "Tolland", "Winger", "Speed", 60, 48, 48, 28, 10),
  f("sol", "Sol Penrice", "Penrice", "Playmaker", "Passing", 44, 58, 50, 36, 14),
  f("bram", "Bram Okoro", "Okoro", "Stopper", "Tackling", 42, 40, 32, 56, 20),
  f("wil", "Wil Hask", "Hask", "Keeper", "Saves", 38, 38, 24, 32, 54, true),
];
/** The most work each can put in with a training pitch of this level. */
export const topWork = (pitch: number) => (pitch < 1 ? 0 : 3 + pitch * 3);
export const TOP_WORK = topWork(8);
const cap = (n: number) => Math.min(97, Math.round(n));
/** One of yours after this much work: his own skill grows fastest, the rest come along. */
export const trained = (i: number, work: number): Footballer => { const p = MINE[i], m = main(p), s = { ...p.skills }; for (const k of Object.keys(s) as (keyof Skills)[]) s[k] = cap(s[k] + work * (k === m ? 1.5 : 0.8)); return { ...p, skills: s }; };
export const mine = (work: number[]) => MINE.map((_, i) => trained(i, work[i] ?? 0));
/** Talent for the next drill. */
export const drillCost = (work: number) => Math.round((40 * 1.24 ** work) / 10) * 10;

const NAMES = ["Rook", "Lund", "Vane", "Marsh", "Pike", "Cole", "Aske", "Drum", "Flint", "Stone", "Fern", "Hale", "Birk", "Moss", "Reed", "Tarn", "Wick", "Garth", "Sloe", "Finch"];
const five = (seed: number, up: number): Footballer[] => { const n = (k: number) => NAMES[(seed * 7 + k * 3) % NAMES.length], g = (v: number) => cap(v + up); return [
  f("t0", n(0), n(0), "Striker", "Shooting", g(34), g(28), g(38), g(20), 10), f("t1", n(1), n(1), "Winger", "Speed", g(42), g(28), g(28), g(22), 10),
  f("t2", n(2), n(2), "Playmaker", "Passing", g(30), g(40), g(28), g(30), 10), f("t3", n(3), n(3), "Stopper", "Tackling", g(28), g(24), g(18), g(38), 10), f("t4", n(4), n(4), "Keeper", "Saves", g(24), g(24), 20, g(20), g(32), true) ]; };
/** The five who play for a club on the ladder: the first are a pub side, the last are as good as anybody. */
export const theirs = (foe: number, of: number) => five(foe, (foe / Math.max(1, of - 1)) * 66);
/** The lads who make up the numbers in a drill. They keep a little behind you. */
export const lads = (work: number) => five(work + 11, 2 + work * 1.35);

/** Three goes at one thing. `good` = what counts: a goal for you, or stopping theirs. */
export interface Drill { name: string; say: string; good: "goal" | "stop"; us: Footballer[]; them: Footballer[] }
export function drill(i: number, work: number[]): Drill {
  const us = mine(work), l = lads(work[i]), [nine, wing, , stop, keep] = l;
  return ([
    { name: "Shooting", say: "Just you and the keeper", good: "goal", us: [us[0]], them: [keep] },
    { name: "Take him on", say: "Get past the stopper and score", good: "goal", us: [us[1]], them: [stop, keep] },
    { name: "Passing", say: "Three of you against two", good: "goal", us: [us[2], us[1], us[0]], them: [stop, wing, keep] },
    { name: "Hold the line", say: "Two against one. Keep them out", good: "stop", us: [us[3], us[4]], them: [nine, wing, keep] },
    { name: "Saves", say: "He runs at you alone. Keep it out", good: "stop", us: [us[4]], them: [nine, keep] },
  ] as Drill[])[i];
}
/** Their half shut, their stadium shut: you kick off. Everything shut earns one more attack. */
export const goesFor = (all: boolean) => [true, false, true, false, true, ...(all ? [true] : [])];
