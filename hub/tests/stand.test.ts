/** Where a video stands: Plan while it is being made, Edits while somebody has to look at a cut, Ready to upload when it is finished, then the calendar. The pages, the numbers in the menu and a chat all read the same rules. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Stage } from "../shared/lists";
import { onEdits, onPlan, onShelf, noFilm } from "../shared/stand";
import { addDays } from "../shared/time";
import { firstAsks } from "../worker/core/first";
import { migrate } from "../worker/core/areas";
import { Oops } from "../worker/core/kit";
import { targetDone, targetsOf } from "../worker/core/posts";
import { MIGRATIONS } from "../worker/core/schema";
import { cutsOf, isNow, waitingOf } from "../web/src/screens/edits/list";
import { stepsOf } from "../web/src/screens/edits/walk";
import { claude, harry, memoryDb, mikey, trusted, viewer, world, type World } from "./world";

const HOUR = 3600_000;
/** The same throws for the same number, so a round that goes wrong can be played again. */
const throws = (seed: number) => { let s = seed * 7919; return (n: number) => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) | 0; return ((s ^ (s >>> 13)) >>> 0) % Math.max(1, n); }; };
function start() {
  const w = world(), acc = w.as(harry, "account.add", { platform: "youtube", name: "Knowit Ball" }); w.hub("account.joined", { id: acc.id, platform: "youtube", how: "own", externalId: "c1", name: "Knowit Ball", personId: harry.personId, sealed: "x" });
  const make = (title: string, o: object = {}) => w.as(harry, "video.create", { title, ...o }), card = (id: string) => w.as(harry, "videos.list", {}).find((v) => v.id === id)!, stage = (id: string) => card(id).stage;
  /** Sends a file in. `ready`: it is finished, nobody has to look first. */
  const send = (id: string, ready = false, who = claude) => { const f = w.as(who, "file.start", { name: "cut.mp4", type: "video/mp4", bytes: 9, what: { to: "version", videoId: id, ...(ready ? { ready: true } : {}) } }); return w.hub("file.ready", { id: f.id, bytes: 9, seconds: 40, width: 1080, height: 1920 }).version!; };
  const yes = (id: string, who = harry) => w.as(who, "version.approve", { id: card(id).latest!.id, ...(who.via === "site" ? {} : { said: "yes, that one" }) });
  const note = (id: string, text = "Too fast here", who = harry) => w.as(who, "note.add", { videoId: id, atS: 3, text });
  const post = (id: string, day = "2026-12-29", time = "18:00") => w.as(harry, "post.prepare", { videoId: id, day, time, accounts: [{ accountId: acc.id }] });
  const out = (postId: string) => w.in((c) => targetDone(c, targetsOf(c, postId)[0]!, { externalId: `x${postId}`, link: "https://youtu.be/x", at: c.now, source: "hub" }));
  return { w, acc, make, card, stage, send, yes, note, post, out };
}
/** Every page that shows this video, by the rules the pages use. */
function pages(w: World, id: string) {
  const v = w.as(harry, "videos.list", {}).find((x) => x.id === id)!; if (!v || v.archivedAt) return [];
  return [onPlan(v) && "plan", onEdits(v) && "edits", (onShelf(v) || noFilm(v)) && "ready", ["draft", "approved", "sending", "failed", "part"].includes(v.postState ?? "") && "going out", v.stage === "posted" && "out"].filter(Boolean);
}

describe("one video, from page to page", () => {
  it("goes from Plan to Edits, to Ready to upload, to the calendar, by what happens to it", () => {
    const { w, make, send, yes, post, out, stage } = start(), v = make("Barcelona 2015"); expect([stage(v.id), pages(w, v.id)]).toEqual(["idea", ["plan"]]);
    send(v.id); expect([stage(v.id), pages(w, v.id)]).toEqual(["review", ["edits"]]); yes(v.id); expect([stage(v.id), pages(w, v.id)]).toEqual(["ready", ["ready"]]);
    const p = post(v.id); expect(pages(w, v.id)).toEqual(["going out"]); w.as(harry, "post.approve", { id: p.id }); expect([stage(v.id), pages(w, v.id)]).toEqual(["scheduled", ["going out"]]);
    w.clock.now = Date.parse("2026-12-29T18:01:00Z"); out(p.id); expect([stage(v.id), pages(w, v.id)]).toEqual(["posted", ["out"]]);
  });
  it("goes straight to Ready to upload when whoever sends it says it is finished", () => {
    const { w, make, send, stage, card } = start(), v = make("Bayern 2020"); send(v.id, true); expect([stage(v.id), pages(w, v.id)]).toEqual(["ready", ["ready"]]);
    // Finished is not a yes: that is still a person's, with the post.
    expect(card(v.id).latest!.approved).toBe(false); expect(card(v.id).approvedVersionId).toBeNull();
  });
  it("takes the film of a video that was called finished before its film was here", () => { const { w, make, send, stage } = start(), v = make("Liverpool 2022", { stage: "ready" }); expect(pages(w, v.id)).toEqual(["ready"]); expect(w.as(harry, "today", {}).ready).toBe(0); send(v.id); expect(stage(v.id)).toBe("ready"); expect(w.as(harry, "today", {}).ready).toBe(1); });
  it("shows a better version of a finished one on Edits again", () => { const { w, make, send, stage } = start(), v = make("Germany 2014"); send(v.id, true); send(v.id); expect([stage(v.id), pages(w, v.id)]).toEqual(["review", ["edits"]]); send(v.id, true); expect(stage(v.id)).toBe("ready"); });
  it("comes back to Edits with a note that asks for a change, and is ready again when that is done", () => {
    const { w, make, send, yes, note, stage, card } = start(), v = make("Chelsea 2019"); send(v.id); yes(v.id); const n = note(v.id); expect([stage(v.id), onEdits(card(v.id))]).toEqual(["review", "fix"]); expect(pages(w, v.id)).toEqual(["edits"]);
    w.as(claude, "note.done", { ids: [n.id], done: true }); expect([stage(v.id), pages(w, v.id)]).toEqual(["ready", ["ready"]]); w.as(harry, "note.done", { ids: [n.id], done: false }); expect(stage(v.id)).toBe("review");
    // Good enough after all: a yes with the note still there is a yes.
    yes(v.id); expect(stage(v.id)).toBe("ready");
  });
  it("stays on Edits with its notes while nobody has said yes, also when they are ticked off", () => { const { make, send, note, stage, card, w } = start(), v = make("Milan 2007"); send(v.id); const n = note(v.id); expect(onEdits(card(v.id))).toBe("fix"); w.as(claude, "note.done", { ids: [n.id], done: true }); expect([stage(v.id), onEdits(card(v.id))]).toEqual(["review", "look"]); });
  it("doesn't call it back for an answer, or for a note on an older version", () => {
    const { w, make, send, yes, note, stage } = start(), v = make("Porto 2004"); send(v.id); const n = note(v.id); send(v.id); yes(v.id); expect(stage(v.id)).toBe("ready");
    w.as(claude, "note.add", { videoId: v.id, parentId: n.id, text: "Fixed in version 2" }); expect(stage(v.id)).toBe("ready"); w.as(harry, "note.add", { videoId: v.id, versionId: n.versionId, atS: 1, text: "Here too" }); expect(stage(v.id)).toBe("ready");
  });
  it("gets a post before anybody looked at it, and stands with what goes out", () => { const { w, make, send, post, card, note } = start(), v = make("Ajax 2019"); send(v.id); post(v.id); expect(pages(w, v.id)).toEqual(["going out"]); expect(onEdits(card(v.id))).toBeNull(); note(v.id); expect(pages(w, v.id)).toContain("edits"); });
  it("keeps a video that is booked or out off Edits, also with a newer cut, and the post says there is one", () => {
    const { w, make, send, yes, post, out, card } = start(), v = make("Inter 2010"); send(v.id); yes(v.id); const p = post(v.id); w.as(harry, "post.approve", { id: p.id }); send(v.id);
    expect(onEdits(card(v.id))).toBeNull(); expect(pages(w, v.id)).toEqual(["going out"]); expect(w.as(harry, "post.get", { id: p.id }).newer).toBeTruthy(); expect(w.as(harry, "library.list", { edits: true })).toEqual([]);
    w.clock.now = Date.parse("2026-12-29T18:01:00Z"); out(p.id); expect(pages(w, v.id)).toEqual(["out"]); w.clock.now += HOUR; send(v.id); expect(pages(w, v.id)).toEqual(["out"]);
  });
  it("tells booked and out apart from the rest in the Library", () => {
    const { w, make, send, yes, post } = start(), a = make("Booked one"), b = make("Not yet"); send(a.id); yes(a.id); const p = post(a.id); w.as(harry, "post.approve", { id: p.id }); send(b.id);
    expect(w.as(harry, "library.list", { up: true }).map((r) => r.videoId)).toEqual([a.id]); expect(w.as(harry, "library.list", { up: false }).map((r) => r.videoId)).toEqual([b.id]);
    // A post that failed has not gone anywhere.
    w.db.run("UPDATE posts SET state='failed' WHERE id=?", p.id); expect(w.as(harry, "library.list", { up: true })).toEqual([]);
  });
  it("never leaves the plan without its thing: a stage somebody set by hand shows there", () => { const { w, make } = start(); for (const stage of ["idea", "script", "making", "scheduled"] as Stage[]) expect([stage, pages(w, make(`At ${stage}`, { stage }).id)]).toEqual([stage, ["plan"]]); expect(pages(w, make("At ready", { stage: "ready" }).id)).toEqual(["ready"]); });
  it("is pulled in to Edits before it has a cut, and nobody is asked to look at it until the cut is there", () => {
    const { w, make, send, stage, card } = start();
    for (const from of ["idea", "script", "making", "ready"] as Stage[]) {
      const v = make(`Pulled in from ${from}`, { stage: from }), was = w.as(harry, "today", {}).toReview.length; w.as(harry, "video.update", { id: v.id, stage: "review" }); expect([from, pages(w, v.id), onEdits(card(v.id))]).toEqual([from, ["edits"], "wait"]);
      expect(w.as(harry, "today", {}).toReview.length).toBe(was); expect(waitingOf(w.as(harry, "videos.list", {})).map((x) => x.id)).toContain(v.id); expect(w.as(harry, "library.list", { edits: true }).some((r) => r.videoId === v.id)).toBe(false);
      send(v.id); expect([stage(v.id), onEdits(card(v.id))]).toEqual(["review", "look"]); expect(w.as(harry, "today", {}).toReview.length).toBe(was + 1); expect(waitingOf(w.as(harry, "videos.list", {}))).toEqual([]);
    }
    // One with its film here goes back to being looked at, and one that was pulled in by mistake goes back to where it was.
    const f = make("Finished"); send(f.id, true); w.as(harry, "video.update", { id: f.id, stage: "review" }); expect(pages(w, f.id)).toEqual(["edits"]); w.as(harry, "video.update", { id: f.id, stage: "ready" }); expect(pages(w, f.id)).toEqual(["ready"]);
  });
});

describe("the pages, the menu and the list from the server", () => {
  /** A crowd that went through everything, in any order. */
  const crowd = (seed: number) => {
    const s = start(), { w, make, send, yes, note, post, out, card } = s, dice = throws(seed), ids = Array.from({ length: 12 }, (_, i) => make(`Video ${i}`, { kind: i % 5 === 4 ? "long" : "short" }).id), posts: string[] = [];
    const tries: ((id: string) => void)[] = [
      (id) => send(id), (id) => send(id, true), (id) => send(id, false, mikey), (id) => { if (card(id)?.latest) yes(id); }, (id) => { if (card(id)?.latest) yes(id, trusted); }, (id) => note(id), (id) => note(id, "Better song", viewer),
      (id) => { const l = w.as(harry, "notes.list", { videoId: id }); if (l.length) w.as(harry, "note.done", { ids: [l[dice(l.length)]!.id], done: dice(3) > 0 }); }, (id) => { const l = w.as(harry, "notes.list", { videoId: id }); if (l.length) w.as(harry, "note.remove", { id: l[0]!.id }); },
      (id) => { posts.push(post(id, addDays("2026-12-29", dice(6))).id); }, () => { const p = posts[dice(posts.length)]; if (p) w.as(harry, "post.approve", { id: p }); }, () => { const p = posts[dice(posts.length)]; if (p) w.as(harry, "post.cancel", { id: p }); }, () => { const p = posts[dice(posts.length)]; if (p && w.as(harry, "post.get", { id: p }).state === "approved") out(p); },
      (id) => { const r = card(id)?.latest; if (r) w.as(harry, "version.unapprove", { id: r.id }); }, (id) => w.as(harry, "video.update", { id, stage: (["idea", "making", "review", "ready", "scheduled", "posted"] as const)[dice(6)]! }), (id) => { const r = card(id)?.latest; if (r) w.as(harry, "version.remove", { id: r.id }); }, (id) => w.as(harry, "video.archive", { id, on: dice(3) === 0 }),
    ];
    let did = 0; for (let i = 0; i < 260; i++) { w.clock.now += dice(9) * 60_000; try { tries[dice(tries.length)]!(ids[dice(ids.length)]!); did++; } catch (e) { /* A "no" from a rule is part of the game. A real mistake is not. */ if (!(e instanceof Oops)) throw e; } }
    return { ...s, ids, did };
  };
  it("agree about every video, whatever happened to it", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { w, ids, did } = crowd(seed); expect(did).toBeGreaterThan(80); const cards = w.as(harry, "videos.list", {}), today = w.as(harry, "today", {}), rows = w.as(harry, "library.list", { edits: true });
      const want = cards.filter((v) => onEdits(v) && onEdits(v) !== "wait").map((v) => v.latest!.id).sort(); expect(rows.map((r) => r.id).sort()).toEqual(want); expect(cutsOf(rows, cards, (ms) => new Date(ms).toISOString())).toHaveLength(want.length);
      expect(today.toReview.length).toBe(cards.filter((v) => onEdits(v) === "look").length); expect(today.toFix).toBe(cards.filter((v) => onEdits(v) === "fix").length); expect(today.ready).toBe(cards.filter(onShelf).length);
      // Nothing gets lost: whatever is not put away stands on a page.
      for (const id of ids) { const v = cards.find((x) => x.id === id); if (v && !v.archivedAt) expect([seed, v.stage, v.postState, pages(w, id).length > 0]).toEqual([seed, v.stage, v.postState, true]); }
    }
  }, 60_000);
  it("are asked for with the page itself", () => {
    const asks = (p: string) => firstAsks(p, new URLSearchParams(), "2026-12-28").map((a) => [a.do, a.with]);
    expect(asks("/edits")).toEqual([["basics", {}], ["today", {}], ["videos.list", {}], ["library.list", { edits: true }]]); expect(asks("/ready")).toEqual([["basics", {}], ["today", {}], ["videos.list", {}], ["library.list", { stage: "ready", newest: true }]]);
  });
});

describe("Edits", () => {
  it("puts what goes out first in front, then what came in last, and those with notes after them", () => {
    const { w, make, send, note } = start(), at = (title: string, o: object = {}) => { const v = make(title, o); w.clock.now += HOUR; send(v.id); return v; };
    at("no day, first"); at("no day, last"); at("on the 30th", { planDate: "2026-12-30" }); at("tomorrow at 9", { planDate: "2026-12-29", planTime: "09:00" }); at("tomorrow", { planDate: "2026-12-29" }); note(at("with a note", { planDate: "2026-12-28" }).id);
    const list = () => cutsOf(w.as(harry, "library.list", { edits: true }), w.as(harry, "videos.list", {}), (ms) => new Date(ms).toISOString().slice(0, 16).replace("T", " "));
    expect(list().map((c) => [c.v.title, c.does])).toEqual([["tomorrow at 9", "look"], ["tomorrow", "look"], ["on the 30th", "look"], ["no day, last", "look"], ["no day, first", "look"], ["with a note", "fix"]]);
    // Two answers can come in at different moments. A cut that only one of them knows is left out, instead of an error.
    expect(cutsOf(w.as(harry, "library.list", { edits: true }), [], String)).toEqual([]); expect(cutsOf([], w.as(harry, "videos.list", {}), String)).toEqual([]);
  });
  it("goes on with the next cut, also after a yes took one off the page", () => {
    const all = ["a", "b", "c", "d"], on = (...x: string[]) => new Set(x); expect(stepsOf(all, on(...all), "b")).toEqual({ at: 2, of: 4, before: "a", next: "c" }); expect(stepsOf(all, on(...all), "d")).toEqual({ at: 4, of: 4, before: "c", next: "a" });
    // "b" and "c" got their yes. The round still knows where "b" stood.
    expect(stepsOf(all, on("a", "d"), "b")).toEqual({ at: 2, of: 4, before: "a", next: "d" }); expect(stepsOf(all, on("b"), "b")).toEqual({ at: 2, of: 4, before: null, next: null }); expect(stepsOf(all, on(), "b")).toEqual({ at: 2, of: 4, before: null, next: null });
    expect(stepsOf(["a"], on("a"), "a")).toEqual({ at: 1, of: 1, before: null, next: null }); expect(stepsOf(all, on(...all), "x")).toBeNull();
  });
});

describe("Back", () => {
  const kept = new Map<string, string>(); let back: typeof import("../web/src/lib/back");
  beforeEach(async () => { kept.clear(); vi.stubGlobal("sessionStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }); vi.stubGlobal("location", { pathname: "/knowitball/ready", search: "?q=2015" }); back = await import("../web/src/lib/back"); });
  it("goes to the page somebody came from, with its filters, and to the plan when they came from nowhere", () => {
    expect(back.cameFrom()).toEqual({ path: "/plan", href: "/plan", label: "Plan" }); back.keepList("/ready"); expect(back.cameFrom()).toEqual({ path: "/ready", href: "/ready?q=2015", label: "Ready to upload" });
    vi.stubGlobal("location", { pathname: "/knowitball/edits", search: "" }); back.keepList("/edits"); expect(back.cameFrom()).toEqual({ path: "/edits", href: "/edits", label: "Edits" });
    // Another profile has its own.
    vi.stubGlobal("location", { pathname: "/harry/video/v1", search: "" }); expect(back.cameFrom().path).toBe("/plan"); kept.set("hub:from:harry", "https://elsewhere.test"); expect(back.cameFrom().path).toBe("/plan");
  });
});

describe("the videos that were here before there was a stage Ready", () => {
  it("go to Ready when they were finished, and stay where somebody still has to look", () => {
    const n = MIGRATIONS.findIndex((m) => /SET stage='ready'/.test(m)); expect(n).toBeGreaterThan(3); const { w, make, send, yes, note, stage } = start();
    const film = make("No film here", { stage: "review" }).id, done = make("With its yes").id, look = make("Not looked at").id, newer = make("A newer one came in").id, idea = make("An idea").id; for (const id of [done, look, newer]) send(id); yes(done); yes(newer); send(newer); note(look);
    // As it was before this step: everything that was finished stood at Review.
    w.db.run("UPDATE videos SET stage='review' WHERE stage='ready'"); w.db.run("DROP INDEX videosPartOf"); w.db.run("ALTER TABLE videos DROP COLUMN partOf"); w.db.run("ALTER TABLE versions DROP COLUMN share"); w.db.run("ALTER TABLE versions DROP COLUMN talk"); w.db.run("ALTER TABLE notes DROP COLUMN hiddenAt"); w.db.run("UPDATE meta SET value=? WHERE key='schema'", String(n)); migrate(w.db);
    expect([film, done, look, newer, idea].map(stage)).toEqual(["ready", "ready", "review", "review", "idea"]); migrate(w.db); expect([film, done, look, newer, idea].map(stage)).toEqual(["ready", "ready", "review", "review", "idea"]);
    const empty = memoryDb(); migrate(empty); expect(empty.all("SELECT value FROM meta WHERE key='schema'")).toEqual([{ value: String(MIGRATIONS.length) }]);
  });
});

describe("the top of Edits", () => {
  const v = (kind: string, planDate: string | null) => ({ kind, planDate }) as never, now = Date.parse("2027-01-02T08:00:00Z"), top = (card: never, r: { by: string; at: number } | null = null) => isNow(card, r, "me", "2027-01-02", now);
  it("holds the long videos of these days, and what I sent in since yesterday", () => {
    expect(["2026-12-30", "2026-12-31", "2027-01-02", "2027-01-09", "2027-01-10", null].map((d) => top(v("long", d)))).toEqual([false, true, true, true, false, false]);
    expect(top(v("short", "2027-01-02"))).toBe(false);
    expect([top(v("short", null), { by: "me", at: now - 3_600_000 }), top(v("short", null), { by: "you", at: now - 3_600_000 }), top(v("short", null), { by: "me", at: now - 90_000_000 })]).toEqual([true, false, false]);
  });
});
