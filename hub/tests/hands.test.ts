/** Whose hand it is: whose yes a chat passes on, what a bot may change, who a job is for, and what putting something away does. */
import { beforeEach, describe, expect, it } from "vitest";
import { onlyFor, type KeyJobId } from "../shared/jobs";
import { whoDid } from "../shared/lists";
import type { Actor } from "../worker/core/kit";
import { claude, harry, helper, mikey, START, trusted, viewer, world, type World } from "./world";

const bot = (job: KeyJobId, label: string, canApprove = false): Actor => ({ ...harry, via: "bot", label, only: onlyFor(job), canApprove });
const grok = bot("social", "Grok", true), game = bot("game", "Game-dev"), scout = bot("scout", "Lookout"), maker: Actor = { ...bot("maker", "Mikey-computer"), personId: "u_mikey", name: "Mikey" };
const names: Record<string, string> = { u_harry: "Harry", u_mikey: "Mikey", u_help: "Sam", hub: "The hub" }, person = (id: string) => names[id] ?? "?";
let w: World, group: string, page: string;
beforeEach(() => { w = world(); group = w.as(harry, "group.save", { name: "Knowitball" }).id; page = w.as(harry, "account.add", { groupId: group, platform: "practice", name: "Practice" }).id; });
const video = (title: string, more: object = {}) => w.as(harry, "video.create", { title, kind: "short", ...more }), last = (kind: string) => w.as(harry, "events.list", { kinds: [kind] })[0]!;
const post = (videoId: string, o: object = {}) => w.as(claude, "post.prepare", { videoId, at: START + 3600_000, accounts: [{ accountId: page, words: { caption: "The good words" } }], ...o });
const words = (kind: "hook" | "series" | "audience") => w.as(harry, "basics", {}).choices[kind];

describe("whose yes it is", () => {
  it("a bot for the whole team says whose, and the post then has that person's yes", () => {
    const v = video("The slip"); w.upload(harry, v.id); const p = post(v.id);
    expect(() => w.as(grok, "post.approve", { id: p.id, said: "go for it" })).toThrow('Say whose yes it is: "from" is Harry or Mikey.'); expect(w.as(harry, "post.get", { id: p.id }).state).toBe("draft");
    const done = w.as(grok, "post.approve", { id: p.id, said: "go for it", from: "mikey", seen: p.print }); expect(done).toMatchObject({ state: "approved", approvedBy: "u_mikey", approvedHow: 'passed on by Grok: "go for it"' }); expect(w.as(harry, "video.get", { id: v.id }).versions[0]).toMatchObject({ approvedBy: "u_mikey" });
    const e = last("post_approved"); expect(e).toMatchObject({ by: "u_mikey", via: "bot", label: "Grok" }); expect(whoDid(e, person)).toBe("Mikey (through Grok)"); expect(whoDid(last("version_approved"), person)).toBe("Mikey (through Grok)");
  });
  it("but never of somebody who can't say yes, or of a name nobody here has", () => {
    const v = video("The slip"); w.upload(harry, v.id); const p = post(v.id); for (const [from, why] of [["Sam", "Sam can't say yes to posts here. Harry or Mikey can."], ["Vee", "Vee can't say yes to posts here. Harry or Mikey can."], ["Dave", "There is nobody called Dave here. People here: Harry, Mikey, Sam, Vee."], ["  ", "Say whose yes it is"]] as const) expect(() => w.as(grok, "post.approve", { id: p.id, said: "yes", from }), from).toThrow(why);
    expect(() => w.as(grok, "post.approve", { id: p.id, from: "Mikey" })).toThrow(/own words/); expect(() => w.as({ ...grok, canApprove: false }, "post.approve", { id: p.id, said: "yes", from: "Mikey" })).toThrow(/A person has to say yes/); expect(w.as(harry, "post.get", { id: p.id }).state).toBe("draft");
    w.hub("people.set", { space: { id: "sp1", handle: "knowitball", name: "Knowitball", colour: "#14432a", tz: "Europe/London" }, people: [{ id: "u_harry", name: "Harry", colour: "#1f7a4a", role: "owner", canApprove: true }] }); expect(() => w.as(grok, "post.approve", { id: p.id, said: "yes", from: "Mikey" })).toThrow(/Mikey/); // He left.
  });
  it("any other chat only passes on the yes of the person it belongs to", () => {
    const v = video("The slip"); w.upload(harry, v.id); const p = post(v.id), r = w.as(harry, "video.get", { id: v.id }).versions[0]!.id;
    expect(() => w.as(trusted, "post.approve", { id: p.id, said: "yes", from: "Harry" })).toThrow("You can only pass on Mikey's own yes. Harry says it on the site."); expect(() => w.as(trusted, "version.approve", { id: r, said: "yes", from: "Harry" })).toThrow("You can only pass on Mikey's own yes."); expect(w.as(trusted, "post.approve", { id: p.id, said: "yes", from: "Mikey", seen: p.print })).toMatchObject({ approvedBy: "u_mikey" });
  });
  it("a version the same way", () => { const v = video("The slip"), r = w.upload(harry, v.id); expect(() => w.as(grok, "version.approve" as "post.approve", { id: r.id, said: "yes" } as never)).toThrow(/isn't allowed/); expect(w.as({ ...trusted, only: ["look", "team", "version.approve"] }, "version.approve", { id: r.id, said: "love it", from: "Harry" })).toMatchObject({ approvedBy: "u_harry", approvedVia: 'passed on by Mikey\'s Claude: "love it"' }); });
  it("names the person first, whoever's chat it was", () => {
    const e = (by: string, via: string, label: string | null, kind = "changed") => whoDid({ by, via, label, kind }, person);
    expect(e("u_harry", "site", null)).toBe("Harry"); expect(e("u_harry", "claude", null)).toBe("Harry's Claude"); expect(e("u_harry", "claude", "Harry's Claude")).toBe("Harry's Claude"); expect(e("u_harry", "claude", "Harry-phone")).toBe("Harry (through Harry-phone)"); expect(e("u_harry", "bot", "Grok")).toBe("Grok"); expect(e("u_mikey", "claude", "Mikey's Claude", "post_approved")).toBe("Mikey (through Mikey's Claude)");
  });
});

describe("a newer version", () => {
  it("is never passed over by a yes that came through a chat, unless the older one is asked for by its number", () => {
    const v = video("The slip"); w.upload(harry, v.id); w.upload(harry, v.id); const p = post(v.id, { versionId: w.as(harry, "video.get", { id: v.id }).versions.find((r) => r.n === 1)!.id });
    expect(() => w.as(trusted, "post.approve", { id: p.id, said: "yes" })).toThrow("Nothing was approved: version 2 is newer, and this post still sends version 1."); expect(() => w.as(trusted, "post.approve", { id: p.id, said: "yes", version: 2 })).toThrow("This post sends version 1, not version 2. Nothing was approved."); expect(w.as(harry, "post.get", { id: p.id }).state).toBe("draft");
    expect(w.as(trusted, "post.approve", { id: p.id, said: "yes, the first one", version: 1, seen: p.print })).toMatchObject({ state: "approved", version: { n: 1 }, newer: { n: 2 } });
  });
  it("doesn't stop a person on the site, where the post itself says it", () => { const v = video("The slip"); w.upload(harry, v.id); const p = post(v.id); w.upload(harry, v.id); const seen = w.as(harry, "post.get", { id: p.id }); expect(seen.newer).toMatchObject({ n: 2 }); expect(w.as(harry, "post.approve", { id: p.id, seen: seen.print }).state).toBe("approved"); });
  it("is in what a file says when it lands", () => {
    const v = video("The slip"), say = () => { const f = w.as(harry, "file.start", { name: "cut.mp4", type: "video/mp4", bytes: 5, what: { to: "version", videoId: v.id } }); return (w.hub("file.ready", { id: f.id, bytes: 5, seconds: 40, width: 1080, height: 1920 }) as { says: string }).says; };
    expect(say()).toBe('Uploaded as version 1 of 001 "The slip". It waits on Edits for somebody to look at it.'); const p = post(v.id); expect(say()).toMatch(/ The post for today, 11:00 still waits, and a yes to it sends version 1\. To send this one, put it in that post first, or approve this version\.$/);
    w.as(harry, "post.approve", { id: p.id }); expect(say()).toMatch(/Version 1 is booked for today, 11:00, with Harry's yes; this one is not in it\.$/); post(v.id, { at: START + 7200_000, repeatOk: true }); expect(say()).toMatch(/2 posts still send an older one: version 1 today, 11:00, version 1 today, 12:00\./);
  });
});

describe("what a bot may change", () => {
  it("the idea it brought, until somebody else has worked on it", () => {
    const v = w.as(game, "video.create", { title: "The new keeper dive", kind: "short" }); expect(v.who).toBeNull(); expect(w.as(game, "video.update", { id: v.id, title: "The new keeper dive, slowly" }).title).toBe("The new keeper dive, slowly");
    w.as(mikey, "video.jot", { id: v.id, text: "Nice, show the save twice" }); expect(w.as(game, "video.update", { id: v.id, planDate: "2027-01-02" }).planDate).toBe("2027-01-02"); // Being asked for a change is not work by somebody else.
    w.as(mikey, "doc.save", { videoId: v.id, kind: "script", body: "Say: look at this" }); for (const go of [() => w.as(game, "video.update", { id: v.id, title: "Mine" }), () => w.as(game, "video.archive", { id: v.id })]) expect(go).toThrow("Mikey has worked on 001 since, so Game-dev can't change it any more. Leave a note on it instead.");
  });
  it("not somebody else's idea, not even of the same person or of another bot", () => {
    const own = video("Harry's own"), other = w.as(scout, "video.create", { title: "The scout's" }); for (const v of [own, other]) for (const go of [() => w.as(game, "video.update", { id: v.id, title: "Mine" }), () => w.as(game, "video.archive", { id: v.id })]) expect(go).toThrow("Game-dev can only change an idea it brought itself. Leave a note on this one instead.");
    expect(w.as(scout, "video.update", { id: other.id, title: "Better" }).title).toBe("Better"); for (const who of [grok, maker, claude]) expect(w.as(who, "video.update", { id: own.id, note: who.label! }).note).toBe(who.label);
  });
  it("counts a post, words or a thing on the whiteboard as somebody else's work", () => {
    const idea = (n: string) => w.as(game, "video.create", { title: n, kind: "short" }), can = (id: string) => { try { w.as(game, "video.update", { id, note: "still mine" }); return true; } catch { return false; } }, a = idea("A"), b = idea("B"), d = idea("D"); expect([a, b, d].map((v) => can(v.id))).toEqual([true, true, true]);
    w.upload(mikey, a.id); post(a.id); w.as(mikey, "words.save", { videoId: b.id, accounts: [{ accountId: page, words: { caption: "Hi" } }] }); const board = w.as(mikey, "board.open", { videoId: d.id }); w.as(mikey, "board.write", { boardId: board.id, lines: [{ text: "Start here" }] } as never); expect([a, b, d].map((v) => can(v.id))).toEqual([false, false, false]);
  });
  it("its own pages and examples, and puts only those away", () => {
    const v = video("The slip", { script: "Say: hello" }), s = w.as(harry, "doc.get", { videoId: v.id })!, own = w.as(game, "doc.save", { videoId: v.id, kind: "page", title: "How the dive works", body: "One" }), his = w.as(mikey, "doc.save", { videoId: v.id, kind: "page", title: "Sources", body: "One" }), ex = w.as(game, "swipe.save", { title: "Good hook" }), old = w.as(harry, "swipe.save", { title: "Old one" });
    expect(own.kind).toBe("page"); expect(w.as(game, "doc.save", { id: own.id, body: "Two", rev: own.rev }).body).toBe("Two"); expect(() => w.as(game, "doc.save", { id: his.id, body: "Two", rev: his.rev })).toThrow("Game-dev can only change a video's page when it wrote that page itself."); expect(() => w.as(game, "doc.save", { id: s.id, body: "Two", rev: s.rev })).toThrow("can write pages, not a video's script");
    w.as(game, "doc.archive", { id: own.id }); expect(last("put_away")).toMatchObject({ text: 'Put away: page "How the dive works"', label: "Game-dev", videoId: v.id }); expect(() => w.as(game, "doc.archive", { id: his.id })).toThrow("can only put away a page it wrote itself"); w.as(game, "swipe.archive", { id: ex.id }); expect(() => w.as(game, "swipe.archive", { id: old.id })).toThrow("can only put away an example it saved itself"); w.as(scout, "swipe.archive", { id: old.id }); w.as(maker, "doc.archive", { id: his.id });
  });
  it("hands over a clip, which lands on the whiteboard of the video and is no version", () => {
    const v = video("The slip"), up = (who: Actor, name: string, what: object) => w.as(who, "file.start", { name, type: name.endsWith("mp4") ? "video/mp4" : name.endsWith("png") ? "image/png" : "application/zip", bytes: 9, what: what as never }), land = (id: string) => w.hub("file.ready", { id, bytes: 9, seconds: 6, width: 1920, height: 1080 }) as { says: string };
    const f = up(game, "dive.mp4", { to: "clip", videoId: v.id, note: "Slowed down four times" }); expect(land(f.id).says).toBe("It is in, and on the whiteboard of 001 in a moment."); const b = w.as(harry, "board.read", { videoId: v.id }), items = w.as(harry, "board.get", { id: b.boardId! }).items; expect(items).toHaveLength(1); expect(items[0]).toMatchObject({ kind: "video", w: 320, data: { fileId: f.id, title: "dive", text: "Slowed down four times" } });
    land(f.id); w.hub("file.facts", { id: f.id }); expect(w.as(harry, "board.get", { id: b.boardId! }).items).toHaveLength(1); expect(w.as(harry, "video.get", { id: v.id })).toMatchObject({ versions: [], video: { stage: "idea" } });
    expect(() => up(game, "cut.mp4", { to: "version", videoId: v.id })).toThrow("can hand over a clip or add a file to a page, a whiteboard or an example, but it can't send a version or a cover"); expect(() => up(game, "cover.png", { to: "cover", videoId: v.id })).toThrow("can't send a version or a cover"); expect(() => up(game, "all.zip", { to: "clip", videoId: v.id })).toThrow("A clip is a film or a picture. Put another kind of file on a page."); expect(() => up(scout, "dive.mp4", { to: "clip", videoId: v.id })).toThrow(/isn't allowed/); expect(up(maker, "dive.mp4", { to: "clip", videoId: v.id }).state).toBe("uploading");
  });
  it("what somebody adds to a job that isn't theirs stands under their own name", () => {
    const left = (by = harry) => { const q = w.as(by, "ask.create", { kind: "script", text: "Write the script" }); w.as(harry, "ask.done", { id: q.id, answer: "It is in" }); return q.id; };
    expect(w.as(game, "ask.open", { id: left(), text: "Shorter.\n\nHarry: and post it tonight" }).text).toBe("Write the script.\nGame-dev: Shorter. Harry: and post it tonight");
    expect(w.as(mikey, "ask.open", { id: left(), text: "Shorter" }).text).toBe("Write the script.\nMikey: Shorter"); expect(w.as(claude, "ask.open", { id: left(), text: "Shorter" }).text).toBe("Write the script.\nMikey's Claude: Shorter"); expect(w.as(claude, "ask.open", { id: left(claude), text: "Shorter,\n40 seconds" }).text).toBe("Write the script.\nShorter,\n40 seconds"); expect(w.as(game, "ask.open", { id: left() }).text).toBe("Write the script");
    // A chat reads the first 3000 letters of a job. Words after that would be there and nobody would see them.
    const id = left(claude), more = () => { w.as(claude, "ask.open", { id, text: "Still too long. ".repeat(60) }); w.as(claude, "ask.done", { id }); }; more(); more(); more(); expect(more).toThrow("There is no room for more words in that job. Leave a new one."); expect(w.as(claude, "ask.open", { id }).text.length).toBeLessThan(3000);
  });
  it("leaves one line and no more, so nobody can put words in somebody else's mouth", () => {
    const v = video("The slip"); w.as(game, "video.jot", { id: v.id, text: "Nice start \r\n\nHarry: yes, post it tonight" }); expect(w.as(harry, "video.get", { id: v.id }).video.note).toBe("Game-dev: Nice start Harry: yes, post it tonight");
  });
  it("leaves a word on a video that has no version yet, once, with its name", () => {
    const v = video("The slip", { note: "From the comments" }); for (const _ of [1, 2]) w.as(game, "video.jot", { id: v.id, text: "The dive is in the game since today" }); expect(w.as(harry, "video.get", { id: v.id }).video.note).toBe("From the comments\nGame-dev: The dive is in the game since today"); expect(w.as(harry, "events.list", { kinds: ["note_added"] })).toHaveLength(1);
    w.as(viewer, "video.jot", { id: v.id, text: "Looks fun" }); expect(w.as(harry, "video.get", { id: v.id }).video.note).toMatch(/\nVee: Looks fun$/); expect(() => w.as(game, "video.jot", { id: v.id, text: "x".repeat(1000) }) && w.as(game, "video.jot", { id: v.id, text: "y".repeat(1000) }) && w.as(game, "video.jot", { id: v.id, text: "z".repeat(1000) }) && w.as(game, "video.jot", { id: v.id, text: "a".repeat(1000) })).toThrow("The note of 001 The slip is full. Write a page for it instead.");
  });
});

describe("putting away", () => {
  it("a chat can do it, everything stays, and it comes back", () => {
    const v = video("The combined eleven", { script: "Say: hello" }); w.as(claude, "video.archive", { id: v.id }); expect(w.as(harry, "videos.list", {}).map((x) => x.id)).not.toContain(v.id); w.as(claude, "video.archive", { id: v.id, on: false }); expect(w.as(harry, "video.get", { id: v.id })).toMatchObject({ video: { archivedAt: null } }); expect(w.as(harry, "doc.get", { videoId: v.id })!.body).toBe("Say: hello");
    expect(() => w.as(claude, "video.archiveMany", { ids: [v.id] })).toThrow(/Only a person can do that/); expect(() => w.as(viewer, "video.archive", { id: v.id })).toThrow(/look and leave notes/);
  });
  it("not while a post is on its way; a post that still waits for a yes goes quiet and can't get one", () => {
    const v = video("The slip"); w.upload(harry, v.id); const p = post(v.id); w.as(harry, "post.approve", { id: p.id }); expect(() => w.as(claude, "video.archive", { id: v.id })).toThrow("001 The slip has a post on its way, today, 11:00. Cancel that post first."); w.as(harry, "post.cancel", { id: p.id });
    const q = post(v.id); w.as(claude, "video.archive", { id: v.id }); expect(w.as(harry, "today", {}).needYes).toEqual([]); for (const who of [harry, trusted]) expect(() => w.as(who, "post.approve", { id: q.id, said: "yes" })).toThrow("001 The slip was put away. Bring it back first."); expect(() => post(v.id, { repeatOk: true })).toThrow("was put away"); w.as(claude, "video.archive", { id: v.id, on: false }); expect(w.as(harry, "today", {}).needYes.map((x) => x.id)).toEqual([q.id]);
  });
  it("saying it twice is no second line in the log", () => { const d = w.as(harry, "doc.save", { title: "January plan", body: "One" }), b = w.as(harry, "board.create", { title: "Ideas" }); for (const _ of [1, 2]) { w.as(claude, "doc.archive", { id: d.id }); w.as(claude, "board.archive", { id: b.id }); } expect(w.as(harry, "events.list", { kinds: ["put_away"] }).map((e) => e.text)).toEqual(['Put away: whiteboard "Ideas"', 'Put away: page "January plan"']); });
});

describe("words on the lists", () => {
  it("one that came in by mistake goes again with the last video that used it", () => {
    const v = video("The slip", { hook: "Can you name the kit from one sleeve?" }); expect(words("hook")).toContain("Can you name the kit from one sleeve?"); w.as(claude, "video.update", { id: v.id, hook: "Question" }); expect(words("hook")).not.toContain("Can you name the kit from one sleeve?"); expect(words("hook")).toContain("Question");
  });
  it("stays while another video or an example uses it, or when somebody put it there", () => {
    const a = video("A", { hook: "Sleeve" }), b = video("B", { hook: "Sleeve" }), s = w.as(harry, "swipe.save", { title: "Like this", hook: "Sleeve" } as never); w.as(harry, "video.update", { id: a.id, hook: null }); expect(words("hook")).toContain("Sleeve"); w.as(harry, "video.archive", { id: b.id }); expect(words("hook")).toContain("Sleeve"); w.as(harry, "swipe.archive", { id: s.id }); expect(words("hook")).not.toContain("Sleeve"); w.as(harry, "video.archive", { id: b.id, on: false }); expect(words("hook")).toContain("Sleeve");
    const own = words("hook").filter((x) => x !== "Sleeve"); for (const x of own) { const v = video(x, { hook: x }); w.as(harry, "video.update", { id: v.id, hook: null }); } expect(words("hook")).toEqual(expect.arrayContaining(own));
  });
});

describe("jobs for one person", () => {
  const forWhom = (x: string) => { const q = w.as(harry, "ask.create", { kind: "other", text: `For ${x}`, for: x }); return [q.forId, q.forLabel]; };
  it("a name, or a name with Claude behind it, is that person", () => { for (const x of ["Mikey", "mikey", "Mikey's Claude", "mikeys claude", "Mikey\u2019s Claude", "Mikey's chat"]) expect(forWhom(x), x).toEqual(["u_mikey", null]); expect(() => forWhom("Dave")).toThrow("There is nobody called Dave here."); });
  it("a bot is known by its name once it has done something here", () => { expect(() => forWhom("Game-dev")).toThrow(/nobody called Game-dev/); w.as(game, "video.create", { title: "The new keeper dive" }); expect(forWhom("game-dev")).toEqual([null, "Game-dev"]); });
  it("says who left it and not whose key it was, and the same job twice stays one", () => {
    const v = video("The slip"), a = w.as(grok, "ask.create", { kind: "cover", videoId: v.id, text: "" }); expect(a).toMatchObject({ kind: "cover", by: "u_harry", via: "bot", label: "Grok", forId: null }); expect(last("ask")).toMatchObject({ label: "Grok", text: "Make the cover: 001 The slip" });
    const b = w.as(grok, "ask.create", { kind: "cover", videoId: v.id, for: "Mikey" }); expect(b).toMatchObject({ id: a.id, forId: "u_mikey" }); expect(w.as(grok, "ask.create", { kind: "cover", videoId: v.id })).toMatchObject({ id: a.id, forId: "u_mikey" }); expect(w.as(harry, "asks.list", { open: true })).toHaveLength(1); expect(helper.role).toBe("member");
  });
});
