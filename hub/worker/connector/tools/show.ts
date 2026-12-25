/** How things look in words: a post with its exact words, notes, versions, an example, a page. Used by the tools that look and by the ones that change something. */
import type { ResultOf } from "../../core/areas";
import { notYours } from "../../core/docs";
import { ASK_NAMES } from "../../core/settings";
import { KINDS, PLATFORM, POST_STATE_NAMES, STAGE_NAMES, TARGET_STATE_NAMES, type Kind } from "../../../shared/lists";
import { SITE_NAMES } from "../../../shared/link";
import { markWords, momentWords } from "../../../shared/notes";
import { refsIn, saySeconds, sayTime } from "../../../shared/page";
import { goalsOf, settingsFor, TOO_LATE, trying, wrongWords } from "../../../shared/post";
import { earlier } from "../../../shared/reading";
import { timesShort, type Score } from "../../../shared/results";
import { addDays, bytes, clip, short, weekday, weekStart } from "../../../shared/time";
import type * as T from "../../../shared/types";
import { cleanTags } from "../../../shared/words";
import { block, called, dots, fit, kindWord, line, list, n, part, parts, piece, place, places, quote, quoteLines, views, type Desk } from "./kit";

/* ---------------------------------------------------------------- posts */
export const live = (p: T.PostView) => p.targets.filter((t) => t.state !== "cancelled");
export const stopsOf = (p: T.PostView) => [...p.problems, ...live(p).flatMap((t) => t.problems)].filter((x) => x.level === "stop");
/** Something is in the way that a yes can't settle. A time that has gone by and "post it again" can be said together with the yes. */
const stuck = (p: T.PostView) => stopsOf(p).some((x) => x.where !== "yes" && x.where !== "time" && !/post it again/.test(x.text));
/** Its state in words. One whose time has come, with its yes, is being sent: "scheduled" beside a time that has gone by reads like a mistake. */
const stateOf = (d: Desk, p: T.PostView) => (p.missed ? "missed its time" : p.state === "approved" && (p.at ?? 0) <= d.now ? "going out now" : POST_STATE_NAMES[p.state].toLowerCase());
/** Where a post goes, and which of those a person has to post by hand: whoever plans the evening must see that. */
const goes = (p: T.PostView): string => { const ts = live(p), hand = ts.filter((t) => t.account.how === "hand" && t.state !== "done"), rest = ts.filter((t) => !hand.includes(t)); return [places(rest.map((t) => t.account)), hand.length > 0 && `${places(hand.map((t) => t.account))} by hand`].filter(Boolean).join(", "); };
const isLate = (d: Desk, p: T.PostView) => p.at != null && d.now > p.at + TOO_LATE;
/** What went wrong on one account, in the platform's words, and when the hub goes on with it by itself. */
const wrong = (d: Desk, t: T.TargetView, most: number): string => wrongWords(t, (ms) => d.soon(ms), (s) => line(s, most));
/**
 * What happens next with a post that isn't out everywhere. One that failed stays as it is until somebody does something, one the hub is still at has a next go.
 * Without this, people waited for a second try that wasn't coming, or posted it by hand next to one that was.
 */
function goesOn(d: Desk, p: T.PostView, o: { away: boolean; there: boolean }): string | null {
  if (p.state === "draft") return null; const ts = live(p), bad = ts.filter((t) => t.state === "failed"), held = ts.filter(trying), it = bad.length > 1 ? "them" : "it", late = isLate(d, p), on = d.url(`video/${p.video.id}?tab=post`);
  const how = () => o.away ? "Its video was put away, so that has to come back first." : late || p.yesGone ? `The post ${late ? "is more than 3 hours late, so it needs a new time and a new yes" : "was changed after its yes, so it needs a new one"}. ${d.here ? `When ${d.here} says so: approve${late ? ", with the new day and time" : ""}.` : `${d.yes} can do that here: ${on}`}`
    : d.may("post.retry") ? `change_post with retry sends ${it} again, on the yes this post has${p.at == null ? "" : ` (until ${d.soon(p.at + TOO_LATE).replace(/^at /, "")})`}.` : `${d.hands} can send ${it} again here: ${on}`;
  return [bad.length > 0 && `The hub will not try ${bad.length === ts.length ? it : places(bad.map((t) => t.account))} again by itself.${o.there ? "" : ` ${how()}`}`, held.length > 0 && `The hub is still trying ${places(held.map((t) => t.account))}, so nobody posts it there by hand meanwhile.`].filter(Boolean).join(" ") || null;
}
/** One post as one line: s… · short 047 "…" v3 · Thu 31 Dec 18:00 · TikTok, YouTube · needs a yes */
export function postLine(d: Desk, p: T.PostView, o: { state?: boolean } = {}): string {
  const bad = live(p).filter((t) => t.state === "failed"), held = live(p).filter(trying), stop = p.state === "draft" ? inTheWay(d, p) : [];
  return dots(p.id, `${called(p.video, 60)} v${p.version.n}`, p.at ? d.when(p.at) : p.state === "draft" ? "no time yet" : null, goes(p), o.state !== false && stateOf(d, p), p.newer && (p.state === "draft" ? `a yes sends version ${p.version.n}, version ${p.newer.n} is newer` : `version ${p.newer.n} is newer and not in it`), ...bad.slice(0, 3).map((t) => `${place(t.account)}: ${line(t.error, 140)}`), bad.length > 0 && p.state !== "draft" && (isLate(d, p) ? "more than 3 hours late, so it needs a new time and a new yes" : p.yesGone ? "changed after its yes, so it needs a new one" : "the hub won't try again by itself"), ...held.slice(0, 3).map((t) => `${place(t.account)}: ${wrong(d, t, 140)}`), stop.length > 0 && `to fix: ${line(stop[0]!, 140)}${stop.length > 1 ? ` (and ${stop.length - 1} more)` : ""}`);
}
/**
 * A newer version than this post sends: which one a yes is for, whose the newer one is, what it changed, and what to do when that one was meant.
 * One version is named for the yes, the one in the post. That a post moves along once somebody approves the newer VERSION was read as "a yes to this post sends the new one", so it isn't said.
 */
export function newerLine(d: Desk, p: T.PostView): string | null {
  const x = p.newer; if (!x) return null; const n = p.version.n, on = !d.may("post.version") ? `${d.hands} can put that one in on the site${p.state === "approved" ? ", and then it needs a new yes" : " first"}: ${d.url(`video/${p.video.id}?tab=post`)}` : `To send that one: change_post with version ${x.n}${p.state === "approved" ? ", and then it needs a new yes" : " first, and show them that post"}.`;
  return `${p.state === "draft" ? `A yes sends version ${n}, the one in this post.` : p.state === "approved" ? `Version ${n} goes out, the one that has its yes.` : `This post sends version ${n}.`} Version ${x.n} is newer: by ${d.by(x)}, ${d.ago(x.at)}${x.note ? `, ${quote(x.note, 200)}` : ""}${x.approved ? ", approved already" : ""}. ${on}`;
}
/** What is still open on one version, so nobody says yes past a note that asks for a change. */
export function openOn(d: Desk, v: { id: string; kind: Kind }, versionId: string, most = 3): string[] {
  const all = d.ask("notes.list", { videoId: v.id, versionId }).filter((x) => !x.doneAt); return [...all.slice(0, most).map((x) => `${[x.id, momentWords(x, v.kind === "static")].filter(Boolean).join(", ")}: ${quote(x.text, 160)} (${d.by(x)})`), ...(all.length > most ? [`and ${all.length - most} more`] : [])];
}
export type Job = ResultOf<"asks.list">[number];
/** Whom a job was left for, seen from this chat. Null: for any Claude. */
export const jobFor = (d: Desk, q: Pick<T.Ask, "forId" | "forLabel">): string | null => (q.forLabel ? (q.forLabel.toLowerCase() === d.who.label?.toLowerCase() ? "you" : line(q.forLabel, 40)) : q.forId ? (q.forId === d.who.personId && d.own ? "you" : d.name(q.forId)) : null);
/** What was left for this chat first, then what anybody may take, then what others are meant to do. */
export const jobsInOrder = (d: Desk, qs: Job[]): Job[] => { const rank = (q: Job) => { const f = jobFor(d, q); return f === "you" ? 0 : f ? 2 : 1; }; return [...qs].sort((a, b) => rank(a) - rank(b)); };
export function jobLine(d: Desk, q: Job, most = 400): string {
  const f = jobFor(d, q); return dots(q.id, f && `for ${f}`, q.kind !== "other" && q.text !== ASK_NAMES[q.kind] && ASK_NAMES[q.kind], q.text && quote(q.text, most), q.video && `${called(q.video)} (${q.video.id})`, q.swipe && `example ${q.swipe.id} ${quote(q.swipe.title, 60)}`, `left by ${d.by(q)}, ${d.ago(q.at)}`, jobState(d, q));
}
/** Who is on it, or how it ended. Nothing for one that waits for the first time. */
const jobState = (d: Desk, q: Job): string | null => { const who = line(q.takenBy, 40), at = q.doneAt ? ` ${d.ago(q.doneAt)}` : ""; return q.state === "taken" ? `${who} is on it` : q.state === "done" ? `done${who ? ` by ${who}` : ""}${at}` : q.state === "dropped" ? `taken off the list${at}` : q.answer != null ? "opened again" : null; };
export const jobFull = (d: Desk, q: Job): string => { const f = jobFor(d, q); return [`Job ${q.id}: ${quote(q.text || ASK_NAMES[q.kind], 3000)}`, dots(q.kind !== "other" && ASK_NAMES[q.kind], jobState(d, q), q.state === "waiting" && "nobody is on it yet", f && `for ${f}`, q.video && `${called(q.video)} (${q.video.id})`, q.swipe && `example ${q.swipe.id} ${quote(q.swipe.title, 60)}`, `left by ${d.by(q)}, ${d.ago(q.at)}`), q.answer && `${q.state === "done" ? "Answer" : "The answer last time"}: ${quote(q.answer, 2000)}`].filter(Boolean).join("\n"); };
/** How a post begins, so a message about it needs no second look: the title where there is one, else the first line. */
export function saysLine(p: T.PostView): string {
  const by = new Map<string, T.TargetView[]>(); for (const t of live(p).filter((x) => x.state !== "done")) { const s = t.text.title || (t.text.text ?? "").split("\n")[0]!.trim(); by.set(s, [...(by.get(s) ?? []), t]); }
  const all = [...by]; return !all.length || (all.length === 1 && !all[0]![0]) ? "no words yet" : `says ${all.slice(0, 2).map(([s, ts]) => `${s ? quote(s, 80) : "nothing"}${all.length > 1 ? ` on ${places(ts.map((t) => t.account), 3)}` : ""}`).join(", ")}${all.length > 2 ? " and something else on others" : ""}`;
}
const OFF = /isn't connected/;
/** The hub can't send it there: nobody has connected that account, or its sign-in ended. */
export const isOff = (t: T.TargetView) => t.problems.some((x) => x.level === "stop" && OFF.test(x.text));
/** The hub can't send it to a single one of its accounts. Taking them out leaves nothing, so the way that is left is a person who posts it. */
const onlyByHand = (p: T.PostView): boolean => { const ts = live(p).filter((t) => t.state !== "done"); return ts.length > 0 && ts.every(isOff); };
/** What a person needs to post it themselves. A set of pictures is all of them, in their order. */
export const handFiles = (p: T.PostView): string | null => (!p.files.length ? null : p.files.length === 1 ? `The file for posting by hand: ${p.files[0]!.download}` : part("The pictures for posting by hand, in this order:", p.files.map((f) => f.download), 20));
/** What stops a post, one sentence each. Accounts that aren't connected are said together: with eight of them that is one thing to do, not eight. */
export function inTheWay(d: Desk, p: T.PostView, how = false): string[] {
  const stop = stopsOf(p).filter((x) => x.where !== "yes"), off = live(p).filter(isOff).map((t) => place(t.account)), it = off.length === 1 ? "it" : "them";
  const way = () => `. ${d.hands} connects ${it} on ${d.url("accounts")}${onlyByHand(p) ? `, or posts it there by hand: the file and the words are below${d.has("mark_posted") ? ", and mark_posted takes its link after" : ""}` : d.may("post.accounts") ? `, or take ${it} out with change_post` : ""}`;
  return [off.length > 0 && `${list(off)} ${off.length === 1 ? "isn't" : "aren't"} connected${how ? way() : ""}.`, ...stop.filter((x) => !OFF.test(x.text)).map((x) => x.text)].filter((x, i, l): x is string => !!x && l.indexOf(x) === i);
}
/** The settings of one account that are not the usual ones. */
function settings(t: T.TargetView, k: Kind): string | null {
  const o = (t.options ?? {}) as Record<string, unknown>, odd = settingsFor(t.account.platform, k).filter((s) => o[s.key] != null && o[s.key] !== s.usual).map((s) => (s.choices ? `${s.label}: ${s.choices.find((c) => c.value === o[s.key])?.label ?? String(o[s.key])}` : typeof o[s.key] === "boolean" ? `${s.label}: ${o[s.key] ? "on" : "off"}` : `${s.label}: ${String(o[s.key])}`));
  return odd.length ? `settings: ${odd.join(", ")}` : null;
}
/** What goes out, word for word. Accounts that get the same and stand the same are said together, and the same words are written out once. */
function exact(d: Desk, p: T.PostView): string[] {
  const same = new Map<string, { words: string; ts: T.TargetView[] }>(), shown = new Map<string, string>(); for (const t of live(p)) { const words = JSON.stringify([t.text, t.words.firstComment, t.account.platform === "youtube" ? t.words.tags : null, settings(t, p.kind)]), k = JSON.stringify([words, t.state === "done" ? t.id : t.state, t.error, t.again]); (same.get(k) ?? same.set(k, { words, ts: [] }).get(k)!).ts.push(t); }
  return [...same.values()].map(({ words, ts }) => {
    const t = ts[0]!, tags = t.account.platform === "youtube" ? (t.words.tags ?? []) : [], state = t.state !== "waiting" ? TARGET_STATE_NAMES[t.state].toLowerCase() : null;
    const head = `${ts.map((x) => place(x.account) + (x.account.how === "hand" && x.state !== "done" ? " (by hand)" : "")).join(", ")}:${dots(state && ` ${state}`, t.state === "done" && t.link, t.error && wrong(d, t, 200))}`, as = shown.get(words); if (as) return `${head}\n  the same words as on ${as}`; shown.set(words, place(t.account));
    return [head, t.text.title && `  title: ${quote(t.text.title, 600)}`, t.text.text ? block(t.text.text, 5000) : "  no words", t.words.firstComment && `  first comment: ${quote(t.words.firstComment, 600)}`, tags.length > 0 && `  search tags: ${line(tags.join(", "), 500)}`, settings(t, p.kind) && `  ${settings(t, p.kind)}`].filter(Boolean).join("\n");
  });
}
/**
 * A whole post: what, when, where, the exact words, what is in the way, and who says yes. `said`: what is in the way was the first thing the answer said.
 * The link to the file itself is long and runs out, so it is only here for somebody who has to post it by hand; everybody else watches it on its page.
 */
export function postFull(d: Desk, p: T.PostView, o: { said?: boolean; /** The two versions were just named, so that isn't said again. */ named?: boolean } = {}): string {
  const warn = [...p.problems, ...live(p).flatMap((t) => t.problems)].filter((x, i, l) => l.findIndex((y) => y.text === x.text) === i && x.where !== "yes" && x.level === "warn"), stop = o.said ? [] : inTheWay(d, p, true), draft = p.state === "draft", hand = (!draft && live(p).some((t) => t.account.how === "hand" && t.state !== "done")) || (p.state !== "done" && onlyByHand(p)), newer = o.named ? null : newerLine(d, p), notes = draft && !o.named ? openOn(d, p.video, p.version.id) : [];
  // Somebody who asks why it failed has to hear these two as well: they explain it, or make a second try pointless.
  const lost = live(p).filter((t) => t.state === "failed"), whole = lost.length ? d.ask("video.get", { id: p.video.id }) : null, there = whole?.published.filter((y) => !y.goneAt && lost.some((t) => t.accountId === y.accountId)) ?? [];
  return parts(
    [`Post ${p.id}: ${called(p.video)}, version ${p.version.n}${p.version.approved ? "" : " (not approved yet: a yes to this post approves it too)"}`, newer, `When: ${p.at ? `${d.when(p.at)}, London time` : draft ? "no time given, so it goes out the moment somebody says yes" : "now"}`, `State: ${stateOf(d, p)}${p.approvedBy && !draft ? `, yes from ${d.name(p.approvedBy)} ${p.approvedAt ? d.when(p.approvedAt) : ""} ${line(p.approvedHow, 200)}` : ""}${draft ? `, made by ${d.by(p)}` : ""}`, goesOn(d, p, { away: !!whole?.video.archivedAt, there: there.length > 0 && lost.every((t) => there.some((y) => y.accountId === t.accountId)) }), p.note && `Note: ${quote(p.note, 500)}`, p.state !== "done" && `Watch it: ${d.url(`video/${p.video.id}?tab=review`)}`, whole?.video.archivedAt && "The video was put away.", there.length > 0 && `The video is out already on ${list(there.map((y) => `${place(lost.find((t) => t.accountId === y.accountId)!.account)}, since ${d.when(y.at)}`))}.`, hand && handFiles(p)].filter(Boolean).join("\n"),
    part("Goes to, with these exact words:", exact(d, p)) ?? "It goes to no account yet.",
    part("In the way (fix before a yes counts):", stop), part(`Open notes on version ${p.version.n}:`, notes), part("Good to know:", warn.map((x) => x.text), 6),
    d.may("post.approve") && p.state !== "done" && p.state !== "approved" && p.state !== "sending" && !stuck(p) && `Yes code: ${p.print} (stands for exactly this; approve asks for it)`,
  );
}
/** A cancelled post in two lines: nothing about it can be done any more, so it gets no yes code and no list of what is in its way. Its words are kept with the video. */
export const postGone = (d: Desk, p: T.PostView): string => [`Post ${p.id}: ${called(p.video)}, version ${p.version.n}`, `Cancelled, goes nowhere. It was for ${places(p.targets.map((t) => t.account)) || "no account yet"}${p.at ? ` on ${d.when(p.at)}` : ""}.${d.has("prepare_post") ? " To post it after all, make a new one with prepare_post: it starts with the same words." : ""}`, p.note && `Note: ${quote(p.note, 500)}`, `In the hub: ${d.url(`video/${p.video.id}?tab=post`)}`].filter(Boolean).join("\n");
/** The line at the end of every draft: who has to say yes, and where. A chat that may not pass one on hears that here, before anybody says yes to it in vain. */
export const askYes = (d: Desk, p: T.PostView | { video: { id: string } }) => {
  const at = d.url(`video/${p.video.id}?tab=post`), { here, there } = d; if ("targets" in p && stuck(p)) return `A yes can't go through before that is fixed. After that ${!here ? `${d.yes} can say it on the site` : there ? `${here} can say it here in the chat, or ${there} on the site` : `${here} can say it here in the chat or on the site`}: ${at}`; if (!here) return `Nothing goes out until a person says yes on the site. A yes in this chat doesn't count. ${d.yes} can say it here: ${at}`;
  return `Nothing goes out until a person says yes. When ${here} says it here in the chat to exactly this, use approve with ${d.team ? "their own words, and from for who it was" : `${here}'s own words`}. ${there ? `${there} can say it on the site` : "It can be said on the site too"}: ${at}`;
};
/** One live post with its numbers. A post can grow a lot after the last age it could be compared at. Then the x is about an older, smaller number, and that one is named, or "0.2x" beside "12K views" reads like a mistake. */
export function outLine(d: Desk, p: T.Published, o: { title?: boolean; /** From `scoresOf`. */ score?: Score | null } = {}): string {
  const a = d.accounts.find((x) => x.id === p.accountId), num = ([["likes", p.likes], ["comments", p.comments], ["shares", p.shares], ["saves", p.saves]] as const).filter(([, v]) => v != null).map(([k, v]) => `${short(v)} ${k}`);
  const s = o.score, then = earlier(s, p.views); return dots(p.id, a ? place(a) : "an old account", o.title && quote(p.title, 60), `out ${d.when(p.at)}`, p.views == null ? "no numbers yet" : [`${views(p.views)}${then ? " now" : ""}`, ...num].join(", "), s?.times != null && `${timesShort(s.times)} normal ${then ? `(${then})` : "for its age"}`, p.numbersAt && `read ${d.ago(p.numbersAt)}`, p.link && line(p.link, 200));
}

/** How the live posts of one video did against each account's own normal. One question for all of them. */
export function scoresOf(d: Desk, ps: readonly T.Published[]): Map<string, Score | null> { if (!ps[0]) return new Map(); const r = d.ask("published.get", { id: ps[0].id }); return new Map([[ps[0].id, r.score], ...r.sameVideo.map((x) => [x.id, x.score] as const)]); }

/* ---------------------------------------------------------------- the week */
export type Week = { day: string; to: string; lines: string[]; behind: string[] };
/** Every account that has a weekly target, in the week of a day: what is out, what is booked, what is only planned. `behind`: fewer than the days that are over ask for. */
export function week(d: Desk, day = d.today): Week {
  const from = weekStart(day), to = addDays(from, 6), r = d.ask("calendar.range", { from, to }), have: { accountId: string; kind: Kind }[] = r.out.map((o) => o), soon: { accountId: string; kind: Kind }[] = [];
  for (const p of r.posts) for (const t of live(p)) (p.state === "draft" ? soon : t.state === "failed" ? [] : have).push({ accountId: t.accountId, kind: p.kind });
  for (const v of r.plans) for (const id of v.planAccounts ?? []) soon.push({ accountId: id, kind: v.kind });
  const goals = goalsOf(d.accounts, have, soon), say = (g: (typeof goals)[number]) => `${g.have} of ${g.want} ${kindWord(g.kind)}${g.want === 1 ? "" : "s"}${g.soon ? ` (${g.soon} more planned)` : ""}`, by = d.accounts.map((a) => ({ a, gs: goals.filter((g) => g.accountId === a.id) })).filter((x) => x.gs.length);
  return { day: from, to, lines: by.map(({ a, gs }) => `${place(a)}: ${gs.map(say).join(", ")}`), behind: by.map(({ a, gs }) => ({ a, gs: gs.filter((g) => g.have < Math.floor((g.want * weekday(d.today)) / 7)) })).filter((x) => x.gs.length).map(({ a, gs }) => `${place(a)}: ${gs.map(say).join(", ")}`) };
}

/* ---------------------------------------------------------------- notes, versions */
type Notes = ResultOf<"notes.list">;
export function noteLines(d: Desk, notes: Notes, still: boolean, newest: number | null, most = 1500): string[] {
  return notes.map((x) => { const mark = markWords(x); return [dots(x.id, x.version !== newest && `version ${x.version}`, momentWords(x, still), mark, x.doneAt && "ticked off") + `: ${quote(x.text, most)} (${d.by(x)}, ${d.ago(x.at)})`, ...x.answers.map((a) => `  answer ${quote(a.text, Math.min(most, 800))} (${d.by(a)}, ${d.ago(a.at)})`)].join("\n"); });
}
export function notesPart(d: Desk, v: T.VideoCard, o: { all?: boolean; versionId?: string } = {}): string {
  const all = d.ask("notes.list", { videoId: v.id, ...(o.versionId ? { versionId: o.versionId } : {}) }), show = o.all ? all : all.filter((x) => !x.doneAt), done = all.length - all.filter((x) => !x.doneAt).length;
  return part(`${o.all ? "All notes" : "Open notes"} (${show.length}):`, noteLines(d, show, v.kind === "static", v.latest?.n ?? null), 80) ?? (all.length ? `No open notes. ${n(done, "note")} ticked off.` : "No notes yet.");
}
/** The open notes of all videos, by video: the one something happened on last comes first. A long list ends with the videos it left out. */
export function allNotes(d: Desk): string {
  const r = d.ask("notes.open", {}), of = r.videos.map((v) => ({ v, notes: r.notes.filter((x) => x.videoId === v.id) })).sort((a, b) => r.notes.indexOf(a.notes[0]!) - r.notes.indexOf(b.notes[0]!)), out = r.out > 0 && `${n(r.out, "open note")} on videos that are out already ${r.out === 1 ? "is" : "are"} not in this list.`; if (!of.length) return parts("No open notes on anything that is still being made.", out);
  const blocks = of.map((x) => part(dots(called(x.v, 60), STAGE_NAMES[x.v.stage].toLowerCase(), x.v.who && `${d.name(x.v.who)} makes it`, x.v.id), noteLines(d, x.notes, x.v.kind === "static", x.v.latest?.n ?? null, 400), 8, `notes with video ${x.v.kind} ${x.v.code}`)!), f = fit(blocks, 0, 12_000);
  return parts(`Open notes (${r.notes.length}${r.notes.length >= 200 ? ", the newest" : ""}) on ${n(of.length, "video")}, newest first. ${d.url("video/ID?tab=review")}`, ...f.shown, f.next != null && `More on: ${of.slice(f.next).map((x) => `${x.v.kind} ${x.v.code} (${x.notes.length})`).slice(0, 40).join(", ")}. Ask with one of them as video.`, out);
}
const size = (r: { width: number | null; height: number | null }) => (r.width && r.height ? `${r.width}x${r.height}` : null);
/** `links`: with the links to the files themselves. They are long, so only when somebody asked for the versions. */
export function versionLines(d: Desk, v: T.VideoCard, rs: readonly T.VersionView[], links = false): string[] {
  return rs.map((r, i) => {
    const still = v.kind === "static", files = r.urls, main = i === 0 || r.id === v.approvedVersionId, room = files.reduce((a, f) => a + (f.bytes ?? 0), 0);
    return [dots(`version ${r.n}`, r.id, still ? n(r.files.length, "picture") : r.seconds != null && clip(r.seconds), size(r), room > 0 && bytes(room), `${d.by(r)}, ${d.when(r.at)}`, r.approved ? `approved by ${d.name(r.approvedBy)} ${line(r.approvedVia, 200)}` : i === 0 ? "needs a yes" : null, r.openNotes > 0 && n(r.openNotes, "open note"), r.note && quote(r.note, 300)),
      r.sheetId && `  to see it: open ${r.sheetId} (${still ? "the pictures, small" : "frames all through it"})`, still && !r.sheetId && files.length > 0 && `  to see them: ${files.slice(0, 10).map((f) => `open ${f.id}`).join(", ")}`, links && main && files[0] && `  ${still ? "first picture" : "the file"}: ${files[0].url}`].filter(Boolean).join("\n");
  });
}

/* ---------------------------------------------------------------- examples, pages */
const siteName = (p: string | null) => (p ? (SITE_NAMES[p] ?? PLATFORM[p as keyof typeof PLATFORM]?.name ?? line(p, 20)) : null);
export const exampleLine = (s: Pick<T.SwipeView, "id" | "title" | "platform" | "author" | "hook" | "kind" | "state">): string => dots(s.id, `${quote(s.title, 70)}${s.author ? ` by ${quote(s.author, 40)}` : ""}`, siteName(s.platform), kindWord(s.kind), s.hook && `${line(s.hook, 30)} hook`, s.state === "read" ? "written up" : s.state === "failed" ? "its link could not be read" : "not written up yet");
export function exampleRead(r: T.SwipeRead): string {
  return [`Hook: ${quote(r.hook, 1000)}`, r.beats.length > 0 && `Beats:\n${r.beats.map((b) => `- ${line(b, 500)}`).join("\n")}`, `Why it works: ${line(r.why, 3000)}`, `What to copy: ${line(r.copy, 3000)}`, r.sound && `Sound: ${line(r.sound, 1000)}`, r.words && `Words said or shown:\n${block(r.words, 6000)}`].filter(Boolean).join("\n");
}
export function exampleFull(d: Desk, s: T.SwipeView): string {
  return parts(
    [`Example ${s.id}: ${quote(s.title, 400)}`, s.archivedAt && "It is put away.", dots(siteName(s.platform), s.author && `by ${quote(s.author, 80)}`, kindWord(s.kind), s.seconds != null && clip(s.seconds), views(s.views), s.hook && `${line(s.hook, 40)} hook`, (s.tags?.length ?? 0) > 0 && `tags: ${line(s.tags!.join(", "), 200)}`), s.url && `Link: ${s.url}`, `Saved by ${d.by(s)}, ${d.when(s.at)}${s.looking ? ". The hub is looking up its title and picture now." : ""}`, s.note && `Note: ${quoteLines(s.note, 1000)}`, s.usedIn.length > 0 && `Used for: ${s.usedIn.map((v) => `${v.code} ${quote(v.title, 60)}`).join(", ")}`,
      s.sheetId ? (s.file?.type.startsWith("image/") ? `To see its picture: open ${s.sheetId}` : `To see it: open ${s.sheetId} (frames all through it)`) : s.thumbId ? `To see its picture: open ${s.thumbId}` : null, s.file && `The saved file: ${s.file.url}`, `In the hub: ${d.url(`swipe?open=${s.id}`)}`].filter(Boolean).join("\n"),
    s.read ? `Written up by ${line(s.readBy, 60)}${s.readAt ? `, ${d.when(s.readAt)}` : ""}:\n${exampleRead(s.read)}` : `Nobody has written up why it works yet.${d.may("swipe.write") ? " Do that with save_example and read." : ""}`,
  );
}
/** What is placed inside a script or a page: examples, our videos, pictures, whiteboards. */
function placed(d: Desk, body: string): string[] {
  const refs = refsIn(body).filter((r, i, l) => l.findIndex((x) => x.id === r.id) === i).slice(0, 40), ex = new Map(refs.some((r) => r.what === "swipe") ? d.ask("swipe.many", { ids: refs.filter((r) => r.what === "swipe").map((r) => r.id) }).map((s) => [s.id, s]) : []);
  return refs.map((r) => { const s = ex.get(r.id); return r.what === "swipe" ? `an example: ${s ? exampleLine(s) : `${r.id}, which is gone`}` : r.what === "file" ? `${r.picture ? "a picture" : "a file"} ${quote(r.name, 60)}: open ${r.id} to see it` : `${r.what === "video" ? "one of our videos" : r.what === "board" ? "a whiteboard" : "a page"} ${quote(r.name, 60)}: open ${r.id}`; });
}
/** "about 29 seconds to say": whoever writes a script for a short of 40 has to know. Nobody says what stands on a picture. */
export const toSay = (x: Pick<T.Doc, "kind" | "body">, of?: { kind: Kind } | null): string | null => { const s = x.kind === "script" && of?.kind !== "static" ? saySeconds(x.body) : 0; return s > 0 ? `about ${sayTime(s)} to say` : null; };
/** A script or a page. The text comes last and as it is, so it can be changed and saved again. */
export function docText(d: Desk, x: T.Doc, name: string, from = 0, of?: { kind: Kind } | null): string {
  const p = piece(x.body, from), may = d.may("doc.save") && !notYours(d.who, x);
  return parts([`${name}: ${dots(x.id, `rev ${x.rev}`, n(x.body.length, "letter"), toSay(x, of), `last changed by ${d.by({ by: x.changedBy, via: x.changedVia, label: x.changedLabel })}, ${d.when(x.changedAt)}`)}`, x.archivedAt && "It is put away.", may && `Send rev ${x.rev} back when you save new text, so nobody's change is lost.`].filter(Boolean).join("\n"), part(may ? "Placed in it (keep these lines as they are):" : "Placed in it:", placed(d, x.body), 40), x.body.trim() ? `The text${from ? `, from letter ${from.toLocaleString("en-GB")}` : ""}${p.next != null ? ` (it goes on: ask again with from ${p.next})` : ""}:\n\n${p.text}` : "It is empty.");
}
export function boardWords(d: Desk, b: ResultOf<"board.read">): string {
  if (!b.boardId) return `There is no whiteboard yet.${d.may("board.write") ? " Writing on it makes one." : ""}`; const where = b.videoId ? d.url(`video/${b.videoId}?tab=board`) : d.url(`board/${b.boardId}`);
  return parts(`Whiteboard ${b.boardId} ${quote(b.title, 80)}, changed ${b.changedAt ? d.when(b.changedAt) : "never"}: ${where}${b.away ? "\nIt is put away." : ""}`, part("Pictures on it:", b.pictures.map((p) => `${p.n}. ${quote(p.name, 60)}: open ${p.id} to see it`), 12), `What is on it, in reading order:\n\n${b.text}`);
}

/* ---------------------------------------------------------------- words for a video */
export function wordsLines(w: T.Video["words"]): string[] {
  const x = w ?? {}; return [x.title && `title: ${quote(x.title, 600)}`, x.caption && `caption:\n${block(x.caption, 6000)}`, (x.hashtags?.length ?? 0) > 0 && `hashtags: ${cleanTags(x.hashtags).map((t) => `#${t}`).join(" ")}`, x.firstComment && `first comment: ${quote(x.firstComment, 1000)}`, x.link && `link: ${line(x.link, 300)}`, (x.tags?.length ?? 0) > 0 && `search tags (YouTube): ${line(x.tags!.join(", "), 600)}`].filter((s): s is string => !!s);
}
export const kindsSaid = (t: Partial<Record<Kind, number>> | null): string | null => { const l = KINDS.filter((k) => t?.[k]).map((k) => `${t![k]} ${kindWord(k)}${t![k] === 1 ? "" : "s"}`); return l.length ? list(l) : null; };
