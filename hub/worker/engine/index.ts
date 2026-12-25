/** The clock. Runs whatever is due, a few at a time, and says when to wake up next. */
import { one, type Db } from "../core/db";
import { CALLS, STEP_CALLS, type Engine, type Handler, type Job } from "./engine";
import { daily, fileRemove } from "./daily";
import { hookSend } from "./hooks";
import { swipeLook } from "./look";
import { postMissedJob, postStep, postTidy } from "./post";
import { pushSend } from "./push";
import { accountSync } from "./sync";
import { SAVE } from "../core/usage";
import { usedOf } from "../lib/durable";

/** Work that can wait does wait, once most of the day's free allowance is gone, so there is enough left for the posts. It goes on after midnight UTC. */
const canWait = (h: Handler): Handler => async (e, j) => (!e.out.paid && e.out.meter && usedOf(e.out.meter()) >= SAVE ? { again: (Math.floor(e.now / 86_400_000) + 1) * 86_400_000 + 10 * 60_000 } : h(e, j));
export const HANDLERS: Record<string, Handler> = { "post.step": postStep, "post.missed": postMissedJob, "post.tidy": postTidy, "account.sync": canWait(accountSync), "swipe.look": canWait(swipeLook), "hook.send": hookSend, "push.send": pushSend, "file.remove": fileRemove, daily };
const HOLD = 12 * 60_000, AT_ONCE = 5, TRIES = 6, BACK = [20_000, 90_000, 5 * 60_000, 20 * 60_000, 3_600_000];
/** Posts go first: a slow reading of numbers must never make one late. */
const ORDER = "CASE kind WHEN 'post.step' THEN 0 WHEN 'push.send' THEN 1 WHEN 'post.missed' THEN 1 WHEN 'hook.send' THEN 2 WHEN 'account.sync' THEN 4 ELSE 3 END, runAt";

/** Asked after every change, so it looks at two or three rows and never at the whole list. */
export const nextJobAt = (db: Db): number | null => one<{ at: number | null }>(db, "SELECT min(at) at FROM (SELECT min(runAt) at FROM jobs WHERE busyUntil IS NULL UNION ALL SELECT min(max(runAt,busyUntil)) FROM jobs WHERE busyUntil IS NOT NULL)")?.at ?? null;
async function runJob(e: Engine, j: Job) {
  const h = HANDLERS[j.kind], mine = "id=? AND runAt=?"; if (!h) { e.db.run("DELETE FROM jobs WHERE id=?", j.id); return; }
  try {
    const a = await h(e, j);
    // If someone asked for the same job again while it ran, their new time wins.
    if (a) e.db.run(`UPDATE jobs SET runAt=?, tries=0${a.data !== undefined ? ", data=?" : ""} WHERE ${mine}`, Math.round(a.again), ...(a.data !== undefined ? [a.data ? JSON.stringify(a.data) : null] : []), j.id, j.runAt); else e.db.run(`DELETE FROM jobs WHERE ${mine}`, j.id, j.runAt);
  } catch (x) {
    console.warn("job", j.kind, j.key, "try", j.tries + 1, x instanceof Error ? `${x.name}: ${x.message}` : String(x));
    if (j.tries + 1 >= TRIES) { if (j.kind === "daily" || j.kind === "account.sync") e.db.run(`UPDATE jobs SET runAt=?, tries=0 WHERE ${mine}`, e.now + 6 * 3_600_000, j.id, j.runAt); else e.db.run(`DELETE FROM jobs WHERE ${mine}`, j.id, j.runAt); }
    else e.db.run(`UPDATE jobs SET runAt=?, tries=tries+1 WHERE ${mine}`, e.now + BACK[Math.min(j.tries, BACK.length - 1)]!, j.id, j.runAt);
  } finally { e.db.run("UPDATE jobs SET busyUntil=NULL WHERE id=?", j.id); }
}
/**
 * Works through what is due for up to `ms`, then hands back, so the clock can never be stuck for long. It also hands back when there may not
 * be room for one more job's calls to other services: the clock is then set for right away, and the next run starts with a clean count.
 */
export async function tick(e: Engine, ms = 8 * 60_000): Promise<number> {
  const stop = Date.now() + ms; let done = 0; const busy = new Set<Promise<void>>(); e.calls = 0;
  for (;;) {
    while (busy.size < AT_ONCE && Date.now() < stop && e.calls + (busy.size + 1) * STEP_CALLS <= CALLS) {
      const r = one<{ id: string; kind: string; key: string; runAt: number; tries: number; data: string | null }>(e.db, `SELECT id,kind,key,runAt,tries,data FROM jobs WHERE runAt<=? AND (busyUntil IS NULL OR busyUntil<=?) ORDER BY ${ORDER} LIMIT 1`, e.now, e.now); if (!r) break;
      e.db.run("UPDATE jobs SET busyUntil=? WHERE id=?", e.now + HOLD, r.id); done++;
      const p: Promise<void> = runJob(e, { ...r, data: r.data ? (JSON.parse(r.data) as Record<string, unknown>) : null }).finally(() => busy.delete(p)); busy.add(p);
    }
    if (!busy.size) return done; await Promise.race(busy);
  }
}
