/**
 * The kit every rule is written with: who is asking, what they may do, how a change is recorded.
 * Everything here is synchronous on purpose, so an action either fully happens or does not happen at all.
 */
import { randomBytes } from "node:crypto";
import { z } from "zod";
import type { Role } from "../../shared/lists";
import type * as T from "../../shared/types";
import type { Meter } from "./meter";
import { clockOf, dayOf, isClock, isDay, momentOf } from "../../shared/time";
import { one, Table, type Db, type Val } from "./db";

/* ---------------------------------------------------------------- who */
export interface Actor {
  /** The person, or the person a chat or bot was given its key by. "hub" for the hub's own clock. */
  personId: string; name: string; via: T.Via; role: Role; canApprove: boolean;
  /** "Mikey's Claude", "Grok in Slack". Empty for a person on the site. */
  label: string | null;
  /** A key can be cut down to a job (shared/jobs.ts): names of actions, and "look" for every question. null means everything a chat may do. */
  only: string[] | null;
}
export const HUB: Actor = { personId: "hub", name: "The hub", via: "system", role: "owner", canApprove: false, label: null, only: null };

/* ---------------------------------------------------------------- saying no */
export type Trouble = "bad" | "no" | "gone" | "clash" | "slow" | "login";
export class Oops extends Error { readonly code: Trouble; constructor(code: Trouble, message: string) { super(message); this.name = "Oops"; this.code = code; } }
export const oops = (code: Trouble, message: string) => new Oops(code, message);

/* ---------------------------------------------------------------- areas a screen can watch */
export type Area = "videos" | "files" | "docs" | "boards" | /* a page, script or whiteboard was made, named, moved or put away: for the lists of them, which need not hear of every word that is typed */ "pages" | /* what lies on a whiteboard; changes often */ "things" | "swipes" | "notes" | "posts" | "accounts" | "results" | /* views and the like as the clock reads them, every hour for every account; a question that shows them lists "results" too */ "numbers" | "partners" | "asks" | "people" | "settings" | "events" | "comments";

/** What the outside world gives the rules. */
export interface Outside {
  now(): number;
  /** The site's address, without a slash at the end. */
  site: string;
  /** A signed link to a file that runs out. `as`: the name the file gets when it is downloaded. */
  link(f: { key: string }, o?: { download?: boolean; as?: string }): string;
  /** What the database has cost today, and whether the account is on Cloudflare's paid plan, which has no daily stop. */
  meter?(): Meter; paid?: boolean;
}

export interface Tables {
  people: Table<T.Person>; videos: Table<T.Video>; versions: Table<T.Version>; files: Table<T.FileRow>; docs: Table<T.Doc>; docRevs: Table<T.DocRev>; boards: Table<T.Board>; boardItems: Table<T.BoardItem>;
  swipes: Table<T.Swipe>; notes: Table<T.Note>; groups: Table<T.Group>; accounts: Table<T.Account>; posts: Table<T.Post>; targets: Table<T.Target>; published: Table<T.Published>; comments: Table<T.Comment>;
  partners: Table<T.Partner>; reads: Table<T.Read>; asks: Table<T.Ask>; events: Table<T.EventRow>; savedViews: Table<T.SavedView>;
}
export const tables = (db: Db): Tables => ({
  people: new Table(db, "people", [], ["canApprove"]), videos: new Table(db, "videos", ["planAccounts", "words"]), versions: new Table(db, "versions", ["files"]), files: new Table(db, "files", ["what", "up"]),
  docs: new Table(db, "docs"), docRevs: new Table(db, "docRevs"), boards: new Table(db, "boards"), boardItems: new Table(db, "boardItems", ["data"]), swipes: new Table(db, "swipes", ["tags", "read"]), notes: new Table(db, "notes", ["drawing"]),
  groups: new Table(db, "groups"), accounts: new Table(db, "accounts", ["can", "target", "times", "words"]), posts: new Table(db, "posts", ["again"], ["repeatOk", "pinned"]), targets: new Table(db, "targets", ["words", "options", "step"], ["edited"]),
  published: new Table(db, "published"), comments: new Table(db, "comments", [], ["replied"]), partners: new Table(db, "partners"), reads: new Table(db, "reads", ["data"]), asks: new Table(db, "asks"),
  events: new Table(db, "events", ["data"]), savedViews: new Table(db, "savedViews", ["data"]),
});

const ABC = "abcdefghjkmnpqrstuvwxyz23456789";
/** A short name for a row: "v" + 9 letters. No look-alike letters. */
export function newId(prefix: string): string { let s = prefix; for (const b of randomBytes(9)) s += ABC[b % ABC.length]; return s; }

export type NewEvent = Omit<T.EventRow, "id">;

export class Ctx {
  readonly db: Db; readonly out: Outside; readonly t: Tables; readonly now: number;
  readonly changed = new Set<Area>(); readonly events: T.EventRow[] = [];
  /** True once a rule has looked at who is asking. Its answer is then only for them, and is never kept for anyone else. */
  personal = false;
  private readonly _who: Actor; private _space: T.SpaceInfo | null = null;
  constructor(db: Db, who: Actor, out: Outside) { this.db = db; this._who = who; this.out = out; this.t = tables(db); this.now = out.now(); }
  get who(): Actor { this.personal = true; return this._who; }

  /* the profile */
  meta<V>(key: string): V | null { const r = one<{ value: string }>(this.db, "SELECT value FROM meta WHERE key=?", key); return r ? (JSON.parse(r.value) as V) : null; }
  setMeta(key: string, value: unknown) { this.db.run("INSERT INTO meta (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", key, JSON.stringify(value)); }
  get space(): T.SpaceInfo { return (this._space ??= this.meta<T.SpaceInfo>("space") ?? { id: "?", handle: "?", name: "Profile", colour: "#14432a", tz: "Europe/London" }); }
  get tz() { return this.space.tz; }
  get today() { return dayOf(this.now, this.tz); }
  day(ms: number) { return dayOf(ms, this.tz); }
  clock(ms: number) { return clockOf(ms, this.tz); }
  moment(day: string, clock: string) { return momentOf(day, clock, this.tz); }

  /* what changed */
  touch(...a: Area[]) { for (const x of a) this.changed.add(x); }
  event(kind: string, e: { text?: string | null; videoId?: string | null; postId?: string | null; accountId?: string | null; data?: Record<string, unknown> | null; /** Who did it, when it isn't who is asking: the person whose upload just finished. */ who?: T.EventBy; /** One of many at once: it stands in the history, and nobody gets a message about it. */ quiet?: boolean } = {}) {
    const by = e.who ?? this.who, row: NewEvent = { at: this.now, kind, by: by.personId, via: by.via, label: by.label, text: e.text ?? null, videoId: e.videoId ?? null, postId: e.postId ?? null, accountId: e.accountId ?? null, data: e.data ?? null };
    const id = one<{ id: number }>(this.db, "INSERT INTO events (at,kind,by,via,label,text,videoId,postId,accountId,data) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id",
      row.at, row.kind, row.by, row.via, row.label, row.text, row.videoId, row.postId, row.accountId, row.data ? JSON.stringify(row.data) : null)!.id;
    if (!e.quiet) this.events.push({ id, ...row }); this.touch("events");
  }

  /* work for later, done outside the action */
  job(kind: string, key: string, runAt = this.now, data: Record<string, unknown> | null = null) {
    // One that is running tells by its time that it was asked for again, so that is never the same time twice.
    this.db.run("INSERT INTO jobs (id,kind,key,runAt,tries,data) VALUES (?,?,?,?,0,?) ON CONFLICT(id) DO UPDATE SET runAt=excluded.runAt+(jobs.busyUntil IS NOT NULL AND jobs.runAt=excluded.runAt), tries=0, data=excluded.data", `${kind}:${key}`, kind, key, Math.round(runAt), data ? JSON.stringify(data) : null);
  }
  dropJob(kind: string, key: string) { this.db.run("DELETE FROM jobs WHERE id=?", `${kind}:${key}`); }

  /* people */
  name(id: string | null | undefined): string { return !id ? "" : id === "hub" ? "The hub" : (this.t.people.get(id)?.name ?? "Someone"); }
  /** Accepts an id or a name ("Mikey"), because chats use names. */
  person(x: string): string {
    const p = this.t.people.get(x) ?? this.t.people.first("lower(name)=lower(?) AND goneAt IS NULL", x);
    if (!p || p.goneAt) throw oops("bad", `There is nobody called ${x} here. People here: ${this.t.people.where("goneAt IS NULL ORDER BY name").map((q) => q.name).join(", ")}.`);
    return p.id;
  }
  count(sql: string, ...a: Val[]) { return Number(one<{ n: number }>(this.db, sql, ...a)?.n ?? 0); }
}

/* ---------------------------------------------------------------- declaring actions and queries */
export type May = "look" | "note" | "edit" | "approve" | "own";
export interface Opts {
  /** Who may do it. Default for an action is "edit", for a query "look". */
  may?: May;
  /** Only a person on the website. Never a chat, a bot or a key. */
  site?: true;
  /** Only the hub's own clock and server. */
  hub?: true;
  /** A question that is cheap and moves by itself: its answer is never kept for the next one who asks. */
  fresh?: true;
}
export interface Def<S extends z.ZodType = z.ZodType, R = unknown> { type: "action" | "query"; args: S; opts: Opts; run: (c: Ctx, a: z.output<S>) => R; areas: Area[] }
export function action<S extends z.ZodType, R>(args: S, opts: Opts, run: (c: Ctx, a: z.output<S>) => R): Def<S, R> & { type: "action" } { return { type: "action", args, opts, run, areas: [] }; }
/** `areas`: when one of these changes, screens showing this query fetch it again. */
export function query<S extends z.ZodType, R>(areas: Area[], args: S, run: (c: Ctx, a: z.output<S>) => R, opts: Opts = {}): Def<S, R> & { type: "query" } { return { type: "query", args, opts, run, areas }; }

/** May a key cut down to `only` use this? The connector uses it too, to leave out tools a bot can't use. */
export const allowed = (only: string[] | null, name: string, type: "action" | "query") => !only || only.includes(name) || (type === "query" && only.includes("look"));
export function guard(name: string, d: Pick<Def, "type" | "opts">, who: Actor) {
  if (who.via === "system") return;
  const may = d.opts.may ?? (d.type === "query" ? "look" : "edit");
  if (d.opts.hub) throw oops("no", "Only the hub itself does that.");
  if (d.opts.site && who.via !== "site") throw oops("no", "Only a person can do that, on the website.");
  if (!allowed(who.only, name, d.type)) throw oops("no", `${who.label ?? "This key"} isn't allowed to do that. Its job is set where the key was made, under Settings.`);
  if (who.role === "viewer" && may !== "look" && may !== "note") throw oops("no", "You can look and leave notes here. Ask someone who runs this profile to let you change things.");
  if (may === "own" && who.role !== "owner") throw oops("no", "Only someone who runs this profile can do that.");
  if (may === "approve" && !who.canApprove) throw oops("no", who.via === "site" ? "You can't approve posts here. Ask someone who can." : "A person has to say yes to that on the site.");
}

const KINDLY: Record<string, string> = { string: "text", array: "a list", tuple: "a pair, like [1, 2]", number: "a number", int: "a whole number", boolean: "true or false", object: "a set of named things", record: "a set of named things", date: "a date", null: "empty" };
/** Turns a failed check into one plain sentence. */
export function readArgs<S extends z.ZodType>(schema: S, raw: unknown): z.output<S> {
  const r = schema.safeParse(raw ?? {});
  if (r.success) return r.data;
  const i = r.error.issues[0]!, where = i.path.length ? `"${i.path.join(".")}"` : "What was sent";
  if (i.code === "invalid_type") throw oops("bad", /undefined/.test(i.message) ? `${where} is missing.` : `${where} should be ${KINDLY[i.expected] ?? "something else"}.`);
  if (i.code === "invalid_value") throw oops("bad", `${where} should be one of: ${(i.values as unknown[]).join(", ")}.`);
  if (i.code === "unrecognized_keys") throw oops("bad", `This does not take ${i.keys.map((k) => `"${k}"`).join(", ")}.`);
  if (i.code === "too_small") throw oops("bad", i.origin === "string" ? (Number(i.minimum) > 1 ? `${where} is too short. It needs at least ${i.minimum} letters.` : `${where} is empty.`) : i.origin === "array" ? `${where} is an empty list.` : `${where} is too small.`);
  if (i.code === "too_big") throw oops("bad", i.origin === "string" ? `${where} is too long. The most is ${i.maximum} letters.` : `${where} is too big.`);
  throw oops("bad", i.code === "custom" && i.message ? i.message : `${where} is not right: ${i.message}.`);
}

/* ---------------------------------------------------------------- shapes used in many places */
/** Searching: `has("title")` with `needle(q)`. The live database refuses long LIKE patterns, so LIKE is never used. */
export const has = (...cols: string[]) => `(${cols.map((x) => `instr(lower(coalesce(${x},'')), ?)>0`).join(" OR ")})`;
export const needle = (q: string) => q.trim().toLowerCase();
export const zId = z.string().min(1).max(60);
export const zText = (max = 400) => z.string().trim().min(1).max(max);
/** A field that can be cleared with null or "". */
export const zMaybe = (max = 400) => z.string().trim().max(max).nullable().transform((s) => (s ? s : null));
export const zDay = z.string().refine(isDay, "A date looks like 2026-12-28.");
export const zClock = z.string().refine(isClock, "A time looks like 18:00.");
export const zMoment = z.number().int().min(1_000_000_000_000).max(9_999_999_999_999);
export const zUrl = z.string().trim().max(2000).refine((s) => { try { return /^https?:$/.test(new URL(s).protocol); } catch { return false; } }, "That is not a web link. It should start with https://");
export const zWords = z.object({
  title: z.string().max(600).optional(), caption: z.string().max(8000).optional(), hashtags: z.array(z.string().max(100)).max(80).optional(), tags: z.array(z.string().max(120)).max(80).optional(),
  firstComment: z.string().max(3000).optional(), link: z.string().max(2000).optional(),
}).strict();

export { z };
