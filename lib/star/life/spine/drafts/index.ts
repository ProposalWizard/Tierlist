/**
 * DRAFT spine anchors (job W, 28 Nov 2026). NOT STORY CONTENT FOR THE GAME: each one only proves a piece of
 * the spine plumbing works end to end. Harry has the final say on every spine story and on the spine itself.
 * These are never in the real book (book/arcs/index.ts); only the test page (/star-life-dev?draft=1) and the
 * tests load them, with arcBook.ts loadDraftArcs. Stories stay OFF in real careers (flag.ts) either way.
 *
 *  - the-long-drive: a car-journey anchor whose scene changes with your car (carTier: fast / old / borrowed)
 *    and who is with you (a `companion` slot: whoever is closest of a first-club mate, your partner, your pal,
 *    a team-mate). Nobody is hurt unless you push on after two warnings; pushing on fast is worse.
 */
import type { LifeArc } from "../../types";
import longDrive from "./the-long-drive.json";

export const DRAFT_ANCHORS: LifeArc[] = [longDrive as unknown as LifeArc];
