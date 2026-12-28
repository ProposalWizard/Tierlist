import { describe, expect, it } from "vitest";
import { yesStands, targetsOf } from "../worker/core/posts";
import { claude, harry, helper, mikey, START, trusted, viewer, world } from "./world";

const HOUR = 3_600_000;
function ready() {
  const w = world(), yt = w.as(harry, "account.add", { platform: "youtube", name: "KnowItBall" }), fb = w.as(harry, "account.add", { platform: "facebook_profile", name: "Knowit Ball" });
  w.hub("account.joined", { id: yt.id, platform: "youtube", how: "own", externalId: "UC1", name: "KnowItBall", personId: harry.personId, sealed: "x" });
  const v = w.as(claude, "video.create", { title: "Where are they now: Real Madrid 2018", hook: "Question", series: "Where are they now" });
  return { w, yt, fb, v };
}

describe("videos", () => {
  it("numbers shorts and long videos separately and remembers who made them", () => {
    const { w, v } = ready();
    expect(v).toMatchObject({ code: "001", stage: "idea", who: "u_mikey", by: "u_mikey", via: "claude" });
    expect(w.as(harry, "video.create", { title: "Two" }).code).toBe("002");
    expect(w.as(harry, "video.create", { title: "Long one", kind: "long" }).code).toBe("001");
    expect(w.as(harry, "video.get", { id: "short 2" }).video.title).toBe("Two");
    expect(() => w.as(harry, "video.get", { id: "1" })).toThrow(/There are 2 videos numbered 001/);
    expect(w.as(harry, "basics", {}).choices.series).toContain("Where are they now");
  });
  it("moves on by itself: script, review, scheduled, posted", () => {
    const { w, v, fb } = ready();
    w.as(claude, "doc.save", { videoId: v.id, body: "Hook: who is still there?" }); expect(w.as(harry, "video.get", { id: v.id }).video.stage).toBe("script");
    w.upload(claude, v.id); expect(w.as(harry, "video.get", { id: v.id }).video.stage).toBe("review");
    const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: fb.id }] });
    w.as(harry, "post.approve", { id: p.id }); expect(w.as(harry, "video.get", { id: v.id }).video).toMatchObject({ stage: "scheduled", planDate: "2026-12-28", planTime: "18:00" });
    w.as(harry, "post.handDone", { targetId: p.targets[0]!.id, link: "https://www.facebook.com/reel/123456" });
    const g = w.as(harry, "video.get", { id: v.id }); expect(g.video.stage).toBe("posted"); expect(g.published[0]).toMatchObject({ source: "hand", externalId: "123456" });
  });
});

describe("the recorded yes", () => {
  it("never lets a chat approve, and records who said yes, when and how", () => {
    const { w, v, yt } = ready(); w.upload(claude, v.id);
    const p = w.as(claude, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: yt.id }] });
    expect(p.state).toBe("draft"); expect(w.jobs().some((j) => j.kind === "post.step")).toBe(false);
    expect(() => w.as(claude, "post.approve", { id: p.id })).toThrow(/A person has to say yes/);
    expect(() => w.as(helper, "post.approve", { id: p.id })).toThrow(/Ask someone who can/);
    expect(() => w.as(viewer, "post.prepare", { videoId: v.id })).toThrow(/look and leave notes/);
    const y = w.as(harry, "post.approve", { id: p.id }); expect(y).toMatchObject({ state: "approved", approvedBy: "u_harry", approvedHow: "on the site" }); expect(y.version.approved).toBe(true);
    const j = w.jobs().find((x) => x.kind === "post.step")!; expect(j.runAt).toBe(Date.parse("2026-12-28T15:00:00Z"));
  });
  it("a trusted chat has to pass on the person's words", () => {
    const { w, v, yt } = ready(); w.upload(claude, v.id); const p = w.as(claude, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: yt.id }] });
    expect(() => w.as(trusted, "post.approve", { id: p.id })).toThrow(/own words/);
    // And to say what the person saw: another chat may have changed it since.
    for (const seen of [{}, { seen: "" }]) expect(() => w.as(trusted, "post.approve", { id: p.id, said: "yes post it at 6", ...seen })).toThrow(/what the person saw/); expect(w.as(harry, "post.get", { id: p.id }).state).toBe("draft");
    expect(w.as(trusted, "post.approve", { id: p.id, said: "yes post it at 6", seen: p.print }).approvedHow).toBe('passed on by Mikey\'s Claude: "yes post it at 6"');
  });
  it("any change by a chat takes the yes away; a change by an approver on the site keeps it", () => {
    const { w, v, yt, fb } = ready(); w.upload(claude, v.id); const p = w.as(claude, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: yt.id }] });
    const again = () => w.as(harry, "post.approve", { id: p.id }); again();
    expect(w.as(claude, "post.move", { id: p.id, day: "2026-12-28", time: "19:00" }).state).toBe("draft"); expect(w.jobs().some((j) => j.kind === "post.step")).toBe(false); expect(w.events).toContain("post_back"); again();
    expect(w.as(claude, "post.words", { targetId: p.targets[0]!.id, words: { title: "New title" } }).state).toBe("draft"); again();
    expect(w.as(claude, "post.accounts", { id: p.id, accountIds: [yt.id, fb.id] }).state).toBe("draft"); again();
    const v2 = w.upload(claude, v.id); expect(w.as(claude, "post.version", { id: p.id, versionId: v2.id }).state).toBe("draft"); again();
    expect(w.as(harry, "post.move", { id: p.id, day: "2026-12-29", time: "09:00" }).state).toBe("approved");
    expect(w.as(helper, "post.move", { id: p.id, day: "2026-12-29", time: "10:00" }).state).toBe("draft");
  });
  it("the check at the last second sees a change made behind the rules' back", () => {
    const { w, v, yt } = ready(); w.upload(claude, v.id); const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: yt.id }] }); w.as(harry, "post.approve", { id: p.id });
    const stands = () => w.in((c) => yesStands(c, c.t.posts.get(p.id)!)); expect(stands()).toBe(true);
    w.db.run("UPDATE targets SET words=? WHERE postId=?", JSON.stringify({ title: "Something else" }), p.id); expect(stands()).toBe(false);
  });
  it("stops the same video going to the same account twice unless someone means it", () => {
    const { w, v, fb } = ready(); w.upload(harry, v.id); w.as(harry, "post.log", { accountId: fb.id, videoId: v.id, link: "https://www.facebook.com/reel/9" });
    const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: fb.id }] });
    expect(() => w.as(harry, "post.approve", { id: p.id })).toThrow(/already went to Knowit Ball/); expect(w.as(harry, "post.approve", { id: p.id, repeatOk: true }).state).toBe("approved");
  });
  it("won't take a yes for a time that has gone, an account that isn't connected, or a title that's too long", () => {
    const { w, v, yt } = ready(); w.upload(harry, v.id); const tt = w.as(harry, "account.add", { platform: "tiktok", name: "TikTok" });
    const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: yt.id }, { accountId: tt.id }] });
    expect(() => w.as(harry, "post.approve", { id: p.id })).toThrow(/TikTok isn't connected/); w.as(harry, "post.accounts", { id: p.id, accountIds: [yt.id] });
    w.as(harry, "post.words", { targetId: p.targets[0]!.id, words: { title: "x".repeat(101) } }); expect(() => w.as(harry, "post.approve", { id: p.id })).toThrow(/most it takes is 100/); w.as(harry, "post.words", { targetId: p.targets[0]!.id, reset: true });
    w.clock.now = START + 9 * HOUR; expect(() => w.as(harry, "post.approve", { id: p.id })).toThrow(/time has gone by/);
  });
  it("cancels cleanly and never cancels what already went out", () => {
    const { w, v, yt, fb } = ready(); w.upload(harry, v.id); const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: yt.id }, { accountId: fb.id }] }); w.as(harry, "post.approve", { id: p.id });
    w.as(harry, "post.handDone", { targetId: p.targets.find((t) => t.accountId === fb.id)!.id }); w.as(harry, "post.cancel", { id: p.id });
    const q = w.as(harry, "post.get", { id: p.id }); expect(q.state).toBe("done"); expect(q.targets.map((t) => t.state).sort()).toEqual(["cancelled", "done"]); expect(w.jobs().some((j) => j.kind === "post.step")).toBe(false);
  });
});

describe("who can do what", () => {
  it("chats can't delete, connect, or read hidden things", () => {
    const { w, v, yt } = ready(); const r = w.upload(claude, v.id);
    for (const [n, a] of [["video.archiveMany", { ids: [v.id] }], ["partner.archive", { id: "x" }], ["version.remove", { id: r.id }], ["account.archive", { id: yt.id }], ["account.add", { platform: "x", name: "X" }], ["account.update", { id: yt.id, name: "Z" }], ["hooks.list", {}]] as const) expect(() => w.as(claude, n, a as never), n).toThrow(/Only a person can do that/);
    for (const n of ["account.joined", "file.ready", "sync.save", "load", "people.set"] as const) expect(() => w.as(harry, n, {} as never), n).toThrow(/Only the hub itself/);
    expect(JSON.stringify(w.as(claude, "accounts.list", {}))).not.toContain("sealed");
  });
  it("a key cut down to a few actions can do only those", () => {
    const { w } = ready(), bot = { ...claude, via: "bot" as const, label: "Grok", only: ["today", "partner.save"] };
    expect(w.as(bot, "partner.save", { name: "TikTok guy" }).name).toBe("TikTok guy"); expect(() => w.as(bot, "video.create", { title: "x" })).toThrow(/Grok isn't allowed/);
  });
  it("says what is wrong in plain words", () => {
    const { w } = ready();
    expect(() => w.as(harry, "video.create", {} as never)).toThrow('"title" is missing.'); expect(() => w.as(harry, "video.create", { title: "a", stage: "done" } as never)).toThrow(/should be one of: idea, script/);
    expect(() => w.as(harry, "video.create", { title: "a", planDate: "28/12" })).toThrow("A date looks like 2026-12-28."); expect(() => w.as(harry, "video.create", { title: "a", colour: 1 } as never)).toThrow('This does not take "colour".');
    expect(() => w.as(harry, "nope" as never, {} as never)).toThrow(/no action called/); expect(() => w.as(harry, "constructor" as never, {} as never)).toThrow(/no action called/);
  });
  it("undoes everything when a step fails", () => {
    const { w } = ready(); const n = w.as(harry, "videos.list", {}).length; expect(() => w.as(harry, "video.create", { title: "Bad", who: "Nobody" })).toThrow(/nobody called Nobody/); expect(w.as(harry, "videos.list", {}).length).toBe(n);
  });
});

describe("files and versions", () => {
  it("latest video means the newest approved one", () => {
    const { w, v } = ready(); const a = w.upload(mikey, v.id); w.as(harry, "version.approve", { id: a.id }); const b = w.upload(claude, v.id);
    const g = w.as(harry, "video.get", { id: v.id }); expect(g.video.approved?.n).toBe(1); expect(g.video.latest?.n).toBe(2); expect(g.versions.map((r) => [r.n, r.by, r.label])).toEqual([[2, "u_mikey", "Mikey's Claude"], [1, "u_mikey", null]]);
    expect(w.as(harry, "post.prepare", { videoId: v.id }).version.n).toBe(1); w.as(harry, "version.remove", { id: b.id }); expect(w.as(harry, "video.get", { id: v.id }).video.latest?.n).toBe(1); expect(w.jobs().some((j) => j.kind === "file.remove")).toBe(true);
  });
  it("keeps a carousel together and in order", () => {
    const { w } = ready(); const v = w.as(harry, "video.create", { title: "Table", kind: "static" }), fs = [2, 0, 1].map((index) => w.as(harry, "file.start", { name: `p${index}.png`, type: "image/png", bytes: 1000, what: { to: "version", videoId: v.id, group: "g1", of: 3, index } }));
    const done = fs.map((f) => w.hub("file.ready", { id: f.id, bytes: 1000 }).version); expect(done[0]).toBeNull(); expect(done[1]).toBeNull(); expect(done[2]!.files).toEqual([fs[1]!.id, fs[2]!.id, fs[0]!.id]);
    expect(() => w.upload(harry, v.id)).toThrow(/needs a picture/);
  });
  it("names files the team's way", () => { const { w, v } = ready(); w.upload(harry, v.id); const p = w.as(harry, "post.prepare", { videoId: v.id }); expect(p.files[0]!.name).toBe("001 - Where are they now Real Madrid 2018 - v1.mp4"); });
});

describe("scripts, notes, swipes, boards", () => {
  it("keeps old versions of a script and stops one person writing over another", () => {
    const { w, v } = ready(); const d = w.as(harry, "doc.save", { videoId: v.id, body: "one" }); expect(() => w.as(claude, "doc.save", { videoId: v.id, body: "two" })).toThrow(/Harry changed this just now/);
    const e = w.as(claude, "doc.save", { videoId: v.id, body: "two", rev: d.rev }); expect(e.id).toBe(d.id); expect(() => w.as(harry, "doc.save", { id: d.id, body: "three", rev: d.rev })).toThrow(/Mikey's Claude changed this/);
    const h = w.as(harry, "doc.history", { id: d.id }); expect(h.map((r) => w.as(harry, "doc.version", { id: d.id, revId: r.id }).body)).toEqual(["one"]); expect(w.as(harry, "doc.restore", { id: d.id, revId: h[0]!.id }).body).toBe("one");
  });
  it("puts notes on a moment, answers them, ticks them off", () => {
    const { w, v } = ready(); w.upload(claude, v.id, { seconds: 30 }); const n = w.as(viewer, "note.add", { videoId: v.id, atS: 7.4, x: 0.5, y: 0.2, text: "Name is wrong" }); w.as(claude, "note.add", { videoId: v.id, parentId: n.id, text: "Fixed in v2" });
    expect(() => w.as(harry, "note.add", { videoId: v.id, atS: 99, text: "late" })).toThrow(/only 0:30 long/); const l = w.as(harry, "notes.list", { videoId: v.id }); expect(l[0]!.answers[0]!.text).toBe("Fixed in v2"); expect(w.as(harry, "videos.list", {})[0]!.openNotes).toBe(1);
    w.as(claude, "note.done", { ids: [n.id] }); expect(w.as(harry, "notes.list", { videoId: v.id, open: true })).toEqual([]);
  });
  it("one card per saved link, however it was shared", () => {
    const { w } = ready(); const a = w.as(harry, "swipe.save", { url: "https://www.tiktok.com/@guy/video/7301112223334445556?is_from_webapp=1&sender_device=pc", note: "good hook", tags: ["#Quiz"] }), b = w.as(claude, "swipe.save", { url: "Look! https://m.tiktok.com/@guy/video/7301112223334445556?_t=abc", tags: ["ending"] });
    expect(b.id).toBe(a.id); expect(b.already).toBe(true); expect(b.tags).toEqual(["ending", "Quiz"]); expect(w.jobs().filter((j) => j.kind === "swipe.look").length).toBe(1);
    const r = w.as(claude, "swipe.write", { id: a.id, read: { hook: "Asks a question", beats: ["0:00 question"], why: "It is quick", copy: "Start with the question" }, hook: "question" }); expect(r).toMatchObject({ state: "read", hook: "Question", readBy: "Mikey's Claude" });
  });
  it("moves whiteboard things without losing what is inside them", () => {
    const { w, v } = ready(); const b = w.as(harry, "board.open", { videoId: v.id }); expect(w.as(claude, "board.open", { videoId: v.id }).id).toBe(b.id);
    const [i] = w.as(harry, "board.put", { boardId: b.id, items: [{ kind: "note", x: 1, y: 2, data: { text: "hello", colour: "yellow" } }] }); w.as(claude, "board.put", { boardId: b.id, items: [{ id: i!.id, x: 50 }] });
    expect(w.as(harry, "board.get", { id: b.id }).items[0]).toMatchObject({ x: 50, y: 2, data: { text: "hello" } }); w.as(harry, "board.take", { boardId: b.id, ids: [i!.id] }); expect(w.as(harry, "board.get", { id: b.id }).items).toEqual([]); w.as(harry, "board.take", { boardId: b.id, ids: [i!.id], back: true }); expect(w.as(harry, "board.get", { id: b.id }).items.length).toBe(1);
  });
});

describe("today and results", () => {
  it("knows what needs a person and whether anything went out", () => {
    const { w, v, fb } = ready(); expect(w.as(claude, "today", {}).nothingToday).toBe(true); w.upload(claude, v.id); const p = w.as(claude, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: fb.id }] });
    const t = w.as(harry, "today", {}); expect(t.needYes.map((x) => x.id)).toEqual([p.id]); /* The yes to the post covers looking at it, so it isn't asked for twice. */ expect(t.toReview.length).toBe(0); w.as(harry, "post.approve", { id: p.id }); expect(w.as(harry, "today", {})).toMatchObject({ needYes: [], nothingToday: false });
    w.as(harry, "post.log", { accountId: fb.id, title: "Something else", link: "https://www.facebook.com/reel/77" }); expect(w.as(harry, "today", {}).outToday).toBe(1);
  });
  it("names what was meant for today as long as nothing is booked", () => {
    const { w, v, fb } = ready(); w.as(harry, "video.update", { id: v.id, planDate: "2026-12-28" }); expect(w.as(harry, "today", {})).toMatchObject({ nothingToday: true, planned: [{ id: v.id }] });
    // One that waits for a yes is on the list already, and a booked one goes out.
    w.upload(claude, v.id); const p = w.as(claude, "post.prepare", { videoId: v.id, day: "2026-12-28", time: "18:00", accounts: [{ accountId: fb.id }] }); expect(w.as(harry, "today", {})).toMatchObject({ nothingToday: true, planned: [], needYes: [{ id: p.id }] });
    w.as(harry, "post.approve", { id: p.id }); expect(w.as(harry, "today", {})).toMatchObject({ nothingToday: false, planned: [] });
  });
  it("finds posts the hub did not make, joins them to the right video, and compares at the same age", () => {
    const { w, yt, v } = ready(); const day = 24 * HOUR, t0 = START - 60 * day; w.clock.now = t0;
    for (let i = 0; i < 12; i++) { w.clock.now = t0 + i * 2 * day; w.hub("sync.save", { accountId: yt.id, posts: [{ externalId: `p${i}`, kind: "short", title: i === 3 ? "Where Are They Now? Real Madrid 2018 #shorts" : `Clip number ${i} about team${i}`, at: w.clock.now, numbers: { views: 0 } }] }); }
    for (let k = 0; k < 24 * 40; k += 12) { w.clock.now = t0 + k * HOUR; const posts = Array.from({ length: 12 }, (_, i) => i).filter((i) => w.clock.now > t0 + i * 2 * day).map((i) => ({ externalId: `p${i}`, numbers: { views: Math.round(Math.min(7, (w.clock.now - t0 - i * 2 * day) / day) * (i === 11 ? 1000 : 100)) } })); if (posts.length) w.hub("sync.save", { accountId: yt.id, posts }); }
    const d = w.as(harry, "results.data", {}); expect(d.rows.length).toBe(12); const madrid = d.rows.find((r) => r.videoId === v.id)!; expect(madrid.hook).toBe("Question"); expect(madrid.v1).toBeGreaterThan(80); expect(madrid.v1).toBeLessThan(120); expect(madrid.v7).toBeGreaterThan(640); expect(madrid.v7).toBeLessThanOrEqual(700);
    expect(w.events.filter((e) => e === "hit").length).toBe(1); expect(w.as(harry, "video.get", { id: v.id }).video.stage).toBe("posted");
    w.hub("sync.save", { accountId: yt.id, posts: [{ externalId: "p1", numbers: { views: 750 } }] }); expect(w.as(harry, "results.data", {}).rows.length).toBe(12);
    expect(targetsOf).toBeTypeOf("function");
  });
  it("loads old content once", () => {
    const { w } = ready(); const old = { by: "Harry", videos: [{ kind: "short" as const, num: 40, title: "Old one", stage: "posted" as const }], swipes: [{ url: "https://www.tiktok.com/@a/video/1234567890", title: "R1" }], accounts: [{ group: "Roblox", platform: "youtube" as const, name: "Roblox studio" }], published: [{ account: "Knowit Ball", link: "https://www.facebook.com/reel/5", title: "Old one", kind: "short" as const, at: START - 1000, video: "short 40" }], pages: [] };
    expect(w.hub("load", old)).toEqual({ videos: 1, swipes: 1, published: 1, pages: 0, accounts: 1 }); expect(w.hub("load", old)).toEqual({ videos: 0, swipes: 0, published: 0, pages: 0, accounts: 0 }); expect(w.as(harry, "video.create", { title: "Next" }).code).toBe("041");
  });
  it("marks a video as posted when old content says that its post is out, also when the hub had found that post by itself", () => {
    const { w } = ready(), load = (published: object[]) => w.hub("load", { by: "Harry", videos: [{ kind: "short", num: 93, title: "Arsenal 2019 Where Are They Now", stage: "review" }, { kind: "short", num: 94, title: "Arsenal 2021 Where Are They Now", stage: "review" }], published } as never) as { videos: number; published: number }; load([]);
    const page = w.as(harry, "accounts.list", {}).accounts.find((a) => a.name === "Knowit Ball")!, post = { account: "Knowit Ball", kind: "short", at: START - 1000 }, stages = () => w.as(harry, "videos.list", {}).filter((v) => v.num > 90).map((v) => `${v.code} ${v.stage}`).sort(); expect(stages()).toEqual(["093 review", "094 review"]);
    w.hub("sync.save", { accountId: page.id, posts: [{ externalId: "931", link: "https://www.facebook.com/reel/931", title: "The best squad ever?", at: START - 1000 }] }); expect(stages()).toEqual(["093 review", "094 review"]);
    const said = [{ ...post, link: "https://www.facebook.com/reel/931", title: "The best squad ever?", video: "short 093" }]; expect(load(said).published).toBe(1); expect(stages()).toEqual(["093 posted", "094 review"]); expect(load(said)).toMatchObject({ videos: 0, published: 0 });
    expect(load([{ ...post, link: "https://www.facebook.com/reel/941", title: "Another one", video: "short 094" }]).published).toBe(1); expect(stages()).toEqual(["093 posted", "094 posted"]);
  });
});
