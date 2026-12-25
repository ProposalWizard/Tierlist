/**
 * A chat never hears of a tool it doesn't have. Mikey's own Claude was told "prepare_post only gets it ready" and "use mark_posted", and the game's bot "upload gives a link", while none of them had
 * that tool: a chat then tries it, fails, and tells the person something is broken. So every kind of key lives a whole day here, with everything a hub can hold, and every word it gets is read.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { instructions, TOOL_NAMES } from "../worker/connector/tools";
import type { KeyJobId } from "../shared/jobs";
import { door, fill, type Door } from "./door";

const HOUR = 3_600_000, DAY = 24 * HOUR;
/** Everything a hub can hold: posts in every state, posts nobody tied to a video, pages with history, whiteboards, examples read and not read, jobs, partners, files, a video that was put away. */
function busy(d: Door) {
  const f = fill(d, 14), { r, H, M, acc, videos: v } = f, wait = (ms: number) => { d.clock.now += ms; r.answers.forget(); };
  const doc = r.as(H, "doc.save", { videoId: v[6]!, body: "Screen: the gate\n\nSay: \"It never opens.\"" }), page = r.as(M, "doc.save", { title: "Plan for January", body: "Three shorts a week" }), about = r.as(M, "doc.save", { videoId: v[0]!, kind: "page", title: "Facts", body: "Leeds sold him in 2022" });
  wait(20 * 60_000); r.as(M, "doc.save", { id: page.id, body: "Four shorts a week", rev: page.rev, keep: true }); const old = r.as(H, "doc.history", { id: page.id })[0]!.id;
  const board = r.as(M, "board.write", { videoId: v[7]!, lines: [{ text: "Opening shot" }] }).boardId, loose = r.as(M, "board.create", { title: "Ideas for the summer" }).id;
  const swipe = r.as(H, "swipe.save", { url: "https://www.tiktok.com/@somebody/video/7300000000000000001", title: "Great opening" }), read = r.as(H, "swipe.save", { url: "https://www.tiktok.com/@somebody/video/7300000000000000002", title: "Great ending" }); r.as(M, "swipe.write", { id: read.id, read: { hook: "A question", beats: ["0:00 the question"], why: "You want to know", copy: "Open on the question" } });
  const partner = r.as(H, "partner.save", { name: "Four Four Fan", platform: "TikTok", idea: "A quiz together" }).id, job = r.as(H, "ask.create", { kind: "script", videoId: v[8]!, text: "Write the script" }).id, forMikey = r.as(H, "ask.create", { kind: "other", text: "A part two", for: "Mikey" }).id;
  const note = r.as(H, "note.add", { videoId: v[1]!, text: "The start is slow", atS: 2 }).id, mark = r.as(H, "note.add", { videoId: v[0]!, text: "Check the badge", atS: 1 }).id, one = r.as(H, "video.get", { id: v[0]! }).versions[0]!;
  const post = (i: number, more: object) => r.as(H, "post.prepare", { videoId: v[i]!, ...more } as never) as { id: string }, tt = [{ accountId: acc.tt.id }], hand = [{ accountId: acc.me.id }];
  const draft = post(0, { day: "2026-12-28", time: "21:30", accounts: tt }).id, booked = post(1, { day: "2026-12-29", time: "18:00", accounts: [...tt, ...hand] }).id; r.as(H, "post.approve", { id: booked });
  const byHand = post(2, { at: d.clock.now + HOUR, accounts: hand } as never).id; r.as(H, "post.approve", { id: byHand }); const off = r.as(H, "account.add", { platform: "x", name: "Not joined" }), stuck = post(3, { day: "2026-12-30", time: "12:00", accounts: [{ accountId: off.id }] }).id;
  const gone = post(4, { day: "2026-12-30", time: "12:00", accounts: tt }).id; r.as(H, "post.cancel", { id: gone });
  const out = r.as(H, "post.log", { accountId: acc.fb.id, videoId: v[9]!, link: "https://www.facebook.com/reel/900000000000009", at: d.clock.now - 3 * DAY }), found = r.as(H, "post.log", { accountId: acc.yt.id, title: "Live from the pub", at: d.clock.now - 5 * DAY });
  wait(HOUR + 60_000); r.upload(M, v[0]!); r.upload(M, v[1]!); const away = v[13]!; r.as(H, "video.archive", { id: away });
  return { ...f, doc, page, about, old, board, loose, swipe, read, partner, job, forMikey, note, mark, one, draft, booked, byHand, stuck, gone, out, found, away, off };
}
type Busy = ReturnType<typeof busy>;
type Call = [string, Record<string, unknown>];
const PARTS = ["words", "script", "whiteboard", "notes", "versions", "posts", "examples", "comments", "history"];
/** A day of looking, for everybody. */
const v13 = "World Cup 14";
const looks = (b: Busy): Call[] => [
  ["today", {}], ["calendar", { from: "this week", days: 14 }], ["calendar", { from: "last week" }], ["find", {}], ...["examples", "pages", "whiteboards", "files", "partners", "accounts"].map((what): Call => ["find", { what }]), ["find", { search: "the" }], ["find", { search: "zzzz" }], ["find", { who: "me" }], ["find", { stage: "posted" }], ["find", { what: "put away" }], ["open", { what: v13 }],
  ...[b.videos[0]!, b.videos[1]!, b.videos[6]!, b.videos[7]!, b.videos[9]!, b.videos[12]!, b.away].flatMap((what): Call[] => [["open", { what }], ["open", { what, parts: PARTS }], ...PARTS.map((p): Call => ["open", { what, parts: [p] }])]),
  ...[b.draft, b.booked, b.byHand, b.stuck, b.gone, b.out.id, b.found.id, b.doc.id, b.page.id, b.about.id, b.old, b.board!, b.loose, b.swipe.id, b.read.id, b.partner, b.job, b.forMikey, b.note, b.one.id, b.one.files[0]!, b.acc.tt.id, b.off.id].map((what): Call => ["open", { what }]), ["open", { what: b.page.id, parts: ["history"] }],
  ["open", { what: "https://www.tiktok.com/@nobody/video/7300000000000000099" }], ["open", { what: "rules tiktok short" }], ["open", { what: "nothing like this" }], ["results", {}], ["results", { from: "last week" }], ["results", { compare: ["platform"] }], ["results", { short: true }], ["results", { search: "zzzz" }],
];
/** A day of work: what goes right, and what goes wrong. */
const works = (b: Busy): Call[] => {
  const v = b.videos; return [
    ["save_video", { title: "A new idea", day: "friday", time: "18:00", accounts: ["tiktok"] }], ["save_video", { title: "Now", day: "today", time: "now" }], ["save_video", { video: v[6], note: "Slower" }], ["save_video", { video: "A new idea", hook: "Question" }], ["save_video", { video: v[6], working: "Cutting it" }], ["save_video", { video: v[6], words: { caption: "Look" } }], ["save_video", { video: v[6] }], ["save_video", {}], ["save_video", { video: v[1], day: "friday" }], ["save_video", { title: "A new idea" }], ["save_video", { video: "A new idea", hook: "Can you name the kit?" }], ["save_video", { video: "A new idea", hook: "Countdown", new_kind: true, series: "Kits" }], ["save_example", { link: "https://www.tiktok.com/@somebody/video/7300000000000000009", hook: "Can you name the kit?" }], ["save_video", { video: v[1], away: true }], ["save_video", { video: v[0], away: true }], ["save_video", { video: v[0], away: false }], ["save_video", { video: "A new idea", away: true }], ["save_video", { video: "A new idea", note: "x" }], ["save_video", { video: "A new idea", away: false }],
    ["write", { to: "page", title: "A page", text: "Hello" }], ["write", { to: "page", id: b.page.id, text: "Other words" }], ["write", { to: "page", id: b.page.id, add: "One more line" }], ["write", { to: "page", id: b.about.id, add: "One more line" }], ["write", { to: "page", text: "no title" }], ["write", { to: "script", video: v[6], text: "New" }], ["write", { to: "script", video: v[8], text: "New" }], ["write", { to: "whiteboard", video: v[8], lines: [{ text: "A line" }] }], ["write", { to: "whiteboard", text: "- loose" }], ["write", { to: "results", title: "Week", text: "Good" }], ["write", { to: "page", title: "Plan for January", text: "Again" }], ["write", { to: "page", id: b.page.id, away: true }], ["write", { to: "page", id: b.page.id, away: false }], ["write", { to: "whiteboard", id: b.loose, away: true }], ["write", { to: "script", video: v[6], away: true }], ["write", { to: "page", title: "Not there", away: true }],
    ...["version", "cover", "clip", "whiteboard", "page", "example"].flatMap((x): Call[] => [["upload", { for: x, to: x === "page" ? b.page.id : x === "example" ? b.swipe.id : x === "whiteboard" ? v[7] : v[6], files: [x === "cover" || x === "page" || x === "whiteboard" ? "/tmp/a.png" : "/tmp/a.mp4"] }]]), ["upload", { to: v[6] }], ["upload", { to: v[6], files: ["a.txt"] }], ["upload", { for: "whiteboard", to: v[5], files: ["a.png"] }],
    ["notes", { video: v[1] }], ["notes", { video: v[1], add: [{ text: "Nice", at: "0:02" }] }], ["notes", { video: v[1], answer: [{ note: b.note, text: "Done" }] }], ["notes", { video: v[1], done: [b.note] }], ["notes", { video: v[7], add: [{ text: "No version here" }] }], ["notes", { video: v[1], all: true }], ["notes", { video: v[1], answer: [{ note: "nabcdefghj", text: "?" }] }],
    ["save_example", { link: "https://www.tiktok.com/@somebody/video/7300000000000000005", note: "The cut" }], ["save_example", { link: "https://www.tiktok.com/@somebody/video/7300000000000000001" }], ["save_example", {}], ["save_example", { id: b.swipe.id, tags: ["ending"] }], ["save_example", { id: b.swipe.id, video: v[6] }], ["notes", { video: "A new idea", add: [{ text: "More", at: "0:02" }] }], ["notes", { video: "A new idea" }], ["save_example", { id: b.swipe.id, away: true }], ["save_example", { id: b.swipe.id, away: false }],
    ["save_partner", { name: "Somebody new" }], ["save_partner", { id: "nobody here", state: "asked" }], ["jobs", {}], ["jobs", { text: "Do a cover", kind: "cover", video: v[6] }], ["jobs", { text: "For him", for: "Mikey" }], ["jobs", { do: "take", id: b.job }], ["jobs", { id: b.job, text: "?" }], ["jobs", { do: "done", id: b.job, text: "In" }], ["jobs", { do: "take", id: b.job }], ["jobs", { do: "take" }],
    ["prepare_post", { video: v[6], day: "tomorrow", time: "18:00", accounts: ["tiktok"] }], ["prepare_post", { video: v[5], day: "tomorrow", time: "18:00", accounts: ["tiktok"] }], ["prepare_post", { video: v[4], day: "tomorrow", time: "18:00", accounts: [b.off.id] }], ["prepare_post", { video: v[0], day: "tomorrow", time: "18:00", accounts: ["tiktok"] }], ["change_post", { post: b.draft, time: "20:00" }], ["change_post", { post: b.booked, version: "2" }], ["change_post", { post: v[10] }], ["change_post", { post: b.draft, retry: true }], ["change_post", { post: b.stuck, cancel: true }],
    ["approve", { what: b.draft, said: "yes" }], ["approve", { what: b.draft, said: "yes", from: "Mikey" }], ["approve", { what: b.gone, said: "yes", from: "Mikey" }], ["approve", { what: v[10], said: "yes", from: "Mikey" }],
    ["mark_posted", { video: v[2], accounts: [b.acc.me.id], link: "https://www.facebook.com/reel/900000000000002" }], ["mark_posted", { video: v[0], accounts: ["Knowitball tiktok"], link: "https://www.tiktok.com/@knowitball/video/7300000000000000050", views: 4200 }], ["mark_posted", { video: v[1], accounts: [b.acc.me.id] }], ["mark_posted", { post: b.found.id, video: v[10] }], ["mark_posted", { post: b.found.id, views: 900 }], ["mark_posted", {}], ["mark_posted", { video: v[3], accounts: [b.off.id] }],
  ];
};

/** The names of tools are plain words, so only the way we write about them counts: "use upload", "with write". */
const LONG = TOOL_NAMES.filter((t) => t.includes("_")), PLAIN = ["write", "upload", "notes", "jobs", "approve"];
function wrong(text: string, has: Set<string>): string[] {
  return [...LONG.filter((t) => !has.has(t) && text.includes(t)), ...PLAIN.filter((t) => !has.has(t) && new RegExp(`\\b(?:[Uu]se|with|then|by|call|and:?) ${t}\\b(?! (?:to|of|on|in|the|for|was|from)\\b)|\\b${t} (?:again with|asks for|gives a link|with version)\\b`).test(text))];
}
const KEYS: { who: string; job: KeyJobId; yes?: boolean }[] = [{ who: "somebody's own Claude", job: "helper" }, { who: "one that may pass on a yes", job: "helper", yes: true }, { who: "Grok", job: "social" }, { who: "Grok with the yes", job: "social", yes: true }, { who: "the one that makes videos", job: "maker" }, { who: "the game's bot", job: "game" }, { who: "the one that looks around", job: "scout" }, { who: "one that only looks", job: "look" }];

let d: Door, b: Busy; beforeEach(() => { d = door(); b = busy(d); });
async function live(key: string) {
  const tools = await d.tools(key), has = new Set(tools.map((t) => t.name)), bad: string[] = [], hear = (where: string, text: string) => { for (const t of wrong(text, has)) { const i = text.indexOf(t); bad.push(`${where}: names ${t}: "…${text.slice(Math.max(0, i - 70), i + 50).replace(/\n/g, " / ")}…"`); } };
  hear("the first words", instructions(d.book.knock(key)!)); for (const t of tools) { hear(`${t.name} says`, t.description); hear(`${t.name}'s inputs`, JSON.stringify(t.inputSchema)); }
  let calls = 0; for (const [name, args] of [...looks(b), ...works(b), ["today", {}] as Call]) { if (!has.has(name) && name !== "approve") continue; calls++; const r = await d.use(key, name, args), shown = tools.find((t) => t.name === name)?.inputSchema.properties as Record<string, { enum?: unknown[] }> | undefined; hear(`${name} ${JSON.stringify(args)}`, r.text);
    // What it was shown must work: a refusal for the key's job may only follow on an input it was never offered.
    if (/isn't allowed to do that/.test(r.text) && shown && Object.entries(args).every(([k, v]) => shown[k] && (!shown[k].enum || shown[k].enum.includes(v)))) bad.push(`${name} ${JSON.stringify(args)} was offered and then refused: ${r.text.slice(0, 160)}`); expect(r.text, name).not.toMatch(/undefined|\[object|NaN/); }
  return { has, bad, calls };
}

describe("a chat only hears of tools it has", () => {
  it.each(KEYS)("$who ($job)", async ({ job, yes, who }) => { const r = await live(d.key({ kind: job === "helper" ? "claude" : "bot", label: who, job, ...(yes ? { mayApprove: true } : {}) })); expect(r.bad).toEqual([]); expect(r.calls).toBeGreaterThan(100); });
  it("somebody who can only look, through their own Claude", async () => { const r = await live((await d.join({ who: [d.ids.vee, "vee"] })).tokens.access_token); expect(r.bad).toEqual([]); expect([...r.has]).not.toContain("save_video"); });
  it("and the test itself would notice", () => { const has = new Set(["today", "open"]); for (const t of ["prepare_post only gets it ready", "then use mark_posted", "Write one with write.", "upload gives a link", "put it there with upload", "approve again with version 2", "(use notes)", "(use jobs)", "change_post with version 3"]) expect(wrong(t, has), t).toHaveLength(1); for (const t of ["leaves notes", "Notes on it: 3", "they write a script", "Open the video, part notes", "3 open notes"]) expect(wrong(t, has), t).toEqual([]); });
});
