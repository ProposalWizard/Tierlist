/**
 * The hub in a box, for tests: the real profile object with its real clock and rules, on a database in memory, with storage and time
 * that only move when the test says so. It can be stopped in the middle of anything and started again, like Cloudflare does.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { DatabaseSync, type StatementSync } from "node:sqlite";
import { vi } from "vitest";
import { HUB, type Actor } from "../../worker/core/kit";
import type { Engine } from "../../worker/engine/engine";
import type { ArgsOf, ResultOf, RuleName } from "../../worker/core/areas";
import type { Reply } from "../../worker/lib/reply";
import { seal } from "../../worker/lib/secret";
import type * as T from "../../shared/types";
import { Judge, type Answer, type Ask, type Seen } from "./judge";

const seeded = vi.hoisted(() => ({ next: null as null | (() => number) }));
vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(readonly ctx: unknown, readonly env: unknown) {} } }));
vi.mock("../../worker/engine/platforms", async () => ({ adapterFor: (await import("./pretend")).pretendFor }));
// Names of rows come from the same dice as everything else, so one seed is always exactly the same run.
vi.mock("node:crypto", async (real) => { const all = await real<typeof import("node:crypto")>(); return { ...all, randomBytes: (n: number) => (seeded.next ? Buffer.from(Array.from({ length: n }, () => Math.floor(seeded.next!() * 256))) : all.randomBytes(n)) }; });
Object.assign(globalThis, { WebSocketRequestResponsePair: class {} });
const { Space } = await import("../../worker/space"), { newId } = await import("../../worker/core/kit"), { pack } = await import("../../worker/core/copies");

/**
 * Every moment with every mishap is too much for every day: it takes many minutes. So an ordinary run takes one slice in seven, another one each day,
 * and in a week everything has been tried. SWEEP=full tries everything at once: do that after a change to how posts go out. SWEEP=3 repeats slice 3.
 */
const WEEK = 7, word = process.env.SWEEP ?? "", full = word === "full", slice = /^[1-7]$/.test(word) ? Number(word) - 1 : Math.floor(Date.now() / 86_400_000) % WEEK;
export const SWEEP = { full, name: full ? "everything" : `slice ${slice + 1} of ${WEEK}`, /** Is number n for today? */ has: (n: number) => full || n % WEEK === slice, /** So many made-up runs a day, never the same ones in one week. */ seeds: (each: number) => Array.from({ length: full ? each * WEEK : each }, (_, i) => 1 + (full ? 0 : slice * each) + i) };

const SEC = 1000, MIN = 60_000, turn = setImmediate, SECRET = "only-for-the-tests-0123456789-0123456789";
/** Which start of which site is running right now. What it was still waiting for never happens once it is off: a hub that is gone can't look for work any more, and must not save the day in a test. */
const mine = new AsyncLocalStorage<() => boolean>();
export type Dice = ReturnType<typeof dice>;
/** The same number always gives the same run. */
export function dice(seed: number) {
  let s = seed | 0; const r = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const n = (k: number) => Math.floor(r() * k); return { r, n, may: (p: number) => r() < p, one: <X,>(a: readonly X[]) => a[n(a.length)]!, some: <X,>(a: readonly X[], p: number) => a.filter(() => r() < p) };
}

/** Time that moves only when told, and does what is due on the way. */
export class Time {
  private q: { at: number; n: number; run: () => void }[] = []; private n = 0; private since = 0; private did = 0;
  constructor(public now: number) {}
  at(ms: number, run: () => void) { const x = { at: Math.max(ms, this.now), n: this.n++, run }; let i = this.q.length; while (i && this.q[i - 1]!.at > x.at) i--; this.q.splice(i, 0, x); return x; }
  /** Nothing that was still to come happens any more. */
  forget() { this.q = []; }
  /** It doesn't happen after all. */
  not(x: object | undefined) { const i = this.q.indexOf(x as (typeof this.q)[number]); if (i >= 0) this.q.splice(i, 1); }
  /** Everything that can happen without time moving. */
  still = () => new Promise<void>((done) => { turn(done); });
  /** Only the next thing that happens, if it is due by then. */
  async next(ms: number) { const x = this.q[0]; if (!x || x.at > ms) return false; this.q.shift(); this.now = Math.max(this.now, x.at);
    // A hub that goes round and round is broken too: it would eat the day's free allowance in minutes.
    if (this.now - this.since > MIN) { this.since = this.now; this.did = 0; } if (++this.did > 5000) throw new Error(`5000 things happened within a minute, up to ${new Date(this.now).toISOString()}: something goes round and round.`); x.run(); await this.still(); return true; }
  async to(ms: number) { while (await this.next(ms)); this.now = Math.max(this.now, ms); }
  on = (ms: number) => this.to(this.now + ms);
}

/** What happens to one request on its way: when it is carried out (never, if null), when the answer comes (never, if null), and what it says. */
export interface Fate { done: number | null; answer: number | null; says?: 500 | 401 | "no" | /** It has never heard of it. */ "none"; /** The request can't even be given up: it just hangs. */ deaf?: boolean }
export const FINE: Fate = { done: 300, answer: 400 };

export interface World { time: Time; judge: Judge; sites: Map<string, Site>; fate: (a: Ask, site: Site) => Fate; log: string[]; /** When the platform could not be reached: by one account, or by the whole site while it was off. */ trouble: { site: string; account: string | null; from: number; to: number }[]; end: () => void }
/** One world with a clock, a judge and any number of profiles. Call `end` when done. */
export function world(start: number, o: { seed?: number; fate?: World["fate"]; slow?: () => number } = {}): World {
  const time = new Time(start), d = dice((o.seed ?? 1) ^ 0x5bd1e995), judge = new Judge((ms, run) => time.at(ms, run), () => time.now, o.slow ?? (() => 8 * SEC)), log: string[] = [];
  // Not vi.spyOn: that remembers every single call, and time is asked for millions of times.
  const undo: (() => void)[] = [], swap = (on: object, name: string, to: unknown) => { const o = on as Record<string, unknown>, was = o[name]; o[name] = to; undo.push(() => { o[name] = was; }); };
  const w: World = { time, judge, sites: new Map(), fate: o.fate ?? (() => FINE), log, trouble: [], end: () => { while (undo.length) undo.pop()!(); seeded.next = null; for (const s of w.sites.values()) s.close(); w.sites.clear(); w.trouble.length = 0; time.forget(); } };
  seeded.next = () => 0; if (newId("") !== newId("")) throw new Error("Import ./posting/site first, before anything else of the hub. Otherwise the same seed gives another run each time.");
  seeded.next = d.r; swap(Date, "now", () => time.now); swap(console, "warn", (...a: unknown[]) => { log.push(`${new Date(time.now).toISOString().slice(5, 19)}   ! ${a.join(" ")}`); });
  swap(console, "error", (...a: unknown[]) => { judge.wrong.push(`the hub broke: ${a.join(" ")}`); });
  swap(AbortSignal, "timeout", (ms: number) => { const c = new AbortController(); time.at(time.now + ms, () => c.abort(new DOMException("timed out", "TimeoutError"))); return c.signal; });
  const timers = new Map<number, object>(); let t = 0; swap(globalThis, "setTimeout", (run: () => void, ms = 0) => { const id = ++t, on = mine.getStore(); timers.set(id, time.at(time.now + ms, () => { timers.delete(id); if (!on || on()) run(); })); return id; }); swap(globalThis, "clearTimeout", (id: number) => { time.not(timers.get(id)); timers.delete(id); });
  swap(globalThis, "fetch", (url: string, init: RequestInit) => {
    const site = w.sites.get(new URL(url).pathname.slice(1))!, life = site.life, a = JSON.parse(String(init.body)) as Ask, here = () => site.life === life && !site.down, was = judge.wrong.length; judge.leaves(a);
    // Somebody may be saying yes this very instant: the clock wakes at once, and the test only writes the yes down when the hub has answered. So before the judge complains, he looks once more in the same instant.
    if (judge.wrong.length > was) { judge.wrong.length = was; time.at(time.now, () => judge.leaves(a)); } const f = w.fate(a, site), whose = "box" in a ? judge.boxes.get(a.box)?.thing.account : "thing" in a ? a.thing.account : undefined;
    if (f.says || f.deaf || f.done == null || f.answer == null || f.answer > 10 * SEC) w.trouble.push({ site: site.id, account: whose ?? null, from: time.now, to: time.now + Math.max(MIN, f.answer ?? 0) });
    log.push(`${new Date(time.now).toISOString().slice(5, 19)}     ${site.id} ${a.do} ${"box" in a ? a.box : "key" in a ? a.key : ""} -> done ${f.done}, answer ${f.answer}${f.says ? ` ${f.says}` : ""}${f.deaf ? " deaf" : ""}`);
    return new Promise((ok, bad) => {
      if (!f.deaf) init.signal!.addEventListener("abort", () => { if (here()) bad(init.signal!.reason); }); let got: Answer = {};
      if (f.done != null) time.at(time.now + f.done, () => { got = judge.does(a); });
      if (f.answer != null) time.at(time.now + Math.max(f.answer, (f.done ?? 0) + 1), () => { if (here()) ok({ status: f.says === 500 ? 500 : f.says === 401 ? 401 : 200, json: async () => (f.says === "none" ? { state: "none" } : f.says === "no" ? { no: "Pretend refused the video because it is too long. Make it shorter." } : got) }); });
    });
  });
  return w;
}

/** One profile on the server. */
export class Site {
  readonly db = new DatabaseSync(":memory:"); private readonly made = new Map<string, StatementSync>(); private deep = 0; readonly files = new Map<string, Uint8Array>(); /** When each file was written. */ readonly wrote = new Map<string, number>();
  space!: InstanceType<typeof Space>; private other: InstanceType<typeof Space> | null = null; alarm: number | null = null; ringing = 0; private rings = 0; life = 0; down = false; private cron = 0; readonly rights = new Map<string, boolean>(); readonly used = { read: 0, wrote: 0 }; tz = "Europe/London";
  constructor(readonly w: World, readonly id: string, readonly people: Actor[]) {
    w.sites.set(id, this); for (const p of people) this.rights.set(p.personId, p.canApprove);
    // An account that isn't connected can't be reached either. Then a timer keeps running, and only people can stop it.
    const before = w.judge.outOfReach; w.judge.outOfReach = (t, since) => before(t, since) || w.trouble.some((x) => x.site === id && (x.account == null || x.account === t.account) && x.to >= since && x.from <= w.time.now && t.token.startsWith(`login of ${id} `)) || this.rows("SELECT 1 FROM accounts WHERE id=? AND (state<>'ok' OR archivedAt IS NOT NULL)", t.account).length > 0;
  }
  /* ---- Cloudflare's side */
  private sql(sql: string, a: (string | number | null)[]) { let s = this.made.get(sql); if (!s) this.made.set(sql, (s = this.db.prepare(sql))); return s.all(...a); }
  private storage = {
    sql: { exec: (sql: string, ...a: (string | number | null)[]) => { const rows = this.sql(sql, a); return { toArray: () => rows, [Symbol.iterator]: () => rows[Symbol.iterator](), rowsRead: rows.length, rowsWritten: /^\s*(insert|update|delete)/i.test(sql) ? 1 : 0 }; } },
    transactionSync: <R,>(fn: () => R): R => { const n = `s${this.deep++}`; this.db.exec(`SAVEPOINT ${n}`); try { const r = fn(); this.db.exec(`RELEASE ${n}`); return r; } catch (e) { this.db.exec(`ROLLBACK TO ${n}`); this.db.exec(`RELEASE ${n}`); throw e; } finally { this.deep--; } },
    getAlarm: async () => this.alarm, setAlarm: async (at: number) => { this.setAlarm(at); }, deleteAlarm: async () => { this.alarm = null; },
  };
  private setAlarm(at: number) { this.alarm = at; this.w.time.at(at, () => { if (this.alarm === at) this.ring(); }); }
  /** Does the quarter-hour call come? */
  quarter = true;
  /** The address book: it adds up what the whole hub used today. Nobody has a phone there, and there are no app keys. */
  private book = { idFromName: () => "directory", get: () => ({ phonesOf: async () => [], appSealed: async () => null, tally: async (m: { read: number; wrote: number }) => { this.used.read += m.read; this.used.wrote += m.wrote; return { day: new Date(this.w.time.now).toISOString().slice(0, 10), ...this.used, days: [] }; } }) };
  private bucket = {
    put: async (k: string, b: Uint8Array) => { this.files.set(k, b); this.wrote.set(k, this.w.time.now); return {}; }, get: async (k: string) => { const b = this.files.get(k); return b ? { arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } : null; },
    list: async (o: { prefix: string }) => ({ objects: [...this.files.keys()].filter((k) => k.startsWith(o.prefix)).map((key) => ({ key })) }), delete: async (k: string) => { this.files.delete(k); }, head: async () => null,
  };
  /** The clock goes off. Only one can run at a time, and Cloudflare stops it after 15 minutes. */
  ring() {
    if (this.down) return; const life = this.life, on = () => this.life === life && !this.down; if (this.other) void mine.run(on, () => this.other!.alarm()).catch(() => undefined); if (this.ringing) return; this.alarm = null; const n = (this.ringing = ++this.rings), still = () => this.life === life && this.ringing === n;
    void mine.run(on, () => this.space.alarm()).catch(() => { if (still()) this.setAlarm(this.w.time.now + 2 * SEC); }).finally(() => { if (!still()) return; this.ringing = 0; if (this.alarm != null && this.alarm <= this.w.time.now) this.ring(); });
    this.w.time.at(this.w.time.now + 15 * MIN, () => { if (still()) { this.stop(); this.start(); } });
  }
  private made1() { return new Space({ storage: this.storage, setWebSocketAutoResponse() {}, blockConcurrencyWhile: (fn: () => Promise<void>) => fn(), getWebSockets: () => [this.screen] } as never, { SITE: "https://hub.test", HUB_SECRET: SECRET, MEDIA: this.bucket, DIRECTORY: this.book } as never); }
  /** One open screen, and which areas it was told about. */
  readonly heard = new Set<string>(); private screen = { send: (m: string) => { for (const a of (JSON.parse(m) as { changed: string[] }).changed) this.heard.add(a); }, close() {} };
  /** A second copy of the profile wakes up on the same storage while the first is still busy. Both clocks run from here on, until the site stops. Cloudflare promises that this can't do any harm, but nothing should depend on it. */
  twin() { this.other = this.made1(); }
  /** Everything in memory is gone, half-done requests too. What was written down stays. */
  stop() { this.other = null; this.life++; this.down = true; this.w.trouble.push({ site: this.id, account: null, from: this.w.time.now, to: Infinity }); }
  start(again = true) {
    for (const x of this.w.trouble) if (x.site === this.id && x.to === Infinity) x.to = this.w.time.now + MIN; const rang = this.ringing; this.ringing = 0; this.life++; this.down = false; this.space = this.made1();
    // A clock that was stopped in the middle goes off again. When even that is lost, the quarter-hour call finds the work.
    if (rang && again) this.setAlarm(this.w.time.now + 2 * SEC); else if (this.alarm != null && this.alarm <= this.w.time.now) this.setAlarm(this.w.time.now);
    if (!this.cron) { this.cron = 1; const tick = () => { if (!this.down && this.quarter) void this.space.wake(); this.w.time.at(this.w.time.now + 15 * MIN, tick); }; this.w.time.at(this.w.time.now + 15 * MIN, tick); }
  }
  get engine() { return (this.space as unknown as { engine: Engine }).engine; }
  /** Tonight's copy, made right now. */
  copy(day: string) { const k = `backups/${this.id}/${day}.json.gz`; this.files.set(k, pack(this.engine.db)); this.wrote.set(k, this.w.time.now); }
  /** Gives its memory back. A test that plays hundreds of scenes would otherwise hold on to hundreds of databases. */
  close() { this.life++; this.down = true; this.made.clear(); this.files.clear(); this.db.close(); }

  /* ---- people's side */
  who(a: Actor): Actor { return a.via === "system" ? a : { ...a, canApprove: a.via === "site" ? !!this.rights.get(a.personId) : a.canApprove && !!this.rights.get(a.personId) }; }
  async ask<N extends RuleName>(a: Actor, name: N, args: ArgsOf<N>): Promise<Reply<ResultOf<N>>> { return (await this.space.run(this.who(a), name, args)) as Reply<ResultOf<N>>; }
  async must<N extends RuleName>(a: Actor, name: N, args: ArgsOf<N>): Promise<ResultOf<N>> { const r = await this.ask(a, name, args); if (!r.ok) throw new Error(`${name}: ${r.message}`); return r.value; }
  rows<R>(sql: string, ...a: (string | number | null)[]) { return this.sql(sql, a) as R[]; }
  sheet() { return { space: { id: this.id, handle: this.id, name: this.id, colour: "#14432a", tz: this.tz }, people: this.people.map((p) => ({ id: p.personId, name: p.name, colour: "#1f7a4a", role: p.role, canApprove: !!this.rights.get(p.personId) })) }; }
  async open() {
    this.start(); await this.w.time.still(); await this.must(HUB, "people.set", this.sheet());
    // Counts every change of state, so "one failure, one message" can be checked. The name keeps it out of the copies.
    this.db.exec("CREATE TABLE _cf_seen (n INTEGER PRIMARY KEY, what TEXT, id TEXT, was TEXT, now TEXT, at INTEGER); CREATE TRIGGER seenT AFTER UPDATE OF state ON targets WHEN NEW.state<>OLD.state BEGIN INSERT INTO _cf_seen (what,id,was,now,at) VALUES ('target',NEW.id,OLD.state,NEW.state,NEW.changedAt); END; CREATE TRIGGER seenE AFTER INSERT ON events BEGIN INSERT INTO _cf_seen (what,id,was,now,at) VALUES ('event',coalesce(NEW.postId,''),NEW.text,NEW.kind,NEW.at); END;"); return this;
  }
  /** An account that is joined, the way the sign-in pages do it. */
  async join(a: Actor, platform: T.Account["platform"], name: string, id?: string): Promise<T.Account> {
    const how = platform === "practice" ? "practice" : platform === "facebook_profile" ? "hand" : platform === "tiktok" || platform === "x" ? "service" : "own"; if (how === "practice" || how === "hand") return this.must(a, "account.add", { platform, name });
    const row = await this.must(HUB, "account.joined", { ...(id ? { id } : {}), platform, how, externalId: `${this.id}-${name}`, name, personId: a.personId, sealed: seal(SECRET, `${this.id}/${platform}/${this.id}-${name}`, { token: `login of ${this.id} ${name}` }) });
    this.w.judge.tokens.set(row.id, `login of ${this.id} ${name}`); return row;
  }
  async upload(a: Actor, videoId: string, to: "version" | "cover" = "version") {
    const f = await this.must(a, "file.start", { name: to === "cover" ? "cover.jpg" : "cut.mp4", type: to === "cover" ? "image/jpeg" : "video/mp4", bytes: 5_000_000, what: { to, videoId } }); return this.must(HUB, "file.ready", { id: f.id, bytes: 5_000_000, seconds: to === "cover" ? null : 40, width: 1080, height: 1920 });
  }
}
/** What is on the screen, as the judge writes it down. */
export function seen(p: T.PostView): Seen {
  const key = (u: string | null) => (u ? new URL(u).pathname.slice(3).split("/").map(decodeURIComponent).join("/") : null);
  return { post: p.id, video: p.video.id, files: p.files.map((f) => key(f.url)!), cover: key(p.video.poster), at: p.at ?? 0, again: false, to: Object.fromEntries(p.targets.filter((t) => t.state !== "cancelled").map((t) => [t.accountId, { title: t.text.title, text: t.text.text, options: JSON.stringify(t.options ?? {}) }])) };
}
export { HUB, SEC, MIN };
