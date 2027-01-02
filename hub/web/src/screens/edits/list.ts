/** Which cuts stand on Edits, and in which order. The page and "next cut" in the player use the same list. */
import type { VideoCard } from "../../../../shared/types";
import { onEdits } from "../../../../shared/stand";
import type { LibraryFile } from "../library/list";

export interface Cut { r: LibraryFile; v: VideoCard; does: "look" | "fix"; /** When it goes out, or the day it is meant for. */ due: string | null }
/** What goes out first stands first, then what came in last. A YouTube video and its shorts stand together, the video first. `moment` turns a time into "2026-12-28 14:00". */
export function cutsOf(rows: readonly LibraryFile[], cards: readonly VideoCard[], moment: (ms: number) => string): Cut[] {
  const by = new Map(cards.map((v) => [v.id, v]));
  const all = rows.flatMap((r): Cut[] => { const v = by.get(r.videoId), does = v ? onEdits(v) : null; if (!v || !does || does === "wait" || v.latest!.id !== r.id) return []; const due = v.stage === "posted" ? null : v.nextPostAt != null && v.postState ? moment(v.nextPostAt) : v.planDate ? `${v.planDate} ${v.planTime ?? "99"}` : null; return [{ r, v, does, due }]; });
  const lead = (c: Cut) => c.v.partOf ?? c.v.id;
  const put = (l: Cut[]) => {
    const kin = new Map<string, { due: string; at: number }>(); for (const c of l) { const k = kin.get(lead(c)), due = c.due ?? "9999"; kin.set(lead(c), { due: k && k.due < due ? k.due : due, at: Math.max(k?.at ?? 0, c.r.at) }); }
    return l.sort((a, b) => { const x = lead(a), y = lead(b), i = kin.get(x)!, j = kin.get(y)!; return x === y ? Number(b.v.kind === "long") - Number(a.v.kind === "long") || a.v.num - b.v.num || (a.r.id < b.r.id ? 1 : -1) : i.due.localeCompare(j.due) || j.at - i.at || (x < y ? 1 : -1); });
  };
  return [...put(all.filter((x) => x.does === "look")), ...put(all.filter((x) => x.does === "fix"))];
}
/** Pulled in, with no cut yet: the day it is for first, then by number. */
export const waitingOf = (cards: readonly VideoCard[]): VideoCard[] => cards.filter((v) => onEdits(v) === "wait").sort((a, b) => (a.planDate ?? "9999").localeCompare(b.planDate ?? "9999") || a.kind.localeCompare(b.kind) || a.num - b.num);

/** What stands on top of Edits (Harry, 2 Jan 2027): long videos for these days, and what the person looking sent in since yesterday. Everything else folds under "Older cuts". */
export function isNow(v: VideoCard, r: { by: string; at: number } | null, me: string, today: string, now: number): boolean {
  // Two days back still counts: a film that missed its day without a yes is not old news.
  const day = (n: number) => new Date(Date.parse(`${today}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  return (v.kind === "long" && !!v.planDate && v.planDate >= day(-2) && v.planDate <= day(7)) || (!!r && r.by === me && now - r.at < 86_400_000);
}
