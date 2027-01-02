/** WHILE YOU ARE OUT: your ground stands on its own. Who came, what your layout did about it, and what they took. Pure and seeded, so the replay is the raid itself played again, never a made-up one. */
import { AWAY } from "./data";
import * as own from "./base";
import { made, someone, type Near } from "./climb";
import { openBase, packBase } from "./friend";
import { DT, Raid, type Base } from "./raid";
import { Sender, visitors } from "./visit";
const hash = (a: number, b: number) => { let h = (a ^ Math.imul(b + 1, 2654435761)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; return ((h ^ (h >>> 13)) >>> 0) % 2147483646 + 1; }, part = (s: number) => (s % 9973) / 9973;
/** somebody about your size */
export const caller = (c: own.Club, seed: number): Near => someone(c.cups, seed);
/** the club that came, made again from the log */
export const whoCame = (e: own.Call_): Near => made(e.seed, e.rating);
export const nameOf = (e: own.Call_) => e.real?.name ?? whoCame(e).name;
/** the raid on your ground with nobody at the bench */
export function theirs(base: Base, seed: number) { const lvl = base.things.find((t) => t.kind === "stadium")!.level, raid = new Raid(base, visitors(base, seed), { sponge: lvl > 1 ? 1 : 0, roar: 0, smoke: 0 }, seed), sender = new Sender(raid, seed); let inAt = 0; return { raid, sender, /** one tick; they go inside as soon as they can */ step() { sender.step(); raid.step(); if (raid.broken && !raid.over) { inAt ||= raid.t; if (raid.standing.length <= 4 || raid.down >= 0.5 || raid.t > inAt + 8) raid.stop(); } } }; }
/** what the three got them inside, with your team left to get on with it: better schools, better odds */
export const wonInside = (c: own.Club, seed: number, now: number) => part(seed * 7) < AWAY.inside - AWAY.school * (own.power(c, "keeper", now) + own.power(c, "tackle", now));
/** One raid at a moment you were not looking. */
export function raided(c: own.Club, seed: number, now: number): own.Club {
  const base = own.asBase(c, now), q = theirs(base, seed); for (let t = 0; t < 130 && !q.raid.over; t += DT) q.step(); const r = q.raid, inn = r.broken && r.standing.length > 0, won = inn && wonInside(c, seed, now), stars = +(r.down >= 0.5) + +inn + +won, his = caller(c, seed).rating, out = own.visited(c, stars, { cash: r.cash, talent: r.talent }, now, false, his);
  return { ...out.club, log: [{ seed, rating: his, at: now, stars: [r.down >= 0.5, inn, won] as [boolean, boolean, boolean], cash: r.cash, talent: r.talent, cups: out.cups, paid: false, seen: false, base: packBase(base), finds: [...c.finds], cashWas: base.cash, talentWas: base.talent }, ...c.log].slice(0, AWAY.keep) };
}
/** Everybody who came between the last time you looked and now. A shield keeps them off; each raid that gets through earns you one. */
export function away(c: own.Club, now: number): own.Club {
  if (now - c.seen < AWAY.after || !own.guns(c, now) || c.raids < 2) return { ...c, seen: Math.max(c.seen, now) }; let t = Math.max(c.seen + AWAY.after, now - AWAY.back), n = 0, q = c;
  for (;;) { t = Math.max(t, q.shield); const seed = hash(Math.floor(c.seen / 1000), n), when = t + AWAY.gap * (0.3 + part(seed)); if (when >= now || n >= AWAY.most) break; q = raided(q, seed, when); t = when; n++; } return { ...q, seen: now };
}
/** the ground as it stood that day, for the replay */
export const then = (e: own.Call_, name: string): Base | null => { const b = openBase(e.base, name, true); return b && { ...b, finds: e.finds, cash: e.cashWas, talent: e.talentWas }; };
/** your free raid back: their ground, with what they took from you lying on top of what they had */
export const revenge = (e: own.Call_): Near => { const f = whoCame(e); return { ...f, cash: Math.round(f.cash + e.cash), talent: Math.round(f.talent + e.talent) }; };
