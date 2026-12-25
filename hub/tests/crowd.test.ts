/** Two people at the same moment, ten posts for the same minute, and a platform that never answers while the others wait. */
import { afterEach, describe, expect, test } from "vitest";
import { FINE, MIN, SEC, seen, Site, world, type World } from "./posting/site";
import type * as T from "../shared/types";
import { claude, harry, helper, mikey } from "./world";
import type { Ask } from "./posting/judge";

const HOUR = 60 * MIN, START = Date.parse("2026-12-28T10:00:00Z");
let w: World | null = null; afterEach(() => { w?.end(); w = null; });
/** Places are named like "instagram 2". */
async function profile(places: string[], fate?: World["fate"]) {
  w?.end(); w = world(START, { fate }); const s = await new Site(w, "one", [harry, mikey, helper]).open(), a: Record<string, T.Account> = {}; for (const p of places) a[p] = await s.join(harry, p.split(" ")[0] as T.Account["platform"], p); s.rows("DELETE FROM jobs WHERE kind='account.sync'"); let n = 0;
  const video = async () => { const v = await s.must(harry, "video.create", { kind: "short", title: `Video ${++n}` }); await s.upload(harry, v.id); return v; }, on = (...ps: string[]) => (ps.length ? ps : places).map((p) => ({ accountId: a[p]!.id }));
  const send = async (videoId: string, at: number, ...ps: string[]) => { const p = await s.must(harry, "post.send", { videoId, at, accounts: on(...ps) }); w!.judge.says(seen(p)); return p; }; return { w, s, a, video, on, send, at: START + HOUR, get: (id: string) => s.must(harry, "post.get", { id }) };
}

describe("two people at the same moment", () => {
  test("both say yes: both are written down, and it goes out once", async () => {
    const x = await profile(["instagram"]), v = await x.video(), p = await x.s.must(claude, "post.prepare", { videoId: v.id, at: x.at, accounts: x.on() }), both = await Promise.all([harry, mikey].map((who) => x.s.ask(who, "post.approve", { id: p.id, seen: p.print }))); x.w.judge.says(seen(p));
    expect(both.map((r) => (r.ok ? "yes" : r.message))).toEqual(["yes", "yes"]); await x.w.time.to(x.at + 5 * MIN); expect((await x.get(p.id)).state).toBe("done"); expect(x.w.judge.live).toHaveLength(1); expect(x.w.judge.wrong).toEqual([]); expect(x.s.rows<{ who: string }>("SELECT events.by AS who FROM events WHERE kind='post_approved' ORDER BY id").map((e) => e.who)).toEqual([harry.personId, mikey.personId]);
  });
  for (const who of [mikey, helper, claude]) test(`Harry says yes while ${who.label ?? who.name} changes the words, in both orders`, async () => {
    for (const first of ["words", "yes"]) {
      const x = await profile(["instagram"]), v = await x.video(), p = await x.s.must(helper, "post.prepare", { videoId: v.id, at: x.at, accounts: x.on() }), words = () => x.s.ask(who, "post.words", { targetId: p.targets[0]!.id, words: { caption: "Other words" } }), yes = () => x.s.ask(harry, "post.approve", { id: p.id, seen: p.print });
      const [a, b] = await Promise.all(first === "words" ? [words(), yes()] : [yes(), words()]), said = first === "words" ? b : a, q = await x.get(p.id);
      if (first === "words") { expect(said.ok ? "" : said.message).toMatch(/changed while you were looking/); expect(q.state).toBe("draft"); } else { expect(said.ok).toBe(true); expect(q.state).toBe(who === mikey ? "approved" : "draft"); if (who === mikey) x.w.judge.says(seen(q)); }
      await x.w.time.to(x.at + 5 * MIN); expect(x.w.judge.live.map((l) => l.thing.text)).toEqual(q.state === "approved" ? ["Other words"] : []); expect(x.w.judge.wrong).toEqual([]);
    }
  });
  test("both send the same video to the same account: the second one is told, and nothing goes out twice", async () => {
    const x = await profile(["instagram", "tiktok"]), v = await x.video(), r = await Promise.all([x.s.ask(harry, "post.send", { videoId: v.id, at: x.at, accounts: x.on() }), x.s.ask(mikey, "post.send", { videoId: v.id, at: x.at, accounts: x.on("instagram") })]);
    expect(r[0]!.ok).toBe(true); expect(r[1]!.ok ? "" : r[1]!.message).toMatch(/already set to go to instagram/); if (r[0]!.ok) x.w.judge.says(seen(r[0]!.value)); await x.w.time.to(x.at + 5 * MIN); expect(x.w.judge.live).toHaveLength(2); expect(x.w.judge.wrong).toEqual([]);
  });
  test("two drafts of the same video, each with its own yes: the second yes is told as well", async () => {
    const x = await profile(["youtube"]), v = await x.video(), a = await x.s.must(helper, "post.prepare", { videoId: v.id, at: x.at, accounts: x.on() }), b = await x.s.must(claude, "post.prepare", { videoId: v.id, at: x.at + MIN, accounts: x.on() }), r = await Promise.all([x.s.ask(harry, "post.approve", { id: a.id, seen: a.print }), x.s.ask(mikey, "post.approve", { id: b.id, seen: b.print })]);
    expect(r[0]!.ok).toBe(true); expect(r[1]!.ok ? "" : r[1]!.message).toMatch(/already set to go to youtube|changed while/); x.w.judge.says(seen(a)); await x.w.time.to(x.at + HOUR); expect(x.w.judge.live).toHaveLength(1); expect(x.w.judge.wrong).toEqual([]);
  });
  test("one cancels while the other says yes", async () => { for (const order of [0, 1]) { const x = await profile(["instagram"]), v = await x.video(), p = await x.s.must(helper, "post.prepare", { videoId: v.id, at: x.at, accounts: x.on() }), yes = () => x.s.ask(harry, "post.approve", { id: p.id, seen: p.print }), no = () => x.s.ask(mikey, "post.cancel", { id: p.id }); await Promise.all(order ? [no(), yes()] : [yes(), no()]); await x.w.time.to(x.at + HOUR); expect((await x.get(p.id)).state).toBe("cancelled"); expect(x.w.judge.live).toEqual([]); expect(x.w.judge.wrong).toEqual([]); } });
});

describe("many at once", () => {
  const PLACES = ["instagram", "youtube", "tiktok", "facebook_page"], late = (x: Awaited<ReturnType<typeof profile>>, at: (l: { thing: { post: string } }) => number) => Math.max(0, ...x.w.judge.live.map((l) => (l.at - at(l)) / SEC));
  test("ten posts for the same minute, forty accounts together: all out within a minute", async () => {
    const x = await profile(PLACES); for (let i = 0; i < 10; i++) await x.send((await x.video()).id, x.at); await x.w.time.to(x.at + 10 * MIN); expect(x.w.judge.live).toHaveLength(40); expect(x.w.judge.wrong).toEqual([]); process.stderr.write(`ten posts for one minute: the last one ${late(x, () => x.at).toFixed(1)} s late\n`); expect(late(x, () => x.at)).toBeLessThan(MIN / SEC);
  });
  // Accounts whose platform takes every request and never says anything. The hub gives up on a call after a minute. `deaf`: not even that works, the call just stays open;
  // every real call has its limit (see `fetch` in worker/engine/engine.ts), so that would have to be Cloudflare's own storage. Then the clock starts nothing new from its 8th to its 15th minute, when it is stopped.
  for (const [stuck, every, deaf, limit] of [[1, 7, false, 1], [2, 30, false, 1], [4, 7, false, 15], [1, 7, true, 16], [4, 7, true, 90]] as const) test(`${stuck} ${stuck === 1 ? "account" : "accounts"} that never ${stuck === 1 ? "answers" : "answer"}${deaf ? ", and can't be given up either" : ""}, a post every ${every} minutes: the others go out${limit === 1 ? " in time" : `, ${limit} minutes late at the most`}`, async () => {
    const bad = Array.from({ length: stuck }, (_, i) => `instagram ${i + 2}`), names = [...PLACES, ...bad]; let x!: Awaited<ReturnType<typeof profile>>;
    const never = (a: Ask) => { const of = "box" in a ? x.w.judge.boxes.get(a.box)?.thing.account : "thing" in a ? a.thing.account : null; return bad.some((b) => x.a[b]!.id === of); };
    x = await profile(names, (a) => (x && a.do !== "read" && never(a) ? { done: null, answer: null, deaf } : FINE)); const when = new Map<string, number>();
    for (let i = 0; i < 12; i++) { const at = x.at + i * every * MIN, p = await x.send((await x.video()).id, at); when.set(p.id, at); } await x.w.time.to(x.at + 11 * every * MIN + 5 * HOUR); const good = x.w.judge.live.filter((l) => !bad.some((b) => x.a[b]!.id === l.thing.account)), worst = Math.max(...good.map((l) => (l.at - when.get(l.thing.post)!) / MIN));
    process.stderr.write(`${stuck} stuck${deaf ? " for good" : ""}, a post every ${every} minutes: the others at most ${worst.toFixed(1)} minutes late\n`); expect(good).toHaveLength(48); expect(x.w.judge.wrong).toEqual([]); expect(worst).toBeLessThan(limit);
    // And the ones on the stuck accounts say so, each once.
    const left = x.s.rows<{ state: string; error: string | null }>("SELECT t.state,t.error FROM targets t JOIN accounts a ON a.id=t.accountId WHERE a.name LIKE 'instagram %'"); expect(left.every((t) => t.state === "failed" && /./.test(t.error ?? ""))).toBe(true); expect(x.s.rows("SELECT 1 FROM events WHERE kind='post_failed'")).toHaveLength(12 * stuck);
  });
});
