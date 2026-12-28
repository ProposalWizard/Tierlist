/** Getting a post ready, the yes, what happens afterwards, good times and the calendar. */
import { describe, expect, it } from "vitest";
import books from "../shared/rulebooks.json";
import { checkTarget, stops } from "../shared/checks";
import { bookId, fullOptions, goalsOf, nextSlots, readTimes, settingsFor, TOO_LATE, usualOf } from "../shared/post";
import { clockOf, momentOf } from "../shared/time";
import type { Kind, Platform } from "../shared/lists";
import type { Account } from "../shared/types";
import { fitWords, hashtagsIn, lengthFor, limitsFor, pieces, seenText, sentText, xLength } from "../shared/words";
import { canMove } from "../web/src/screens/post/say";
import { daysIn, fits, goalsFor, itemsOf, quietDays, spanOf, step, titleOf } from "../web/src/screens/calendar/days";
import { targetByHand, targetDone, targetFailed, targetsOf, yesStands } from "../worker/core/posts";
import type { Actor } from "../worker/core/kit";
import { claude, harry, helper, mikey, START, trusted, viewer, world } from "./world";

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, SIX = { day: "2026-12-28", time: "18:00" }, AT_SIX = Date.parse("2026-12-28T18:00:00Z");
function ready(platforms: Platform[] = ["youtube", "tiktok", "facebook_profile"]) {
  const w = world(), a = Object.fromEntries(platforms.map((p) => {
    const row = w.as(harry, "account.add", { platform: p, name: `My ${p}` });
    if (row.how === "own" || row.how === "service") w.hub("account.joined", { id: row.id, platform: p, how: row.how, externalId: `x-${p}`, name: row.name, personId: harry.personId, sealed: "x" });
    return [p, w.in((c) => c.t.accounts.get(row.id)!)];
  })) as unknown as Record<Platform, Account>;
  const v = w.as(harry, "video.create", { title: "Where are they now: Real Madrid 2018", words: { caption: "Who is still there?", hashtags: ["football", "ucl"] } }); w.upload(harry, v.id);
  const send = (who: Actor = harry, on: Platform[] = platforms, more: object = {}) => w.as(who, "post.send", { videoId: v.id, ...SIX, accounts: on.map((p) => ({ accountId: a[p].id })), ...more });
  const get = (id: string) => w.as(harry, "post.get", { id }), target = (id: string, p: Platform) => w.in((c) => targetsOf(c, id).find((t) => t.accountId === a[p].id)!), stands = (id: string) => w.in((c) => yesStands(c, c.t.posts.get(id)!));
  const out = (id: string, p: Platform) => w.in((c) => targetDone(c, target(id, p), { externalId: `${p}-1`, link: `https://example.com/${p}`, at: c.now, source: "hub" })), fail = (id: string, p: Platform, why = "It said no.") => w.in((c) => targetFailed(c, target(id, p), why));
  const cover = (who: Actor) => { const f = w.as(who, "file.start", { name: "cover.jpg", type: "image/jpeg", bytes: 1000, what: { to: "cover", videoId: v.id } }); w.hub("file.ready", { id: f.id, bytes: 1000 }); };
  return { w, a, v, send, get, target, stands, out, fail, cover };
}

describe("one press: ready and approved", () => {
  it("schedules to every account with the words shown, at the time shown", () => {
    const { w, a, send, stands } = ready(), p = send();
    expect(p).toMatchObject({ state: "approved", at: AT_SIX, approvedBy: "u_harry", approvedHow: "on the site" }); expect(p.targets.map((t) => t.state)).toEqual(["waiting", "waiting", "waiting"]); expect(stands(p.id)).toBe(true);
    expect(p.targets.find((t) => t.accountId === a.tiktok.id)!.text.text).toBe("Where are they now: Real Madrid 2018\nWho is still there?\n#football #ucl");
    const jobs = w.jobs().filter((j) => j.kind === "post.step"); expect(jobs.map((j) => (AT_SIX - j.runAt) / MIN).sort((x, y) => x - y)).toEqual([0, 10, 180]); expect(w.jobs().some((j) => j.kind === "post.missed")).toBe(false); expect(w.events).not.toContain("post_draft");
    expect(w.as(harry, "video.get", { id: p.videoId }).video).toMatchObject({ stage: "scheduled", planDate: "2026-12-28", planTime: "18:00" });
  });
  it("is a person's press and nobody else's", () => { const { send } = ready(); expect(() => send(helper)).toThrow(/Ask someone who can/); expect(() => send(trusted)).toThrow(/Only a person/); expect(() => send(viewer)).toThrow(/look and leave notes/); });
  it("makes nothing at all when something is in the way, or when there is no time", () => {
    const { w, v, a, send } = ready(["youtube"]); expect(() => send(harry, ["youtube"], { accounts: [{ accountId: a.youtube.id, words: { title: "x".repeat(101) } }] })).toThrow(/most it takes is 100/);
    expect(() => w.as(harry, "post.send", { videoId: v.id, accounts: [{ accountId: a.youtube.id }] })).toThrow(/Pick a day and a time/); expect(() => send(harry, ["youtube"], { day: "2026-12-27" })).toThrow(/already gone by/); expect(w.as(harry, "posts.list", { videoId: v.id })).toEqual([]);
  });
  it("posts now by the hub's own clock", () => { const { w, v, a } = ready(["tiktok"]); expect(w.as(harry, "post.send", { videoId: v.id, now: true, accounts: [{ accountId: a.tiktok.id }] }).at).toBe(START); expect(w.jobs().find((j) => j.kind === "post.step")!.runAt).toBe(START); });
  it("stops a second post of the same video to the same account, unless someone means it, and then neither stops the other", () => {
    const { w, send, stands } = ready(["tiktok"]), one = send(); expect(() => send(mikey, ["tiktok"], { time: "20:00" })).toThrow(/already set to go to My tiktok, today, 18:00/);
    const two = send(mikey, ["tiktok"], { time: "20:00", repeatOk: true }); expect(two.state).toBe("approved"); expect(stands(one.id)).toBe(true); expect(w.as(harry, "post.move", { id: one.id, day: "2026-12-28", time: "19:00" }).state).toBe("approved"); expect(stands(two.id)).toBe(true);
  });
  it("takes twelve accounts at once", () => {
    const { w, v } = ready(["practice"]), ids = Array.from({ length: 12 }, (_, i) => w.as(harry, "account.add", { platform: "practice", name: `P${i}` }).id), p = w.as(harry, "post.send", { videoId: v.id, ...SIX, accounts: ids.map((accountId) => ({ accountId })) });
    expect(p.targets.length).toBe(12); expect(w.jobs().filter((j) => j.kind === "post.step").length).toBe(12); for (const t of p.targets) w.in((c) => targetDone(c, c.t.targets.get(t.id)!, { externalId: t.id, link: null, at: c.now, source: "hub" })); expect(w.as(harry, "post.get", { id: p.id }).state).toBe("done");
  });
});

describe("words before there is a post", () => {
  it("one account can have its own, the rest follow, and the post gets what was shown", () => {
    const { w, v, a, send } = ready(["youtube", "tiktok"]);
    w.as(claude, "words.save", { videoId: v.id, accounts: [{ accountId: a.tiktok.id, words: { caption: "Only for TikTok" } }, { accountId: a.youtube.id, options: { visibility: "unlisted", category: "17" } }] });
    const saved = w.as(harry, "words.get", { videoId: v.id }).accounts; expect(saved[a.tiktok.id]).toMatchObject({ words: { caption: "Only for TikTok" }, options: null, label: "Mikey's Claude" }); expect(saved[a.youtube.id]!.options).toEqual({ visibility: "unlisted" });
    w.as(harry, "words.save", { videoId: v.id, words: { hashtags: ["laliga"] } }); const first = w.as(harry, "words.first", { videoId: v.id, accountIds: [a.tiktok.id, a.youtube.id] }); expect(first[a.tiktok.id]).toMatchObject({ caption: "Only for TikTok", hashtags: ["laliga"] }); expect(first[a.youtube.id]).toMatchObject({ caption: "Who is still there?" });
    const p = send(); expect(p.targets.find((t) => t.accountId === a.tiktok.id)!.text.text).toBe("Only for TikTok\n#laliga"); expect(p.targets.find((t) => t.accountId === a.youtube.id)!.options).toEqual({ ai: false, category: "17", notify: true, visibility: "unlisted" });
    w.as(harry, "words.save", { videoId: v.id, accounts: [{ accountId: a.tiktok.id, words: null }, { accountId: a.youtube.id, options: null }] }); expect(w.as(harry, "words.get", { videoId: v.id }).accounts).toEqual({});
  });
  it("words that end up the same as usual are not kept, and an emptied box stays empty", () => {
    const { w, v, a } = ready(["tiktok"]), usual = w.as(harry, "words.first", { videoId: v.id, accountIds: [a.tiktok.id] })[a.tiktok.id]!;
    w.as(harry, "words.save", { videoId: v.id, accounts: [{ accountId: a.tiktok.id, words: usual }] }); expect(w.as(harry, "words.get", { videoId: v.id }).accounts).toEqual({});
    w.as(harry, "words.save", { videoId: v.id, accounts: [{ accountId: a.tiktok.id, words: { hashtags: [] } }] }); expect(w.as(harry, "words.first", { videoId: v.id, accountIds: [a.tiktok.id] })[a.tiktok.id]!.hashtags).toBeUndefined();
  });
  it("a draft follows the video's words until somebody changes that account", () => {
    const { w, v, a } = ready(["tiktok", "facebook_profile"]), p = w.as(claude, "post.prepare", { videoId: v.id, ...SIX }), text = (x: Platform) => w.as(harry, "post.get", { id: p.id }).targets.find((t) => t.accountId === a[x].id)!.text.text, id = p.targets.find((t) => t.accountId === a.tiktok.id)!.id;
    w.as(harry, "video.update", { id: v.id, title: "Real Madrid 2018: gone where?" }); expect(text("tiktok")).toMatch(/^Real Madrid 2018: gone where\?/);
    w.as(harry, "post.words", { targetId: id, words: { caption: "Mine" } }); w.as(harry, "words.save", { videoId: v.id, words: { caption: "New for all" } }); expect(text("tiktok")).toBe("Mine\n#football #ucl"); expect(text("facebook_profile")).toMatch(/New for all/);
    w.as(harry, "post.words", { targetId: id, reset: true }); expect(text("tiktok")).toMatch(/New for all/); w.as(harry, "words.save", { videoId: v.id, words: { caption: "Again" } }); expect(text("tiktok")).toMatch(/Again/);
  });
  it("changes one field without losing the others, and keeps typed words when a post is cancelled", () => {
    const { w, v, a } = ready(["youtube"]), p = w.as(harry, "post.prepare", { videoId: v.id, ...SIX }), t = p.targets[0]!; const q = w.as(harry, "post.words", { targetId: t.id, words: { title: "Shorter" }, options: { visibility: "private" } }).targets[0]!;
    expect(q.words).toMatchObject({ title: "Shorter", caption: "Who is still there?", hashtags: ["football", "ucl"] }); expect(q.options).toMatchObject({ visibility: "private", category: "17" });
    w.as(harry, "post.cancel", { id: p.id }); expect(w.as(harry, "words.get", { videoId: v.id }).accounts[a.youtube.id]).toMatchObject({ words: { title: "Shorter" }, options: { visibility: "private" } });
  });
});

describe("a yes is for what was on the screen", () => {
  it("the words a screen sends are the words that go out, whatever was saved in the meantime", () => {
    const { w, v, a } = ready(["tiktok", "youtube"]), shown = w.as(harry, "words.first", { videoId: v.id, accountIds: [a.tiktok.id, a.youtube.id] }); w.as(claude, "words.save", { videoId: v.id, words: { caption: "A chat wrote this" } });
    const p = w.as(harry, "post.send", { videoId: v.id, ...SIX, cover: null, accounts: [a.tiktok.id, a.youtube.id].map((id) => ({ accountId: id, words: shown[id]! })) }); for (const t of p.targets) { expect(t.words).toEqual(shown[t.accountId]); expect(t.text.text).not.toContain("A chat"); }
  });
  it("sending the usual words along does not cut an account loose: it still follows the video when the post comes back", () => {
    const { w, v, a, get } = ready(["tiktok", "youtube"]), shown = w.as(harry, "words.first", { videoId: v.id, accountIds: [a.tiktok.id, a.youtube.id] }), p = w.as(harry, "post.send", { videoId: v.id, ...SIX, accounts: [{ accountId: a.tiktok.id, words: shown[a.tiktok.id]! }, { accountId: a.youtube.id, words: { ...shown[a.youtube.id]!, title: "Another title" } }] });
    expect(p.targets.map((t) => t.edited)).toEqual([false, true]); w.as(helper, "post.move", { id: p.id, day: "2026-12-29", time: "18:00" }); w.as(helper, "words.save", { videoId: v.id, words: { caption: "New for everyone" } }); expect(get(p.id).targets.map((t) => t.words.caption?.includes("New for everyone"))).toEqual([true, false]);
  });
  it("another cover than the one shown: nothing is made", () => {
    const { w, v, a, cover, send } = ready(["tiktok"]); cover(helper); expect(() => send(harry, ["tiktok"], { cover: null })).toThrow("The cover changed while you were looking"); expect(w.as(harry, "posts.list", { videoId: v.id })).toEqual([]);
    const now = w.as(harry, "video.get", { id: v.id }).video.coverId; expect(send(harry, ["tiktok"], { cover: now }).video.coverId).toBe(now); expect(a.tiktok.id).toBeTruthy();
  });
  it("fixing a failed post and sending it again only works on the post as it was shown", () => {
    const { w, send, target, fail, get } = ready(["tiktok", "youtube"]), p = send(), t = target(p.id, "tiktok"); w.clock.now = AT_SIX + MIN; fail(p.id, "tiktok"); fail(p.id, "youtube"); const seen = get(p.id).print; expect(get(p.id)).toMatchObject({ state: "failed", yesGone: false });
    w.as(claude, "post.words", { targetId: target(p.id, "youtube").id, words: { title: "A chat's title" } }); expect(get(p.id).yesGone).toBe(true); expect(() => w.as(harry, "post.words", { targetId: t.id, words: { caption: "Fixed" }, seen })).toThrow("changed while you were looking"); expect(target(p.id, "tiktok").words.caption).not.toContain("Fixed");
    const r = w.as(harry, "post.words", { targetId: t.id, words: { caption: "Fixed" }, seen: get(p.id).print }); expect(w.as(harry, "post.retry", { targetId: t.id, seen: r.print }).targets.find((x) => x.id === t.id)).toMatchObject({ state: "waiting", words: { caption: "Fixed" } }); expect(get(p.id).yesGone).toBe(false);
  });
  it("an account that joins later gets the words that were shown for it", () => {
    const { w, a, v, send } = ready(["tiktok", "youtube"]), p = send(harry, ["tiktok"]), shown = w.as(harry, "words.first", { videoId: v.id, accountIds: [a.youtube.id] }); w.as(claude, "words.save", { videoId: v.id, words: { caption: "A chat wrote this" } });
    const r = w.as(harry, "post.accounts", { id: p.id, accountIds: [a.tiktok.id, a.youtube.id], words: shown }); expect(r.state).toBe("approved"); expect(r.targets.find((t) => t.accountId === a.youtube.id)!.words).toEqual(shown[a.youtube.id]);
  });
  it("says who sent a post back, also when it was an upload that finished later", () => {
    const { w, v, send, cover, get } = ready(["tiktok"]), p = send(); cover(helper); expect(get(p.id).state).toBe("draft"); expect(w.as(harry, "video.get", { id: v.id }).events.find((e) => e.kind === "post_back")).toMatchObject({ by: "u_help", via: "site", label: null, text: expect.stringContaining("the cover changed") });
    expect(w.as(harry, "video.get", { id: v.id }).events.find((e) => e.kind === "version_added")).toMatchObject({ by: "u_harry" });
  });
  it("a draft follows its account's own usual words, also when it is half made on a platform", () => {
    const { w, a, v, send, target, get } = ready(["tiktok"]), p = send(); w.db.run("UPDATE targets SET state='ready' WHERE postId=?", p.id); w.as(helper, "post.move", { id: p.id, day: "2026-12-29", time: "18:00" }); expect(get(p.id).state).toBe("draft");
    w.as(harry, "account.update", { id: a.tiktok.id, words: { hashtags: ["knowitball"] } }); expect(target(p.id, "tiktok")).toMatchObject({ state: "preparing", words: { hashtags: ["football", "ucl", "knowitball"] } }); w.as(harry, "words.save", { videoId: v.id, words: { caption: "Again" } }); expect(target(p.id, "tiktok").words.caption).toContain("Again");
  });
});

describe("which version goes out", () => {
  /** A video with version 1 approved or not, a draft made by the helper, and ways to add and approve more. */
  const two = (approved = true) => {
    const r = ready(["tiktok", "youtube"]), { w, v } = r, versions = () => w.as(harry, "video.get", { id: v.id }).versions, id = (n: number) => versions().find((x) => x.n === n)!.id, more = (n: number, yes = false) => { w.upload(mikey, v.id); if (yes) w.as(harry, "version.approve", { id: id(n) }); };
    if (approved) w.as(harry, "version.approve", { id: id(1) }); const draft = (extra: object = {}) => w.as(helper, "post.prepare", { videoId: v.id, ...SIX, ...extra });
    return { ...r, id, more, draft, n: (post: string) => r.get(post).version.n };
  };
  it("a post that waits for a yes moves to the newest approved version, and the yes is for that one", () => {
    const { w, draft, more, n, get, id } = two(), p = draft(), seen = get(p.id).print; expect(n(p.id)).toBe(1); more(2); expect(n(p.id)).toBe(1); w.as(harry, "version.approve", { id: id(2) }); expect(n(p.id)).toBe(2);
    expect(() => w.as(harry, "post.approve", { id: p.id, seen })).toThrow("This changed while you were looking at it"); expect(w.as(harry, "post.approve", { id: p.id, seen: get(p.id).print })).toMatchObject({ state: "approved", pinned: false, version: { n: 2 } });
  });
  it("not when somebody chose its version: in the post, or when it was made", () => {
    const { w, draft, more, n, id } = two(), p = draft(); more(2); w.as(mikey, "post.version", { id: p.id, versionId: id(2) }); more(3, true); expect(n(p.id)).toBe(2);
    const q = draft({ versionId: id(1) }); expect(q.pinned).toBe(true); more(4, true); expect([n(p.id), n(q.id)]).toEqual([2, 1]); w.as(mikey, "post.version", { id: q.id, versionId: id(4) }); more(5, true); expect([n(p.id), n(q.id)]).toEqual([2, 5]);
  });
  it("choosing a version for a post that still waits is not a yes to that version yet", () => {
    const { w, draft, more, id } = two(), p = draft(); more(2); const ok = (k: number) => w.in((c) => !!c.t.versions.get(id(k))!.approvedAt);
    w.as(harry, "post.version", { id: p.id, versionId: id(2) }); expect(ok(2)).toBe(false); w.as(harry, "post.approve", { id: p.id }); expect(ok(2)).toBe(true); more(3); w.as(harry, "post.version", { id: p.id, versionId: id(3) }); expect(ok(3)).toBe(true);
  });
  it("an upload nobody has said yes to changes nothing: a chat may be passing on a yes to the one it showed", () => {
    const { w, draft, more, n, id } = two(false), p = draft(); more(2); expect(n(p.id)).toBe(1); w.as(harry, "version.approve", { id: id(2) }); expect(n(p.id)).toBe(2);
  });
  it("a yes taken back from a version, or the version itself, takes the post back to the one before", () => {
    const { w, draft, more, n, id } = two(), p = draft(); more(2, true); expect(n(p.id)).toBe(2); w.as(harry, "version.unapprove", { id: id(2) }); expect(n(p.id)).toBe(1); w.as(harry, "version.approve", { id: id(2) }); expect(n(p.id)).toBe(2);
    w.as(mikey, "version.remove", { id: id(2) }); expect(n(p.id)).toBe(1); more(2); expect(() => w.as(mikey, "version.remove", { id: id(1) })).toThrow("This version is used in a post, so it stays."); w.as(mikey, "post.version", { id: p.id, versionId: id(2) }); expect(() => w.as(mikey, "version.remove", { id: id(2) })).toThrow("used in a post");
  });
  it("a post that has its yes stays what it was, until somebody changes it; sent back for a new yes, it uses the newest approved one", () => {
    const { w, send, more, n, stands, get } = two(), p = send(); more(2, true); expect(n(p.id)).toBe(1); expect(stands(p.id)).toBe(true); w.as(helper, "post.move", { id: p.id, day: "2026-12-29", time: "18:00" }); expect(get(p.id)).toMatchObject({ state: "draft", version: { n: 2 } });
  });
  it("half of it is out: the rest keeps the version that went out", () => {
    const { w, send, more, n, target, get } = two(), p = send(harry, ["tiktok", "youtube"]); w.in((c) => targetDone(c, target(p.id, "tiktok"), { externalId: null, link: null, at: c.now, source: "hand" })); expect(get(p.id).state).toBe("approved");
    w.as(helper, "post.words", { targetId: target(p.id, "youtube").id, words: { title: "Another" } }); expect(get(p.id).state).toBe("draft"); more(2, true); expect(n(p.id)).toBe(1);
  });
  it("another version was approved in the second before the press: nothing is made until it was looked at", () => {
    const { w, v, send, more, id } = two(), one = id(1); more(2, true); expect(() => send(harry, ["tiktok"], { versionId: one, approved: one })).toThrow("Another version was approved while you were looking at this one"); expect(w.as(harry, "posts.list", { videoId: v.id })).toEqual([]);
    expect(send(harry, ["tiktok"], { versionId: id(2), approved: id(2) })).toMatchObject({ pinned: false, version: { n: 2 } });
  });
});

describe("after the yes", () => {
  it("one word changed by Harry stays approved, by a helper or a chat it needs a new yes", () => {
    const { w, send, stands, target } = ready(["tiktok"]), p = send(), id = target(p.id, "tiktok").id; expect(w.as(mikey, "post.words", { targetId: id, words: { caption: "Better" } })).toMatchObject({ state: "approved", approvedBy: "u_mikey" }); expect(stands(p.id)).toBe(true);
    expect(w.as(helper, "post.words", { targetId: id, words: { caption: "Mine" } }).state).toBe("draft"); expect(w.events).toContain("post_back"); expect(w.jobs().map((j) => j.kind)).toContain("post.missed"); w.as(harry, "post.approve", { id: p.id }); expect(w.as(claude, "post.words", { targetId: id, options: { duet: false } }).state).toBe("draft");
  });
  it("the cover is part of the yes", () => {
    const { send, stands, get, cover, w, v } = ready(["tiktok"]), p = send(); cover(harry); expect(get(p.id).state).toBe("approved"); expect(stands(p.id)).toBe(true); cover(claude); expect(get(p.id).state).toBe("draft");
    w.as(harry, "post.approve", { id: p.id }); w.as(harry, "cover.clear", { videoId: v.id }); expect(stands(p.id)).toBe(true); expect(w.as(harry, "video.get", { id: v.id }).video.coverId).toBeNull();
  });
  it("says beforehand when YouTube has to pick a frame, and stays quiet where that is not so", () => {
    const says = (p: { problems: { text: string; level: string }[] }) => p.problems.filter((x) => /cover/.test(x.text)), draft = (r: ReturnType<typeof ready>, on: Platform[]) => r.w.as(harry, "post.prepare", { videoId: r.v.id, ...SIX, accounts: on.map((p) => ({ accountId: r.a[p].id })) });
    const one = ready(["youtube", "tiktok"]), p = draft(one, ["youtube", "tiktok"]); expect(says(p)).toEqual([{ level: "warn", where: "video", text: "It has no cover, so YouTube picks a frame by itself." }]); one.cover(harry); expect(says(one.get(p.id))).toEqual([]);
    // It never stops a post: a person may want it that way.
    const two = ready(["youtube", "tiktok"]), q = draft(two, ["tiktok"]); expect(says(q)).toEqual([]); const r = ready(["youtube"]); expect(r.send().state).toBe("approved");
  });
  it("keeps what was made on the platform when the words, the time or the cover change, and compares it with them right away", () => {
    const { w, send, target, cover, get } = ready(["youtube"]), p = send(), id = target(p.id, "youtube").id, begun = () => { w.in((c) => c.t.targets.patch(id, { step: { file: "old" }, state: "ready" })); w.db.run("UPDATE jobs SET runAt=? WHERE kind='post.step'", AT_SIX); };
    const looks = () => { expect(target(p.id, "youtube")).toMatchObject({ state: "preparing", step: { file: "old" } }); expect(w.jobs().map((j) => [j.kind, j.runAt]).filter(([k]) => /^post\.(step|hold|tidy)$/.test(String(k)))).toEqual([["post.step", w.clock.now]]); };
    begun(); w.as(harry, "post.words", { targetId: id, words: { title: "New" } }); looks(); begun(); w.as(harry, "post.move", { id: p.id, day: "2026-12-29", time: "09:00" }); looks(); begun(); cover(harry); looks();
    // Without a yes nothing goes on. All that is left to do is to take the platform's own timer off.
    begun(); w.as(helper, "post.words", { targetId: id, words: { title: "Newer" } }); expect(get(p.id).state).toBe("draft"); expect(target(p.id, "youtube").step).toEqual({ file: "old" }); expect(w.jobs().map((j) => j.kind).filter((k) => k.startsWith("post.")).sort()).toEqual(["post.hold", "post.missed"]);
    w.as(harry, "post.cancel", { id: p.id }); expect(w.jobs().map((j) => j.kind).filter((k) => k.startsWith("post."))).toEqual(["post.tidy"]);
  });
  it("skipping the by-hand one leaves the yes for the others alone", () => {
    const { w, send, stands, target, get } = ready(), p = send(); w.as(helper, "post.handSkip", { targetId: target(p.id, "facebook_profile").id }); expect(stands(p.id)).toBe(true); expect(get(p.id)).toMatchObject({ state: "approved", approvedBy: "u_harry" }); expect(() => w.as(harry, "post.handSkip", { targetId: target(p.id, "facebook_profile").id })).toThrow(/nothing to skip/);
  });
  it("an upload that fails early leaves the post scheduled, and it can still be moved, fixed and tried again", () => {
    const { w, send, fail, get, target, stands } = ready(["youtube", "tiktok"]), p = send(); w.clock.now = AT_SIX - 2 * HOUR; fail(p.id, "youtube", "YouTube refused the title."); expect(get(p.id).state).toBe("approved"); expect(w.as(harry, "today", {}).failed.map((x) => x.id)).toEqual([p.id]);
    w.as(harry, "post.words", { targetId: target(p.id, "youtube").id, words: { title: "Fixed" } }); expect(stands(p.id)).toBe(true); expect(w.as(helper, "post.retry", { targetId: target(p.id, "youtube").id }).targets[0]!.state).toBe("waiting"); expect(w.as(harry, "post.move", { id: p.id, day: "2026-12-28", time: "19:00" }).state).toBe("approved");
  });
  it("a by-hand post done before its time leaves the rest scheduled", () => { const { w, send, target, get } = ready(["tiktok", "facebook_profile"]), p = send(); w.as(harry, "post.handDone", { targetId: target(p.id, "facebook_profile").id }); expect(get(p.id).state).toBe("approved"); w.clock.now = AT_SIX; expect(w.as(harry, "post.cancel", { id: p.id })).toEqual({ ok: true }); expect(get(p.id).state).toBe("done"); });
  it("nothing can be changed in the second it goes out, whatever the post says", () => {
    const { w, a, send, target } = ready(["tiktok", "facebook_profile"]), p = send(), id = target(p.id, "tiktok").id; w.in((c) => c.t.targets.patch(id, { state: "sending" }));
    for (const f of [() => w.as(harry, "post.move", { id: p.id, day: "2026-12-29", time: "09:00" }), () => w.as(harry, "post.words", { targetId: id, words: { caption: "x" } }), () => w.as(harry, "post.cancel", { id: p.id }), () => w.as(harry, "post.handSkip", { targetId: id }), () => w.as(harry, "post.accounts", { id: p.id, accountIds: [a.tiktok.id] })]) expect(f).toThrow(/going out right now/);
    w.db.run("UPDATE posts SET state='cancelled' WHERE id=?", p.id); w.in((c) => targetDone(c, c.t.targets.get(id)!, { externalId: "1", link: null, at: c.now, source: "hub" })); expect(w.as(harry, "post.get", { id: p.id }).state).toBe("done");
  });
  it("a video is ready to upload again when its only post is taken away", () => { const { w, v, send, target } = ready(["facebook_profile"]); send(); const id = w.as(harry, "posts.list", { videoId: v.id })[0]!.id; w.as(harry, "post.handSkip", { targetId: target(id, "facebook_profile").id }); expect(w.as(harry, "post.get", { id }).state).toBe("cancelled"); expect(w.as(harry, "video.get", { id: v.id }).video.stage).toBe("ready"); });
  it("finds a post by the id of one of its accounts, as a phone message does", () => { const { w, send, target } = ready(["facebook_profile"]), p = send(); expect(w.as(viewer, "post.get", { id: target(p.id, "facebook_profile").id }).id).toBe(p.id); });
});

describe("when it did not go out", () => {
  it("in time, the old yes still counts", () => { const { w, send, out, fail, target, get } = ready(["youtube", "tiktok"]), p = send(); w.clock.now = AT_SIX + MIN; out(p.id, "youtube"); fail(p.id, "tiktok"); expect(get(p.id).state).toBe("part"); expect(w.as(claude, "post.retry", { targetId: target(p.id, "tiktok").id }).state).toBe("sending"); expect(w.jobs().find((j) => j.kind === "post.step")!.runAt).toBe(w.clock.now); });
  it("hours later the failed one goes again as a post of its own, so what happened stays true", () => {
    const { w, send, out, fail, target, get } = ready(["youtube", "tiktok"]), p = send(), id = target(p.id, "tiktok").id; w.clock.now = AT_SIX + MIN; out(p.id, "youtube"); fail(p.id, "tiktok"); w.clock.now = AT_SIX + TOO_LATE + MIN;
    expect(() => w.as(claude, "post.retry", { targetId: id })).toThrow(/more than 3 hours late/); expect(() => w.as(helper, "post.retry", { targetId: id })).toThrow(/needs a new time and a new yes/);
    const q = w.as(harry, "post.retry", { targetId: id, day: "2026-12-29", time: "09:00" }); expect(q.id).not.toBe(p.id); expect(q).toMatchObject({ state: "approved", approvedBy: "u_harry" }); expect(q.targets.map((t) => t.id)).toEqual([id]); expect(get(p.id)).toMatchObject({ state: "done", at: AT_SIX }); expect(get(p.id).targets.length).toBe(1); expect(w.as(harry, "video.get", { id: p.videoId }).posts.length).toBe(2);
  });
  it("when nothing went out the same post goes again, one account or all of them", () => {
    const { w, send, fail, target, get } = ready(["youtube", "tiktok"]), p = send(); w.clock.now = AT_SIX + 4 * HOUR; fail(p.id, "youtube"); fail(p.id, "tiktok"); expect(get(p.id).state).toBe("failed"); const q = w.as(harry, "post.retry", { targetId: target(p.id, "tiktok").id, all: true });
    expect(q).toMatchObject({ id: p.id, at: w.clock.now }); expect(q.targets.map((t) => t.state)).toEqual(["waiting", "waiting"]);
  });
  it("moving a failed post is trying again: scheduled when Harry does it, back for a yes when a helper does", () => {
    const { w, send, fail, target, get } = ready(["tiktok"]), p = send(); w.clock.now = AT_SIX + MIN; fail(p.id, "tiktok"); expect(w.as(helper, "post.move", { id: p.id, day: "2026-12-29", time: "09:00" }).state).toBe("draft"); expect(target(p.id, "tiktok")).toMatchObject({ state: "waiting", error: null });
    w.as(harry, "post.approve", { id: p.id }); w.clock.now = Date.parse("2026-12-29T09:01:00Z"); fail(p.id, "tiktok"); expect(w.as(harry, "post.move", { id: p.id, day: "2026-12-29", time: "12:00" }).state).toBe("approved"); expect(get(p.id).targets[0]!.state).toBe("waiting");
  });
  it("other words need a new yes, and pressing Try again as Harry gives it", () => {
    const { w, send, fail, target } = ready(["tiktok"]), p = send(), id = target(p.id, "tiktok").id; w.clock.now = AT_SIX + MIN; fail(p.id, "tiktok"); w.as(helper, "post.words", { targetId: id, words: { caption: "Other" } }); expect(() => w.as(helper, "post.retry", { targetId: id })).toThrow(/needs a new yes/); expect(w.as(harry, "post.retry", { targetId: id, seen: w.as(harry, "post.get", { id: p.id }).print })).toMatchObject({ approvedBy: "u_harry" }); expect(target(p.id, "tiktok").words.caption).toBe("Other");
  });
  it("a yes and a new time in one press, for a draft whose time went by", () => {
    const { w, v } = ready(["tiktok"]), p = w.as(claude, "post.prepare", { videoId: v.id, ...SIX }); w.clock.now = AT_SIX + HOUR; const late = w.as(harry, "post.get", { id: p.id }); expect(late.missed).toBe(true); expect(() => w.as(harry, "post.approve", { id: p.id })).toThrow(/time has gone by/); expect(w.as(harry, "post.approve", { id: p.id, day: "2026-12-29", time: "09:00" })).toMatchObject({ state: "approved", at: Date.parse("2026-12-29T09:00:00Z") });
  });
  it("a by-hand post that is due can be moved, and its words fixed by someone who may approve", () => {
    const { w, send, target, get, stands } = ready(["facebook_profile"]), p = send(), id = target(p.id, "facebook_profile").id; w.clock.now = AT_SIX; w.in((c) => targetByHand(c, target(p.id, "facebook_profile"))); expect(get(p.id)).toMatchObject({ state: "sending" }); expect(() => w.as(helper, "post.words", { targetId: id, words: { caption: "x" } })).toThrow(/already under way/);
    expect(w.as(harry, "post.words", { targetId: id, words: { caption: "Better" } }).targets[0]).toMatchObject({ state: "hand" }); expect(stands(p.id)).toBe(true); expect(w.as(harry, "post.move", { id: p.id, day: "2026-12-29", time: "09:00" })).toMatchObject({ state: "approved" }); expect(target(p.id, "facebook_profile").state).toBe("waiting");
  });
});

describe("posted without the hub", () => {
  it("joins a post the hub had already found to its video, and never counts it twice", () => {
    const { w, v, a } = ready(["youtube"]); w.hub("sync.save", { accountId: a.youtube.id, posts: [{ externalId: "abcdefghijk", title: "Something", at: START - DAY, kind: "short", numbers: { views: 10 } }] });
    const link = "https://www.youtube.com/shorts/abcdefghijk", r = w.as(harry, "post.log", { accountId: a.youtube.id, videoId: v.id, link }); expect(r).toMatchObject({ videoId: v.id, source: "found", views: 10 }); w.as(harry, "post.log", { accountId: a.youtube.id, videoId: v.id, link }); expect(w.as(harry, "video.get", { id: v.id }).published.length).toBe(1);
    const other = w.as(harry, "video.create", { title: "Other" }); expect(() => w.as(harry, "post.log", { accountId: a.youtube.id, videoId: other.id, link })).toThrow(/already in the hub/);
  });
  it("is one post for one video on one account, until somebody says it went up again. A link goes to the one without", () => {
    const { w, v, a } = ready(["tiktok", "youtube"]), log = (o: object = {}) => w.as(harry, "post.log", { accountId: a.tiktok.id, videoId: v.id, ...o }), out = () => w.as(harry, "video.get", { id: v.id }).published, one = log(), link = "https://www.tiktok.com/@x/video/7300000000000000001"; expect(() => log()).toThrow(`${v.code} ${v.title} is on ${a.tiktok.name} already, since today, 10:00.`); expect(() => log({ at: START - 9 * DAY })).toThrow("Write it down again only if it went up there a second time.");
    expect(log({ link })).toMatchObject({ id: one.id, link }); expect(() => log({ link: "https://www.tiktok.com/@x/video/7300000000000000002" })).toThrow(/already, since/); expect(log({ link })).toMatchObject({ id: one.id }); expect(out()).toHaveLength(1); expect(log({ again: true, at: START - MIN }).id).not.toBe(one.id); expect(out()).toHaveLength(2);
    // Gone from the platform is not there any more, so the next one is a new post and nobody is asked.
    w.db.run("UPDATE published SET goneAt=1"); log(); expect(out()).toHaveLength(1); expect(() => w.as(harry, "post.log", { accountId: a.youtube.id, videoId: v.id, link })).toThrow(`That is a link to TikTok, and ${a.youtube.name} is on YouTube.`);
    // Without a video, the same title within a day and a half is the same post. A weekly one with the same name is not.
    const t = { accountId: a.tiktok.id, title: "Who is it?" }; w.as(harry, "post.log", t); expect(() => w.as(harry, "post.log", { ...t, title: "who is it? " })).toThrow('"Who is it?" is on '); w.as(harry, "post.log", { ...t, at: START - 7 * DAY });
  });
  it("can take out what somebody typed in by mistake, and nothing that really went out", () => {
    const { w, v, a } = ready(["tiktok", "youtube"]), stage = () => w.as(harry, "video.get", { id: v.id }).video.stage, one = w.as(harry, "post.log", { accountId: a.youtube.id, videoId: v.id }), remove = (id: string, who = claude) => w.as(who, "published.remove", { id }); expect(stage()).toBe("posted"); w.as(harry, "published.numbers", { id: one.id, views: 900 }); expect(remove(one.id)).toEqual({ ok: true });
    // Nothing went out, so it stands where it stood. What the record said stays in the history.
    expect(stage()).toBe("review"); expect(w.db.all("SELECT * FROM snaps")).toEqual([]); expect(w.as(harry, "video.get", { id: v.id }).events[0]).toMatchObject({ kind: "hand_undone", accountId: a.youtube.id, data: { views: 900, link: null } }); expect(() => remove(one.id)).toThrow("That is already gone."); expect(() => remove(w.as(harry, "post.log", { accountId: a.youtube.id, videoId: v.id }).id, viewer)).toThrow();
    // The platform names it too: then it is real.
    w.hub("sync.save", { accountId: a.youtube.id, posts: [{ externalId: "abcdefghijk", title: v.title, at: START, kind: "short", numbers: { views: 10 } }] }); const real = w.as(harry, "video.get", { id: v.id }).published[0]!; expect(real).toMatchObject({ source: "found", views: 10 }); expect(() => remove(real.id)).toThrow(`The hub saw that post on ${a.youtube.name} itself, so it can't be taken out. If it belongs to another video, tie it to that one.`);
    const linked = w.as(harry, "post.log", { accountId: a.tiktok.id, title: "With its link", link: "https://www.tiktok.com/@x/video/7300000000000000009" }); expect(linked.source).toBe("hand"); w.hub("sync.save", { accountId: a.tiktok.id, posts: [{ externalId: "7300000000000000009", title: "With its link", at: START, kind: "short" }] }); expect(() => remove(linked.id)).toThrow(/The hub saw that post on .* itself, so it can't be taken out\.$/);
    const b = ready(["tiktok"]), p = b.send(); b.w.clock.now = AT_SIX; b.out(p.id, "tiktok"); const ours = b.w.as(harry, "video.get", { id: b.v.id }).published[0]!; expect(ours.targetId).toBeTruthy(); expect(() => b.w.as(claude, "published.remove", { id: ours.id })).toThrow("That one belongs to a post made in the hub, so it can't be taken out."); expect(b.w.as(harry, "video.get", { id: b.v.id }).video.stage).toBe("posted");
  });
  it("puts a video back that was only thought to be out, when the post is tied to the right one", () => {
    const { w, v, a } = ready(["youtube"]), other = w.as(harry, "video.create", { title: "The other one" }), p = w.as(harry, "post.log", { accountId: a.youtube.id, videoId: v.id }), stage = (id: string) => w.as(harry, "video.get", { id }).video.stage; expect([stage(v.id), stage(other.id)]).toEqual(["posted", "idea"]);
    w.as(harry, "published.match", { id: p.id, videoId: other.id }); expect([stage(v.id), stage(other.id)]).toEqual(["review", "posted"]); w.as(harry, "published.match", { id: p.id, videoId: null }); expect(stage(other.id)).toBe("idea");
  });
  it("leaves out the accounts that already have the video when nobody says where", () => { const { w, v, a } = ready(["tiktok", "facebook_profile"]); w.as(harry, "post.log", { accountId: a.tiktok.id, videoId: v.id }); expect(w.as(claude, "post.prepare", { videoId: v.id }).targets.map((t) => t.accountId)).toEqual([a.facebook_profile.id]); });
});

describe("the calendar", () => {
  it("shows posts with their views, posts from elsewhere, plans and drafts without a time, each once", () => {
    const { w, a, v, send, out } = ready(["tiktok"]), p = send(); w.clock.now = AT_SIX; out(p.id, "tiktok"); w.db.run("UPDATE published SET views=1234 WHERE videoId=?", v.id); w.as(harry, "post.log", { accountId: a.tiktok.id, title: "From my phone", link: "https://example.com/1" });
    const plan = w.as(harry, "video.create", { title: "Plan only", planDate: "2026-12-30" }), loose = w.as(harry, "video.create", { title: "No time yet" }); w.upload(harry, loose.id); w.as(claude, "post.prepare", { videoId: loose.id, accounts: [{ accountId: a.tiktok.id }] });
    const r = w.as(viewer, "calendar.range", { from: "2026-12-28", to: "2027-01-03" }); expect(r.posts.map((x) => x.id)).toEqual([p.id]); expect(r.numbers[r.posts[0]!.targets[0]!.id]!.views).toBe(1234); expect(r.out.map((x) => x.title)).toEqual(["From my phone"]); expect(r.plans.map((x) => x.id)).toEqual([plan.id]); expect(r.loose.map((x) => x.video.id)).toEqual([loose.id]);
  });
  it("puts midnight and the clock changes on the right day", () => {
    const { w, a } = ready(["tiktok"]), days = (from: string, to: string) => { const r = w.as(harry, "calendar.range", { from, to }); return r.out.map((x) => `${x.title} ${w.in((c) => `${c.day(x.at)} ${c.clock(x.at)}`)}`); };
    w.clock.now = Date.parse("2027-04-10T10:00:00Z"); for (const [t, at] of [["last minute", "2027-03-27T23:59:00Z"], ["midnight", "2027-03-28T00:00:00Z"], ["after the jump", "2027-03-28T01:30:00Z"], ["late, summer time", "2027-03-28T22:59:00Z"], ["Monday already", "2027-03-28T23:00:00Z"], ["first 01:30", "2026-10-25T00:30:00Z"], ["second 01:30", "2026-10-25T01:30:00Z"], ["autumn end", "2026-10-25T23:59:00Z"]] as const) w.as(harry, "post.log", { accountId: a.tiktok.id, title: t, at: Date.parse(at) });
    expect(days("2027-03-28", "2027-03-28")).toEqual(["midnight 2027-03-28 00:00", "after the jump 2027-03-28 02:30", "late, summer time 2027-03-28 23:59"]); expect(days("2027-03-29", "2027-03-29")).toEqual(["Monday already 2027-03-29 00:00"]); expect(days("2026-10-25", "2026-10-25")).toEqual(["first 01:30 2026-10-25 01:30", "second 01:30 2026-10-25 01:30", "autumn end 2026-10-25 23:59"]);
  });
  it("counts what is out, on its way and only planned against the week's target", () => {
    expect(goalsOf([{ id: "a", target: { short: 7, long: 0 } }, { id: "b", target: null }], [{ accountId: "a", kind: "short" }, { accountId: "a", kind: "long" }, { accountId: "b", kind: "short" }], [{ accountId: "a", kind: "short" }])).toEqual([{ accountId: "a", kind: "short", want: 7, have: 1, soon: 1 }]);
  });
});

describe("what the calendar draws", () => {
  const tz = "Europe/London", range = (w: ReturnType<typeof world>, from: string, to: string) => w.as(viewer, "calendar.range", { from, to }), lists = (w: ReturnType<typeof world>) => { const l = w.as(viewer, "accounts.list", {}); return [l.accounts, l.groups.find((g) => l.accounts.some((a) => a.groupId === g.id))?.id] as const; };
  it("shows whole weeks from Monday, over the clock changes, New Year and a four and a six week month", () => {
    expect(spanOf("week", "2027-03-28")).toEqual({ from: "2027-03-22", to: "2027-03-28" }); expect(spanOf("week", "2026-10-25")).toEqual({ from: "2026-10-19", to: "2026-10-25" }); expect(daysIn("2027-03-22", "2027-03-28")).toHaveLength(7); expect(daysIn("2026-12-28", "2027-01-03").slice(3, 5)).toEqual(["2026-12-31", "2027-01-01"]);
    expect(spanOf("month", "2027-02-14")).toEqual({ from: "2027-02-01", to: "2027-02-28" }); expect(spanOf("month", "2027-05-31")).toEqual({ from: "2027-04-26", to: "2027-06-06" }); expect(new Set(daysIn("2027-03-01", "2027-04-04")).size).toBe(35);
    expect([step("week", "2027-03-28", 1), step("week", "2027-03-28", -1), step("month", "2026-12-31", 1), step("month", "2027-01-31", -1), step("month", "2027-01-31", 1), step("month", "2027-03-31", -1)]).toEqual(["2027-03-29", "2027-03-15", "2027-01-01", "2026-12-01", "2027-02-01", "2027-02-01"]);
    expect([titleOf("week", "2026-12-30", "2026-12-25"), titleOf("month", "2027-02-01", "2026-12-25")]).toEqual(["Mon 28 Dec to Sun 3 Jan", "February 2027"]);
  });
  it("one video on one day is one thing, with its views added up; the same account twice is two things", () => {
    const { w, a, v } = ready(["tiktok", "youtube", "facebook_profile"]), log = (platform: "tiktok" | "youtube" | "facebook_profile", title: string, more: object = {}) => w.as(harry, "post.log", { accountId: a[platform].id, title, ...more }); w.clock.now = AT_SIX;
    log("tiktok", "Who is it?"); log("youtube", "who is it? "); log("tiktok", "Who is it?", { at: AT_SIX - MIN, link: "https://example.com/again", again: true }); log("facebook_profile", "Real Madrid", { videoId: v.id }); w.db.run("UPDATE published SET views=100 WHERE accountId<>?", a.youtube.id);
    const items = itemsOf(range(w, "2026-12-28", "2026-12-28"), ...lists(w), tz, "2026-12-28"), who = items.filter((i) => i.title.toLowerCase().includes("who is it")); expect(who.map((i) => i.accounts.length).sort()).toEqual([1, 2]); expect(who.map((i) => i.views)).toEqual([100, 100]); expect(items.find((i) => i.videoId === v.id)).toMatchObject({ code: "001", views: 100, accounts: [{ platform: "facebook_profile" }] });
  });
  it("puts every kind of thing on its day, in order, in plain words, and filters by format, person and account", () => {
    const { w, a, send } = ready(["tiktok", "facebook_profile"]), post = send(), plan = w.as(harry, "video.create", { title: "An idea", kind: "static", who: mikey.personId, planDate: "2026-12-28", planTime: "09:00", planAccounts: [a.facebook_profile.id] }), any = w.as(harry, "video.create", { title: "Some time", planDate: "2026-12-28" }), done = w.as(harry, "video.create", { title: "Ready", planDate: "2026-12-29" }); w.upload(harry, done.id); w.as(harry, "version.approve", { id: w.as(harry, "video.get", { id: done.id }).versions[0]!.id });
    const items = itemsOf(range(w, "2026-12-28", "2027-01-03"), ...lists(w), tz, "2026-12-28"); expect(items.map((i) => [i.title, i.day, i.clock, i.said.word])).toEqual([["An idea", "2026-12-28", "09:00", "Idea"], [post.video.title, "2026-12-28", "18:00", "Scheduled"], ["Some time", "2026-12-28", null, "Idea"], ["Ready", "2026-12-29", null, "Not scheduled"]]); expect(items[1]!.hands).toEqual(["My facebook_profile"]);
    const only = (x: object) => items.filter((i) => fits(i, { kind: "", who: "", acc: null, ...x })).map((i) => i.title); expect(only({ kind: "static" })).toEqual(["An idea"]); expect(only({ who: mikey.personId })).toEqual(["An idea"]); expect(only({ acc: [a.tiktok.id] })).toEqual([post.video.title, "Some time", "Ready"]); expect(only({})).toHaveLength(4);
    expect(itemsOf(range(w, "2026-12-28", "2026-12-28"), ...lists(w), tz, "2026-12-29").find((i) => i.videoId === plan.id)!.said.word).toBe("Its day has gone by"); expect(any.planTime).toBeNull();
  });
  it("counts a week against each target, and names the days when nothing goes out", () => {
    const { w, a, v, send } = ready(["tiktok"]); w.as(harry, "account.update", { id: a.tiktok.id, target: { short: 7 } }); send(); w.as(harry, "video.create", { title: "Only an idea", planDate: "2026-12-30", planAccounts: [a.tiktok.id] }); const two = w.as(harry, "video.create", { title: "A draft" }); w.upload(harry, two.id); w.as(claude, "post.prepare", { videoId: two.id, day: "2026-12-31", time: "18:00", accounts: [{ accountId: a.tiktok.id }] });
    const r = range(w, "2026-12-28", "2027-01-03"), goals = () => goalsFor(range(w, "2026-12-28", "2027-01-03"), ...lists(w)); expect(goals()).toEqual([{ accountId: a.tiktok.id, kind: "short", want: 7, have: 1, soon: 2 }]); expect(quietDays(daysIn("2026-12-28", "2027-01-03"), itemsOf(r, ...lists(w), tz, "2026-12-29"), "2026-12-29")).toEqual(["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
    w.as(harry, "post.cancel", { id: w.as(harry, "posts.list", { videoId: v.id })[0]!.id }); expect(goals()[0]).toMatchObject({ have: 0 });
  });
  it("a post can be moved until part of it is out, and not in the moment it is sent", () => {
    const { w, send, get, target, out, fail } = ready(["tiktok", "youtube"]), id = send().id; expect(canMove(get(id), START)).toBe(true); w.in((c) => c.t.targets.patch(target(id, "tiktok").id, { state: "sending" })); expect(canMove(get(id), AT_SIX)).toBe(false);
    w.clock.now = AT_SIX; w.in((c) => c.t.targets.patch(target(id, "tiktok").id, { state: "waiting" })); fail(id, "youtube"); expect(canMove(get(id), AT_SIX)).toBe(true); out(id, "tiktok"); expect(canMove(get(id), AT_SIX)).toBe(false);
  });
});

describe("good times", () => {
  const tz = "Europe/London", now = Date.parse("2026-12-28T10:00:00Z"), said = (o: Parameters<typeof nextSlots>[0]) => nextSlots(o).map((s) => `${s.day} ${s.clock}`);
  it("reads every time in the rulebooks", () => {
    for (const b of books) { const t = readTimes(b.times.best); expect(t.length, `${b.platform}/${b.kind}`).toBeGreaterThan(0); for (const s of t) expect(s.to).toBeGreaterThanOrEqual(s.from); }
    expect(readTimes(["17:00-21:00 Monday to Thursday"])).toEqual([{ days: [0, 1, 2, 3], from: 1020, to: 1260 }]); expect(readTimes(["16:00-00:00 Monday and Thursday"])).toEqual([{ days: [0, 3], from: 960, to: 1440 }]); expect(readTimes(["Friday 16:00", "after big matches", "weekend 11:00"])).toEqual([{ days: [4], from: 960, to: 960 }, { days: [5, 6], from: 660, to: 660 }]);
    const ids = new Set(books.map((b) => `${b.platform}/${b.kind}`)); for (const p of ["youtube", "instagram", "facebook_page", "facebook_profile", "tiktok", "x"] as const) for (const k of ["short", "long", "static"] as const) { const id = bookId(p, k); if (id) expect(ids.has(id), id).toBe(true); }
  });
  it("uses an account's own times, skips what has gone and what is taken", () => {
    const accounts = [{ id: "a", times: readTimes(["09:00", "18:00"]) }]; expect(said({ now, tz, accounts })).toEqual(["2026-12-28 18:00", "2026-12-29 09:00", "2026-12-29 18:00"]);
    expect(said({ now, tz, accounts, taken: [{ at: Date.parse("2026-12-28T18:20:00Z"), accounts: ["a"] }, { at: Date.parse("2026-12-29T09:00:00Z"), accounts: ["other"] }] })).toEqual(["2026-12-29 09:00", "2026-12-29 18:00", "2026-12-30 09:00"]);
  });
  it("from the rulebook, one time a day that suits most of the accounts, and one post in each stretch", () => {
    const accounts = [{ id: "a", times: readTimes(["17:00-21:00 Monday to Thursday"]) }, { id: "b", times: readTimes(["15:00-20:00"]) }], [one] = nextSlots({ now, tz, accounts }); expect(one).toMatchObject({ day: "2026-12-28", clock: "18:00", good: ["a", "b"] });
    expect(said({ now, tz, accounts, taken: [{ at: one!.at, accounts: ["a"] }], n: 1 })).toEqual(["2026-12-28 16:00"]); expect(said({ now, tz, accounts, taken: [{ at: one!.at, accounts: ["a", "b"] }], n: 1 })).toEqual(["2026-12-29 18:00"]); expect(said({ now, tz, accounts, from: "2027-01-02", n: 1 })).toEqual(["2027-01-02 17:00"]);
  });
  it("lands on the right clock when the clocks change", () => {
    const accounts = [{ id: "a", times: readTimes(["01:30", "18:00"]) }], spring = nextSlots({ now: Date.parse("2027-03-27T20:00:00Z"), tz, accounts, n: 2 }); expect(spring.map((s) => [s.day, s.clock, s.clock === clockOf(s.at, tz)])).toEqual([["2027-03-28", "02:30", true], ["2027-03-28", "18:00", true]]); expect(spring[1]!.at).toBe(Date.parse("2027-03-28T17:00:00Z"));
    const autumn = nextSlots({ now: Date.parse("2026-10-24T20:00:00Z"), tz, accounts, n: 2 }); expect(autumn.map((s) => s.clock)).toEqual(["01:30", "18:00"]); expect(autumn[1]!.at).toBe(Date.parse("2026-10-25T18:00:00Z")); expect(clockOf(momentOf("2027-03-28", "01:30", tz), tz)).toBe("02:30"); expect(clockOf(momentOf("2026-03-08", "02:30", "America/New_York"), "America/New_York")).toBe("03:30"); expect(momentOf("2026-10-25", "18:00", tz) - momentOf("2026-10-24", "18:00", tz)).toBe(25 * HOUR);
  });
});

describe("words at the exact limit", () => {
  const check = (platform: Platform, words: Parameters<typeof sentText>[2], kind: Kind = "short") => stops(checkTarget({ platform, name: "Mine", kind, how: "own", connected: true, words, files: [] })).map((p) => p.where), flag = "🏴󠁧󠁢󠁥󠁮󠁧󠁿", ball = "⚽", family = "👨‍👩‍👧";
  it("counts the way each place counts", () => {
    expect(pieces(`a${flag}${family}`)).toHaveLength(3); expect(xLength(ball.repeat(140))).toBe(280); expect(xLength(`${flag} ${family}`)).toBe(5); expect(xLength("see https://www.knowitball.co.uk/a/very/long/address?x=1 now")).toBe(31); expect(xLength("knowitball.co.uk")).toBe(23); expect(xLength("日本")).toBe(4);
    expect(check("x", { caption: ball.repeat(140) })).toEqual([]); expect(check("x", { caption: `${ball.repeat(140)}!` })).toEqual(["caption"]);
    const cap = `${"a".repeat(2198)}🔥`; expect(lengthFor("tiktok", cap)).toBe(2200); expect(check("tiktok", { caption: cap })).toEqual([]); expect(check("tiktok", { caption: `${cap}!` })).toEqual(["caption"]); expect(check("instagram", { caption: "a".repeat(2189), hashtags: ["football"] })).toEqual([]); expect(check("instagram", { caption: "a".repeat(2190), hashtags: ["football"] })).toEqual(["caption"]);
    expect(check("youtube", { title: "a".repeat(100) })).toEqual([]); expect(check("youtube", { title: `${"a".repeat(99)}🔥` })).toEqual(["title"]); expect(check("youtube", { title: "5 < 6" })).toEqual(["title"]); expect(check("youtube", { title: "a", tags: ["a b".repeat(100), "c".repeat(197)] })).toEqual([]); expect(check("youtube", { title: "a", tags: ["a b".repeat(100), "c".repeat(198)] })).toEqual(["tags"]);
  });
  it("what it fits by itself always goes through, whatever is typed", () => {
    const long = `${flag}${"Who is it? 🔥 ".repeat(400)}`;
    for (const p of ["youtube", "instagram", "tiktok", "x", "facebook_page"] as const) for (const k of ["short", "long", "static"] as const) for (const title of ["Short one", long.slice(0, 199), "x".repeat(200)]) for (const caption of [undefined, "Fine", long, "y".repeat(7000)]) {
      const w = fitWords({ title: title.replace(/[<>]/g, ""), caption, hashtags: ["football", "premierleague", "ucl"], link: "https://www.knowitball.co.uk" }, p, k, { hashtags: ["knowitball"], footer: "Play free at knowitball.co.uk" }), l = limitsFor(p, k), t = sentText(p, k, w); if (l.titleMax) expect(lengthFor(p, t.title), `${p} ${k} title`).toBeLessThanOrEqual(l.titleMax); if (l.captionMax) expect(lengthFor(p, t.text), `${p} ${k}`).toBeLessThanOrEqual(l.captionMax); if (caption) expect(t.text).toContain("Play free at knowitball.co.uk");
    }
  });
  it("knows what shows before somebody taps more", () => {
    const [seen, rest] = seenText("instagram", "short", { caption: `${"a".repeat(60)} b`, hashtags: ["x"] }).text; expect(seen.length).toBe(55); expect(seen + rest).toBe(`${"a".repeat(60)} b\n\n#x`); expect(seenText("instagram", "short", { caption: "One line\nTwo" }).text).toEqual(["One line", "\nTwo"]); expect(seenText("x", "short", { caption: "hello" }).text).toEqual(["hello", ""]); expect(seenText("youtube", "short", { title: "b".repeat(50) }).title.map((x) => x.length)).toEqual([40, 10]);
  });
  it("knows which kinds of file each place takes, and when a JPG puts it right", () => {
    const say = (platform: Platform, kind: Kind, type: string, more: { bytes?: number; how?: "own" | "hand" } = {}) => checkTarget({ platform, name: "Mine", kind, how: more.how ?? "own", connected: true, words: { title: "A", caption: "b" }, files: [{ type, bytes: more.bytes ?? 1e6, seconds: null, width: 1080, height: 1350 }] }).filter((p) => p.where === "video" && p.level === "stop").map((p) => `${p.text}${p.jpg ? " [JPG]" : ""}`);
    expect(say("instagram", "static", "image/png")).toEqual(["Instagram only takes JPG pictures. This one is a PNG. [JPG]"]); expect(say("instagram", "static", "image/jpeg")).toEqual([]);
    expect(say("tiktok", "static", "image/gif")).toEqual(["TikTok takes JPG, PNG or WebP pictures. This one is a GIF. [JPG]"]); expect(say("facebook_page", "static", "image/webp")[0]).toMatch(/This one is a WEBP\. \[JPG\]$/);
    for (const p of ["tiktok", "x", "facebook_page"] as const) expect(say(p, "static", "image/png")).toEqual([]);
    expect(say("tiktok", "short", "video/x-matroska")).toEqual(["TikTok takes MP4, MOV or WebM videos. This is an MKV."]); expect(say("x", "short", "video/webm")).toEqual(["X takes MP4 or MOV videos. This is a WEBM."]); expect(say("tiktok", "short", "video/webm")).toEqual([]); expect(say("youtube", "short", "video/x-matroska")).toEqual([]);
    for (const p of ["instagram", "facebook_page", "tiktok", "x"] as const) for (const t of ["video/mp4", "video/quicktime", "video/x-m4v"]) expect(say(p, "short", t)).toEqual([]);
    // Too big as well as the wrong kind is one thing to fix, and by hand a person sees it for themselves.
    expect(say("instagram", "static", "image/png", { bytes: 12e6 })).toHaveLength(1); expect(say("instagram", "static", "image/jpeg", { bytes: 12e6 })).toEqual(["The file is too big for Mine: 11 MB, and it takes 8 MB. [JPG]"]); expect(say("facebook_profile", "static", "image/webp", { how: "hand" })).toEqual([]);
  });
  it("counts hashtags wherever they are typed", () => { expect(hashtagsIn("#one two#three #four, http://x.com/#five #6 #7a")).toEqual(["#one", "#four", "#7a"]); expect(checkTarget({ platform: "youtube", name: "Mine", kind: "short", how: "own", connected: true, files: [], words: { title: "A", caption: Array.from({ length: 61 }, (_, i) => `#t${i}`).join(" ") } }).some((p) => p.where === "hashtags" && p.level === "stop")).toBe(true); });
});

describe("the small things each place has", () => {
  it("only shows a setting where it exists, and says in full what will be used", () => {
    expect(fullOptions("youtube", "short", "own", null)).toEqual({ visibility: "public", category: "17", notify: true, ai: false }); expect(fullOptions("tiktok", "short", "service", { duet: false, visibility: "private" })).toEqual({ comments: true, duet: false, stitch: true, ai: false }); expect(fullOptions("facebook_profile", "short", "hand", { ai: true })).toBeNull(); expect(settingsFor("tiktok", "static").map((s) => s.key)).toEqual(["comments"]);
  });
  it("refuses a setting a place doesn't have, instead of quietly leaving it out", () => {
    const { w, v, a, send, target } = ready(), to = (p: Platform, options: object) => send(harry, [p], { accounts: [{ accountId: a[p].id, options }] });
    expect(() => to("tiktok", { visibility: "private" })).toThrow('My tiktok has no setting for "Who can see it" on a short. Leave it out, or post there by hand.'); expect(() => to("facebook_profile", { ai: true })).toThrow(/is posted by hand, so "Made with AI" is set there/);
    expect(() => w.as(claude, "words.save", { videoId: v.id, accounts: [{ accountId: a.tiktok.id, options: { playlist: "PL1" } }] })).toThrow(/no setting for "Playlist"/); expect(w.as(harry, "posts.list", { videoId: v.id })).toEqual([]); expect(w.as(harry, "words.get", { videoId: v.id }).accounts).toEqual({});
    // Asking for what happens there anyway is fine, and so is what does exist.
    const p = send(harry, ["youtube", "tiktok"], { accounts: [{ accountId: a.youtube.id, options: { visibility: "private", playlist: "PL1" } }, { accountId: a.tiktok.id, options: { visibility: "public", ai: true } }] });
    expect(target(p.id, "youtube").options).toMatchObject({ visibility: "private", playlist: "PL1" }); expect(target(p.id, "tiktok").options).toEqual({ comments: true, duet: true, stitch: true, ai: true });
    expect(() => w.as(harry, "post.words", { targetId: target(p.id, "tiktok").id, options: { notify: false } })).toThrow(/Tell subscribers/); expect(w.as(harry, "post.get", { id: p.id }).state).toBe("approved");
  });
  it("picks the accounts that make sense for the format", () => { const acc = (id: string, platform: Platform, how: "own" | "hand", state: "ok" | "off" = "ok") => ({ id, groupId: "g", platform, how, state }), all = [acc("yt", "youtube", "own"), acc("fb", "facebook_profile", "hand"), acc("off", "tiktok", "own", "off"), { ...acc("other", "youtube", "own"), groupId: "h" }]; expect(usualOf({ kind: "short", planAccounts: null }, all, "g").map((x) => x.id)).toEqual(["yt", "fb"]); expect(usualOf({ kind: "static", planAccounts: null }, all, "g").map((x) => x.id)).toEqual(["fb"]); expect(usualOf({ kind: "short", planAccounts: ["other", "gone"] }, all, "g").map((x) => x.id)).toEqual(["other"]); expect(usualOf({ kind: "short", planAccounts: null }, all, "g", true).map((x) => x.id)).toEqual(["yt", "fb", "off"]); });
});
