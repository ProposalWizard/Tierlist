/** The plan: the rules behind the table, the board and the notebook, and the order things come in. */
import { describe, expect, it } from "vitest";
import type { VideoCard } from "../shared/types";
import { alike, fits, fold, MADE, parts, rowOf, signOf, sorted, usual, type Want } from "../web/src/screens/plan/order";
import { claude, harry, mikey, viewer, world } from "./world";

const HOUR = 3600_000, DAY = 24 * HOUR;
function plan() {
  const w = world(), yt = w.as(harry, "account.add", { platform: "youtube", name: "Knowit Ball" }); w.hub("account.joined", { id: yt.id, platform: "youtube", how: "own", externalId: "UC1", name: "Knowit Ball", personId: harry.personId, sealed: "x" });
  const make = (title: string, o: object = {}) => w.as(harry, "video.create", { title, ...o });
  return { w, yt, make };
}
function booked(o: { yes?: boolean } = {}) {
  const p = plan(), v = p.make("Where are they now: Real Madrid 2018"); p.w.upload(harry, v.id);
  const post = p.w.as(harry, "post.prepare", { videoId: v.id, day: "2026-12-29", time: "18:00", accounts: [{ accountId: p.yt.id }] }); if (o.yes !== false) p.w.as(harry, "post.approve", { id: post.id });
  return { ...p, v, post };
}

describe("a day that belongs to a post", () => {
  it("can't be changed on the plan alone, and the reason says what to do", () => {
    const { w, v, post } = booked();
    for (const who of [harry, claude]) expect(() => w.as(who, "video.update", { id: v.id, planDate: "2026-12-31" })).toThrow("001 Where are they now: Real Madrid 2018 has a post booked for tomorrow, 18:00. Move that post instead.");
    expect(() => w.as(harry, "video.update", { id: v.id, planTime: null })).toThrow(/Move that post instead/); expect(w.as(harry, "video.get", { id: v.id }).video).toMatchObject({ planDate: "2026-12-29", planTime: "18:00" });
    // The same day again, and everything else about the video, is fine.
    expect(w.as(harry, "video.update", { id: v.id, planDate: "2026-12-29", planTime: "18:00", hook: "Question" }).hook).toBe("Question");
    w.as(harry, "post.move", { id: post.id, day: "2026-12-30", time: "19:30" }); expect(w.as(harry, "video.get", { id: v.id }).video).toMatchObject({ planDate: "2026-12-30", planTime: "19:30", postState: "approved" });
    w.as(harry, "post.cancel", { id: post.id }); expect(w.as(harry, "video.update", { id: v.id, planDate: "2027-01-04", planTime: null })).toMatchObject({ planDate: "2027-01-04", planTime: null });
  });
  it("refuses a yes to a post that changed after it was shown, whatever changed", () => {
    const { w, v, post, yt } = booked({ yes: false }), print = () => w.as(harry, "post.get", { id: post.id }).print, first = print(); expect(w.as(harry, "today", {}).needYes[0]!.print).toBe(first);
    const says = "This changed while you were looking at it.", yes = (seen: string) => w.as(harry, "post.approve", { id: post.id, seen });
    w.as(claude, "post.words", { targetId: post.targets[0]!.id, words: { title: "Another title" } }); expect(() => yes(first)).toThrow(says); const two = print(); expect(two).not.toBe(first);
    w.as(claude, "post.move", { id: post.id, day: "2026-12-30", time: "18:00" }); expect(() => yes(two)).toThrow(says); const three = print();
    const pr = w.as(harry, "account.add", { platform: "practice", name: "Practice" }); w.as(claude, "post.accounts", { id: post.id, accountIds: [yt.id, pr.id] }); expect(() => yes(three)).toThrow(says); const four = print();
    const next = w.upload(mikey, v.id); w.as(claude, "post.version", { id: post.id, versionId: next.id }); expect(() => yes(four)).toThrow(says); expect(w.as(harry, "post.get", { id: post.id }).state).toBe("draft");
    // A note that nobody posts changes nothing. What is on the screen now is what gets the yes.
    const five = print(); w.as(claude, "post.note", { id: post.id, note: "For the weekend" }); expect(yes(five).state).toBe("approved");
  });
  it("is not sent at once when somebody takes the time off a booked post: it waits for a new yes", () => {
    const { w, post } = booked(); expect(w.jobs().some((j) => j.kind === "post.step")).toBe(true);
    const r = w.as(harry, "post.move", { id: post.id, at: null }); expect([r.state, r.at, r.approvedBy]).toEqual(["draft", null, null]); expect(w.jobs().filter((j) => j.kind === "post.step" || j.kind === "post.missed")).toEqual([]);
  });
  it("counts from the moment the post is waiting for a yes, but not without a time", () => {
    const { w, v } = booked({ yes: false }); expect(() => w.as(claude, "video.update", { id: v.id, planDate: "2027-01-01" })).toThrow(/a post waiting for a yes for tomorrow, 18:00/);
    const { w: x, make } = plan(), b = make("B"); x.upload(harry, b.id); x.as(harry, "post.prepare", { videoId: b.id }); expect(x.as(harry, "video.update", { id: b.id, planDate: "2027-01-01" }).planDate).toBe("2027-01-01");
  });
});

describe("many at once", () => {
  it("changes the ticked ones, says how many, and leaves booked days alone", () => {
    const { w, v, make } = booked(), a = make("A"), b = make("B", { kind: "long" });
    const r = w.as(harry, "video.many", { ids: [a.id, b.id, b.id, v.id, "v_gone"], set: { planDate: "2027-01-02", planTime: "17:00" } }); expect(r).toEqual({ changed: 2, kept: [{ id: v.id, code: "001", title: v.title }] });
    const all = new Map(w.as(harry, "videos.list", {}).map((x) => [x.id, x])); expect([a, b, v].map((x) => [all.get(x.id)!.planDate, all.get(x.id)!.planTime])).toEqual([["2027-01-02", "17:00"], ["2027-01-02", "17:00"], ["2026-12-29", "18:00"]]);
    // With something else to change too, the booked one takes that part.
    expect(w.as(harry, "video.many", { ids: [a.id, v.id], set: { who: "Mikey", planDate: null } })).toMatchObject({ changed: 2, kept: [{ code: "001" }] }); expect(w.as(harry, "video.get", { id: v.id }).video).toMatchObject({ who: "u_mikey", planDate: "2026-12-29" });
  });
  it("uses the words already in the lists, and adds new ones", () => {
    const { w, make } = plan(), a = make("A", { audience: "Man United fans" }), b = make("B"); w.as(harry, "video.many", { ids: [b.id], set: { audience: "man united FANS", series: "Brand new series" } });
    expect(w.as(harry, "video.get", { id: b.id }).video).toMatchObject({ audience: a.audience, series: "Brand new series" }); expect(w.as(harry, "basics", {}).choices.series).toContain("Brand new series");
  });
  it("moves a stage once, with one line of news for a few and none for a crowd", () => {
    const { w, make } = plan(), ids = ["A", "B", "C", "D", "E"].map((t) => make(t).id); w.events.length = 0; w.as(harry, "video.many", { ids: ids.slice(0, 2), set: { stage: "script" } }); expect(w.events.filter((e) => e === "stage").length).toBe(2);
    w.events.length = 0; expect(w.as(harry, "video.many", { ids, set: { stage: "making" } }).changed).toBe(5); expect(w.events).toEqual([]); expect(() => w.as(viewer, "video.many", { ids, set: { stage: "idea" } })).toThrow();
  });
  it("puts many away and brings them back, except one with a post on its way", () => {
    const { w, v, make } = booked(), a = make("A"), b = make("B"), r = w.as(harry, "video.archiveMany", { ids: [a.id, b.id, v.id] }); expect(r).toEqual({ changed: [a.id, b.id], kept: [{ id: v.id, code: "001", title: v.title }] });
    expect(w.as(harry, "videos.list", {}).map((x) => x.id)).toEqual([v.id]); expect(w.as(harry, "videos.list", { archived: true }).length).toBe(2);
    expect(w.as(harry, "video.archiveMany", { ids: r.changed, on: false }).changed.length).toBe(2); expect(w.as(harry, "videos.list", {}).length).toBe(3);
    expect(() => w.as(claude, "video.archiveMany", { ids: [a.id] })).toThrow(/Only a person can do that/); expect(() => w.as(viewer, "video.archiveMany", { ids: [a.id] })).toThrow();
  });
});

describe("finding and the notebook", () => {
  it("finds words inside scripts", () => {
    const { w, make } = plan(), a = make("A", { script: "Seven hundred thousand pounds a week" }); make("B", { script: "100% true" }); expect(w.as(viewer, "scripts.find", { q: "THOUSAND pounds" })).toEqual([a.id]); expect(w.as(viewer, "scripts.find", { q: "0% t" }).length).toBe(1); expect(w.as(viewer, "scripts.find", { q: "_" })).toEqual([]);
  });
  it("lists pages and whiteboards that belong to no video, last changed first, with who changed them", () => {
    const { w, make } = plan(), v = make("A video", { script: "The script" });
    const page = w.as(harry, "doc.save", { kind: "page", title: "January plan", body: "# January\n\n- [ ] **Quizzes** on [Mondays](https://example.com)\n![Team](hub:file/f1234)" }); w.clock.now += HOUR;
    const board = w.as(harry, "board.create", { title: "Thumbnails" }), mine = w.as(harry, "board.open", { videoId: v.id }); w.clock.now += HOUR;
    w.as(mikey, "board.put", { boardId: board.id, items: [{ kind: "note", x: 0, y: 0, data: { text: "Bigger faces" } }, { kind: "note", x: 300, y: 0, data: { text: "Less text" } }] });
    const all = (a = {}) => w.as(viewer, "notebook.list", a), list = all(); expect(list.rows.map((r) => [r.type, r.title, r.start, r.things, r.by])).toEqual([["board", "Thumbnails", "Bigger faces · Less text", 2, "u_mikey"], ["page", "January plan", "January · Quizzes on Mondays · Team", 0, "u_harry"]]); expect([list.inside, list.gone]).toEqual([2, 0]);
    expect(all({ inside: true }).rows.map((r) => [r.type, r.video?.id ?? null]).sort()).toEqual([["board", null], ["board", v.id], ["page", null], ["script", v.id]].sort());
    expect(all({ q: "bigger FACES" }).rows.map((r) => r.id)).toEqual([board.id]); expect(all({ q: "mondays" }).rows.map((r) => r.id)).toEqual([page.id]); expect(all({ q: "a video", inside: true }).rows.length).toBe(2); expect(all({ q: "a video" }).rows).toEqual([]);
    w.as(harry, "doc.archive", { id: page.id, on: true }); w.as(harry, "board.archive", { id: mine.id, on: true }); expect(all().rows.map((r) => r.id)).toEqual([board.id]); expect(all({ archived: true }).rows.map((r) => r.id)).toEqual([page.id]); expect([all().inside, all().gone]).toEqual([1, 1]);
  });
  it("reads a whiteboard in the order a person would, leaves out what was taken off, and says whose Claude wrote a page", () => {
    const { w } = plan(), b = w.as(harry, "board.create", { title: "Ideas" }), at = (x: number, y: number, text: string) => ({ kind: "note" as const, x, y, data: { text } });
    const items = w.as(harry, "board.put", { boardId: b.id, items: [at(400, 10, "second"), at(0, 300, "third"), at(0, 0, "first"), at(0, 600, "gone")] }); w.clock.now += 1000; w.as(mikey, "board.take", { boardId: b.id, ids: [items[3]!.id] }); w.as(harry, "board.create", { title: "Empty one" });
    w.as(claude, "doc.save", { kind: "page", title: "By a Claude", body: "Hello" }); const rows = w.as(viewer, "notebook.list", {}).rows, one = (t: string) => rows.find((r) => r.title === t)!;
    expect(one("Ideas")).toMatchObject({ start: "first · second · third", things: 3, by: "u_mikey", label: null }); expect(one("Empty one")).toMatchObject({ start: "", things: 0, by: "u_harry" }); expect(one("By a Claude")).toMatchObject({ via: "claude", label: claude.label, by: claude.personId });
  });
  it("knows when a video went out", () => {
    const { w, yt, make } = plan(), v = make("A"), at = w.clock.now - 3 * DAY; expect(v.outAt).toBeNull(); w.upload(harry, v.id);
    w.as(harry, "post.log", { accountId: yt.id, videoId: v.id, link: "https://www.youtube.com/shorts/abcdefghijk", at }); expect(w.as(harry, "videos.list", {})[0]).toMatchObject({ outAt: at, out: 1 });
  });
});

/* ------------------------------------------------ the order things come in: no hub needed */
const TODAY = "2026-12-28", NOW = Date.parse("2026-12-28T10:00:00Z"), TZ = "Europe/London";
let n = 0;
const card = (title: string, o: Partial<VideoCard> = {}): VideoCard => ({
  id: `v${++n}`, kind: "short", num: n, code: String(n).padStart(3, "0"), title, stage: "idea", who: null, hook: null, series: null, audience: null, note: null, planDate: null, planTime: null, planAccounts: null, words: null, approvedVersionId: null, latestVersionId: null, coverId: null, swipeId: null,
  by: "u_harry", via: "site", at: NOW - DAY + n, changedAt: NOW, stageAt: NOW - DAY, archivedAt: null, poster: null, latest: null, approved: null, versions: 0, openNotes: 0, hasScript: false, examples: 0, nextPostAt: null, postState: null, postId: null, views: null, out: 0, outAt: null, ...o,
});
const row = (v: VideoCard) => rowOf(v, TZ, TODAY, NOW), NONE: Want = { q: "", stage: "", kind: "", who: "", hook: "", series: "", audience: "", from: "", to: "" };
const names = (id: string) => ({ u_harry: "Harry", u_mikey: "Mikey" })[id] ?? "Someone";

describe("the day a video counts for", () => {
  it("is the post's own day, else the plan's, and the day it went out once it is out", () => {
    expect(row(card("a", { planDate: "2026-12-30", planTime: "18:00" }))).toMatchObject({ day: "2026-12-30", time: "18:00", from: "plan", late: false });
    expect(row(card("b", { planDate: "2026-12-30", nextPostAt: Date.parse("2026-12-31T23:30:00Z"), postState: "approved", stage: "scheduled" }))).toMatchObject({ day: "2026-12-31", time: "23:30", from: "post" });
    expect(row(card("c", { stage: "posted", outAt: Date.parse("2026-12-20T18:00:00Z"), nextPostAt: Date.parse("2026-12-20T17:55:00Z"), postState: "done" }))).toMatchObject({ day: "2026-12-20", time: "18:00", from: "out", old: false });
    expect(row(card("d", { stage: "posted", outAt: Date.parse("2026-12-10T18:00:00Z") })).old).toBe(true); expect(row(card("e", { stage: "posted", stageAt: NOW - 40 * DAY })).old).toBe(true);
  });
  it("never slips a day near midnight or in summer time", () => {
    expect(rowOf(card("a", { nextPostAt: Date.parse("2026-07-01T23:30:00Z"), postState: "draft" }), TZ, "2026-07-01", Date.parse("2026-07-01T10:00:00Z"))).toMatchObject({ day: "2026-07-02", time: "00:30", late: false });
    expect(rowOf(card("b", { nextPostAt: Date.parse("2026-12-29T02:00:00Z"), postState: "approved" }), "America/New_York", TODAY, NOW)).toMatchObject({ day: "2026-12-28", time: "21:00" });
    expect(row(card("c", { planDate: "2026-12-28" })).late).toBe(false); expect(row(card("d", { planDate: "2026-12-27" })).late).toBe(true);
  });
  it("gives back the same row while nothing changed", () => { const v = card("a", { planDate: TODAY }); expect(row(v)).toBe(row(v)); expect(rowOf(v, TZ, "2026-12-29", NOW + DAY)).not.toBe(row(card("a"))); });
});

describe("the order", () => {
  it("is the nearest day, then no day with the newest first, then what is out with the last first", () => {
    const l = [card("old idea", { at: 1 }), card("out Monday", { stage: "posted", outAt: Date.parse("2026-12-21T18:00:00Z") }), card("Friday", { planDate: "2027-01-01" }), card("today late", { planDate: TODAY, planTime: "21:00" }), card("new idea", { at: 9 }), card("today early", { planDate: TODAY, planTime: "09:00" }), card("today some time", { planDate: TODAY }), card("out Sunday", { stage: "posted", outAt: Date.parse("2026-12-27T18:00:00Z") }), card("late", { planDate: "2026-12-20" })].map(row);
    expect([...l].sort((a, b) => usual(a, b)).map((r) => r.v.title)).toEqual(["late", "today early", "today late", "today some time", "Friday", "new idea", "old idea", "out Sunday", "out Monday"]); expect(sorted(l, "", names).map((r) => r.v.title)[0]).toBe("late");
  });
  it("sorts by any heading, both ways, with empty ones last both times", () => {
    const l = [card("10 clubs", { who: "u_mikey", series: "Quiz" }), card("9 clubs", { who: "u_harry", stage: "making" }), card("Ángel", { series: "Question", stage: "review" })].map(row), t = (s: string) => sorted(l, s, names).map((r) => r.v.title);
    expect(t("title")).toEqual(["9 clubs", "10 clubs", "Ángel"]); expect(t("-title")).toEqual(["Ángel", "10 clubs", "9 clubs"]); expect(t("who")).toEqual(["9 clubs", "10 clubs", "Ángel"]); expect(t("-who")).toEqual(["10 clubs", "9 clubs", "Ángel"]);
    expect(t("series")).toEqual(["Ángel", "10 clubs", "9 clubs"]); expect(t("-series")).toEqual(["10 clubs", "Ángel", "9 clubs"]); expect(t("-stage")).toEqual(["Ángel", "9 clubs", "10 clubs"]); expect(t("nonsense")).toEqual(sorted(l, "", names).map((r) => r.v.title));
  });
  it("folds away what has been out for two weeks, unless that is all there is", () => {
    const old = [card("a", { stage: "posted", outAt: 1 }), card("b", { stage: "posted", outAt: 2 })].map(row), one = row(card("c")); expect(fold([one, ...old], false)).toEqual({ shown: [one], folded: 2 }); expect(fold([one, ...old], true).shown.length).toBe(3); expect(fold(old, false)).toEqual({ shown: old, folded: 0 });
  });
  it("groups by week with late first, no date in the middle and the past last", () => {
    const l = [card("past", { stage: "posted", outAt: Date.parse("2026-12-22T18:00:00Z") }), card("before", { stage: "posted", outAt: Date.parse("2026-12-15T18:00:00Z") }), card("someday"), card("next", { planDate: "2027-01-05" }), card("now", { planDate: TODAY }), card("late", { planDate: "2026-12-25" }), card("far", { planDate: "2027-01-20" })].map(row);
    expect(parts(l, "week", TODAY, names)!.map((p) => [p.name, p.rows.map((r) => r.v.title)])).toEqual([["Late", ["late"]], ["This week", ["now"]], ["Next week", ["next"]], ["Week of Mon 18 Jan", ["far"]], ["No date", ["someday"]], ["Last week", ["past"]], ["Week of Mon 14 Dec", ["before"]]]);
    expect(parts(l, "stage", TODAY, names)!.map((p) => p.name)).toEqual(["Idea", "Posted"]); expect(parts([card("x", { who: "u_mikey" }), card("y"), card("z", { who: "u_harry" })].map(row), "who", TODAY, names)!.map((p) => p.name)).toEqual(["Harry", "Mikey", "Nobody yet"]); expect(parts(l, "constructor", TODAY, names)).toBeNull();
  });
});

describe("filters and signs", () => {
  it("finds words in any order, without accents, by number, and in scripts", () => {
    const r = row(card("Mbappé or Haaland?", { series: "Quizzes", who: "u_harry", planDate: "2026-12-30" })), q = (s: string, x: Partial<Want> = {}) => fits(r, { ...NONE, q: s, ...x });
    expect([q("haaland mbappe"), q("QUIZ"), q(r.v.code), q("messi"), q("  ")]).toEqual([true, true, true, false, true]); expect(fits(r, { ...NONE, q: "messi" }, new Set([r.v.id]))).toBe(true); expect(fits(r, { ...NONE, q: "messi", stage: "posted" }, new Set([r.v.id]))).toBe(false);
    expect([q("", { who: "u_harry" }), q("", { who: "none" }), q("", { from: "2026-12-30", to: "2026-12-30" }), q("", { from: "2026-12-31" }), q("", { kind: "long" })]).toEqual([true, false, true, false, false]); expect(fits(row(card("x")), { ...NONE, to: "2027-01-01" })).toBe(false); expect(fits(row(card("x")), { ...NONE, who: "none" })).toBe(true);
  });
  it("shows what is being made, and everything once somebody asks for more", () => {
    const film = { id: "r1", n: 1, notes: 0, approved: false, at: NOW } as VideoCard["latest"], all = [card("idea"), card("script", { stage: "script" }), card("making", { stage: "making" }), card("a cut to look at", { stage: "review", latest: film }), card("at review with no film", { stage: "review" }), card("finished", { stage: "ready", latest: film }), card("finished, film elsewhere", { stage: "ready" }), card("scheduled", { stage: "scheduled", postState: "approved", nextPostAt: NOW + DAY, latest: film }), card("scheduled by hand", { stage: "scheduled" }), card("out", { stage: "posted", outAt: NOW - DAY })].map(row);
    const names = (x: Partial<Want>) => all.filter((r) => fits(r, { ...NONE, ...x })).map((r) => r.v.title);
    expect(names({ stage: MADE })).toEqual(["idea", "script", "making", "at review with no film", "scheduled by hand"]); expect(names({})).toHaveLength(all.length); expect(names({ stage: "ready" })).toEqual(["finished", "finished, film elsewhere"]); expect(names({ stage: "review" })).toEqual(["a cut to look at", "at review with no film"]);
  });
  it("says the one thing worth knowing", () => {
    const v3 = { id: "r3", n: 3, at: 1, by: "u_harry", approved: false, seconds: 30, notes: 0 };
    expect(signOf(card("a"))).toBeNull(); expect(signOf(card("a", { latest: v3 }))).toEqual({ text: "v3 to review", tone: "warn" }); expect(signOf(card("a", { latest: { ...v3, approved: true }, approved: { id: "r3", n: 3 } }))).toEqual({ text: "v3 approved", tone: "good" });
    expect(signOf(card("a", { postState: "failed", latest: v3 }))!.tone).toBe("bad"); expect(signOf(card("a", { postState: "draft", latest: v3 }))!.text).toBe("Needs a yes"); expect(signOf(card("a", { stage: "posted", views: 12400, latest: v3 }))).toEqual({ text: "12K views" });
  });
  it("spots a title that is nearly the same as another", () => {
    const l = [card("Guess the player from 3 clubs"), card("Guess the manager"), card("Ronaldo or Messi, 10 questions")]; expect(alike("Guess the Player from 3 Clubs!", l).map((v) => v.title)).toEqual([l[0]!.title]); expect(alike("Ronaldo or Messi", l).length).toBe(1); expect(alike("Best free kicks of 2026", l)).toEqual([]); expect(alike("Gue", l)).toEqual([]);
    // A typo or an extra letter is still the same title. The next one in a series is not.
    const m = [card("5 clubs that no longer exist"), card("Top five goals no. 7"), card("Table after the weekend")]; const of = (t: string) => alike(t, m).map((v) => v.title);
    expect(of("5 clubs that no longer exists")).toEqual([m[0]!.title]); expect(of("5 clubs taht no longer exist")).toEqual([m[0]!.title]); expect(of("Top five goals no. 8")).toEqual([]); expect(of("Top five goals no. 7")).toEqual([m[1]!.title]); expect(of("Table before the weekend")).toEqual([]);
  });
});
