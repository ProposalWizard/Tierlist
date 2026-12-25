/** Once a day: is anything going out, tidy up, and keep a copy of everything. */
import { gzipSync, gunzipSync } from "node:zlib";
import type { Db, Row, Val } from "../core/db";
import { addDays, momentOf } from "../../shared/time";
import { dayOf } from "../../shared/time";
import type { Engine, Handler } from "./engine";

const DAY = 86_400_000;
const next = (e: Engine, clock: string) => { const tz = e.space.tz, d = dayOf(e.now, tz), at = momentOf(d, clock, tz); return at > e.now + 1000 ? at : momentOf(addDays(d, 1), clock, tz); };
/** Makes sure the daily jobs exist. */
export function dailyJobs(e: Engine) { for (const [k, clock] of [["afternoon", "16:00"], ["night", "03:40"]] as const) if (!e.db.all("SELECT 1 FROM jobs WHERE id=?", `daily:${k}`).length) e.db.run("INSERT OR IGNORE INTO jobs (id,kind,key,runAt,tries) VALUES (?,?,?,?,0)", `daily:${k}`, "daily", k, next(e, clock)); }
export const daily: Handler = async (e, j) => {
  if (j.key === "afternoon") {
    const t = e.do("today", {}), real = e.t.accounts.where("archivedAt IS NULL AND platform<>'practice'").length; if (t.nothingToday && real) e.within((c) => c.event("nothing_today", { text: t.needYes.length ? `Nothing has a yes for today. ${t.needYes.length} post${t.needYes.length === 1 ? " is" : "s are"} waiting for one.` : "Nothing has gone out today and nothing is planned." })); return { again: next(e, "16:00") };
  }
  const day = dayOf(e.now, e.space.tz); await e.bucket.put(`backups/${e.space.id}/${day}.json.gz`, pack(e.db), { httpMetadata: { contentType: "application/gzip" } });
  // Keep a month of days, then the first of each month.
  const old = await e.bucket.list({ prefix: `backups/${e.space.id}/`, limit: 200 }); for (const o of old.objects) { const d = /(\d{4}-\d{2}-\d{2})\.json/.exec(o.key)?.[1]; if (d && d < addDays(day, -31) && !d.endsWith("-01")) await e.bucket.delete(o.key); }
  for (const f of e.t.files.where("state='uploading' AND at<?", e.now - 3 * DAY)) { await e.bucket.delete(f.key); e.t.files.remove(f.id); }
  e.db.run("DELETE FROM secrets WHERE substr(name,1,5)='join:' AND endsAt<?", e.now);
  e.db.run("DELETE FROM jobs WHERE runAt<? AND kind IN ('hook.send','push.send')", e.now - 2 * DAY); e.db.run("DELETE FROM docRevs WHERE at<? AND id NOT IN (SELECT id FROM docRevs r WHERE r.docId=docRevs.docId ORDER BY rev DESC LIMIT 20)", e.now - 120 * DAY); return { again: next(e, "03:40") };
};
/** Everything in the profile except logins and the job list. */
const SKIP = new Set(["secrets", "jobs"]);
const names = (db: Db) => db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").map((t) => t.name).filter((n) => !/^(sqlite_|_cf_)/.test(n) && !SKIP.has(n));
export function pack(db: Db): Uint8Array { const o: Record<string, Row[]> = {}; for (const n of names(db)) o[n] = db.all(`SELECT * FROM ${n}`); return gzipSync(JSON.stringify({ v: 1, tables: o })); }
/** Puts a copy back. Replaces what is there, so it is only for a new or broken profile. */
export function unpack(db: Db, gz: Uint8Array) {
  const { tables } = JSON.parse(gunzipSync(gz).toString("utf8")) as { tables: Record<string, Row[]> }, have = new Set(names(db));
  db.tx(() => { for (const [n, rows] of Object.entries(tables)) { if (!have.has(n)) continue; const cols = new Set(db.all<{ name: string }>(`SELECT name FROM pragma_table_info('${n}')`).map((c) => c.name)); db.run(`DELETE FROM ${n}`); for (const r of rows) { const ks = Object.keys(r).filter((k) => cols.has(k)); db.run(`INSERT INTO ${n} (${ks.join(",")}) VALUES (${ks.map(() => "?").join(",")})`, ...ks.map((k) => r[k] as Val)); } } });
}
export const fileRemove: Handler = async (e, j) => { const f = e.t.files.get(j.key); if (f?.state === "gone") { await e.bucket.delete(f.key); e.t.files.remove(f.id); } };
