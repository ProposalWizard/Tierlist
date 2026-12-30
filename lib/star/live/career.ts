/**
 * PRO CAREER: what grows. Your player (experience, levels, points you spend,
 * signature moves), the endless league (trophies, divisions, made-up clubs at
 * your level) and the one defender who keeps turning up. All of it is earned by
 * playing: nothing is random, nothing is sold, nothing is lost by staying away.
 */
import { clamp, type Skills, type State } from "./base";
import { STYLES, type Rival, type StyleId } from "./teams";

// ─────────── your player ───────────
export type Stat = "speed" | "shooting" | "passing" | "dribbling" | "strength" | "defending";
export const STATS: { id: Stat; name: string; line: string; of: Partial<Skills> }[] = [
  { id: "speed", name: "Speed", line: "Get away from people.", of: { pace: 1 } },
  { id: "shooting", name: "Shooting", line: "Harder and closer to the corner.", of: { shoot: 1, power: 0.8 } },
  { id: "passing", name: "Passing", line: "Passes go where you meant.", of: { pass: 1, tech: 0.3 } },
  { id: "dribbling", name: "Dribbling", line: "Keep it, and beat your man.", of: { drib: 1, tech: 0.6 } },
  { id: "strength", name: "Strength", line: "Hold them off and win headers.", of: { phys: 1, head: 0.9 } },
  { id: "defending", name: "Defending", line: "Win it back.", of: { def: 1.4 } },
];
/** You start this far under your best, and each point gives this much back. */
export const RAW = 6, STEP = 3, MOST = 8, TOP_LEVEL = 30;
export type Spent = Partial<Record<Stat, number>>;
export function grown(style: StyleId, spent: Spent, perks: readonly string[] = []): Skills {
  const sk = { ...STYLES[style].sk };
  for (const s of STATS) for (const k of Object.keys(s.of) as (keyof Skills)[]) sk[k] += (spent[s.id] ?? 0) * STEP * s.of[k]!;
  for (const k of Object.keys(sk) as (keyof Skills)[]) if (k !== "keep") sk[k] = Math.round(clamp(sk[k] - RAW + (k === "pace" && perks.includes("burst") ? 6 : 0) + (k === "power" && perks.includes("rocket") ? 14 : 0), 20, 97));
  return sk;
}
/** The number on your card for one stat, and for the whole player. */
export const shown = (style: StyleId, spent: Spent, s: Stat) => { const d = STATS.find((q) => q.id === s)!, sk = grown(style, spent); return sk[Object.keys(d.of)[0] as keyof Skills]; };
export const overall = (style: StyleId, spent: Spent) => { const v = STATS.map((s) => shown(style, spent, s.id)).sort((a, b) => b - a); return Math.round((v[0] + v[1] + v[2] + v[3]) / 4); };

/** Experience needed to go from this level to the next. */
export const need = (level: number) => 100 + 25 * (level - 1);
export function levelOf(xp: number): { level: number; into: number; of: number } { let level = 1, left = xp; while (level < TOP_LEVEL && left >= need(level)) left -= need(level++); return { level, into: level >= TOP_LEVEL ? need(level) : left, of: need(level) }; }

export interface Perk { id: string; name: string; line: string }
/** At four levels you choose ONE of three. Each changes what he can do on the pitch. */
export const PERKS: { at: number; pick: Perk[] }[] = [
  { at: 3, pick: [{ id: "rocket", name: "Rocket", line: "Hits it much harder, and stays accurate from long range." }, { id: "feet", name: "Quick feet", line: "Defenders miss far more of their tackles on you." }, { id: "vision", name: "Vision", line: "Team-mates finish your passes better." }] },
  { at: 7, pick: [{ id: "engine", name: "Engine", line: "Barely gets tired, so he's still flying at the end." }, { id: "ghost", name: "Ghost", line: "Markers lose you. More room when it comes to you." }, { id: "hunter", name: "Hunter", line: "Wins the ball back far more often." }] },
  { at: 12, pick: [{ id: "curler", name: "Curler", line: "Curled shots find the corner." }, { id: "wall", name: "Wall", line: "Shield it and they can't get near it." }, { id: "burst", name: "Burst", line: "Quicker, all the time." }] },
  { at: 18, pick: [{ id: "clutch", name: "Clutch", line: "Deadly in the last 15 minutes." }, { id: "captain", name: "Captain", line: "Everyone in your team plays better." }, { id: "fox", name: "Fox in the box", line: "Hardly misses from close in." }] },
];
export const has = (S: State, id: string) => !!S.perks?.includes(id);

// ─────────── the league ───────────
export interface Division { at: number; name: string }
export const DIVISIONS: Division[] = [{ at: 0, name: "Park Pitches" }, { at: 150, name: "Sunday League" }, { at: 350, name: "Regional" }, { at: 600, name: "National" }, { at: 900, name: "Continental" }, { at: 1250, name: "World" }, { at: 1650, name: "Legends" }];
export const division = (cups: number) => { let i = 0; while (i + 1 < DIVISIONS.length && cups >= DIVISIONS[i + 1].at) i++; return i; };
/** What a result does to your trophies. You can never drop out of a division you have reached. */
export function cupsAfter(cups: number, res: number, goalsDone: number, best: number): number {
  const floor = DIVISIONS[division(best)].at; return Math.max(floor, cups + (res > 0 ? 30 + goalsDone * 5 : res === 0 ? 8 : -(12 + division(cups) * 2)));
}
export const TOWNS = ["Ashby", "Briar", "Calder", "Dunmore", "Eastmoor", "Fenwick", "Glenrock", "Hollin", "Inverley", "Juniper", "Kirkhaven", "Larkhill", "Marlow", "Nettleby", "Oakridge", "Penrose", "Quarry", "Ravens", "Stonefield", "Thornbury", "Upton", "Vexley", "Westbrook", "Yarrow"], ENDS = ["Town", "United", "Athletic", "Rangers", "City", "Albion", "Wanderers", "FC"];
export const COL: [string, string, string][] = [["#c0392b", "#ffffff", "#ffffff"], ["#0f7d57", "#ffffff", "#0b2e22"], ["#f0a020", "#1b1b1f", "#1b1b1f"], ["#6b2fa0", "#f2d16b", "#ffffff"], ["#111418", "#e8e8ea", "#111418"], ["#f3f5f8", "#c0392b", "#1b1b1f"], ["#4fb0d8", "#12324a", "#ffffff"], ["#8a1538", "#7fd1e8", "#ffffff"], ["#e0d12a", "#145c36", "#145c36"], ["#e86aa0", "#2a1030", "#2a1030"]];
export const WAYS: { way: Rival["way"]; line: string }[] = [
  { way: { room: 1.15 }, line: "An honest, open game." }, { way: { line: 5 }, line: "They stand high up. Run in behind." }, { way: { press: 0.8, line: 2 }, line: "They press in packs. Move it early." },
  { way: { line: -5 }, line: "Packed in deep. Be patient, or shoot from range." }, { way: { keep: 0.9 }, line: "They keep the ball. Win it when you can." }, { way: { line: 3, press: 0.3 }, line: "Quick on the break. Watch behind you." },
];
const hash = (n: number) => { let h = Math.imul(n + 77, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
/** THE RIVAL: he plays for whoever you meet, every fourth league match. */
export const NEMESIS = "Marco Vance", meets = (n: number) => n % 4 === 3;
/** The next club in the league: fixed until you play it, and as good as your trophies say. */
export function leagueFoe(n: number, cups: number): Rival {
  const h = hash(n), w = WAYS[(h >>> 4) % WAYS.length], c = COL[(h >>> 9) % COL.length], name = `${TOWNS[(n * 7 + 3) % TOWNS.length]} ${ENDS[(h >>> 14) % ENDS.length]}`, his = meets(n);
  return { id: `league-${n}`, name, short: name.slice(0, 3).toUpperCase(), level: Math.min(2, 0.88 + cups / 1650 * 0.87), way: his ? { ...w.way, shadow: true } : w.way, line: his ? `${NEMESIS} is playing for them, and he's marking you.` : w.line, kit: { shirt: c[0], trim: c[1], shorts: c[2], socks: c[0] }, lean: {}, tod: (["day", "golden", "night"] as const)[(h >>> 18) % 3], rain: (h >>> 20) % 7 === 0 ? 0.7 : 0 };
}

// ─────────── what one match gives you ───────────
export interface Gain { lines: [string, number][]; xp: number; from: number; to: number }
export function earn(S: State, goalsDone: number, xp: number, beatHim = false): Gain {
  const m = S.me, r = S.pens !== undefined ? (S.pens === 0 ? 1 : -1) : Math.sign(S.score[0] - S.score[1]), l: [string, number][] = [[r > 0 ? "You won" : r === 0 ? "A draw" : "Full match played", r > 0 ? 110 : r === 0 ? 70 : 50]];
  if (m.goals) l.push([m.goals === 1 ? "1 goal" : `${m.goals} goals`, Math.min(5, m.goals) * 18]); if (m.assists) l.push([m.assists === 1 ? "1 assist" : `${m.assists} assists`, Math.min(4, m.assists) * 22]);
  const work = Math.min(40, m.beaten * 2 + m.tackles * 3 + m.passOk); if (work) l.push(["Good play", work]); if (goalsDone) l.push([goalsDone === 1 ? "1 target hit" : `${goalsDone} targets hit`, goalsDone * 20]); if (beatHim) l.push([`Got the better of ${NEMESIS}`, 50]);
  const sum = l.reduce((a, b) => a + b[1], 0); return { lines: l, xp: sum, from: xp, to: xp + sum };
}
