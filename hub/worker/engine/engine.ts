/** What every job gets to work with: the database, the rules, sealed logins, signed links and the outside world. */
import { run, within, type ActionName, type ArgsOf, type QueryName, type Ran, type ResultOf } from "../core/areas";
import { one, type Db } from "../core/db";
import { HUB, tables, type Ctx, type Outside, type Tables } from "../core/kit";
import { seal, unseal } from "../lib/secret";
import { linkTo } from "../media";
import { directory, hostOf, type Env } from "../env";
import type * as T from "../../shared/types";

export interface Job { id: string; kind: string; key: string; runAt: number; tries: number; data: Record<string, unknown> | null }
/** Do nothing more, or come back at a time. */
export type After = void | { again: number; data?: Record<string, unknown> | null };
export type Handler = (e: Engine, j: Job) => Promise<After>;
export type AppName = "google" | "meta" | "service" | "push";
/** Cloudflare's free plan allows 50 calls to other services in one run of the clock. One step of one job makes 8 at the most. */
export const CALLS = 50, STEP_CALLS = 8;

export class Engine {
  readonly t: Tables;
  constructor(readonly env: Env, readonly db: Db, readonly out: Outside, readonly told: (r: Ran) => void, readonly bucket: R2Bucket) { this.t = tables(db); }
  get now() { return this.out.now(); }
  get space(): T.SpaceInfo { return JSON.parse(one<{ value: string }>(this.db, "SELECT value FROM meta WHERE key='space'")?.value ?? '{"id":"?","handle":"?","name":"Profile","colour":"#14432a","tz":"Europe/London"}') as T.SpaceInfo; }
  /** Runs one of the rules as the hub itself. */
  do<N extends ActionName | QueryName>(name: N, args: ArgsOf<N>): ResultOf<N> { const r = run(this.db, HUB, this.out, name, args); this.told(r); return r.result; }
  within<R>(fn: (c: Ctx) => R): R { const r = within(this.db, HUB, this.out, fn); this.told(r); return r.result; }

  /* logins: sealed for one account in one profile, opened only here */
  private place(a: Pick<T.Account, "platform" | "externalId">) { return `${this.space.id}/${a.platform}/${a.externalId}`; }
  login<V = Record<string, unknown>>(a: T.Account): V | null { const s = one<{ sealed: string }>(this.db, "SELECT sealed FROM secrets WHERE name=?", `account:${a.id}`); return s ? this.open<V>(a, s.sealed) : null; }
  /** The same for a sealed login that a job carries with it (see ./bye.ts). */
  open<V = Record<string, unknown>>(a: Pick<T.Account, "platform" | "externalId">, sealed: string): V | null { try { return unseal<V>(this.env.HUB_SECRET, this.place(a), sealed); } catch { return null; } }
  saveLogin(a: T.Account, v: unknown, endsAt: number | null = null) { this.db.run("UPDATE secrets SET sealed=?, at=?, endsAt=? WHERE name=?", seal(this.env.HUB_SECRET, this.place(a), v), this.now, endsAt, `account:${a.id}`); }

  /** The hub's own app keys (Google, Meta, the posting service). Set once for all profiles, by the person who runs the hub. */
  async app<V = Record<string, string>>(name: AppName): Promise<V | null> { const s = await directory(this.env).appSealed(name); return s ? unseal<V>(this.env.HUB_SECRET, `app/${name}`, s) : null; }
  /** A signed public link, for a platform that fetches the file itself. */
  link(f: { key: string }, days = 3) { return linkTo(this.env, f.key, this.now, { days }); }
  /** The real address, or the pretend one on a developer's machine. */
  host(real: string) { return hostOf(this.env, real); }
  /** Accounts' posts being worked on right now, so two jobs never touch the same upload at once (see ./post.ts). */
  readonly busy = new Set<string>();
  /** The jobs that are running, whose they are and since when; and the accounts that were slow to answer, each with the time until which that counts (see `tick` in ./index.ts). */
  readonly running = new Map<Promise<void>, { id: string; on: string; since: number }>(); readonly slow = new Map<string, number>();
  /** There is new work while the clock is running: it looks at once, instead of when something is done. */
  poke: () => void = () => undefined;
  /** Calls to other services since this run of the clock began. */
  calls = 0;
  /** fetch that gives up, so one stuck service can't hold the clock. Every call to another service goes through here, so they can be counted. */
  async fetch(url: string, init: RequestInit = {}, seconds = 60): Promise<Response> { if (this.calls >= CALLS) throw new Error("too many calls to other services in one run: nothing was sent"); this.calls++; return fetch(url, { ...init, signal: AbortSignal.timeout(seconds * 1000) } as RequestInit); }
}
