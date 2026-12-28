/** Where a video stands between the plan and the calendar. The server counts with this and the pages sort with it, so a number in the menu and the page behind it always agree. */
import type { VideoCard } from "./types";

type Stands = Pick<VideoCard, "archivedAt" | "stage" | "stageAt" | "latest" | "postState">;
/**
 * What the newest cut of a video still needs on Edits: somebody has to look at it ("look"), or it has notes that ask for a change ("fix"). Also a video that is booked or out already and
 * then got another version: nobody would look at that one otherwise, and the old one goes out. `library.list` with `edits` asks the database the same thing.
 */
export function onEdits(v: Stands): "look" | "fix" | null {
  const l = v.latest; if (!l || v.archivedAt) return null;
  if (v.stage !== "review" && (l.approved || !(v.stage === "scheduled" || (v.stage === "posted" && l.at > v.stageAt)))) return null;
  return l.notes > 0 ? "fix" : "look";
}
/** Finished, with its film here, and nobody has made a post of it yet: what "Ready to upload" offers. */
export const onShelf = (v: Stands): boolean => !v.archivedAt && v.stage === "ready" && !!v.latest && !v.postState;
/** Finished, but its film is somewhere else, so it can't be posted from here yet. */
export const noFilm = (v: Stands): boolean => !v.archivedAt && v.stage === "ready" && !v.latest;
/** There is something to post with it: words for everywhere, or for one of its accounts. */
export const hasWords = (v: Pick<VideoCard, "words" | "ownWords">): boolean => !!v.ownWords || Object.values(v.words ?? {}).some((x) => !!x?.length);
