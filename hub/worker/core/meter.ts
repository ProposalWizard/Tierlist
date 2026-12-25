/** Rows read and written, counted here and not yet in the hub's total. */
export interface Tally { read: number; wrote: number }
/** Takes what was counted so far. Counting starts again from nothing. */
export const take = (t: Tally): Tally => { const n = { read: t.read, wrote: t.wrote }; t.read = t.wrote = 0; return n; };
/** What the whole hub read and wrote today (a UTC day, the way Cloudflare counts): every profile and the address book together. */
export interface Meter { day: string; read: number; wrote: number; /** Earlier days, newest first. */ days: { day: string; read: number; wrote: number }[] }
/** What Cloudflare's free plan gives a whole account in a day. Past it, every database stops until midnight UTC, and so does every post. */
export const ALLOWED = { read: 5_000_000, wrote: 100_000 };
export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Turns the page to a new day, and keeps the last thirty. True when it did. */
export function turn(m: Meter, now: number): boolean { const day = utcDay(now); if (m.day === day) return false; if (m.day) m.days = [{ day: m.day, read: m.read, wrote: m.wrote }, ...m.days].slice(0, 30); m.day = day; m.read = m.wrote = 0; return true; }
/** The part of today's allowance that is gone: 0.4 is 40%. */
export const usedOf = (m: { read: number; wrote: number }) => Math.max(m.read / ALLOWED.read, m.wrote / ALLOWED.wrote);
