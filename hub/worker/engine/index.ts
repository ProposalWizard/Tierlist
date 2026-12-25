/** The clock. Runs whatever is due, a few at a time, and says when to wake up next. */
import { one, type Db } from "../core/db";
import { CALLS, STEP_CALLS, type Engine, type Handler, type Job } from "./engine";
import { boardLook } from "./board";
import { accountBye } from "./bye";
import { daily, fileRemove } from "./daily";
import { fileFacts } from "./facts";
import { hookSend } from "./hooks";
import { swipeLook } from "./look";
import { gaveUp, postHold, postMissedJob, postStep, postTidy } from "./post";
import { pushOut, pushSend } from "./push";
import { accountSync } from "./sync";
import { SAVE } from "../core/usage";
import { usedOf } from "../core/meter";

/** Work that can wait does wait, once most of the day's free allowance is gone, so there is enough left for the posts. It goes on after midnight UTC. */
const canWait = (h: Handler): Handler => async (e, j) => (!e.out.paid && e.out.meter && usedOf(e.out.meter()) >= SAVE ? { again: (Math.floor(e.now / 86_400_000) + 1) * 86_400_000 + 10 * 60_000 } : h(e, j));
export const HANDLERS: Record<string, Handler> = {
  "account.bye": accountBye,
  "account.sync": canWait(accountSync),
  "board.look": canWait(boardLook),
  daily,
  "file.facts": fileFacts,
  "file.remove": fileRemove,
  "hook.send": hookSend,
  "post.hold": postHold,
  "post.missed": postMissedJob,
  "post.step": postStep,
  "post.tidy": postTidy,
  "push.out": pushOut,
  "push.send": pushSend,
  "swipe.look": canWait(swipeLook),
};
const HOLD = 12 * 60_000, AT_ONCE = 5, TRIES = 6, BACK = [20_000, 90_000, 5 * 60_000, 20 * 60_000, 3_600_000];
/** Taking something back that is about to go out comes first, then posts: a slow reading of numbers must never make one late. */
const ORDER = "CASE kind WHEN 'post.hold' THEN 0 WHEN 'post.tidy' THEN 0 WHEN 'post.step' THEN 0 WHEN 'push.send' THEN 1 WHEN 'push.out' THEN 1 WHEN 'post.missed' THEN 1 WHEN 'hook.send' THEN 2 WHEN 'account.sync' THEN 4 ELSE 3 END, runAt";

/** Asked after every change, so it looks at two or three rows and never at the whole list. */
export const nextJobAt = (db: Db): number | null => one<{ at: number | null }>(db, "SELECT min(at) at FROM (SELECT min(runAt) at FROM jobs WHERE busyUntil IS NULL UNION ALL SELECT min(max(runAt,busyUntil)) FROM jobs WHERE busyUntil IS NOT NULL)")?.at ?? null;
/** Whatever was running when this profile's object stopped (a new version of the hub, a crash) starts again in a moment, not after its whole twelve minutes. Requests it had just sent get that moment to land. */
export const afterStop = (db: Db, now: number) => db.run("UPDATE jobs SET busyUntil=?, tries=tries+1 WHERE busyUntil IS NOT NULL", now + 40_000);
/** Jobs that never stop by themselves: there is always a next time. After too many failed tries it is six hours away. */
const FOREVER = new Set(["daily", "account.sync"]), later = (e: Engine, j: Job) => e.db.run("UPDATE jobs SET runAt=?, tries=0, busyUntil=NULL WHERE id=? AND runAt=? AND busyUntil IS NOT NULL", e.now + 6 * 3_600_000, j.id, j.runAt);
function giveUp(e: Engine, j: Job) { e.db.run("DELETE FROM jobs WHERE id=? AND runAt=?", j.id, j.runAt); if (j.kind === "post.step") try { gaveUp(e, j.key); } catch (x) { console.error("giving up", j.key, x instanceof Error ? x.message : String(x)); } }
async function runJob(e: Engine, j: Job) {
  const h = HANDLERS[j.kind], mine = "id=? AND runAt=? AND busyUntil IS NOT NULL"; if (!h) { e.db.run("DELETE FROM jobs WHERE id=?", j.id); return; }
  // It stopped the whole object several times running: not again now.
  if (j.tries >= TRIES) { (FOREVER.has(j.kind) ? later : giveUp)(e, j); return; }
  try {
    const a = await h(e, j);
    // If someone asked for the same job again while it ran, their new time wins.
    if (a) e.db.run(`UPDATE jobs SET runAt=?, tries=0${a.data !== undefined ? ", data=?" : ""} WHERE ${mine}`, Math.round(a.again), ...(a.data !== undefined ? [a.data ? JSON.stringify(a.data) : null] : []), j.id, j.runAt); else e.db.run(`DELETE FROM jobs WHERE ${mine}`, j.id, j.runAt);
  } catch (x) {
    console.warn("job", j.kind, j.key, "try", j.tries + 1, x instanceof Error ? `${x.name}: ${x.message}` : String(x));
    if (j.tries + 1 >= TRIES) (FOREVER.has(j.kind) ? later : giveUp)(e, j);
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
    if (!busy.size) return done;
    // A post whose time comes while something slow is running doesn't wait for it.
    const next = nextJobAt(e.db), room = busy.size < AT_ONCE && Date.now() < stop && e.calls + (busy.size + 1) * STEP_CALLS <= CALLS; let nap: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([...busy, ...(room && next != null ? [new Promise<void>((ok) => { nap = setTimeout(ok, Math.min(Math.max(next - e.now, 20), 60_000)); })] : [])]); clearTimeout(nap);
  }
}
