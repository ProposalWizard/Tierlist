import type { Db } from "../core/db";
import type { Meter } from "../core/meter";
/** The rules' database door, with Cloudflare's own storage behind it. With a meter it counts what everything costs. */
export const durableDb = (s: DurableObjectStorage, m?: Meter): Db => {
  const go = (sql: string, a: unknown[]) => { const c = s.sql.exec(sql, ...(a as SqlStorageValue[])), r = c.toArray(); if (m) { m.read += c.rowsRead; m.wrote += c.rowsWritten; } return r; };
  return { all: (sql, ...a) => go(sql, a) as never, run: (sql, ...a) => { go(sql, a); }, tx: (fn) => s.transactionSync(fn) };
};
