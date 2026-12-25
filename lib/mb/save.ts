/** lib/mb/save.ts — how far you are. Kept on this device only. */
import { LEVELS, WALK } from "./levels"; import { LIVES } from "./sim";
/** One player's count: lives left, continues used, drops towards the next life. */
export interface Tally { lives: number; conts: number; bank: number }
export type Who = "solo" | "net" | "moss" | "bramble";
export const start = (): Tally => ({ lives: LIVES, conts: 0, bank: 0 });
export interface Save { open: number; seeds: number[]; best: number[]; name: string; sound: boolean; music: boolean; /** the wider picture */ wide: boolean; tally: Record<Who, Tally> }
const KEY = "kib.mb.save", N = LEVELS.length;
export const fresh = (): Save => ({ open: 0, seeds: Array(N).fill(0), best: Array(N).fill(0), name: "", sound: true, music: true, wide: false, tally: { solo: start(), net: start(), moss: start(), bramble: start() } });
const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const one = (t: Partial<Tally> | undefined): Tally => (t && typeof t === "object" ? { lives: typeof t.lives === "number" ? int(t.lives, 99) : LIVES, conts: int(t.conts, 9999), bank: int(t.bank, 49) } : start());
export function tidy(o: unknown): Save { const f = fresh(), r = (o && typeof o === "object" ? o : {}) as Partial<Save>, list = (v: unknown, max: number) => f.seeds.map((_, i) => int(Array.isArray(v) ? v[i] : 0, max)); return { open: int(r.open, WALK - 1), seeds: list(r.seeds, 7), best: Array.isArray(r.best) ? f.best.map((_, i) => { const b = r.best![i]; return typeof b === "number" && b > 0 && b < 36000 ? b : 0; }) : f.best, name: typeof r.name === "string" ? r.name.slice(0, 14) : "", sound: r.sound !== false, music: r.music !== false, wide: r.wide === true, tally: { solo: one(r.tally?.solo), net: one(r.tally?.net), moss: one(r.tally?.moss), bramble: one(r.tally?.bramble) } }; }
export function load(): Save { try { return tidy(JSON.parse(localStorage.getItem(KEY) ?? "null")); } catch { return fresh(); } }
export function keep(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } }
/** After a bell: opens the next place, adds the seeds, keeps the best time. */
export function finished(s: Save, lv: number, seeds: number, time: number): Save { return { ...s, open: lv < WALK ? Math.max(s.open, Math.min(WALK - 1, lv + 1)) : s.open, seeds: s.seeds.map((v, i) => (i === lv ? v | seeds : v)), best: s.best.map((v, i) => (i === lv && time > 0 && (!v || time < v) ? time : v)) }; }
export const count = (bits: number) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
