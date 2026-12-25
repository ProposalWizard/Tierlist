/** Sends posts. Checks the recorded yes again before every step, and never sends anything twice. */
import { postMissed, targetByHand, targetDone, targetFailed, targetsOf, yesStands } from "../core/posts";
import { label } from "../core/videos";
import { sentText } from "../../shared/words";
import type * as T from "../../shared/types";
import type { TargetState } from "../../shared/lists";
import type { After, Engine, Handler, Job } from "./engine";
import { Lost, Plain, type Going, type Next } from "./platform";
import { adapterFor } from "./platforms";

const MIN = 60_000, HOUR = 60 * MIN;
/** Later than this and nobody is expecting it any more: it stops and asks. */
export const TOO_LATE = 3 * HOUR;
const WAITS = [30_000, 2 * MIN, 5 * MIN, 15 * MIN, 30 * MIN];
/** Once one of these is set, something may already be live. Only looking is allowed, never sending. */
const mayBeLive = (s: TargetState) => s === "sending" || s === "checking";

export const postStep: Handler = async (e, j) => {
  const t = e.t.targets.get(j.key); if (!t || t.state === "done" || t.state === "cancelled" || t.state === "failed" || t.state === "hand") return;
  const p = e.t.posts.get(t.postId), a = e.t.accounts.get(t.accountId); if (!p || !a || p.state === "draft" || p.state === "cancelled" || p.at == null) return;
  if (!mayBeLive(t.state) && !e.within((c) => yesStands(c, p))) {
    e.within((c) => { const v = c.t.videos.get(p.videoId)!; c.db.run("UPDATE posts SET state='draft', approvedBy=NULL, approvedAt=NULL, approvedHow=NULL, approvedPrint=NULL WHERE id=?", p.id); for (const x of targetsOf(c, p.id)) c.dropJob("post.step", x.id); c.event("post_back", { videoId: v.id, postId: p.id, text: `${label(v)}: something changed after the yes, so nothing was sent` }); c.touch("posts", "videos"); });
    return;
  }
  if (a.how === "hand") { if (e.now < p.at) return { again: p.at }; e.within((c) => targetByHand(c, t)); return; }
  if (!mayBeLive(t.state) && e.now > p.at + TOO_LATE) { e.within((c) => targetFailed(c, t, "It was more than 3 hours late, so it was not sent. Pick a new time.")); return; }
  const ad = adapterFor(a), login = a.how === "practice" ? {} : e.login(a);
  if (!ad) return fail(e, t, "This account can't post by itself. Post it by hand."); if (!login || a.archivedAt) return fail(e, t, `${a.name} isn't connected. Connect it on Accounts, then try again.`);
  const v = e.t.videos.get(p.videoId)!, ver = e.t.versions.get(p.versionId)!, files = ver.files.map((id) => e.t.files.get(id)).filter((f): f is T.FileRow => f?.state === "ready"); if (files.length !== ver.files.length) return fail(e, t, "The video file is missing. Upload it again.");
  const g: Going = { e, post: p, target: t, account: a, video: v, version: ver, files, text: sentText(a.platform, p.kind, t.words), options: t.options ?? {}, login, step: t.step ?? {}, at: p.at, now: e.now,
    save(step, state) { g.step = step; e.within((c) => { c.t.targets.patch(t.id, { step, ...(state ? { state } : t.state === "waiting" ? { state: "preparing" as const } : {}), changedAt: c.now }); c.touch("posts"); }); } };
  let n: Next; try { n = await ad.advance(g); } catch (x) { n = fromError(x); }
  // Someone may have cancelled it while we were talking to the platform.
  const now = e.t.targets.get(t.id); if (!now) return; if (now.state === "cancelled" && !("done" in n)) { e.within((c) => c.job("post.tidy", t.id)); return; }
  if ("done" in n) { const d = n.done; e.within((c) => targetDone(c, now, { externalId: d.externalId, link: d.link, at: d.at ?? c.now, source: "hub" })); e.within((c) => c.job("account.sync", a.id, c.now + 20 * MIN)); return; }
  if ("wait" in n) { if (n.state && n.state !== now.state) e.within((c) => { c.t.targets.patch(t.id, { state: n.state!, changedAt: c.now }); c.db.run("UPDATE targets SET error=NULL WHERE id=?", t.id); c.touch("posts"); }); return { again: Math.max(e.now + 1000, n.wait) }; }
  if (n.lost) { e.do("account.lost", { id: a.id, why: n.fail }); return fail(e, now, n.fail); }
  if (n.retry && now.tries < WAITS.length) { e.within((c) => { c.t.targets.patch(t.id, { tries: now.tries + 1, error: n.fail, changedAt: c.now }); c.touch("posts"); }); return { again: e.now + WAITS[now.tries]! }; }
  return fail(e, now, n.fail);
};
const fail = (e: Engine, t: T.Target, why: string): After => { e.within((c) => targetFailed(c, t, why)); };
export function fromError(x: unknown): Next {
  if (x instanceof Lost) return { fail: x.message, lost: true }; if (x instanceof Plain) return { fail: x.message, retry: x.retry };
  console.warn("posting", x instanceof Error ? `${x.name}: ${x.message}` : String(x)); return { fail: "The platform didn't answer. The hub will try again.", retry: true };
}
export const postMissedJob: Handler = async (e, j) => { e.within((c) => postMissed(c, j.key)); };
/** Clears a half-made upload off the platform. Best effort: a private leftover does no harm. */
export const postTidy: Handler = async (e, j: Job) => {
  const t = e.t.targets.get(j.key), a = t && e.t.accounts.get(t.accountId), step = ((j.data?.step as Record<string, unknown> | undefined) ?? t?.step) ?? null; if (!t || !a || !step) return;
  const login = e.login(a), ad = adapterFor(a); if (!ad?.tidy || !login) return; try { await ad.tidy(e, a, login, step); } catch (x) { if (j.tries < 3) throw x; } if (!j.data?.step) e.db.run("UPDATE targets SET step=NULL WHERE id=? AND state='cancelled'", t.id);
};
