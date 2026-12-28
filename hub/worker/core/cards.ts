/**
 * Every video's card, ready made.
 *
 * After every change by anybody, each open page asks for all the cards again, and working one out reads about forty rows. After a year of work that made one page left open
 * cost more than the free day at Cloudflare, and past it the whole hub stops, posts too. So the cards are kept, in sixteen rows. A change to anything a card shows puts its video
 * on a short list, and the next one who asks makes only those again. The database keeps that list by itself (triggers), so no rule can forget it.
 *
 * To show something new on a card, add it to `facts`, and add where it comes from to `SHOWN`. The hub then makes every card again by itself. What depends on the time or on who asks
 * goes into `show`, never into `facts`. tests/ready.test.ts changes every column of these tables and compares with cards made on the spot, and the made-up lives (tests/soak.test.ts)
 * do so after every step.
 */
import { createHash } from "node:crypto";
import { KINDS } from "../../shared/lists";
import type * as T from "../../shared/types";
import { one, type Db } from "./db";
import type { Ctx } from "./kit";
import { MIGRATIONS } from "./schema";
import { each, picOf } from "./views";

/** A card without what can't be kept: the link to its picture runs out (`pic` is where the picture lies, `thumb` the one its newest post has), and what somebody said they are doing on it is gone after a day (`said`). */
type Kept = Omit<T.VideoCard, "poster" | "working"> & { pic: string | null; thumb: string | null; said: T.Doing | null };
const DAY = 86_400_000;
/**
 * "Making the images, posting tonight." The newest line for each video counts. It ends when a post of the video is made, gets its yes or goes out, when a new version comes in, and
 * after a day in any case.
 */
const DOING = "('working','version_added','post_draft','post_approved','post_out','hand_done')";

/** The only place where a card is worked out. */
export function facts(c: Ctx, vs: T.Video[]): Kept[] {
  const ids = vs.map((v) => v.id), vers = c.t.versions.many(vs.flatMap((v) => [v.latestVersionId, v.approvedVersionId]));
  const count = (sql: (l: string) => string) => new Map(each<{ k: string; n: number }>(c, ids, sql).map((r) => [r.k, r.n]));
  const nVer = count((l) => `SELECT videoId k, count(*) n FROM versions WHERE videoId IN (${l}) GROUP BY videoId`);
  const open = count((l) => `SELECT videoId k, count(*) n FROM notes WHERE videoId IN (${l}) AND doneAt IS NULL AND parentId IS NULL GROUP BY videoId`);
  const onNew = count((l) => `SELECT v.id k, count(*) n FROM notes n JOIN videos v ON v.id=n.videoId AND v.latestVersionId=n.versionId WHERE v.id IN (${l}) AND n.doneAt IS NULL AND n.parentId IS NULL GROUP BY v.id`);
  const script = count((l) => `SELECT videoId k, count(*) n FROM docs WHERE videoId IN (${l}) AND kind='script' AND archivedAt IS NULL AND length(trim(body))>0 GROUP BY videoId`);
  const ex = count((l) => `SELECT videoId k, count(*) n FROM videoSwipes WHERE videoId IN (${l}) GROUP BY videoId`);
  const own = count((l) => `SELECT videoId k, count(*) n FROM videoWords WHERE videoId IN (${l}) AND words IS NOT NULL GROUP BY videoId`);
  // With no picture of its own, a video that is out shows the one its newest post has: the day in front puts the newest first.
  const pub = new Map(each<{ k: string; n: number; v: number | null; last: number; pic: string | null }>(c, ids, (l) => `SELECT videoId k, count(*) n, sum(views) v, max(at) last, substr(max(printf('%015d', at) || thumb), 16) pic FROM published WHERE videoId IN (${l}) AND goneAt IS NULL GROUP BY videoId`).map((r) => [r.k, r]));
  const posts = new Map<string, { id: string; state: T.Post["state"]; at: number | null }>();
  for (const p of each<{ id: string; videoId: string; state: T.Post["state"]; at: number | null }>(c, ids, (l) => `SELECT id, videoId, state, at FROM posts WHERE videoId IN (${l}) AND state<>'cancelled' ORDER BY coalesce(at, 0)`)) {
    const was = posts.get(p.videoId), live = (s: string) => s === "draft" || s === "approved" || s === "sending" || s === "failed" || s === "part";
    if (!was || !live(was.state) || (live(p.state) && (p.at ?? 0) < (was.at ?? Infinity))) posts.set(p.videoId, p);
  }
  // The plus keeps the database from looking them up by kind, which is everything of that kind there ever was.
  const day = c.db.all<{ id: number }>("SELECT id FROM events WHERE at>? ORDER BY at LIMIT 1", c.now - DAY)[0]?.id, said = new Map<string, T.Doing>();
  if (day != null) for (const e of each<Omit<T.Doing, "text"> & { k: string; kind: string; data: string | null }>(c, ids, (l) => `SELECT videoId k, kind, data, by, via, label, at, max(id) FROM events WHERE videoId IN (${l}) AND id>=${day} AND +kind IN ${DOING} GROUP BY videoId`)) {
    const text = e.kind === "working" && e.data ? (JSON.parse(e.data) as { text?: unknown }).text : null; if (typeof text === "string" && text) said.set(e.k, { text, by: e.by, via: e.via, label: e.label, at: e.at });
  }
  const pics = c.t.files.many([...vs.map((v) => v.coverId), ...[...vers.values()].flatMap((v) => [v.posterId, v.files[0]])]), ready = (f: T.FileRow | null | undefined) => (f?.state === "ready" ? f.key : null);
  return vs.map((v) => {
    const l = v.latestVersionId ? vers.get(v.latestVersionId) : null, a = v.approvedVersionId ? vers.get(v.approvedVersionId) : null, p = posts.get(v.id), out = pub.get(v.id);
    return {
      ...v, pic: ready(pics.get(v.coverId ?? "")) ?? ready(picOf(l, pics)), thumb: out?.pic ?? null, said: said.get(v.id) ?? null,
      latest: l ? { id: l.id, n: l.n, at: l.at, by: l.by, approved: !!l.approvedAt, seconds: l.seconds, notes: onNew.get(v.id) ?? 0 } : null, approved: a ? { id: a.id, n: a.n } : null,
      versions: nVer.get(v.id) ?? 0, openNotes: open.get(v.id) ?? 0, hasScript: (script.get(v.id) ?? 0) > 0, ownWords: own.has(v.id), examples: ex.get(v.id) ?? 0,
      nextPostAt: p?.at ?? null, postState: p?.state ?? null, postId: p?.id ?? null, views: out?.v ?? null, out: out?.n ?? 0, outAt: out?.last ?? null,
    };
  });
}

/** Where `facts` reads: the table, which video a row belongs to, and what of the row a card shows (left out: any of it). A page that saves itself every few seconds shows only whether it is empty. */
const SHOWN: [table: string, video: string, shows?: string[]][] = [
  ["videos", "SELECT ROW.id"], ["versions", "SELECT ROW.videoId"], ["videoSwipes", "SELECT ROW.videoId"],
  ["notes", "SELECT ROW.videoId", ["ROW.videoId", "ROW.versionId", "ROW.doneAt IS NULL", "ROW.parentId IS NULL"]],
  ["docs", "SELECT ROW.videoId", ["ROW.videoId", "ROW.kind", "ROW.archivedAt IS NULL", "length(trim(ROW.body))>0"]],
  ["videoWords", "SELECT ROW.videoId", ["ROW.videoId", "ROW.words IS NULL"]],
  ["posts", "SELECT ROW.videoId", ["ROW.videoId", "ROW.state", "ROW.at"]],
  ["published", "SELECT ROW.videoId", ["ROW.videoId", "ROW.views", "ROW.at", "ROW.thumb", "ROW.goneAt IS NULL"]],
  ["events", `SELECT ROW.videoId WHERE ROW.kind IN ${DOING}`, ["ROW.videoId", "ROW.kind", "ROW.data", "ROW.by", "ROW.via", "ROW.label", "ROW.at"]],
  ["files", "SELECT json_extract(ROW.what,'$.videoId') UNION SELECT videoId FROM versions WHERE id=json_extract(ROW.what,'$.versionId')", ["ROW.key", "ROW.kind", "ROW.state='ready'"]],
];
const as = (row: "NEW" | "OLD", sql: string) => sql.replaceAll("ROW.", `${row}.`), due = (video: string) => `BEGIN INSERT OR IGNORE INTO cardsDue ${video}; END`;
const MAKE = [
  "CREATE TABLE cards (n INTEGER PRIMARY KEY, data TEXT NOT NULL)", "CREATE TABLE cardsDue (videoId TEXT PRIMARY KEY) WITHOUT ROWID",
  ...SHOWN.flatMap(([t, video, shows]) => [
    `CREATE TRIGGER cards_${t}_new AFTER INSERT ON ${t} ${due(as("NEW", video))}`, `CREATE TRIGGER cards_${t}_gone AFTER DELETE ON ${t} ${due(as("OLD", video))}`,
    `CREATE TRIGGER cards_${t}_other AFTER UPDATE ${shows ? `OF ${[...new Set(shows.flatMap((x) => [...x.matchAll(/ROW\.(\w+)/g)].map((m) => m[1])))].join(",")} ` : ""}ON ${t} ${shows ? `WHEN ${shows.map((x) => `(${as("OLD", x)}) IS NOT (${as("NEW", x)})`).join(" OR ")} ` : ""}${due(`${as("NEW", video)} UNION ${as("OLD", video)}`)}`,
  ]),
];
/** Which of the sixteen rows a video's card is in. A row grows with the years: after five of them it holds some two hundred cards, 200 KB of the 2 MB there is room for. */
const rowOf = (id: string) => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 4096; return h % 16; };
/** On the list instead of a video: all of them. */
const ALL = "*";
let print = "";
/** Makes the tables and what fills them: when a profile starts for the first time, after a new step of the storage, and whenever the hub shows something else on a card than before. */
export function cardsReady(db: Db) {
  print ||= createHash("sha256").update([MIGRATIONS.length, ...MAKE, DOING, facts, picOf, rowOf].map(String).join("\n")).digest("hex").slice(0, 16);
  if (one(db, "SELECT 1 FROM meta WHERE key='cards' AND value=?", print)) return;
  db.tx(() => { cardsOff(db); for (const s of MAKE) db.run(s); allDue(db); db.run("INSERT INTO meta (key,value) VALUES ('cards',?)", print); });
}
export function cardsOff(db: Db) {
  for (const t of db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='trigger' AND substr(name,1,6)='cards_'")) db.run(`DROP TRIGGER ${t.name}`);
  for (const s of ["DROP TABLE IF EXISTS cards", "DROP TABLE IF EXISTS cardsDue", "DELETE FROM meta WHERE key='cards'"]) db.run(s);
}
/** Every card is made again by the next one who asks. For whoever puts other content under them. */
export function allDue(db: Db) { db.run("DELETE FROM cards"); db.run("INSERT OR IGNORE INTO cardsDue (videoId) VALUES (?)", ALL); }

/** The cards of these videos, or of all. Makes the ones that are due and keeps them. */
function kept(c: Ctx, ids?: string[]): Map<string, Kept> {
  const due = new Set(c.db.all<{ id: string }>("SELECT videoId id FROM cardsDue").map((r) => r.id)), all = due.has(ALL), rows = new Map<number, Record<string, Kept>>();
  const few = ids && !all ? ` WHERE n IN (${[...new Set(ids.map(rowOf))].join(",")})` : ""; if (!all) for (const r of c.db.all<{ n: number; data: string }>(`SELECT n,data FROM cards${few}`)) rows.set(r.n, JSON.parse(r.data) as Record<string, Kept>);
  const todo = all ? null : ids ? [...new Set(ids)].filter((id) => due.has(id) || !rows.get(rowOf(id))?.[id]) : [...due], touched = new Set<number>();
  if (!todo || todo.length) {
    const at = (id: string) => { const n = rowOf(id); touched.add(n); let r = rows.get(n); if (!r) rows.set(n, (r = {})); return r; }; for (const id of todo ?? []) if (rows.get(rowOf(id))?.[id]) delete at(id)[id];
    for (const k of facts(c, todo ? [...c.t.videos.many(todo).values()] : c.t.videos.where("1=1"))) at(k.id)[k.id] = k;
    // A day whose free allowance for writing is used up can still be looked at: then they are only made again the next time.
    try {
      for (const n of touched) c.db.run("INSERT INTO cards (n,data) VALUES (?,?) ON CONFLICT(n) DO UPDATE SET data=excluded.data", n, JSON.stringify(rows.get(n)));
      if (!todo || !ids) c.db.run("DELETE FROM cardsDue"); else for (const id of todo) c.db.run("DELETE FROM cardsDue WHERE videoId=?", id);
    } catch (e) { console.warn("cards: not kept this time", String(e)); }
  }
  return new Map([...rows.values()].flatMap((r) => Object.entries(r)));
}

/** Puts what depends on the hour on a card. */
export const show = (c: Ctx, { pic, thumb, said, ...v }: Kept): T.VideoCard => ({ ...v, poster: pic ? c.out.link({ key: pic }) : thumb, working: said && c.now - said.at < DAY ? said : null });
/** The cards of these videos, in the same order. */
export function videoCards(c: Ctx, vs: Pick<T.Video, "id">[]): T.VideoCard[] { if (!vs.length) return []; const m = kept(c, vs.map((v) => v.id)); return vs.flatMap((v) => { const k = m.get(v.id); return k ? [show(c, k)] : []; }); }
/**
 * All cards, to pick from as often as you like: the last changed first. What came in at the very same moment (a whole list of videos at once) stands in the order of its numbers.
 * `all` is what is on them, to count or to look up without making a link to every picture.
 */
export function allCards(c: Ctx) {
  const all: readonly Kept[] = [...kept(c).values()].sort((x, y) => y.changedAt - x.changedAt || x.at - y.at || KINDS.indexOf(x.kind) - KINDS.indexOf(y.kind) || x.num - y.num);
  return Object.assign((fits: (v: Kept) => boolean, most?: number): T.VideoCard[] => all.filter(fits).slice(0, most).map((v) => show(c, v)), { all });
}
