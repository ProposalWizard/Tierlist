/** lib/mb/save.ts — how far you are. Kept on this device and, when signed in, on the account (cloud.ts). A world you share is also on your friend's device, and put together again whenever you meet. */
import { LEVELS, OLD, WALK } from "./levels"; import { packOf, type PackId } from "./packs"; import { join, KEPT, newTrip, tidyTrip, type Trip } from "./map"; import { LIVES, POWERS, type Power } from "./sim"; import { HEROES, isHero, type Hero } from "./who"; import { cleanName, newCode } from "../gaffers/net/room";
/** One player's count: lives left, continues used, drops towards the next life, and how they are dressed. */
export interface Tally { lives: number; conts: number; bank: number; h: number; p: Power }
/** Somebody in a world: who they are and everything they have (Mikey, 28 Dec 2026: "his character might have 7 continues and might currently have a fire suit"). `n` goes up with every change, so the newest copy is known; 0 = never played.
 * There are exactly four, always: Mo, Barry, Pip and Dilly, one of each (Mikey, 28 Dec 2026: "there are only four characters … not duplicate"). Lives and continues belong to the character, not to whoever is playing it. */
export interface Char { id: string; name: string; hero: Hero; t: Tally; n: number }
/** A saved world. Play it alone, two on one screen, or with a friend: its code is also the room's code, so the same link always works. */
export interface Shared { code: string; name: string; /** you made it: you lead */ mine: boolean; pal: string; trip: Trip; chars: Char[]; /** who you were last here */ me: string; /** when you last played it */ at: number }
export const start = (): Tally => ({ lives: LIVES, conts: 0, bank: 0, h: 1, p: "" });
export interface Save { /** the account this belongs to, once known */ by: string; open: number; seeds: number[]; best: number[]; name: string; sound: boolean; music: boolean; /** the wider picture */ wide: boolean; /** both players always in one picture */ one: boolean; /** the old way to play on a phone: buttons on the picture */ buttons: boolean; /** the faint stick under the left thumb is drawn */ stick: boolean; /** let go = stop dead, no sliding on */ halt: boolean; /** jumps a little higher: being tried out */ high: boolean; /** the look: packs.ts */ pack: PackId; /** the swipes already done once (components/mb/Swipes.tsx) */ knows: number; worlds: Shared[]; /** worlds deleted, and when: another device must not bring them back */ gone: Record<string, number> }
const KEY = "kib.mb.save", N = LEVELS.length;
export const fresh = (): Save => ({ by: "", open: 0, seeds: Array(N).fill(0), best: Array(N).fill(0), name: "", sound: true, music: true, wide: false, one: false, buttons: false, stick: true, halt: false, high: false, pack: "garden", knows: 0, worlds: [], gone: {} });
const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const one = (t: Partial<Tally> | undefined): Tally => { if (!t || typeof t !== "object") return start(); const p = POWERS.includes(t.p as Power) ? (t.p as Power) : ""; return { lives: typeof t.lives === "number" ? int(t.lives, 99) : LIVES, conts: int(t.conts, 9999), bank: int(t.bank, 49), h: p || t.h === 2 ? 2 : 1, p }; };
export function tidyChar(o: unknown): Char | null { const c = o as Partial<Char> | null; return c && typeof c === "object" && typeof c.id === "string" && /^[a-z0-9]{1,12}$/.test(c.id) ? { id: `h${isHero(c.hero) ? c.hero : 0}`, name: "", hero: isHero(c.hero) ? c.hero : 0, t: one(c.t), n: int(c.n, 1e9) } : null; }
const newer = (a: Char, b: Char) => (b.n > a.n || (b.n === a.n && JSON.stringify(b) > JSON.stringify(a)) ? b : a);
/** All four, in order; two of the same become the one played most. */
const four = (l: Char[]): Char[] => HEROES.map((h) => l.filter((c) => c.hero === h).reduce((a, b) => newer(a, b), blank(h)));
export const blank = (hero: Hero): Char => ({ id: `h${hero}`, name: "", hero, t: start(), n: 0 });
export const tidyCast = (l: unknown): Char[] => four(Array.isArray(l) ? l.slice(0, 8).map(tidyChar).filter((c): c is Char => !!c) : []);
/** Before 28 Dec 2026 everybody had a bag of their own: they are all tipped into the team's. */
const tipped = (l: unknown, t: Trip): Trip => { if (!Array.isArray(l)) return t; const b = { ...t.in }; for (const c of l.slice(0, 8)) for (const k of KEPT) b[k] = Math.max(b[k], 0) + int((c as { t?: { bag?: Record<string, number> } })?.t?.bag?.[k], 99); return { ...t, in: b }; };
const meOf = (l: unknown, me: unknown): string => { const c = Array.isArray(l) ? (l as Partial<Char>[]).find((q) => q?.id === me) : undefined; return c && isHero(c.hero) ? `h${c.hero}` : ""; };
const tidyGone = (g: unknown) => { const o: Record<string, number> = {}; if (g && typeof g === "object") for (const [k, v] of Object.entries(g).slice(-60)) if (CODE.test(k)) o[k] = int(v, 1e14); return o; };
const CODE = /^[A-Z0-9]{5}$/; /** the most worlds in one save */ const MOST = 40;
/** What a save looked like before 28 Dec 2026: one trip alone, one for two on a screen, and worlds without characters. */
interface Old { hero?: number; tally?: Partial<Record<"solo" | "net" | "moss" | "bramble", Partial<Tally>>>; solo?: unknown; local?: unknown }
function tidyWorlds(r: Partial<Save> & Old): Shared[] {
  const l: Shared[] = (Array.isArray(r.worlds) ? r.worlds : []).filter((w) => w && typeof w.code === "string" && CODE.test(w.code)).slice(0, MOST).map((w) => { const pal = cleanName(w.pal), mine = w.mine === true, was = (w as { t?: Partial<Tally> }).t, had: unknown[] = Array.isArray(w.chars) ? w.chars : was ? [{ id: "c0", hero: mine ? 0 : 1, t: was, n: 1 }] : []; return { code: w.code, name: cleanTitle(w.name) || (pal ? `With ${pal}` : "My world"), mine, pal, trip: tipped(had, tidyTrip(w.trip)), chars: tidyCast(had), me: meOf(had, was ? "c0" : w.me), at: int(w.at, 1e14) }; });
  const add = (o: unknown, title: string, list: [0 | 1, Partial<Tally> | undefined][]) => { const trip = tidyTrip(o); if (!o || (!trip.n && !trip.done && !trip.seen)) return; l.push({ code: newCode(), name: title, mine: true, pal: "", trip: tipped(list.map(([, t]) => ({ t })), trip), chars: tidyCast(list.map(([hero, t], i) => ({ id: `c${i}`, hero, t, n: 1 }))), me: `h${list[0][0]}`, at: 1 }); };
  add(r.solo, "My world", [[r.hero === 1 ? 1 : 0, r.tally?.solo]]); add(r.local, "Two on one screen", [[0, r.tally?.moss], [1, r.tally?.bramble]]); return l;
}
export const cleanTitle = (t: unknown) => (typeof t === "string" ? t.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, "").replace(/\s+/g, " ").trimStart().slice(0, 20) : "");
export function tidy(o: unknown): Save { const f = fresh(), r = (o && typeof o === "object" ? o : {}) as Partial<Save>, list = (v: unknown, max: number) => f.seeds.map((_, i) => int(Array.isArray(v) ? v[i] : 0, max)); return { by: typeof r.by === "string" ? r.by.slice(0, 40) : "", open: int(r.open, WALK - 1), seeds: list(r.seeds, 7), best: Array.isArray(r.best) ? f.best.map((_, i) => { const b = r.best![i]; return typeof b === "number" && b > 0 && b < 36000 ? b : 0; }) : f.best, name: typeof r.name === "string" ? r.name.slice(0, 14) : "", sound: r.sound !== false, music: r.music !== false, wide: r.wide === true, one: r.one === true, buttons: r.buttons === true, stick: r.stick !== false, halt: r.halt === true, high: r.high === true, pack: packOf(r.pack).id, knows: int(r.knows, 255), worlds: tidyWorlds(r), gone: tidyGone(r.gone) }; }
const read = (k: string): Save | null => { try { const t = localStorage.getItem(k); return t ? tidy(JSON.parse(t)) : null; } catch { return null; } };
export function load(): Save { const s = read(KEY) ?? fresh(); keep(s); return s; }
export function keep(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } }
/** Somebody signed in: a save that has no owner yet becomes theirs; one that is somebody else's is put aside for when they are back. */
export function claim(s: Save, by: string): Save { if (s.by === by) return s; if (!s.by) return { ...s, by }; try { localStorage.setItem(`${KEY}.${s.by}`, JSON.stringify(s)); } catch { /* full */ } const f = read(`${KEY}.${by}`) ?? fresh(); return { ...f, by, sound: s.sound, music: s.music, wide: s.wide, buttons: s.buttons, stick: s.stick, halt: s.halt, high: s.high, pack: s.pack }; }
/* ── the same save on two devices ── nothing is ever taken away: what one of them has, both have. */
export const joinCast = (a: Char[], b: Char[]): Char[] => four([...a, ...b]);
const joinWorld = (a: Shared, b: Shared): Shared => { const n = b.at > a.at || (b.at === a.at && JSON.stringify(b) > JSON.stringify(a)) ? b : a, o = n === a ? b : a; return { ...n, mine: a.mine || b.mine, pal: n.pal || o.pal, me: n.me || o.me, trip: join(a.trip, b.trip), chars: joinCast(a.chars, b.chars) }; };
/** `a` is this device: its own settings stay. */
export function merge(a: Save, b: Save): Save {
  const gone = { ...a.gone }; for (const [k, v] of Object.entries(b.gone)) gone[k] = Math.max(v, gone[k] ?? 0);
  const m = new Map(a.worlds.map((w) => [w.code, w])); for (const w of b.worlds) { const o = m.get(w.code); m.set(w.code, o ? joinWorld(o, w) : w); }
  return { ...a, name: a.name || b.name, open: Math.max(a.open, b.open), seeds: a.seeds.map((v, i) => v | (b.seeds[i] ?? 0)), best: a.best.map((v, i) => Math.min(v || 1e9, b.best[i] || 1e9) % 1e9), knows: a.knows | b.knows, gone, worlds: Array.from(m.values()).filter((w) => !(gone[w.code] >= w.at)).sort((p, q) => q.at - p.at || (p.code < q.code ? -1 : 1)).slice(0, MOST) };
}
/** What goes to the account. Sound, buttons and the look belong to the device. */
export const share = (s: Save) => ({ v: 2, name: s.name, open: s.open, seeds: s.seeds, best: s.best, knows: s.knows, worlds: s.worlds, gone: s.gone });
/** After a bell: opens the next of the first places, adds the seeds, keeps the best time. */
export function finished(s: Save, lv: number, seeds: number, time: number): Save { return { ...s, open: lv < WALK ? Math.max(s.open, Math.min(WALK - 1, lv + 1)) : s.open, seeds: lv < OLD ? s.seeds.map((v, i) => (i === lv ? v | seeds : v)) : s.seeds, best: s.best.map((v, i) => (i === lv && time > 0 && (!v || time < v) ? time : v)) }; }
/** Add or change a world, newest first. Progress is only ever added to. */
export function putWorld(s: Save, code: string, o: Partial<Omit<Shared, "code">>): Save { const w = s.worlds.find((q) => q.code === code) ?? { code, name: "My world", mine: false, pal: "", trip: newTrip(), chars: tidyCast([]), me: "", at: 0 }; return { ...s, worlds: [{ ...w, ...o, trip: o.trip ? join(w.trip, o.trip) : w.trip, at: Date.now() }, ...s.worlds.filter((q) => q.code !== code)].slice(0, MOST) }; }
export const dropWorld = (s: Save, code: string): Save => ({ ...s, worlds: s.worlds.filter((w) => w.code !== code), gone: { ...s.gone, [code]: Date.now() } });
/** A name for a new world that is not taken yet. */
export const freeTitle = (s: Save) => { const b = s.name ? `${s.name}'s world` : "My world"; let t = b, i = 2; while (s.worlds.some((w) => w.name === t)) t = `${b} ${i++}`; return t.slice(0, 20); };
export const count = (bits: number) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
