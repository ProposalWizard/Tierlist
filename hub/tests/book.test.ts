import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { BOOK, Book, type BookArgs, type BookName, type BookResult } from "../worker/core/book";
import type { Db } from "../worker/core/db";
import { readArgs } from "../worker/core/kit";
import { seal, ticket, readTicket, unseal, passwordHash, passwordRight } from "../worker/lib/secret";

let b: Book, now: number; const PW = "purple lemon train";
const memory = (): Db => { const d = new DatabaseSync(":memory:"); let deep = 0; return { all: (s, ...a) => d.prepare(s).all(...(a as never[])) as never, run: (s, ...a) => { d.prepare(s).run(...(a as never[])); }, tx: (fn) => { const n = `s${deep++}`; d.exec(`SAVEPOINT ${n}`); try { const r = fn(); d.exec(`RELEASE ${n}`); return r; } catch (e) { d.exec(`ROLLBACK TO ${n}; RELEASE ${n}`); throw e; } finally { deep--; } } }; };
const as = <N extends BookName>(t: string, name: N, args: BookArgs<N>): BookResult<N> => { const d = BOOK[name] as unknown as { args: never; run: (...x: unknown[]) => BookResult<N> }; return d.run(b, b.me(t), readArgs(d.args, args)); };
const join = (id: string, login: string) => b.acceptInvite(b.inviteFor(id, harry), { login, password: PW, device: "Mac" })!;
let harry: string, mikey: string, kib: string, own: string, H: string, M: string;
beforeEach(() => { now = Date.parse("2026-12-25T09:00:00Z"); b = new Book(memory(), () => now); b.migrate(); harry = b.addPerson("Harry", true); mikey = b.addPerson("Mikey"); kib = b.addSpace({ name: "Knowitball", by: harry }); own = b.addSpace({ name: "Harry", by: harry }); b.setMember(kib, mikey, "member", true); H = join(harry, "harry"); M = join(mikey, "mikey"); });

describe("signing in", () => {
  it("takes the right password and nothing else", () => {
    const t = b.signIn({ login: " Harry ", password: PW, from: "1.1.1.1", device: "Mac" }); expect(b.me(t)?.person.name).toBe("Harry"); expect(b.me("nonsense")).toBeNull();
    expect(() => b.signIn({ login: "harry", password: "wrong wrong wrong", from: "1.1.1.1", device: "Mac" })).toThrow("don't match"); expect(() => b.signIn({ login: "nobody", password: PW, from: "1.1.1.1", device: "Mac" })).toThrow("don't match");
  });
  it("slows down guessing, then lets the right person in later", () => {
    for (let i = 0; i < 8; i++) expect(() => b.signIn({ login: "harry", password: `guess number ${i}`, from: "6.6.6.6", device: "?" })).toThrow("don't match");
    expect(() => b.signIn({ login: "harry", password: PW, from: "6.6.6.6", device: "?" })).toThrow("Too many"); expect(b.signIn({ login: "harry", password: PW, from: "1.1.1.1", device: "Mac" })).toBeTruthy(); now += 16 * 60_000; expect(b.signIn({ login: "harry", password: PW, from: "6.6.6.6", device: "?" })).toBeTruthy();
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
