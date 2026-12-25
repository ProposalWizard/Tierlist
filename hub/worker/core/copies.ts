/** The nightly copy of a profile: making one, putting one back, and what has to change once it is back. */
import { gzipSync, gunzipSync } from "node:zlib";
import type { Db, Row, Val } from "./db";
import type { Ctx } from "./kit";
import { settle, targetsOf } from "./posts";
import { label } from "./videos";

/** Everything in the profile except logins and the job list. */
const SKIP = new Set(["secrets", "jobs"]);
const names = (db: Db) => db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").map((t) => t.name).filter((n) => !/^(sqlite_|_cf_)/.test(n) && !SKIP.has(n));
export function pack(db: Db): Uint8Array { const o: Record<string, Row[]> = {}; for (const n of names(db)) o[n] = db.all(`SELECT * FROM ${n}`); return gzipSync(JSON.stringify({ v: 1, tables: o })); }
/** Puts a copy back. Replaces what is there, so it is only for a new or broken profile. */
export function unpack(db: Db, gz: Uint8Array) {
  const { tables } = JSON.parse(gunzipSync(gz).toString("utf8")) as { tables: Record<string, Row[]> }, have = new Set(names(db));
  db.tx(() => { for (const [n, rows] of Object.entries(tables)) { if (!have.has(n)) continue; const cols = new Set(db.all<{ name: string }>(`SELECT name FROM pragma_table_info('${n}')`).map((c) => c.name)); db.run(`DELETE FROM ${n}`); for (const r of rows) { const ks = Object.keys(r).filter((k) => cols.has(k)); db.run(`INSERT INTO ${n} (${ks.join(",")}) VALUES (${ks.map(() => "?").join(",")})`, ...ks.map((k) => r[k] as Val)); } } });
}

const ASK = "This was on its way out when the copy was made. Look on the account first, then mark it as posted or try again.";
/** A copy is hours or days old, so anything that was about to go out may be out already: nothing is sent again without a new yes. */
export function afterRestore(c: Ctx, day: string) {
  const did = { posts: 0, accounts: 0 };
  c.db.run("DELETE FROM jobs WHERE kind<>'daily'");
  for (const p of c.t.posts.where("state IN ('approved','sending')")) {
    const v = c.t.videos.get(p.videoId), left = targetsOf(c, p.id).filter((t) => ["waiting", "preparing", "ready", "sending", "checking"].includes(t.state)); if (!v || !left.length) continue; did.posts++;
    if (p.state === "approved") {
      c.db.run("UPDATE posts SET state='draft', approvedBy=NULL, approvedAt=NULL, approvedHow=NULL, approvedPrint=NULL, changedAt=? WHERE id=?", c.now, p.id);
      for (const t of left) c.db.run("UPDATE targets SET state='waiting', step=NULL, error=NULL, changedAt=? WHERE id=?", c.now, t.id);
      c.event("post_back", { videoId: v.id, postId: p.id, text: `${label(v)}: the hub was brought back from its copy of ${day}, so it needs a new yes` });
    } else { for (const t of left) c.t.targets.patch(t.id, { state: "failed", error: ASK, changedAt: c.now }); settle(c, p.id); }
  }
  // "Try again" on one that failed or was half way out may be a second time: it takes a new yes.
  c.db.run("UPDATE posts SET approvedPrint=NULL WHERE state IN ('sending','failed','part')");
  // Logins are never in a copy. An account whose login is still here keeps working.
  for (const a of c.t.accounts.where("archivedAt IS NULL AND state='ok' AND how IN ('own','service') AND NOT EXISTS (SELECT 1 FROM secrets s WHERE s.name='account:'||accounts.id)")) {
    c.t.accounts.patch(a.id, { state: "lost", stateNote: "The hub was brought back from a copy. Join this account again." }); did.accounts++;
  }
  c.touch("posts", "videos", "accounts", "files", "docs", "boards", "swipes", "notes", "results", "partners", "asks", "settings", "events", "comments"); return did;
}
