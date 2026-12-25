/**
 * Messages to phones: what is worth one, who it is for, when it may go, and what the phone then shows.
 * The message itself is empty (worker/engine/push.ts), so no words pass through Google or Apple: the phone is only woken, and asks here (web/public/sw.js).
 */
import { EVENTS, PLATFORM } from "../../shared/lists";
import { addDays } from "../../shared/time";
import type * as T from "../../shared/types";
import { action, query, z, type Ctx } from "./kit";

const SEC = 1000, MIN = 60 * SEC, DAY = 24 * 60 * MIN;
/** These can't wait for the morning: the moment itself is the point, or something has just gone wrong. */
const NOW = new Set(["hand_due", "post_failed"]);
/** How long each waits for company, so what happens together is one buzz and not five. */
const WAIT: Record<string, number> = { hand_due: 5 * SEC, post_failed: 20 * SEC }, OTHERS = 45 * SEC;
/** Drafts come in rows when a chat prepares a week: two minutes after the last one, ten minutes after the first at the most. */
const DRAFT = { after: 2 * MIN, most: 10 * MIN };

/** One thing to show on a phone. Short on purpose: anyone can read a locked phone. No captions, no reasons, no links to files. */
export interface News { ids: string[]; /** The same thing again takes the place of the old one. */ tag: string; title: string; line: string; /** The page a tap opens. */ to: string; at: number; now: boolean }

const TITLES: Record<string, string> = { ...EVENTS, allowance: "Nearly out of today's free allowance" };

const targetOf = (c: Ctx, e: T.EventRow) => (e.postId && e.accountId ? c.t.targets.first("postId=? AND accountId=?", e.postId, e.accountId) : null);
/** Until when each of them needs somebody. What was sorted out meanwhile buzzes nobody. One rule for every kind in PHONE (./areas.ts). */
export const NEEDS: Record<string, (c: Ctx, e: T.EventRow) => boolean> = {
  hand_due: (c, e) => targetOf(c, e)?.state === "hand",
  // One with a link is about something that has to come off a platform by hand. Only a person knows when that is done.
  post_failed: (c, e) => oddOne(e) || targetOf(c, e)?.state === "failed",
  // For as long as the hub itself can't tell: it keeps that with its own job (`Unsure` in worker/engine/post.ts).
  post_unsure: (c, e) => { const t = targetOf(c, e); return !!t && c.count("SELECT count(*) n FROM jobs WHERE id=? AND json_extract(data,'$.told')", `post.step:${t.id}`) > 0; },
  post_missed: (c, e) => { const p = postOf(c, e); return p?.state === "draft" && p.at != null && p.at <= c.now; },
  // Once its time has gone by, "missed its time" says so instead.
  post_draft: (c, e) => stillDraft(c, e), post_back: (c, e) => stillDraft(c, e),
  account_lost: (c, e) => { const a = c.t.accounts.get(e.accountId!); return !!a && !a.archivedAt && a.state === "lost"; },
  nothing_today: (c, e) => { const from = c.moment(c.today, "00:00"); return c.day(e.at) === c.today && !c.count("SELECT count(*) n FROM posts WHERE state IN ('approved','sending','done','part') AND at>=? AND at<?", from, c.moment(addDays(c.today, 1), "00:00")); },
  // The allowance starts again at midnight UTC.
  allowance: (c, e) => Math.floor(e.at / DAY) === Math.floor(c.now / DAY),
  hit: () => true,
};
const postOf = (c: Ctx, e: T.EventRow) => (e.postId ? c.t.posts.get(e.postId) : null), stillDraft = (c: Ctx, e: T.EventRow) => { const p = postOf(c, e); return p?.state === "draft" && (p.at == null || p.at > c.now); };
function stands(c: Ctx, e: T.EventRow): boolean {
  if (c.now - e.at > DAY) return false;
  // A video that was put in the archive needs nobody, unless something of it still has to come off a platform.
  if (e.videoId && !oddOne(e) && c.t.videos.get(e.videoId)?.archivedAt) return false;
  return NEEDS[e.kind]?.(c, e) ?? true;
}
/** Who can do something about it. Never the person who just did it on the site: they were looking at it. */
function forWhom(c: Ctx, e: T.EventRow): string[] {
  const maker = e.postId ? c.t.posts.get(e.postId)?.by : null, may = (p: T.Person): boolean => {
    if (e.kind === "hit") return true; if (p.role === "viewer") return false; if (e.kind === "allowance") return p.role === "owner";
    return e.kind === "post_draft" || e.kind === "post_back" ? p.canApprove : e.kind === "post_missed" ? p.canApprove || p.id === maker : true;
  };
  return c.t.people.where("goneAt IS NULL").filter((p) => may(p) && !(e.via === "site" && e.by === p.id)).map((p) => p.id);
}
/** What waits for its turn: the jobs that rules made for it (sendOn in ./areas.ts). */
const waiting = (c: Ctx) => c.db.all<{ key: string }>("SELECT key FROM jobs WHERE kind='push.send'").flatMap((j) => c.t.events.get(Number(j.key)) ?? []);
/** Eight in the morning in this profile, when it is night there now (23:00 to 08:00). */
function morning(c: Ctx): number | null { const t = c.clock(c.now); if (t >= "08:00" && t < "23:00") return null; const at = c.moment(c.today, "08:00"); return at > c.now ? at : c.moment(addDays(c.today, 1), "08:00"); }

const nice = (s: string[]) => [...new Set(s)].join(" and ");
/** About something that has to come off a platform again (`tell` in worker/engine/post.ts), so "Post failed" would be the wrong title. */
const oddOne = (e: T.EventRow) => e.kind === "post_failed" && !!e.data && "link" in e.data;
const keyOf = (e: T.EventRow) => `${oddOne(e) ? "look" : e.kind}.${e.postId ?? e.accountId ?? ""}`;
function shown(c: Ctx, es: T.EventRow[]): News {
  const e = es[0]!, home = `/${c.space.handle}`, v = e.videoId ? c.t.videos.get(e.videoId) : null, on = nice(es.flatMap((x) => { const a = x.accountId ? c.t.accounts.get(x.accountId) : null; return a ? [a.platform === "other" ? a.name : PLATFORM[a.platform].name.replace(/ (Page|profile)$/, "")] : []; }));
  const line = e.kind === "nothing_today" ? (e.text ?? "") : e.kind === "allowance" ? "If it runs out, posts stop until midnight." : e.kind === "account_lost" ? `${c.t.accounts.get(e.accountId!)!.name} on ${on}` : `${v?.title ?? "A video"}${on ? ` on ${on}` : ""}`;
  const to = e.kind === "hand_due" ? `/calendar?hand=${targetOf(c, e)!.id}` : e.kind === "account_lost" ? "/accounts" : e.kind === "hit" ? "/results" : e.kind === "allowance" ? "/settings?tab=space" : e.videoId ? `/video/${e.videoId}?tab=post` : "/plan";
  return { ids: es.map((x) => `${c.space.id}.${x.id}`), tag: `${c.space.id}.${keyOf(e)}`, title: oddOne(e) ? "Look at a post" : (TITLES[e.kind] ?? "The hub needs you"), line, to: home + to, at: es.at(-1)!.at, now: NOW.has(e.kind) };
}
/** Whether any of these still needs somebody. Asked again before a phone that didn't answer is tried once more. */
export const anyStands = (c: Ctx, ids: number[]) => ids.some((id) => { const e = c.t.events.get(id); return !!e && stands(c, e); });

export const pushRules = {
  /** An event's turn has come. Says when to come back, or makes one message of it and of whatever else is waiting. */
  "push.go": action(z.object({ event: z.number().int() }).strict(), { hub: true }, (c, a): { again: number } | null => {
    // No longer waiting: another one took it along a moment ago.
    const all = waiting(c), e = all.find((x) => x.id === a.event); if (!e || !stands(c, e)) return null;
    const last = Math.max(...all.filter((x) => x.kind === "post_draft").map((x) => x.at)), due = (x: T.EventRow) => (x.kind === "post_draft" ? Math.min(x.at + DRAFT.most, last + DRAFT.after) : x.at + (WAIT[x.kind] ?? OTHERS));
    if (due(e) > c.now) return { again: due(e) }; const night = morning(c); if (night && !NOW.has(e.kind)) return { again: night };
    // The phone buzzes anyway, so the rest comes along. At night only what can't wait. A row of drafts that is still growing waits for its own buzz.
    const go = all.filter((x) => x.id === e.id || ((!night || NOW.has(x.kind)) && (x.kind !== "post_draft" || e.kind === "post_draft" || due(x) <= c.now) && stands(c, x))), people = new Set<string>();
    for (const x of go) { for (const p of forWhom(c, x)) people.add(p); c.db.run("INSERT OR IGNORE INTO buzzes (eventId,at) VALUES (?,?)", x.id, c.now); if (x.id !== e.id) c.dropJob("push.send", String(x.id)); }
    c.db.run("DELETE FROM buzzes WHERE at<?", c.now - 30 * DAY); if (people.size) c.job("push.out", String(e.id), c.now, { events: go.map((x) => x.id), people: [...people], now: go.some((x) => NOW.has(x.kind)), at: c.now }); return null;
  }),
  /** What a phone shows after it was woken: everything of the last day that was let out, is for this person and still needs somebody. The phone remembers what it has shown. */
  "push.news": query(["events", "posts", "accounts"], z.object({}).strict(), (c): News[] => {
    const same = new Map<string, T.EventRow[]>();
    for (const { id } of c.db.all<{ id: number }>("SELECT eventId id FROM buzzes WHERE at>? ORDER BY eventId DESC LIMIT 60", c.now - DAY)) { const e = c.t.events.get(id); if (!e || !stands(c, e) || !forWhom(c, e).includes(c.who.personId)) continue; const k = keyOf(e); same.set(k, [...(same.get(k) ?? []), e]); }
    return [...same.values()].slice(0, 20).map((es) => shown(c, es.reverse()));
  }, { site: true, fresh: true }),
};
