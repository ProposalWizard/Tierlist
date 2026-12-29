/** Which cuts stand on Edits, and in which order. The page and "next cut" in the player use the same list. */
import type { VideoCard } from "../../../../shared/types";
import { onEdits } from "../../../../shared/stand";
import type { LibraryFile } from "../library/list";

export interface Cut { r: LibraryFile; v: VideoCard; does: "look" | "fix"; /** When it goes out, or the day it is meant for. */ due: string | null }
/** What goes out first stands first. Then what came in last. `moment` turns a time into "2026-12-28 14:00". */
export function cutsOf(rows: readonly LibraryFile[], cards: readonly VideoCard[], moment: (ms: number) => string): Cut[] {
  const by = new Map(cards.map((v) => [v.id, v]));
  const all = rows.flatMap((r): Cut[] => { const v = by.get(r.videoId), does = v ? onEdits(v) : null; if (!v || !does || does === "wait" || v.latest!.id !== r.id) return []; const due = v.stage === "posted" ? null : v.nextPostAt != null && v.postState ? moment(v.nextPostAt) : v.planDate ? `${v.planDate} ${v.planTime ?? "99"}` : null; return [{ r, v, does, due }]; });
  const order = (a: Cut, b: Cut) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || b.r.at - a.r.at || (a.r.id < b.r.id ? 1 : -1);
  return [...all.filter((x) => x.does === "look").sort(order), ...all.filter((x) => x.does === "fix").sort(order)];
}
/** Pulled in, with no cut yet: the day it is for first, then by number. */
export const waitingOf = (cards: readonly VideoCard[]): VideoCard[] => cards.filter((v) => onEdits(v) === "wait").sort((a, b) => (a.planDate ?? "9999").localeCompare(b.planDate ?? "9999") || a.kind.localeCompare(b.kind) || a.num - b.num);
