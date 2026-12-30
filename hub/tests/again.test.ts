/**
 * One video, a second time on one account: never without somebody who was asked. "Post it again" is about what was there, or on its way there, when they said
 * it. What turns up later nobody was asked about, so it stops the post, out loud. And what the hub can't know, it says. Played with the real clock on the
 * strict pretend platform. At the end: a hub from before it was written down what was asked about.
 */
import { afterEach, describe, expect, test } from "vitest";
import { FINE, HUB, MIN, SEC, seen, Site, world as stage, type World } from "./posting/site";
import { AFTER, LUCK, over, scene, type Scene } from "./posting/scene";
import { migrate, run, within, type ArgsOf, type RuleName } from "../worker/core/areas";
import type { Db, Val } from "../worker/core/db";
import { MIGRATIONS } from "../worker/core/schema";
import { MOST, outThere } from "../worker/core/views";
import type { Post } from "../shared/types";
import { harry, helper, memoryDb, mikey, START, world } from "./world";

const HOUR = 60 * MIN; let now: World | null = null; afterEach(() => { now?.end(); now = null; over(); });
/** How two posts of one video looked then: "post it again" was noted on both of them, and in what their yes was for. */
const OLD = `UPDATE posts SET repeatOk=1, again=NULL, approvedPrint=replace(approvedPrint,'"again":false','"again":true')`;
/** One video, and two posts of it for the same account. The second one was meant. `old`: both got their yes before the hub wrote down what was asked about. */
async function pair(old: boolean, o: { fate?: World["fate"]; both?: boolean } = {}) {
  const w = (now = stage(START, { fate: o.fate })), s = await new Site(w, "one", [harry, mikey, helper]).open(), insta = await s.join(harry, "instagram", "Insta"), tik = await s.join(harry, "tiktok", "Tik"); s.rows("DELETE FROM jobs WHERE kind='account.sync'");
  const v = await s.must(harry, "video.create", { kind: "short", title: "One" }); await s.upload(harry, v.id);
  const phone = async (accountId: string) => { w.judge.byHand(v.id, accountId); await s.must(mikey, "post.log", { accountId, videoId: v.id }); };
  const send = async (hours: number, on: string[], repeatOk?: true) => { const p = await s.must(harry, "post.send", { videoId: v.id, at: START + hours * HOUR, accounts: on.map((accountId) => ({ accountId })), repeatOk }); w.judge.says({ ...seen(p), again: !!repeatOk }); return p; };
  const one = await send(2, o.both ? [insta.id, tik.id] : [insta.id]), two = await send(4, [insta.id], true); if (old) s.rows(OLD);
  const get = (id: string) => s.must(harry, "post.get", { id }), on = async (id: string) => (await get(id)).targets.map((t) => `${t.account.name} ${t.state}`), told = () => s.rows<{ text: string }>("SELECT text FROM events WHERE kind='post_failed'").map((e) => e.text);
  return { w, s, v, insta, tik, one, two, get, on, phone, told };
}
describe.each([['"post it again"', false], ['"post it again", said before the hub wrote down what was asked about', true]] as const)("%s", (_, old) => {
  test("both go out when nothing else turns up", async () => {
    const x = await pair(old); await x.w.time.to(START + 5 * HOUR); expect([await x.on(x.one.id), await x.on(x.two.id)]).toEqual([["Insta done"], ["Insta done"]]); expect(x.w.judge.live).toHaveLength(2); expect(x.w.judge.wrong).toEqual([]); expect(x.told()).toEqual([]);
  });
  test("one that somebody puts there with their phone after that stops both of them, and both say so", async () => {
    const x = await pair(old); await x.w.time.on(10 * MIN); await x.phone(x.insta.id); await x.w.time.to(START + 5 * HOUR);
    expect([await x.on(x.one.id), await x.on(x.two.id)]).toEqual([["Insta failed"], ["Insta failed"]]); expect(x.told()).toEqual(Array(2).fill(expect.stringMatching(/ on Insta: This video already went to Insta on .+\. It was not sent again\.$/))); expect(x.w.judge.live.map((l) => l.box)).toEqual(["phone"]); expect(x.w.judge.wrong).toEqual([]);
  });
  test("an account that is added later is asked about too", async () => {
    const x = await pair(old); await x.phone(x.tik.id); const p = await x.s.must(harry, "post.accounts", { id: x.two.id, accountIds: [x.insta.id, x.tik.id] });
    expect(p.state).toBe("draft"); expect(p.problems).toContainEqual(expect.objectContaining({ accountId: x.tik.id, text: expect.stringMatching(/^This video already went to Tik on .+\. This puts it there once more\.$/) }));
  });
  test("what failed and goes again at another time is still the post they were asked about", async () => {
    let no = true; const x = await pair(old, { both: true, fate: (a) => (a.do === "publish" && no ? { ...FINE, done: null, says: "no" } : FINE) }); await x.w.time.to(START + 2 * HOUR + 20 * MIN); expect(await x.on(x.one.id)).toEqual(["Insta failed", "Tik done"]); no = false;
    const was = await x.get(x.one.id), p = await x.s.must(harry, "post.retry", { targetId: was.targets[0]!.id, at: START + 3 * HOUR, seen: was.print }); expect(p.id).not.toBe(x.one.id); x.w.judge.moved(x.one.id, p.id); x.w.judge.says(seen(p));
    await x.w.time.to(START + 5 * HOUR); expect([await x.on(p.id), await x.on(x.two.id)]).toEqual([["Insta done"], ["Insta done"]]); expect(x.w.judge.wrong).toEqual([]);
  });
});

describe("when the hub can't know whether it is out", () => {
  /** Somebody wants the same video there. What the hub says to that, if it says no. */
  const again = async (x: Pick<Scene, "s" | "v" | "a">) => { const r = await x.s.ask(harry, "post.send", { videoId: x.v.id, now: true, accounts: [{ accountId: x.a.id }] }); return r.ok ? "it goes" : r.message; };
  /** The platform had its time, the hub was off until two hours after that, and before its clock had looked, somebody who can't say yes changed the words. From then on the platform doesn't answer. */
  async function late() {
    let down = false; const x = await scene("youtube", { in: 4 * HOUR, fate: () => (down ? LUCK.broke! : FINE) }); await x.w.time.to(x.at - HOUR); x.s.stop(); await x.w.time.to(x.at + 2 * HOUR); expect(x.w.judge.live).toHaveLength(1);
    down = true; x.s.start(); await x.s.must(helper, "post.words", { targetId: x.id, words: { caption: "Other" } }); x.w.judge.takesBack(x.p.id); return { ...x, answers: () => { down = false; } };
  }
  test("it keeps trying for an hour, and finds it when the platform answers", async () => {
    const x = await late(); await x.w.time.on(20 * MIN); expect(x.told()).toEqual([expect.stringMatching(/ on It: it was changed after its time, 14:00, and the hub can't tell whether it was out by then .+ It may be public now, so look there\.$/)]);
    x.answers(); await x.w.time.on(10 * MIN); expect(x.target()).toEqual({ state: "done", error: null }); expect(await again(x)).toMatch(/^This video already went to It on /); expect(x.told()).toHaveLength(1); expect(x.w.judge.wrong).toEqual([]);
  });
  test("after that hour it is written on the post, and the hub asks before that video goes there again. It looks on for a day, without another word", async () => {
    const x = await late(), busy = () => x.s.rows("SELECT kind FROM jobs WHERE kind LIKE 'post.%'"); await x.w.time.on(9 * HOUR); expect(x.told()).toHaveLength(1);
    expect(await again(x)).toMatch(/^The last try to put this on It may have gone out anyway, so look there first\./); expect(x.target()).toEqual({ state: expect.any(String), error: "The hub could not take this back. It may have gone out anyway, so look on It before you post it again." }); expect(busy()).not.toEqual([]);
    x.answers(); await x.w.time.on(HOUR); expect(x.target()).toEqual({ state: "done", error: null }); expect(await again(x)).toMatch(/^This video already went to It on /); expect(x.told()).toHaveLength(1); expect(x.w.judge.wrong).toEqual([]);
    const y = await late(); await y.w.time.on(30 * HOUR); expect(y.s.rows("SELECT kind FROM jobs WHERE kind LIKE 'post.%'")).toEqual([]); expect(y.told()).toHaveLength(1); expect(await again(y)).toMatch(/look there first/);
  });
  test("when it works after all, that doubt is gone from the post again", async () => {
    let down = false; const x = await scene("youtube", { in: 4 * HOUR, fate: () => (down ? LUCK.broke! : FINE) }); await x.w.time.to(x.at - HOUR); down = true; await x.s.must(helper, "post.words", { targetId: x.id, words: { caption: "Other" } }); x.w.judge.takesBack(x.p.id);
    await x.w.time.to(x.at + 2 * HOUR); expect(x.told()).toEqual([expect.stringMatching(/still has it set for 14:00/), expect.stringMatching(/should not have gone out at 14:00.+It may be public now, so look there\.$/)]); expect(await again(x)).toMatch(/look there first/);
    down = false; await x.w.time.on(HOUR); expect(x.told()[2]).toMatch(/it went public on YouTube by itself at its old time, when it should not any more\. The hub made it private again\.$/); expect(x.told()).toHaveLength(3); expect(x.target().error).toBeNull(); expect(x.w.judge.live).toEqual([]); expect(await again(x)).toBe("it goes");
  });
  test("a post that somebody cancels while nobody knows is not forgotten", async () => {
    let sent = 0; const x = await scene("tiktok", { fate: (a) => (a.do !== "send" ? FINE : sent++ ? LUCK["says no"]! : { done: 4 * MIN, answer: null }) }); await x.w.time.to(x.at + 2 * MIN); expect(x.target()).toEqual({ state: "failed", error: expect.stringMatching(/It may have gone out anyway, so look on It/) });
    await x.s.must(harry, "post.cancel", { id: x.p.id }); x.w.judge.takesBack(x.p.id); await x.w.time.on(HOUR); expect(x.w.judge.live).toHaveLength(1); expect(await again(x)).toMatch(/may have gone out anyway, so look there first/);
  });
  test.each(["that post is in it", "that post isn't in it"])("an old copy is brought back in the seconds in which a post goes out: %s", async (which) => {
    const x = await scene("instagram", { fate: (a) => (a.do === "publish" ? { done: 5 * SEC, answer: 8 * SEC } : FINE) }), old = which.includes("isn't") ? "2026-12-20" : AFTER; let p = x.p;
    if (old !== AFTER) { x.s.rows("DELETE FROM targets"); x.s.rows("DELETE FROM posts"); x.s.copy(old); p = await x.s.must(harry, "post.send", { videoId: x.v.id, at: x.at, accounts: [{ accountId: x.a.id }] }); x.w.judge.says(seen(p)); }
    await x.w.time.to(x.at + 2 * SEC); expect(x.s.rows("SELECT state FROM targets")).toEqual([{ state: "sending" }]);
    expect(await x.s.space.restore(old)).toMatchObject({ ok: true }); await x.s.must(HUB, "people.set", x.s.sheet()); x.w.judge.takesBack(p.id); expect(await again(x)).toMatch(/^This video is already set to go to It/);
    await x.w.time.on(5 * MIN); expect(x.w.judge.live).toHaveLength(1); expect(await x.s.must(harry, "post.get", { id: p.id })).toMatchObject({ state: "done", targets: [{ state: "done" }] }); expect(await again(x)).toMatch(/^This video already went to It on /); expect(x.w.judge.wrong).toEqual([]);
  });
});

/** Rules only: a profile with practice accounts and a video. */
function room() {
  const w = world(), acc = (name: string) => w.as(harry, "account.add", { platform: "practice", name }).id, video = (title: string) => { const v = w.as(harry, "video.create", { kind: "short", title }); w.upload(harry, v.id); return v.id; };
  const send = (videoId: string, on: string[], hours: number, repeatOk?: true) => w.as(harry, "post.send", { videoId, at: START + hours * HOUR, accounts: on.map((accountId) => ({ accountId })), repeatOk }).id; return { w, acc, video, send };
}
test("however often a video goes to one account, a post only remembers the newest others", () => {
  const { w, acc, video, send } = room(), a = acc("P"), v = video("One"), n = MOST + 5; for (let i = 0; i < n; i++) send(v, [a], 1 + i, i ? true : undefined);
  const rows = w.db.all<{ again: string }>("SELECT again FROM posts ORDER BY rowid"), others = rows.map((r) => (JSON.parse(r.again) as NonNullable<Post["again"]>)[a]!.posts.length); expect(rows).toHaveLength(n); expect(Math.max(...others)).toBe(MOST); expect(Math.max(...rows.map((r) => r.again.length))).toBeLessThan(400);
});

describe("a hub that stands one step before this one", () => {
  const mine = MIGRATIONS.findIndex((m) => /posts ADD COLUMN again/.test(m)), /** Every table, but not the ready-made cards: after each step the hub makes those again by itself (worker/core/cards.ts). */ names = (db: Db) => db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'cards%' ORDER BY name").map((t) => t.name);
  /** The same content, in tables that were made without this step. */
  function before(full: Db): Db {
    const db = memoryDb(), later = MIGRATIONS.splice(mine); try { migrate(db); } finally { MIGRATIONS.push(...later); }
    for (const t of names(db)) if (t !== "meta") { db.run(`DELETE FROM ${t}`); const has = new Set(db.all<{ name: string }>(`SELECT name FROM pragma_table_info('${t}')`).map((c) => c.name)); for (const x of full.all<Record<string, Val>>(`SELECT * FROM ${t}`)) { const r = Object.fromEntries(Object.entries(x).filter(([k]) => has.has(k))); db.run(`INSERT INTO ${t} (${Object.keys(r).map((k) => `"${k}"`).join(",")}) VALUES (${Object.keys(r).map(() => "?").join(",")})`, ...Object.values(r)); } }
    return db;
  }
  const all = (db: Db, tables: string[]) => Object.fromEntries(tables.map((t) => [t, db.all<Record<string, Val>>(`SELECT * FROM ${t}${t === "meta" ? " WHERE key<>'schema'" : ""}`)]));

  test("nothing in it is lost, and its posts that were a second time still are", () => {
    const { w, acc, video, send } = room(), a = acc("P"), b = acc("Q"), v = video("One"), u = video("Two"); w.as(mikey, "post.log", { accountId: a, videoId: v, at: START - 5 * 24 * HOUR });
    // A second time over what was out already; two of one video that are both on their way; one that still waits for its yes; and an ordinary one.
    const over = send(v, [a], 2, true), first = send(u, [a], 3), next = send(u, [a], 4, true), plain = send(v, [b], 5), wait = w.as(harry, "post.prepare", { videoId: v, at: START + 6 * HOUR, accounts: [{ accountId: a }], repeatOk: true }).id;
    w.db.run(`${OLD} WHERE id=?`, first);
    const old = before(w.db), tables = names(old), was = all(old, tables); expect(was.posts![0]).not.toHaveProperty("again"); expect(was.posts!.filter((p) => p.repeatOk === 1)).toHaveLength(4); expect(was.posts!.length + was.targets!.length + was.jobs!.length).toBeGreaterThan(12);
    migrate(old); migrate(old); expect(old.all("SELECT value FROM meta WHERE key='schema'")).toEqual([{ value: String(MIGRATIONS.length) }]); expect(all(old, tables)).toEqual({ ...was, posts: was.posts!.map((p) => ({ ...p, again: null })), videos: was.videos!.map((v) => ({ ...v, partOf: null })), versions: was.versions!.map((v) => ({ ...v, share: null, talk: null })), notes: was.notes!.map((v) => ({ ...v, hiddenAt: null })) }); expect(run(old, harry, w.out, "videos.list", {}).result).toEqual(w.as(harry, "videos.list", {}));

    const as = <N extends RuleName>(name: N, args: ArgsOf<N>) => run(old, harry, w.out, name, args).result, stops = (id: string) => as("post.get", { id }).problems.filter((p) => p.level === "stop").map((p) => p.text);
    const already = (id: string) => within(old, HUB, w.out, (c) => outThere(c, c.t.posts.get(id)!, c.t.targets.first("postId=?", id)!, "P")).result;
    for (const id of [over, first, next, plain, wait]) { expect(stops(id)).toEqual([]); if (id !== wait) expect(already(id)).toBeNull(); }
    // The first of the two goes out: the other one was meant. Then somebody puts it there with a phone: nobody was asked about that.
    old.run("UPDATE targets SET state='done' WHERE postId=?", first); old.run("UPDATE posts SET state='done' WHERE id=?", first); w.clock.now += 3 * HOUR; as("post.log", { accountId: a, videoId: u }); old.run("UPDATE published SET targetId=(SELECT id FROM targets WHERE postId=?) WHERE videoId=?", first, u); expect(already(next)).toBeNull();
    w.clock.now += MIN; for (const videoId of [u, v]) as("post.log", { accountId: a, videoId, again: true }); for (const id of [next, over]) expect(already(id)).toMatch(/^This video already went to P on /); expect(already(plain)).toBeNull();
  });
});
