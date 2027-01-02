import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { BOOK, Book, placeOf, type BookArgs, type BookName, type BookResult } from "../worker/core/book";
import type { Db } from "../worker/core/db";
import { readArgs } from "../worker/core/kit";
import { seal, ticket, readTicket, unseal, passwordHash, passwordRight } from "../worker/lib/secret";

let b: Book, now: number; const PW = "purple lemon train";
const memory = (): Db => { const d = new DatabaseSync(":memory:"); let deep = 0; return { all: (s, ...a) => d.prepare(s).all(...(a as never[])) as never, each: (s, row, ...a) => { for (const r of d.prepare(s).iterate(...(a as never[]))) row(r as never); }, run: (s, ...a) => { d.prepare(s).run(...(a as never[])); }, tx: (fn) => { const n = `s${deep++}`; d.exec(`SAVEPOINT ${n}`); try { const r = fn(); d.exec(`RELEASE ${n}`); return r; } catch (e) { d.exec(`ROLLBACK TO ${n}; RELEASE ${n}`); throw e; } finally { deep--; } } }; };
const as = <N extends BookName>(t: string, name: N, args: BookArgs<N>): BookResult<N> => { const d = BOOK[name] as unknown as { args: never; run: (...x: unknown[]) => BookResult<N> }; return d.run(b, b.me(t), readArgs(d.args, args)); };
const join = (id: string, login: string) => b.acceptInvite(b.inviteFor(id, harry), { login, password: PW, device: "Mac" })!;
let harry: string, mikey: string, kib: string, own: string, H: string, M: string;
beforeEach(() => { now = Date.parse("2026-12-25T09:00:00Z"); b = new Book(memory(), () => now); b.migrate(); harry = b.addPerson("Harry", true); mikey = b.addPerson("Mikey"); kib = b.addSpace({ name: "Knowitball", by: harry }); own = b.addSpace({ name: "Harry", by: harry }); b.setMember(kib, mikey, "member", true); H = join(harry, "harry"); M = join(mikey, "mikey"); });

describe("a new profile and the apps already connected", () => {
  it("reaches an app that was let into everything, and no other", () => {
    const put = (id: string, spaces: string[]) => b.db.run("INSERT INTO chats (id,personId,clientId,client,via,spaces,job,mayApprove,at,endsAt) VALUES (?,?,?,?,?,?,?,?,?,?)", id, harry, "x", "Claude", "claude", JSON.stringify(spaces), "helper", 0, now, now + 86_400_000);
    put("c_all", [kib, own]); put("c_one", [kib]);
    const s = as(H, "space.create", { name: "Knowitball Gaming" });
    const of = (id: string) => JSON.parse(b.db.all<{ spaces: string }>("SELECT spaces FROM chats WHERE id=?", id)[0]!.spaces) as string[];
    expect(of("c_all")).toEqual([kib, own, s.id]); expect(of("c_one")).toEqual([kib]);
  });
});

describe("signing in", () => {
  it("takes the right password and nothing else", () => {
    const t = b.signIn({ login: " Harry ", password: PW, from: "1.1.1.1", device: "Mac" }); expect(b.me(t)?.person.name).toBe("Harry"); expect(b.me("nonsense")).toBeNull();
    expect(() => b.signIn({ login: "harry", password: "wrong wrong wrong", from: "1.1.1.1", device: "Mac" })).toThrow("don't match"); expect(() => b.signIn({ login: "nobody", password: PW, from: "1.1.1.1", device: "Mac" })).toThrow("don't match");
  });
  it("slows down guessing, then lets the right person in later", () => {
    for (let i = 0; i < 8; i++) expect(() => b.signIn({ login: "harry", password: `guess number ${i}`, from: "6.6.6.6", device: "?" })).toThrow("don't match");
    expect(() => b.signIn({ login: "harry", password: PW, from: "6.6.6.6", device: "?" })).toThrow("Too many"); expect(b.signIn({ login: "harry", password: PW, from: "1.1.1.1", device: "Mac" })).toBeTruthy(); now += 16 * 60_000; expect(b.signIn({ login: "harry", password: PW, from: "6.6.6.6", device: "?" })).toBeTruthy();
  });
  it("a stranger guessing from many places can't shut a person out of their own home, nor wear the hub out", () => {
    const wrong = (login: string, from: string) => { try { b.signIn({ login, password: "wrong wrong wrong", from, device: "?" }); } catch (e) { return (e as Error).message; } }, right = (from: string) => b.signIn({ login: "mikey", password: PW, from, device: "Mac" });
    /** Every guess costs real work, so the count starts just under its limit. */ const almost = (key: string, n: number) => b.db.run("INSERT OR REPLACE INTO tries (key,n,first) VALUES (?,?,?)", key, n, now);
    right("9.9.9.9"); almost("in:mikey", 39); wrong("mikey", "10.0.0.1"); expect(() => right("8.8.8.8")).toThrow("Too many"); expect(right("9.9.9.9")).toBeTruthy();
    // Made-up names from ever more places: after 100 a stranger's guess isn't even worked out any more, and nothing more is written down. The home still opens.
    almost("in", 99); expect(wrong("name1", "10.1.0.1")).toMatch("don't match"); const rows = () => b.db.all("SELECT 1 FROM tries").length, was = rows(); expect(wrong("name2", "10.1.0.2")).toMatch("Too many"); expect(() => right("8.8.8.8")).toThrow("Too many"); expect(rows()).toBe(was); expect(right("9.9.9.9")).toBeTruthy();
    now += 76 * 60_000; expect(right("8.8.8.8")).toBeTruthy(); expect(b.db.all<{ key: string }>("SELECT key FROM tries ORDER BY key").map((r) => r.key)).toEqual(["known:mikey:8.8.8.8", "known:mikey:9.9.9.9"]);
  });
  it("the first sign-in, through a private link, is a place it knows from then on", () => { const { token } = as(H, "people.invite", { space: kib, name: "Sam" }); b.acceptInvite(token, { login: "sam", password: PW, device: "x", from: "7.7.7.7" }); b.db.run("INSERT INTO tries (key,n,first,until) VALUES ('in:sam',40,?,?)", now, now + 900_000); expect(() => b.signIn({ login: "sam", password: PW, from: "8.8.8.8", device: "Mac" })).toThrow("Too many"); expect(b.signIn({ login: "sam", password: PW, from: "7.7.7.7", device: "Mac" })).toBeTruthy(); });
  it("counts one IPv6 home as one place, and never keeps an endless name", () => {
    expect(["2001:db8::1", "2001:0DB8:0:0:1:2:3:4", "2001:db8:0:0:ffff::9"].map(placeOf)).toEqual(Array(3).fill("2001:db8:0:0")); expect(placeOf("2001:db8:0:1::1")).not.toBe(placeOf("2001:db8::1")); expect(["1.2.3.4", "::ffff:1.2.3.4", "here"].map(placeOf)).toEqual(["1.2.3.4", "::ffff:1.2.3.4", "here"]);
    const go = (n: number, login = "harry") => () => b.signIn({ login, password: "wrong wrong wrong", from: `2001:db8::${n.toString(16)}`, device: "?" }); for (let i = 1; i <= 8; i++) expect(go(i)).toThrow("don't match"); expect(go(9)).toThrow("Too many");
    expect(go(10, "x".repeat(1_000_000))).toThrow("don't match"); expect(Math.max(...b.db.all<{ n: number }>("SELECT length(key) n FROM tries").map((r) => r.n))).toBeLessThan(80);
  });
  it("ends after half a year without a visit, and at once when signed out", () => { b.signOut(M); expect(b.me(M)).toBeNull(); now += 170 * 86_400_000; expect(b.me(H)).toBeTruthy(); now += 170 * 86_400_000; expect(b.me(H)).toBeTruthy(); now += 181 * 86_400_000; expect(b.me(H)).toBeNull(); });
  it("a new password signs out every other device", () => {
    const other = b.signIn({ login: "harry", password: PW, from: "1", device: "iPhone" }); expect(() => as(H, "me.password", { old: "not it at all", next: "green river stone" })).toThrow("isn't right"); expect(() => as(H, "me.password", { old: PW, next: "short" })).toThrow(/at least 10/);
    as(H, "me.password", { old: PW, next: "green river stone" }); expect(b.me(other)).toBeNull(); expect(b.me(H)).toBeTruthy(); expect(b.signIn({ login: "harry", password: "green river stone", from: "1", device: "Mac" })).toBeTruthy();
  });
});
describe("invites", () => {
  it("work once, for the right profile, and run out", () => {
    const { token } = as(H, "people.invite", { space: kib, name: "Sam", role: "viewer" }); expect(b.lookInvite(token, null)).toMatchObject({ name: "Sam", space: "Knowitball", by: "Harry" });
    expect(() => b.acceptInvite(token, { login: "sam", password: "short", device: "x" })).toThrow("at least 10"); expect(() => b.acceptInvite(token, { login: "harry", password: PW, device: "x" })).toThrow("already uses"); expect(() => b.acceptInvite(token, { login: "sam", password: "password12345", device: "x" })).toThrow("easy to guess");
    const S = b.acceptInvite(token, { login: "sam", password: PW, device: "x" })!; expect(b.me(S)?.spaces.map((s) => [s.name, s.role])).toEqual([["Knowitball", "viewer"]]); expect(() => b.acceptInvite(token, { login: "sam2", password: PW, device: "x" })).toThrow("used");
    const late = as(H, "people.invite", { space: kib, name: "Late" }).token; now += 15 * 86_400_000; expect(() => b.lookInvite(late, null)).toThrow("run out");
  });
  it("someone who is taken out, or no longer runs the profile, can't come back with a link they made before", () => {
    const leo = b.addPerson("Leo"), L = join(leo, "leo"), run = () => b.setMember(kib, mikey, "owner", true); b.setMember(kib, leo, "member", false);
    const links = () => { run(); return { invite: as(M, "people.invite", { space: kib, name: "A friend", role: "owner" }).token, reset: as(M, "people.newLink", { space: kib, personId: leo }).token }; };
    for (const out of [() => as(H, "people.remove", { space: kib, personId: mikey }), () => as(H, "people.set", { space: kib, personId: mikey, role: "member", canApprove: true })]) {
      const { invite, reset } = links(), mine = as(H, "people.invite", { space: kib, name: "Sam" }).token; expect(b.lookInvite(invite, null).space).toBe("Knowitball"); expect(b.lookInvite(reset, null).name).toBe("Leo"); out();
      for (const t of [invite, reset]) { expect(() => b.lookInvite(t, null)).toThrow("used or has run out"); expect(() => b.acceptInvite(t, { name: "Back again", login: "back", password: PW, device: "x" })).toThrow("used or has run out"); }
      expect(b.lookInvite(mine, null).name).toBe("Sam"); expect(as(H, "people.list", { space: kib }).invites.map((i) => i.name)).not.toContain("A friend");
    }
    // Still running it: a link stays good.
    const { invite } = links(); as(H, "people.set", { space: kib, personId: mikey, role: "owner", canApprove: false }); expect(b.lookInvite(invite, null).name).toBe("A friend"); expect(b.me(L)?.person.name).toBe("Leo");
  });
  it("someone already signed in just joins", () => { const { token } = as(H, "people.invite", { space: own, name: "Mikey" }); expect(b.lookInvite(token, M).signedInAs).toBe("Mikey"); expect(b.acceptInvite(token, { asMe: M, device: "x" })).toBeNull(); expect(b.me(M)!.spaces).toHaveLength(2); });
  it("a new private link resets a password and signs the person out everywhere", () => { as(H, "people.set", { space: kib, personId: mikey, role: "owner", canApprove: true }); const { token } = as(H, "people.newLink", { space: kib, personId: mikey }); expect(b.lookInvite(token, null).reset).toBe(true); b.acceptInvite(token, { login: "mikey", password: "orange window five", device: "x" }); expect(b.me(M)).toBeNull(); });
  it("nobody can reset the person who runs the hub", () => { as(H, "people.set", { space: kib, personId: mikey, role: "owner", canApprove: true }); expect(() => as(M, "people.newLink", { space: kib, personId: harry })).toThrow("Only the person who runs the hub"); });
});
describe("who may do what", () => {
  it("a profile is closed to everyone outside it", () => { expect(() => b.enter(M, own)).toThrow("not in that profile"); expect(b.enter(M, "knowitball")?.actor).toMatchObject({ name: "Mikey", role: "member", canApprove: true, via: "site" }); expect(() => as(M, "people.list", { space: own })).toThrow("not in that profile"); });
  it("only someone who runs a profile changes its people", () => { expect(() => as(M, "people.invite", { space: kib, name: "X" })).toThrow("Only someone who runs"); expect(() => as(M, "people.set", { space: kib, personId: mikey, role: "owner", canApprove: true })).toThrow("Only someone who runs"); expect(() => as(M, "space.create", { name: "Mine" })).toThrow("Only the person who runs the hub"); });
  it("a profile always has someone running it", () => { expect(() => as(H, "people.set", { space: kib, personId: harry, role: "member", canApprove: true })).toThrow("Someone has to run"); expect(() => as(H, "people.remove", { space: kib, personId: harry })).toThrow("Someone has to run"); });
  it("leaving switches off that person's keys", () => { const { key } = as(M, "keys.create", { space: kib, label: "Mikey's Claude", kind: "claude" }); expect(b.enterKey(key)?.actor.name).toBe("Mikey"); as(H, "people.remove", { space: kib, personId: mikey }); expect(b.enterKey(key)).toBeNull(); });
});
describe("keys", () => {
  it("never do more than the person, and can't say yes unless told so", () => {
    const { key } = as(H, "keys.create", { space: kib, label: "Harry's Claude", kind: "claude" }); expect(b.enterKey(key)?.actor).toMatchObject({ role: "member", canApprove: false, via: "claude", label: "Harry's Claude" }); expect(b.enterKey(key)?.space.id).toBe(kib);
    const yes = as(H, "keys.create", { space: kib, label: "Trusted", kind: "bot", mayApprove: true }); expect(b.enterKey(yes.key)?.actor.canApprove).toBe(true); as(H, "people.set", { space: kib, personId: mikey, role: "member", canApprove: false }); expect(() => as(M, "keys.create", { space: kib, label: "x", kind: "bot", mayApprove: true })).toThrow("can't approve");
  });
  it("have a job, and only a job with posts can pass on a yes", () => {
    const mk = (job: "maker" | "social" | "button", mayApprove = false) => as(H, "keys.create", { space: kib, label: job, kind: "bot", job, mayApprove }); expect(b.enterKey(mk("maker").key)?.actor.only).toContain("doc.save"); expect(b.enterKey(mk("maker").key)?.actor.only).not.toContain("post.prepare"); expect(() => mk("maker", true)).toThrow("no posts to say yes to");
    expect(b.enterKey(mk("social", true).key)?.actor).toMatchObject({ canApprove: true }); expect(b.enterKey(mk("button").key)?.actor.only).toContain("look"); expect(as(H, "keys.list", { space: kib }).map((k) => k.job).sort()).toEqual(["maker", "maker", "scout", "social"]);
  });
  it("a browser button can only save to the swipe file", () => { const { key } = as(H, "keys.create", { space: kib, label: "Chrome", kind: "browser", mayApprove: true }); const a = b.enterKey(key)!.actor; expect(a.only).toContain("swipe.save"); expect(a.only).not.toContain("post.prepare"); expect(a.canApprove).toBe(false); });
  it("stop at once when switched off, and are not kept in readable form", () => { const { key } = as(M, "keys.create", { space: kib, label: "x", kind: "claude" }); expect(JSON.stringify(b.db.all("SELECT * FROM keys"))).not.toContain(key.slice(4)); const id = as(M, "keys.list", { space: kib })[0]!.id; expect(as(H, "keys.list", { space: kib })).toHaveLength(1); as(H, "keys.revoke", { id }); expect(b.enterKey(key)).toBeNull(); });
});
describe("sealing", () => {
  const S = "a long master secret for the tests";
  it("opens only in its own place", () => { const x = seal(S, "sp1/youtube/abc", { token: "t" }); expect(x).not.toContain("token"); expect(unseal(S, "sp1/youtube/abc", x)).toEqual({ token: "t" }); expect(() => unseal(S, "sp2/youtube/abc", x)).toThrow(); expect(() => unseal("another", "sp1/youtube/abc", x)).toThrow(); });
  it("tickets run out and can't be changed", () => { const t = ticket(S, "upload", { a: 1 }, 1000); expect(readTicket(S, "upload", t, 999)).toMatchObject({ a: 1 }); expect(readTicket(S, "upload", t, 1001)).toBeNull(); expect(readTicket(S, "connect", t, 999)).toBeNull(); expect(readTicket(S, "upload", t.slice(0, -2) + "xx", 999)).toBeNull(); });
  it("passwords are stored as something that can't be read back", () => { const h = passwordHash(PW); expect(h).not.toContain("purple"); expect(passwordRight(PW, h)).toBe(true); expect(passwordRight(PW + "x", h)).toBe(false); expect(passwordHash(PW)).not.toBe(h); });
});
