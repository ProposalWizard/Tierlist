/** The address book as a live object: one for the whole hub. */
import { DurableObject } from "cloudflare:workers";
import { Book, BOOK, type BookName, type Entry, type Me } from "./core/book";
import { one } from "./core/db";
import { HUB, oops, readArgs, z } from "./core/kit";
import { seal } from "./lib/secret";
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
  private book: Book;
  constructor(ctx: DurableObjectState, env: Env) { super(ctx, env); this.book = new Book(durableDb(ctx.storage), () => Date.now()); void ctx.blockConcurrencyWhile(async () => this.book.migrate()); }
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
  /** Anything a signed-in person asks the address book. */
  async ask(t: string, name: string, args: unknown): Promise<Reply<unknown>> {
    const me = this.book.me(t); if (!me) return { ok: false, code: "login", message: "You're signed out. Sign in again." }; let ids: string[] = [];
    const r = attempt(() => { if (!Object.hasOwn(BOOK, name)) throw oops("bad", `There is no action called "${name}".`); const d = BOOK[name as BookName] as unknown as { args: z.ZodType; run: (b: Book, m: Me, a: unknown) => unknown; changes?: (r: unknown, a: unknown) => string[] }, a = readArgs(d.args, args), v = this.book.db.tx(() => d.run(this.book, me, a)); ids = d.changes?.(v, a) ?? []; return v; });
    if (r.ok) { await this.tell(ids); if (name === "people.remove") { const a = args as { space: string; personId: string }; await spaceOf(this.env, a.space).drop(a.personId); } if (name === "space.create") await spaceOf(this.env, ids[0]!).wake(); } return r;
  }

  /* app keys: in, never out */
  async setApp(t: string, name: string, value: unknown): Promise<Reply<unknown>> {
    const me = this.book.me(t); return attempt(() => {
      if (!me?.person.admin) throw oops("no", "Only the person who runs the hub can change these."); if (!Object.hasOwn(APPS, name)) throw oops("bad", "That service isn't one the hub knows.");
      if (value === null) { this.book.db.run("DELETE FROM apps WHERE name=?", name); return { ok: true }; }
      const v = readArgs(APPS[name as AppKind] as z.ZodType, value) as Record<string, string>, id = v.clientId ?? v.appId ?? `ends in ${v.key!.slice(-4)}`; this.book.db.run("INSERT INTO apps (name,sealed,hint,by,at) VALUES (?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET sealed=excluded.sealed, hint=excluded.hint, by=excluded.by, at=excluded.at", name, seal(this.env.HUB_SECRET, `app/${name}`, v), id.length > 24 ? `${id.slice(0, 14)}…` : id, me.person.id, Date.now()); return { ok: true };
    });
  }
  async apps(): Promise<{ name: string; hint: string | null; at: number }[]> { return this.book.db.all("SELECT name,hint,at FROM apps WHERE name<>'push' ORDER BY name"); }
  async appSealed(name: string): Promise<string | null> { return one<{ sealed: string }>(this.book.db, "SELECT sealed FROM apps WHERE name=?", name)?.sealed ?? null; }

  async allSpaces() { return this.book.allSpaces(); }
  /** Phones of the people in a profile. */
  async phonesOf(spaceId: string): Promise<{ id: string; personId: string; endpoint: string }[]> { return this.book.db.all("SELECT f.id,f.personId,f.endpoint FROM phones f JOIN members m ON m.personId=f.personId WHERE m.spaceId=?", spaceId); }
  async phoneState(id: string, ok: boolean) { if (ok) this.book.db.run("UPDATE phones SET okAt=? WHERE id=?", Date.now(), id); else this.book.db.run("DELETE FROM phones WHERE id=?", id); }

  /** The deploy script's set-up: people, profiles and their private links. Safe to run again. */
  async setup(o: { admin: string; people: string[]; spaces: { name: string; colour?: string; people: { name: string; role: "owner" | "member" | "viewer"; canApprove: boolean }[] }[]; links?: string[] }) {
    const b = this.book, admin = b.addPerson(o.admin, true), ids = new Map(o.people.map((n) => [n, b.addPerson(n)])); ids.set(o.admin, admin); const spaces: Record<string, string> = {}, links: Record<string, string> = {};
    for (const s of o.spaces) { const was = one<{ id: string }>(b.db, "SELECT id FROM spaces WHERE lower(name)=lower(?) AND archivedAt IS NULL", s.name), id = was?.id ?? b.addSpace({ name: s.name, colour: s.colour, by: admin }); spaces[s.name] = id; for (const p of s.people) if (!one(b.db, "SELECT 1 FROM members WHERE spaceId=? AND personId=?", id, ids.get(p.name)!)) b.setMember(id, ids.get(p.name)!, p.role, p.canApprove); await this.tell([id]); await spaceOf(this.env, id).wake(); }
    for (const n of o.links ?? []) links[n] = `${this.env.SITE}/in/${b.inviteFor(ids.get(n)!, admin)}`; return { spaces, links, people: Object.fromEntries(ids) };
  }
}
