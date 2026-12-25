/** One profile: its whole database, its open screens and its clock. */
import { DurableObject } from "cloudflare:workers";
import { Answers, migrate, type Ran } from "./core/areas";
import { firstAsks, inPage } from "./core/first";
import { one, type Db } from "./core/db";
import { oops, type Actor, type Outside } from "./core/kit";
import { afterRestore, beforeRestore, unpack } from "./core/copies";
import { dailyJobs, lostSteps } from "./engine/daily";
import { Engine } from "./engine/engine";
import { afterStop, nextJobAt, tick } from "./engine/index";
import { directory, type Env } from "./env";
import { WARN } from "./core/usage";
import { ALLOWED, take, turn, usedOf, type Meter, type Tally } from "./core/meter";
import { durableDb } from "./lib/durable";
import { attempt, attemptLater, type Reply } from "./lib/reply";
import { linkTo, openUpload } from "./media";
import type { Entry } from "./core/book";
import { toolList, useTool } from "./connector/tools";
import { dayOf } from "../shared/time";

export class Space extends DurableObject<Env> {
  private db: Db; private out: Outside; private engine: Engine; private answers: Answers; private wakeAt: number | null = null; private working = false; /** What the whole hub used, as last heard, and what was counted here since then. */ private m: Meter & { warned?: string; heard?: number } = { day: "", read: 0, wrote: 0, days: [] }; private since: Tally = { read: 0, wrote: 0 }; private toldAt = Date.now(); private quiet: ReturnType<typeof setTimeout> | undefined; private noted = 0; /** Put away: its clock stands still. */ private closed = false;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env); this.db = durableDb(ctx.storage, this.since);
    this.out = { now: () => Date.now(), site: env.SITE, link: (f, o) => linkTo(env, f.key, Date.now(), o), meter: () => { turn(this.m, Date.now()); return { ...this.m, read: this.m.read + this.since.read, wrote: this.m.wrote + this.since.wrote }; }, paid: env.PLAN === "paid" };
    this.answers = new Answers(this.db, this.out); this.engine = new Engine(env, this.db, this.out, (r) => this.told(r), env.MEDIA);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    void ctx.blockConcurrencyWhile(async () => { migrate(this.db); afterStop(this.db, Date.now()); const m = one<{ value: string }>(this.db, "SELECT value FROM meta WHERE key='meter'"); if (m) { Object.assign(this.m, JSON.parse(m.value)); this.noted = usedOf(this.m); } this.closed = !!one(this.db, "SELECT 1 FROM meta WHERE key='closed'"); this.wakeAt = await ctx.storage.getAlarm(); });
  }
  /** What changed in the last minutes, for a page whose live line opens a moment after it got its answers. */
  private lately: { at: number; areas: string[] }[] = [];
  /** Tells every open screen which areas changed. They fetch what they need again. */
  private told(r: Ran) { if (r.type === "action") this.answers.forget(); if (!r.changed.length) return; const now = Date.now(); this.lately = [...this.lately.filter((x) => now - x.at < 120_000).slice(-200), { at: now, areas: r.changed }]; const m = JSON.stringify({ changed: r.changed }); for (const ws of this.ctx.getWebSockets()) { try { ws.send(m); } catch { /* it closed */ } } }
  /**
   * Cloudflare counts the whole account together, and puts a profile to sleep after seconds of quiet, which then forgets what it counted. So a moment
   * after the last question, or every minute while it stays busy, it tells the address book what it used. A handful of rows isn't worth a note, unless
   * it hasn't heard for ten minutes what the others used.
   */
  private get stale() { return Date.now() - (this.m.heard ?? 0) > 10 * 60_000; }
  private count() {
    if (this.out.paid || (this.since.read < 200 && this.since.wrote < 4 && !this.stale)) return; clearTimeout(this.quiet);
    if (Date.now() - this.toldAt > 60_000) void this.tally(); else this.quiet = setTimeout(() => void this.tally(), 1500);
  }
  /** Hears what the whole hub used today, and tells people once when the free allowance is nearly gone: past it nothing goes out until midnight UTC. */
  private async tally() {
    if (this.out.paid) return; clearTimeout(this.quiet); this.toldAt = Date.now(); const mine = take(this.since);
    try { Object.assign(this.m, await directory(this.env).tally(mine)); } catch (e) { this.since.read += mine.read; this.since.wrote += mine.wrote; console.warn("allowance: not counted yet, tried again later", String(e)); return; }
    const used = usedOf(this.m), warn = used >= WARN && this.m.warned !== this.m.day, note = warn || this.stale || Math.abs(used - this.noted) >= 0.005; if (note) this.m.heard = Date.now();
    if (warn) { this.m.warned = this.m.day; this.engine.within((c) => { c.touch("posts", "settings"); c.event("allowance", { text: `The hub has used ${Math.round(usedOf(this.m) * 100)}% of today's free allowance at Cloudflare. If it runs out, everything stops until midnight, posts too. The $5 a month plan has no such limit.` }); }); }
    if (note) { this.noted = used; this.db.run("INSERT OR REPLACE INTO meta (key,value) VALUES ('meter',?)", JSON.stringify(this.m)); } if (warn) await this.arm();
  }
  private async arm() { if (this.working) this.engine.poke(); if (this.working || this.closed) return; const at = nextJobAt(this.db); if (at == null) return; const want = Math.max(at, Date.now() + 50); if (this.wakeAt == null || Math.abs(this.wakeAt - want) > 20) { this.wakeAt = want; await this.ctx.storage.setAlarm(want); } }

  async run(who: Actor, name: string, args: unknown): Promise<Reply<unknown>> {
    if (name === "usage") await this.tally();
    const r = attempt(() => this.answers.run(who, name, args)); this.count(); if (!r.ok) return r;
    if (r.value.type === "action") { this.told(r.value); await this.arm(); } return { ok: true, value: r.value.result, changed: r.value.changed };
  }
  /** Several questions in one go, for a screen that is opening. */
  async many(who: Actor, asks: { do: string; with: unknown }[]): Promise<Reply<unknown>[]> { if (asks.some((a) => a.do === "usage")) await this.tally(); const all = asks.map((a) => attempt(() => { const r = this.answers.run(who, a.do, a.with); if (r.type === "action") { this.told(r); void this.arm(); } return r.result; })); this.count(); return all; }
  /** Everything a page wants to know first, as finished text that can stand inside the page. */
  async opening(who: Actor, path: string, query: string): Promise<string> {
    const all = firstAsks(path, new URLSearchParams(query), dayOf(Date.now(), this.engine.space.tz)).flatMap((a) => { const r = attempt(() => this.answers.run(who, a.do, a.with).result); return r.ok ? [[a.do, a.with, r.value]] : []; }); this.count(); return inPage(all);
  }
  /**
   * The connector (worker/connector): one use of a tool is one call. Its questions and changes all happen here, the changes together or not at all,
   * and the answer comes back as finished JSON, because the front door has only a hundredth of a second for each request.
   */
  async tool(who: Actor, name: string, args: unknown, many: boolean): Promise<string> {
    const said = await useTool({
      who, site: this.env.SITE, now: Date.now(), run: (rule, a) => this.answers.run(who, rule, a), together: (fn) => this.db.tx(fn), undone: () => this.answers.forget(), settled: async (all) => { for (const r of all) this.told(r); await this.arm(); }, /* A chat may only guess how big a file is, so its links take any size. Pictures are never that big. */ upload: (f) => openUpload(this.env, this.engine.space.id, f.kind === "image" ? f : { ...f, bytes: null }, f.kind === "image", false, (up) => this.db.run("UPDATE files SET up=? WHERE id=?", JSON.stringify(up), f.id)),
      picture: async (id, most) => { const f = one<{ key: string; type: string; bytes: number | null }>(this.db, "SELECT key,type,bytes FROM files WHERE id=? AND state='ready'", id); if (!f || (f.bytes ?? 0) > most) return null; const o = await this.env.MEDIA.get(f.key); return o && o.size <= most ? { bytes: new Uint8Array(await o.arrayBuffer()), type: f.type } : null; },
    }, name, args, many); this.count(); return said;
  }
  async tools(entries: Entry[]): Promise<string> { return JSON.stringify({ tools: toolList(entries) }); }
  async wake() { if (this.closed) return; dailyJobs(this.engine); lostSteps(this.engine); this.wakeAt = await this.ctx.storage.getAlarm(); await this.arm(); }
  /** Puts the copy of one day back. Nothing that was waiting to go out goes out again without a new yes. */
  async restore(day: string): Promise<Reply<unknown>> {
    return attemptLater(async () => {
      const space = this.engine.space, o = await this.env.MEDIA.get(`backups/${space.id}/${day}.json.gz`); if (!o) throw oops("gone", `There is no copy of ${space.name} from ${day}.`); const gz = new Uint8Array(await o.arrayBuffer());
      const did = this.db.tx(() => { const was = beforeRestore(this.db); unpack(this.db, gz, this.out.paid ? Infinity : ALLOWED.wrote - this.out.meter!().wrote); return this.engine.within((c) => afterRestore(c, day, was)); }); await this.wake(); return did;
    });
  }

  override async alarm() { this.wakeAt = null; if (this.working || this.closed) return; this.working = true; try { dailyJobs(this.engine); await tick(this.engine); } finally { this.working = false; this.count(); await this.arm(); } }
  override async fetch(req: Request): Promise<Response> {
    if (req.headers.get("upgrade") !== "websocket") return new Response("This address is for live updates.", { status: 426 });
    const pair = new WebSocketPair(); this.ctx.acceptWebSocket(pair[1], [req.headers.get("x-hub-person") ?? "?"]);
    // The page says how old its answers are. Whatever changed since then it hears now, so nothing falls between the first answers and the live line.
    const age = Number(new URL(req.url).searchParams.get("age")), from = Date.now() - age - 1000, missed = age > 0 ? [...new Set(this.lately.filter((x) => x.at >= from).flatMap((x) => x.areas))] : []; if (missed.length) pair[1].send(JSON.stringify({ changed: missed }));
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  override async webSocketMessage() { /* screens only listen */ }
  override async webSocketClose(ws: WebSocket, code: number) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { /* already closed */ } }
  /* Sealed notes the sign-in pages need for a few minutes. Only the front door can reach these: they are not rules. */
  async keep(name: string, sealed: string, endsAt: number) { this.db.run("INSERT INTO secrets (name,sealed,hint,by,at,endsAt) VALUES (?,?,NULL,'hub',?,?) ON CONFLICT(name) DO UPDATE SET sealed=excluded.sealed, at=excluded.at, endsAt=excluded.endsAt", name, sealed, Date.now(), endsAt); }
  async kept(name: string): Promise<string | null> { return one<{ sealed: string }>(this.db, "SELECT sealed FROM secrets WHERE name=? AND substr(name,1,8)<>'account:' AND endsAt>?", name, Date.now())?.sealed ?? null; }
  async forget(name: string) { this.db.run("DELETE FROM secrets WHERE name=? AND substr(name,1,8)<>'account:'", name); }
  /** How many posts have a yes and have not gone out yet, or are still being taken back from a platform. */
  async onTheWay(): Promise<number> { return Number(one<{ n: number }>(this.db, "SELECT (SELECT count(*) FROM posts WHERE state IN ('approved','sending')) + (SELECT count(*) FROM jobs WHERE kind IN ('post.hold','post.tidy') AND json_extract(data,'$.quiet') IS NULL) n")?.n ?? 0); }
  /** The profile was put away: nothing runs any more and every open screen is told. Nothing is thrown out. */
  async close() { this.db.run("INSERT OR REPLACE INTO meta (key,value) VALUES ('closed','true')"); this.closed = true; this.wakeAt = null; await this.ctx.storage.deleteAlarm(); for (const ws of this.ctx.getWebSockets()) { try { ws.close(4001, "put away"); } catch { /* closed */ } } }
  async open() { this.db.run("DELETE FROM meta WHERE key='closed'"); this.closed = false; await this.wake(); }
  /** Someone left the profile: their open screens stop hearing about it. */
  async drop(personId: string) { for (const ws of this.ctx.getWebSockets(personId)) { try { ws.close(4001, "signed out"); } catch { /* closed */ } } }
}
