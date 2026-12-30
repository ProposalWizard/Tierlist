/** The tools that make things: videos, scripts, pages, whiteboards, uploads, notes, examples, partners and jobs. Nothing here can post, and nothing here can throw anything away. */
import type { ArgsOf } from "../../core/areas";
import { typeFor } from "../../core/files";
import { newId, Oops, z } from "../../core/kit";
import { ASK_NAMES } from "../../core/settings";
import { mine } from "../../core/videos";
import { NOTE_COLOURS } from "../../../shared/board";
import { KINDS, STAGE_NAMES, STAGES, type Kind } from "../../../shared/lists";
import { refLine } from "../../../shared/page";
import { bytes as sizeOf, clip } from "../../../shared/time";
import type * as T from "../../../shared/types";
import { readTags } from "../../../shared/words";
import { BRIEF, called, dots, either, line, list, n, oops, otherDay, part, parts, places, quote, quoteLines, sameName, tidy, tool, VIDEO, videoLine, type Desk, type Plan } from "./kit";
import { partnerLine, rowLine, whoIs } from "./look";
import { pickAccounts, readDay, readLink, readTime, theVersion, theVideo, theWord } from "./pick";
import { allNotes, exampleFull, jobFor, jobFull, jobLine, jobsInOrder, notesPart, toSay } from "./show";
import { givenWords, keepWords, wordsKept, zWords } from "./words";

const zKind = z.enum(KINDS).optional();
/** "Delete it" in a chat means put it away. Nothing is lost by that, so every answer says how it comes back. */
const zAway = z.boolean().optional().describe("true: put away (\"delete it\"). false: bring back"), zNew = z.boolean().optional().describe("A second one with this title"), zNewKind = z.boolean().optional().describe("Allow a hook or audience not on the list"), zHook = z.string().optional().describe("Hot take, Number, Question, Story, Versus. Not the opening line");
const awayWords = (what: string, kept: string | null, how: string, where: string) => [`Put away: ${what}.`, kept, `Nothing is lost. To bring it back: ${how} and away false, or here: ${where}`].filter(Boolean).join("\n");
const blank = (s: string | undefined) => s !== undefined && /^(|none|no|nobody|clear|remove)$/i.test(s.trim());

/* ---------------------------------------------------------------- videos */
/** The number a video should get, as people write it: "218", "#047", "long 25". */
function readCode(s: string): { num: number; kind: Kind | null } {
  const m = /^(?:([a-z]+)\s*)?#?0*([1-9]\d{0,4})$/i.exec(s.trim()), kind = m?.[1] ? KINDS.find((k) => k === m[1]!.toLowerCase() || `${k}s` === m[1]!.toLowerCase()) : null; if (!m || kind === undefined) throw oops("bad", `A number looks like 218 or "long 25", not ${quote(s, 40)}.`); return { num: Number(m[2]), kind };
}
export const saveVideo = tool({
  name: "save_video", title: "Make or change a video", uses: ["video.create", "video.update", "video.working", "words.save", "video.archive"],
  about: (d) => `Makes a new video on the plan, or changes one${d.can("videos") ? "" : " you brought, until somebody else works on it"}: stage, day, who makes it, note${d.may("words.save") ? ", words to post with" : ""}.${d.may("video.working") ? " working tells everyone what is being done on it (\"making the images, posting tonight\"); \"none\" ends that." : ""}`,
  fits: (d) => ({ hide: [...(d.may("video.working") ? [] : ["working"]), ...(d.may("words.save") ? [] : ["words"])] }),
  args: z.strictObject({
    video: z.string().optional().describe(`The one to change: ${VIDEO}`), title: z.string().optional(), code: z.string().optional().describe("For a new one, like 218. Left out: the next free"), kind: zKind, stage: z.enum(STAGES).optional(), who: z.string().optional().describe("A name, \"me\" or \"nobody\""), day: z.string().optional().describe("Due: friday, 2026-12-31 or \"none\""), time: z.string().optional(),
    hook: zHook, series: z.string().optional(), audience: z.string().optional(), new_kind: zNewKind, note: z.string().optional(), working: z.string().optional(), accounts: z.array(z.string()).optional().describe("Where it will go"), part_of: z.string().optional().describe("The long video it belongs to"), words: zWords("To post with: title, caption, hashtags (list), first_comment, link, tags (list). Different on one platform: for: {tiktok: {caption}}"), away: zAway, new: zNew,
  }),
  run: (d, a) => {
    const was = a.video ? theVideo(d, a.video, false, a.away === false) : null; if (!was && a.away !== undefined) throw oops("bad", `Say in video which one to ${a.away ? "put away" : "bring back"}.`); if (!was && !a.title?.trim()) throw oops("bad", "Give the new video a title, or say which video to change.");
    const wish = a.code?.trim() ? readCode(a.code) : null; if (wish?.kind && a.kind && wish.kind !== a.kind) throw oops("bad", `code says ${wish.kind} and kind says ${a.kind}. Which one is it?`);
    // An app that lost the connection sends the same thing again, and two people have the same idea. Either way one video is enough.
    const twin = !was && !a.new ? d.ask("videos.list", { q: tidy(a.title!).slice(0, 200) }).find((v) => v.kind === (a.kind ?? wish?.kind ?? "short") && sameName(v.title, a.title!)) : null;
    if (twin) throw oops("clash", `There is a ${twin.kind} with this title already: ${videoLine(d, twin)}\nNothing was made. ${d.can("videos") || mine(d, twin) ? `To change that one: save_video with video "${twin.kind} ${twin.code}".` : "What you know about it can go in a note on that one."} To make a second one all the same, add new: true.`);
    const kind = a.kind ?? was?.kind ?? wish?.kind ?? "short", picked = a.accounts ? pickAccounts(d, a.accounts, kind) : null, time = a.time === undefined ? undefined : blank(a.time) ? null : readTime(a.time); if (time === "now") throw oops("bad", `A plan needs a time like 18:00. ${d.has("prepare_post") ? "To post now, use prepare_post." : "Posting it now is something a person does on the site."}`);
    // Everything that can be refused is read before anything is changed.
    const own = d.can("script") ? "the script or the note" : "the note", word = (k: "hook" | "audience") => (a[k] === undefined ? {} : { [k]: blank(a[k]) ? null : theWord(d, k, a[k]!, own, a.new_kind) }), series = a.series === undefined ? undefined : blank(a.series) ? null : tidy(a.series), others = d.basics.choices.series, fresh = series && !others.some((x) => x.toLowerCase() === series.toLowerCase());
    const long = a.part_of === undefined ? undefined : blank(a.part_of) ? null : theVideo(d, a.part_of.replace(/^\s*#?0*(\d{1,5})\s*$/, "long $1"));
    const set = { ...(long !== undefined ? { partOf: long?.id ?? null } : {}), ...(a.title?.trim() && was ? { title: a.title } : {}), ...(a.kind || (!was && wish?.kind) ? { kind } : {}), ...(wish && wish.num !== was?.num ? { num: wish.num } : {}), ...(a.stage ? { stage: a.stage } : {}), ...(a.who !== undefined ? { who: blank(a.who) ? null : whoIs(d, a.who) } : {}), ...word("hook"), ...(series !== undefined ? { series } : {}), ...word("audience"), ...(a.note !== undefined ? { note: blank(a.note) ? null : a.note } : {}), ...(a.day !== undefined ? { planDate: blank(a.day) ? null : readDay(d, a.day) } : time ? { planDate: was?.planDate ?? d.today } : {}), ...(time !== undefined ? { planTime: time } : a.day !== undefined && blank(a.day) ? { planTime: null } : {}), ...(picked ? { planAccounts: picked.accounts.length ? picked.accounts.map((x) => x.id) : null } : {}) } satisfies Omit<ArgsOf<"video.update">, "id">;
    const words = givenWords(d, { kind }, a.words), back = a.away === false && !!was?.archivedAt; if (back) d.ask("video.archive", { id: was!.id, on: false }); let v = was ?? d.ask("video.create", { ...set, title: a.title!.trim() }); if (was && Object.keys(set).length) v = d.ask("video.update", { id: v.id, ...set });
    keepWords(d, v.id, words); const on = a.working !== undefined && !blank(a.working), over = was && a.working !== undefined && !on ? was.working ?? null : undefined; if (on) v = d.ask("video.working", { id: v.id, text: a.working!, ...(a.stage ? { stay: true } : {}) }); else if (over) v = d.ask("video.working", { id: v.id, text: null });
    if (was && !Object.keys(set).length && !words && !on && over === undefined && a.away === undefined) throw oops("bad", "Say what to change."); if (a.away) return videoAway(d, v); const now = d.ask("video.find", { q: v.id }).video!;
    const plans = now.planDate && (a.day !== undefined || time !== undefined || picked);
    return parts([`${back ? "Brought back" : a.away === false ? "It isn't put away" : was ? "Changed" : "Made"}: ${videoLine(d, now, 120)}`, wish && now.num !== wish.num && `The number ${wish.num} was taken.`, long !== undefined && (long ? `It belongs to ${called(long, 80)}.` : "It belongs to no long video."), now.archivedAt && `It is put away, so nobody sees it on the plan.${d.may("video.archive") ? " away false brings it back." : ""}`, !was && a.who === undefined && (now.who ? `${now.who === d.who.personId ? `${d.name(now.who)} makes it, because nobody else was named` : `${d.name(now.who)} makes it`}: who changes that.` : "Nobody makes it yet: who gives it to somebody."), keptWords(a, was, now, !!fresh), fresh && `New series: ${quote(series!, 80)}.${others.length ? ` The others: ${others.slice(0, 8).map((x) => quote(x, 60)).join(", ")}${others.length > 8 ? ` and ${others.length - 8} more` : ""}.` : ""}`, picked && `For: ${places(picked.accounts, 12) || "the usual accounts"}${picked.notes.length ? `. ${picked.notes.map((x) => x[0]!.toUpperCase() + x.slice(1)).join(". ")}` : ""}.`, over === null && "Nobody had said they are working on it.", over && `Nobody is on it any more. It said: ${quote(over.text, 300)} (${d.by(over)}, ${d.ago(over.at)}).`, on && `Everyone now sees: ${quote(a.working!, 300)}, for a day, or until it is booked or a new version comes in.${was && !a.stage && now.stage !== was.stage ? ` That moved it from ${STAGE_NAMES[was.stage]} to ${STAGE_NAMES[now.stage]}.` : ""}`, plans && planWords(d, now), d.url(`video/${now.id}`)].filter(Boolean).join("\n"), words && wordsKept(d, now, words));
  },
});

/** What was kept besides what the video's own line shows, so nobody has to open it again to be sure. A note that was written over is said in full: the hub doesn't keep the old one. */
function keptWords(a: { hook?: string; series?: string; audience?: string; note?: string }, was: T.VideoCard | null, now: T.VideoCard, fresh: boolean): string | null {
  const on: string[] = [], off: string[] = [], old = a.note !== undefined && was?.note?.trim() && !now.note?.includes(was.note.trim()) ? was.note : null, put = (name: string, given: string | undefined, is: string | null) => { if (given !== undefined) is ? on.push(`${name} ${is}`) : off.push(name); };
  if (!fresh) put("series", a.series, now.series && quote(now.series, 80)); put("hook", a.hook, now.hook && line(now.hook, 60)); put("audience", a.audience, now.audience && line(now.audience, 60)); put("note", a.note, now.note && quoteLines(now.note, 120));
  return [on.length && `Kept: ${list(on)}.`, off.length && `Now without: ${list(off, "or")}.`, old && `The old note is gone from the hub. It said: ${quoteLines(old, 4000)}`].filter(Boolean).join("\n") || null;
}
/** A day, a time and accounts on a video look like a booking to whoever asked for them. They are not, so it is said every time. */
function planWords(d: Desk, v: T.VideoCard): string | null {
  const other = otherDay(d, v), at = v.nextPostAt ? d.when(v.nextPostAt) : null; if (v.stage === "posted") return null; if (other) return `That is only the plan: ${other}, and the post is what counts.`;
  if (v.postState === "approved" || v.postState === "sending") return at && `Its post is booked for ${at}.`; if (v.postState === "draft") return `Not booked yet: its post${at ? ` for ${at} needs a yes` : " has no time and no yes"}.`;
  return `Planned, not booked: nothing goes out until somebody gets a post ready and a person says yes. ${d.has("prepare_post") ? "To get it ready: prepare_post." : `${d.hands} can do that here: ${d.url(`video/${v.id}?tab=post`)}`}`;
}
/** Puts a video away. One with a post on its way stays (worker/core/videos.ts), and then the answer says how that post comes off. */
function videoAway(d: Desk, v: Pick<T.Video, "id" | "kind" | "code" | "title">): string {
  try { d.ask("video.archive", { id: v.id, on: true }); } catch (e) {
    const on = d.ask("posts.list", { videoId: v.id, states: ["approved", "sending"], limit: 20 }); if (!(e instanceof Oops) || !on.length) throw e;
    throw oops("no", `${e.message} ${d.may("post.cancel") ? `If the person wants that too: change_post with post ${either(on.map((p) => p.id))} and cancel, then put the video away.` : `${d.hands} can do that here: ${d.url(`video/${v.id}?tab=post`)}`}`);
  }
  const open = d.ask("posts.list", { videoId: v.id, states: ["draft"], limit: 20 }), posts = open.length > 0 && `Its ${open.length === 1 ? "post" : `${open.length} posts`}${open.length === 1 && open[0]!.at ? ` for ${d.mid(open[0]!.at)}` : ""} without a yes ${open.length === 1 ? "is" : "are"} hidden with it and can't go out.`; return awayWords(`${called(v, 120)}, ${v.id}`, [posts, jobsOn(d, v.id)].filter(Boolean).join("\n") || null, `save_video with video "${v.kind} ${v.code}"`, d.url(`video/${v.id}`));
}

/** The jobs that still wait on a video that was just put away. Without this, the next Claude writes a script nobody wants any more. */
function jobsOn(d: Desk, videoId: string): string | null {
  const l = jobsInOrder(d, d.ask("asks.list", { open: true, videoId, limit: 20 })), one = l.length === 1; if (!l.length) return null;
  return `${one ? "A job still waits" : `${l.length} jobs still wait`} on it: ${l.slice(0, 5).map((q) => { const f = jobFor(d, q); return `${q.id} ${quote(q.text || ASK_NAMES[q.kind], 100)}${f ? ` for ${f}` : ""}${q.state === "taken" ? ` (${line(q.takenBy, 40)} is on it)` : ""}`; }).join(", ")}${l.length > 5 ? " and more" : ""}.${d.may("ask.done") ? ` ${one ? "End it" : "End them"} with jobs done, or leave ${one ? "it" : "them"}.` : ""}`;
}

/* ---------------------------------------------------------------- writing */
/** Puts new words in place of one exact passage each. A passage that isn't there, or is there twice, stops the lot. */
function swapIn(body: string, swaps: { old: string; new: string }[]): string {
  for (const s of swaps) { const old = s.old.replace(/\r\n?/g, "\n"), k = old ? body.split(old).length - 1 : 0; if (k !== 1) throw oops("bad", k ? `${quote(s.old, 80)} is in the text ${k} times. Give a longer piece, so it is clear which one.` : `${quote(s.old, 80)} is not in the text word for word. Open it again and copy the passage exactly.`); body = body.replace(old, () => s.new); } return body;
}
/** What can be written, in words, and which of it this key may write. */
const WRITES = { script: "a video's script", page: "a page", whiteboard: "whiteboard notes", results: "a reading of the results" } as const;
const kindsFor = (d: Desk) => (Object.keys(WRITES) as (keyof typeof WRITES)[]).filter((k) => (k === "script" ? d.may("doc.save") && d.can("script") : d.may(k === "page" ? "doc.save" : k === "whiteboard" ? "board.write" : "read.save")));
export const write = tool({
  name: "write", title: "Write", uses: ["doc.save", "board.write", "board.create", "doc.belong", "read.save", "doc.archive", "board.archive"],
  about: (d) => `Writes ${either(kindsFor(d).map((k) => WRITES[k]))}, in Markdown.${d.may("doc.save") ? " For a small change use swap or add. To replace a whole text, send text with the rev you read." : ""}`,
  fits: (d) => ({ only: { to: kindsFor(d) }, hide: [...(d.may("doc.save") ? [] : ["id", "rev", "add", "swap"]), ...(d.may("board.write") ? [] : ["lines"]), ...(d.may("doc.save") || d.may("board.write") ? [] : ["video", "away", "new"])] }),
  args: z.strictObject({
    to: z.enum(["script", "page", "whiteboard", "results"]), video: z.string().optional(), id: z.string().optional().describe("Or a page (d...) or whiteboard (b...)"), title: z.string().optional(),
    text: z.string().optional(), rev: z.number().int().optional(), add: z.string().optional().describe("Goes at the end"), swap: z.array(z.strictObject({ old: z.string(), new: z.string() })).optional().describe("old: one exact passage"),
    lines: z.array(z.strictObject({ text: z.string(), colour: z.enum(NOTE_COLOURS).optional(), under: z.string().optional().describe("Number or words of the note above it") })).optional().describe("Whiteboard: one note each"), away: zAway, new: zNew,
  }),
  run: (d, a) => {
    const v = a.video ? theVideo(d, a.video) : null, link = a.id ? readLink(d, a.id) : null, id = link ? link.id : a.id?.trim();
    if (a.away !== undefined) { if ([a.text, a.add, a.swap, a.lines].some((x) => x !== undefined)) throw oops("bad", `Nothing was changed. ${a.away ? "Put it away" : "Bring it back"} in a call of its own, without a text.`); return shelve(d, { to: a.to, id, title: a.title?.trim(), v, on: a.away }); }
    if (a.to === "whiteboard") {
      const lines = (a.lines ?? (a.text ?? a.add ?? "").split("\n").map((t) => ({ text: t.replace(/^\s*[-*]\s+/, "").trim() }))).filter((l) => l.text.trim()); if (!lines.length) throw oops("bad", "Give the lines to put on the whiteboard.");
      if (!v && !id && !a.new) onlyOne(d, "board", a.title?.trim() || "Whiteboard", null);
      const b = !v && !id ? d.ask("board.create", { title: a.title?.trim() || "Whiteboard" }) : null, r = d.ask("board.write", { ...(v && !id ? { videoId: v.id } : { boardId: id ?? b!.id }), lines });
      return parts(`${b ? `Made whiteboard ${b.id} ${quote(b.title, 80)} and put` : "Put"} ${n(r.added, "note")} on ${v ? `the whiteboard of ${called(v)}` : `whiteboard ${r.boardId}`}: ${v ? d.url(`video/${v.id}?tab=board`) : d.url(`board/${r.boardId}`)}`, `It now says:\n\n${r.text.slice(0, 8000)}`);
    }
    if (a.lines) throw oops("bad", "lines are for a whiteboard. Use text, add or swap here."); if (a.to === "results") { if (!a.text?.trim() || !a.title?.trim()) throw oops("bad", "Give the reading a title and a text."); const r = d.ask("read.save", { kind: "note", title: a.title, body: a.text }); return `Saved the reading ${quote(r.title, 100)}. Everyone sees it on ${d.url("results")}`; }
    if (a.to === "script" && !v && !id) throw oops("bad", "Say which video the script is for."); const was = id ? d.ask("doc.get", { id }) : a.to === "script" ? d.ask("doc.get", { videoId: v!.id }) : null;
    if ([a.text, a.add, a.swap].filter((x) => x !== undefined).length > 1) throw oops("bad", "Use one of text, add and swap at a time."); if ((a.swap || a.add !== undefined) && !was && a.to === "page") throw oops("bad", "Say which page to change, by its id.");
    const body = a.swap ? swapIn(was?.body ?? "", a.swap) : a.add !== undefined ? `${was?.body.trimEnd() ?? ""}${was?.body.trim() ? "\n\n" : ""}${a.add.trim()}` : a.text; if (body === undefined && !a.title && !v) throw oops("bad", "Give the text to write."); if (a.to === "page" && !was && !a.title?.trim()) throw oops("bad", "Give the new page a title.");
    if (a.to === "page" && !was && !a.new) { const same = onlyOne(d, "page", a.title!, v, body); if (same) return same; }
    if (a.text !== undefined && was?.body.trim() && a.rev === undefined && was.body.trim() !== a.text.trim()) throw oops("clash", `There is a text there already (rev ${was.rev}, last changed by ${d.by({ by: was.changedBy, via: was.changedVia, label: was.changedLabel })} ${d.ago(was.changedAt)}). Open it first, then send the new text with its rev, or change a part with swap.`);
    let x = d.ask("doc.save", { ...(was ? { id: was.id } : {}), ...(!was && v ? { videoId: v.id, kind: a.to } : !was ? { kind: "page" } : {}), ...(a.title?.trim() && (was?.kind ?? a.to) === "page" ? { title: a.title } : {}), ...(body !== undefined ? { body } : {}), ...(was && body !== undefined ? { rev: a.text !== undefined ? a.rev! : was.rev } : {}) }); if (was && v && x.kind === "page" && x.videoId !== v.id) x = d.ask("doc.belong", { id: x.id, videoId: v.id });
    const of = x.videoId ? (v?.id === x.videoId ? v : d.ask("video.find", { q: x.videoId }).video) : null, where = x.kind === "script" && of ? d.url(`video/${of.id}?tab=script`) : d.url(`page/${x.id}`); return `${was ? "Saved" : "Made"} ${x.kind === "script" ? `the script of ${of ? called(of) : "the video"}` : `page ${x.id} ${quote(x.title, 100)}${of ? ` for ${called(of)}` : ""}`}: ${[n(x.body.length, "letter"), toSay(x, of)].filter(Boolean).join(", ")}, rev ${x.rev}. ${where}${x.archivedAt ? "\nIt is put away, so nobody sees it. away false brings it back." : ""}`;
  },
});
/**
 * Two pages with one name, and nobody knows which is the right one. So before a new one is made, the one that is there is named. The same text sent
 * twice (an app that lost the connection does that) is an answer, not a mistake: it says that it is there.
 */
function onlyOne(d: Desk, type: "page" | "board", title: string, v: T.VideoCard | null, body?: string): string | null {
  const word = type === "page" ? "page" : "whiteboard", same = d.ask("notebook.list", { inside: true, q: tidy(title).slice(0, 200) }).rows.filter((r) => r.type === type && sameName(r.title, title) && (type === "board" ? !r.video : !v || !r.video || r.video.id === v.id)); if (!same.length) return null;
  if (body?.trim()) for (const r of same.slice(0, 5)) { const x = d.ask("doc.get", { id: r.id }); if (x?.body.trim() === body.replace(/\r\n?/g, "\n").trim()) return `It is there already, word for word, so nothing was doubled: page ${x.id} ${quote(x.title, 100)}, rev ${x.rev}. ${d.url(`page/${x.id}`)}`; }
  throw oops("clash", `${part(`There ${same.length === 1 ? `is a ${word}` : `are ${same.length} ${word}s`} called ${quote(title, 80)} already:`, same.map((r) => rowLine(d, r)), 5)}\nNothing was written. To go on in that one, send its id${type === "page" ? " with add, or open it first and change it" : ""}. To make another one all the same, add new: true.`);
}
/** Puts a page or a whiteboard away, or brings it back. Found by its id, by its video, or by its title as it is written. */
function shelve(d: Desk, a: { to: string; id: string | undefined; title: string | undefined; v: T.VideoCard | null; on: boolean }): string {
  const script = () => oops("bad", `A script belongs to its video and goes away with it${d.may("video.archive") ? ": save_video with away" : ""}. To start the script again, open it and send an empty text with its rev.`), word = a.to === "page" ? "page" : "whiteboard"; if (a.to === "results") throw oops("bad", "A reading of the results stays. Only a page or a whiteboard can be put away here."); if (a.to === "script" && !a.id) throw script();
  let id = a.id; if (id && !/^[bd][a-hj-km-np-z2-9]{9}$/.test(id)) throw oops("bad", `${quote(id, 40)} is not a page (d...) or a whiteboard (b...).`);
  if (!id) {
    if (!a.title && !a.v) throw oops("bad", `Say which ${word}: its id, or its title as it is written.`); const all = d.ask("notebook.list", { inside: true, ...(a.on ? {} : { archived: true }), ...(a.title ? { q: tidy(a.title).slice(0, 200) } : {}) }).rows.filter((r) => r.type === (a.to === "page" ? "page" : "board") && (!a.title || sameName(r.title, a.title)) && (!a.v || r.video?.id === a.v.id));
    if (!all.length) throw oops("gone", `There is no ${word} ${a.title ? `called ${quote(a.title, 80)}` : `of ${called(a.v!)}`}${a.on ? "" : " that was put away"}. Look for it with find, and use its id.`); if (all.length > 1) throw oops("bad", part(`There are ${all.length} like that. Say which, by its id:`, all.map((r) => rowLine(d, r)), 12)!); id = all[0]!.id;
  }
  const page = id[0] === "d" ? d.ask("doc.get", { id }) : null; if (page?.kind === "script") throw script(); if (page) d.ask("doc.archive", { id, on: a.on }); else d.ask("board.archive", { id, on: a.on });
  const x = page ?? d.ask("board.read", { boardId: id }), of = x.videoId ? d.ask("video.find", { q: x.videoId }).video : null, name = `${page ? "page" : "whiteboard"} ${id} ${quote(x.title, 100)}${of ? `, for ${called(of)}` : ""}`;
  return a.on ? awayWords(name, null, `write with to ${page ? "page" : "whiteboard"}, id ${id}`, d.url(page ? `page/${id}` : "plan?view=notebook&where=gone")) : `Brought back: ${name}. ${d.url(page ? `page/${id}` : of ? `video/${of.id}?tab=board` : `board/${id}`)}`;
}

/* ---------------------------------------------------------------- uploads */
const FOR = ["version", "cover", "clip", "example", "whiteboard", "page"] as const, MB = 1024 ** 2;
export const upload = tool({
  name: "upload", title: "Upload a file", uses: ["file.start"],
  about: (d) => `Gives a one-use link and the exact command to send a file from this computer: ${d.can("upload") ? "a new version of a video, its cover, " : ""}a clip to cut from, the file of a saved example, or a picture for a whiteboard or page.`,
  fits: (d) => (d.can("upload") ? {} : { hide: ["finished"], only: { for: FOR.slice(2) } }),
  args: z.strictObject({ for: z.enum(FOR).optional(), to: z.string().describe("The video, or the id of the example, whiteboard or page"), files: z.array(z.string()).optional().describe("Paths. Several pictures make one static"), bytes: z.number().int().optional().describe("Size. Needed over 100 MB"), note: z.string().optional().describe("What changed"), finished: z.boolean().optional().describe("Checked and done: goes to Ready to upload") }),
  run: (d, a) => {
    const what = a.for ?? (d.can("upload") ? "version" : "clip"), v = what === "version" || what === "cover" || what === "clip" ? theVideo(d, a.to, true) : null, id = v ? "" : (readLink(d, a.to)?.id ?? a.to.trim()), board = what === "whiteboard" ? boardOf(d, id) : null, still = v?.kind === "static";
    const names = (a.files ?? []).map((f) => f.trim()).filter(Boolean), base = (p: string) => p.split(/[\\/]/).pop()! || p, drop = v ? d.url(`video/${v.id}?tab=${what === "cover" ? "post" : what === "clip" ? "board" : "review"}`) : what === "example" ? d.url(`swipe?open=${id}`) : board ? d.url(`board/${board}`) : d.url(`page/${id}`);
    // With no file named there is nothing to send, but a person can still do it.
    if (!names.length) return `To get a link and a command, say which file: its path on this computer. If this chat can't reach the file, a person can drop it here: ${drop}`;
    if (names.length > 1 && !(what === "version" && still)) throw oops("bad", "One file at a time. Only a static can have several pictures."); if (names.length > 35) throw oops("bad", "A static has 35 pictures at most.");
    const need = what === "version" ? (still ? "image" : "video") : what === "cover" || what === "whiteboard" ? "image" : null, wrong = need && names.find((p) => !typeFor(base(p), "").startsWith(need));
    if (wrong) throw oops("bad", `${quote(base(wrong), 60)} can't go there: ${what === "version" ? `${called(v!, 50)} is a ${v!.kind}, so it needs` : `a ${what} needs`} ${need === "video" ? "a video file (mp4 or mov)" : "a picture (jpg, png or webp)"}.`);
    const group = names.length > 1 ? newId("u") : null, rows = names.map((p, i) => d.ask("file.start", { name: base(p), type: "", ...(a.bytes && names.length === 1 ? { bytes: a.bytes } : {}), what: what === "version" ? { to: "version", videoId: v!.id, ...(a.note?.trim() ? { note: a.note.trim() } : {}), ...(a.finished ? { ready: true } : {}), ...(group ? { group, of: names.length, index: i } : {}) } : what === "cover" ? { to: "cover", videoId: v!.id } : what === "clip" ? { to: "clip", videoId: v!.id, ...(a.note?.trim() ? { note: a.note.trim() } : {}) } : what === "example" ? { to: "swipe", swipeId: id } : board ? { to: "board", boardId: board } : { to: "doc", docId: id } }));
    return { files: rows, say: (at) => uploadWords(d, { what, v, rows, at, names, bytes: a.bytes ?? null, drop }) };
  },
});
function boardOf(d: Desk, id: string): string { if (/^b[a-hj-km-np-z2-9]{9}$/.test(id)) return id; const v = theVideo(d, id, true), b = d.ask("board.read", { videoId: v.id }).boardId; if (!b) throw oops("gone", `${called(v)} has no whiteboard yet. Write something on it first.`); return b; }
const shell = (s: string) => `'${s.replace(/'/g, "'\\''")}'`;
const code = (...lines: string[]) => ["```", ...lines, "```"].join("\n");
/**
 * One command that does the best thing there is: the hub's own command line file where there is Node, plain curl where there isn't. A chat has nothing to choose.
 * curl without -f, because the hub's own sentence ("A file has already come in on this link") helps more than "error: 409". Over 100 MB one go is too much for
 * Cloudflare, so then the second half cuts the file up itself.
 */
function uploadWords(d: Desk, o: { what: (typeof FOR)[number]; v: T.VideoCard | null; rows: T.FileRow[]; at: Plan[]; names: string[]; bytes: number | null; drop: string }): string {
  const many = o.at.length > 1, f = o.rows[0]!, film = f.kind === "video", look = film || o.what === "version", sheet = o.what === "version" || o.what === "example", heavy = film && o.bytes != null && o.bytes > 95 * MB, L = (i: number) => (many ? `L${i + 1}` : "L"), links = o.at.map((p, i) => `${L(i)}=${shell(p.url)}`), pair = (p: string, i: number) => `${shell(p)} "$${L(i)}"`;
  const plain = o.names.map((p, i) => `curl -sS -T ${pair(p, i)}`).join("; "), own = `curl -fsS ${d.site}/hub.mjs -o /tmp/hub.mjs && node /tmp/hub.mjs put ${heavy ? '"$F" "$L"' : o.names.map(pair).join(" ")}`;
  const cut = ["  n=0; all=", `  while dd if="$F" of=/tmp/hub.part bs=${o.at[0]!.partSize} skip=$n count=1 2>/dev/null && [ -s /tmp/hub.part ]; do n=$((n+1)); all="$all,$(curl -sS --retry 5 -T /tmp/hub.part "$L/$n")"; done`, '  curl -sS "$L/done" -d "{\\"parts\\":[${all#,}],\\"bytes\\":$(wc -c < "$F")}"', "}"];
  const ready = o.what === "version" ? `a new version of ${called(o.v!)}` : o.what === "cover" ? `the cover of ${called(o.v!)}` : o.what === "clip" ? `a clip for ${called(o.v!)}` : o.what === "example" ? "the file of that example" : o.what === "page" ? "a file in that page" : "a picture on that whiteboard";
  return parts(`Ready for ${ready}${o.bytes ? ` (${sizeOf(o.bytes)})` : ""}. Run this on the computer that has the ${many ? "files" : "file"}:`,
    heavy ? code(`${links[0]}; F=${shell(o.names[0]!)}`, `${own} || {`, ...cut) : code(...links, look ? `${own} || ${many ? `{ ${plain}; }` : plain}` : plain),
    look && `hub.mjs is the hub's own command line file (Node 20 or newer). It ${film ? `takes any size${sheet ? "," : " and"} tries again when the connection drops${sheet ? ", and makes a still and a sheet of frames" : ""}` : "also makes one small sheet of the pictures"}${sheet ? ` with ffmpeg, so every Claude can look at the ${film ? "video" : "static"}` : ""}. ${heavy ? "If it is cut off, run the same command again: it goes on where it stopped. Without Node, the second half sends the file in parts." : film ? "Without Node, curl sends it in one go, up to 100 MB. For a bigger file ask again with bytes, its size: then the command sends it in parts." : "Without Node, curl sends them as they are."}`,
    `If the network refuses it (403) in a cloud chat, its person adds ${new URL(d.site).hostname} under Allowed domains: the cloud menu in the title bar, Edit, Network access.`,
    o.what === "page" && d.may("doc.save") && `When it is in, put this line in the text with write: ${refLine({ what: "file", id: f.id, name: f.name, picture: f.kind === "image" })}`,
    `${o.what === "version" ? `The answer starts with which version it became, and says where it stands now${o.rows[0]!.what?.to === "version" && o.rows[0]!.what.ready ? " (finished: on Ready to upload)" : ""}. ` : o.what === "clip" ? "It lands on the video's whiteboard, for whoever cuts it. It is no version, so no post can send it. " : ""}${many ? "Each" : "The"} link takes one file, once, and stops working ${d.when(o.at[0]!.ends)}. A person can also drop ${many ? "them" : "it"} here: ${o.drop}`);
}

/* ---------------------------------------------------------------- notes */
/** "Tell Mikey the start is slow": who will see it, and where. Said only as far as it is true. */
function seenBy(d: Desk, v: T.VideoCard): string | null {
  if (!v.who) return `Nobody makes this one yet, so nobody in particular sees it.${d.may("video.update") && d.can("videos") ? " To give it to somebody: save_video with who." : ""}`; if (v.who === d.who.personId && d.who.via !== "bot") return null; const name = d.name(v.who);
  return v.stage === "posted" ? `${name} made this one. It is out already, so the note only shows on the video's page.` : `${name} makes this one: it shows on the video's card on the plan, and ${name}'s Claude sees it with today.`;
}
/** "0:07", "0:07.5", "7", "0:03-0:05" as seconds. */
function moment(s: string): { atS: number; toS?: number } {
  const one = (x: string): number => { const m = /^(?:(?:(\d+):)?(\d{1,3}):)?(\d{1,4}(?:\.\d+)?)s?$/.exec(x.trim()); if (!m) throw oops("bad", `${quote(s, 30)} is not a moment in a video. Use 0:07 or 0:03-0:05.`); return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3]); }, [x, y, more] = tidy(s).split(/ ?(?:-|–|to) ?/); if (more !== undefined) one(s); return { atS: one(x!), ...(y ? { toS: one(y) } : {}) };
}
export const notes = tool({
  name: "notes", title: "Notes", uses: ["note.add", "note.done", "video.jot"],
  about: (d) => `Lists the open notes on a video, or on all videos when video is left out. Answers them${d.may("note.done") ? ", adds some, ticks them off" : ", adds some"}. Before the first version a note goes into the video's own note.${d.may("note.done") ? " Tick off only what is really fixed in the newest version." : ""}`,
  fits: (d) => ({ hide: d.may("note.done") ? [] : ["done", "reopen"] }),
  args: z.strictObject({
    video: z.string().optional(), version: z.string().optional(), add: z.array(z.strictObject({ text: z.string(), at: z.string().optional().describe("0:07 or 0:03-0:05"), picture: z.number().int().min(1).optional().describe("Of a static") })).optional(), answer: z.array(z.strictObject({ note: z.string(), text: z.string() })).optional(),
    done: z.array(z.string()).optional().describe("Note ids"), reopen: z.array(z.string()).optional(), all: z.boolean().optional().describe("Show ticked ones too"),
  }),
  run: (d, a) => {
    const said: string[] = [], ids = [...(a.answer ?? []).map((x) => x.note), ...(a.done ?? []), ...(a.reopen ?? [])], on = new Map(ids.map((id) => { const k = /^n[a-hj-km-np-z2-9]{9}$/.test(id) ? d.ask("id.find", { id }) : null; return [id, k?.what === "note" ? k.videoId : null]; }));
    // Without a video: all that is open, or the notes that were named, whatever they are on.
    const of = a.video?.trim() || (new Set(on.values()).size === 1 ? on.get(ids[0]!) : null); if (!of && (a.add?.length || a.version)) throw oops("bad", "Say which video."); const v = of ? theVideo(d, of) : null;
    for (const id of ids) if (!on.get(id) || (v && on.get(id) !== v.id)) throw oops("gone", `${v ? called(v) : "The hub"} has no note ${quote(id, 30)}. Ask for ${v ? "its" : "the open"} notes first, and use their ids.`);
    const work = () => {
      for (const x of a.answer ?? []) { d.ask("note.add", { videoId: on.get(x.note)!, text: x.text, parentId: x.note }); said.push(`Answered ${x.note}.`); }
      if (a.done?.length) { d.ask("note.done", { ids: a.done, done: true }); said.push(`Ticked off ${n(a.done.length, "note")}.`); } if (a.reopen?.length) { d.ask("note.done", { ids: a.reopen, done: false }); said.push(`Opened ${n(a.reopen.length, "note")} again.`); }
    };
    if (!v) { work(); return parts(said.join(" "), allNotes(d)); }
    const r = a.version ? theVersion(v, d.ask("video.get", { id: v.id }).versions, a.version) : null, still = v.kind === "static";
    // Before the first version there is nothing to put a note on, and "I can't keep that" is no answer to give a person. So it is kept on the video itself.
    const jot = !v.latest && !!a.add?.length; if (jot) for (const x of a.add!) d.ask("video.jot", { id: v.id, text: `${x.at?.trim() ? `At ${x.at.trim()}: ` : x.picture ? `Picture ${x.picture}: ` : ""}${x.text}` });
    else for (const x of a.add ?? []) { const k = d.ask("note.add", { videoId: v.id, text: x.text, ...(r ? { versionId: r.id } : {}), ...(x.at && !still ? moment(x.at) : {}), ...(x.picture ? { page: x.picture - 1 } : {}) }); said.push(`Added ${k.id}${k.atS != null ? ` at ${clip(k.atS, true)}` : ""}.`); }
    work();
    const own = jot ? d.ask("video.find", { q: v.id }).video?.note : said.length ? null : v.note; if (jot) return parts(`${called(v)}, no version yet. ${d.url(`video/${v.id}`)}`, `Kept as a line in the video's own note, because there is no version to put it on yet. ${v.who ? `${v.who === d.who.personId && d.who.via !== "bot" ? "Whoever opens the video sees it" : `${d.name(v.who)} makes this one and sees it when opening it`}.` : "Nobody makes this one yet, so nobody in particular sees it."}`, own && `Its note is now: ${quoteLines(own, 1000)}`);
    return parts(`${called(v)}${v.latest ? `, version ${v.latest.n} is the newest` : ", no version yet"}. ${d.url(`video/${v.id}${v.latest ? "?tab=review" : ""}`)}`, said.join(" "), a.add?.length && seenBy(d, v), own && `The video's own note: ${quoteLines(own, 600)}`, own && !v.latest ? null : notesPart(d, v, { all: a.all ?? false, ...(r && !a.add ? { versionId: r.id } : {}) }));
  },
});

/* ---------------------------------------------------------------- the swipe file */
export const saveExample = tool({
  name: "save_example", title: "Save an example", uses: ["swipe.save", "swipe.update", "swipe.write", "video.example", "swipe.archive"],
  about: (d) => `Keeps a TikTok, Short, Reel or other video worth learning from in the swipe file${d.may("swipe.update") ? ", or adds to a saved one" : ""}. The hub looks up its title and picture itself.${d.may("swipe.archive") && !d.may("swipe.update") ? " id is only for away: a saved one can't be changed from here." : ""}${d.may("swipe.write") ? " Fill read only after really watching it." : ""}`,
  fits: (d) => ({ hide: [...(d.may("swipe.update") || d.may("swipe.archive") ? [] : ["id"]), ...(d.may("swipe.archive") ? [] : ["away"]), ...(d.may("swipe.write") ? [] : ["read"]), ...(d.may("video.example") ? [] : ["video"])] }),
  args: z.strictObject({
    link: z.string().optional(), id: z.string().optional().describe("A saved one (w...)"), title: z.string().optional(), note: z.string().optional().describe("Why we want it"), tags: z.array(z.string()).optional(), kind: zKind, hook: z.string().optional().describe("Kind of hook, like Question"), new_kind: z.boolean().optional(), video: z.string().optional().describe("Our video that learns from it"),
    read: z.strictObject({ hook: z.string(), beats: z.array(z.string()), why: z.string(), copy: z.string(), sound: z.string().optional(), words: z.string().optional() }).optional().meta({ ...BRIEF, description: "hook (the first words and picture), beats (list, \"0:00 ...\"), why, copy (what we take from it). Also sound, words (what is said)" }), away: zAway,
  }),
  run: (d, a) => {
    if (!a.link && !a.id && !a.title) throw oops("bad", "Give a link, the id of a saved example, or a title."); const hook = a.hook?.trim() ? theWord(d, "hook", a.hook, d.may("swipe.write") ? "read or the note" : "the note", a.new_kind) : "", ours = a.video ? theVideo(d, a.video) : null;
    const facts = { ...(a.title ? { title: a.title } : {}), ...(a.note ? { note: a.note } : {}), ...(a.tags ? { tags: a.tags } : {}), ...(a.kind ? { kind: a.kind } : {}), ...(hook ? { hook } : {}) };
    if (a.id && !d.may("swipe.update") && (Object.keys(facts).length || a.link)) throw oops("no", `A saved example can't be changed from here. ${d.hands} can change it on the site: ${d.url(`swipe?open=${readLink(d, a.id)?.id ?? a.id.trim()}`)}`);
    const known = a.away !== undefined && !a.id ? (a.link ? d.ask("link.find", { url: a.link }).swipeId : null) : null; if (a.away !== undefined && !a.id && !known) throw oops(a.link ? "gone" : "bad", a.link ? "That link is not in the swipe file." : "Say which example: its id (w...) or its link.");
    const at = a.id ? (readLink(d, a.id)?.id ?? a.id.trim()) : known; if (a.away === false) d.ask("swipe.archive", { id: at!, on: false });
    const made = at ? null : d.ask("swipe.save", { ...(a.link ? { url: a.link } : {}), ...facts }); let s: T.SwipeView = made ?? (Object.keys(facts).length || (a.link && !known) ? d.ask("swipe.update", { id: at!, ...facts, ...(a.link && !known ? { url: a.link } : {}) }) : d.ask("swipe.get", { id: at! }));
    if (a.read) s = d.ask("swipe.write", { id: s.id, read: a.read, ...(hook ? { hook } : {}), ...(a.kind ? { kind: a.kind } : {}) }); const v = ours; if (v) { d.ask("video.example", { id: v.id, swipeId: s.id, on: true }); s = d.ask("swipe.get", { id: s.id }); }
    if (a.away) { d.ask("swipe.archive", { id: s.id, on: true }); return awayWords(`example ${s.id} ${quote(s.title, 100)}`, null, `save_example with id ${s.id}`, d.url(`swipe?open=${s.id}`)); }
    return parts(`${made?.wasAway ? "It had been put away. Now it is back, so nothing was doubled." : a.away === false ? "Brought back." : made?.already ? "It was already saved, so nothing was doubled." : made ? "Saved." : a.read ? "Written up." : "Changed."}${v ? ` It is tied to ${called(v)}.` : ""}`, exampleFull(d, s));
  },
});

/* ---------------------------------------------------------------- partners */
export const savePartner = tool({
  name: "save_partner", title: "Creators to work with", uses: ["partner.save"],
  about: "Adds a creator or page we could work with, or changes one: the idea, and how far it is.",
  args: z.strictObject({ id: z.string().optional().describe("To change one: its id or name"), name: z.string().optional(), link: z.string().optional(), contact: z.string().optional().describe("Email, handle"), platform: z.string().optional(), followers: z.number().int().optional(), idea: z.string().optional(), state: z.enum(["idea", "asked", "talking", "yes", "no"]).optional(), who: z.string().optional().describe("Who of us talks to them") }),
  run: (d, a) => {
    const all = a.id ? d.ask("partners.list", {}) : [], was = a.id ? (all.find((p) => p.id === a.id!.trim()) ?? all.find((p) => p.name.toLowerCase() === a.id!.trim().toLowerCase())) : null; if (a.id && !was) throw oops("gone", `${quote(a.id, 60)} is not on the list. Leave id out to add somebody new.`);
    const p = d.ask("partner.save", { ...(was ? { id: was.id } : {}), ...(a.name ? { name: a.name } : {}), ...(a.link ? { link: a.link } : {}), ...(a.contact !== undefined ? { contact: blank(a.contact) ? null : a.contact } : {}), ...(a.platform ? { platform: a.platform } : {}), ...(a.followers !== undefined ? { followers: a.followers } : {}), ...(a.idea !== undefined ? { idea: a.idea } : {}), ...(a.state ? { state: a.state } : {}), ...(a.who !== undefined ? { who: blank(a.who) ? null : whoIs(d, a.who) } : {}) }); return `${was ? "Changed" : "Added"}: ${partnerLine(d, p)}\n${d.url("swipe?view=partners")}`;
  },
});

/* ---------------------------------------------------------------- jobs */
const JOBS = Object.keys(ASK_NAMES) as T.Ask["kind"][];
/** Takes a job. For a finished one it says how to open it again. */
const takeJob = (d: Desk, id: string): T.Ask => { try { return d.ask("ask.take", { id }); } catch (e) { throw e instanceof Oops && /already finished/.test(e.message) ? oops(e.code, `${e.message} reopen opens it again.`) : e; } };
export const jobs = tool({
  name: "jobs", title: "Jobs for Claude", uses: ["ask.create", "ask.take", "ask.done", "ask.open"],
  about: "Jobs left for a Claude: \"write the script for 047\", \"ask Mikey's Claude for a part two\". Empty: the open ones. With text: leaves one. take it before you start, so two chats don't do the same; done with a short answer ends it.",
  args: z.strictObject({ do: z.enum(["list", "add", "take", "done", "reopen", "leave"]).optional(), id: z.string().optional(), text: z.string().optional().describe("What you want done, or the answer"), for: z.string().optional().describe("Whose Claude, or a bot. Left out: any"), kind: z.enum(JOBS as [T.Ask["kind"], ...T.Ask["kind"][]]).optional(), video: z.string().optional(), example: z.string().optional() }),
  run: (d, a) => {
    const id = a.id?.trim(), text = a.text?.trim(), to = a.for?.trim(), whom = to && /^(me|myself|you)$/i.test(to) ? (d.own ? d.who.personId : d.who.label ?? d.who.personId) : to;
    if (a.do === "take" || a.do === "done") { if (!id) throw oops("bad", "Nothing was saved. Say which job, by its id."); const q = a.do === "take" ? takeJob(d, id) : d.ask("ask.done", { id, answer: text ?? "" }), f = jobFor(d, q); return a.do === "done" ? `Done: ${q.id}. Whoever left it sees ${text ? "your answer" : "that it is finished"}.` : `It is yours: ${q.id} ${quote(q.text || ASK_NAMES[q.kind], 3000)}${f && f !== "you" ? `\nIt was left for ${f}, so tell the person if they didn't ask you to do it.` : ""}${q.answer ? `\nIt was done before and opened again. The answer last time: ${quote(q.answer, 2000)}` : ""}${q.videoId ? `\nVideo: ${q.videoId}` : ""}${q.swipeId ? `\nExample: ${q.swipeId}` : ""}`; }
    if (id && !a.do) { const q = d.ask("asks.list", { limit: 200 }).find((x) => x.id === id); if (!q) throw oops("gone", `There is no job ${quote(id, 20)}.`); if (text) throw oops("bad", `Nothing was saved. Say what to do with ${q.id}: take before you start on it, or done with ${quote(text, 60)} as its answer.`); return jobFull(d, q); }
    const v = a.video ? theVideo(d, a.video) : null, forWhom = (q: T.Ask) => { const f = jobFor(d, q); return { f, who: !f ? "whichever Claude looks next" : f === "you" ? "yourself" : q.forId ? `${f}'s Claude` : f, told: f && f !== "you" ? ` ${f} sees it first in today and in jobs. Nobody gets a message about it.` : "" }; };
    if (a.do === "reopen") {
      const over = id ? [] : d.ask("asks.list", { limit: 200, ...(v ? { videoId: v.id } : {}) }).filter((q) => (q.state === "done" || q.state === "dropped") && (!a.kind || q.kind === a.kind)).sort((x, y) => (y.doneAt ?? 0) - (x.doneAt ?? 0)), at = id || (v && over.length === 1 ? over[0]!.id : null);
      if (!at) return part("Nothing was changed. Say which one, by its id. Finished last:", over.slice(0, 6).map((q) => jobLine(d, q, 200))) ?? `Nothing was changed: there is no finished job${v ? ` on ${called(v)}` : ""}${a.kind ? " of that kind" : ""}.`;
      const q = d.ask("ask.open", { id: at, ...(text ? { text } : {}) }), { who, told } = forWhom(q); return `Open again for ${who}: ${q.id} ${quote(q.text || ASK_NAMES[q.kind], 300)}${q.videoId ? `, ${called(v ?? d.ask("video.find", { q: q.videoId }).video!)}` : ""}.${told}`;
    }
    if (a.do === "add" || a.do === "leave" || (!a.do && text)) {
      if (!text && !a.kind) throw oops("bad", "Nothing was saved. Say in text what you want done."); const q = d.ask("ask.create", { kind: a.kind ?? "other", text: text ?? "", ...(v ? { videoId: v.id } : {}), ...(a.example ? { swipeId: a.example.trim() } : {}), ...(whom ? { for: whom } : {}) }), { who, told } = forWhom(q);
      return `${d.now - q.at > 1000 ? `That job was there already, so nothing was doubled. It is for ${who}` : `Left for ${who}`}: ${q.id} ${quote(q.text || ASK_NAMES[q.kind], 300)}${v ? `, ${called(v)}` : ""}.${q.state === "taken" ? ` ${line(q.takenBy, 40)} is on it already.` : told}`;
    }
    const mine = whom === d.who.personId || whom === d.who.label, all = jobsInOrder(d, d.ask("asks.list", { open: true, limit: 200, ...(v ? { videoId: v.id } : {}), ...(whom && !mine ? { for: whom } : {}) })), open = all.filter((q) => (!a.kind || q.kind === a.kind) && (!a.example || q.swipeId === a.example.trim()) && (!mine || jobFor(d, q) === "you"));
    return part(`Jobs waiting (${open.length}):`, open.map((q) => jobLine(d, q)), 40) ?? `No jobs are waiting${to ? ` for ${mine ? "you" : quote(to, 40)}` : ""}${v ? ` on ${called(v)}` : ""}${a.kind && all.length ? " of that kind" : ""}.`;
  },
});
export const MAKING = [saveVideo, write, upload, notes, saveExample, savePartner, jobs];
