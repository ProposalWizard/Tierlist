import type { Db } from "../core/db";
import type { Tally } from "../core/meter";
/** The rules' database door, with Cloudflare's own storage behind it. With a tally it counts what everything costs. */
export const durableDb = (s: DurableObjectStorage, m?: Tally): Db => {
  const go = <R>(sql: string, a: unknown[], take: (c: SqlStorageCursor<Record<string, SqlStorageValue>>) => R) => { const c = s.sql.exec(sql, ...(a as SqlStorageValue[])); try { return take(c); } finally { if (m) { m.read += c.rowsRead; m.wrote += c.rowsWritten; } } }, list = (sql: string, a: unknown[]) => go(sql, a, (c) => c.toArray());
  return { all: (sql, ...a) => list(sql, a) as never, each: (sql, row, ...a) => go(sql, a, (c) => { for (const r of c) row(r as never); }), run: (sql, ...a) => { list(sql, a); }, tx: (fn) => s.transactionSync(fn) };
};
