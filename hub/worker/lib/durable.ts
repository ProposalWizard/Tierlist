import type { Db } from "../core/db";
/** Rows read and written in the database today (a UTC day, the way Cloudflare counts). */
export interface Meter { day: string; read: number; wrote: number; /** Earlier days, newest first. */ days: { day: string; read: number; wrote: number }[] }
/** What Cloudflare's free plan gives a whole account in a day. Past it, every database stops until midnight UTC, and so does every post. */
export const ALLOWED = { read: 5_000_000, wrote: 100_000 };
export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Turns the page to a new day, and keeps the last thirty. True when it did. */
export function turn(m: Meter, now: number): boolean { const day = utcDay(now); if (m.day === day) return false; if (m.day) m.days = [{ day: m.day, read: m.read, wrote: m.wrote }, ...m.days].slice(0, 30); m.day = day; m.read = m.wrote = 0; return true; }
/** The part of today's allowance that is gone: 0.4 is 40%. */
export const usedOf = (m: { read: number; wrote: number }) => Math.max(m.read / ALLOWED.read, m.wrote / ALLOWED.wrote);
/** The rules' database door, with Cloudflare's own storage behind it. With a meter it counts what everything costs. */
export const durableDb = (s: DurableObjectStorage, m?: Meter): Db => {
  const go = (sql: string, a: unknown[]) => { const c = s.sql.exec(sql, ...(a as SqlStorageValue[])), r = c.toArray(); if (m) { m.read += c.rowsRead; m.wrote += c.rowsWritten; } return r; };
  return { all: (sql, ...a) => go(sql, a) as never, run: (sql, ...a) => { go(sql, a); }, tx: (fn) => s.transactionSync(fn) };
};
