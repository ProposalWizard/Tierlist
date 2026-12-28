/** What happened to one video, as plain sentences, newest first. The hub's log names the video in every line; on its own page that is left out. */
import { sayChange, type Changed } from "../../../../shared/changes";
import { EVENTS, isTakingBack, STAGE_NAMES, type Stage } from "../../../../shared/lists";
import { addDays, dayOf, niceDay } from "../../../../shared/time";
import type { EventRow, VersionView } from "../../../../shared/types";

export interface Line { id: string; at: number; by: string; /** Whose chat or bot did it: "Mikey's Claude". */ label: string | null; says: string; /** The words that were written, or what went wrong. */ more: string | null; link: string | null }
export interface Names { /** The profile's time zone. */ tz: string; account: (id: string) => string | undefined; person: (id: string) => string; /** "001 The title", as it is now. */ video: string }
type Row = Pick<EventRow, "id" | "at" | "kind" | "by" | "via" | "label" | "text" | "accountId" | "data">;

const WHEN = /([Tt]oday|[Tt]omorrow|[Yy]esterday|[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}(?: \d{4})?), (\d\d:\d\d)$/, PLUS: Record<string, number> = { yesterday: -1, today: 0, tomorrow: 1 };
/** The log says "tomorrow, 18:00". Read a week later that is the wrong day, so it becomes the date it meant. */
function when(text: string, at: number, tz: string): string | null { const m = WHEN.exec(text); if (!m) return null; const day = dayOf(at, tz), n = PLUS[m[1]!.toLowerCase()]; return `${n === undefined ? m[1] : niceDay(addDays(day, n), day)}, ${m[2]}`; }
const cap = (s: string) => s.replace(/^./, (x) => x.toUpperCase()), dot = (s: string) => (/[.!?"…]$/.test(s) ? s : `${s}.`);

function tell(e: Row, n: Names, version: (id: unknown) => number | undefined): [string, string | null] {
  const t = e.text ?? "", d = e.data ?? {}, named = e.accountId ? n.account(e.accountId) : undefined, on = named ? ` on ${named}` : "", at = when(t, e.at, n.tz), v = (d.n as number | undefined) ?? version(d.versionId) ?? /, version (\d+)/.exec(t)?.[1], ver = v ? ` version ${v}` : " a version";
  switch (e.kind) {
    case "video_made": return ["Made this video", null];
    case "stage": return [`Moved it from ${STAGE_NAMES[d.from as Stage] ?? "one stage"} to ${STAGE_NAMES[d.to as Stage] ?? "another"}`, null];
    case "changed": { const s = d.was && d.now ? sayChange(d as unknown as Changed, n.person) : null; return s ? [s.says, s.more] : [EVENTS.changed!, null]; }
    case "working": return d.text ? ["Is working on it", String(d.text)] : ["Said that nobody is working on it any more", null];
    case "script_saved": return ["Changed the script", null];
    case "version_added": return [`Uploaded${ver}`, null];
    case "version_approved": return [`Approved${ver}`, typeof d.how === "string" ? cap(d.how) : null];
    case "version_unapproved": return [`Took back the yes for${ver}`, null];
    case "note_added": { if (d.jot) return ["Left a note", t.startsWith(n.video) ? t.slice(n.video.length).replace(/^[\s,:]+/, "") || null : t.replace(/^.*?: /, "") || null]; const m = /, version \d+(?: at (\d[\d:]*)|, picture (\d+))?: ([\s\S]*)$/.exec(t); return [`Wrote a note on${ver}${m?.[1] ? ` at ${m[1]}` : m?.[2] ? `, picture ${m[2]}` : ""}`, m?.[3] ?? null]; }
    case "notes_done": { const m = /(\d+) notes?$/.exec(t); return [m?.[1] === "1" ? "Ticked off a note" : `Ticked off ${m?.[1] ?? "some"} notes`, null]; }
    case "post_draft": return [`Got a post ready${at ? ` for ${at}` : ""}`, null];
    case "post_approved": return [`Said yes to the post${at ? ` for ${at}` : ""}`, typeof d.how === "string" && !d.how.startsWith("on the site") ? cap(d.how) : null];
    case "post_moved": return [at ? `Moved the post to ${at}` : "Took the time off the post", null];
    case "post_cancelled": return ["Cancelled the post", null];
    case "post_back": { const m = /: ([^:]*), so it needs a new yes$/.exec(t); return ["The post needs a new yes", m ? cap(dot(m[1]!)) : null]; }
    case "post_missed": return ["Nobody said yes in time", null];
    case "post_out": return [`It went out${on}`, null];
    case "hand_due": return [`Time to post it by hand${on}`, null];
    case "hand_done": return [`Posted it${on} by hand`, null];
    case "hand_undone": return [`Took back that it went up${on} by hand`, null];
    case "post_failed": { const i = on ? t.lastIndexOf(`${on}: `) : -1; return [isTakingBack(e) ? `Taking it back${named ? ` from ${named}` : ""}` : `It did not go out${on}`, i >= 0 ? cap(t.slice(i + on.length + 2)) : null]; }
    case "hit": return [`${typeof d.times === "number" ? `${d.times.toFixed(1)} times the usual views` : "Many more views than usual"}${on}`, null];
    case "put_away": return [t || "Put something away", null];
    case "ask": return ["Left a job for Claude", t || null];
    case "ask_done": return ["Finished a job", t || null];
    default: return [EVENTS[e.kind] ?? "Something changed", (t.startsWith(n.video) ? t.slice(n.video.length).replace(/^[\s,:]+/, "") : t) || null];
  }
}

/** `all`: the first thing that ever happened is among them. */
export function lines(events: readonly Row[], versions: readonly Pick<VersionView, "id" | "n" | "approvedBy" | "approvedAt" | "approvedVia">[], names: Names, all: boolean): Line[] {
  const rows = [...events].sort((a, b) => b.id - a.id), yeses = new Set(rows.filter((e) => e.kind === "post_approved").map((e) => e.at)), of = new Map(versions.map((v) => [v.id, v.n])), /* A yes to many videos at once is one line for all of them, so here it is only known from the version. */ moments = new Set([...rows.filter((e) => e.kind !== "stage" && e.kind !== "changed").map((e) => e.at), ...versions.flatMap((v) => v.approvedAt ?? [])]), first = all ? -Infinity : (rows.at(-1)?.at ?? -Infinity);
  const out: Line[] = [];
  for (const e of rows) {
    // An upload or a yes also moves the video on. That is one thing that happened, not two.
    if (e.kind === "stage" && moments.has(e.at)) continue;
    // A yes is the person's own, whoever passed it on. Who that was stands under it.
    const yes = e.kind === "post_approved" || e.kind === "version_approved", [says, extra] = tell(e, names, (id) => of.get(id as string)), more = e.kind === "version_approved" && yeses.has(e.at) ? null : extra /* The yes to its post says it already. */, label = yes ? null : e.label ?? (e.via === "claude" ? `${names.person(e.by)}'s Claude` : null), last = out.at(-1), link = typeof e.data?.link === "string" && /^https:\/\//.test(e.data.link) ? e.data.link : null;
    if (last && last.says === says && !more && !last.more && !link && last.by === e.by && last.label === label) continue;
    out.push({ id: String(e.id), at: e.at, by: e.by, label, says, more, link });
  }
  // A yes to many videos at once is one line in the log, without this video's name on it. The version itself knows.
  const told = new Set(rows.filter((e) => e.kind === "version_approved").map((e) => e.data?.versionId));
  for (const v of versions) if (v.approvedAt && !told.has(v.id) && v.approvedAt >= first) out.push({ id: v.id, at: v.approvedAt, by: v.approvedBy ?? "", label: null, says: `Approved version ${v.n}`, more: null, link: null });
  return out.sort((a, b) => b.at - a.at);
}
