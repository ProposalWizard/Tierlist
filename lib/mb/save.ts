/** lib/mb/save.ts — how far you are. Kept on this device; a world you share is on both devices, and put together again whenever you meet. */
import { LEVELS, OLD, WALK } from "./levels"; import { join, newTrip, tidyTrip, type Trip } from "./map"; import { LIVES, POWERS, type Power } from "./sim";
/** One player's count: lives left, continues used, drops towards the next life, and how they are dressed. */
export interface Tally { lives: number; conts: number; bank: number; h: number; p: Power }
export type Who = "solo" | "net" | "moss" | "bramble";
/** A world shared with one friend. Its code is also the room's code, so the same link always works. */
export interface Shared { code: string; /** you made it: you are Mo and you lead */ mine: boolean; pal: string; trip: Trip; t: Tally; /** when you last played it */ at: number }
export const start = (): Tally => ({ lives: LIVES, conts: 0, bank: 0, h: 1, p: "" });
export interface Save { open: number; seeds: number[]; best: number[]; name: string; sound: boolean; music: boolean; /** the wider picture */ wide: boolean; /** both players always in one picture */ one: boolean; tally: Record<Who, Tally>; solo: Trip; local: Trip; worlds: Shared[] }
const KEY = "kib.mb.save", N = LEVELS.length;
export const fresh = (): Save => ({ open: 0, seeds: Array(N).fill(0), best: Array(N).fill(0), name: "", sound: true, music: true, wide: false, one: false, tally: { solo: start(), net: start(), moss: start(), bramble: start() }, solo: newTrip(), local: newTrip(), worlds: [] });
const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const one = (t: Partial<Tally> | undefined): Tally => { if (!t || typeof t !== "object") return start(); const p = POWERS.includes(t.p as Power) ? (t.p as Power) : ""; return { lives: typeof t.lives === "number" ? int(t.lives, 99) : LIVES, conts: int(t.conts, 9999), bank: int(t.bank, 49), h: p || t.h === 2 ? 2 : 1, p }; };
export function tidy(o: unknown): Save { const f = fresh(), r = (o && typeof o === "object" ? o : {}) as Partial<Save>, list = (v: unknown, max: number) => f.seeds.map((_, i) => int(Array.isArray(v) ? v[i] : 0, max)); return { open: int(r.open, WALK - 1), seeds: list(r.seeds, 7), best: Array.isArray(r.best) ? f.best.map((_, i) => { const b = r.best![i]; return typeof b === "number" && b > 0 && b < 36000 ? b : 0; }) : f.best, name: typeof r.name === "string" ? r.name.slice(0, 14) : "", sound: r.sound !== false, music: r.music !== false, wide: r.wide === true, one: r.one === true, tally: { solo: one(r.tally?.solo), net: one(r.tally?.net), moss: one(r.tally?.moss), bramble: one(r.tally?.bramble) }, solo: tidyTrip(r.solo), local: tidyTrip(r.local), worlds: (Array.isArray(r.worlds) ? r.worlds : []).filter((w) => w && typeof w.code === "string" && /^[A-Z0-9]{5}$/.test(w.code)).slice(0, 12).map((w) => ({ code: w.code, mine: w.mine === true, pal: typeof w.pal === "string" ? w.pal.slice(0, 14) : "", trip: tidyTrip(w.trip), t: one(w.t), at: int(w.at, 1e14) })) }; }
export function load(): Save { try { return tidy(JSON.parse(localStorage.getItem(KEY) ?? "null")); } catch { return fresh(); } }
export function keep(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } }
/** After a bell: opens the next of the first places, adds the seeds, keeps the best time. */
export function finished(s: Save, lv: number, seeds: number, time: number): Save { return { ...s, open: lv < WALK ? Math.max(s.open, Math.min(WALK - 1, lv + 1)) : s.open, seeds: lv < OLD ? s.seeds.map((v, i) => (i === lv ? v | seeds : v)) : s.seeds, best: s.best.map((v, i) => (i === lv && time > 0 && (!v || time < v) ? time : v)) }; }
/** Add or change a shared world, newest first. Progress is only ever added to. */
export function putWorld(s: Save, code: string, o: Partial<Omit<Shared, "code">>): Save { const w = s.worlds.find((q) => q.code === code) ?? { code, mine: false, pal: "", trip: newTrip(), t: start(), at: 0 }; return { ...s, worlds: [{ ...w, ...o, trip: o.trip ? join(w.trip, o.trip) : w.trip, at: Date.now() }, ...s.worlds.filter((q) => q.code !== code)].slice(0, 12) }; }
export const count = (bits: number) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
