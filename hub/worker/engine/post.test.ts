/** The send engine on its own, against a tiny made-up platform that can put things out by itself at a time, like YouTube does. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { afterStop, nextJobAt, tick } from "./index";
import { Engine } from "./engine";
import { Lost, Plain, Stopped, forLog, type Adapter, type Going, type Next, type Step } from "./platform";
import { PHONE } from "../core/areas";
import { targetsOf } from "../core/posts";
import { afterRestore, beforeRestore, pack, unpack } from "../core/copies";
import type { Platform } from "../../shared/lists";
import { claude, harry, helper, world } from "../../tests/world";

const now = vi.hoisted(() => ({ adapter: null as unknown }));
vi.mock("./platforms", () => ({ adapterFor: (a: { how: string }) => (a.how === "hand" ? null : now.adapter) }));

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, AT = Date.parse("2026-12-28T18:00:00Z"), SIX = { day: "2026-12-28", time: "18:00" };
interface Box { id: string; text: string; timer: number | null; live: number | null }
/** The platform itself. `down`: it doesn't answer. `cut`: it does what was asked, and the answer gets lost. */
class Place {
  boxes: Box[] = []; went: { box: string; at: number; text: string }[] = []; down = false; cut = false; dead = false; n = 0;
  constructor(readonly clock: { now: number }) {}
  time() { for (const b of this.boxes) if (b.timer != null && b.timer <= this.clock.now && b.live == null) { b.live = b.timer; this.went.push({ box: b.id, at: b.timer, text: b.text }); b.timer = null; } }
  async ask<R>(fn: () => R): Promise<R> { this.n++; await Promise.resolve(); if (this.dead) throw new Lost("Signed out."); if (this.down) throw new Error("no answer"); this.time(); const r = fn(); this.time(); if (this.cut) { this.cut = false; throw new Error("cut"); } return r; }
  box(id: unknown) { return this.boxes.find((b) => b.id === id); }
}
type S = { box?: string; text?: string; goes?: number; asked?: number };
/** Puts it up, then either sets the platform's own timer (`timed`) or publishes at the time itself. */
function adapter(p: Place, o: { timed: boolean; middle?: (g: Going) => void }): Adapter {
  const seen = (b: Box): Next => ({ done: { externalId: b.id, link: `https://place.test/${b.id}`, at: b.live! } });
  return {
    maybeLive: (s) => !!s.asked, goesAt: (s) => (s.goes as number | undefined) ?? null, where: (s) => (s.box ? `https://place.test/${s.box}/edit` : null),
    async advance(g) {
      const s = g.step as S;
      if (!s.box) { const id = `b-${g.target.id}-${p.n}`; g.save({ box: id }); await p.ask(() => p.boxes.push({ id, text: g.text.text, timer: null, live: null })); g.save({ box: id, text: g.text.text }); return { wait: g.now }; }
      const b = await p.ask(() => { const x = p.box(s.box); return x && { ...x }; }); if (!b) { g.save({}); return { wait: g.now }; }
      if (b.live != null) return seen(b);
      if (s.asked) { g.save({ ...s, asked: undefined }); return { wait: g.now }; }
      if (b.text !== g.text.text) { await p.ask(() => { p.box(s.box)!.text = g.text.text; }); g.save({ ...s, text: g.text.text }); return { wait: g.now }; }
      o.middle?.(g);
      if (g.now >= g.at) { if (g.late) throw new Plain("late"); g.save({ ...s, goes: undefined, asked: g.now }); await p.ask(() => { const x = p.box(s.box)!; if (x.live != null) throw new Plain("twice"); x.live = p.clock.now; x.timer = null; p.went.push({ box: x.id, at: p.clock.now, text: x.text }); }); return { wait: g.now + 5 * SEC, state: "checking" }; }
      if (o.timed && s.goes !== g.at) { g.save({ ...s, goes: g.at }, "ready"); await p.ask(() => { p.box(s.box)!.timer = g.at; }); }
      return { wait: Math.max(g.at, g.now + SEC), state: "ready" };
    },
    async hold(_e, _a, _l, step, since) { const s = step as S, b = await p.ask(() => { const x = p.box(s.box); if (!x) return null; const was = { ...x }; if (x.live == null || x.live >= since) { x.live = null; x.timer = null; } return was; }), { goes: _, ...rest } = s; return b?.live != null && b.live < since ? { step: rest, live: { externalId: b.id, link: `https://place.test/${b.id}`, at: b.live } } : { step: rest, hidden: b?.live != null }; },
    async tidy(_e, _a, _l, step, keep) { const b = await p.ask(() => { const x = p.box(step.box); if (!x) return null; const was = { ...x }; if (x.live == null) p.boxes = p.boxes.filter((y) => y !== x); else if (!keep) x.live = null; return was; }); return !b || b.live == null ? {} : keep ? { live: { externalId: b.id, link: `https://place.test/${b.id}`, at: b.live } } : { hidden: true }; },
  };
}
function stage(o: { timed?: boolean; platforms?: Platform[]; middle?: (g: Going) => void } = {}) {
  const w = world(), place = new Place(w.clock), env = { HUB_SECRET: "x".repeat(32) } as never; now.adapter = adapter(place, { timed: o.timed ?? true, middle: o.middle }); let e = new Engine(env, w.db, w.out, () => undefined, {} as never);
  const accounts = (o.platforms ?? ["youtube"]).map((p) => { const a = w.as(harry, "account.add", { platform: p, name: `My ${p}` }); if (p === "facebook_profile") return a; w.hub("account.joined", { id: a.id, platform: p, how: "own", externalId: `x-${p}`, name: a.name, personId: harry.personId, sealed: "x" }); e.saveLogin(w.in((c) => c.t.accounts.get(a.id)!), { token: "t" }); return w.in((c) => c.t.accounts.get(a.id)!); });
  const v = w.as(harry, "video.create", { title: "Real Madrid 2018", words: { caption: "Who is still there?" } }); w.upload(harry, v.id); w.db.run("DELETE FROM jobs WHERE kind='daily'");
  const p = w.as(harry, "post.send", { videoId: v.id, ...SIX, accounts: accounts.map((a) => ({ accountId: a.id })) });
  const t = (i = 0) => w.in((c) => targetsOf(c, p.id)).find((x) => x.accountId === accounts[i]!.id)!, post = () => w.as(harry, "post.get", { id: p.id });
  /** Lets the clock run, job by job, up to a moment. */
  const to = async (until: number) => { w.db.run("DELETE FROM jobs WHERE kind IN ('account.sync','daily','file.remove')"); for (let i = 0; i < 400; i++) { const n = nextJobAt(w.db); if (n == null || n > until) break; w.clock.now = Math.max(w.clock.now, n); await tick(e); w.db.run("DELETE FROM jobs WHERE kind IN ('account.sync','daily','file.remove')"); if (i === 399) throw new Error("the clock never comes to rest"); } w.clock.now = Math.max(w.clock.now, until); place.time(); };
  const told = () => w.db.all<{ kind: string; text: string; data: string | null }>("SELECT kind,text,data FROM events WHERE kind='post_failed' ORDER BY id"), jobs = (kind: string) => w.db.all<{ key: string; runAt: number; data: string | null }>("SELECT key,runAt,data FROM jobs WHERE kind=?", kind);
  return { w, place, accounts, v, p, t, post, to, told, jobs, e: () => e, /** The object stops and starts again. */ restart() { afterStop(w.db, w.clock.now); e = new Engine(env, w.db, w.out, () => undefined, {} as never); } };
}
beforeEach(() => { vi.spyOn(console, "warn").mockImplementation(() => undefined); });

describe("a post that goes out", () => {
  it("by the platform's own timer, exactly at its time, once", async () => {
    const s = stage(); await s.to(AT - MIN); expect(s.place.went).toEqual([]); expect(s.t()).toMatchObject({ state: "ready", step: { goes: AT } }); expect(s.post().state).toBe("approved");
    await s.to(AT + MIN); expect(s.place.went.map((x) => x.at)).toEqual([AT]); expect(s.t()).toMatchObject({ state: "done", step: null, doneAt: AT }); expect(s.t().link).toContain("place.test"); expect(s.post().state).toBe("done"); expect(s.told()).toEqual([]);
  });
  it("by the hub itself, at its time, once, also when the answer gets lost", async () => {
    const s = stage({ timed: false }); await s.to(AT - MIN); expect(s.place.went).toEqual([]); await s.to(AT - 1); s.place.cut = false; const ask = s.place.ask.bind(s.place); let cut = 0; s.place.ask = (fn) => { if (s.t().state === "sending" && !cut++) s.place.cut = true; return ask(fn); };
    await s.to(AT + 10 * MIN); expect(cut).toBeGreaterThan(0); expect(s.place.went.length).toBe(1); expect(s.place.went[0]!.at).toBe(AT); expect(s.t().state).toBe("done");
  });
  it("after the hub stopped in the middle, within a minute", async () => {
    const s = stage(); s.w.db.run("UPDATE jobs SET busyUntil=? WHERE kind='post.step'", AT - 2 * HOUR); s.w.clock.now = AT - 3 * HOUR + MIN; s.restart(); await s.to(AT - 3 * HOUR + 2 * MIN); expect(s.place.boxes.length).toBe(1); await s.to(AT + MIN); expect(s.place.went.length).toBe(1);
  });
  it("with the file of the version the yes was for, whether a newer one came in before the yes or after it", async () => {
    const sent = new Set<string>(), s = stage({ middle: (g) => { sent.add(`${g.version.n} ${g.files.map((x) => x.id).join()}`); } }), one = s.w.as(harry, "video.get", { id: s.v.id }).versions[0]!; s.w.as(harry, "post.cancel", { id: s.p.id }); const p = s.w.as(harry, "post.prepare", { videoId: s.v.id, ...SIX, accounts: [{ accountId: s.accounts[0]!.id }] }); s.w.upload(helper, s.v.id);
    expect(s.w.as(harry, "post.get", { id: p.id })).toMatchObject({ state: "draft", version: { n: 1 }, newer: { n: 2, takes: true } }); s.w.as(harry, "post.approve", { id: p.id }); s.w.upload(helper, s.v.id); s.w.as(harry, "version.approve", { id: s.w.as(harry, "video.get", { id: s.v.id }).versions[0]!.id }); expect(s.w.as(harry, "post.get", { id: p.id })).toMatchObject({ state: "approved", version: { id: one.id, n: 1 }, newer: { n: 3 } });
    await s.to(AT + MIN); expect(s.place.went.map((x) => x.at)).toEqual([AT]); expect([...sent]).toEqual([`1 ${one.files.join()}`]); expect(s.w.as(harry, "post.get", { id: p.id })).toMatchObject({ state: "done", version: { n: 1 } });
  });
  it("one that breaks the hub every time stops, and a person hears about it", async () => {
    const s = stage(); s.w.clock.now = AT - 2 * HOUR; for (let i = 0; i < 6; i++) { s.w.db.run("UPDATE jobs SET busyUntil=? WHERE kind='post.step'", s.w.clock.now + HOUR); s.restart(); s.w.clock.now += MIN; } await s.to(AT - HOUR); expect(s.t()).toMatchObject({ state: "failed", error: "Something went wrong in the hub, so it was not sent. Try again." }); expect(s.place.boxes).toEqual([]);
  });
});

describe("the yes goes away after the platform was given the time", () => {
  const back: [string, (s: ReturnType<typeof stage>) => void][] = [
    ["other words from someone who may not approve", (s) => { s.w.as(helper, "post.words", { targetId: s.t().id, words: { caption: "Other" } }); }],
    ["another time from a Claude", (s) => { s.w.as(claude, "post.move", { id: s.p.id, day: "2026-12-29", time: "09:00" }); }],
    ["no time any more", (s) => { s.w.as(harry, "post.move", { id: s.p.id, at: null }); }],
    ["another version", (s) => { const v = s.w.upload(helper, s.v.id); s.w.as(helper, "post.version", { id: s.p.id, versionId: v.id }); }],
    ["another cover", (s) => { const f = s.w.as(helper, "file.start", { name: "c.jpg", type: "image/jpeg", bytes: 10, what: { to: "cover", videoId: s.v.id } }); s.w.hub("file.ready", { id: f.id, bytes: 10 }); }],
  ];
  for (const [what, act] of back) it(`${what}: the timer comes off and nothing goes out`, async () => {
    const s = stage(); await s.to(AT - HOUR); expect(s.place.boxes[0]!.timer).toBe(AT); act(s); expect(s.post().state).toBe("draft"); await s.to(AT - HOUR + MIN); expect(s.place.boxes[0]).toMatchObject({ timer: null, live: null }); expect(s.t().step).toMatchObject({ box: s.place.boxes[0]!.id }); expect(s.t().step).not.toHaveProperty("goes");
    await s.to(AT + 2 * HOUR); expect(s.place.went).toEqual([]);
  });
  it("a new yes uses the same upload, with the new words and the new time", async () => {
    const s = stage(); await s.to(AT - HOUR); s.w.as(helper, "post.words", { targetId: s.t().id, words: { caption: "Other" } }); await s.to(AT - 50 * MIN); s.w.as(harry, "post.approve", { id: s.p.id, day: "2026-12-28", time: "19:00" }); await s.to(AT + 2 * HOUR);
    expect(s.place.boxes.length).toBe(1); expect(s.place.went).toMatchObject([{ at: AT + HOUR }]); expect(s.place.went[0]!.text).toContain("Other"); expect(s.t().state).toBe("done");
  });
  it("cancelled, or that account taken out: it is cleared off the platform", async () => {
    for (const act of [(s: ReturnType<typeof stage>) => s.w.as(helper, "post.cancel", { id: s.p.id }), (s: ReturnType<typeof stage>) => s.w.as(harry, "post.accounts", { id: s.p.id, accountIds: [] }), (s: ReturnType<typeof stage>) => s.w.as(harry, "post.handSkip", { targetId: s.t().id })]) {
      const s = stage(); await s.to(AT - HOUR); act(s); await s.to(AT + HOUR); expect(s.place.boxes).toEqual([]); expect(s.place.went).toEqual([]); expect(s.t()).toMatchObject({ state: "cancelled", step: null }); expect(s.told()).toEqual([]);
    }
  });
  it("cancelled a second after it went out: made private again, and people are told", async () => { const s = stage(); await s.to(AT - 1); s.w.clock.now = AT + SEC; s.place.time(); s.w.as(harry, "post.cancel", { id: s.p.id }); await s.to(AT + MIN); expect(s.place.boxes[0]!.live).toBe(null); expect(s.told()[0]!.text).toMatch(/had gone public on YouTube before it could be taken back\. The hub made it private again/); });
  it("the platform doesn't answer: it keeps trying, tells people in time with the link, and says so when it worked", async () => {
    const s = stage(); await s.to(AT - HOUR); s.place.down = true; s.w.as(harry, "post.cancel", { id: s.p.id }); await s.to(AT - 55 * MIN); expect(s.told().length).toBe(1); expect(s.told()[0]!.text).toMatch(/My youtube: this should not go out any more, but YouTube still has it set for 18:00 and the hub can't change that \(YouTube doesn't answer\)\. The hub keeps trying\. To be safe, take the time off on YouTube yourself\./); expect(s.told()[0]!.data).toContain("/edit");
    await s.to(AT - 20 * MIN); expect(s.told().length).toBe(1); s.place.down = false; await s.to(AT + HOUR); expect(s.place.went).toEqual([]); expect(s.told()[1]!.text).toMatch(/nothing went out/); expect(s.jobs("post.tidy")).toEqual([]);
  });
  it("the platform answers again a minute after the time: what should not be out was public for a minute or two, not longer", async () => {
    for (const before of [2 * HOUR, HOUR, 10 * MIN, 5 * SEC]) for (const back of [0, 20 * SEC, MIN, 4 * MIN, 12 * MIN]) {
      const s = stage(); await s.to(AT - before); s.place.down = true; s.w.as(harry, "post.cancel", { id: s.p.id }); await s.to(AT + back); s.place.down = false; let gone = 0; const ask = s.place.ask.bind(s.place);
      s.place.ask = async (fn) => { const r = await ask(fn); if (!gone && s.place.boxes.every((b) => b.live == null)) gone = s.w.clock.now; return r; }; await s.to(AT + HOUR); expect(s.place.boxes.map((b) => b.live), `${before / SEC} s, ${back / SEC} s`).toEqual([null]); expect(gone - (AT + back), `${before / SEC} s, ${back / SEC} s`).toBeLessThanOrEqual(MIN); expect(s.told().at(-1)!.text).toMatch(/The hub made it private again\.$/);
    }
  });
  it("a new yes for the same time while it is stuck: it is right again, and nobody is asked to take it off", async () => {
    const s = stage(), open = () => s.w.as(helper, "today", {}).takeOff.length; await s.to(AT - HOUR); s.place.down = true; s.w.as(helper, "post.version", { id: s.p.id, versionId: s.w.upload(harry, s.v.id).id }); await s.to(AT - 50 * MIN); expect(open()).toBe(1); s.w.as(harry, "post.approve", { id: s.p.id, ...SIX }); expect(open()).toBe(0);
    await s.to(AT - 30 * MIN); expect(open()).toBe(0); s.place.down = false; await s.to(AT + HOUR); expect(s.place.went.map((x) => x.at)).toEqual([AT]); expect(s.post().state).toBe("done");
  });
  it("tries once more just before the time, whatever its rhythm", async () => { const s = stage(); await s.to(AT - HOUR); s.place.down = true; s.w.as(harry, "post.cancel", { id: s.p.id }); await s.to(AT - 31 * SEC); s.place.down = false; await s.to(AT + MIN); expect(s.place.went).toEqual([]); });
  it("the login is gone: people hear it at once, and again when it was too late", async () => {
    const s = stage(); await s.to(AT - HOUR); s.place.dead = true; s.w.as(helper, "post.words", { targetId: s.t().id, words: { caption: "Other" } }); await s.to(AT - 59 * MIN); expect(s.told().length).toBe(1); expect(s.told()[0]!.text).toMatch(/the sign-in has run out/); await s.to(AT + 2 * HOUR); expect(s.told().at(-1)!.text).toMatch(/should not have gone out at 18:00.*may be public now, so look there/); expect(s.told().length).toBe(2);
    // It goes on without a word, for a day. That doesn't keep anybody from taking the account away.
    s.w.as(harry, "account.archive", { id: s.accounts[0]!.id, on: true }); await s.to(AT + 26 * HOUR); expect(s.told().length).toBe(2); expect(s.jobs("post.hold")).toEqual([]);
  });
  it("changed after its time while the platform is silent: people hear that nobody can tell, not that it should not be out, and it counts as posted once that shows", async () => {
    const later = { day: "2026-12-28", time: "20:00" }, changes: [stays: boolean, change: (s: ReturnType<typeof stage>) => unknown][] = [[false, (s) => s.w.as(helper, "post.words", { targetId: s.t().id, words: { caption: "Other words" } })], [false, (s) => s.w.as(claude, "post.move", { id: s.p.id, ...later })], [true, (s) => s.w.as(harry, "post.move", { id: s.p.id, ...later })]];
    for (const [stays, change] of changes) for (const after of [SEC, 5 * MIN]) for (const out of [true, false]) {
      const s = stage(); await s.to(AT - MIN); s.place.down = true; if (!out) s.place.boxes[0]!.timer = null; await s.to(AT + after); change(s); await s.to(AT + after + 20 * MIN); expect(s.told().map((x) => x.text)).toEqual([expect.stringContaining("it was changed after its time, 18:00, and the hub can't tell whether it was out by then (YouTube doesn't answer). It may be public now, so look there.")]); expect(s.w.as(helper, "today", {}).takeOff).toEqual([]);
      s.place.down = false; await s.to(AT + after + 30 * MIN); expect(s.told().slice(1).map((x) => x.text)).toEqual(out ? [] : [expect.stringContaining("YouTube answered. The time is off, and nothing went out.")]); expect(s.t().state === "done").toBe(out); await s.to(AT + 5 * HOUR); expect(s.place.went.map((x) => x.at)).toEqual(out ? [AT] : stays ? [AT + 2 * HOUR] : []); expect(s.place.boxes.length).toBe(1);
    }
  });
  it("the platform is down right through its time: people hear it twice, then the hub goes on without a word, and in the end they hear how it ended", async () => {
    const move = (s: ReturnType<typeof stage>) => { s.w.as(harry, "post.move", { id: s.p.id, day: "2026-12-29", time: "18:00" }); };
    const acts: Record<string, (s: ReturnType<typeof stage>) => void> = { cancelled: (s) => { s.w.as(harry, "post.cancel", { id: s.p.id }); }, "other words": (s) => { s.w.as(helper, "post.words", { targetId: s.t().id, words: { caption: "Other" } }); }, "another time": move, "other words, and a new yes for another time": (s) => { s.w.as(helper, "post.words", { targetId: s.t().id, words: { caption: "Other" } }); move(s); s.w.as(harry, "post.approve", { id: s.p.id }); } };
    for (const [name, act] of Object.entries(acts)) for (const before of [HOUR, 5 * SEC]) {
      const what = `${name}, ${before / SEC} s before`, s = stage(), open = () => s.w.as(helper, "today", {}).takeOff; await s.to(AT - before); expect(open(), what).toEqual([]); s.place.down = true; act(s);
      // Whoever looks at the site sees it too, from the first message until it is settled.
      if (before === HOUR) { await s.to(AT - 30 * MIN); expect(open(), what).toEqual([{ id: expect.stringContaining(s.t().id), video: { id: s.v.id, code: s.v.code, title: s.v.title, kind: "short" }, account: { id: s.accounts[0]!.id, name: "My youtube", platform: "youtube" }, at: AT, link: `https://place.test/${s.place.boxes[0]!.id}/edit` }]); }
      await s.to(AT + 5 * HOUR); expect(open(), what).toMatchObject([{ at: AT }]); expect(s.told().map((x) => x.text), what).toEqual([expect.stringMatching(/still has it set for 18:00/), expect.stringMatching(/should not have gone out at 18:00/)]); expect(s.place.n, what).toBeLessThan(250);
      s.place.down = false; await s.to(AT + 5 * HOUR + 25 * MIN); expect(s.told().slice(2).map((x) => x.text), what).toEqual([expect.stringMatching(/The hub made it private again\.$/)]); expect(s.place.boxes.map((b) => b.live), what).toEqual([null]); expect(open(), what).toEqual([]);
      await s.to(AT + 50 * HOUR); expect(s.told().length, what).toBe(3); expect(s.place.went.map((x) => x.at), what).toEqual(name.includes("time") ? [AT, AT + 24 * HOUR] : [AT]); expect(["post.step", "post.hold", "post.tidy"].flatMap(s.jobs), what).toEqual([]);
    }
  });
  it("joined again: the timer comes off right away", async () => { const s = stage(); await s.to(AT - HOUR); s.place.dead = true; s.w.as(harry, "post.cancel", { id: s.p.id }); await s.to(AT - 50 * MIN); s.place.dead = false; s.w.hub("account.joined", { id: s.accounts[0]!.id, platform: "youtube", how: "own", externalId: "x-youtube", name: "My youtube", personId: harry.personId, sealed: "x" }); s.e().saveLogin(s.accounts[0]!, { token: "u" }); await s.to(AT - 50 * MIN + SEC); expect(s.place.boxes).toEqual([]); });
  it("moved by Harry while the platform is down: it never goes out at the old time", async () => {
    const s = stage(); await s.to(AT - HOUR); s.place.down = true; s.w.as(harry, "post.move", { id: s.p.id, day: "2026-12-28", time: "20:00" }); expect(s.post().state).toBe("approved"); await s.to(AT - 5 * MIN); expect(s.told()[0]!.text).toMatch(/still has it set for 18:00/); s.place.down = false; await s.to(AT + 3 * HOUR); expect(s.place.went).toMatchObject([{ at: AT + 2 * HOUR }]);
  });
  it("the account is posted to by hand from now on: what was made there is cleared away first", async () => { const s = stage(); await s.to(AT - HOUR); s.w.as(harry, "account.update", { id: s.accounts[0]!.id, byHand: true }); await s.to(AT - 59 * MIN); expect(s.place.boxes).toEqual([]); await s.to(AT); expect(s.t().state).toBe("hand"); expect(s.place.went).toEqual([]); });
  it("an account can't be taken off the hub while something is still being taken back there", async () => { const s = stage(); await s.to(AT - HOUR); s.place.down = true; s.w.as(harry, "post.cancel", { id: s.p.id }); expect(() => s.w.as(harry, "account.archive", { id: s.accounts[0]!.id, on: true })).toThrow(/still taking a post back/); s.place.down = false; await s.to(AT - 50 * MIN); s.w.as(harry, "account.archive", { id: s.accounts[0]!.id, on: true }); });
});

describe("the gate: something changes in the middle of a step", () => {
  const acts: [string, (s: ReturnType<typeof stage>) => void, number][] = [
    ["cancelled", (s) => { s.w.as(helper, "post.cancel", { id: s.p.id }); }, 0], ["words by a helper", (s) => { s.w.as(helper, "post.words", { targetId: s.t().id, words: { caption: "Other" } }); }, 0],
    ["words by Harry", (s) => { s.w.as(harry, "post.words", { targetId: s.t().id, words: { caption: "Other" } }); }, 1], ["another time by Harry", (s) => { s.w.as(harry, "post.move", { id: s.p.id, day: "2026-12-28", time: "19:00" }); }, 1],
  ];
  for (const timed of [true, false]) for (const [what, act, goes] of acts) it(`${what}, ${timed ? "as the timer is about to be set" : "as it is about to be published"}`, async () => {
    let done = false; const s = stage({ timed, middle: (g) => { if (done || (!timed && g.now < g.at)) return; done = true; act(s); } }); await s.to(AT + 4 * HOUR); expect(done).toBe(true); expect(s.place.went.length).toBe(goes);
    if (goes) { const p = s.post(); expect(s.place.went[0]!.at).toBeGreaterThanOrEqual(p.at!); expect(s.place.went[0]!.text).toBe(p.targets[0]!.text.text); expect(p.state).toBe("done"); }
  });
  it("refuses to go live before the time, or with a timer for another time", async () => {
    const s = stage(); let said: unknown; const a = now.adapter as Adapter, was = a.advance; a.advance = async (g) => { try { g.save({ asked: 1 }); } catch (x) { said = x; } return { wait: AT + HOUR }; }; await s.to(AT - HOUR); expect(String(said)).toMatch(/before its time/); expect(s.t().step).toBe(null);
    a.advance = async (g) => { try { g.save({ box: "x", goes: g.at - 1 }); } catch (x) { said = x; } return { wait: AT + HOUR }; }; s.w.in((c) => c.job("post.step", s.t().id)); await s.to(AT - HOUR); expect(String(said)).toMatch(/another time/); a.advance = was;
  });
});

describe("what a platform file is told, and what it may leave behind", () => {
  it("knows when nobody's yes covers it any more, while it looks whether it went out", async () => {
    const s = stage({ timed: false }); await s.to(AT - MIN); const seen: { yes: boolean; late: boolean }[] = [], a = now.adapter as Adapter, was = a.advance; a.advance = async (g) => { seen.push({ yes: g.yes, late: g.late }); return was(g); };
    const ask = s.place.ask.bind(s.place); s.place.ask = async (fn) => { const r = await ask(fn); if (s.t().state === "sending") { s.place.down = true; throw new Error("cut"); } return r; }; await s.to(AT + SEC); expect(seen.at(-1)).toEqual({ yes: true, late: false });
    // As if something in the post had changed in the meantime: what was approved is not what is there now.
    s.w.db.run("UPDATE posts SET approvedPrint='something else'"); s.place.ask = ask; s.place.down = false; await s.to(AT + 10 * MIN); expect(seen.at(-1)!.yes).toBe(false); expect(s.place.went.length).toBe(1); expect(s.t().state).toBe("done");
  });
  it("an upload that is no use any more: cleared away by a job of its own, and the step starts empty again", async () => {
    const s = stage(), a = now.adapter as Adapter, was = a.advance; let once = false;
    a.advance = async (g) => { if (once || !g.step.text) return was(g); once = true; g.leave(g.step); expect(g.step).toEqual({}); expect(s.t()).toMatchObject({ step: null, state: "preparing" }); expect(s.jobs("post.tidy").length).toBe(1); g.save({ box: "fresh", text: g.text.text }); s.place.boxes.push({ id: "fresh", text: g.text.text, timer: null, live: null }); return { wait: g.now }; };
    await s.to(AT - 2 * HOUR); expect(once).toBe(true); expect(s.place.boxes.map((b) => b.id)).toEqual(["fresh"]); await s.to(AT + MIN); expect(s.place.went.map((x) => x.box)).toEqual(["fresh"]);
  });
  it("asked for, looked, and it is certainly not out: it is being prepared again, not half sent", async () => {
    const s = stage({ timed: false }); await s.to(AT - MIN); const ask = s.place.ask.bind(s.place); let lost = 0; s.place.ask = async (fn) => { if (s.t().state === "sending" && !lost++) throw new Error("it never arrived"); return ask(fn); };
    const states: string[] = [], a = now.adapter as Adapter, was = a.advance; a.advance = async (g) => { const had = !!g.step.asked, n = await was(g); if (had && !g.step.asked) states.push(s.t().state); return n; }; await s.to(AT + 5 * MIN); expect(states).toEqual(["preparing"]); expect(s.place.went.length).toBe(1);
  });
  it("a time on the platform for older words that can't be changed there: it comes off, although there is a yes for that time", async () => {
    const s = stage(), a = now.adapter as Adapter, was = a.advance; await s.to(AT - HOUR); expect(s.place.boxes[0]!.timer).toBe(AT); let stuck = true;
    a.old = (g) => g.step.text !== g.text.text; a.advance = async (g) => { if (stuck && g.step.text !== g.text.text) throw new Plain("YouTube is busy.", true); return was(g); };
    s.w.as(harry, "post.words", { targetId: s.t().id, words: { caption: "Other" } }); expect(s.post().state).toBe("approved"); await s.to(AT - 58 * MIN); expect(s.place.boxes[0]!.timer).toBe(null); await s.to(AT + 2 * MIN); expect(s.place.went).toEqual([]);
    stuck = false; await s.to(AT + 30 * MIN); expect(s.place.went.map((x) => x.text)).toEqual([expect.stringContaining("Other")]); expect(s.t().state).toBe("done"); expect(s.told()).toEqual([]);
  });
  it("the platform file sees something it can't leave like that (`hold`): the job that takes times off does it, and says it loudly when it can't", async () => {
    const s = stage(), a = now.adapter as Adapter, was = a.advance; await s.to(AT - HOUR); a.advance = async (g) => (g.step.goes ? { wait: g.now + 20 * SEC, hold: true } : was(g)); s.w.in((c) => c.job("post.step", s.t().id)); s.place.down = true; await s.to(AT - 50 * MIN); expect(s.told().length).toBe(1); expect(s.told()[0]!.text).toMatch(/still has it set for 18:00/);
    s.place.down = false; await s.to(AT - 40 * MIN); expect(s.told()[1]!.text).toMatch(/The time is off, and nothing went out/); a.advance = was; await s.to(AT + MIN); expect(s.place.went.length).toBe(1);
  });
  it("taken back while it was being looked for: it is being prepared again, and the post is not left on its way", async () => {
    const s = stage(), a = now.adapter as Adapter, was = a.advance; await s.to(AT - HOUR); a.advance = async (g) => (g.step.goes ? { wait: g.now + 20 * SEC, state: "checking", hold: true } : { wait: g.now + HOUR }); s.w.in((c) => c.job("post.step", s.t().id)); await s.to(AT - 59 * MIN); expect(s.t()).toMatchObject({ state: "preparing" }); expect(s.t().step).not.toHaveProperty("goes"); a.advance = was; await s.to(AT + MIN); expect(s.place.went.length).toBe(1);
  });
  it("something small that didn't work goes with the good news", async () => { const s = stage(), a = now.adapter as Adapter, was = a.advance; a.advance = async (g) => { const n = await was(g); return "done" in n ? { done: { ...n.done, note: "It has no cover." } } : n; }; await s.to(AT + MIN); expect(s.w.db.all("SELECT text FROM events WHERE kind='post_out'")).toEqual([{ text: "001 Real Madrid 2018 on My youtube. It has no cover." }]); });
  it("writes down that it is taking a time off before it does", async () => { const s = stage(), a = now.adapter as Adapter, was = a.hold!; let wrote: unknown; await s.to(AT - HOUR); a.hold = async (e, x, l, step, since, save) => { save({ ...step, off: true }); wrote = s.t().step; return was(e, x, l, step, since, save); }; s.w.as(helper, "post.words", { targetId: s.t().id, words: { caption: "Other" } }); await s.to(AT - 59 * MIN); expect(wrote).toMatchObject({ goes: AT, off: true }); expect(s.t().step).not.toHaveProperty("goes"); });
  it("stopped at the gate over and over with nothing changed: not every second", async () => {
    const s = stage(); await s.to(AT - 2 * HOUR); let n = 0; const a = now.adapter as Adapter; a.advance = async () => { n++; throw new Stopped(); }; s.w.in((c) => c.job("post.step", s.t().id)); await s.to(AT - 110 * MIN); expect(n).toBeLessThan(25);
  });
});

describe("when it doesn't work", () => {
  it("tries again for an hour after its time, then says so, and it was never sent", async () => { const s = stage({ timed: false }); s.place.down = true; await s.to(AT + 30 * MIN); expect(s.t()).toMatchObject({ error: "YouTube didn't answer. The hub will try again." }); expect(s.t().state).not.toBe("failed");
    // Everybody can see when its next go is, and that there is none once it has failed. Then it stays as it is.
    const next = s.jobs("post.step")[0]!.runAt, today = () => s.w.as(harry, "today", {}); expect(next).toBeGreaterThan(AT + 30 * MIN); expect(s.post().targets[0]).toMatchObject({ again: next }); expect(today().sending.map((p) => p.id)).toEqual([s.p.id]); expect(today().failed).toEqual([]);
    await s.to(AT + 2 * HOUR); expect(s.t()).toMatchObject({ state: "failed" }); expect(s.post().targets[0]).toMatchObject({ again: null }); expect(s.jobs("post.step")).toEqual([]); expect(today().sending).toEqual([]); expect(today().failed.map((p) => p.id)).toEqual([s.p.id]); expect(s.t().error).toBe("YouTube didn't answer."); expect(s.place.boxes).toEqual([]); });
  it("comes back within the hour: it still goes out, once", async () => { const s = stage({ timed: false }); s.place.down = true; await s.to(AT + 20 * MIN); s.place.down = false; await s.to(AT + 2 * HOUR); expect(s.place.went.length).toBe(1); expect(s.t().state).toBe("done"); });
  it("more than three hours late: not sent, unless it may be out already, then it looks", async () => {
    const s = stage({ timed: false }); await s.to(AT - MIN); s.w.clock.now = AT + 4 * HOUR; await s.to(AT + 4 * HOUR); expect(s.t()).toMatchObject({ state: "failed", error: "It was more than 3 hours late, so it was not sent. Pick a new time." }); expect(s.place.went).toEqual([]);
    const q = stage({ timed: false }); await q.to(AT - MIN); q.place.cut = false; const ask = q.place.ask.bind(q.place); q.place.ask = async (fn) => { const r = await ask(fn); if (q.t().state === "sending") { q.place.down = true; throw new Error("cut"); } return r; }; await q.to(AT); q.place.ask = ask; q.w.clock.now = AT + 5 * HOUR; q.place.down = false; await q.to(AT + 5 * HOUR + MIN); expect(q.place.went.length).toBe(1); expect(q.t().state).toBe("done");
  });
  it("may have gone out and nobody can tell for a day: says so, and trying again looks first", async () => {
    const s = stage({ timed: false }); await s.to(AT - MIN); const ask = s.place.ask.bind(s.place); s.place.ask = async (fn) => { const r = await ask(fn); if (s.t().state === "sending") { s.place.down = true; throw new Error("cut"); } return r; }; await s.to(AT + 25 * HOUR); expect(s.t()).toMatchObject({ state: "failed", error: "YouTube didn't answer. It may have gone out anyway, so look on My youtube before you try again." });
    s.place.ask = ask; s.place.down = false; s.w.as(harry, "post.retry", { targetId: s.t().id }); await s.to(AT + 26 * HOUR); expect(s.place.went.length).toBe(1); expect(s.t().state).toBe("done");
  });
  describe("nobody can tell whether it went out", () => {
    const unsure = (s: ReturnType<typeof stage>) => s.w.db.all<{ at: number; text: string }>("SELECT at,text FROM events WHERE kind='post_unsure' ORDER BY id"), SAID = "001 Real Madrid 2018 on My youtube: the hub can't tell yet whether it went out. Look on My youtube before you post it again.";
    it("no answer to the one request that matters: people hear it once, after an hour, and it keeps looking for a day", async () => {
      const s = stage({ timed: false }); await s.to(AT - MIN); const ask = s.place.ask.bind(s.place); s.place.ask = async (fn) => { const r = await ask(fn); if (s.t().state === "sending") { s.place.down = true; throw new Error("cut"); } return r; };
      await s.to(AT + 59 * MIN); expect(unsure(s)).toEqual([]); await s.to(AT + 61 * MIN); expect(unsure(s).map((x) => x.text)).toEqual([SAID]); expect(PHONE.has("post_unsure")).toBe(true); await s.to(AT + 23 * HOUR); expect(unsure(s).length).toBe(1); expect(s.t().state).toBe("sending"); expect(s.told()).toEqual([]);
      s.place.ask = ask; s.place.down = false; await s.to(AT + 24 * HOUR - MIN); expect(s.t()).toMatchObject({ state: "done", doneAt: AT }); expect(s.place.went.length).toBe(1); expect(s.jobs("post.step")).toEqual([]);
    });
    it("the platform is still working on it, and never stops: once after an hour, and a person looks after two days", async () => {
      const s = stage({ timed: false }), a = now.adapter as Adapter, was = a.advance; a.advance = async (g) => (g.step.asked ? { wait: g.now + 6 * HOUR, state: "checking" } : was(g)); await s.to(AT + 61 * MIN); expect(unsure(s).length).toBe(1); expect(unsure(s)[0]!.at).toBeLessThan(AT + 61 * MIN); expect(s.t().state).toBe("checking");
      await s.to(AT + 49 * HOUR - MIN); expect(s.t().state).toBe("checking"); await s.to(AT + 49 * HOUR + MIN); expect(s.t()).toMatchObject({ state: "failed", error: "YouTube has not said for two whole days whether it went out. Look on My youtube before you try again." }); expect(unsure(s).length).toBe(1); expect(s.told().length).toBe(1);
      // Trying again gives it a time of its own, and never sends it a second time.
      s.w.as(harry, "post.approve", { id: s.p.id, day: "2026-12-30", time: "20:00" }); await s.to(AT + 51 * HOUR + 2 * MIN); expect(unsure(s).length).toBe(2); expect(s.t().state).toBe("checking"); a.advance = was; await s.to(AT + 72 * HOUR); expect(s.t()).toMatchObject({ state: "done", doneAt: AT }); expect(s.place.went.length).toBe(1);
    });
    it("the platform's own timer ran out while it doesn't answer", async () => { const s = stage(); await s.to(AT - MIN); s.place.down = true; await s.to(AT + 59 * MIN); expect(unsure(s)).toEqual([]); await s.to(AT + 3 * HOUR); expect(unsure(s).map((x) => x.text)).toEqual([SAID]); s.place.down = false; await s.to(AT + 4 * HOUR); expect(s.t()).toMatchObject({ state: "done", doneAt: AT }); });
    it("the platform has looked, and is sure it isn't out: nobody is told anything else", async () => { const s = stage(), a = now.adapter as Adapter, was = a.advance; await s.to(AT - MIN); a.advance = async (g) => ({ wait: g.now + 10 * MIN, state: "ready", note: "Somebody gave it another time there." }); await s.to(AT + 30 * HOUR); expect(unsure(s)).toEqual([]); expect(s.t()).toMatchObject({ state: "ready", error: "Somebody gave it another time there." }); a.advance = was; await s.to(AT + 31 * HOUR); expect(s.t().state).toBe("done"); });
  });
  it("puts no address and no piece of a broken answer in the log", async () => {
    let broken: unknown; try { JSON.parse("EAAB-a-login"); } catch (x) { broken = x; } expect(String(broken)).toContain("EAAB"); expect(forLog(broken)).toBe("SyntaxError"); expect(forLog("EAAB-a-login")).toBe("trouble");
    const s = stage(); s.place.ask = () => Promise.reject(new TypeError("Can't load https://upload.test/x?upload_id=SECRET: no answer")); await s.to(AT - 2 * HOUR); const lines = vi.mocked(console.warn).mock.calls.map((x) => x.join(" ")); expect(lines).toContain("posting youtube TypeError: Can't load (address) no answer"); expect(lines.join()).not.toContain("SECRET");
  });
  it("signed out before its time: waits, and goes on as soon as it is joined again", async () => {
    const s = stage(); s.place.dead = true; await s.to(AT - 2 * HOUR); expect(s.t()).toMatchObject({ error: "Signed out." }); expect(s.w.events.filter((x) => x === "account_lost").length).toBeLessThanOrEqual(1); s.place.dead = false;
    s.w.hub("account.joined", { id: s.accounts[0]!.id, platform: "youtube", how: "own", externalId: "x-youtube", name: "My youtube", personId: harry.personId, sealed: "x" }); s.e().saveLogin(s.accounts[0]!, { token: "u" }); await s.to(AT - 2 * HOUR + MIN); expect(s.t()).toMatchObject({ state: "ready", error: null }); await s.to(AT + MIN); expect(s.place.went.length).toBe(1);
  });
  it("still signed out at its time: it failed, and says why", async () => { const s = stage(); s.place.dead = true; await s.to(AT + MIN); expect(s.t()).toMatchObject({ state: "failed", error: "Signed out." }); expect(s.place.went).toEqual([]); });
});

describe("two accounts, two jobs, a copy", () => {
  it("one job at a time per account", async () => {
    let most = 0, inside = 0; const s = stage(), ask = s.place.ask.bind(s.place); await s.to(AT - HOUR); s.place.ask = async (fn) => { inside++; most = Math.max(most, inside); await new Promise((r) => setTimeout(r, 5)); try { return await ask(fn); } finally { inside--; } };
    s.w.in((c) => { c.job("post.step", s.t().id); c.job("post.hold", s.t().id, c.now, { since: c.now }); }); await s.to(AT - 58 * MIN); expect(most).toBe(1);
  });
  it("one failing doesn't stop the other, and only the failed one goes again", async () => {
    const s = stage({ platforms: ["youtube", "instagram"], timed: false }), a = now.adapter as Adapter, was = a.advance; a.advance = async (g) => (g.account.platform === "instagram" ? { fail: "Instagram refused the picture shape." } : was(g)); await s.to(AT + HOUR); expect(s.t(0).state).toBe("done"); expect(s.t(1)).toMatchObject({ state: "failed", error: "Instagram refused the picture shape." }); expect(s.post().state).toBe("part");
    a.advance = was; s.w.as(harry, "post.retry", { targetId: s.t(1).id }); await s.to(AT + 90 * MIN); expect(s.place.went.length).toBe(2); expect(s.post().state).toBe("done");
  });
  it("brought back from a copy: timers come off, what went out since stays out, and nothing goes twice", async () => {
    const s = stage({ platforms: ["youtube", "instagram"] }), copy = pack(s.w.db); await s.to(AT - 30 * MIN); expect(s.place.boxes.map((b) => b.timer)).toEqual([AT, AT]);
    const restore = () => { const was = beforeRestore(s.w.db); unpack(s.w.db, copy); s.w.in((c) => afterRestore(c, "2026-12-27", was)); }; restore(); expect(s.post().state).toBe("draft"); await s.to(AT - 29 * MIN); expect(s.place.boxes.map((b) => b.timer)).toEqual([null, null]); await s.to(AT + MIN); expect(s.place.went).toEqual([]);
    s.w.as(harry, "post.approve", { id: s.p.id, day: "2026-12-28", time: "19:00" }); await s.to(AT + 2 * HOUR); expect(s.place.went.length).toBe(2); restore(); expect(s.post().state).toBe("done"); expect(s.post().targets.every((t) => t.link)).toBe(true); expect(s.w.db.all("SELECT 1 FROM published").length).toBe(2);
  });
  it("brought back to before the post existed: a half-made upload is cleared, a live one stays", async () => {
    const w0 = stage(), empty = pack(world().db); await w0.to(AT - HOUR); const was = beforeRestore(w0.w.db); unpack(w0.w.db, empty); w0.w.db.run("INSERT INTO accounts (id,groupId,platform,name,how,externalId,state,sort,by,at) VALUES (?,?,?,?,?,?,?,?,?,?)", w0.accounts[0]!.id, "g", "youtube", "My youtube", "own", "x-youtube", "ok", 1, "u_harry", 1); w0.w.in((c) => afterRestore(c, "2026-12-27", was)); await w0.to(AT + HOUR); expect(w0.place.boxes).toEqual([]); expect(w0.place.went).toEqual([]);
  });
});
