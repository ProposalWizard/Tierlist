/**
 * Sends posts, one account at a time and one step at a time. Three jobs, and never two at once for the same account's go:
 *   post.step  the next step. The recorded yes is checked before every one, and again at the gate (`save`) before anything goes live.
 *   post.hold  the yes is gone: a timer already set on the platform comes off, before its time.
 *   post.tidy  nobody wants it any more: what was half made is cleared off the platform.
 * What an earlier step wrote down is never thrown away while it may be live: then only looking is allowed, never sending.
 */
import { clearAway, postMissed, sendBack, settle, targetByHand, targetDone, targetFailed, yesStands } from "../core/posts";
import { newId, type Ctx } from "../core/kit";
import { outThere } from "../core/views";
import { label } from "../core/videos";
import { PLATFORM, type TargetState } from "../../shared/lists";
import { TOO_LATE } from "../../shared/post";
import { clockOf } from "../../shared/time";
import { sentText } from "../../shared/words";
import { hashed } from "../lib/secret";
import type * as T from "../../shared/types";
import type { After, Engine, Handler, Job } from "./engine";
import { LATE_WORDS, Lost, Plain, Stopped, type Adapter, type Going, type Next, type Step } from "./platform";
import { adapterFor } from "./platforms";

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** Waits between tries: longer while there is still time, short once people are looking at the clock. */
const EARLY = [20 * SEC, MIN, 2 * MIN, 5 * MIN, 10 * MIN, 20 * MIN], DUE = [20 * SEC, 40 * SEC, MIN, 2 * MIN, 5 * MIN];
/** After its time it is tried for this long. Something that may be live is looked for much longer: that can't do any harm. But after an hour of not knowing people hear it, and after a day without an answer one of them looks. A platform that does answer, and says it is still working on it, gets two days: its own file may know a better end, so this one only comes after that. */
const KEEP_TRYING = HOUR, SAY_SO = HOUR, KEEP_LOOKING = DAY, STILL_AT_IT = 2 * DAY + HOUR;
const AGAIN = " The hub will try again.", OVER: ReadonlySet<TargetState> = new Set<TargetState>(["done", "cancelled", "failed", "hand"]);
const busy = (t: T.Target) => t.state === "sending" || t.state === "checking", same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const nth = (l: number[], n: number) => l[Math.min(n, l.length - 1)]!, bare = (why: string) => (why.endsWith(AGAIN) ? why.slice(0, -AGAIN.length) : why);
/** Since the yes somebody put it there without this post: with their phone, or straight on the platform. Nobody was asked whether it may go there once more, so it stays at one. */
const already = (c: Ctx, p: T.Post, t: T.Target, a: T.Account) => { const was = outThere(c, p, t, a.name); return was && `${was} It was not sent again.`; };
/** The file that made a step keeps looking after it, also when the account has been switched to "by hand" since. */
const adapterOf = (a: T.Account): Adapter | null => adapterFor(a.how === "hand" ? { platform: a.platform, how: PLATFORM[a.platform].how } : a);
const loginOf = (e: Engine, a: T.Account) => (a.how === "practice" || a.platform === "practice" ? {} : a.archivedAt ? null : e.login(a));
/** A step, a timer coming off and a clean-up all touch the same upload, so they take turns. */
async function alone(e: Engine, id: string, fn: () => Promise<After>): Promise<After> { if (e.busy.has(id)) return { again: e.now + 3 * SEC }; e.busy.add(id); try { return await fn(); } finally { e.busy.delete(id); } }

/* ------------------------------------------------------------ the next step */
/** Kept with the job while nobody knows whether it is out: since when, and whether people have heard so. A new yes or trying again starts with a clean one. */
interface Unsure { since: number; told?: boolean }
export const postStep: Handler = (e, j) => alone(e, j.key, () => step(e, j.key, (j.data?.since ? j.data : null) as Unsure | null));
async function step(e: Engine, id: string, kept: Unsure | null): Promise<After> {
  const t = e.t.targets.get(id); if (!t || OVER.has(t.state)) return; const p = e.t.posts.get(t.postId), a = e.t.accounts.get(t.accountId); if (!p || !a) return;
  const ad = adapterOf(a), live = (s: Step | null) => !!s && !!ad?.maybeLive?.(s), goes = (s: Step | null) => (s ? (ad?.goesAt?.(s) ?? null) : null), timer = goes(t.step);
  const leave = (c: Ctx, s: Step) => c.job("post.tidy", `${t.id}/${newId("")}`, c.now, { step: s, accountId: a.id, postId: p.id });
  // It may be out already, whether anyone knows or not. Then looking is all that helps, whatever else is wrong.
  const out = busy(t) || live(t.step) || (timer != null && timer <= e.now), at = p.at ?? e.now;
  if (!out) {
    if (p.state === "draft" || p.state === "cancelled" || p.at == null) return;
    if (!e.within((c) => yesStands(c, p))) { e.within((c) => sendBack(c, p, "something changed after the yes")); return; }
    const why = t.step ? null : e.within((c) => already(c, p, t, a)); if (why) return stopHere(e, t.id, why);
    // Posted by a person from now on: what the hub had put there already is cleared away, so it can't go out next to theirs.
    if (a.how === "hand") { if (t.step) e.within((c) => { leave(c, t.step!); c.db.run("UPDATE targets SET step=NULL WHERE id=?", t.id); }); if (e.now < at) return { again: at }; e.within((c) => targetByHand(c, t)); return; }
    if (e.now > at + TOO_LATE) return stopHere(e, t.id, LATE_WORDS);
  }
  if (!ad) return stopHere(e, t.id, "This account can't post by itself. Post it by hand.");
  const v = e.t.videos.get(p.videoId)!, ver = e.t.versions.get(p.versionId)!, files = ver.files.map((f) => e.t.files.get(f)).filter((f): f is T.FileRow => f?.state === "ready"); if (!t.step && files.length !== ver.files.length) return stopHere(e, t.id, "The video file is missing. Upload it again.");

  let seen = t.step;
  const g: Going = {
    e, post: p, target: t, account: a, video: v, version: ver, files, text: sentText(a.platform, p.kind, t.words), options: t.options ?? {}, login: {}, step: t.step ?? {}, at, now: e.now, late: e.now > at + TOO_LATE, yes: p.at != null && e.within((c) => yesStands(c, p)),
    leave(s) {
      const no = e.within((c) => {
        const x = c.t.targets.get(t.id); leave(c, s); if (!x || !same(x.step, seen) || OVER.has(x.state)) return new Stopped();
        c.t.targets.patch(x.id, { state: "preparing", changedAt: c.now }); c.db.run("UPDATE targets SET step=NULL WHERE id=?", x.id); seen = null; if (x.state !== "preparing") settle(c, x.postId); return null;
      });
      if (no) throw no; g.step = {};
    },
    save(next, state) {
      const no = e.within((c): Error | null => {
        const x = c.t.targets.get(t.id), q = x && c.t.posts.get(x.postId), asks = state === "sending" || (live(next) && !live(seen)), sets = goes(next) !== goes(seen) && goes(next) != null;
        // What was about to be asked for is not asked for after all, so it isn't written down either.
        const known = asks || goes(next) !== goes(seen) ? seen : next;
        if (!x || !q || !same(x.step, seen)) { if (known) leave(c, known); return new Stopped(); }
        if (OVER.has(x.state)) { if (known) { c.t.targets.patch(x.id, { step: known }); if (x.state === "cancelled") clearAway(c, { ...x, step: known }); } return new Stopped(); }
        const mine = q.approvedPrint === p.approvedPrint && yesStands(c, q);
        // Looking for something that may be live goes on without a yes. Everything else stops here, also asking for the same thing once more, and starts again with what is true now.
        if (!mine && (asks || sets || !(live(seen) && live(next)))) { if (known) c.t.targets.patch(x.id, { step: known, ...(busy(x) && !live(known) ? { state: "preparing" as const } : {}), changedAt: c.now }); settle(c, q.id); return new Stopped(); }
        if (asks && c.now < q.at!) return new Error(`${a.platform} asked to go live before its time`); if (sets && goes(next) !== q.at) return new Error(`${a.platform} set a timer for another time than was approved`);
        if ((asks || sets) && c.now > q.at! + TOO_LATE) return new Plain(LATE_WORDS); const why = asks || sets ? already(c, q, x, a) : null; if (why) return new Plain(why);
        const to = state ?? (asks ? "sending" : x.state === "waiting" || (busy(x) && live(seen) && !live(next)) ? "preparing" : x.state); c.t.targets.patch(x.id, { step: next, state: to, changedAt: c.now }); seen = next; if (to !== x.state) { settle(c, q.id); c.touch("posts"); } return null;
      });
      if (no) throw no; g.step = next;
    },
  };
  let n: Next | null; const login = loginOf(e, a);
  if (!login) n = { fail: `${a.name} isn't connected. Connect it on Accounts.`, lost: true }; else { g.login = login; try { n = await ad.advance(g); } catch (x) { n = x instanceof Stopped ? null : fromError(x, a); } }

  const x = e.t.targets.get(t.id), q = x && e.t.posts.get(x.postId), now = e.now; if (!x || !q || x.state === "done") return;
  // It went live while somebody took it out: that is for the clean-up to see.
  if (x.state === "cancelled") { if (n && "done" in n) e.within((c) => clearAway(c, { ...x, step: x.step ?? seen })); return; }
  if (n && "done" in n) return finished(e, x.id, n.done);
  if (OVER.has(x.state)) return;
  // Stopped at the gate: start again with what is true now. When nothing at all has changed, not every second.
  if (!n || !same(x.step, seen)) return { again: now + (same(x.step, t.step) && x.state === t.state && q.approvedPrint === p.approvedPrint ? 30 * SEC : SEC) };
  const still = live(x.step), mine = goes(x.step), held = still || busy(x) || mine != null, moved = !same(x.step, t.step), tries = moved ? 0 : x.tries;
  // Looked first, because it may be this very upload that somebody made public there.
  const why = still || busy(x) ? null : e.within((c) => already(c, q, x, a)); if (why) return stopHere(e, x.id, why);
  // Nobody knows whether it is out: it was asked for, or the platform's own timer has run out. Unless the platform file has just looked, and says it isn't.
  const ran = mine != null && mine <= now, unsure = "wait" in n && n.state && n.state !== "sending" && n.state !== "checking" ? null : still || busy(x) || ("wait" in n && !!n.state) || ran ? { since: kept?.since ?? (ran ? mine : now), told: kept?.told } : null;
  const end = unsure ? unsure.since + ("wait" in n ? STILL_AT_IT : KEEP_LOOKING) : Infinity, over = now >= end;
  const wait = (again: number, said: string | null, more: { state?: TargetState; tries?: number } = {}): After => {
    // Once the yes is gone, all that is left is to find out how it ended. Its card says so, and the hub asks before the video goes there again (maybeThere in ../core/views.ts).
    const note = unsure && !e.within((c) => yesStands(c, q)) ? `${said ?? "The hub can't tell yet whether it went out."} Look on ${a.name} before you post it again.` : said;
    if (unsure && !unsure.told && now >= unsure.since + SAY_SO) { unsure.told = true; e.within((c) => c.event("post_unsure", { videoId: v.id, postId: q.id, accountId: a.id, text: `${label(v)} on ${a.name}: the hub can't tell yet whether it went out. Look on ${a.name} before you post it again.`, data: { link: ad.where?.(x.step ?? {}) ?? a.url ?? null } })); }
    // However long the platform wants to be left alone: the moment to tell people, and the end, are not slept through.
    for (const x of unsure ? [unsure.told ? Infinity : unsure.since + SAY_SO, end] : mine != null ? [mine + SAY_SO] : []) if (x > now) again = Math.min(again, x);
    const state = more.state ?? x.state; if (state !== x.state || note !== x.error || (more.tries ?? 0) !== x.tries) e.within((c) => { c.t.targets.patch(x.id, { state, tries: more.tries ?? 0, changedAt: c.now }); c.db.run("UPDATE targets SET error=? WHERE id=?", note, x.id); if (state !== x.state) settle(c, x.postId); c.touch("posts"); });
    return { again: Math.max(now + SEC, again), data: unsure && { ...unsure } };
  };
  // Words or a time that were changed while we were busy: this step was about the old ones, so look again right away.
  const changed = q.approvedPrint !== p.approvedPrint || q.at !== p.at;
  // The platform has a time for something that nobody's yes covers (any more), and this step did not put that right: what keeps at it, and warns people, takes the time off. It gives up a day after that time.
  if (mine != null && now < mine + DAY && (!g.yes || ("wait" in n ? n.hold : mine !== q.at || ad.old?.(g)))) loosen(e, x);
  if ("wait" in n) { if (over) return stopHere(e, x.id, `${PLATFORM[a.platform].name} has not said for two whole days whether it went out. Look on ${a.name} before you try again.`); const again = wait(n.wait, n.note ?? null, { state: n.state }); return changed ? { ...again, again: now + SEC } : again; }
  if (changed && !held) return { again: now + SEC };
  const there = `${PLATFORM[a.platform].name} has it already, so it may still go out by itself.`, look = still || busy(x) ? ` It may have gone out anyway, so look on ${a.name} before you try again.` : "";
  if (n.lost) {
    e.do("account.lost", { id: a.id, why: n.fail }); if (held && !over) return wait(now + 10 * MIN, `${n.fail} ${there}`, { tries }); if (!held && now < at) return wait(Math.min(now + 10 * MIN, at), n.fail, { tries });
    return stopHere(e, x.id, n.fail + look);
  }
  if (n.retry) {
    // One more go exactly at its time, whatever the rhythm says.
    const beat = now + (now < at ? nth(EARLY, tries) : nth(DUE, tries)), next = Math.max(n.again ?? 0, now < at ? Math.min(beat, at) : beat);
    if (held ? !over : next <= at + KEEP_TRYING || (n.again == null && tries < 4)) return wait(next, bare(n.fail) + AGAIN, { tries: tries + 1 }); return stopHere(e, x.id, bare(n.fail) + look);
  }
  return stopHere(e, x.id, n.fail + (still ? look : ""));
}
/** Unless something is at it already: that one knows what it has told people. `wrong` says which step it is about, for when there is a yes for this very time. */
const loosen = (e: Engine, t: T.Target) => e.within((c) => { if (!c.count("SELECT count(*) n FROM jobs WHERE kind='post.hold' AND key=?", t.id)) c.job("post.hold", t.id, c.now, { since: c.now, wrong: printOf(t.step) }); });
const printOf = (s: Step | null) => hashed(JSON.stringify(s)).slice(0, 16);
const stopHere = (e: Engine, id: string, why: string): After => { e.within((c) => { const t = c.t.targets.get(id); if (t && !OVER.has(t.state)) targetFailed(c, t, why); }); };
/** It is live. The numbers are read for the first time soon after. */
function finished(e: Engine, id: string, d: { externalId: string | null; link: string | null; at?: number; note?: string }): After { e.within((c) => { const t = c.t.targets.get(id); if (!t || t.state === "done") return; targetDone(c, t, { externalId: d.externalId, link: d.link, at: d.at ?? c.now, source: "hub", note: d.note }); c.job("account.sync", t.accountId, c.now + 20 * MIN); }); }
export function fromError(x: unknown, a: Pick<T.Account, "platform">): Next {
  if (x instanceof Lost) return { fail: x.message, lost: true }; if (x instanceof Plain) return { fail: x.message, retry: x.retry, again: x.again };
  console.warn("posting", a.platform, x instanceof Error ? `${x.name}: ${x.message}` : String(x)); return { fail: `${PLATFORM[a.platform].name} didn't answer.${AGAIN}`, retry: true };
}
/** The clock gave up on this one: something of our own is broken. A person hears about it, so a post is never just stuck. */
export function gaveUp(e: Engine, id: string) { const t = e.t.targets.get(id), a = t && e.t.accounts.get(t.accountId); if (t && a) stopHere(e, id, busy(t) ? `Something went wrong in the hub. It may have gone out anyway, so look on ${a.name} before you try again.` : "Something went wrong in the hub, so it was not sent. Try again."); }
export const postMissedJob: Handler = async (e, j) => { e.within((c) => postMissed(c, j.key)); };

/* ------------------------------------------------------------ taking back */
/** Half a minute before a timer runs out is the last good moment to try again. */
const LAST = 30 * SEC, SOON = 15 * MIN;
interface Loose { a: T.Account; p: T.Post | null; step: Step; goes: number | null; where: string | null; /** It was asked for just before it was taken back, so it may be out. */ maybe?: boolean; /** Its time came while it was still wanted. If it is out, that is right. */ fine?: boolean }
/** When to look again at what is only kept an eye on: every half hour before its time, just before it, just after it, and then less and less often. */
const nextLook = (now: number, goes: number) => (now >= goes ? now + Math.min(20 * MIN, Math.max(20 * SEC, (now - goes) / 6)) : now > goes - 2 * LAST ? goes + 5 * SEC : Math.min(now + 30 * MIN, goes - LAST));
/** It must be gone, so everything else goes on. But if it is there after all, it goes out at the time it has. So the hub keeps an eye on it until a day after that. */
const NOT_THERE = (there: string) => `${there} still doesn't show it. Most likely somebody deleted it there. Have a look, to be sure.`;
/** Stands on the post once people have heard the last word about it. When it works after all, it is wrong. */
const NOT_BACK = "The hub could not take this back.", isBack = (c: Ctx, id: string) => { c.db.run("UPDATE targets SET error=NULL WHERE id=? AND error LIKE ?", id, `${NOT_BACK}%`); c.touch("posts"); };
const watch = (c: Ctx, id: string, l: Loose, left: Step) => { if (l.goes != null && c.now < l.goes + DAY) c.job("post.tidy", `${id}/${newId("")}`, nextLook(c.now, l.goes), { step: left, accountId: l.a.id, postId: l.p?.id, quiet: true }); };
const tell = (c: Ctx, l: Loose, text: string, link = l.where) => { const v = l.p && c.t.videos.get(l.p.videoId); c.event("post_failed", { videoId: v?.id, postId: l.p?.id, accountId: l.a.id, text: `${v ? label(v) : "A video"} on ${l.a.name}: ${text}`, data: { link } }); c.touch("posts"); };
/**
 * Keeps at it until the platform has done it. While a timer is running there, that means every few minutes until well past its time, and for an hour at least
 * (the hub may have been off when that time came), and people are told while they can still do it by hand. Without a timer a leftover is private and harms nobody: a few tries, then it stays.
 */
async function insist(e: Engine, j: Job, l: Loose, work: (login: Step, told: boolean) => Promise<After>): Promise<After> {
  const n = Number(j.data?.n ?? 0), /** When they last heard of it. */ told = Number(j.data?.told ?? 0), /** People know, or there is most likely nothing there: they only hear how it ends. */ quiet = !!j.data?.quiet, there = PLATFORM[l.a.platform].name, login = loginOf(e, l.a); let why = `${l.a.name} isn't connected`, lost = !login;
  /** Goes into the job once people were told, so that the site shows it for as long as it is true (`today` in ../core/posts.ts). */ const knows = (at: number) => (at ? { told: at, goes: l.goes, link: l.where, ...(l.fine ? { fine: true } : {}) } : {});
  const words = () => (l.fine ? `it was changed after its time, ${clockOf(l.goes!, e.space.tz)}, and the hub can't tell whether it was out by then (${why}). It may be public now, so look there.` : e.now < l.goes! ? `this should not go out any more, but ${there} still has it set for ${clockOf(l.goes!, e.space.tz)} and the hub can't change that (${why}). The hub keeps trying. To be safe, take the time off on ${there} yourself.` : `this should not have gone out at ${clockOf(l.goes!, e.space.tz)}, but the hub could not take the time off on ${there} (${why}). It may be public now, so look there.`), say = () => e.within((c) => tell(c, l, words()));
  if (login) try {
    // It looks again soon, because the platform doesn't show it. With its time that close, people hear it now.
    const more = await work(login, !!told); if (!more || told || quiet || l.fine || l.goes == null || l.goes - e.now >= SOON) return more; why = `${there} doesn't show it`; say(); return { ...more, data: { ...more.data, ...knows(e.now) } };
  } catch (x) {
    if (x instanceof Lost) { lost = true; e.do("account.lost", { id: l.a.id, why: x.message }); why = "the sign-in has run out"; } else { why = `${there} doesn't answer`; if (!(x instanceof Plain)) console.warn("taking back", l.a.platform, x instanceof Error ? `${x.name}: ${x.message}` : String(x)); }
  }
  const now = e.now, from = Number(j.data?.from ?? now), go = (again: number, said = told): After => ({ again, data: { ...j.data, from, n: n + 1, ...knows(said) } });
  // Nobody can count on it any more. So it is written down as well, and the hub asks before this video goes there again (maybeThere in ../core/views.ts).
  const last = (text: string | null) => e.within((c) => { if (text) tell(c, l, text); const t = c.t.targets.get(j.key); if (t?.step && t.state !== "done") { c.t.targets.patch(t.id, { error: `${NOT_BACK} It may have gone out anyway, so look on ${l.a.name} before you post it again.`, changedAt: c.now }); c.touch("posts"); } });
  if (l.goes == null) { if (n < 5) return go(now + [20 * SEC, 2 * MIN, 10 * MIN, 30 * MIN, 2 * HOUR][n]!); if (l.maybe) last(`the hub could not find out whether it went out before it was taken back (${why}). Look there.`); return; }
  const late = Math.max(l.goes, from); if (quiet) { if (now < late + DAY) return go(nextLook(now, l.goes)); if (told) e.within((c) => c.touch("posts")); return; }
  // The last word, unless they have heard it. After that it goes on for a day without one, so that they also hear it when it works after all.
  if (now > late + HOUR) { last(told < l.goes ? words() : null); return { again: nextLook(now, l.goes), data: { ...j.data, from, ...knows(told || now), quiet: true } }; }
  // Loud when it matters: at once without a login, after three tries, or when time is running out.
  const left = l.goes - now, loud = !told && (lost || n >= 2 || left < SOON), again = now + (lost ? 2 * MIN : Math.min(nth([3 * SEC, 10 * SEC, 30 * SEC, MIN, 2 * MIN, 4 * MIN], n), Math.abs(left) < SOON ? MIN : HOUR));
  if (loud) say();
  // Once just before its time and once just after it, whatever the rhythm: every second counts there.
  return go([l.goes - LAST, l.goes + 5 * SEC].find((x) => now < x && x < again) ?? again, loud ? now : told);
}
export const postHold: Handler = (e, j) => alone(e, j.key, async () => {
  const t = e.t.targets.get(j.key), p = t && e.t.posts.get(t.postId), a = t && e.t.accounts.get(t.accountId), ad = a && adapterOf(a); if (!t?.step || !p || !a || !ad || t.state === "done" || t.state === "cancelled") return;
  // Asked for once, given up on, and then changed or moved without a new yes: it may be out all the same. Looking needs no yes, and without it nobody would ever hear how it ended.
  if (p.state === "draft" && t.state !== "failed" && ad.maybeLive?.(t.step)) e.within((c) => { if (!c.count("SELECT count(*) n FROM jobs WHERE kind='post.step' AND key=?", t.id)) c.job("post.step", t.id); });
  let s = t.step; const goes = ad.hold ? (ad.goesAt?.(s) ?? null) : null; if (goes == null) return;
  const save = (next: Step) => e.within((c) => { const x = c.t.targets.get(t.id); if (x && same(x.step, s)) { c.t.targets.patch(x.id, { step: next }); s = next; if (j.data?.wrong) j.data = { ...j.data, wrong: printOf(s) }; } });
  // There is a yes for exactly this time: then the timer is right, and the next step puts the right words on it. Unless that step just said it can't.
  if (t.state !== "failed" && j.data?.wrong !== printOf(s) && goes === p.at && (p.state === "approved" || p.state === "sending") && e.within((c) => yesStands(c, p))) return;
  const since = j.data?.keepLive ? Number.MAX_SAFE_INTEGER : Number(j.data?.since ?? e.now), l: Loose = { a, p, step: s, goes, where: ad.where?.(s) ?? null, fine: goes <= since }, there = PLATFORM[a.platform].name;
  return insist(e, j, l, async (login, told) => {
    const u = await ad.hold!(e, a, login, s, since, save); if (u.live) { finished(e, t.id, u.live); return; } if (u.again) { save(u.step); return { again: u.again, data: j.data }; }
    e.within((c) => {
      const x = c.t.targets.get(t.id); if (x && same(x.step, s)) { const back = x.state === "ready" || (busy(x) && !ad.maybeLive?.(u.step)); c.t.targets.patch(x.id, { step: u.step, ...(back ? { state: "preparing" as const } : {}), changedAt: c.now }); if (back) settle(c, x.postId); } c.touch("posts"); if (u.left) watch(c, t.id, l, u.left); else isBack(c, t.id);
      // The next step waits for this.
      c.db.run("UPDATE jobs SET runAt=? WHERE id=? AND runAt>? AND busyUntil IS NULL", c.now, `post.step:${t.id}`, c.now);
      if (u.hidden) tell(c, l, `it went public on ${there} by itself at its old time, when it should not any more. The hub made it private again.`); else if (told) tell(c, l, u.left ? NOT_THERE(there) : `${there} answered. The time is off, and nothing went out.`);
    });
  });
});
/** The step is the job's own (an upload that was replaced), or the one of an account that was taken out. */
export const postTidy: Handler = (e, j) => { const id = j.key.split("/")[0]!; return alone(e, id, async () => {
  const own = (j.data?.step ?? null) as Step | null, t = e.t.targets.get(id), a = e.t.accounts.get(String(j.data?.accountId ?? t?.accountId ?? "")), p = e.t.posts.get(String(j.data?.postId ?? t?.postId ?? "")), s = own ?? t?.step ?? null, ad = a && adapterOf(a); if (!a || !s || !ad?.tidy) return;
  // It was put back in the post before we got to it.
  if (!own && t!.state !== "cancelled" && t!.state !== "done") return;
  // They posted it by hand, and the link they gave is this very upload: they put it out there themselves. Then there is nothing to clear away.
  if (!own && t!.state === "done" && t!.externalId && Object.values(s).includes(t!.externalId)) { e.db.run("UPDATE targets SET step=NULL WHERE id=?", id); return; }
  const l: Loose = { a, p, step: s, goes: ad.goesAt?.(s) ?? null, where: ad.where?.(s) ?? a.url ?? null, maybe: ad.maybeLive?.(s) }, there = PLATFORM[a.platform].name, keep = !!j.data?.keepLive;
  return insist(e, j, l, async (login, told) => {
    const u = (await ad.tidy!(e, a, login, s, keep)) ?? {}, x = own ? null : e.t.targets.get(id);
    if (u.again) { const next = u.step ?? s; if (x && same(x.step, s)) e.within((c) => c.t.targets.patch(x.id, { step: next })); return { again: u.again, data: own ? { ...j.data, step: next } : j.data }; }
    // Also when it was put back in the post meanwhile: it is out, so it must not go out again.
    if (u.live && x && x.state !== "done") finished(e, x.id, u.live);
    e.within((c) => {
      if (told) c.touch("posts"); const y = own ? null : c.t.targets.get(id); if (y && same(y.step, s)) c.db.run("UPDATE targets SET step=NULL WHERE id=?", y.id); if (u.left) watch(c, id, l, u.left); else if (y) isBack(c, y.id);
      if (u.hidden) tell(c, l, `it had gone public on ${there} before it could be taken back. The hub made it private again.`); else if (u.live && !keep) tell(c, l, `it had already gone out, and ${there} doesn't let the hub take it back. Delete it there if it should not be up.`, u.live.link ?? l.where); else if (told) tell(c, l, u.left ? NOT_THERE(there) : `${there} answered. It is gone from there, and nothing went out.`);
    });
  });
}); };
