/**
 * REAL PLAYERS' GROUNDS: you are sent to one, and he finds out who came. No database here: the site gives a `Yard` (app/api/raiders), the tests one kept in memory.
 * What a phone says is never taken on trust: the server plays the raid again from the orders, on the ground it handed out, and counts the stars itself. Only the match inside (the third star) is believed, and only if the men did get in.
 * A rating is kept on the phone, because most raids are on made-up clubs. The server only uses it to find somebody near you, and lets it rise by no more than RISE a day.
 */
import { heldWorth } from "./climb";
import { AWAY, CALL_IDS, FIND_IDS, LAD_IDS, LADS, type Call, type Find, type Lad } from "./data";
import { openBase } from "./friend";
import { DT, Raid, type Base } from "./raid";
export interface Order { t: number; drop?: Lad; call?: Call; x: number; y: number }
/** enough to play a raid again, step for step */
export interface Told { army: Record<Lad, number>; calls: Record<Call, number>; pitch: number; orders: Order[]; /** when it stopped */ end: number }
export interface Ground { user: string; name: string; rating: number; ground: number[]; finds: Find[]; shield: number; at: number }
export interface Visit { id: string; by: string; on: string; seed: number; ground: number[]; finds: Find[]; byName: string; onName: string; byRating: number; onRating: number; opened: number; done: number | null; stars: [boolean, boolean, boolean] | null; share: number; told: Told | null; seen: boolean }
export interface Yard {
  ground(user: string): Promise<Ground | null>; keep(g: Ground): Promise<void>;
  /** grounds between these ratings, played lately, with no shield, not this man's */ near(user: string, lo: number, hi: number, since: number, now: number): Promise<Ground[]>;
  open(v: Visit): Promise<void>; visit(id: string): Promise<Visit | null>; /** closes it once; false if it was closed already */ close(v: Visit): Promise<boolean>;
  /** whom he has been sent to since then */ been(user: string, since: number): Promise<string[]>; /** finished visits to him he has not seen */ news(user: string): Promise<Visit[]>; saw(user: string, ids: string[]): Promise<void>;
}
export interface Met { id: string; name: string; rating: number; seed: number; ground: number[]; finds: Find[] }
export interface Came { id: string; name: string; rating: number; seed: number; at: number; stars: [boolean, boolean, boolean]; share: number; told: Told; ground: number[]; finds: Find[] }
export type Reply = { on: false } | { on: true; signedIn: false } | { on: true; signedIn: true; met?: Met | null; came?: Came[]; ok?: boolean };
/** what the game is given to talk to the site with. null: nobody there */
export interface Gate { keep(name: string, rating: number, ground: number[], finds: Find[]): Promise<Reply | null>; find(): Promise<Reply | null>; revenge(id: string): Promise<Reply | null>; done(id: string, told: Told, won: boolean): Promise<Reply | null>; news(): Promise<Reply | null> }
export const RISE = 400, DAY = 86_400_000, SLOW = 20_000;
const num = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi, whole = (v: unknown, lo: number, hi: number): v is number => num(v, lo, hi) && Number.isInteger(v);
const ODD = new RegExp("[^\\p{L}\\p{N} .'&-]", "gu");
export const cleanClub = (v: unknown) => (typeof v === "string" ? v.replace(ODD, "").replace(/\s+/g, " ").trim().slice(0, 18) : "") || "A club";
export const goodFinds = (v: unknown): Find[] => (Array.isArray(v) ? FIND_IDS.filter((f) => v.includes(f)) : []);
/** orders from a phone, or null if they make no sense */
export function openTold(v: unknown): Told | null {
  const q = v as Told; if (!q || typeof q !== "object" || !Array.isArray(q.orders) || q.orders.length > 400 || !whole(q.pitch, 1, 3) || !num(q.end, 0, 400) || !q.army || !q.calls) return null;
  const army = {} as Record<Lad, number>, calls = {} as Record<Call, number>; let seats = 0; for (const l of LAD_IDS) { if (!whole(q.army[l] ?? 0, 0, 200)) return null; army[l] = q.army[l] ?? 0; seats += army[l] * LADS[l].space; } for (const c of CALL_IDS) { if (!whole(q.calls[c] ?? 0, 0, 1)) return null; calls[c] = q.calls[c] ?? 0; } if (seats > 140) return null;
  let t = 0; const orders: Order[] = []; for (const o of q.orders) { if (!o || !num(o.t, t, 400) || !num(o.x, -60, 100) || !num(o.y, -60, 100)) return null; t = o.t; if (o.drop && LAD_IDS.includes(o.drop)) orders.push({ t, drop: o.drop, x: o.x, y: o.y }); else if (o.call && CALL_IDS.includes(o.call)) orders.push({ t, call: o.call, x: o.x, y: o.y }); else return null; } return { army, calls, pitch: q.pitch, orders, end: q.end };
}
/** gives a raid its orders at their moment; false once it is time to stop */
export function prompter(raid: Raid, q: Told) { let i = 0; return () => { while (i < q.orders.length && q.orders[i].t <= raid.t + 1e-6) { const o = q.orders[i++]; if (o.drop) raid.drop(o.drop, o.x, o.y); else if (o.call) raid.call(o.call, o.x, o.y); } if (raid.t < q.end - 1e-6) return true; raid.stop(); return false; }; }
/** The raid from its orders. `step()` is one tick; true while there is more to see. */
export function again(base: Base, seed: number, q: Told) { const raid = new Raid(base, q.army, q.calls, seed, q.pitch), go = prompter(raid, q); return { raid, step() { if (!go()) return false; raid.step(); return !raid.over; } }; }
export function toldOf(r: Raid, army: Record<Lad, number>, calls: Record<Call, number>, pitch: number): Told { return { army: { ...army }, calls: { ...calls }, pitch, orders: r.log.map((o) => { const q = o as Order; return q.drop ? { t: q.t, drop: q.drop, x: q.x, y: q.y } : { t: q.t, call: q.call, x: q.x, y: q.y }; }), end: r.t }; }
/** a real club keeps its money on its own phone, so what lies there for you goes by its rating */
export const lying = (rating: number) => ({ cash: 150 + Math.round(rating * 0.5), talent: 130 + Math.round(rating * 0.45) });
export const metBase = (m: { name: string; rating: number; ground: number[]; finds: Find[] }): Base | null => { const b = openBase(m.ground, m.name, true); return b && { ...b, ...lying(m.rating), finds: m.finds }; };

export class GroundsDesk {
  constructor(private y: Yard, private id: () => string, private luck: () => number = Math.random) {}
  async keep(user: string, name: unknown, rating: unknown, ground: unknown, finds: unknown, now: number): Promise<boolean> {
    if (!whole(rating, 0, 5000) || !openBase(ground, "x")) return false; const old = await this.y.ground(user), most = (old ? old.rating : 600) + RISE * Math.max(0.05, old ? Math.min(3, (now - old.at) / DAY) : 1);
    await this.y.keep({ user, name: cleanClub(name), rating: Math.round(Math.min(rating, most)), ground: ground as number[], finds: goodFinds(finds), shield: old?.shield ?? 0, at: now }); return true;
  }
  private async send(me: Ground, him: Ground, now: number): Promise<Met> { const v: Visit = { id: this.id(), by: me.user, on: him.user, seed: 1 + Math.floor(this.luck() * 2147483645), ground: him.ground, finds: him.finds, byName: me.name, onName: him.name, byRating: me.rating, onRating: him.rating, opened: now, done: null, stars: null, share: 0, told: null, seen: false }; await this.y.open(v); return { id: v.id, name: him.name, rating: him.rating, seed: v.seed, ground: him.ground, finds: him.finds }; }
  /** somebody within 120, then within 260; never twice in a day */
  async find(user: string, now: number): Promise<Met | null> { const me = await this.y.ground(user); if (!me) return null; const been = new Set(await this.y.been(user, now - DAY)); for (const w of [120, 260]) { const all = (await this.y.near(user, me.rating - w, me.rating + w, now - 30 * DAY, now)).filter((g) => g.user !== user && g.shield <= now && !been.has(g.user)); if (all.length) return this.send(me, all[Math.floor(this.luck() * all.length)], now); } return null; }
  /** once, back to the one who came, shield or no shield */
  async revenge(user: string, id: string, now: number): Promise<Met | null> { const v = await this.y.visit(id), me = await this.y.ground(user); if (!v || !me || v.on !== user || !v.done || (await this.y.been(user, v.done)).includes(v.by)) return null; const him = await this.y.ground(v.by); return him ? this.send(me, him, now) : null; }
  /** he says how it went; the server plays it again and writes down what it sees */
  async done(user: string, id: string, raw: unknown, won: boolean, now: number): Promise<boolean> {
    const v = await this.y.visit(id), told = openTold(raw); if (!v || v.by !== user || v.done || !told || now - v.opened > 30 * 60_000 || now - v.opened < (told.end * 1000) / 8) return false; const base = metBase({ name: v.onName, rating: v.onRating, ground: v.ground, finds: v.finds }); if (!base) return false;
    const q = again(base, v.seed, told); for (let n = 0; n < 400 / DT && q.step(); n++); const r = q.raid, inn = r.broken && r.standing.length > 0, stars: Visit["stars"] = [r.down >= 0.5, r.broken, inn && won], share = Math.min(1, (r.cash + r.talent) / (base.cash + base.talent));
    if (!(await this.y.close({ ...v, done: now, stars, share, told }))) return false; const g = await this.y.ground(v.on), n = stars.filter(Boolean).length; if (g) await this.y.keep({ ...g, rating: Math.max(0, g.rating + heldWorth(g.rating, 20, v.byRating, n, false)), shield: Math.max(g.shield, now + AWAY.shield[n] * 3600e3) }); return true;
  }
  async news(user: string): Promise<Came[]> { const all = (await this.y.news(user)).filter((v) => v.done && v.stars && v.told).slice(0, 6); if (all.length) await this.y.saw(user, all.map((v) => v.id)); return all.map((v) => ({ id: v.id, name: v.byName, rating: v.byRating, seed: v.seed, at: v.done!, stars: v.stars!, share: v.share, told: v.told!, ground: v.ground, finds: v.finds })); }
}
