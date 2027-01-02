/** Where a video stands between the plan and the calendar. The server counts with this and the pages sort with it, so a number in the menu and the page behind it always agree. */
import { MAKING } from "./lists";
import type { VideoCard } from "./types";

type Stands = Pick<VideoCard, "archivedAt" | "stage" | "latest" | "postState">;
/** A post of it has its yes and is on its way. */
const GOING: readonly string[] = ["approved", "sending", "part"];
/**
 * What the newest cut of a video still needs on Edits: somebody has to look at it ("look"), or it has notes that ask for a change ("fix"). Nothing that has gone to the calendar, booked or out, stands
 * there (Harry, 2 Jan 2027); the calendar itself says when a booked post has a newer version than the one it sends. `library.list` with `edits` asks the database the same thing.
 * "wait": somebody pulled it in to work on it here, and its first cut is still to come. Nobody has to look at that one yet, so no number counts it.
 */
export function onEdits(v: Stands): "look" | "fix" | "wait" | null {
  const l = v.latest; if (v.archivedAt || v.stage === "posted" || GOING.includes(v.postState ?? "")) return null; if (!l) return v.stage === "review" ? "wait" : null;
  if (v.stage !== "review" && (l.approved || v.stage !== "scheduled")) return null;
  return l.notes > 0 ? "fix" : "look";
}
/** Finished, with its film here, and nobody has made a post of it yet: what "Ready to upload" offers. */
export const onShelf = (v: Stands): boolean => !v.archivedAt && v.stage === "ready" && !!v.latest && !v.postState;
/** Finished, but its film is somewhere else, so it can't be posted from here yet. */
export const noFilm = (v: Stands): boolean => !v.archivedAt && v.stage === "ready" && !v.latest;
/** What the plan shows when nobody asks for more: what is still being made. Also what somebody called scheduled by hand while it has no post, because it stands on no other page. */
export const onPlan = (v: Stands): boolean => !v.archivedAt && (MAKING.includes(v.stage) || (v.stage === "scheduled" && !v.postState && !onEdits(v)));
/** There is something to post with it: words for everywhere, or for one of its accounts. */
export const hasWords = (v: Pick<VideoCard, "words" | "ownWords">): boolean => !!v.ownWords || Object.values(v.words ?? {}).some((x) => !!x?.length);
/** Gone to the calendar: out already, or booked to go. Every picture of it says so. `library.list` with `up` asks the database by stage. */
export const upOf = (v: { stage: string; postState?: string | null }): "posted" | "booked" | null => (v.stage === "posted" || v.postState === "done" ? "posted" : GOING.includes(v.postState ?? "") || (v.stage === "scheduled" && v.postState !== "failed") ? "booked" : null);
