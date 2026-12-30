/**
 * LIVE MATCH: WHAT YOU'VE DONE. Stars on the Road, unlocked kits, today's
 * challenge. Kept in this browser under its own name; the career, its save and
 * its money are never read or written here.
 */
import type { State } from "./base";
import { ROAD, type Rival } from "./teams";
import { cupsAfter, DIVISIONS, division, earn, levelOf, meets, PERKS, type Gain, type Spent } from "./career";
import { CLUBS, type Deal } from "./clubs";
import { after, legend, NATIONS, nextUp, retire, TEAMS, without, type After, type Career, type Fixture, type Legend, type Played } from "./season";
import type { Report } from "./session";
import { told, type Trial } from "./story";
import { SITS, type SitId } from "./situations";

export interface Goal { id: string; text: string; n: number; now: (S: State) => number }
export const GOALS: Goal[] = [
  { id: "score", text: "Score a goal", n: 1, now: (S) => S.me.goals }, { id: "two", text: "Score 2 goals", n: 2, now: (S) => S.me.goals }, { id: "assist", text: "Set up a goal", n: 1, now: (S) => S.me.assists },
  { id: "beat", text: "Beat 5 men", n: 5, now: (S) => S.me.beaten }, { id: "beat9", text: "Beat 9 men", n: 9, now: (S) => S.me.beaten }, { id: "pass", text: "10 good passes", n: 10, now: (S) => S.me.passOk }, { id: "win3", text: "Win it back twice", n: 2, now: (S) => S.me.tackles }, { id: "on", text: "3 shots on target", n: 3, now: (S) => S.me.on },
  { id: "part", text: "Score or set up 2", n: 2, now: (S) => S.me.goals + S.me.assists },
];
const PAIRS: [string, string][] = [["score", "pass"], ["beat", "on"], ["score", "win3"], ["part", "beat"], ["on", "pass"], ["score", "beat9"], ["part", "win3"], ["two", "beat"]];
/** Two things to do besides winning. */
export const goalsFor = (i: number): Goal[] => PAIRS[((i % 8) + 8) % 8].map((id) => GOALS.find((g) => g.id === id)!);

export interface KitPick { id: string; name: string; stars: number; /** Or: reached this division in the league. */ div?: number; shirt: string; trim: string; shorts: string; socks: string }
export const KITS: KitPick[] = [
  { id: "royal", name: "Royal", stars: 0, shirt: "#1d4ed8", trim: "#ffffff", shorts: "#ffffff", socks: "#1d4ed8" }, { id: "ember", name: "Ember", stars: 2, shirt: "#e0432f", trim: "#ffffff", shorts: "#ffffff", socks: "#e0432f" }, { id: "forest", name: "Forest", stars: 5, shirt: "#146c43", trim: "#f2d16b", shorts: "#ffffff", socks: "#146c43" },
  { id: "violet", name: "Violet", stars: 8, shirt: "#6d3bd1", trim: "#ffffff", shorts: "#241447", socks: "#6d3bd1" }, { id: "mint", name: "Mint", stars: 12, shirt: "#7ce0c3", trim: "#11342b", shorts: "#11342b", socks: "#7ce0c3" }, { id: "midnight", name: "Midnight", stars: 16, shirt: "#15181f", trim: "#7fd1e8", shorts: "#15181f", socks: "#15181f" }, { id: "gold", name: "Golden Ball", stars: 21, shirt: "#e3b02c", trim: "#1b1b1f", shorts: "#1b1b1f", socks: "#e3b02c" },
  { id: "sunday", name: "Sunday Best", stars: 0, div: 1, shirt: "#ff7f50", trim: "#1b1b1f", shorts: "#ffffff", socks: "#ff7f50" }, { id: "national", name: "National", stars: 0, div: 3, shirt: "#0e3a5d", trim: "#e9c46a", shorts: "#0e3a5d", socks: "#e9c46a" }, { id: "world", name: "World", stars: 0, div: 5, shirt: "#ffffff", trim: "#d4a017", shorts: "#ffffff", socks: "#ffffff" }, { id: "legend", name: "Legend", stars: 0, div: 6, shirt: "#5b0f1a", trim: "#e3b02c", shorts: "#1b1b1f", socks: "#5b0f1a" },
];
export const owned = (s: Save, k: KitPick) => k.div !== undefined ? division(s.bestCups) >= k.div : total(s) >= k.stars;

export interface Save { v: 2; /** Half way through the opening (story.ts): where you'd got to. */ trial?: Trial | null; /** Playing people: your name there, won and lost, wins in a row. */ nick?: string; online?: [number, number]; streakOn?: number; stars: Record<string, number>; kit: string; learnt: boolean; best: number; day: { d: string; tries: number; best: number }; streak: number; last: string; matches: number; goals: number; /** Your player: experience, points spent, moves chosen. */ xp: number; spent: Spent; perks: string[]; /** The league: trophies, your best, which match is next. */ cups: number; bestCups: number; ln: number; /** You against the rival: matches each has had the better of. */ him: [number, number]; /** Defeats in a row, by club. */ falls: Record<string, number>; /** Not used since the career came in (kept so old saves open); and everyone you have played for. */ deal: Deal | null; been: string[]; /** The career you are in (season.ts), and the ones that are over. */ pro: Career | null; legends: Legend[] }
const KEY = "gb-live-v2", fresh = (): Save => ({ v: 2, stars: {}, kit: "royal", learnt: false, best: 0, day: { d: "", tries: 0, best: 0 }, streak: 0, last: "", matches: 0, goals: 0, xp: 0, spent: {}, perks: [], cups: 0, bestCups: 0, ln: 0, him: [0, 0], falls: {}, deal: null, been: [], pro: null, legends: [] });
export function load(): Save { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); return s && s.v === 2 ? { ...fresh(), ...s } : fresh(); } catch { return fresh(); } }
/** A match against somebody. Nothing else of yours changes. */
export const settleNet = (s: Save, won: boolean): Save => ({ ...s, online: [(s.online?.[0] ?? 0) + (won ? 1 : 0), (s.online?.[1] ?? 0) + (won ? 0 : 1)], streakOn: won ? (s.streakOn ?? 0) + 1 : 0 });
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: it just isn't kept */ } }
export const total = (s: Save) => Object.values(s.stars).reduce((a, b) => a + b, 0);
/** How far along the Road you may go: the next club opens when you have beaten the one before (its first star). */
export const open = (s: Save, i: number) => i === 0 || (s.stars[ROAD[i - 1].id] ?? 0) > 0;

export const today = (d = new Date()) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
/** The same moment for everyone, all day. */
export function daily(day = today()): { sit: SitId; seed: number; n: number } {
  let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const fun = SITS.filter((s) => !s.defend && s.id !== "pen-rebound"); return { sit: fun[h % fun.length].id, seed: h % 100000, n: Math.floor((Date.parse(day) - Date.parse("2026-12-24")) / 864e5) };
}
/** Points for one go at a moment. */
export function points(S: State, won: boolean, secs: number): number { const m = S.me; return Math.round((won ? 500 + Math.max(0, 15 - secs) * 20 : 0) + m.beaten * 60 + m.passOk * 25 + m.on * 40 + (m.goals ? 150 : 0)); }
export const shareText = (day: string, n: number, name: string, tries: number[]) => `Golden Ball daily ${n > 0 ? `#${n}` : day}: ${name}\n${tries.map((p) => (p >= 900 ? "🟩" : p >= 500 ? "🟨" : "⬜") + ` ${p}`).join("\n")}\nBest: ${Math.max(0, ...tries)} points`;

// ─────────── growing ───────────
/** Points you have earned and not spent yet. */
export const pointsLeft = (s: Save) => levelOf(s.xp).level - 1 - Object.values(s.spent).reduce((a, b) => a + (b ?? 0), 0);
/** The next signature move waiting to be chosen, if you've reached its level. */
export const perkWaiting = (s: Save) => PERKS.find((p) => levelOf(s.xp).level >= p.at && !p.pick.some((q) => s.perks.includes(q.id)));
/** Lost to them twice or more? A little more time on the ball next time, and it says so. Never on Hard. */
export const lift = (s: Save, id: string, hard: boolean) => (hard ? 0 : Math.min(0.24, Math.max(0, (s.falls[id] ?? 0) - 1) * 0.12));

/** Every kit there is: the ones you earn, and the shirts of clubs you've played for. */
export const kitOf = (id: string): KitPick => { const q = CLUBS.find((c) => c.id === id) ?? (TEAMS[id] && { ...TEAMS[id], socks: TEAMS[id].shirt }) ?? NATIONS.filter((c) => `nation-${c.id}` === id).map((c) => ({ ...c, socks: c.shirt }))[0]; return q ? { ...q, stars: 0 } : KITS.find((k) => k.id === id) ?? KITS[0]; };

/** What the after-match screen shows. */
export interface Paid { gain: Gain; cups?: { from: number; to: number; up: string }; him?: { you: number; he: number; won: boolean; all: [number, number] }; pro?: After }
/** One finished match, added to the record. */
export function settle(s: Save, r: Report, foe: Rival, league: boolean): { save: Save; paid: Paid } {
  const S = r.S, res = Math.sign(S.score[0] - S.score[1]), done = r.goals.filter((g) => g.done).length, his = league && meets(s.ln), [you, he] = S.rivalDuels, beat = his && you > he, gain = earn(S, done, s.xp, beat), key = league ? "league" : foe.id;
  const n: Save = { ...s, learnt: true, xp: gain.to, matches: s.matches + 1, goals: s.goals + S.me.goals, falls: { ...s.falls, [key]: res < 0 ? (s.falls[key] ?? 0) + 1 : 0 } }, paid: Paid = { gain };
  if (league) { n.cups = cupsAfter(s.cups, res, done, s.bestCups); n.bestCups = Math.max(s.bestCups, n.cups); n.ln = s.ln + 1; const a = division(s.bestCups), b = division(n.bestCups); paid.cups = { from: s.cups, to: n.cups, up: b > a ? DIVISIONS[b].name : "" }; } else n.stars = { ...s.stars, [foe.id]: Math.max(s.stars[foe.id] ?? 0, r.stars) };
  if (his) { n.him = you === he ? s.him : [s.him[0] + (beat ? 1 : 0), s.him[1] + (beat ? 0 : 1)]; paid.him = { you, he, won: beat, all: n.him }; }
  return { save: n, paid };
}

/** One career match, played: experience for you, and the season moves on. */
export function settlePro(s: Save, r: Report, f: Fixture): { save: Save; paid: Paid } {
  const c = s.pro; if (!c) return { save: s, paid: { gain: earn(r.S, 0, s.xp) } }; const S = r.S, done = r.goals.filter((g) => g.done).length, [you, he] = S.rivalDuels, beat = f.vance && you > he, gain = earn(S, done, s.xp, beat);
  const m: Played = { score: [...S.score] as [number, number], pens: S.pens, goals: S.me.goals, assists: S.me.assists, rating: r.rating }, pro = after(c, m), big: [string, number][] = pro.career.review && !c.review ? pro.career.review.won.map((w) => [w, w === "The Golden Ball" ? 600 : 150]) : pro.career.nat?.won ? [["Nations Cup winners", 400]] : [];
  for (const b of big) { gain.lines.push(b); gain.xp += b[1]; gain.to += b[1]; }
  const n: Save = { ...s, xp: gain.to, matches: s.matches + 1, goals: s.goals + S.me.goals, pro: told(c, pro.career, f, m), him: f.vance && you !== he ? [s.him[0] + (beat ? 1 : 0), s.him[1] + (beat ? 0 : 1)] : s.him };
  return { save: n, paid: { gain, pro, him: f.vance ? { you, he, won: beat, all: n.him } : undefined } };
}
/** Rested, or walked off early: your team finishes it without you. */
export function skipPro(s: Save, from: [number, number] = [0, 0], left = 1): Save { const c = s.pro, f = c && nextUp(c); if (!c || !f) return s; const m = without(c, f, from, left); return { ...s, pro: told(c, after(c, m).career, f, m) }; }
/** Hang up the boots: into the hall of fame, and a new player starts from nothing. */
export const hangUp = (s: Save): Save => (s.pro && s.pro.phase !== "done" ? { ...s, pro: retire(s.pro), legends: [legend(s.pro), ...s.legends].slice(0, 12) } : s);
/** A brand new player: his own experience, points and moves. */
export const newBoy = (s: Save, c: Career): Save => ({ ...s, pro: c, kit: c.club, been: s.been.includes(c.club) ? s.been : [...s.been, c.club], ...(s.legends.length ? { xp: 0, spent: {}, perks: [] } : {}) });
