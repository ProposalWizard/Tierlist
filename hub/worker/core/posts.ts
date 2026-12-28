/**
 * Posts. The one rule that matters most lives here: nothing goes out without a person's recorded yes, and the yes covers
 * exactly one version, one cover, one time, one set of accounts and one set of words. Change any of them and the yes is gone.
 */
import { spent } from "./usage";
import { PLATFORM, POST_STATE_NAMES, type Platform, type Stage } from "../../shared/lists";
import { stops } from "../../shared/checks";
import { alike, cantSet, fullOptions, TOO_LATE, usualOf } from "../../shared/post";
import type * as T from "../../shared/types";
import { clean, type Words } from "../../shared/words";
import { midWhen, niceWhen } from "../../shared/time";
import { onEdits, onShelf } from "../../shared/stand";
import { idFromLink, siteOf } from "../../shared/link";
import { approveVersion } from "./files";
import { action, HUB, newId, oops, query, z, zClock, zDay, zId, zMaybe, zMoment, zText, zUrl, zWords, type Ctx } from "./kit";
import { findVideo, label, pushStage, setStage, zKind } from "./videos";
import { markOf, printOf } from "./print";
import { allCards } from "./cards";
import { askedAbout, elsewhere, goingThere, maybeThere, MOST, postViews, SHOWN, there } from "./views";
import { typedNumbers } from "./readings";
import { firstWords, onlyDifferent, ownWords, saveOwn, wordsFor, zOptions } from "./words";

/** `now` is the hub's own now, so a phone with a wrong clock can still say "post it now". */
const zWhen = { at: zMoment.nullable().optional(), day: zDay.optional(), time: zClock.optional(), now: z.literal(true).optional() };
const zPick = z.object({ accountId: zId, words: zWords.optional(), options: zOptions.optional() }).strict();
const zPrepare = z.object({ videoId: zId, versionId: zId.optional(), ...zWhen, accounts: z.array(zPick).max(40).optional(), note: zMaybe(500).optional(), repeatOk: z.boolean().optional(), /** The cover that was on the screen, and the approved version. If either is another one by now, nothing is made. */ cover: zId.nullable().optional(), approved: zId.nullable().optional() }).strict();

/** A time given as a moment, or as a day and a clock time in the profile's own time zone. */
function whenOf(c: Ctx, a: { at?: number | null; day?: string; time?: string; now?: true }): number | null | undefined {
  if (a.now) return c.now;
  if (a.at !== undefined) return a.at;
  if (a.day && a.time) return c.moment(a.day, a.time);
  if (a.day || a.time) throw oops("bad", "Give both a day and a time.");
  return undefined;
}
const notPast = (c: Ctx, at: number | null | undefined) => { if (at != null && at < c.now - 60_000) throw oops("bad", "That time has already gone by."); return at; };

export const targetsOf = (c: Ctx, postId: string) => c.t.targets.where("postId=? ORDER BY rowid", postId);
const printNow = (c: Ctx, p: T.Post) => printOf(p, targetsOf(c, p.id), c.t.videos.get(p.videoId)?.coverId ?? null);
export function yesStands(c: Ctx, p: T.Post): boolean { return !!p.approvedBy && !!p.approvedAt && p.approvedPrint === printNow(c, p); }
/** Takes something away without touching the yes for the rest: what is left is exactly what was approved. */
function keepYes(c: Ctx, postId: string, change: () => void) { const stood = yesStands(c, post(c, postId)); change(); if (stood) c.t.posts.patch(postId, { approvedPrint: printNow(c, post(c, postId)) }); }
const post = (c: Ctx, id: string) => { const p = c.t.posts.get(id); if (!p) throw oops("gone", "That post is gone."); return p; };
const view = (c: Ctx, id: string) => postViews(c, [post(c, id)])[0]!;

/** How long before its time each place needs, so the file is up and checked before it goes live. */
export const LEAD: Record<Platform, number> = { youtube: 3 * 3600_000, instagram: 40 * 60_000, facebook_page: 40 * 60_000, facebook_profile: 0, tiktok: 10 * 60_000, x: 10 * 60_000, practice: 60_000, other: 0 };
/** When the hub starts on it. */
export const startsAt = (a: T.Account, at: number) => at - (a.how === "hand" ? 0 : LEAD[a.platform]);
export function schedule(c: Ctx, p: T.Post) {
  for (const t of targetsOf(c, p.id)) {
    if (t.state === "done" || t.state === "cancelled" || t.state === "failed" || t.state === "hand" || busyNow(t)) continue;
    const a = c.t.accounts.get(t.accountId)!;
    // Something is on the platform already: it is compared with the new yes at once.
    c.job("post.step", t.id, t.step ? c.now : Math.max(c.now, startsAt(a, p.at ?? c.now)));
  }
}
function stamp(c: Ctx, p: T.Post, how: string, by = c.who.personId) {
  c.t.posts.patch(p.id, { state: "approved", approvedBy: by, approvedAt: c.now, approvedHow: how, approvedPrint: printNow(c, p), changedAt: c.now });
}
/** A person on the site who may approve. Pressing the button is their yes. */
const maySayYes = (c: Ctx) => c.who.via === "site" && c.who.canApprove;
const howNow = (c: Ctx, said?: string) => (c.who.via === "site" ? "on the site" : `passed on by ${c.who.label}: "${(said ?? "").trim()}"`);
/** Everybody in this profile who may say yes, by name. */
const sayers = (c: Ctx) => c.t.people.where("canApprove=1 AND goneAt IS NULL AND role<>'viewer' ORDER BY name").map((p) => p.name);
const either = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} or ${xs.at(-1)}` : (xs[0] ?? "Nobody"));
/**
 * Whose yes it is. On the site: whoever presses the button. Through a chat or a bot: its own person's, and nobody else's. Only a bot that works for
 * everybody ("team" in shared/jobs.ts) passes on the yes of others. It has to say whose, and that person has to be somebody who may say yes.
 */
export function yesOf(c: Ctx, from?: string): string {
  const own = c.who.personId, team = !!c.who.only?.includes("team"); if (c.who.via === "site") return own;
  if (!from?.trim()) { if (team) throw oops("bad", `Say whose yes it is: "from" is ${either(sayers(c))}.`); return own; }
  const p = c.t.people.get(c.person(from.trim()))!; if (!team && p.id !== own) throw oops("no", `You can only pass on ${c.name(own)}'s own yes. ${p.name} says it on the site.`);
  if (!p.canApprove || p.role === "viewer") throw oops("no", `${p.name} can't say yes to posts here. ${either(sayers(c))} can.`); return p.id;
}

/** After any change to a post: a person who can approve, on the site, keeps the yes going. Anyone or anything else sends it back for a new one. */
function changed(c: Ctx, id: string, what: string) {
  const p = c.t.posts.patch(id, { changedAt: c.now }); c.touch("posts", "videos");
  if (p.state !== "approved") { settle(c, p.id); return; }
  // Without a time there is nothing to say yes to: booked like that, it would go out this second.
  if (p.at != null && maySayYes(c)) { const bad = stops(allProblems(c, p.id)); if (!bad.length) { stamp(c, p, howNow(c)); schedule(c, p); syncPlan(c, p); return; } }
  sendBack(c, p, what);
}
/* What is on a platform already is that platform's file's own business (worker/engine/platforms): only it knows what its step means, so no
 * rule here reads a step or throws one away. Forgetting one is how a post goes out twice. The rules only say what has to happen, as a job:
 *   post.step  compare it with the yes as it is now, and put it right (words, cover, time, another version)
 *   post.hold  the yes is gone: take the platform's own timer off, before its time. The upload stays, for a new yes
 *   post.tidy  nobody wants it any more: clear it away. `keepLive`: but leave it if it is live already */
export const hold = (c: Ctx, t: T.Target) => { if (t.step) c.job("post.hold", t.id, c.now, { since: c.now }); };
export function clearAway(c: Ctx, t: T.Target, keepLive = false) { c.dropJob("post.hold", t.id); if (t.step) c.job("post.tidy", t.id, c.now, keepLive ? { keepLive } : null); }
/** This video is on that account now, without a post of ours that is still on its way there. That post stops (worker/engine/post.ts) and says so, while there is still time to do something about it. */
export function wentWithout(c: Ctx, videoId: string | null | undefined, accountId: string) {
  if (videoId) for (const t of c.t.targets.where("accountId=? AND state IN ('waiting','preparing','ready') AND postId IN (SELECT id FROM posts WHERE videoId=? AND state IN ('approved','sending'))", accountId, videoId)) c.job("post.step", t.id);
}
/** The jobs that take something back from one account. Their key starts with the account's place in the post. */
const BACK = "kind IN ('post.hold','post.tidy') AND substr(key,1,instr(key||'/','/')-1) IN (SELECT id FROM targets WHERE accountId=?)";
/** Not counted: what must be gone already, and is only kept an eye on (`quiet`, worker/engine/post.ts). */
export const takingBack = (c: Ctx, accountId: string) => c.count(`SELECT count(*) n FROM jobs WHERE ${BACK} AND json_extract(data,'$.quiet') IS NULL`, accountId) > 0;
/** What should not be out, or not go out any more, while the hub can't take it off there: the platform doesn't answer, or the sign-in ended. People were told, and until it is settled it stands with what needs somebody. */
function toTakeOff(c: Ctx) {
  return c.db.all<{ kind: string; key: string; data: string }>("SELECT kind,key,data FROM jobs WHERE kind IN ('post.hold','post.tidy') AND json_extract(data,'$.told')").flatMap((j) => {
    const d = JSON.parse(j.data) as { postId?: string; accountId?: string; goes?: number | null; link?: string | null; wrong?: string; fine?: boolean }, t = c.t.targets.get(j.key.split("/")[0]!), p = c.t.posts.get(d.postId ?? t?.postId ?? ""), a = c.t.accounts.get(d.accountId ?? t?.accountId ?? ""), v = p && c.t.videos.get(p.videoId); if (!p || !a || !v || /* If it is out, that is right: it was changed after its time. */ d.fine) return [];
    // Settled a moment ago: it is out, or it has a yes for just this time again. The job itself only finds that out when its turn comes.
    if (j.kind === "post.hold" && (!t || t.state === "done" || t.state === "cancelled" || (!d.wrong && p.at === d.goes && p.state !== "draft"))) return [];
    return [{ id: j.key, video: { id: v.id, code: v.code, title: v.title, kind: v.kind }, account: { id: a.id, name: a.name, platform: a.platform }, /** When it goes out there by itself, or did. */ at: d.goes ?? null, /** Where a person can take it off. */ link: d.link?.startsWith("https://") ? d.link : null }];
  });
}
/** An account was joined again, or is posted to in another way from now on: whatever was waiting for it goes on right away. */
export function wakeTargets(c: Ctx, accountId: string) {
  c.db.run(`UPDATE jobs SET runAt=? WHERE runAt>? AND ${BACK}`, c.now, c.now, accountId);
  for (const t of c.t.targets.where("accountId=? AND state IN ('waiting','preparing','ready','sending','checking') AND (step IS NOT NULL OR error IS NOT NULL) AND postId IN (SELECT id FROM posts WHERE state IN ('approved','sending'))", accountId)) c.job("post.step", t.id);
}
export function sendBack(c: Ctx, p: T.Post, what: string, who?: T.EventBy) {
  c.touch("posts", "videos");
  c.db.run("UPDATE posts SET state='draft', approvedBy=NULL, approvedAt=NULL, approvedHow=NULL, approvedPrint=NULL, again=NULL WHERE id=?", p.id);
  // One that may be live already keeps being looked at, or nobody would ever hear how it ended.
  for (const t of targetsOf(c, p.id)) if (t.state !== "done" && t.state !== "cancelled" && !busyNow(t)) { c.dropJob("post.step", t.id); hold(c, t); if (t.state !== "failed") c.db.run("UPDATE targets SET error=NULL WHERE id=?", t.id); }
  if (p.at != null) c.job("post.missed", p.id, p.at + 60_000); followVersion(c, p.videoId);
  c.event("post_back", { videoId: p.videoId, postId: p.id, text: `${label(c.t.videos.get(p.videoId)!)}: ${what}, so it needs a new yes`, who });
}
/** Something it was made with has changed. */
const lookAgain = (c: Ctx, t: T.Target) => c.db.run("UPDATE targets SET state=CASE state WHEN 'ready' THEN 'preparing' ELSE state END, tries=0 WHERE id=?", t.id);
/** The version a post uses when nobody chooses: the newest approved one, else the newest. */
const usualVersion = (v: T.Video) => v.approvedVersionId ?? v.latestVersionId;
/** Still free to move to another version by itself: no yes yet, nobody chose its version, and nothing of it is out. */
const FREE = "state='draft' AND pinned=0 AND NOT EXISTS (SELECT 1 FROM targets WHERE postId=posts.id AND state='done')";
/** What waits for a yes uses the newest approved version. An upload nobody has said yes to changes nothing: a chat may be passing on a yes to what it showed. */
export function followVersion(c: Ctx, videoId: string) {
  const to = c.t.videos.get(videoId)?.approvedVersionId; if (!to) return;
  for (const p of c.t.posts.where(`videoId=? AND versionId<>? AND ${FREE}`, videoId, to)) { c.t.posts.patch(p.id, { versionId: to, changedAt: c.now }); for (const t of targetsOf(c, p.id)) lookAgain(c, t); c.touch("posts"); }
}
/** Whether a post needs this version. One that can go on with another approved one doesn't. */
export const holdsVersion = (c: Ctx, r: T.Version) => c.count(`SELECT count(*) n FROM posts WHERE versionId=? AND state<>'cancelled' AND NOT (${FREE} AND EXISTS (SELECT 1 FROM versions WHERE videoId=? AND id<>? AND approvedAt IS NOT NULL))`, r.id, r.videoId, r.id) > 0;
/** The cover changed. Someone who may approve keeps the yes going, anyone else's change needs a new one. */
export function coverChanged(c: Ctx, videoId: string, by: T.EventBy) {
  const ok = by.via === "site" && !!c.t.people.get(by.personId)?.canApprove;
  for (const p of c.t.posts.where("videoId=? AND state IN ('approved','sending')", videoId)) {
    if (ok && p.approvedPrint) { const print = JSON.parse(p.approvedPrint) as Record<string, unknown>; c.t.posts.patch(p.id, { approvedPrint: JSON.stringify({ ...print, cover: c.t.videos.get(videoId)!.coverId }) }); for (const t of targetsOf(c, p.id)) lookAgain(c, t); schedule(c, p); }
    else if (p.state === "approved") sendBack(c, p, "the cover changed", by);
  }
  c.touch("posts");
}
const allProblems = (c: Ctx, id: string) => { const w = view(c, id); return [...w.problems, ...w.targets.flatMap((t) => t.problems)]; };
/** Keeps the video's plan date in step with its post, so the plan and the calendar never disagree. */
function syncPlan(c: Ctx, p: T.Post) { if (p.at != null) c.t.videos.patch(p.videoId, { planDate: c.day(p.at), planTime: c.clock(p.at), changedAt: c.now }); c.touch("videos"); }
const busyNow = (t: T.Target) => t.state === "sending" || t.state === "checking";
function notSent(c: Ctx, p: T.Post) {
  if (p.state === "done") throw oops("no", "This has already gone out."); if (p.state === "cancelled") throw oops("no", "This post was cancelled. Make a new one.");
  if (targetsOf(c, p.id).some(busyNow)) throw oops("no", "This is going out right now, so it can't be changed.");
}
/** Nothing of it went out after all: a video that was "Posted" goes back to where it stood before that. */
function unpost(c: Ctx, videoId: string) {
  const v = c.t.videos.get(videoId); if (!v || v.stage !== "posted" || c.count("SELECT count(*) n FROM published WHERE videoId=?", v.id) || c.count("SELECT count(*) n FROM posts WHERE videoId=? AND state IN ('sending','done','part')", v.id)) return;
  const was = c.t.events.where("videoId=? AND +kind='stage' ORDER BY id DESC LIMIT 1", v.id)[0]?.data as { from?: Stage; to?: Stage } | null | undefined; setStage(c, v, was?.to === "posted" && was.from ? was.from : v.latestVersionId ? "ready" : "making", true); unplan(c, v.id);
}
/** With no post left, a video that was "Scheduled" is ready to upload again. */
function unplan(c: Ctx, videoId: string) { const v = c.t.videos.get(videoId)!; if (v.stage === "scheduled" && !c.count("SELECT count(*) n FROM posts WHERE videoId=? AND state IN ('approved','sending','done','part')", v.id)) setStage(c, v, "ready", true); }

const optionsFor = (p: T.Post, a: T.Account, o: T.PostOptions | null | undefined) => fullOptions(a.platform, p.kind, a.how, o);
function addTarget(c: Ctx, p: T.Post, v: T.Video, pick: { accountId: string; words?: Words; options?: T.PostOptions }) {
  const a = c.t.accounts.get(pick.accountId); if (!a || a.archivedAt) throw oops("gone", "One of those accounts is gone.");
  const was = c.t.targets.first("postId=? AND accountId=?", p.id, a.id); if (was && was.state !== "cancelled") return;
  const cant = cantSet(a, p.kind, pick.options); if (cant) throw oops("bad", cant); const own = ownWords(c, v.id).get(a.id), first = wordsFor(v, a, own), words = pick.words ? clean({ ...pick.words, title: pick.words.title || first.title }) : first, options = optionsFor(p, a, pick.options ?? own?.options), /* A screen sends the words it showed. When those are the usual ones, they go on following the video. */ edited = !!pick.words && !alike(words, first);
  // Back again before it was cleared away: what is there is used, or looked at first.
  if (was) { c.dropJob("post.tidy", was.id); hold(c, was); c.t.targets.patch(was.id, { state: "waiting", tries: 0, changedAt: c.now, ...(pick.words ? { words, edited } : {}), ...(pick.options ? { options } : {}) }); c.db.run("UPDATE targets SET error=NULL WHERE id=?", was.id); return; }
  c.t.targets.insert({ id: newId("t"), postId: p.id, accountId: a.id, words, options, edited, state: "waiting", step: null, tries: 0, error: null, externalId: null, link: null, doneAt: null, changedAt: c.now });
}
/** The accounts a video goes to when nobody says: its own plan, else everything in the first group. Not the ones that already have it, unless that is all of them. */
export function usualAccounts(c: Ctx, v: T.Video): T.Account[] {
  const all = usualOf(v, c.t.accounts.where("archivedAt IS NULL ORDER BY sort"), c.t.groups.first("1=1 ORDER BY sort")?.id), has = new Set(c.t.published.where("videoId=? AND goneAt IS NULL", v.id).map((p) => p.accountId));
  const left = all.filter((a) => !has.has(a.id)); return left.length ? left : all;
}

/* ------------------------------------------------------------ used by the clock that sends */
export function settle(c: Ctx, postId: string) {
  const p = post(c, postId), ts = targetsOf(c, postId).filter((t) => t.state !== "cancelled"), has = (...s: T.Target["state"][]) => ts.some((t) => s.includes(t.state));
  // One account of it has just changed, also when the post itself stays what it is.
  c.touch("posts", "videos");
  // The yes was taken back a second after it went out everywhere: then it is simply out.
  if (p.state === "draft") { if (ts.length && ts.every((t) => t.state === "done")) { c.t.posts.patch(p.id, { state: "done", changedAt: c.now, doneAt: c.now }); c.dropJob("post.missed", p.id); pushStage(c, c.t.videos.get(p.videoId)!, "posted"); } return; }
  if (p.state === "cancelled") { if (has("done")) c.t.posts.patch(p.id, { state: "done", changedAt: c.now, doneAt: c.now }); return; }
  const state: T.Post["state"] = !ts.length ? "cancelled" : ts.every((t) => t.state === "done") ? "done" : has("sending", "checking", "hand") ? "sending" : has("waiting", "preparing", "ready") ? ((p.at ?? 0) <= c.now + 60_000 && has("done", "failed") ? "sending" : "approved") : has("done") ? "part" : "failed";
  const v = c.t.videos.get(p.videoId)!;
  if (state !== p.state) c.t.posts.patch(p.id, { state, changedAt: c.now, ...(state === "done" ? { doneAt: c.now } : {}) });
  if (has("done")) pushStage(c, v, "posted"); if (state === "cancelled") unplan(c, v.id);
}
export function targetDone(c: Ctx, t: T.Target, o: { externalId: string | null; link: string | null; at: number; source: "hub" | "hand"; note?: string }): T.Published {
  const p = post(c, t.postId), v = c.t.videos.get(p.videoId)!, ver = c.t.versions.get(p.versionId), a = c.t.accounts.get(t.accountId)!;
  c.t.targets.patch(t.id, { state: "done", externalId: o.externalId, link: o.link, doneAt: o.at, changedAt: c.now }); c.db.run("UPDATE targets SET error=NULL WHERE id=?", t.id);
  c.dropJob("post.step", t.id); if (o.source === "hub") c.db.run("UPDATE targets SET step=NULL WHERE id=?", t.id);
  const was = c.t.published.first("targetId=?", t.id) ?? (o.externalId ? c.t.published.first("accountId=? AND externalId=?", a.id, o.externalId) : null);
  const facts = { videoId: v.id, versionId: p.versionId, targetId: t.id, source: o.source, externalId: o.externalId, link: o.link, at: o.at } as const;
  const row = was ? c.t.published.patch(was.id, facts) : c.t.published.insert({ id: newId("p"), accountId: a.id, ...facts, kind: p.kind, title: t.words.title || v.title, caption: t.words.caption ?? null, thumb: null, seconds: ver?.seconds ?? null, ...NO_NUMBERS, ...NO_AGES, numbersAt: null, hitAt: null, goneAt: null, by: o.source === "hand" ? c.who.personId : p.approvedBy });
  c.event(o.source === "hand" ? "hand_done" : "post_out", { videoId: v.id, postId: p.id, accountId: a.id, text: `${label(v)} on ${a.name}${o.note ? `. ${o.note}` : ""}`, data: { link: o.link } });
  settle(c, p.id); c.touch("results"); return row;
}
/* Somebody logged a post by hand without its link, and then the real one is here too: found on the account, or named by its link. That is one post, not two. The
 * found one stays, because the platform's own numbers are on it, and takes over what the logged one knew. */
const SAME = 36 * 3_600_000;
function becomeOne(c: Ctx, real: T.Published, logged: T.Published): T.Published {
  c.t.published.remove(logged.id); c.db.run("DELETE FROM snaps WHERE publishedId=?", logged.id); if (logged.targetId) c.t.targets.patch(logged.targetId, { link: real.link, externalId: real.externalId }); c.touch("results", "posts");
  return c.t.published.patch(real.id, { videoId: real.videoId ?? logged.videoId, targetId: real.targetId ?? logged.targetId, versionId: real.versionId ?? logged.versionId, source: logged.targetId && !real.targetId ? logged.source : real.source, by: logged.by });
}
/** A post that was found: the same video, on the same account, within a day and a half of one that was logged by hand without a link. */
export function sameAsLogged(c: Ctx, row: T.Published): T.Published {
  const h = row.videoId && row.externalId ? c.t.published.first("accountId=? AND videoId=? AND id<>? AND source='hand' AND externalId IS NULL AND link IS NULL AND goneAt IS NULL AND abs(at-?)<? ORDER BY abs(at-?)", row.accountId, row.videoId, row.id, row.at, SAME, row.at) : null; return h ? becomeOne(c, row, h) : row;
}
/** A TikTok link on a YouTube account is a mistake, and its numbers would never be found. */
export function rightSite(a: Pick<T.Account, "platform" | "name">, link: string) { const s = siteOf(link); if (s !== "web" && s !== a.platform && a.platform !== "practice" && a.platform !== "other" && !(s === "facebook_page" && a.platform === "facebook_profile")) throw oops("bad", `That is a link to ${s === "facebook_page" ? "Facebook" : PLATFORM[s].name}, and ${a.name} is on ${PLATFORM[a.platform].name}.`); }
/** The link of a post that was logged without one, so its numbers can be read from now on. */
export function giveLink(c: Ctx, p: T.Published, link: string): T.Published {
  rightSite(c.t.accounts.get(p.accountId)!, link);
  const ext = idFromLink(link), was = c.t.published.first("accountId=? AND id<>? AND (link=? OR externalId=?)", p.accountId, p.id, link, ext ?? "-");
  if (was) { if ((was.videoId && was.videoId !== p.videoId) || Math.abs(was.at - p.at) >= SAME) throw oops("clash", `That link belongs to another post: "${was.title}", ${midWhen(was.at, c.tz, c.now)}.`); return becomeOne(c, c.t.published.patch(was.id, { link: was.link ?? link, externalId: was.externalId ?? ext }), p); }
  if (p.targetId) c.t.targets.patch(p.targetId, { link, ...(ext ? { externalId: ext } : {}) }); c.touch("posts", "results"); return c.t.published.patch(p.id, { link, ...(ext ? { externalId: ext } : {}) });
}
export function targetFailed(c: Ctx, t: T.Target, error: string) {
  const p = post(c, t.postId), v = c.t.videos.get(p.videoId)!, a = c.t.accounts.get(t.accountId)!;
  c.t.targets.patch(t.id, { state: "failed", error, changedAt: c.now }); c.dropJob("post.step", t.id); hold(c, t);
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

/** Nothing goes out of a video that was put away. */
function stillThere(v: T.Video) { if (v.archivedAt) throw oops("no", `${label(v)} was put away. Bring it back first.`); }
/** Makes the post, as a draft. */
function prepare(c: Ctx, a: z.output<typeof zPrepare>): T.Post {
  const v = findVideo(c, a.videoId), usual = usualVersion(v), ver = c.t.versions.get(a.versionId ?? usual); stillThere(v);
  if (!ver || ver.videoId !== v.id) throw oops("bad", `There is no finished ${v.kind === "static" ? "picture" : "video"} to post yet. Upload it first.`);
  if (a.approved !== undefined && a.approved !== v.approvedVersionId) throw oops("clash", "Another version was approved while you were looking at this one. Look at it again, then press the button.");
  if (a.cover !== undefined && a.cover !== v.coverId) throw oops("clash", "The cover changed while you were looking at it. Look at it again, then press the button.");
  // Nobody said when: the plan's own time, unless that has gone by.
  const asked = notPast(c, whenOf(c, a)), plan = v.planDate && v.planTime ? c.moment(v.planDate, v.planTime) : null, at = asked !== undefined ? asked : plan != null && plan > c.now ? plan : null;
  const p = c.t.posts.insert({ id: newId("s"), videoId: v.id, versionId: ver.id, kind: v.kind, state: "draft", at, note: a.note ?? null, repeatOk: a.repeatOk ?? false, again: null, pinned: ver.id !== usual, approvedBy: null, approvedAt: null, approvedHow: null, approvedPrint: null, by: c.who.personId, via: c.who.via, label: c.who.label, madeAt: c.now, changedAt: c.now, doneAt: null });
  for (const x of a.accounts ?? usualAccounts(c, v).map((q) => ({ accountId: q.id }))) addTarget(c, p, v, x);
  // The yes to a post covers the cut it sends, so nobody has to look at that one twice: it waits on Ready to upload from here. Not while it has notes to fix.
  if (ver.id === v.latestVersionId && !c.count("SELECT count(*) n FROM notes WHERE versionId=? AND parentId IS NULL AND doneAt IS NULL", ver.id)) pushStage(c, v, "ready", true);
  if (at != null) c.job("post.missed", p.id, at + 60_000); c.touch("posts", "videos"); return p;
}
const freshStart = (c: Ctx, t: T.Target) => { c.t.targets.patch(t.id, { state: t.step ? "preparing" : "waiting", tries: 0, changedAt: c.now }); c.db.run("UPDATE targets SET error=NULL WHERE id=?", t.id); };
/** Since these failed, the video may have gone there through another post. Then trying again would put it there twice. */
function notTwice(c: Ctx, p: T.Post, ts: T.Target[]) { const e = elsewhere(c, p); for (const t of ts) { const why = there(c, p, t, c.t.accounts.get(t.accountId)!.name, e); if (why) throw oops("no", `${why} Leave it out here, or make a new post if you want it there twice.`); } }
/** Failed accounts go again at another time. If others in the post are out already, these move to a post of their own, so what happened stays true. */
function goAgain(c: Ctx, p: T.Post, ts: T.Target[], at: number): T.Post {
  const out = targetsOf(c, p.id).some((x) => x.state !== "cancelled" && x.state !== "failed" && !ts.some((t) => t.id === x.id)); let q = p;
  if (!out || at === p.at) c.t.posts.patch(p.id, { at });
  else {
    q = c.t.posts.insert({ ...p, id: newId("s"), state: "draft", at, approvedBy: null, approvedAt: null, approvedHow: null, approvedPrint: null, by: c.who.personId, via: c.who.via, label: c.who.label, madeAt: c.now, changedAt: c.now, doneAt: null });
    keepYes(c, p.id, () => { for (const t of ts) c.db.run("UPDATE targets SET postId=? WHERE id=?", q.id, t.id); }); settle(c, p.id);
    // Where somebody was asked about the old post, they were asked about this part of it.
    for (const o of c.t.posts.where("videoId=? AND again LIKE ?", p.videoId, `%"${p.id}"%`)) c.t.posts.patch(o.id, { again: Object.fromEntries(Object.entries(o.again!).map(([a, w]) => [a, w.posts.includes(p.id) ? { ...w, posts: [q.id, ...w.posts].slice(0, MOST) } : w])) });
  }
  for (const t of ts) freshStart(c, t); return post(c, q.id);
}
/**
 * Somebody says "post it again". That is about the accounts where the screen just told them: what is there by now, and the other posts that are on their way
 * there. Those were there first, so they don't stop over this one either. It is not about what turns up later, or about an account that is added later.
 */
function saidAgain(c: Ctx, p: T.Post): T.Post {
  const e = elsewhere(c, p), again: NonNullable<T.Post["again"]> = {};
  for (const { accountId: a } of targetsOf(c, p.id).filter((t) => t.state !== "cancelled" && t.state !== "done")) {
    const others = e.others.filter((x) => x.accountId === a), next = others.filter(goingThere), posts = [...new Set([...next, ...others.filter(maybeThere)].map((x) => x.postId))].slice(0, MOST);
    if (posts.length || e.out.some((x) => x.accountId === a)) again[a] = { at: c.now, posts };
    for (const { postId } of next) { const o = post(c, postId), had = askedAbout(c, o); c.t.posts.patch(o.id, { again: { ...had, [a]: { at: had[a]?.at ?? 0, posts: [p.id, ...(had[a]?.posts ?? [])].slice(0, MOST) } } }); }
  }
  return c.t.posts.patch(p.id, { repeatOk: true, again });
}
/** Checks everything, then records the yes. */
function approve(c: Ctx, p: T.Post, a: { seen?: string; repeatOk?: boolean; said?: string; from?: string; version?: number; at?: number | null; day?: string; time?: string; now?: true }): T.Post {
  notSent(c, p); if (p.state === "sending") throw oops("no", "This is already on its way."); stillThere(c.t.videos.get(p.videoId)!);
  if (a.seen && a.seen !== markOf(printNow(c, p))) throw oops("clash", "This changed while you were looking at it. Read it again, then say yes.");
  if (c.who.via !== "site" && !a.said?.trim()) throw oops("bad", "Pass on the person's own words, so the yes is on record.");
  // On the site the post itself says that there is a newer version. A chat can miss it, so there the older one only gets its yes when somebody asks for it by its number.
  const by = yesOf(c, a.from), n = c.t.versions.get(p.versionId)?.n; if (a.version !== undefined && a.version !== n) throw oops("clash", `This post sends version ${n}, not version ${a.version}. Nothing was approved.`);
  const newer = c.who.via === "site" || a.version !== undefined ? null : view(c, p.id).newer; if (newer) throw oops("clash", `Nothing was approved: version ${newer.n} is newer, and this post still sends version ${n}.`);
  // Another chat may have changed the post since the person looked at it. Its tool asks for this, and so does the rule, for whoever comes in with a key.
  if (c.who.via !== "site" && !a.seen) throw oops("clash", "Nothing was approved. A yes only counts for what the person saw: pass that post's yes code on as seen (post.get calls it print).");
  const at = notPast(c, whenOf(c, a)), bad = p.state === "failed" || p.state === "part";
  if (bad) { const ts = targetsOf(c, p.id).filter((t) => t.state === "failed"); if (at == null && c.now > (p.at ?? c.now) + TOO_LATE) throw oops("bad", "The time has gone by. Pick a new one."); if (!a.repeatOk) notTwice(c, p, ts); if (ts.length) p = goAgain(c, p, ts, at ?? p.at ?? c.now); }
  else if (at != null) p = c.t.posts.patch(p.id, { at });
  // Whoever made the draft may have said it. Then the screen told the one who says yes that it is a second time.
  if (a.repeatOk || (p.repeatOk && p.state === "draft")) p = saidAgain(c, p);
  const wrong = stops(allProblems(c, p.id)); if (wrong.length) throw oops("bad", wrong[0]!.text + (wrong.length > 1 ? ` (and ${wrong.length - 1} more to fix)` : ""));
  return sayYes(c, p, howNow(c, a.said), by);
}
/** Records the yes and sets it going. */
function sayYes(c: Ctx, p: T.Post, how: string, by = c.who.personId): T.Post {
  if (p.at == null) p = c.t.posts.patch(p.id, { at: c.now });
  stamp(c, p, how, by); approveVersion(c, c.t.versions.get(p.versionId)!, how, by); c.t.posts.patch(p.id, { pinned: p.versionId !== c.t.videos.get(p.videoId)!.approvedVersionId }); schedule(c, p); syncPlan(c, p); c.dropJob("post.missed", p.id);
  const v = c.t.videos.get(p.videoId)!; pushStage(c, v, "scheduled");
  c.event("post_approved", { videoId: v.id, postId: p.id, text: `${label(v)}, ${p.at! <= c.now ? "now" : niceWhen(p.at!, c.tz, c.now)}`, data: { how }, who: { personId: by, via: c.who.via, label: c.who.label } });
  settle(c, p.id); return post(c, p.id);
}

export const postRules = {
  /** Gets a post ready. It stays a draft until a person says yes. */
  "post.prepare": action(zPrepare, {}, (c, a) => {
    const p = prepare(c, a), v = c.t.videos.get(p.videoId)!; c.event("post_draft", { videoId: v.id, postId: p.id, text: `${label(v)}${p.at ? `, ${niceWhen(p.at, c.tz, c.now)}` : ""}` }); return view(c, p.id);
  }),
  /** Ready and approved in one press, on the site: pressing the button is the yes. If anything is in the way, nothing is made. */
  "post.send": action(zPrepare, { may: "approve", site: true }, (c, a) => { const p = prepare(c, a); if (p.at == null) throw oops("bad", "Pick a day and a time first."); return view(c, approve(c, p, a).id); }),
  "post.accounts": action(z.object({ id: zId, accountIds: z.array(zId).max(40), /** The words a screen showed for the new ones. Without them they get the usual ones. */ words: z.record(z.string(), zWords).optional() }).strict(), {}, (c, a) => {
    const p = post(c, a.id); notSent(c, p); const v = c.t.videos.get(p.videoId)!, ts = targetsOf(c, p.id), on = (id: string) => ts.some((t) => t.accountId === id && t.state !== "cancelled");
    if (p.state !== "draft" && p.state !== "approved" && a.accountIds.some((id) => !on(id))) throw oops("no", "This has already had its turn. Make a new post for the other accounts.");
    for (const t of ts) if (t.state !== "done" && !a.accountIds.includes(t.accountId)) { c.dropJob("post.step", t.id); if (t.step) { c.t.targets.patch(t.id, { state: "cancelled", changedAt: c.now }); clearAway(c, t); } else c.t.targets.remove(t.id); }
    // "Post it again" was not about an account that only comes now. In a post from before that was written down, it is written down first.
    if (p.repeatOk && !p.again && p.state !== "draft") c.t.posts.patch(p.id, { again: askedAbout(c, p) });
    for (const id of a.accountIds) if (!on(id)) addTarget(c, p, v, { accountId: id, words: a.words?.[id] });
    changed(c, p.id, "the accounts changed"); return view(c, p.id);
  }),
  /** Only the words and settings you give are changed. An empty text clears one. `reset` puts the usual words back, `options: null` the usual settings. */
  "post.words": action(z.object({ targetId: zId, words: zWords.optional(), options: zOptions.nullable().optional(), reset: z.boolean().optional(), /** `print` of the post as it was shown, when a yes follows right after. */ seen: z.string().max(40).optional() }).strict(), {}, (c, a) => {
    const t = c.t.targets.get(a.targetId); if (!t) throw oops("gone", "That account isn't on this post any more."); if (t.state === "done") throw oops("no", "That one has already gone out."); if (busyNow(t)) throw oops("no", "That one is going out right now, so it can't be changed.");
    const p = post(c, t.postId); if (p.state === "cancelled" || t.state === "cancelled") throw oops("no", "This post was cancelled. Make a new one."); if (p.state === "sending" && !maySayYes(c)) throw oops("no", "This post is already under way. Ask someone who can approve to change it.");
    if (a.seen && a.seen !== markOf(printNow(c, p))) throw oops("clash", "This changed while you were looking at it. Read it again, then try again.");
    const v = c.t.videos.get(p.videoId)!, acc = c.t.accounts.get(t.accountId)!, set = () => {
      const cant = cantSet(acc, p.kind, a.options); if (cant) throw oops("bad", cant); if (a.reset) saveOwn(c, v.id, acc.id, null, ownWords(c, v.id).get(acc.id)?.options ?? null);
      c.t.targets.patch(t.id, { ...(a.reset ? { words: firstWords(v, acc), edited: false } : a.words ? { words: clean({ ...t.words, ...a.words }), edited: true } : {}), ...(a.options !== undefined ? { options: optionsFor(p, acc, a.options && { ...t.options, ...a.options }) } : {}), changedAt: c.now }); lookAgain(c, t);
    };
    if (p.state === "draft" || p.state === "approved") { set(); changed(c, p.id, `the words for ${acc.name} changed`); }
    else { if (maySayYes(c)) keepYes(c, p.id, set); else set(); if (p.state === "sending") schedule(c, p); changed(c, p.id, ""); }
    return view(c, p.id);
  }),
  "post.move": action(z.object({ id: zId, ...zWhen }).strict(), {}, (c, a) => {
    const p = post(c, a.id); notSent(c, p); const at = notPast(c, whenOf(c, a)), ts = targetsOf(c, p.id), v = c.t.videos.get(p.videoId)!; if (at === undefined) throw oops("bad", "Say when.");
    if (p.state !== "draft" && (p.at ?? 0) <= c.now && ts.some((t) => t.state === "done")) throw oops("no", "Part of this has already gone out, so its time can't change.");
    // Nothing went out: it starts again at the new time.
    const stood = p.state === "draft" || yesStands(c, p); if (p.state === "failed" || p.state === "sending") { for (const t of ts) if (t.state === "failed" || t.state === "hand") freshStart(c, t); c.t.posts.patch(p.id, { state: "approved" }); }
    for (const t of ts) lookAgain(c, t);
    c.db.run("UPDATE posts SET at=? WHERE id=?", at, p.id);
    c.event("post_moved", { videoId: v.id, postId: p.id, text: `${label(v)} to ${at ? midWhen(at, c.tz, c.now) : "no time yet"}` });
    if (at != null) c.job("post.missed", p.id, at + 60_000); else c.dropJob("post.missed", p.id);
    if (stood) changed(c, p.id, "the time changed"); else sendBack(c, c.t.posts.patch(p.id, { changedAt: c.now }), "it was changed after the yes"); return view(c, p.id);
  }),
  "post.version": action(z.object({ id: zId, versionId: zId }).strict(), {}, (c, a) => {
    const p = post(c, a.id); notSent(c, p); const r = c.t.versions.get(a.versionId); if (!r || r.videoId !== p.videoId) throw oops("bad", "That version belongs to another video.");
    if (targetsOf(c, p.id).some((t) => t.state === "done")) throw oops("no", "Part of this has already gone out with another version. Make a new post.");
    // Changing a post that has its yes is a yes to that version. One that still waits for a yes only gets another version.
    if (p.state === "approved" && maySayYes(c)) approveVersion(c, r, howNow(c)); c.t.posts.patch(p.id, { versionId: r.id, pinned: r.id !== usualVersion(c.t.videos.get(p.videoId)!) }); for (const t of targetsOf(c, p.id)) lookAgain(c, t);
    changed(c, p.id, `it now uses version ${r.n}`); return view(c, p.id);
  }),
  "post.note": action(z.object({ id: zId, note: zMaybe(500) }).strict(), {}, (c, a) => { post(c, a.id); c.db.run("UPDATE posts SET note=? WHERE id=?", a.note, a.id); c.touch("posts"); return { ok: true }; }),

  /**
   * The yes. Only a person who may approve, or a chat that person allowed to pass their yes on. A time given here is part of the same yes.
   * A chat also gives the person's own words (`said`), whose they are (`from`, when it works for everybody), and `version` when a newer one is there and this one is still meant.
   */
  "post.approve": action(z.object({ id: zId, /** `print` of the post as it was shown. */ seen: z.string().max(40).optional(), repeatOk: z.boolean().optional(), said: z.string().max(500).optional(), from: z.string().max(60).optional(), version: z.number().int().min(1).max(999).optional(), ...zWhen }).strict(), { may: "approve" }, (c, a) => view(c, approve(c, post(c, a.id), a).id)),
  "post.cancel": action(z.object({ id: zId }).strict(), {}, (c, a) => {
    const p = post(c, a.id), ts = targetsOf(c, p.id), v = c.t.videos.get(p.videoId)!; if (p.state === "done") throw oops("no", "This has already gone out."); if (ts.some(busyNow)) throw oops("no", "This is going out right now, so it can't be stopped.");
    for (const t of ts) if (t.state !== "done" && t.state !== "cancelled") {
      c.t.targets.patch(t.id, { state: "cancelled", changedAt: c.now }); c.dropJob("post.step", t.id); clearAway(c, t);
      // The words somebody typed for this account are kept with the video, for next time.
      if (t.edited) { const acc = c.t.accounts.get(t.accountId)!; saveOwn(c, v.id, acc.id, onlyDifferent(t.words, firstWords(v, acc)), onlyDifferent(t.options ?? {}, optionsFor(p, acc, null))); }
    }
    c.t.posts.patch(p.id, { state: ts.some((t) => t.state === "done") ? "done" : "cancelled", changedAt: c.now }); c.dropJob("post.missed", p.id); unplan(c, v.id);
    c.event("post_cancelled", { videoId: v.id, postId: p.id, text: label(v) }); c.touch("posts", "videos"); return { ok: true };
  }),
  /** Try a failed account again, or every failed one in the post (`all`). The old yes still counts if nothing changed. Later than 3 hours, at another time, or with other words it takes a new one. */
  "post.retry": action(z.object({ targetId: zId, all: z.boolean().optional(), seen: z.string().max(40).optional(), ...zWhen }).strict(), {}, (c, a) => {
    const t = c.t.targets.get(a.targetId); if (!t) throw oops("gone", "That is gone."); if (t.state !== "failed") throw oops("bad", "That one hasn't failed.");
    const p = post(c, t.postId); stillThere(c.t.videos.get(p.videoId)!); const ts = targetsOf(c, p.id).filter((x) => x.state === "failed" && (a.all || x.id === t.id)), at = notPast(c, whenOf(c, a)), late = p.at != null && c.now > p.at + TOO_LATE; notTwice(c, p, ts);
    if (at == null && !late && yesStands(c, p)) { for (const x of ts) { freshStart(c, x); c.job("post.step", x.id); } settle(c, p.id); return view(c, p.id); }
    if (!maySayYes(c)) throw oops("no", at != null ? "A new time needs a new yes. Ask someone who can approve." : late ? "It is more than 3 hours late, so it needs a new time and a new yes." : "Something changed since the yes, so this needs a new yes.");
    if (!yesStands(c, p) && a.seen !== markOf(printNow(c, p))) throw oops("clash", "This was changed after the yes. Read it again before it goes out.");
    return view(c, sayYes(c, goAgain(c, p, ts, at ?? (late ? c.now : p.at!)), howNow(c)).id);
  }),
  "post.handDone": action(z.object({ targetId: zId, link: zUrl.optional(), at: zMoment.optional() }).strict(), {}, (c, a) => {
    const t = c.t.targets.get(a.targetId); if (!t) throw oops("gone", "That is gone.");
    const acc = c.t.accounts.get(t.accountId)!, p = post(c, t.postId); if (t.state === "done") { const row = a.link ? c.t.published.first("targetId=?", t.id) : null; if (row) giveLink(c, row, a.link!); return view(c, p.id); }
    if (t.state !== "hand" && t.state !== "failed" && acc.how !== "hand") throw oops("no", `${acc.name} posts itself. Take it out of this post if you posted it by hand.`);
    if (busyNow(t)) throw oops("no", "That one is going out right now."); if (t.state === "cancelled" || p.state === "cancelled") throw oops("no", "That one was taken out of this post."); if (a.at && a.at > c.now + 60_000) throw oops("bad", "That time hasn't happened yet.");
    if (p.state === "draft") { if (!maySayYes(c)) throw oops("no", "This post hasn't been approved yet."); if (targetsOf(c, p.id).some((x) => x.id !== t.id && x.state !== "done" && x.state !== "cancelled")) throw oops("no", "Other accounts are still waiting in this post. Say yes to it first, or take them out."); if (p.at == null) c.t.posts.patch(p.id, { at: a.at ?? c.now }); stamp(c, post(c, p.id), howNow(c)); approveVersion(c, c.t.versions.get(p.versionId)!, "on the site"); }
    // They may have published the hub's own half-made upload there themselves, so that one is left alone when it is live.
    clearAway(c, t, true); targetDone(c, t, { externalId: a.link ? idFromLink(a.link) : null, link: a.link ?? null, at: a.at ?? c.now, source: "hand" }); return view(c, p.id);
  }),
  /** Leaves one account out. The yes for the others stays: they are still exactly what was approved. */
  "post.handSkip": action(z.object({ targetId: zId }).strict(), {}, (c, a) => {
    const t = c.t.targets.get(a.targetId); if (!t || t.state === "done" || t.state === "cancelled") throw oops("bad", "There is nothing to skip."); if (busyNow(t)) throw oops("no", "That one is going out right now.");
    keepYes(c, t.postId, () => c.t.targets.patch(t.id, { state: "cancelled", changedAt: c.now })); c.dropJob("post.step", t.id); clearAway(c, t); settle(c, t.postId); c.touch("posts", "videos"); return view(c, t.postId);
  }),
  /** A post somebody made without the hub, so "nothing posted today" stays true and the numbers have somewhere to go. */
  "post.log": action(z.object({ accountId: zId, link: zUrl.optional(), title: zText(300).optional(), kind: zKind.optional(), at: zMoment.optional(), videoId: zId.optional(), /** It really went up there a second time. */ again: z.boolean().optional() }).strict(), {}, (c, a) => {
    const acc = c.t.accounts.get(a.accountId); if (!acc) throw oops("gone", "That account is gone."); const v = a.videoId ? findVideo(c, a.videoId) : null;
    if (!v && !a.title) throw oops("bad", "Say which video it was, or give it a title."); if (a.link) rightSite(acc, a.link);
    const ext = a.link ? idFromLink(a.link) : null; if (a.at && a.at > c.now + 60_000) throw oops("bad", "That time hasn't happened yet.");
    // The hub may have found it on the account already. Then all it needs is the video.
    const was = ext ? c.t.published.first("accountId=? AND externalId=?", acc.id, ext) : a.link ? c.t.published.first("accountId=? AND link=?", acc.id, a.link) : null;
    if (was && (!v || (was.videoId && was.videoId !== v.id))) throw oops("clash", `That post is already in the hub, as "${was.title}".`);
    if (was && v) { if (!was.videoId) { c.t.published.patch(was.id, { videoId: v.id }); wentWithout(c, v.id, acc.id); pushStage(c, v, "posted"); c.touch("results", "posts", "videos"); } return c.t.published.get(was.id)!; }
    // One video on one account is one post, until somebody says it really went up a second time. Without a video, the same title within a day and a half is the same post.
    if (!a.again) {
      const at = a.at ?? c.now, up = v ? c.t.published.where("videoId=? AND accountId=? AND goneAt IS NULL ORDER BY at DESC", v.id, acc.id) : c.t.published.where("accountId=? AND at>? AND at<? AND videoId IS NULL AND goneAt IS NULL ORDER BY at DESC", acc.id, at - SAME, at + SAME).filter((p) => p.title.trim().toLowerCase() === a.title!.trim().toLowerCase());
      const bare = a.link ? up.find((p) => !p.link && !p.externalId && Math.abs(p.at - at) < SAME) : undefined; if (bare) return giveLink(c, bare, a.link!);
      if (up[0]) throw oops("clash", `${v ? label(v) : `"${up[0].title}"`} is on ${acc.name} already, since ${midWhen(up[0].at, c.tz, c.now)}. Write it down again only if it went up there a second time.`);
    }
    const row = c.t.published.insert({ id: newId("p"), accountId: acc.id, videoId: v?.id ?? null, versionId: v?.approvedVersionId ?? null, targetId: null, source: "hand", externalId: ext, link: a.link ?? null, kind: a.kind ?? v?.kind ?? "short", title: a.title ?? v!.title, caption: null, thumb: null, seconds: null, at: a.at ?? c.now, ...NO_NUMBERS, ...NO_AGES, numbersAt: null, hitAt: null, goneAt: null, by: c.who.personId });
    wentWithout(c, v?.id, acc.id); if (v) pushStage(c, v, "posted"); c.event("hand_done", { videoId: v?.id, accountId: acc.id, text: `${row.title} on ${acc.name}`, data: { link: row.link } }); c.touch("results", "posts", "videos"); return row;
  }),
  /** The link of a post that was logged without it. */
  "published.link": action(z.object({ id: zId, link: zUrl }).strict(), {}, (c, a) => { const p = c.t.published.get(a.id); if (!p) throw oops("gone", "That post is gone."); if (p.source !== "hand" && p.link && p.link !== a.link) throw oops("no", "The hub knows the link of that one already."); return giveLink(c, p, a.link); }),
  /** Numbers typed in for a by-hand account. */
  "published.numbers": action(z.object({ id: zId, views: zCount, likes: zCount, comments: zCount, shares: zCount, saves: zCount, reach: zCount, follows: zCount, at: zMoment.optional() }).strict(), {}, (c, a) => { const { id, at, ...n } = a, r = typedNumbers(c, id, n, at); c.touch("results"); return r; }),
  /** Joins a post the hub found on an account to the video it is. */
  "published.match": action(z.object({ id: zId, videoId: zId.nullable(), kind: zKind.optional(), /** The same video on other accounts. */ also: z.array(zId).max(60).optional(), /** It has no video here, and nobody needs to ask again. */ alone: z.boolean().optional() }).strict(), {}, (c, a) => {
    if (!c.t.published.get(a.id)) throw oops("gone", "That post is gone."); const v = a.videoId ? findVideo(c, a.videoId) : null, before = new Set<string>(); for (const id of [a.id, ...(a.also ?? [])]) { const x = c.t.published.get(id)?.videoId; if (x && x !== v?.id) before.add(x); }
    for (const id of [a.id, ...(a.also ?? [])]) { c.db.run("UPDATE published SET videoId=?, alone=? WHERE id=?", v?.id ?? null, !v && a.alone ? 1 : null, id); if (a.kind) c.t.published.patch(id, { kind: a.kind }); wentWithout(c, v?.id, c.t.published.get(id)?.accountId ?? ""); if (v) { const r = c.t.published.get(id); if (r) sameAsLogged(c, r); } }
    if (v) pushStage(c, v, "posted"); for (const id of before) unpost(c, id); c.touch("results", "posts", "videos"); return c.t.published.get(a.id)!;
  }),
  /**
   * Takes out a record somebody typed in by mistake. What a platform showed us itself, and what belongs to a post made here, stays: that really went out. The history keeps what
   * the record said, so it can be typed in again.
   */
  "published.remove": action(z.object({ id: zId }).strict(), {}, (c, a) => {
    const r = c.t.published.get(a.id); if (!r) throw oops("gone", "That is already gone."); const acc = c.t.accounts.get(r.accountId)!; if (r.targetId || r.source === "hub") throw oops("no", "That one belongs to a post made in the hub, so it can't be taken out.");
    if (r.source !== "hand") throw oops("no", `The hub saw that post on ${acc.name} itself, so it can't be taken out.${r.videoId ? " If it belongs to another video, tie it to that one." : ""}`);
    c.t.published.remove(r.id); for (const t of ["snaps", "details", "comments"]) c.db.run(`DELETE FROM ${t} WHERE publishedId=?`, r.id); if (r.videoId) unpost(c, r.videoId);
    c.event("hand_undone", { videoId: r.videoId, accountId: acc.id, text: `${r.title} on ${acc.name}`, data: { link: r.link, at: r.at, views: r.views } }); c.touch("results", "posts", "videos"); return { ok: true };
  }),

  "posts.list": query(["posts", "accounts", "videos"], z.object({ from: zMoment.optional(), to: zMoment.optional(), states: z.array(z.enum(Object.keys(POST_STATE_NAMES) as [T.Post["state"], ...T.Post["state"][]])).optional(), videoId: zId.optional(), limit: z.number().int().min(1).max(500).optional() }).strict(), (c, a) => {
    const w: string[] = [], v: (string | number)[] = []; const st = a.states ?? ["draft", "approved", "sending", "done", "part", "failed"];
    w.push(`state IN (${st.map(() => "?").join(",")})`); v.push(...st);
    if (a.from) { w.push("(at IS NULL OR at>=?)"); v.push(a.from); } if (a.to) { w.push("(at IS NULL OR at<?)"); v.push(a.to); } if (a.videoId) { w.push("videoId=?"); v.push(a.videoId); }
    return postViews(c, c.t.posts.where(`${w.join(" AND ")} ORDER BY coalesce(at, madeAt) LIMIT ${a.limit ?? 300}`, ...v));
  }),
  /** One post, by its own id or by the id of one of its accounts (what a phone message links to). */
  "post.get": query(["posts", "accounts", "videos", "files"], z.object({ id: zId }).strict(), (c, a) => view(c, c.t.targets.get(a.id)?.postId ?? a.id)),
  /** Back to a picture from the video itself. */
  "cover.clear": action(z.object({ videoId: zId }).strict(), {}, (c, a) => { const v = findVideo(c, a.videoId); if (v.coverId) { c.t.videos.patch(v.id, { coverId: null, changedAt: c.now }); coverChanged(c, v.id, c.who); c.touch("videos"); } return { ok: true }; }),

  /** What needs a person, and what is about to happen. */
  today: query(["posts", "videos", "notes", "accounts", "asks", "results", "numbers"], z.object({}).strict(), (c) => {
    const start = c.moment(c.today, "00:00"), end = start + 86_400_000 + 7_200_000, inDay = (ms: number | null) => ms != null && c.day(ms) === c.today;
    // Posts of a video that was put away wait for nobody. The cards know which those are.
    const pick = allCards(c), away = new Set(pick.all.filter((v) => v.archivedAt).map((v) => v.id)), wait = c.t.posts.where("state='draft'").filter((p) => !away.has(p.videoId)).sort((x, y) => (x.at ?? 9e15) - (y.at ?? 9e15)), drafts = postViews(c, wait.slice(0, 60)), live = postViews(c, c.t.posts.where("state IN ('approved','sending') ORDER BY at LIMIT 80")), bad = postViews(c, c.t.posts.where(`state IN ('failed','part') AND changedAt>? AND ${SHOWN} ORDER BY changedAt DESC LIMIT 20`, c.now - 7 * 86_400_000));
    const out = c.t.published.where("at>=? AND at<? AND goneAt IS NULL ORDER BY at", start, end).filter((p) => inDay(p.at));
    const pract = new Set(c.t.accounts.where("platform='practice'").map((a) => a.id)), nothingToday = !out.some((p) => !pract.has(p.accountId)) && !live.some((p) => inDay(p.at) && p.targets.some((t) => t.account.platform !== "practice"));
    const timed = new Set(wait.flatMap((p) => (p.at != null ? [p.videoId] : [])));
    return {
      needYes: drafts, failed: [...bad, ...live].filter((p) => p.targets.some((t) => t.state === "failed")), byHand: live.filter((p) => p.targets.some((t) => t.state === "hand")),
      takeOff: toTakeOff(c),
      /** Its time has come, and it isn't out everywhere: it is being sent, or the hub is trying again. */ sending: live.filter((p) => p.at != null && p.at <= c.now && p.targets.some((t) => !["done", "failed", "hand", "cancelled"].includes(t.state))),
      next: live.filter((p) => p.at != null && p.at > c.now).slice(0, 20),
      // Also one that is booked or out already and then got another version: nobody would look at that one otherwise, and the old one goes out.
      toReview: pick((v) => onEdits(v) === "look", 40).sort(dueFirst), /** Cuts with notes that ask for a change. */ toFix: pick.all.filter((v) => onEdits(v) === "fix").length,
      /** Finished, with their film here, and nobody has made a post of them yet. */ ready: pick.all.filter(onShelf).length,
      outToday: out.filter((p) => !pract.has(p.accountId)).length, nothingToday, /** What was meant for today while nothing is booked: nobody would hear otherwise that it is not going out. */
      planned: nothingToday ? pick((v) => !v.archivedAt && v.planDate === c.today && v.stage !== "posted" && !timed.has(v.id)).sort(dueFirst).slice(0, 20) : [],
      /** 0.72 once 72% of the day's free allowance is gone. Null while there is plenty. */ allowance: spent(c),
      waitingForClaude: c.count("SELECT count(*) n FROM asks WHERE state IN ('waiting','taken')"), lost: c.t.accounts.where("state='lost' AND archivedAt IS NULL").map((a) => ({ id: a.id, name: a.name, note: a.stateNote })),
    };
  }),
};

/** What is due first stands first, and what is out already comes last. */
const dueFirst = (a: T.Video, b: T.Video) => Number(a.stage === "posted") - Number(b.stage === "posted") || (a.planDate ?? "9999").localeCompare(b.planDate ?? "9999") || (a.planTime ?? "99").localeCompare(b.planTime ?? "99") || b.changedAt - a.changedAt || a.num - b.num;

/** Used by the clock: a draft whose time came and went. */
export function postMissed(c: Ctx, id: string) { const p = c.t.posts.get(id); if (!p || p.state !== "draft" || p.at == null || p.at > c.now) return; const v = c.t.videos.get(p.videoId)!; if (v.archivedAt) return; c.event("post_missed", { videoId: v.id, postId: p.id, text: `${label(v)}: nobody said yes in time` }); c.touch("posts"); }
export { HUB };
