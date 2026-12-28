/** The nightly copy of a profile: making one, putting one back, and what has to change once it is back. */
import { gzipSync, gunzipSync } from "node:zlib";
import type * as T from "../../shared/types";
import { canRead } from "../../shared/account";
import type { Db, Row, Val } from "./db";
import { newId, oops, tables, type Ctx } from "./kit";
import { ALLOWED } from "./meter";
import { clearAway, hold, sendBack, settle, startsAt, targetFailed, targetsOf } from "./posts";

/** Everything in the profile except logins, the job list and the ready-made cards, which are made again. */
const SKIP = new Set(["secrets", "jobs", "cards", "cardsDue"]);
const names = (db: Db) => db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").map((t) => t.name).filter((n) => !/^(sqlite_|_cf_)/.test(n) && !SKIP.has(n));
/**
 * A copy is a text of many lines: {"v":2}, then for each table {"table":…,"cols":[…]} and one line for every row in it. Neither making nor reading one
 * ever holds more of it than one part: in one piece a full year took 190 MB of memory, and a profile's object at Cloudflare has 128.
 */
const PART = 1_000_000;
/** Each part is a small .gz that says in its own header how long it is (the way BGZF files do), so it can be read without the rest. Any program that opens .gz files still reads the whole copy. */
function part(text: string): Uint8Array { const z = gzipSync(text), o = new Uint8Array(z.length + 10); o.set(z.subarray(0, 10)); o[3]! |= 4; o.set([8, 0, 75, 66, 4, 0], 10); new DataView(o.buffer).setUint32(16, o.length, true); o.set(z.subarray(10), 20); return o; }
export function pack(db: Db): Uint8Array {
  const parts: Uint8Array[] = []; let text = ""; const line = (x: unknown) => { text += `${JSON.stringify(x)}\n`; if (text.length >= PART) { parts.push(part(text)); text = ""; } };
  line({ v: 2 }); for (const table of names(db)) { let cols: string[] | undefined; db.each(`SELECT * FROM ${table}`, (r) => { if (!cols) line({ table, cols: (cols = Object.keys(r)) }); line(Object.values(r)); }); if (!cols) line({ table, cols: [] }); }
  if (text) parts.push(part(text)); const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all;
}
interface Line { table: string; cols: string[]; /** Missing on the line that opens a table. */ row?: Val[] }
function* linesOf(gz: Uint8Array): Generator<Line> {
  const size = new DataView(gz.buffer, gz.byteOffset, gz.byteLength); let head: Line = { table: "", cols: [] };
  for (let at = 0, end; at < gz.length; at = end) {
    end = gz[at + 3]! & 4 && gz[at + 12] === 75 && gz[at + 13] === 66 ? at + size.getUint32(at + 16, true) : gz.length;
    for (const l of gunzipSync(gz.subarray(at, end)).toString("utf8").split("\n")) {
      if (!l) continue; const x = JSON.parse(l) as Val[] | Line | { tables?: Record<string, Row[]> };
      if (Array.isArray(x)) yield { ...head, row: x }; else if ("table" in x) yield (head = x);
      // The first copies there were, all in one piece.
      else for (const [table, rows] of Object.entries(x.tables ?? {})) { yield (head = { table, cols: Object.keys(rows[0] ?? {}) }); for (const r of rows) yield { ...head, row: Object.values(r) }; }
    }
  }
}
/**
 * Puts a copy back: afterwards everything is as it was then. Only what differs is written, because Cloudflare's free plan writes 100,000 rows a day and a profile
 * has more than that after a few months. First goes what isn't in the copy or looked different then, and only after that comes what is missing: two things that
 * swapped a number since never meet. `room` is what may still be written today.
 */
export function unpack(db: Db, gz: Uint8Array, room = Infinity) {
  interface Plan { key: string[]; cols: string[]; at: number[]; find: string; put: string; /** What one row costs: itself and its place in every index. */ cost: number; same: Set<Val> }
  const step = db.all<{ value: string }>("SELECT value FROM meta WHERE key='schema'")[0], have = new Set(names(db)), plans = new Map<string, Plan>(), id = (k: Val[]): Val => (k.length === 1 ? k[0]! : JSON.stringify(k)); let writes = 0;
  const plan = (l: Line): Plan => {
    const info = db.all<{ name: string; pk: number }>(`SELECT name,pk FROM pragma_table_info('${l.table}')`), cols = l.cols.filter((c) => info.some((i) => i.name === c)), key = info.filter((i) => i.pk).map((i) => i.name);
    return { key, cols, at: cols.map((c) => l.cols.indexOf(c)), find: `SELECT 1 FROM ${l.table} WHERE ${cols.map((c) => `${c}${key.includes(c) ? "=" : " IS "}?`).join(" AND ")}`, put: `INSERT INTO ${l.table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`, cost: 1 + db.all(`SELECT 1 FROM pragma_index_list('${l.table}')`).length, same: new Set() };
  };
  const keyOf = (p: Plan, l: Line) => id(p.key.map((k) => l.row![l.cols.indexOf(k)]!)), values = (p: Plan, l: Line) => p.at.map((i) => l.row![i]!);
  db.tx(() => {
    for (const l of linesOf(gz)) { if (!have.has(l.table)) continue; let p = plans.get(l.table); if (!p) plans.set(l.table, (p = plan(l))); if (!l.row) continue; if (db.all(p.find, ...values(p, l)).length) p.same.add(keyOf(p, l)); else writes += p.cost; }
    const gone = [...plans].map(([n, p]) => { const l: Val[][] = []; db.each(`SELECT ${p.key.join(",")} FROM ${n}`, (r) => { const k = Object.values(r); if (!p.same.has(id(k))) l.push(k); }); writes += l.length * p.cost; return { sql: `DELETE FROM ${n} WHERE ${p.key.map((k) => `${k}=?`).join(" AND ")}`, l }; });
    if (writes > room) throw oops("no", `Putting this copy back writes about ${writes.toLocaleString("en")} rows. Cloudflare's free plan allows ${ALLOWED.wrote.toLocaleString("en")} a day for the whole hub, and past that everything stops until midnight. Switch the hub to the $5 a month plan first, then try again.`);
    for (const g of gone) for (const k of g.l) db.run(g.sql, ...k);
    for (const l of linesOf(gz)) { const p = l.row && plans.get(l.table); if (p && !p.same.has(keyOf(p, l))) db.run(p.put, ...values(p, l)); }
    // The tables themselves stay as they are now. With the step number of an old copy the hub would change them a second time when it next starts, fail at that, and never start again.
    if (step) db.run("INSERT OR REPLACE INTO meta (key,value) VALUES ('schema',?)", step.value);
  });
}

const LOOK = "Look on the account first, then mark it as posted or try again.", ASK = `This was on its way out when the copy was made. ${LOOK}`, LOST = `The hub was brought back from an older copy, so it can't know whether this went out. ${LOOK}`;
/** What is out, half made or still being taken back on the platforms, read just before a copy goes over it. The copy is older than that, and forgetting it is how a post goes out twice, or without a yes. */
export interface Was { open: T.Target[]; done: T.Target[]; out: T.Published[]; back: { key: string; data: Record<string, unknown> }[]; /** Every post it had heard of. */ posts: Set<string>; /** The posts of which something was going out that very minute. */ going: T.Post[] }
export function beforeRestore(db: Db): Was | undefined {
  // The profile may be broken: that must never stop its copy from being put back.
  try { return known(db); } catch (x) { console.warn("bringing back a copy: what was there can't be read", x instanceof Error ? x.message : String(x)); return undefined; }
}
function known(db: Db): Was {
  const t = tables(db), done = t.targets.where("state='done' ORDER BY changedAt DESC LIMIT 2000");
  return { open: t.targets.where("step IS NOT NULL AND state<>'done'"), done, out: t.published.where("1=1 ORDER BY at DESC LIMIT 5000"), back: db.all<{ key: string; data: string | null }>("SELECT key,data FROM jobs WHERE kind='post.tidy' AND data IS NOT NULL").map((j) => ({ key: j.key, data: JSON.parse(j.data!) as Record<string, unknown> })).filter((j) => j.data.step), posts: new Set(db.all<{ id: string }>("SELECT id FROM posts").map((p) => p.id)), going: t.posts.where("id IN (SELECT postId FROM targets WHERE state IN ('sending','checking'))") };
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
    // The post was made after the copy, and this part of it was going out just then. It comes along: how that ends has to be written down, or the video could go there again without a question.
    const p = x || !going(t) ? undefined : was.going.find((q) => q.id === t.postId);
    if (p && c.t.videos.get(p.videoId) && c.t.versions.get(p.versionId) && c.t.accounts.get(t.accountId)) { if (!c.t.posts.get(p.id)) c.t.posts.insert({ ...p, state: "sending", changedAt: c.now }); c.t.targets.insert({ ...t, changedAt: c.now }); c.job("post.step", t.id); continue; }
    // Of any other one: nobody can say yes to it any more. What is live stays, the rest is cleared away.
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
  for (const a of c.t.accounts.where("archivedAt IS NULL").filter(canRead)) c.job("account.sync", a.id);
  c.touch("posts", "videos", "accounts", "files", "docs", "boards", "pages", "swipes", "notes", "results", "partners", "asks", "settings", "events", "comments"); return did;
}
