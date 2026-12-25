/**
 * LIVE MATCH: WHAT YOU'VE DONE. Stars on the Road, unlocked kits, today's
 * challenge. Kept in this browser under its own name; the career, its save and
 * its money are never read or written here.
 */
import type { State } from "./base";
import { ROAD } from "./teams";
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

export interface KitPick { id: string; name: string; stars: number; shirt: string; trim: string; shorts: string; socks: string }
export const KITS: KitPick[] = [
  { id: "royal", name: "Royal", stars: 0, shirt: "#1d4ed8", trim: "#ffffff", shorts: "#ffffff", socks: "#1d4ed8" }, { id: "ember", name: "Ember", stars: 2, shirt: "#e0432f", trim: "#ffffff", shorts: "#ffffff", socks: "#e0432f" }, { id: "forest", name: "Forest", stars: 5, shirt: "#146c43", trim: "#f2d16b", shorts: "#ffffff", socks: "#146c43" },
  { id: "violet", name: "Violet", stars: 8, shirt: "#6d3bd1", trim: "#ffffff", shorts: "#241447", socks: "#6d3bd1" }, { id: "mint", name: "Mint", stars: 12, shirt: "#7ce0c3", trim: "#11342b", shorts: "#11342b", socks: "#7ce0c3" }, { id: "midnight", name: "Midnight", stars: 16, shirt: "#15181f", trim: "#7fd1e8", shorts: "#15181f", socks: "#15181f" }, { id: "gold", name: "Golden Ball", stars: 21, shirt: "#e3b02c", trim: "#1b1b1f", shorts: "#1b1b1f", socks: "#e3b02c" },
];

export interface Save { v: 2; stars: Record<string, number>; kit: string; learnt: boolean; best: number; day: { d: string; tries: number; best: number }; streak: number; last: string; matches: number; goals: number }
const KEY = "gb-live-v2", fresh = (): Save => ({ v: 2, stars: {}, kit: "royal", learnt: false, best: 0, day: { d: "", tries: 0, best: 0 }, streak: 0, last: "", matches: 0, goals: 0 });
export function load(): Save { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); return s && s.v === 2 ? { ...fresh(), ...s } : fresh(); } catch { return fresh(); } }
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
