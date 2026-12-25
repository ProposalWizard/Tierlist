/**
 * Posts. The one rule that matters most lives here: nothing goes out without a person's recorded yes, and the yes covers
 * exactly one version, one time, one set of accounts and one set of words. Change any of them and the yes is gone.
 */
import { PLATFORM, POST_STATE_NAMES, type Platform } from "../../shared/lists";
import { stops } from "../../shared/checks";
import type * as T from "../../shared/types";
import { clean, fitWords, type Words } from "../../shared/words";
import { niceWhen } from "../../shared/time";
import { idFromLink } from "../../shared/link";
import { approveVersion } from "./files";
import { action, HUB, newId, oops, query, z, zClock, zDay, zId, zMaybe, zMoment, zText, zUrl, zWords, type Ctx } from "./kit";
import { findVideo, label, pushStage, setStage, zKind } from "./videos";
import { postViews, videoCards } from "./views";

export const zOptions = z.object({
  visibility: z.enum(["public", "unlisted", "private"]).optional(), ai: z.boolean().optional(), notify: z.boolean().optional(), category: z.string().max(10).optional(), playlist: z.string().max(80).optional(),
  shareToFeed: z.boolean().optional(), coverAt: z.number().min(0).max(43200).optional(), trial: z.boolean().optional(), comments: z.boolean().optional(), duet: z.boolean().optional(), stitch: z.boolean().optional(),
}).strict();
const zWhen = { at: zMoment.nullable().optional(), day: zDay.optional(), time: zClock.optional() };
const zPick = z.object({ accountId: zId, words: zWords.optional(), options: zOptions.optional() }).strict();

/** A time given as a moment, or as a day and a clock time in the profile's own time zone. */
function whenOf(c: Ctx, a: { at?: number | null; day?: string; time?: string }): number | null | undefined {
  if (a.at !== undefined) return a.at;
  if (a.day && a.time) return c.moment(a.day, a.time);
  if (a.day || a.time) throw oops("bad", "Give both a day and a time.");
  return undefined;
}

const tidy = (o: Record<string, unknown> | null) => (o ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null).sort(([a], [b]) => (a < b ? -1 : 1))) : {});
/** Exactly what a yes covers, as text. Compared again at the second the post is sent. */
export function printOf(p: T.Post, ts: T.Target[]): string {
  return JSON.stringify({ version: p.versionId, at: p.at, again: p.repeatOk, to: ts.filter((t) => t.state !== "cancelled").map((t) => [t.accountId, tidy(clean(t.words) as Record<string, unknown>), tidy(t.options as Record<string, unknown> | null)]).sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1)) });
}
export const targetsOf = (c: Ctx, postId: string) => c.t.targets.where("postId=? ORDER BY rowid", postId);
export function yesStands(c: Ctx, p: T.Post): boolean { return !!p.approvedBy && !!p.approvedAt && p.approvedPrint === printOf(p, targetsOf(c, p.id)); }
const post = (c: Ctx, id: string) => { const p = c.t.posts.get(id); if (!p) throw oops("gone", "That post is gone."); return p; };
const view = (c: Ctx, id: string) => postViews(c, [post(c, id)])[0]!;

/** How long before its time each place needs, so the file is up and checked before it goes live. */
export const LEAD: Record<Platform, number> = { youtube: 3 * 3600_000, instagram: 40 * 60_000, facebook_page: 40 * 60_000, facebook_profile: 0, tiktok: 0, x: 0, practice: 60_000, other: 0 };
export function schedule(c: Ctx, p: T.Post) {
  for (const t of targetsOf(c, p.id)) {
    if (t.state === "done" || t.state === "cancelled") continue;
    const a = c.t.accounts.get(t.accountId)!;
    c.job("post.step", t.id, Math.max(c.now, (p.at ?? c.now) - (a.how === "hand" ? 0 : LEAD[a.platform])));
  }
}
function stamp(c: Ctx, p: T.Post, how: string) {
  const q = { ...p }; const print = printOf(q, targetsOf(c, p.id));
  c.t.posts.patch(p.id, { state: "approved", approvedBy: c.who.personId, approvedAt: c.now, approvedHow: how, approvedPrint: print, changedAt: c.now });
}
const howNow = (c: Ctx, said?: string) => (c.who.via === "site" ? "on the site" : `passed on by ${c.who.label}: "${(said ?? "").trim()}"`);

/** After any change to a post: a person who can approve, on the site, keeps the yes going. Anyone or anything else sends it back for a new one. */
function changed(c: Ctx, id: string, what: string) {
  const p = c.t.posts.patch(id, { changedAt: c.now }); c.touch("posts", "videos");
  if (p.state !== "approved") return;
  const v = c.t.videos.get(p.videoId)!;
  if (c.who.via === "site" && c.who.canApprove) { const bad = stops(allProblems(c, p.id)); if (!bad.length) { stamp(c, p, howNow(c)); schedule(c, p); syncPlan(c, p); return; } }
  c.db.run("UPDATE posts SET state='draft', approvedBy=NULL, approvedAt=NULL, approvedHow=NULL, approvedPrint=NULL WHERE id=?", p.id);
  for (const t of targetsOf(c, p.id)) if (t.state !== "done" && t.state !== "cancelled") c.dropJob("post.step", t.id);
  c.event("post_back", { videoId: v.id, postId: p.id, text: `${label(v)}: ${what}, so it needs a new yes` });
}
const allProblems = (c: Ctx, id: string) => { const w = view(c, id); return [...w.problems, ...w.targets.flatMap((t) => t.problems)]; };
/** Keeps the video's plan date in step with its post, so the plan and the calendar never disagree. */
function syncPlan(c: Ctx, p: T.Post) { if (p.at != null) c.t.videos.patch(p.videoId, { planDate: c.day(p.at), planTime: c.clock(p.at), changedAt: c.now }); c.touch("videos"); }
const notSent = (p: T.Post) => { if (p.state === "sending") throw oops("no", "This is going out right now, so it can't be changed."); if (p.state === "done") throw oops("no", "This has already gone out."); if (p.state === "cancelled") throw oops("no", "This post was cancelled. Make a new one."); };

export const baseWords = (v: T.Video): Words & { title: string } => ({ ...(v.words ?? {}), title: v.words?.title || v.title });
export const firstWords = (v: T.Video, a: T.Account): Words => fitWords(baseWords(v), a.platform, v.kind, a.words ?? {});
function addTarget(c: Ctx, p: T.Post, v: T.Video, pick: { accountId: string; words?: Words; options?: T.PostOptions }) {
  const a = c.t.accounts.get(pick.accountId); if (!a || a.archivedAt) throw oops("gone", "One of those accounts is gone.");
  const was = c.t.targets.first("postId=? AND accountId=?", p.id, a.id), first = firstWords(v, a), words = clean(pick.words ? { ...pick.words, title: pick.words.title || first.title } : first);
  if (was) { if (was.state === "done") return; c.t.targets.patch(was.id, { state: "waiting", ...(pick.words ? { words, edited: true } : {}), ...(pick.options ? { options: pick.options } : {}), changedAt: c.now }); return; }
  c.t.targets.insert({ id: newId("t"), postId: p.id, accountId: a.id, words, options: pick.options ?? null, edited: !!pick.words, state: "waiting", step: null, tries: 0, error: null, externalId: null, link: null, doneAt: null, changedAt: c.now });
}
/** The accounts a video goes to when nobody says: its own plan, else everything in the first group. */
export function usualAccounts(c: Ctx, v: T.Video): T.Account[] {
  const live = c.t.accounts.where("archivedAt IS NULL ORDER BY sort"), planned = live.filter((a) => v.planAccounts?.includes(a.id));
  if (planned.length) return planned;
  const g = c.t.groups.first("1=1 ORDER BY sort"); return live.filter((a) => a.groupId === g?.id && a.platform !== "practice" && a.state !== "off" && (a.how === "hand" || PLATFORM[a.platform].auto.includes(v.kind)));
}

/* ------------------------------------------------------------ used by the clock that sends */
export function settle(c: Ctx, postId: string) {
  const p = post(c, postId), ts = targetsOf(c, postId).filter((t) => t.state !== "cancelled"), has = (...s: T.Target["state"][]) => ts.some((t) => s.includes(t.state));
  if (p.state === "cancelled" || p.state === "draft") return;
  const state: T.Post["state"] = !ts.length ? "cancelled" : ts.every((t) => t.state === "done") ? "done" : has("sending", "checking", "hand") ? "sending" : has("waiting", "preparing", "ready") ? (has("done", "failed") ? "sending" : "approved") : has("done") ? "part" : "failed";
  const v = c.t.videos.get(p.videoId)!;
  if (state !== p.state) c.t.posts.patch(p.id, { state, changedAt: c.now, ...(state === "done" ? { doneAt: c.now } : {}) });
  if (has("done") && (state === "done" || state === "part" || state === "sending")) pushStage(c, v, "posted");
  c.touch("posts", "videos");
}
export function targetDone(c: Ctx, t: T.Target, o: { externalId: string | null; link: string | null; at: number; source: "hub" | "hand" }): T.Published {
  const p = post(c, t.postId), v = c.t.videos.get(p.videoId)!, ver = c.t.versions.get(p.versionId), a = c.t.accounts.get(t.accountId)!;
  c.t.targets.patch(t.id, { state: "done", externalId: o.externalId, link: o.link, doneAt: o.at, changedAt: c.now }); c.db.run("UPDATE targets SET error=NULL WHERE id=?", t.id);
  c.dropJob("post.step", t.id);
  const was = c.t.published.first("targetId=?", t.id) ?? (o.externalId ? c.t.published.first("accountId=? AND externalId=?", a.id, o.externalId) : null);
  const facts = { videoId: v.id, versionId: p.versionId, targetId: t.id, source: o.source, externalId: o.externalId, link: o.link, at: o.at } as const;
  const row = was ? c.t.published.patch(was.id, facts) : c.t.published.insert({ id: newId("p"), accountId: a.id, ...facts, kind: p.kind, title: t.words.title || v.title, caption: t.words.caption ?? null, thumb: null, seconds: ver?.seconds ?? null, ...NO_NUMBERS, ...NO_AGES, numbersAt: null, hitAt: null, goneAt: null, by: o.source === "hand" ? c.who.personId : p.approvedBy });
  c.event(o.source === "hand" ? "hand_done" : "post_out", { videoId: v.id, postId: p.id, accountId: a.id, text: `${label(v)} on ${a.name}`, data: { link: o.link } });
  settle(c, p.id); c.touch("results"); return row;
}
export function targetFailed(c: Ctx, t: T.Target, error: string) {
  const p = post(c, t.postId), v = c.t.videos.get(p.videoId)!, a = c.t.accounts.get(t.accountId)!;
  c.t.targets.patch(t.id, { state: "failed", error, changedAt: c.now }); c.dropJob("post.step", t.id);
  c.event("post_failed", { videoId: v.id, postId: p.id, accountId: a.id, text: `${label(v)} on ${a.name}: ${error}` }); settle(c, p.id);
}
/** A by-hand account's time has come. */
export function targetByHand(c: Ctx, t: T.Target) {
  const p = post(c, t.postId), v = c.t.videos.get(p.videoId)!, a = c.t.accounts.get(t.accountId)!;
  c.t.targets.patch(t.id, { state: "hand", changedAt: c.now }); c.dropJob("post.step", t.id);
  c.event("hand_due", { videoId: v.id, postId: p.id, accountId: a.id, text: `${label(v)}: post it on ${a.name} now` }); settle(c, p.id);
}
export const NO_NUMBERS: T.Numbers = { views: null, likes: null, comments: null, shares: null, saves: null, reach: null, follows: null, avgPct: null, avgSeconds: null, minutes: null, impressions: null, clickRate: null, skipRate: null };
export const NO_AGES = { v1: null, v3: null, v7: null, v28: null };
const zCount = z.number().int().min(0).max(1e12).nullable().optional();

export const postRules = {
  /** Gets a post ready. It stays a draft until a person says yes. */
  "post.prepare": action(z.object({ videoId: zId, versionId: zId.optional(), ...zWhen, accounts: z.array(zPick).max(40).optional(), note: zMaybe(500).optional(), repeatOk: z.boolean().optional() }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.videoId);
    const ver = a.versionId ? c.t.versions.get(a.versionId) : c.t.versions.get(v.approvedVersionId ?? v.latestVersionId);
    if (!ver || ver.videoId !== v.id) throw oops("bad", "There is no finished video to post yet. Upload it first.");
    const at = whenOf(c, a) ?? (v.planDate && v.planTime ? c.moment(v.planDate, v.planTime) : null);
    if (at != null && at < c.now - 60_000) throw oops("bad", "That time has already gone by.");
    const p = c.t.posts.insert({ id: newId("s"), videoId: v.id, versionId: ver.id, kind: v.kind, state: "draft", at, note: a.note ?? null, repeatOk: a.repeatOk ?? false, approvedBy: null, approvedAt: null, approvedHow: null, approvedPrint: null, by: c.who.personId, via: c.who.via, label: c.who.label, madeAt: c.now, changedAt: c.now, doneAt: null });
    for (const x of a.accounts ?? usualAccounts(c, v).map((q) => ({ accountId: q.id }))) addTarget(c, p, v, x);
    c.event("post_draft", { videoId: v.id, postId: p.id, text: `${label(v)}${at ? `, ${niceWhen(at, c.tz, c.now)}` : ""}` }); c.touch("posts", "videos");
    if (at != null) c.job("post.missed", p.id, at + 60_000);
    return view(c, p.id);
  }),
  "post.accounts": action(z.object({ id: zId, accountIds: z.array(zId).max(40) }).strict(), {}, (c, a) => {
    const p = post(c, a.id); notSent(p); const v = c.t.videos.get(p.videoId)!, ts = targetsOf(c, p.id);
    for (const t of ts) if (t.state !== "done" && !a.accountIds.includes(t.accountId)) { c.dropJob("post.step", t.id); if (t.step) { c.t.targets.patch(t.id, { state: "cancelled", changedAt: c.now }); c.job("post.tidy", t.id); } else c.t.targets.remove(t.id); }
    for (const id of a.accountIds) { const t = ts.find((x) => x.accountId === id); if (!t || t.state === "cancelled") addTarget(c, p, v, { accountId: id }); }
    changed(c, p.id, "the accounts changed"); return view(c, p.id);
  }),
  "post.words": action(z.object({ targetId: zId, words: zWords.optional(), options: zOptions.nullable().optional(), reset: z.boolean().optional() }).strict(), {}, (c, a) => {
    const t = c.t.targets.get(a.targetId); if (!t) throw oops("gone", "That account isn't on this post any more.");
    const p = post(c, t.postId); notSent(p); if (t.state === "done") throw oops("no", "That one has already gone out.");
    const v = c.t.videos.get(p.videoId)!, acc = c.t.accounts.get(t.accountId)!;
    c.t.targets.patch(t.id, { ...(a.reset ? { words: clean(firstWords(v, acc)), edited: false } : a.words ? { words: clean(a.words), edited: true } : {}), ...(a.options ? { options: a.options } : {}), changedAt: c.now });
    if (a.options === null) c.db.run("UPDATE targets SET options=NULL WHERE id=?", t.id);
    changed(c, p.id, `the words for ${acc.name} changed`); return view(c, p.id);
  }),
  "post.move": action(z.object({ id: zId, ...zWhen }).strict(), {}, (c, a) => {
    const p = post(c, a.id); notSent(p); const at = whenOf(c, a);
    if (at === undefined) throw oops("bad", "Say when.");
    if (at != null && at < c.now - 60_000) throw oops("bad", "That time has already gone by.");
    c.db.run("UPDATE posts SET at=? WHERE id=?", at, p.id); const v = c.t.videos.get(p.videoId)!;
    c.event("post_moved", { videoId: v.id, postId: p.id, text: `${label(v)} to ${at ? niceWhen(at, c.tz, c.now) : "no time yet"}` });
    if (at != null) c.job("post.missed", p.id, at + 60_000); else c.dropJob("post.missed", p.id);
    changed(c, p.id, "the time changed"); return view(c, p.id);
  }),
  "post.version": action(z.object({ id: zId, versionId: zId }).strict(), {}, (c, a) => {
    const p = post(c, a.id); notSent(p); const r = c.t.versions.get(a.versionId); if (!r || r.videoId !== p.videoId) throw oops("bad", "That version belongs to another video.");
    if (targetsOf(c, p.id).some((t) => t.state === "done")) throw oops("no", "Part of this has already gone out with another version. Make a new post.");
    c.t.posts.patch(p.id, { versionId: r.id }); for (const t of targetsOf(c, p.id)) if (t.step) { c.job("post.tidy", t.id, c.now, { step: t.step }); c.db.run("UPDATE targets SET step=NULL WHERE id=?", t.id); }
    changed(c, p.id, `it now uses version ${r.n}`); return view(c, p.id);
  }),
  "post.note": action(z.object({ id: zId, note: zMaybe(500) }).strict(), {}, (c, a) => { post(c, a.id); c.db.run("UPDATE posts SET note=? WHERE id=?", a.note, a.id); c.touch("posts"); return { ok: true }; }),

  /** The yes. Only a person who may approve, or a chat that person allowed to pass their yes on. */
  "post.approve": action(z.object({ id: zId, repeatOk: z.boolean().optional(), said: z.string().max(500).optional() }).strict(), { may: "approve" }, (c, a) => {
    let p = post(c, a.id); notSent(p);
    if (c.who.via !== "site" && !a.said?.trim()) throw oops("bad", "Pass on the person's own words, so the yes is on record.");
    if (a.repeatOk && !p.repeatOk) p = c.t.posts.patch(p.id, { repeatOk: true });
    const bad = stops(allProblems(c, p.id)); if (bad.length) throw oops("bad", bad[0]!.text + (bad.length > 1 ? ` (and ${bad.length - 1} more to fix)` : ""));
    const ver = c.t.versions.get(p.versionId)!; approveVersion(c, ver, howNow(c, a.said));
    if (p.at == null) p = c.t.posts.patch(p.id, { at: c.now });
    for (const t of targetsOf(c, p.id)) if (t.state === "failed") { c.t.targets.patch(t.id, { state: "waiting", tries: 0, changedAt: c.now }); c.db.run("UPDATE targets SET error=NULL WHERE id=?", t.id); }
    stamp(c, p, howNow(c, a.said)); schedule(c, p); syncPlan(c, p); c.dropJob("post.missed", p.id);
    const v = c.t.videos.get(p.videoId)!; pushStage(c, v, "scheduled");
    c.event("post_approved", { videoId: v.id, postId: p.id, text: `${label(v)}, ${p.at! <= c.now ? "now" : niceWhen(p.at!, c.tz, c.now)}`, data: { how: howNow(c, a.said) } });
    settle(c, p.id); return view(c, p.id);
  }),
  "post.cancel": action(z.object({ id: zId }).strict(), {}, (c, a) => {
    const p = post(c, a.id); if (p.state === "done") throw oops("no", "This has already gone out."); if (p.state === "sending" && targetsOf(c, p.id).some((t) => t.state === "sending" || t.state === "checking")) throw oops("no", "This is going out right now, so it can't be stopped.");
    for (const t of targetsOf(c, p.id)) if (t.state !== "done") { c.t.targets.patch(t.id, { state: "cancelled", changedAt: c.now }); c.dropJob("post.step", t.id); if (t.step) c.job("post.tidy", t.id); }
    const some = targetsOf(c, p.id).some((t) => t.state === "done"); c.t.posts.patch(p.id, { state: some ? "done" : "cancelled", changedAt: c.now }); c.dropJob("post.missed", p.id);
    const v = c.t.videos.get(p.videoId)!; if (v.stage === "scheduled" && !c.count("SELECT count(*) n FROM posts WHERE videoId=? AND state IN ('approved','sending','done','part')", v.id)) setStage(c, v, "review", true);
    c.event("post_cancelled", { videoId: v.id, postId: p.id, text: label(v) }); c.touch("posts", "videos"); return { ok: true };
  }),
  /** Try a failed account again. The old yes still counts if nothing changed. */
  "post.retry": action(z.object({ targetId: zId }).strict(), {}, (c, a) => {
    const t = c.t.targets.get(a.targetId); if (!t) throw oops("gone", "That is gone."); if (t.state !== "failed") throw oops("bad", "That one hasn't failed.");
    const p = post(c, t.postId); if (!yesStands(c, p)) throw oops("no", "Something changed since the yes, so this needs a new yes.");
    c.t.targets.patch(t.id, { state: t.step ? "preparing" : "waiting", tries: 0, changedAt: c.now }); c.db.run("UPDATE targets SET error=NULL WHERE id=?", t.id); c.job("post.step", t.id); settle(c, p.id); return view(c, p.id);
  }),
  "post.handDone": action(z.object({ targetId: zId, link: zUrl.optional(), at: zMoment.optional() }).strict(), {}, (c, a) => {
    const t = c.t.targets.get(a.targetId); if (!t) throw oops("gone", "That is gone.");
    const acc = c.t.accounts.get(t.accountId)!, p = post(c, t.postId); if (t.state === "done") { if (a.link) { c.t.targets.patch(t.id, { link: a.link }); c.db.run("UPDATE published SET link=? WHERE targetId=?", a.link, t.id); c.touch("posts", "results"); } return view(c, p.id); }
    if (t.state !== "hand" && t.state !== "failed" && acc.how !== "hand") throw oops("no", `${acc.name} posts itself. Take it out of this post if you posted it by hand.`);
    if (p.state === "draft") { if (!c.who.canApprove) throw oops("no", "This post hasn't been approved yet."); approveVersion(c, c.t.versions.get(p.versionId)!, "on the site"); if (p.at == null) c.t.posts.patch(p.id, { at: a.at ?? c.now }); stamp(c, post(c, p.id), howNow(c)); }
    targetDone(c, t, { externalId: a.link ? idFromLink(a.link) : null, link: a.link ?? null, at: a.at ?? c.now, source: "hand" }); return view(c, p.id);
  }),
  "post.handSkip": action(z.object({ targetId: zId }).strict(), {}, (c, a) => { const t = c.t.targets.get(a.targetId); if (!t || t.state === "done") throw oops("bad", "There is nothing to skip."); c.t.targets.patch(t.id, { state: "cancelled", changedAt: c.now }); c.dropJob("post.step", t.id); settle(c, t.postId); return view(c, t.postId); }),
  /** A post somebody made without the hub, so "nothing posted today" stays true and the numbers have somewhere to go. */
  "post.log": action(z.object({ accountId: zId, link: zUrl.optional(), title: zText(300).optional(), kind: zKind.optional(), at: zMoment.optional(), videoId: zId.optional() }).strict(), {}, (c, a) => {
    const acc = c.t.accounts.get(a.accountId); if (!acc) throw oops("gone", "That account is gone."); const v = a.videoId ? findVideo(c, a.videoId) : null;
    if (!v && !a.title) throw oops("bad", "Say which video it was, or give it a title.");
    const ext = a.link ? idFromLink(a.link) : null; if (ext && c.t.published.first("accountId=? AND externalId=?", acc.id, ext)) throw oops("clash", "That post is already in the hub.");
    if (a.at && a.at > c.now + 60_000) throw oops("bad", "That time hasn't happened yet.");
    const row = c.t.published.insert({ id: newId("p"), accountId: acc.id, videoId: v?.id ?? null, versionId: v?.approvedVersionId ?? null, targetId: null, source: "hand", externalId: ext, link: a.link ?? null, kind: a.kind ?? v?.kind ?? "short", title: a.title ?? v!.title, caption: null, thumb: null, seconds: null, at: a.at ?? c.now, ...NO_NUMBERS, ...NO_AGES, numbersAt: null, hitAt: null, goneAt: null, by: c.who.personId });
    if (v) pushStage(c, v, "posted"); c.event("hand_done", { videoId: v?.id, accountId: acc.id, text: `${row.title} on ${acc.name}`, data: { link: row.link } }); c.touch("results", "posts", "videos"); return row;
  }),
  /** Numbers typed in for a by-hand account. */
  "published.numbers": action(z.object({ id: zId, views: zCount, likes: zCount, comments: zCount, shares: zCount, saves: zCount, reach: zCount, follows: zCount, at: zMoment.optional() }).strict(), {}, (c, a) => {
    const { id, at, ...n } = a, r = c.t.published.get(id); if (!r) throw oops("gone", "That post is gone.");
    const set = Object.fromEntries(Object.entries(n).filter(([, v]) => v !== undefined)) as Partial<T.Numbers>; c.t.published.patch(id, { ...set, numbersAt: at ?? c.now });
    const q = c.t.published.get(id)!; c.db.run("INSERT OR REPLACE INTO snaps (publishedId,at,views,likes,comments,shares,saves,reach,avgPct) VALUES (?,?,?,?,?,?,?,?,?)", id, at ?? c.now, q.views, q.likes, q.comments, q.shares, q.saves, q.reach, q.avgPct); c.touch("results"); return q;
  }),
  /** Joins a post the hub found on an account to the video it is. */
  "published.match": action(z.object({ id: zId, videoId: zId.nullable(), kind: zKind.optional() }).strict(), {}, (c, a) => {
    if (!c.t.published.get(a.id)) throw oops("gone", "That post is gone."); const v = a.videoId ? findVideo(c, a.videoId) : null;
    c.db.run("UPDATE published SET videoId=? WHERE id=?", v?.id ?? null, a.id); if (a.kind) c.t.published.patch(a.id, { kind: a.kind }); if (v) pushStage(c, v, "posted"); c.touch("results", "videos"); return c.t.published.get(a.id)!;
  }),
  "published.remove": action(z.object({ id: zId }).strict(), { site: true }, (c, a) => { const r = c.t.published.get(a.id); if (!r) throw oops("gone", "That is already gone."); if (r.source !== "hand" || r.targetId) throw oops("no", "Only posts typed in by hand can be taken out."); c.t.published.remove(a.id); c.db.run("DELETE FROM snaps WHERE publishedId=?", a.id); c.touch("results"); return { ok: true }; }),

  "posts.list": query(["posts", "accounts", "videos"], z.object({ from: zMoment.optional(), to: zMoment.optional(), states: z.array(z.enum(Object.keys(POST_STATE_NAMES) as [T.Post["state"], ...T.Post["state"][]])).optional(), videoId: zId.optional(), limit: z.number().int().min(1).max(500).optional() }).strict(), (c, a) => {
    const w: string[] = [], v: (string | number)[] = []; const st = a.states ?? ["draft", "approved", "sending", "done", "part", "failed"];
    w.push(`state IN (${st.map(() => "?").join(",")})`); v.push(...st);
    if (a.from) { w.push("(at IS NULL OR at>=?)"); v.push(a.from); } if (a.to) { w.push("(at IS NULL OR at<?)"); v.push(a.to); } if (a.videoId) { w.push("videoId=?"); v.push(a.videoId); }
    return postViews(c, c.t.posts.where(`${w.join(" AND ")} ORDER BY coalesce(at, madeAt) LIMIT ${a.limit ?? 300}`, ...v));
  }),
  "post.get": query(["posts", "accounts", "videos", "files"], z.object({ id: zId }).strict(), (c, a) => view(c, a.id)),
  /** A first version of the words for some accounts, before a post exists. */
  "words.first": query(["videos", "accounts"], z.object({ videoId: zId, accountIds: z.array(zId).max(40) }).strict(), (c, a) => { const v = findVideo(c, a.videoId); return Object.fromEntries(a.accountIds.map((id) => { const acc = c.t.accounts.get(id); return [id, acc ? firstWords(v, acc) : {}]; })) as Record<string, Words>; }),

  /** What needs a person, and what is about to happen. */
  today: query(["posts", "videos", "notes", "accounts", "asks", "results"], z.object({}).strict(), (c) => {
    const start = c.moment(c.today, "00:00"), end = start + 86_400_000 + 7_200_000, inDay = (ms: number | null) => ms != null && c.day(ms) === c.today;
    const drafts = postViews(c, c.t.posts.where("state='draft' ORDER BY coalesce(at, 9e15) LIMIT 60")), live = postViews(c, c.t.posts.where("state IN ('approved','sending') ORDER BY at LIMIT 80")), bad = postViews(c, c.t.posts.where("state IN ('failed','part') AND changedAt>? ORDER BY changedAt DESC LIMIT 20", c.now - 7 * 86_400_000));
    const out = c.t.published.where("at>=? AND at<? AND goneAt IS NULL ORDER BY at", start, end).filter((p) => inDay(p.at));
    const pract = new Set(c.t.accounts.where("platform='practice'").map((a) => a.id));
    return {
      needYes: drafts, failed: bad.filter((p) => p.targets.some((t) => t.state === "failed")), byHand: live.filter((p) => p.targets.some((t) => t.state === "hand")), next: live.filter((p) => p.at != null && p.at > c.now).slice(0, 20),
      toReview: videoCards(c, c.t.videos.where("archivedAt IS NULL AND stage='review' AND latestVersionId IS NOT NULL AND (approvedVersionId IS NULL OR approvedVersionId<>latestVersionId) ORDER BY changedAt DESC LIMIT 40")),
      outToday: out.filter((p) => !pract.has(p.accountId)).length, nothingToday: !out.some((p) => !pract.has(p.accountId)) && !live.some((p) => inDay(p.at) && p.targets.some((t) => t.account.platform !== "practice")),
      waitingForClaude: c.count("SELECT count(*) n FROM asks WHERE state IN ('waiting','taken')"), lost: c.t.accounts.where("state='lost' AND archivedAt IS NULL").map((a) => ({ id: a.id, name: a.name, note: a.stateNote })),
    };
  }),
};

/** Used by the clock: a draft whose time came and went. */
export function postMissed(c: Ctx, id: string) { const p = c.t.posts.get(id); if (!p || p.state !== "draft" || p.at == null || p.at > c.now) return; const v = c.t.videos.get(p.videoId)!; c.event("post_missed", { videoId: v.id, postId: p.id, text: `${label(v)}: nobody said yes in time` }); c.touch("posts"); }
export { HUB };
