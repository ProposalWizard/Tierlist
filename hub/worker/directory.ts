/** The address book as a live object: one for the whole hub. */
import { gunzipSync, gzipSync } from "node:zlib";
import { DurableObject } from "cloudflare:workers";
import { Book, BOOK, type Allowed, type BookName, type ChatTokens, type Client, type Entry, type Knock, type Me, type Phone, type Swap } from "./core/book";
import { one, type Row, type Val } from "./core/db";
import { addDays, clockOf, dayOf } from "../shared/time";
import { HUB, oops, readArgs, z } from "./core/kit";
import { take, type Meter, type Tally } from "./core/meter";
import { newPushKey, type PushKey } from "./engine/push";
import { seal, unseal } from "./lib/secret";
import { durableDb } from "./lib/durable";
import { attempt, got, type Reply } from "./lib/reply";
import { spaceOf, type Env } from "./env";

/** What each outside service needs. Typed in once on the settings page, sealed, never shown again. */
export const APPS = {
  google: z.object({ clientId: z.string().trim().min(10).max(200), clientSecret: z.string().trim().min(10).max(200) }).strict(),
  meta: z.object({ appId: z.string().trim().regex(/^\d{8,20}$/, "The Meta app ID is a long number."), appSecret: z.string().trim().min(20).max(100) }).strict(),
  service: z.object({ key: z.string().trim().min(16).max(300) }).strict(),
};
export type AppKind = keyof typeof APPS;

export class Directory extends DurableObject<Env> {
  private book: Book; private since: Tally = { read: 0, wrote: 0 };
  constructor(ctx: DurableObjectState, env: Env) { super(ctx, env); this.book = new Book(durableDb(ctx.storage, this.since), () => Date.now()); void ctx.blockConcurrencyWhile(async () => this.book.migrate()); }
  private async tell(ids: string[]) { for (const id of ids) { const s = this.book.sheet(id); if (s) got(await spaceOf(this.env, id).run(HUB, "people.set", s)); } }

  async me(t: string): Promise<Me | null> { return this.book.me(t); }
  async enter(t: string, space: string): Promise<Reply<Entry | null>> { return attempt(() => this.book.enter(t, space)); }
  async enterKey(key: string): Promise<Entry | null> { return this.book.enterKey(key); }
  async signIn(a: { login: string; password: string; from: string; device: string }): Promise<Reply<string>> { return attempt(() => this.book.signIn(a)); }
  async signOut(t: string) { this.book.signOut(t); }
  async lookInvite(t: string, session: string | null) { return attempt(() => this.book.lookInvite(t, session)); }
  async acceptInvite(t: string, a: Parameters<Book["acceptInvite"]>[1]): Promise<Reply<string | null>> {
    const spaceId = one<{ spaceId: string | null; personId: string | null }>(this.book.db, "SELECT spaceId,personId FROM invites WHERE hash=?", (await import("./lib/secret")).hashed(t)), r = attempt(() => this.book.acceptInvite(t, a)); if (r.ok && spaceId?.spaceId) await this.tell([spaceId.spaceId]); return r;
  }
  /* the connector's door and its sign-in (worker/connector) */
  async knock(bearer: string): Promise<Knock | null> { return this.book.knock(bearer); }
  async client(id: string): Promise<Client | null> { return this.book.client(id); }
  async addClient(o: { name: string; redirects: string[] }, from: string): Promise<Reply<Client>> { return attempt(() => this.book.addClient(o, from)); }
  async allowChat(t: string, a: Allowed): Promise<Reply<string>> { return attempt(() => this.book.allowChat(t, a)); }
  async swap(a: Swap, from: string): Promise<ChatTokens | "slow" | null> { return this.book.swap(a, from); }

  /** Anything a signed-in person asks the address book. */
  async ask(t: string, name: string, args: unknown): Promise<Reply<unknown>> {
    const me = this.book.me(t); if (!me) return { ok: false, code: "login", message: "You're signed out. Sign in again." }; let ids: string[] = [];
    // A profile with posts on their way can't be put away: they would stop without anyone noticing.
    const away = name === "space.archive" || name === "space.open" ? String((args as { id?: unknown } | null)?.id ?? "") : ""; if (name === "space.archive" && me.spaces.some((s) => s.id === away)) { const n = await spaceOf(this.env, away).onTheWay(); if (n) return { ok: false, code: "no", message: `${n} post${n === 1 ? " is" : "s are"} on the way out. Cancel ${n === 1 ? "it" : "them"} on the Calendar first.` }; }
    const r = attempt(() => { if (!Object.hasOwn(BOOK, name)) throw oops("bad", `There is no action called "${name}".`); const d = BOOK[name as BookName] as unknown as { args: z.ZodType; run: (b: Book, m: Me, a: unknown) => unknown; changes?: (r: unknown, a: unknown) => string[]; first?: (b: Book, m: Me, a: unknown) => void }, a = readArgs(d.args, args); d.first?.(this.book, me, a); const v = this.book.db.tx(() => d.run(this.book, me, a)); ids = d.changes?.(v, a) ?? []; return v; });
    if (r.ok) { await this.tell(ids); if (name === "people.remove") { const a = args as { space: string; personId: string }; await spaceOf(this.env, a.space).drop(a.personId); } if (name === "space.create") await spaceOf(this.env, ids[0]!).wake(); if (name === "space.archive") await spaceOf(this.env, away).close(); if (name === "space.open") await spaceOf(this.env, away).open(); } return r;
  }

  /* app keys: in, never out */
  async setApp(t: string, name: string, value: unknown): Promise<Reply<unknown>> {
    const me = this.book.me(t); return attempt(() => {
      if (!me?.person.admin) throw oops("no", "Only the person who runs the hub can change these."); if (!Object.hasOwn(APPS, name)) throw oops("bad", "That service isn't one the hub knows.");
      if (value === null) { this.book.db.run("DELETE FROM apps WHERE name=?", name); return { ok: true }; }
      const v = readArgs(APPS[name as AppKind] as z.ZodType, value) as Record<string, string>, id = v.clientId ?? v.appId ?? `ends in ${v.key!.slice(-4)}`; this.book.db.run("INSERT INTO apps (name,sealed,hint,by,at) VALUES (?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET sealed=excluded.sealed, hint=excluded.hint, by=excluded.by, at=excluded.at", name, seal(this.env.HUB_SECRET, `app/${name}`, v), id.length > 24 ? `${id.slice(0, 14)}…` : id, me.person.id, Date.now()); return { ok: true };
    });
  }
  async apps(t: string): Promise<Reply<{ name: string; hint: string | null; at: number }[]>> { const me = this.book.me(t); return attempt(() => { if (!me) throw oops("login", "You're signed out. Sign in again."); if (!me.person.admin) throw oops("no", "Only the person who runs the hub can see these."); return this.book.db.all("SELECT name,hint,at FROM apps WHERE name<>'push' ORDER BY name"); }); }
  async appSealed(name: string): Promise<string | null> { return one<{ sealed: string }>(this.book.db, "SELECT sealed FROM apps WHERE name=?", name)?.sealed ?? null; }

  /** A profile says what it used since last time and hears what the whole hub used today. This book adds its own. */
  async tally(t: Tally): Promise<Meter> { const own = take(this.since); return this.book.tally({ read: t.read + own.read, wrote: t.wrote + own.wrote }); }
  async allSpaces() { return this.book.allSpaces(); }
  /** Phones of the people in a profile, where they are still signed in. */
  async phonesOf(spaceId: string): Promise<Phone[]> { return this.book.phonesOf(spaceId); }
  /** A message arrived there, or its service says there is no such phone any more. Then it gets nothing more, but keeps its place: the browser may have a new address for it (phones.add). */
  async phoneState(id: string, ok: boolean) { if (ok) this.book.db.run("UPDATE phones SET okAt=? WHERE id=?", Date.now(), id); else this.book.db.run("UPDATE phones SET session='' WHERE id=?", id); }
  /** The public half of the hub's own keys for messages to phones. The pair is made the first time somebody switches them on; the other half stays sealed, like the app keys. */
  async pushKey(): Promise<string> {
    const at = "app/push", had = () => { const s = one<{ sealed: string }>(this.book.db, "SELECT sealed FROM apps WHERE name='push'"); return s ? unseal<PushKey>(this.env.HUB_SECRET, at, s.sealed).public : null; };
    // Sealed with another master secret, nobody can ever use it again. A new pair is made, and every phone that opens the hub gets it (web/src/lib/push.ts).
    let k: string | null = null; try { k = had(); } catch { this.book.db.run("DELETE FROM apps WHERE name='push'"); } if (k) return k;
    // Two people may have asked at the same moment: the first pair that was written down counts.
    const made = await newPushKey(); this.book.db.run("INSERT OR IGNORE INTO apps (name,sealed,hint,by,at) VALUES ('push',?,NULL,'hub',?)", seal(this.env.HUB_SECRET, at, made), Date.now()); return had()!;
  }
  /** A person's way into every profile they are in, for the one question a woken phone asks. */
  async everywhere(t: string): Promise<Entry[] | null> { const m = this.book.me(t); return m && m.spaces.flatMap((s) => this.book.enter(t, s.id) ?? []); }

  /** A copy of the address book every night, next to the profiles' own. Passwords, sign-ins, invites and phones are left out: after a rebuild each person gets a new link. */
  async nightly(): Promise<boolean> {
    const now = Date.now(), day = dayOf(now, "Europe/London"), db = this.book.db; if (clockOf(now, "Europe/London") < "03:20" || one(db, "SELECT 1 FROM meta WHERE key='copied' AND value=?", day)) return false;
    const tables = { people: db.all("SELECT id,name,colour,login,admin,at,goneAt FROM people"), spaces: db.all("SELECT * FROM spaces"), members: db.all("SELECT * FROM members"), keys: db.all("SELECT * FROM keys"), apps: db.all("SELECT * FROM apps") };
    await this.env.MEDIA.put(`backups/address-book/${day}.json.gz`, gzipSync(JSON.stringify({ v: 1, tables })), { httpMetadata: { contentType: "application/gzip" } });
    db.run("INSERT INTO meta (key,value) VALUES ('copied',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", day);
    const old = await this.env.MEDIA.list({ prefix: "backups/address-book/", limit: 200 }); for (const o of old.objects) { const d = /(\d{4}-\d{2}-\d{2})\.json/.exec(o.key)?.[1]; if (d && d < addDays(day, -31) && !d.endsWith("-01")) await this.env.MEDIA.delete(o.key); } return true;
  }
  /** Puts a copy back into an empty address book. Refuses when there are people in it. */
  async restore(day: string): Promise<Reply<{ people: number; spaces: number }>> {
    const o = /^\d{4}-\d{2}-\d{2}$/.test(day) ? await this.env.MEDIA.get(`backups/address-book/${day}.json.gz`) : null; if (!o) return { ok: false, code: "gone", message: `There is no copy of the address book from ${day}.` };
    const { tables } = JSON.parse(gunzipSync(new Uint8Array(await o.arrayBuffer())).toString("utf8")) as { tables: Record<string, Row[]> }; return attempt(() => { const db = this.book.db; if (one(db, "SELECT 1 FROM people")) throw oops("clash", "There are people in this address book already.");
      db.tx(() => { for (const n of ["people", "spaces", "members", "keys", "apps"]) for (const r of tables[n] ?? []) { const ks = Object.keys(r).filter((k) => /^[A-Za-z]+$/.test(k)); db.run(`INSERT INTO ${n} (${ks.join(",")}) VALUES (${ks.map(() => "?").join(",")})`, ...ks.map((k) => r[k] as Val)); } }); return { people: tables.people?.length ?? 0, spaces: tables.spaces?.length ?? 0 }; });
  }

  /** The deploy script's set-up: people, profiles and their private links. Safe to run again. */
  async setup(o: { admin: string; people: string[]; spaces: { name: string; colour?: string; people: { name: string; role: "owner" | "member" | "viewer"; canApprove: boolean }[] }[]; links?: string[] }) {
    const b = this.book, admin = b.addPerson(o.admin, true), ids = new Map(o.people.map((n) => [n, b.addPerson(n)])); ids.set(o.admin, admin); const spaces: Record<string, string> = {}, links: Record<string, string> = {};
    for (const s of o.spaces) { const was = one<{ id: string }>(b.db, "SELECT id FROM spaces WHERE lower(name)=lower(?) AND archivedAt IS NULL", s.name), id = was?.id ?? b.addSpace({ name: s.name, colour: s.colour, by: admin }); spaces[s.name] = id; for (const p of s.people) if (!one(b.db, "SELECT 1 FROM members WHERE spaceId=? AND personId=?", id, ids.get(p.name)!)) b.setMember(id, ids.get(p.name)!, p.role, p.canApprove); await this.tell([id]); await spaceOf(this.env, id).wake(); }
    for (const n of o.links ?? []) links[n] = `${this.env.SITE}/in/${b.inviteFor(ids.get(n)!, admin)}`; return { spaces, links, people: Object.fromEntries(ids) };
  }
}
