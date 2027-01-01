/** What is kept on this device. */
import type { Side } from "@/lib/footballchess/rules";
export interface SavedGame { mode: "cpu" | "two"; rival: number; first: Side; deal: number; moves: number[] }
export interface Save { v: 1; learnt: boolean; /** the best rival beaten, -1 = none */ beat: number; wins: number[]; game: SavedGame | null; /** who kicks off next against each */ next: number[]; solved: number[]; /** games begun: each has the next line-up */ deal: number; days: Record<string, 1 | 2>; sound: boolean; told: string[] }
const KEY = "kib-footballchess-1";
export const fresh = (): Save => ({ v: 1, learnt: false, beat: -1, wins: [], game: null, next: [], solved: [], deal: 0, days: {}, sound: true, told: [] });
export function load(): Save { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); return s && s.v === 1 ? { ...fresh(), ...s } : fresh(); } catch { return fresh(); } }
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* no room, or not allowed: the game still plays */ } }
