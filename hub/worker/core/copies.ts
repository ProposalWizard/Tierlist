/** The nightly copy of a profile: making one, putting one back, and what has to change once it is back. */
import { gzipSync, gunzipSync } from "node:zlib";
import type * as T from "../../shared/types";
import type { Db, Row, Val } from "./db";
import { newId, tables, type Ctx } from "./kit";
import { clearAway, hold, sendBack, settle, startsAt, targetFailed, targetsOf } from "./posts";

/** Everything in the profile except logins and the job list. */
const SKIP = new Set(["secrets", "jobs"]);
const names = (db: Db) => db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").map((t) => t.name).filter((n) => !/^(sqlite_|_cf_)/.test(n) && !SKIP.has(n));
export function pack(db: Db): Uint8Array { const o: Record<string, Row[]> = {}; for (const n of names(db)) o[n] = db.all(`SELECT * FROM ${n}`); return gzipSync(JSON.stringify({ v: 1, tables: o })); }
/** Puts a copy back. Replaces what is there, so it is only for a new or broken profile. */
export function unpack(db: Db, gz: Uint8Array) {
  const { tables } = JSON.parse(gunzipSync(gz).toString("utf8")) as { tables: Record<string, Row[]> }, have = new Set(names(db)), step = db.all<{ value: string }>("SELECT value FROM meta WHERE key='schema'")[0];
  db.tx(() => { for (const [n, rows] of Object.entries(tables)) { if (!have.has(n)) continue; const cols = new Set(db.all<{ name: string }>(`SELECT name FROM pragma_table_info('${n}')`).map((c) => c.name)); db.run(`DELETE FROM ${n}`); for (const r of rows) { const ks = Object.keys(r).filter((k) => cols.has(k)); db.run(`INSERT INTO ${n} (${ks.join(",")}) VALUES (${ks.map(() => "?").join(",")})`, ...ks.map((k) => r[k] as Val)); } }
    // The tables themselves stay as they are now. With the step number of an old copy the hub would change them a second time when it next starts, fail at that, and never start again.
    if (step) db.run("INSERT OR REPLACE INTO meta (key,value) VALUES ('schema',?)", step.value); });
}

const LOOK = "Look on the account first, then mark it as posted or try again.", ASK = `This was on its way out when the copy was made. ${LOOK}`, LOST = `The hub was brought back from an older copy, so it can't know whether this went out. ${LOOK}`;
/** What is out, half made or still being taken back on the platforms, read just before a copy goes over it. The copy is older than that, and forgetting it is how a post goes out twice, or without a yes. */
export interface Was { open: T.Target[]; done: T.Target[]; out: T.Published[]; back: { key: string; data: Record<string, unknown> }[]; /** Every post it had heard of. */ posts: Set<string> }
export function beforeRestore(db: Db): Was | undefined {
  // The profile may be broken: that must never stop its copy from being put back.
  try { return known(db); } catch (x) { console.warn("bringing back a copy: what was there can't be read", x instanceof Error ? x.message : String(x)); return undefined; }
}
function known(db: Db): Was {
  const t = tables(db), done = t.targets.where("state='done' ORDER BY changedAt DESC LIMIT 2000");
  return { open: t.targets.where("step IS NOT NULL AND state<>'done'"), done, out: t.published.where("1=1 ORDER BY at DESC LIMIT 5000"), back: db.all<{ key: string; data: string | null }>("SELECT key,data FROM jobs WHERE kind='post.tidy' AND data IS NOT NULL").map((j) => ({ key: j.key, data: JSON.parse(j.data!) as Record<string, unknown> })).filter((j) => j.data.step), posts: new Set(db.all<{ id: string }>("SELECT id FROM posts").map((p) => p.id)) };
}
/** It was being sent this very minute. */
const going = (t: T.Target) => t.state === "sending" || t.state === "checking";
/** Puts what we knew about the platforms back on top of the copy. */
function carryOver(c: Ctx, was: Was) {
  for (const j of was.back) c.job("post.tidy", j.key, c.now, j.data);
  // What went out since the copy was made is still out, also when the post itself isn't in the copy. So nobody puts the same video there again without being asked.
  for (const p of was.out) if (!c.t.published.get(p.id) && c.t.accounts.get(p.accountId) && (!p.externalId || !c.t.published.first("accountId=? AND externalId=?", p.accountId, p.externalId))) c.t.published.insert({ ...p, videoId: p.videoId && c.t.videos.get(p.videoId) ? p.videoId : null, versionId: p.versionId && c.t.versions.get(p.versionId) ? p.versionId : null });
  for (const t of was.done) {
    const x = c.t.targets.get(t.id); if (!x || x.state === "done") continue; c.t.targets.patch(x.id, { state: "done", step: null, error: null, externalId: t.externalId, link: t.link, doneAt: t.doneAt, changedAt: c.now });
    settle(c, x.postId);
  }
  for (const t of was.open) {
    const x = c.t.targets.get(t.id); if (x?.state === "done") continue;
    // The post was made after the copy: nobody can say yes to it any more. What is live stays, the rest is cleared away.
    if (!x) { c.job("post.tidy", `${t.id}/${newId("")}`, c.now, { step: t.step, accountId: t.accountId, postId: t.postId, keepLive: true }); continue; }
    // Whatever the copy says about it: the hub goes on looking how that ended. It never sends it again, because the yes is gone.
    if (going(t)) { c.t.targets.patch(x.id, { step: t.step, state: t.state, changedAt: c.now }); c.job("post.step", x.id); continue; }
    c.t.targets.patch(x.id, { step: t.step }); if (x.state === "cancelled") clearAway(c, { ...x, step: t.step }, t.state !== "cancelled"); else hold(c, { ...x, step: t.step });
  }
}
/** A copy is hours or days old, so anything that was about to go out may be out already: nothing is sent again without a new yes. */
export function afterRestore(c: Ctx, day: string, was?: Was) {
  const did = { posts: 0, accounts: 0 }, looking = new Set(was?.open.filter(going).map((t) => t.id));
  c.db.run("DELETE FROM jobs WHERE kind<>'daily'"); if (was) carryOver(c, was);
  for (const p of c.t.posts.where("state IN ('approved','sending')")) {
    const v = c.t.videos.get(p.videoId), left = targetsOf(c, p.id).filter((t) => ["waiting", "preparing", "ready", "sending", "checking"].includes(t.state)); if (!v || !left.length) continue; did.posts++;
    // The hub that went on after this copy is gone, with everything it knew. From when it may have started on a post, only somebody who looks can say what became of it.
    const lost = p.state === "approved" && !was?.posts.has(p.id) && left.some((t) => startsAt(c.t.accounts.get(t.accountId)!, p.at!) <= c.now);
    // What was half made there is kept: with it the hub can look whether it went out, and take its time off.
    if (p.state === "approved" && !lost) { c.t.posts.patch(p.id, { changedAt: c.now }); sendBack(c, p, `the hub was brought back from its copy of ${day}`); }
    else for (const t of left) if (!looking.has(t.id)) targetFailed(c, t, lost ? LOST : ASK);
  }
  // "Try again" on one that failed or was half way out may be a second time: it takes a new yes.
  c.db.run("UPDATE posts SET approvedPrint=NULL WHERE state IN ('sending','failed','part')");
  // The list of jobs isn't in a copy either: a draft that nobody approves in time still has to say so.
  for (const p of c.t.posts.where("state='draft' AND at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM events e WHERE e.kind='post_missed' AND e.postId=posts.id AND e.at>=posts.at)")) c.job("post.missed", p.id, p.at! + 60_000);
  // Logins are never in a copy. An account whose login is still here keeps working.
  for (const a of c.t.accounts.where("archivedAt IS NULL AND state='ok' AND how IN ('own','service') AND NOT EXISTS (SELECT 1 FROM secrets s WHERE s.name='account:'||accounts.id)")) {
    c.t.accounts.patch(a.id, { state: "lost", stateNote: "The hub was brought back from a copy. Join this account again." }); did.accounts++;
  }
  for (const a of c.t.accounts.where("archivedAt IS NULL AND state='ok' AND how<>'hand'")) c.job("account.sync", a.id);
  c.touch("posts", "videos", "accounts", "files", "docs", "boards", "swipes", "notes", "results", "partners", "asks", "settings", "events", "comments"); return did;
}
