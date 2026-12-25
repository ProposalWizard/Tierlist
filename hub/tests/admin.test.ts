/** Accounts, lists, people and the hub's own settings: the rules behind the Accounts and Settings pages. */
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { BOOK, Book, type BookArgs, type BookName, type BookResult } from "../worker/core/book";
import type { Db } from "../worker/core/db";
import { readArgs } from "../worker/core/kit";
import { claude, harry as H, helper, mikey as M, viewer, world, type World } from "./world";

const DAY = 86_400_000;
describe("groups and accounts", () => {
  let w: World; beforeEach(() => { w = world(); });
  const add = (o: Partial<Parameters<typeof w.as<"account.add">>[2]> = {}) => w.as(H, "account.add", { platform: "youtube", name: "KnowItBall", ...o });
  const joined = (id: string, ext = "UC1") => w.hub("account.joined", { id, platform: "youtube", how: "own", externalId: ext, name: "KnowItBall", personId: H.personId, sealed: "sealed-login" });
  const list = (archived = false) => w.as(H, "accounts.list", archived ? { archived } : {});

  it("the first account makes the first group", () => { const a = add(); const l = list(); expect(l.groups.map((g) => g.name)).toEqual(["Main"]); expect(l.accounts[0]).toMatchObject({ id: a.id, state: "off", how: "own", groupId: l.groups[0]!.id }); });
  it("two groups or two accounts can't have the same name in the same place", () => {
    add(); expect(() => w.as(H, "group.save", { name: "main" })).toThrow("already a group called Main"); expect(() => add({ name: "knowitball" })).toThrow("already in Main");
    const g = w.as(H, "group.save", { name: "Roblox" }); expect(add({ groupId: g.id }).groupId).toBe(g.id); expect(() => w.as(H, "group.save", { id: g.id, name: "MAIN" })).toThrow("already a group"); expect(w.as(H, "group.save", { id: g.id, name: "roblox" }).name).toBe("roblox");
  });
  it("a group goes only when it is empty, and an account that comes back finds a home", () => {
    const main = add(), g = w.as(H, "group.save", { name: "Roblox" }), a = add({ groupId: g.id, name: "Blades" }); joined(a.id);
    expect(() => w.as(H, "group.remove", { id: g.id })).toThrow("Move or take out"); w.as(H, "account.archive", { id: a.id }); w.as(H, "group.remove", { id: g.id }); expect(list(true).accounts.map((x) => x.name)).toEqual(["Blades"]);
    w.as(H, "account.archive", { id: a.id, on: false }); expect(list().accounts.find((x) => x.id === a.id)).toMatchObject({ groupId: main.groupId, state: "off" });
    w.as(H, "account.archive", { id: a.id }); w.db.run("UPDATE accounts SET groupId='gone' WHERE id=?", a.id); joined(a.id); expect(list().accounts.find((x) => x.id === a.id)).toMatchObject({ groupId: main.groupId, state: "ok" });
  });
  it("by hand and back again never says connected when it isn't", () => {
    const a = add(); expect(w.as(H, "account.update", { id: a.id, byHand: true })).toMatchObject({ how: "hand", state: "ok" }); expect(w.as(H, "account.update", { id: a.id, byHand: false })).toMatchObject({ how: "own", state: "off" });
    joined(a.id); w.as(H, "account.update", { id: a.id, byHand: true }); expect(w.as(H, "account.update", { id: a.id, byHand: false }).state).toBe("ok"); expect(w.jobs().some((j) => j.id === `account.sync:${a.id}`)).toBe(true);
    w.hub("account.lost", { id: a.id, why: "The sign-in ran out." }); w.as(H, "account.update", { id: a.id, byHand: true }); expect(w.as(H, "account.update", { id: a.id, byHand: false })).toMatchObject({ state: "lost", stateNote: "The sign-in ran out." });
    w.as(H, "account.archive", { id: a.id }); w.as(H, "account.archive", { id: a.id, on: false }); w.as(H, "account.update", { id: a.id, byHand: true }); expect(w.as(H, "account.update", { id: a.id, byHand: false }).state).not.toBe("ok");
  });
  it("keeps times tidy and in order", () => { const a = add(); expect(w.as(H, "account.update", { id: a.id, times: ["18:00", "12:30", "18:00"] }).times).toEqual(["12:30", "18:00"]); expect(() => w.as(H, "account.update", { id: a.id, times: ["25:00"] })).toThrow("18:00"); });
  it("two people change one account at once: only what is named changes", () => {
    const a = add(), up = (who: typeof H, set: object) => w.as(who, "account.update", { id: a.id, ...set } as never);
    up(H, { target: { short: 5 } }); up(helper, { target: { long: 1 } }); expect(up(H, { target: { short: 4 } }).target).toEqual({ short: 4, long: 1 }); expect(up(H, { target: { short: 0 } }).target).toEqual({ long: 1 }); expect(up(H, { target: { long: 0 } }).target).toBeNull();
    up(H, { words: { footer: "Follow for more" } }); expect(up(helper, { words: { hashtags: ["football"] } }).words).toEqual({ footer: "Follow for more", hashtags: ["football"] }); expect(up(H, { words: { footer: "" } }).words).toEqual({ hashtags: ["football"] }); expect(up(H, { words: { hashtags: [] } }).words).toBeNull();
    up(H, { addTime: "18:00" }); up(helper, { addTime: "12:30" }); expect(up(H, { addTime: "18:00" }).times).toEqual(["12:30", "18:00"]); expect(up(H, { dropTime: "18:00" }).times).toEqual(["12:30"]); expect(up(helper, { dropTime: "12:30" }).times).toBeNull();
    for (let i = 0; i < 12; i++) up(H, { addTime: `${String(i + 8).padStart(2, "0")}:00` }); expect(() => up(H, { addTime: "21:00" })).toThrow("12 times already"); expect(up(H, { times: null }).times).toBeNull();
  });
  it("a login is never in any answer", () => { const a = add(); joined(a.id); expect(JSON.stringify([list(), w.as(H, "today", {}), w.as(H, "basics", {}), w.as(H, "events.list", {})])).not.toContain("sealed-login"); });
  it("a viewer and a chat change nothing here, a member can't put an account away", () => {
    const a = add(); for (const who of [viewer, claude]) { expect(() => w.as(who, "account.add", { platform: "x", name: "X" })).toThrow(); expect(() => w.as(who, "group.save", { name: "X" })).toThrow(); expect(() => w.as(who, "account.update", { id: a.id, name: "X" })).toThrow(); }
    expect(w.as(viewer, "accounts.list", {}).accounts).toHaveLength(1); expect(() => w.as(helper, "account.archive", { id: a.id })).toThrow("Only someone who runs"); expect(w.as(helper, "account.update", { id: a.id, name: "Mine" }).name).toBe("Mine");
  });
});

describe("lists", () => {
  let w: World; beforeEach(() => { w = world(); });
  it("a new name for a hook changes the videos, the examples and the saved views", () => {
    const v = w.as(H, "video.create", { title: "A", hook: "Question" }), s = w.as(H, "swipe.save", { url: "https://example.com/a", title: "x", hook: "Question" }) as { id: string }, q = w.as(H, "view.save", { name: "Quizzes", screen: "plan", data: { hook: "Question", stage: "making" } });
    const all = w.as(H, "choice.rename", { list: "hook", from: "Question", to: "Ask them something" }); expect(all.hook).toContain("Ask them something"); expect(all.hook).not.toContain("Question");
    expect(w.as(H, "video.get", { id: v.id }).video.hook).toBe("Ask them something"); expect(w.db.all<{ hook: string }>("SELECT hook FROM swipes WHERE id=?", s.id)[0]!.hook).toBe("Ask them something"); expect(w.as(H, "basics", {}).views.find((x) => x.id === q.id)!.data).toEqual({ hook: "Ask them something", stage: "making" });
    expect(() => w.as(H, "choice.rename", { list: "hook", from: "Question", to: "Else" })).toThrow("isn't on the list any more");
  });
  it("the same word in other capitals is the same word", () => {
    expect(w.as(H, "choice.add", { list: "hook", value: "story" }).hook.filter((x) => x.toLowerCase() === "story")).toEqual(["Story"]);
    const v = w.as(H, "video.create", { title: "A", hook: "Number" }); w.as(H, "choice.rename", { list: "hook", from: "Number", to: "STORY" }); expect(w.as(H, "video.get", { id: v.id }).video.hook).toBe("Story"); expect(w.as(H, "choice.rename", { list: "hook", from: "Story", to: "STORY" }).hook).toContain("STORY");
  });
  it("goes from A to Z, until someone sets an order, and a new word goes last", () => {
    for (const s of ["Quizzes", "Born as", "Lists"]) w.as(H, "choice.add", { list: "series", value: s }); expect(w.as(H, "basics", {}).choices.series).toEqual(["Born as", "Lists", "Quizzes"]);
    expect(w.as(H, "choice.order", { list: "series", values: ["Quizzes", "Born as", "Lists"] }).series).toEqual(["Quizzes", "Born as", "Lists"]); expect(w.as(claude, "choice.add", { list: "series", value: "Aces" }).series).toEqual(["Quizzes", "Born as", "Lists", "Aces"]);
    w.as(H, "choice.rename", { list: "series", from: "Born as", to: "What if" }); expect(w.as(H, "choices.list", {}).series).toMatchObject({ own: true, rows: [{ value: "Quizzes" }, { value: "What if" }, { value: "Lists" }, { value: "Aces" }] });
    expect(w.as(H, "choice.order", { list: "series", values: null }).series).toEqual(["Aces", "Lists", "Quizzes", "What if"]); expect(w.as(H, "choices.list", {}).series.own).toBe(false); expect(w.as(H, "choices.list", {}).hook.own).toBe(false);
  });
  it("counts who uses a word, and keeps one that is used", () => {
    const v = w.as(H, "video.create", { title: "A", hook: "Story" }); expect(w.as(viewer, "choices.list", {}).hook.rows.find((r) => r.value === "Story")).toEqual({ value: "Story", videos: 1, examples: 0 }); expect(() => w.as(H, "choice.remove", { list: "hook", value: "Story" })).toThrow('1 video uses "Story"');
    w.as(H, "swipe.save", { url: "https://example.com/b", title: "x", hook: "Story" }); expect(() => w.as(H, "choice.remove", { list: "hook", value: "Story" })).toThrow('1 video and 1 example use "Story"'); w.as(H, "video.update", { id: v.id, hook: null }); expect(() => w.as(H, "choice.remove", { list: "hook", value: "Story" })).toThrow('1 example uses "Story"');
    expect(w.as(H, "choice.remove", { list: "hook", value: "Versus" }).hook).not.toContain("Versus"); expect(() => w.as(claude, "choice.remove", { list: "hook", value: "Number" })).toThrow("Only a person"); expect(() => w.as(viewer, "choice.add", { list: "hook", value: "x" })).toThrow("You can look");
  });
});

describe("your own rules in a rulebook", () => {
  const ID = "youtube/short", own = (w: World) => w.as(H, "basics", {}).rules[ID];
  it("two people can change the same book at the same moment, and both changes stay", () => {
    const w = world(); w.as(H, "rule.change", { id: ID, add: "Name the player first" }); w.as(M, "rule.change", { id: ID, add: "No music under the hook" }); w.as(M, "rule.change", { id: ID, off: "Three hashtags" }); w.as(H, "rule.change", { id: ID, cadence: "5 a week" }); w.as(H, "rule.change", { id: ID, times: ["18:00", "Friday 16:00"] });
    expect(own(w)).toEqual({ notes: ["Name the player first", "No music under the hook"], off: ["Three hashtags"], cadence: "5 a week", times: ["18:00", "Friday 16:00"] });
    expect(() => w.as(H, "rule.change", { id: ID, add: "name the PLAYER first" })).toThrow("there already");
  });
  it("is gone when nothing of it is left", () => { const w = world(); w.as(H, "rule.change", { id: ID, add: "One", off: "Two", cadence: "Daily", times: ["18:00"] }); w.as(H, "rule.change", { id: ID, take: "One" }); w.as(H, "rule.change", { id: ID, on: "Two" }); w.as(H, "rule.change", { id: ID, cadence: null, times: null }); expect(own(w)).toBeUndefined(); expect(w.db.all("SELECT * FROM rules")).toEqual([]); });
  it("someone who only looks changes nothing", () => { const w = world(); expect(() => w.as(viewer, "rule.change", { id: ID, add: "x" })).toThrow("You can look and leave notes here"); });
  it("stops at forty", () => { const w = world(); for (let i = 0; i < 40; i++) w.as(H, "rule.change", { id: ID, add: `Rule ${i}` }); expect(() => w.as(H, "rule.change", { id: ID, add: "One more" })).toThrow("Forty rules"); });
});

describe("messages out", () => {
  it("only someone who runs the profile sees them, and never the whole address", () => {
    const w = world(), secret = "https://hooks.example.com/services/T0/B0/very-secret"; const { id } = w.as(M, "hook.save", { name: "Slack", url: secret, kinds: ["post_failed", "account_lost"], format: "slack" });
    expect(w.as(H, "hooks.list", {})).toEqual([{ id, name: "Slack", url: "hooks.example.com", kinds: ["post_failed", "account_lost"], format: "slack", isOn: true, lastAt: null, lastState: null }]); for (const who of [helper, viewer, claude]) expect(() => w.as(who, "hooks.list", {})).toThrow();
    w.as(M, "hook.save", { id, name: "Team", kinds: ["hit"], format: "slack", isOn: false }); expect(w.db.all<{ url: string }>("SELECT url FROM hooks")[0]!.url).toBe(secret); expect(() => w.as(M, "hook.save", { name: "x", url: "http://example.com", kinds: ["hit"] })).toThrow("https://"); expect(() => w.as(M, "hook.save", { name: "x", url: secret, kinds: [] })).toThrow();
    const a = w.as(H, "account.add", { platform: "youtube", name: "Y" }); w.hub("account.lost", { id: a.id, why: "x" }); expect(w.jobs().filter((j) => j.kind === "hook.send")).toHaveLength(0); w.as(M, "hook.test", { id }); expect(w.jobs().some((j) => j.id === `hook.send:${id}:0`)).toBe(true);
  });
});

/* ------------------------------------------------ the address book */
const PW = "purple lemon train";
const memory = (): Db => { const d = new DatabaseSync(":memory:"); let deep = 0; return { all: (s, ...a) => d.prepare(s).all(...(a as never[])) as never, each: (s, row, ...a) => { for (const r of d.prepare(s).iterate(...(a as never[]))) row(r as never); }, run: (s, ...a) => { d.prepare(s).run(...(a as never[])); }, tx: (fn) => { const n = `s${deep++}`; d.exec(`SAVEPOINT ${n}`); try { const r = fn(); d.exec(`RELEASE ${n}`); return r; } catch (e) { d.exec(`ROLLBACK TO ${n}; RELEASE ${n}`); throw e; } finally { deep--; } } }; };
describe("people and profiles", () => {
  let b: Book, now: number, kib: string, own: string, ids: Record<string, string>, T: Record<string, string>;
  /** The same steps the live address book takes: count first, then all or nothing. */
  const as = <N extends BookName>(t: string, name: N, args: BookArgs<N>): BookResult<N> => { const d = BOOK[name] as unknown as { args: never; run: (...x: unknown[]) => BookResult<N>; first?: (...x: unknown[]) => void }, me = b.me(t), a = readArgs(d.args, args); d.first?.(b, me, a); return b.db.tx(() => d.run(b, me, a)); };
  beforeEach(() => {
    now = Date.parse("2026-12-25T09:00:00Z"); b = new Book(memory(), () => now); b.migrate(); ids = { Harry: b.addPerson("Harry", true), Mikey: b.addPerson("Mikey"), Leo: b.addPerson("Leo"), Vee: b.addPerson("Vee") }; kib = b.addSpace({ name: "Knowitball", by: ids.Harry! }); own = b.addSpace({ name: "Harry", by: ids.Harry! });
    b.setMember(kib, ids.Mikey!, "owner", true); b.setMember(kib, ids.Leo!, "member", true); b.setMember(kib, ids.Vee!, "viewer", false); T = {}; for (const n of Object.keys(ids)) T[n] = b.acceptInvite(b.inviteFor(ids[n]!, ids.Harry!), { login: n.toLowerCase(), password: PW, device: "Mac" })!;
  });

  it("opening an invite you don't need changes nothing, and it still works for the right person", () => {
    const { token } = as(T.Harry!, "people.invite", { space: own, name: "Sam", role: "viewer" }); expect(b.lookInvite(token, T.Harry!)).toMatchObject({ signedInAs: "Harry", alreadyIn: true, name: "Sam", handle: "harry" }); expect(() => b.acceptInvite(token, { asMe: T.Harry, device: "x" })).toThrow("already in Harry");
    expect(b.me(T.Harry!)!.spaces.find((s) => s.id === own)!.role).toBe("owner"); const S = b.acceptInvite(token, { login: "sam", password: PW, device: "x" })!; expect(b.me(S)!.spaces.map((s) => s.role)).toEqual(["viewer"]); expect(b.lookInvite(as(T.Harry!, "people.invite", { space: own, name: "Mikey" }).token, T.Mikey!)).toMatchObject({ signedInAs: "Mikey", alreadyIn: false });
  });
  it("the last one who runs a profile stays the one who runs it, whichever way it is tried", () => {
    expect(() => as(T.Harry!, "people.add", { space: own, personId: ids.Harry!, role: "viewer" })).toThrow("already here"); expect(() => as(T.Harry!, "people.set", { space: own, personId: ids.Harry!, role: "member", canApprove: true })).toThrow("Someone has to run"); expect(() => as(T.Harry!, "people.remove", { space: own, personId: ids.Harry! })).toThrow("Someone has to run");
    as(T.Harry!, "people.remove", { space: kib, personId: ids.Mikey! }); expect(() => as(T.Harry!, "people.remove", { space: kib, personId: ids.Harry! })).toThrow("Someone has to run"); as(T.Leo!, "people.remove", { space: kib, personId: ids.Leo! }); expect(b.me(T.Leo!)!.spaces).toEqual([]);
  });
  it("two people change what someone may do at once: only what is named changes", () => {
    const leo = () => { const p = as(T.Harry!, "people.list", { space: kib }).people.find((x) => x.name === "Leo")!; return [p.role, p.canApprove]; }, set = (who: string, to: { role?: "owner" | "member" | "viewer"; canApprove?: boolean }) => as(T[who]!, "people.set", { space: kib, personId: ids.Leo!, ...to });
    // Harry takes the yes away. Mikey's page still shows it, and Mikey makes him run the profile.
    set("Harry", { canApprove: false }); set("Mikey", { role: "owner" }); expect(leo()).toEqual(["owner", false]); set("Mikey", { canApprove: true }); expect(leo()).toEqual(["owner", true]);
    // Someone who only looks has no yes, and the old one doesn't come back by itself.
    set("Harry", { role: "viewer" }); expect(leo()).toEqual(["viewer", false]); set("Harry", { canApprove: true }); expect(leo()).toEqual(["viewer", false]); set("Harry", { role: "member" }); expect(leo()).toEqual(["member", false]);
    expect(() => as(T.Harry!, "people.set", { space: own, personId: ids.Leo!, canApprove: true })).toThrow("isn't here any more"); expect(() => as(T.Harry!, "people.set", { space: own, personId: ids.Harry!, role: "viewer" })).toThrow("Someone has to run");
  });
  it("only someone who runs it sees sign-in names and open invites", () => {
    as(T.Mikey!, "people.invite", { space: kib, name: "Sam", canApprove: true }); const o = as(T.Mikey!, "people.list", { space: kib }), m = as(T.Leo!, "people.list", { space: kib }); expect(o.people.map((p) => p.login)).toEqual(["harry", "leo", "mikey", "vee"]); expect(o.invites).toMatchObject([{ name: "Sam", canApprove: true }]); expect(m.people.map((p) => p.login)).toEqual([null, "leo", null, null]); expect(m.invites).toEqual([]);
    // Who may be given a new link: never the person who runs the hub, unless it is them asking.
    expect(Object.fromEntries(o.people.map((p) => [p.name, p.mayLink]))).toEqual({ Harry: false, Leo: true, Mikey: false, Vee: true }); expect(m.people.some((p) => p.mayLink)).toBe(false); expect(as(T.Harry!, "people.list", { space: kib }).people.filter((p) => p.mayLink).map((p) => p.name)).toEqual(["Leo", "Mikey", "Vee"]);
    b.setMember(own, ids.Leo!, "member", false); expect(as(T.Mikey!, "people.list", { space: kib }).people.find((p) => p.name === "Leo")!.mayLink).toBe(false); expect(() => as(T.Mikey!, "people.newLink", { space: kib, personId: ids.Leo! })).toThrow("a profile you don't run");
  });
  it("counts wrong old passwords, and forgets them after the wait", () => {
    for (let i = 0; i < 8; i++) expect(() => as(T.Leo!, "me.password", { old: `guess ${i}`, next: "green river stone" })).toThrow("isn't right"); expect(() => as(T.Leo!, "me.password", { old: PW, next: "green river stone" })).toThrow("Too many"); now += 16 * 60_000; expect(as(T.Leo!, "me.password", { old: PW, next: "green river stone" })).toEqual({ ok: true });
  });
  it("signs out every other device", () => { const phone = b.signIn({ login: "leo", password: PW, from: "1", device: "iPhone, Safari" }); expect(as(T.Leo!, "me.devices", {}).map((d) => [d.device, d.here])).toContainEqual(["iPhone, Safari", false]); as(T.Leo!, "me.signOutOthers", {}); expect(b.me(phone)).toBeNull(); expect(b.me(T.Leo!)).toBeTruthy(); expect(b.me(T.Mikey!)).toBeTruthy(); });
  it("says which app keys are in place, by name only", () => { b.db.run("INSERT INTO apps (name,sealed,hint,by,at) VALUES ('google','SEALED','1234567890','x',1), ('push','P',NULL,'x',1)"); const a = as(T.Vee!, "hub.about", {}); expect(a).toEqual({ apps: ["google"], admins: ["Harry"] }); });
  it("puts a profile away and brings it back with everyone in it", () => {
    expect(() => as(T.Mikey!, "space.archive", { id: kib, name: "Knowitball" })).toThrow("Only the person who runs the hub"); expect(() => as(T.Harry!, "space.archive", { id: kib, name: "Knowit" })).toThrow('Type "Knowitball"'); const { key } = as(T.Mikey!, "keys.create", { space: kib, label: "x", kind: "claude" }), { token } = as(T.Harry!, "people.invite", { space: kib, name: "Sam" });
    as(T.Harry!, "space.archive", { id: kib, name: "knowitball" }); expect(b.me(T.Leo!)!.spaces).toEqual([]); expect(b.enterKey(key)).toBeNull(); expect(() => b.lookInvite(token, null)).toThrow("Ask for a new one"); expect(as(T.Harry!, "space.closed", {}).map((s) => s.name)).toEqual(["Knowitball"]); expect(as(T.Mikey!, "space.closed", {})).toEqual([]); const rest = b.me(T.Harry!)!.spaces; expect(rest.length).toBe(1); expect(() => as(T.Harry!, "space.archive", { id: rest[0]!.id, name: rest[0]!.name })).toThrow("the only profile you have");
    expect(() => as(T.Mikey!, "space.open", { id: kib })).toThrow("Only the person who runs the hub"); as(T.Harry!, "space.open", { id: kib }); expect(b.me(T.Leo!)!.spaces.map((s) => s.name)).toEqual(["Knowitball"]); expect(b.enterKey(key)).toBeTruthy(); expect(b.lookInvite(token, null).name).toBe("Sam");
  });
  it("a key is shown once and is in no other answer", () => {
    const { key } = as(T.Harry!, "keys.create", { space: kib, label: "Grok in Slack", kind: "bot", job: "social", mayApprove: true }); const all = JSON.stringify([as(T.Harry!, "keys.list", { space: kib }), as(T.Mikey!, "keys.list", { space: kib }), as(T.Harry!, "people.list", { space: kib }), as(T.Harry!, "hub.about", {}), b.db.all("SELECT * FROM keys")]); expect(all).toContain("Grok in Slack"); expect(all).not.toContain(key); expect(all).not.toContain(key.slice(4, 24));
    expect(as(T.Leo!, "keys.list", { space: kib })).toEqual([]); expect(() => as(T.Vee!, "keys.create", { space: kib, label: "x", kind: "bot" })).toThrow("You can look here"); now += DAY; expect(b.enterKey(key)?.actor.canApprove).toBe(true); expect(as(T.Harry!, "keys.list", { space: kib })[0]).toMatchObject({ job: "social", person: "Harry", usedAt: now });
  });
});
