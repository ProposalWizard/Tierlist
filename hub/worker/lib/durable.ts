import type { Db } from "../core/db";
/** The rules' database door, with Cloudflare's own storage behind it. */
export const durableDb = (s: DurableObjectStorage): Db => ({ all: (sql, ...a) => s.sql.exec(sql, ...a).toArray() as never, run: (sql, ...a) => { s.sql.exec(sql, ...a); }, tx: (fn) => s.transactionSync(fn) });
