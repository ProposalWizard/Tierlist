/**
 * Story shapes (job L): the one ending the shapes add to a story. Kept apart from shapes.ts with no
 * imports, so the arc book (arcBook.ts) can add it as it loads without an import cycle.
 */
import type { LifeArc } from "./types";

/** The ending a phone story gets when you let it ring for good (added to its ends at load, arcBook.ts). */
export const LET_IT_RING = { id: "let-it-ring", title: "You let it ring", text: "You never picked up. They stopped trying." };
/** The memory a phone story's caller keeps when you let it ring (the next story can read it). */
export const RING_TAG = "let-it-ring";
/** How many weeks until a "back-worse" call rings again. */
export const RING_BACK_WEEKS: [number, number] = [2, 4];

/** A phone story's ends with the let-it-ring ending added (no other shape changes the story's data). */
export function withShapeEnds(arc: LifeArc): LifeArc {
  if (arc.shape?.kind !== "phone" || arc.ends.some((e) => e.id === LET_IT_RING.id)) return arc;
  return { ...arc, ends: [...arc.ends, { ...LET_IT_RING }] };
}

/** The ending ids the shapes add (the soak checks them across the book, not per story). */
export const SHAPE_END_IDS = new Set([LET_IT_RING.id]);

