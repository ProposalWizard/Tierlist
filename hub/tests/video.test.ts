/** The top of a video's page: the one next step, and what its history says. Worked out from real rules, so a changed rule shows here. */
import { describe, expect, it } from "vitest";
import type { Stage } from "../shared/lists";
import { niceWhen } from "../shared/time";
import { lines } from "../web/src/screens/video/lines";
import { nextStep, type Reader } from "../web/src/screens/video/next";
import { postMissed, targetByHand, targetDone, targetFailed, targetsOf } from "../worker/core/posts";
import { claude, harry, helper, mikey, START, trusted, viewer, world } from "./world";

const HOUR = 3600_000;
function start(o: object = {}) {
  const w = world(), acc = (platform: "youtube" | "tiktok", name: string) => { const a = w.as(harry, "account.add", { platform, name }); w.hub("account.joined", { id: a.id, platform, how: "own", externalId: name, name, personId: harry.personId, sealed: "x" }); return a; };
  const yt = acc("youtube", "Knowit Ball"), v = w.as(harry, "video.create", { title: "Where are they now: Real Madrid 2018", ...o });
  const me = (who: typeof harry): Reader => ({ edit: who.role !== "viewer", approve: who.canApprove, yes: "Harry or Mikey", at: (ms) => niceWhen(ms, "Europe/London", w.clock.now), now: w.clock.now });
  /** What each person is told, with everything about the video and with its card alone. */
  const next = (who = harry) => { const d = w.as(who, "video.get", { id: v.id }); return nextStep(d.video, me(who), d.posts); }, card = (who = harry) => nextStep(w.as(who, "videos.list", {}).find((x) => x.id === v.id)!, me(who));
  const say = (who = harry) => { const n = next(who); return n && `${n.todo ? "[" : ""}${n.say}${n.todo ? "]" : ""}`; };
  return { w, acc, yt, v, next, card, say };
}

describe("the next step", () => {
  it("goes from a script to the numbers, one step at a time", () => {
    const { w, v, yt, next, card, say } = start(); expect(next()).toEqual({ say: "Write the script", part: "script", todo: true });
    w.as(harry, "doc.save", { videoId: v.id, kind: "script", body: "They won it three times in a row." }); expect(next()).toEqual({ say: "Upload the video", part: "review", todo: true, file: true });
    const one = w.upload(mikey, v.id); expect(next()).toEqual({ say: "Review version 1", part: "review", todo: true }); w.upload(mikey, v.id); expect(say()).toBe("[Review version 2]");
    // An older version with a yes is not the newest one.
    w.as(harry, "version.approve", { id: one.id }); expect(say()).toBe("[Review version 2]");
    w.as(harry, "version.approve", { id: w.as(harry, "video.get", { id: v.id }).versions[0]!.id }); expect(next()).toEqual({ say: "Schedule it", part: "post", todo: true });
    const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-29", time: "18:00", accounts: [{ accountId: yt.id }] }); expect(next()).toEqual({ say: "Say yes to the post", part: "post", todo: true });
    w.as(harry, "post.approve", { id: p.id }); expect(next()).toEqual({ say: "Goes out tomorrow, 18:00 to Knowit Ball", part: "post", todo: false }); expect(card()!.say).toBe("Goes out tomorrow, 18:00");
    w.in((c) => targetDone(c, targetsOf(c, p.id)[0]!, { externalId: "x1", link: "https://youtu.be/x1", at: c.now, source: "hub" })); expect(next()).toEqual({ say: "See the numbers", part: "post", todo: true }); expect(card()).toEqual(next());
  });
  it("never offers what somebody can't do", () => {
    const { w, v, yt, say } = start(); expect(say(viewer)).toBeNull(); expect(say(helper)).toBe("[Write the script]"); w.upload(mikey, v.id); expect(say(viewer)).toBeNull(); expect(say(helper)).toBe("[Review version 1]");
    const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-29", time: "18:00", accounts: [{ accountId: yt.id }] });
    expect([harry, helper, viewer].map(say)).toEqual(["[Say yes to the post]", "Waiting for Harry or Mikey", "Waiting for Harry or Mikey"]);
    w.as(harry, "post.approve", { id: p.id }); for (const who of [harry, helper, viewer]) expect(say(who)).toBe("Goes out tomorrow, 18:00 to Knowit Ball");
  });
  it("doesn't ask for a yes that nobody can give yet", () => {
    const { w, v, yt, say } = start(); w.upload(mikey, v.id); w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-29", time: "18:00", accounts: [{ accountId: yt.id }] }); expect(say(harry)).toBe("[Say yes to the post]");
    w.in((c) => c.t.accounts.patch(yt.id, { state: "lost" })); const p = w.as(harry, "video.get", { id: v.id }).posts[0]!; expect([...p.problems, ...p.targets.flatMap((t) => t.problems)].map((x) => x.level)).toContain("stop");
    expect([harry, helper, viewer].map(say)).toEqual(["[Fix the post]", "[Fix the post]", "Can't go out yet"]);
  });
  it("says which version goes out when a newer one came in, and offers what helps", () => {
    const { w, v, yt, next, say, card } = start(), newest = () => w.as(harry, "video.get", { id: v.id }).versions[0]!.id; w.upload(mikey, v.id);
    const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-29", time: "18:00", accounts: [{ accountId: yt.id }] });
    // Without a yes the post takes the newer version by itself once that is approved, so watching it comes first.
    w.upload(mikey, v.id); expect([harry, helper, viewer].map(say)).toEqual(["[Review version 2]", "[Review version 2]", "Waiting for Harry or Mikey"]); const two = newest();
    w.as(harry, "version.approve", { id: two }); expect(say()).toBe("[Say yes to the post]"); w.as(harry, "post.approve", { id: p.id }); expect(say()).toBe("Goes out tomorrow, 18:00 to Knowit Ball");
    // With its yes it sends what got the yes, whatever comes in.
    w.upload(mikey, v.id); const news = "Version 2 goes out tomorrow, 18:00", three = newest(); expect(next()).toEqual({ say: "Review version 3", part: "review", todo: true, news }); expect(next(helper)).toEqual(next()); expect(next(viewer)).toEqual({ say: news, part: "post", todo: false });
    expect(card()!.say).toBe("Goes out tomorrow, 18:00"); // the card alone doesn't know which version, so it doesn't say
    w.as(harry, "version.approve", { id: three }); expect(next()).toEqual({ say: "Use version 3", part: "post", todo: true, news }); w.as(harry, "post.version", { id: p.id, versionId: three }); expect(say()).toBe("Goes out tomorrow, 18:00 to Knowit Ball");
    // Somebody took the older one on purpose: it says so, and nags nobody.
    w.as(harry, "post.version", { id: p.id, versionId: two }); expect(next()).toEqual({ say: news, part: "post", todo: false }); w.clock.now = Date.parse("2026-12-29T18:00:00Z"); expect(say()).toBe("Version 2 goes out now");
  });
  it("counts the accounts, and names a single one", () => {
    const { w, acc, v, yt, say } = start(), tt = acc("tiktok", "Knowit Daily"); w.upload(mikey, v.id);
    const p = w.as(harry, "post.prepare", { videoId: v.id, day: "2027-01-04", time: "18:00", accounts: [{ accountId: yt.id }, { accountId: tt.id }] }); w.as(harry, "post.approve", { id: p.id }); expect(say()).toBe("Goes out Mon 4 Jan, 18:00 to 2 accounts");
    w.as(harry, "post.accounts", { id: p.id, accountIds: [tt.id] }); expect(say()).toBe("Goes out Mon 4 Jan, 18:00 to Knowit Daily");
  });
  it("says when a time went by without a yes, and asks for a time when there is none", () => {
    const { w, v, yt, say, card } = start(); w.upload(mikey, v.id); const p = w.as(harry, "post.prepare", { videoId: v.id, accounts: [{ accountId: yt.id }] }); expect([harry, viewer].map(say)).toEqual(["[Pick a time]", "Has no time yet"]);
    w.as(harry, "post.move", { id: p.id, at: START + HOUR }); expect(say()).toBe("[Say yes to the post]"); w.clock.now += 2 * HOUR; expect([harry, helper, viewer].map(say)).toEqual(["[Pick a new time]", "[Pick a new time]", "Missed its time"]); expect(card()!.say).toBe("Pick a new time");
  });
  it("puts what went wrong first, then what waits for a hand, then what goes by itself", () => {
    const at = START + HOUR, t = (state: string, name = "A") => ({ state, account: { name } }), post = (state: string, targets: object[], when: number | null = at) => ({ state, at: when, missed: false, targets }) as never, { v } = start();
    const me: Reader = { edit: true, approve: true, yes: "Harry", at: () => "Mon 28 Dec, 18:00", now: START }, look = { ...me, edit: false, approve: false }, said = (r: Reader, ...p: never[]) => nextStep(v, r, p)?.say;
    const bad = post("sending", [t("failed"), t("hand")]), hand = post("sending", [t("hand"), t("done")]), busy = post("sending", [t("sending")]), set = post("approved", [t("waiting"), t("cancelled"), t("waiting", "B")]), draft = post("draft", [t("waiting")]);
    expect(said(me, set, bad, hand)).toBe("See what went wrong"); expect(said(look, bad)).toBe("It did not go out everywhere"); expect(said(look, post("failed", [t("failed")]))).toBe("It did not go out");
    expect(said(me, set, hand, busy)).toBe("Post it by hand"); expect(said(look, hand)).toBe("Waiting to be posted by hand"); expect(said(me, set, busy)).toBe("Going out now"); expect(said(me, draft, set)).toBe("Goes out Mon 28 Dec, 18:00 to 2 accounts");
    // Of two that are set, the first to go; one whose moment is here; one that was cancelled.
    expect(nextStep(v, { ...me, at: (ms) => String(ms) }, [post("approved", [], at + 5), post("approved", [], at)] as never)!.say).toBe(`Goes out ${at}`); expect(said(me, post("approved", [], START))).toBe("Goes out now"); expect(said(me, post("cancelled", [t("cancelled")]))).toBe("Write the script");
  });
  it("doesn't ask for a script once the video is being made", () => {
    const { w, v, say } = start(), at = (stage: Stage) => { w.as(harry, "video.update", { id: v.id, stage }); return say(); }; expect((["idea", "script", "making", "review"] as const).map(at)).toEqual(["[Write the script]", "[Write the script]", "[Upload the video]", "[Upload the video]"]);
  });
  it("knows a static has no script, a posted one without a link, and one that was put away", () => {
    const s = start({ kind: "static" }); expect(s.next()).toEqual({ say: "Upload the picture", part: "review", todo: true, file: true });
    const { w, v, say } = start(); w.as(harry, "video.update", { id: v.id, stage: "posted" }); expect([harry, viewer].map(say)).toEqual(["[Add its link]", null]); w.as(harry, "video.archive", { id: v.id }); expect(say()).toBeNull();
  });
});

describe("the history", () => {
  /** Newest first, as "Who: what (more)". */
  function told() {
    const s = start(), { w, v } = s, who: Record<string, string> = { u_harry: "Harry", u_mikey: "Mikey", u_help: "Sam", hub: "The hub" };
    const read = () => { const d = w.as(harry, "video.get", { id: v.id }), accs = new Map(w.as(harry, "accounts.list", {}).accounts.map((a) => [a.id, a.name])); return lines(d.events, d.versions, { tz: "Europe/London", account: (id) => accs.get(id), person: (id) => who[id]!, video: `${d.video.code} ${d.video.title}` }, true); };
    /** What is new since the last time. */
    let seen = 0; const news = () => { const all = read().map((l) => `${l.label ?? who[l.by]}: ${l.says}${l.more ? ` (${l.more})` : ""}${l.link ? ` ${l.link}` : ""}`), fresh = all.slice(0, all.length - seen); seen = all.length; return fresh; };
    return { ...s, read, news };
  }
  it("says who did what, without the video's name in every line", () => {
    const { w, v, news, read } = told(); expect(news()).toEqual(["Harry: Made this video"]); const tick = () => { w.clock.now += 60_000; };
    tick(); w.as(harry, "video.update", { id: v.id, stage: "script" }); expect(news()).toEqual(["Harry: Moved it from Idea to Script"]);
    tick(); w.as(claude, "video.working", { id: v.id, text: "Making the images, posting tonight" }); expect(news()).toEqual(["Mikey's Claude: Is working on it (Making the images, posting tonight)"]);
    tick(); w.as(claude, "doc.save", { videoId: v.id, kind: "script", body: "They won it three times in a row." }); expect(news()).toEqual(["Mikey's Claude: Changed the script"]);
    tick(); const one = w.upload(mikey, v.id); expect(news()).toEqual(["Mikey: Uploaded version 1"]);
    tick(); const n = w.as(harry, "note.add", { videoId: v.id, atS: 7, text: "Too small: make it bigger, version 2: louder" }); expect(news()).toEqual(["Harry: Wrote a note on version 1 at 0:07 (Too small: make it bigger, version 2: louder)"]);
    tick(); w.as(claude, "note.done", { ids: [n.id] }); expect(news()).toEqual(["Mikey's Claude: Ticked off a note"]);
    tick(); w.as(harry, "version.approve", { id: one.id }); tick(); w.as(harry, "version.unapprove", { id: one.id }); expect(news()).toEqual(["Harry: Took back the yes for version 1", "Harry: Approved version 1"]);
    // A new title is a line of its own, and changes nothing about the lines there are.
    const all = read().map((l) => l.says); w.as(harry, "video.update", { id: v.id, title: "Real Madrid 2018: where are they now?" }); expect(read().map((l) => l.says)).toEqual(["Gave it a new title", ...all]);
  });
  it("says who changed the title, the date, the person or the format, and close changes are one line", () => {
    const { w, v, news } = told(), tick = (min = 1) => { w.clock.now += min * 60_000; }, set = (o: object, who = harry) => w.as(who, "video.update", { id: v.id, ...o }); news();
    set({ title: "Real Madrid 2018: where are they now?" }); expect(news()).toEqual(['Harry: Gave it a new title (It was "Where are they now: Real Madrid 2018")']);
    // The same hand, a minute later: still that line, with everything in it. What it was before is what it was before the first.
    tick(); set({ title: "Where did they go?" }); set({ who: "u_mikey" }); set({ planDate: "2027-01-04", planTime: "18:00" }); expect(news()).toEqual([]);
    const one = () => w.as(harry, "events.list", { videoId: v.id, kinds: ["changed"] }); expect(one().length).toBe(1);
    expect(one()[0]!.text).toBe('001 Where did they go?: Changed the title, who does it and the date. Gave it a new title. It was "Where are they now: Real Madrid 2018". Gave it to Mikey. Planned it for Mon 4 Jan, 18:00');
    // Somebody else, or the same person's Claude, gets a line of their own. So does the same hand much later.
    tick(); set({ planTime: "19:00" }, claude); expect(news()).toEqual(["Mikey's Claude: Planned it for Mon 4 Jan, 19:00"]); tick(); set({ who: null }); expect(news()).toEqual(["Harry: Took the name off it"]); tick(11); set({ planDate: null, planTime: null }); expect(news()).toEqual(["Harry: Took the date off"]);
    // Put right again: as if nothing happened. And saying the same thing twice is no change.
    tick(11); set({ hook: "Question" }); expect(news()).toEqual(['Harry: Set the hook to "Question"']); const n = one().length; set({ hook: null }); expect(one().length).toBe(n - 1); set({ title: "Where did they go?" }); expect(one().length).toBe(n - 1);
    // A change of stage is its own line and doesn't swallow the other one.
    tick(); set({ stage: "script", series: "Where are they now" }); expect(w.as(harry, "video.get", { id: v.id }).events.slice(0, 2).map((e) => e.kind)).toEqual(["stage", "changed"]);
    tick(); w.as(helper, "video.archive", { id: v.id }); expect(w.as(harry, "video.get", { id: v.id }).events[0]).toMatchObject({ kind: "changed", by: "u_help", data: { was: { away: false }, now: { away: true } } }); w.as(helper, "video.restore", { id: v.id }); expect(w.as(harry, "video.get", { id: v.id }).events[0]!.kind).toBe("stage");
  });
  it("lets an owner take old names and dates out of its history for good, and leaves what happened", () => {
    const { w, v } = told(), later = () => { w.clock.now += 11 * 60_000; }, all = () => JSON.stringify(w.db.all("SELECT * FROM events")), kinds = () => w.as(harry, "events.list", { videoId: v.id }).map((e) => e.kind);
    w.as(harry, "video.update", { id: v.id, title: "The secret trick", hook: "Don't say a word" }); later(); w.as(harry, "video.update", { id: v.id, stage: "making" }); w.as(claude, "video.working", { id: v.id, text: "Making the images" }); later(); w.as(harry, "video.update", { id: v.id, title: "One on one", hook: null });
    expect(all()).toContain("The secret trick"); expect(all()).toContain("Don't say a word"); const was = kinds(); expect(was).toEqual(["changed", "working", "stage", "changed", "video_made"]);
    for (const who of [helper, claude, viewer]) expect(() => w.as(who, "video.forget", { id: v.id }), who.name).toThrow(); expect(kinds()).toEqual(was);
    expect(w.as(harry, "video.forget", { id: v.id })).toEqual({ gone: 2 }); expect(all()).not.toMatch(/secret|say a word|Real Madrid 2018/); expect(kinds()).toEqual(["working", "stage", "video_made"]);
    expect(w.as(harry, "events.list", { videoId: v.id }).map((e) => e.text)).toEqual(["001 One on one: Making the images", "001 One on one: Idea to Making", "001 One on one"]); expect(w.as(harry, "video.forget", { id: v.id })).toEqual({ gone: 0 });
  });
  it("changes only the name in the lines that stay, also when an old one is one letter or the start of the new one", () => {
    for (const old of ["1", "The slip"]) {
      const w = world(), v = w.as(harry, "video.create", { kind: "short", title: old }), title = "The slip that cost the title"; w.clock.now += 11 * 60_000; w.as(harry, "video.update", { id: v.id, title }); w.as(harry, "video.update", { id: v.id, stage: "making" }); w.as(claude, "video.working", { id: v.id, text: "Making version 1 of The slip" });
      w.as(harry, "video.forget", { id: v.id }); expect(w.as(harry, "events.list", { videoId: v.id }).map((e) => e.text)).toEqual([`001 ${title}: Making version 1 of The slip`, `001 ${title}: Idea to Making`, `001 ${title}`]);
    }
  });
  it("writes a line for each of many, and sends no message for each of them", () => {
    const { w, v } = told(), ids = [v.id, ...[1, 2, 3].map((i) => w.as(harry, "video.create", { title: `Another ${i}` }).id)]; w.as(harry, "hook.save", { name: "Everything", url: "https://example.com/x", kinds: ["changed", "stage"] });
    const jobs = () => w.in((c) => c.count("SELECT count(*) n FROM jobs WHERE kind='hook.send'")), of = (id: string) => w.as(harry, "events.list", { videoId: id }).map((e) => e.kind);
    w.as(harry, "video.many", { ids, set: { who: "u_mikey", stage: "making" } }); for (const id of ids) expect(of(id)).toEqual(["stage", "changed", "video_made"]); expect(jobs()).toBe(0);
    w.as(harry, "video.archiveMany", { ids }); expect(of(ids[3]!)[0]).toBe("changed"); expect(jobs()).toBe(0);
    w.as(harry, "video.archiveMany", { ids, on: false }); expect(of(ids[3]!)[0]).toBe("stage"); w.as(mikey, "video.many", { ids: ids.slice(0, 2), set: { who: null } }); expect(jobs()).toBe(2);
  });
  it("follows a post, with dates that stay true", () => {
    const { w, v, yt, acc, news, read } = told(), tt = acc("tiktok", "Knowit: Daily"), tick = () => { w.clock.now += 60_000; }; w.upload(mikey, v.id); news();
    tick(); const p = w.as(claude, "post.prepare", { videoId: v.id, day: "2026-12-29", time: "18:00", accounts: [{ accountId: yt.id }, { accountId: tt.id }] }); expect(news()).toEqual(["Mikey's Claude: Got a post ready for Tue 29 Dec, 18:00"]);
    tick(); w.as(trusted, "post.approve", { id: p.id, said: "yes, post it", seen: p.print }); expect(news()).toEqual(['Mikey: Said yes to the post for Tue 29 Dec, 18:00 (Passed on by Mikey\'s Claude: "yes, post it")', "Mikey: Approved version 1"]);
    tick(); w.as(harry, "post.move", { id: p.id, day: "2027-01-04", time: "19:00" }); tick(); w.as(helper, "post.move", { id: p.id, day: "2026-12-28", time: "19:30" });
    expect(news()).toEqual(["Sam: The post needs a new yes (The time changed.)", "Sam: Moved the post to Mon 28 Dec, 19:30", "Harry: Moved the post to Mon 4 Jan, 19:00"]);
    w.clock.now = Date.parse("2026-12-28T20:00:00Z"); w.in((c) => postMissed(c, p.id)); expect(news()).toEqual(["The hub: Nobody said yes in time"]);
    tick(); w.as(harry, "post.approve", { id: p.id, at: w.clock.now + 60_000 }); expect(news()).toEqual(["Harry: Said yes to the post for Mon 28 Dec, 20:02"]);
    tick(); w.in((c) => { const [a, b] = targetsOf(c, p.id); targetDone(c, a!, { externalId: "x", link: "https://youtu.be/x", at: c.now, source: "hub" }); targetFailed(c, b!, "TikTok said: the video is too long."); });
    expect(news()).toEqual(["The hub: It did not go out on Knowit: Daily (TikTok said: the video is too long.)", "The hub: It went out on Knowit Ball https://youtu.be/x"]);
    // Something that has to come off there again is no post that failed.
    tick(); w.in((c) => c.event("post_failed", { videoId: v.id, postId: p.id, accountId: yt.id, text: `001 One on one on Knowit Ball: it had gone public on YouTube before it could be taken back. The hub made it private again.`, data: { link: "https://studio.youtube.com/video/x/edit" } })); expect(news()).toEqual(["The hub: Taking it back from Knowit Ball (It had gone public on YouTube before it could be taken back. The hub made it private again.) https://studio.youtube.com/video/x/edit"]);
    tick(); w.in((c) => targetByHand(c, targetsOf(c, p.id)[1]!)); tick(); w.as(harry, "post.handDone", { targetId: p.targets[1]!.id, link: "https://tiktok.com/x" }); expect(news()).toEqual(["Harry: Posted it on Knowit: Daily by hand https://tiktok.com/x", "The hub: Time to post it by hand on Knowit: Daily"]);
    expect(read().every((l) => !/Today|Tomorrow|Yesterday|undefined|null/.test(l.says))).toBe(true);
  });
  it("knows about a yes that was given to many videos at once, and skips a line said twice", () => {
    const { w, v, news } = told(), more = [1, 2, 3].map((i) => w.as(harry, "video.create", { title: `Another ${i}` })), ids = [v, ...more].map((x) => w.upload(mikey, x.id).id); news(); w.clock.now += 1000;
    w.as(harry, "version.approveMany", { ids }); expect(news()).toEqual(["Harry: Approved version 1"]);
    const e = (id: number, kind: string, o: object = {}) => ({ id, at: id, kind, by: "u_harry", via: "site" as const, label: null, text: `001 A: ${kind}`, accountId: null, data: null, ...o }), n = { tz: "UTC", account: () => undefined, person: () => "Harry", video: "001 A" };
    expect(lines([e(1, "script_saved"), e(2, "script_saved"), e(3, "script_saved", { by: "u_mikey" }), e(4, "something_new")] as never, [], n, true).map((l) => [l.id, l.says, l.more])).toEqual([["4", "Something changed", "something_new"], ["3", "Changed the script", null], ["2", "Changed the script", null]]);
    // While older lines are not loaded yet, a yes from before them is not put in the wrong place.
    const old = [{ id: "r1", n: 1, approvedBy: "u_harry", approvedAt: 1, approvedVia: null }]; expect(lines([e(5, "video_made")] as never, old, n, false).length).toBe(1); expect(lines([e(5, "video_made")] as never, old, n, true).length).toBe(2);
  });
});

describe("the format", () => {
  it("gives another number when that one is taken, and the old one back", () => {
    const { w, v } = start(), long = w.as(harry, "video.create", { title: "A long one", kind: "long" }), set = (o: object) => { const r = w.as(harry, "video.update", { id: v.id, ...o }); return `${r.kind} ${r.code}`; }; expect([v.code, long.code]).toEqual(["001", "001"]);
    expect(set({ kind: "long" })).toBe("long 002"); expect(w.as(harry, "events.list", { videoId: v.id })[0]!.text).toBe("002 Where are they now: Real Madrid 2018: Made it a long. Its number is 002 now, it was 001");
    // Undo gives back the very number it had, and the history forgets it.
    expect(set({ kind: "short", num: 1 })).toBe("short 001"); expect(w.as(harry, "events.list", { videoId: v.id }).map((e) => e.kind)).toEqual(["video_made"]);
    // Not when somebody else has that number by now, and never without the format.
    set({ kind: "long" }); w.as(harry, "video.create", { title: "Took the place", kind: "short" }); expect(set({ kind: "short", num: 1 })).toBe("short 002"); expect(() => set({ num: 7 })).toThrow("keeps its number");
  });
});
