/** Going through the cuts one after the other: the next one opens from the player, without going back to the page in between. */
import { useMemo } from "react";
import { useQ } from "../../lib/hub";
import { useMe, useSpace, useWhen } from "../../lib/me";
import { cutsOf, isNow, type Cut } from "./list";

/** The cuts, in the order of the page. Null while they are on their way. */
export function useCuts(on = true): Cut[] | null {
  const when = useWhen(), me = useMe().person.id, files = useQ("library.list", { edits: true }, { on }).data, cards = useQ("videos.list", {}, { on }).data;
  return useMemo(() => {
    if (!on || !files || !cards) return null;
    // "Next cut" goes in the order of the page: what is on top first.
    const all = cutsOf(files, cards, (ms) => `${when.dayOf(ms)} ${when.clock(ms)}`), top = (c: Cut) => isNow(c.v, c.r, me, when.today, Date.now());
    return [...all.filter(top), ...all.filter((c) => !top(c))];
  }, [on, files, cards, when, me]);
}

/** The videos of one round, in the order they had when it began: a cut that got its yes leaves the page, and the round still knows what came after it. */
let round: { space: string; ids: string[] } | null = null;
export interface Walk { at: number; of: number; before: string | null; next: string | null }
/** Where `id` stands in the round, and which cut comes before and after it. At the end it goes on with what is still there from the start. `ids` is what stands on the page now. */
export function stepsOf(all: readonly string[], ids: ReadonlySet<string>, id: string): Walk | null {
  const i = all.indexOf(id), n = all.length; if (i < 0) return null;
  const find = (by: 1 | -1) => { for (let k = 1; k < n; k++) { const x = all[(i + by * k + n * k) % n]!; if (ids.has(x)) return x; } return null; }; return { at: i + 1, of: n, before: find(-1), next: find(1) };
}
/** Only when the video was opened from Edits (`on`). */
export function useWalk(id: string, on: boolean): Walk | null {
  const space = useSpace().id, cuts = useCuts(on);
  return useMemo(() => {
    if (!cuts) return null; const ids = cuts.map((c) => c.v.id);
    if (!(round?.space === space && round.ids.includes(id))) { if (!ids.includes(id)) return null; round = { space, ids }; }
    // One that came in meanwhile joins at the end.
    round.ids = [...round.ids, ...ids.filter((x) => !round!.ids.includes(x))]; return stepsOf(round.ids, new Set(ids), id);
  }, [cuts, id, space]);
}
/** The page is open again: the next round begins with what stands there then. */
export const endRound = () => { round = null; };
