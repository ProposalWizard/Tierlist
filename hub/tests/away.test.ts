/**
 * "Delete the combined eleven one", said to a chat: it is put away in one call, nothing is lost, and the same words bring it back.
 * And nothing is made twice: Harry's chat once wrote a second "January plan" next to the first, and nobody was told.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { instructions } from "../worker/connector/tools";
import { door, fill, type Door } from "./door";

const SITE = "https://hub.test", MIN = 60_000;
let d: Door, f: ReturnType<typeof fill>, me: string; beforeEach(() => { d = door(); f = fill(d, 14); me = d.key(); });
const say = async (key: string, tool: string, args: object = {}) => { const r = await d.use(key, tool, args as Record<string, unknown>); expect(r.error, r.text).toBe(false); return r.text; };
const no = async (key: string, tool: string, args: object = {}) => { const r = await d.use(key, tool, args as Record<string, unknown>); expect(r.error, r.text).toBe(true); return r.text; };
const first = (t: string) => t.split("\n")[0]!, H = () => f.H, pages = (away = false) => f.r.as(H(), "notebook.list", { inside: true, ...(away ? { archived: true } : {}) }).rows, video = (id: string) => f.r.as(H(), "video.find", { q: id }).video!;
const bot = (job: "social" | "maker" | "game" | "scout", label = "Grok") => d.key({ kind: "bot", label, job });
const combined = () => f.r.as(H(), "video.create", { title: "Combined eleven: City and Arsenal", kind: "static" });

describe("\"delete it\"", () => {
  it("puts a video away in one call, by a few words of its title, and says how it comes back", async () => {
    const v = combined(), t = await say(me, "save_video", { video: "the combined eleven one", away: true }); expect(t).toBe(`Put away: static ${v.code} "Combined eleven: City and Arsenal", ${v.id}.\nNothing is lost. To bring it back: save_video with video "static ${v.code}" and away false, or here: ${SITE}/knowitball/video/${v.id}`); expect(video(v.id).archivedAt).not.toBeNull();
    expect(await say(me, "find", { search: "combined eleven" })).toMatch(/^Nothing found/); expect(await say(me, "calendar")).not.toContain("Combined eleven");
    // Asked for again, it is said where it went. And the same words bring it back.
    expect(await no(me, "open", { what: "combined eleven" })).toBe(`static ${v.code} "Combined eleven: City and Arsenal" was put away. To bring it back: save_video with video "static ${v.code}" and away false.`);
    expect(first(await say(me, "save_video", { video: "combined eleven", away: false }))).toMatch(new RegExp(`^Brought back: static ${v.code} "Combined eleven: City and Arsenal" · idea · Harry`)); expect(video(v.id).archivedAt).toBeNull();
    expect(first(await say(me, "save_video", { video: v.id, away: false }))).toMatch(/^It isn't put away: static/);
  });
  it("lists what was put away, of every kind, and says how each comes back", async () => {
    expect(await say(me, "find", { what: "put away" })).toBe("Nothing is put away in Knowitball."); const v = combined(), p = f.r.as(H(), "doc.save", { title: "Old plan", body: "Three shorts" }), w = f.r.as(H(), "swipe.save", { url: "https://www.tiktok.com/@a/video/7300000000000000001", title: "Great opening" }), b = f.r.as(H(), "board.create", { title: "Summer ideas" });
    await say(me, "save_video", { video: v.id, away: true }); await say(me, "write", { to: "page", id: p.id, away: true }); await say(me, "write", { to: "whiteboard", id: b.id, away: true }); await say(me, "save_example", { id: w.id, away: true });
    const t = await say(me, "find", { what: "put away" }); expect(first(t)).toBe("Put away (4). To bring one back: save_video, write or save_example with away false"); for (const x of [`static ${v.code}`, p.id, b.id, w.id]) expect(t).toContain(x); expect(await say(me, "find", { what: "put away", search: "summer" })).toMatch(new RegExp(`^Put away \\(1\\)\\. To bring one back: write with away false\\n- ${b.id} `));
    const g = await say(bot("game", "Game dev"), "find", { what: "put away" }); expect(first(g)).toBe("Put away (4). To bring one back: save_video, write or save_example with away false"); expect(first(await say((await d.join({ who: [d.ids.vee, "vee"] })).tokens.access_token, "find", { what: "put away" }))).toBe("Put away (4)");
  });
  it("names the post that is on its way, instead of leaving a post without its video", async () => {
    const at = { videoId: f.videos[0]!, day: "2026-12-28", time: "21:30", accounts: [{ accountId: f.acc.tt.id }] }, p = f.r.as(H(), "post.prepare", at); f.r.as(H(), "post.approve", { id: p.id }); const t = await no(me, "save_video", { video: "short 1", note: "not now", away: true });
    expect(t).toBe(`001 Why Raphinha left Leeds for less money 1 has a post on its way, today, 21:30. Cancel that post first. If the person wants that too: change_post with post ${p.id} and cancel, then put the video away.`); expect(video(f.videos[0]!)).toMatchObject({ archivedAt: null, note: null });
    expect(await no(bot("maker"), "save_video", { video: "short 1", away: true })).toContain(`Cancel that post first. Mikey can do that here: ${SITE}/knowitball/video/${f.videos[0]}?tab=post`);
    await say(me, "change_post", { post: p.id, cancel: true }); expect(await say(me, "save_video", { video: "short 1", away: true })).toMatch(/^Put away: short 001/);
  });
  it("says that a post without a yes is hidden with it", async () => { f.r.as(H(), "post.prepare", { videoId: f.videos[0]!, day: "2026-12-30", time: "18:00", accounts: [{ accountId: f.acc.tt.id }] }); expect(await say(me, "save_video", { video: "short 1", away: true })).toContain("\nIts post for Wed 30 Dec, 18:00 without a yes is hidden with it and can't go out.\nNothing is lost."); expect(await say(me, "today")).not.toContain("NEEDS A YES"); });
  it("keeps the other changes of the same call, and says so when somebody works on one that is away", async () => {
    await say(me, "save_video", { video: "short 7", note: "Too close to the last one", away: true }); expect(video(f.videos[6]!)).toMatchObject({ note: "Too close to the last one" }); expect(await say(me, "save_video", { video: "short 7", note: "Maybe in summer" })).toContain("\nIt is put away, so nobody sees it on the plan. away false brings it back.");
    const t = await say(me, "save_video", { video: "short 7", away: false, day: "friday" }); expect(first(t)).toMatch(/^Brought back: short 007 .* · planned Fri 1 Jan/); expect(video(f.videos[6]!)).toMatchObject({ archivedAt: null, planDate: "2027-01-01" }); expect(await no(me, "save_video", { away: true, title: "x" })).toBe("Say in video which one to put away.");
  });
  it("finds a page by its title, and asks when two have it", async () => {
    const p = f.r.as(f.M, "doc.save", { title: "January plan", body: "Three shorts a week" }), t = await say(me, "write", { to: "page", title: "january  plan", away: true }); expect(t).toBe(`Put away: page ${p.id} "January plan".\nNothing is lost. To bring it back: write with to page, id ${p.id} and away false, or here: ${SITE}/knowitball/page/${p.id}`); expect(pages(true).map((r) => r.id)).toEqual([p.id]);
    expect(await say(me, "open", { what: p.id })).toContain("\nIt is put away."); expect(await no(me, "write", { to: "page", title: "January plan", away: true })).toBe("There is no page called \"January plan\". Look for it with find, and use its id."); expect(await say(me, "write", { to: "page", title: "January plan", away: false })).toBe(`Brought back: page ${p.id} "January plan". ${SITE}/knowitball/page/${p.id}`);
    const two = f.r.as(f.M, "doc.save", { title: "January plan", body: "Other" }), q = await no(me, "write", { to: "page", title: "January plan", away: true }); expect(first(q)).toBe("There are 2 like that. Say which, by its id:"); expect(q).toContain(two.id); expect(q).toContain(p.id); expect(pages(true)).toHaveLength(0);
  });
  it("puts whiteboards away, and says that a script goes with its video", async () => {
    const b = f.r.as(H(), "board.write", { videoId: f.videos[7]!, lines: [{ text: "Opening shot" }] }).boardId!; expect(first(await say(me, "write", { to: "whiteboard", video: "short 8", away: true }))).toMatch(new RegExp(`^Put away: whiteboard ${b} "[^"]+", for short 008 `)); expect(await say(me, "open", { what: b })).toContain("\nIt is put away.");
    expect(await say(me, "write", { to: "whiteboard", id: b, away: false })).toContain(`${SITE}/knowitball/video/${f.videos[7]}?tab=board`); const s = f.r.as(H(), "doc.save", { videoId: f.videos[7]!, body: "Say this" }), why = "A script belongs to its video and goes away with it: save_video with away. To start the script again, open it and send an empty text with its rev.";
    expect(await no(me, "write", { to: "script", video: "short 8", away: true })).toBe(why); expect(await no(me, "write", { to: "page", id: s.id, away: true })).toBe(why); await say(me, "write", { to: "script", id: s.id, text: "", rev: s.rev }); expect(f.r.as(H(), "doc.get", { id: s.id })!.body).toBe("");
    expect(await no(me, "write", { to: "page", id: "vabcdefgh", away: true })).toContain("is not a page (d...) or a whiteboard (b...)"); expect(await no(me, "write", { to: "page", away: true })).toBe("Say which page: its id, or its title as it is written."); expect(await no(me, "write", { to: "page", title: "Old", text: "x", away: true })).toMatch(/^Nothing was changed\. Put it away in a call of its own/);
  });
  it("takes an example by its link", async () => {
    const url = "https://www.tiktok.com/@a/video/7300000000000000001", w = f.r.as(H(), "swipe.save", { url, title: "Great opening" }); expect(await say(me, "save_example", { link: url, away: true })).toBe(`Put away: example ${w.id} "Great opening".\nNothing is lost. To bring it back: save_example with id ${w.id} and away false, or here: ${SITE}/knowitball/swipe?open=${w.id}`); expect(await say(me, "find", { what: "examples" })).not.toContain("Great opening");
    expect(first(await say(me, "save_example", { link: url }))).toBe("It had been put away. Now it is back, so nothing was doubled."); await say(me, "save_example", { id: w.id, away: true }); expect(first(await say(me, "save_example", { id: w.id, away: false }))).toBe("Brought back."); expect(await no(me, "save_example", { link: "https://www.tiktok.com/@a/video/7300000000000000099", away: true })).toBe("That link is not in the swipe file.");
  });
  it("lets a bot put away only what it brought", async () => {
    const g = bot("game", "Game dev"), url = "https://www.tiktok.com/@a/video/7300000000000000001", p = f.r.as(H(), "doc.save", { title: "Harry's plan", body: "x" }), w = f.r.as(H(), "swipe.save", { url }); expect(await no(g, "write", { to: "page", id: p.id, away: true })).toBe("Game dev can only put away a page it wrote itself."); expect(await no(bot("social"), "save_example", { id: w.id, away: true })).toBe("Grok can only put away an example it saved itself."); expect(await no(g, "save_video", { video: "short 7", away: true })).toMatch(/^Game dev can only change an idea it brought itself/);
    await say(g, "save_video", { title: "The new header engine" }); expect(await say(g, "save_video", { video: "The new header engine", away: true })).toMatch(/^Put away: short \d+ "The new header engine"/); await say(g, "write", { to: "page", title: "This week in the game", text: "Headers" }); expect(await say(g, "write", { to: "page", title: "This week in the game", away: true })).toMatch(/^Put away: page/);
  });
  it("is in the first words of every chat that can do it", () => {
    const of = (key: string) => instructions(d.book.knock(key)!), l = (key: string) => of(key).split("\n").find((x) => x.includes("Delete it")); expect(l(me)).toBe('- "Delete it" means put it away: save_video, write or save_example with away true. It can always be brought back.'); expect(l(bot("social"))).toContain("save_video or save_example with away"); expect(l(d.key({ kind: "bot", label: "Eyes", job: "look" }))).toBeUndefined();
    for (const k of [me, bot("social"), bot("maker"), bot("game"), bot("scout")]) expect(of(k).length).toBeLessThan(1_800);
  });
});

describe("nothing is made twice", () => {
  it("names the page that has this title already, and makes a second one only when asked", async () => {
    const p = f.r.as(f.M, "doc.save", { title: "January plan", body: "Three shorts a week" }), t = await no(me, "write", { to: "page", title: "january plan", text: "Five shorts a week" });
    expect(t).toBe(`There is a page called "january plan" already:\n- ${p.id} · "January plan" · "Three shorts a week" · Mikey, just now\nNothing was written. To go on in that one, send its id with add, or open it first and change it. To make another one all the same, add new: true.`); expect(pages()).toHaveLength(1);
    await say(me, "write", { to: "page", id: p.id, add: "And one long" }); expect(await say(me, "write", { to: "page", title: "January plan", text: "Another one", new: true })).toMatch(/^Made page d/); expect(pages()).toHaveLength(2); expect(first(await no(me, "write", { to: "page", title: "January plan", text: "A third" }))).toBe("There are 2 pages called \"January plan\" already:");
  });
  it("takes the same page sent twice as one", async () => { const a = { to: "page", title: "Facts", text: "One\nTwo" }; await say(me, "write", a); expect(await say(me, "write", a)).toMatch(/^It is there already, word for word, so nothing was doubled: page d\w+ "Facts", rev 1\. http/); expect(pages()).toHaveLength(1); });
  it("lets every video have its own page with the same name", async () => { await say(me, "write", { to: "page", title: "Sources", video: "short 1", text: "a" }); expect(await say(me, "write", { to: "page", title: "Sources", video: "short 2", text: "b" })).toMatch(/^Made page/); expect(await no(me, "write", { to: "page", title: "Sources", video: "short 1", text: "c" })).toMatch(/^There is a page called "Sources" already:\n- d\w+ · "Sources" · for 001 /); });
  it("does the same for a whiteboard, and for a video", async () => {
    await say(me, "write", { to: "whiteboard", title: "Summer ideas", text: "- one" }); expect(await no(me, "write", { to: "whiteboard", title: "Summer ideas", text: "- two" })).toMatch(/^There is a whiteboard called "Summer ideas" already:\n- b\w+ · "Summer ideas" · 1 thing · "one" .*\nNothing was written\. To go on in that one, send its id\. /);
    const n = f.r.as(H(), "videos.list", {}).length; await say(me, "save_video", { title: "The match nobody saw" }); d.clock.now += MIN; const t = await no(me, "save_video", { title: "the match nobody  saw" }); expect(t).toMatch(/^There is a short with this title already: short \d+ "The match nobody saw" · idea · Mikey · v\w+\nNothing was made\. To change that one: save_video with video "short \d+"\. To make a second one all the same, add new: true\.$/); expect(f.r.as(H(), "videos.list", {})).toHaveLength(n + 1);
    expect(await no(bot("game", "Game dev"), "save_video", { title: "The match nobody saw" })).toContain("What you know about it can go in a note on that one."); await say(me, "save_video", { title: "The match nobody saw", kind: "long" }); await say(me, "save_video", { title: "The match nobody saw", new: true }); expect(f.r.as(H(), "videos.list", {})).toHaveLength(n + 3);
  });
});
