/** Once a day: is anything going out, tidy up, and keep a copy of everything. */
import { pack } from "../core/copies";
import { addDays, momentOf } from "../../shared/time";
import { dayOf } from "../../shared/time";
import type { Engine, Handler } from "./engine";

const DAY = 86_400_000;
const next = (e: Engine, clock: string) => { const tz = e.space.tz, d = dayOf(e.now, tz), at = momentOf(d, clock, tz); return at > e.now + 1000 ? at : momentOf(addDays(d, 1), clock, tz); };
/** Makes sure the daily jobs exist. */
export function dailyJobs(e: Engine) { for (const [k, clock] of [["afternoon", "16:00"], ["night", "03:40"]] as const) if (!e.db.all("SELECT 1 FROM jobs WHERE id=?", `daily:${k}`).length) e.db.run("INSERT OR IGNORE INTO jobs (id,kind,key,runAt,tries) VALUES (?,?,?,?,0)", `daily:${k}`, "daily", k, next(e, clock)); }
/**
 * A post with a yes whose next step is not on the list of jobs would never go out, and nobody would hear of it. That can't happen as far as anyone knows,
 * but it is the kind of mistake people only find days later, so every quarter of an hour the hub looks, from an hour before the time until three days after it.
 */
export function lostSteps(e: Engine) {
  e.db.run("INSERT OR IGNORE INTO jobs (id,kind,key,runAt,tries) SELECT 'post.step:'||t.id,'post.step',t.id,?,0 FROM posts p JOIN targets t ON t.postId=p.id WHERE p.at>? AND p.at<=? AND (p.state IN ('approved','sending') OR t.state IN ('sending','checking')) AND t.state IN ('waiting','preparing','ready','sending','checking')", e.now, e.now - 3 * DAY, e.now + 3_600_000);
}
export const daily: Handler = async (e, j) => {
  if (j.key === "afternoon") {
    const t = e.do("today", {}), real = e.t.accounts.where("archivedAt IS NULL AND platform<>'practice'").length; if (t.nothingToday && real) e.within((c) => c.event("nothing_today", { text: t.needYes.length ? `Nothing has a yes for today. ${t.needYes.length} post${t.needYes.length === 1 ? " is" : "s are"} waiting for one.` : t.planned.length ? `Nothing is booked for today. Planned: ${t.planned.slice(0, 2).map((v) => `"${v.title}"`).join(" and ")}${t.planned.length > 2 ? ` and ${t.planned.length - 2} more` : ""}.` : "Nothing has gone out today and nothing is planned." })); return { again: next(e, "16:00") };
  }
  const day = dayOf(e.now, e.space.tz); await e.bucket.put(`backups/${e.space.id}/${day}.json.gz`, pack(e.db), { httpMetadata: { contentType: "application/gzip" } });
  // Keep a month of days, then the first of each month.
  const old = await e.bucket.list({ prefix: `backups/${e.space.id}/`, limit: 200 }); for (const o of old.objects) { const d = /(\d{4}-\d{2}-\d{2})\.json/.exec(o.key)?.[1]; if (d && d < addDays(day, -31) && !d.endsWith("-01")) await e.bucket.delete(o.key); }
  for (const f of e.t.files.where("state='uploading' AND at<?", e.now - 3 * DAY)) { await e.bucket.delete(f.key); e.t.files.remove(f.id); }
  e.db.run("DELETE FROM secrets WHERE substr(name,1,5)='join:' AND endsAt<?", e.now);
  e.db.run("DELETE FROM jobs WHERE runAt<? AND kind IN ('hook.send','push.send')", e.now - 2 * DAY); e.db.run("DELETE FROM docRevs WHERE at<? AND id NOT IN (SELECT id FROM docRevs r WHERE r.docId=docRevs.docId ORDER BY rev DESC LIMIT 20)", e.now - 120 * DAY); return { again: next(e, "03:40") };
};
export const fileRemove: Handler = async (e, j) => { const f = e.t.files.get(j.key); if (f?.state === "gone") { await e.bucket.delete(f.key); e.t.files.remove(f.id); } };
