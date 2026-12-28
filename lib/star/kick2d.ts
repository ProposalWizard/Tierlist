/**
 * THE KICK SCREEN IN THE 2D MATCH (Harry, 28 Dec 2026: "the 2d will still be nss vibes (with the new ball kick tech still)").
 * The 2D match keeps its look from above. While you pick where to hit the ball it shows the 3D match's own kick screen
 * (Match3DLayer): the same ball, grass, goal and head turn. The 3D loads during the first commentary, unseen, and draws only
 * for that screen. The painted screen stays where 3D quality is Low, with data saver on or a very slow line, until the 3D is
 * ready, and for the rest of the match once the 3D has failed. Which one shows never changes while it is up, and a tap on the
 * same spot of the ball is the same kick on both (ContactBall).
 */
export function kick2dAllowed(tier: "low" | "medium" | "high", line?: { saveData?: boolean; effectiveType?: string } | null): boolean {
  return tier !== "low" && !line?.saveData && !/(^|-)2g$/.test(line?.effectiveType ?? "");
}
/** This phone's line, where the browser says (Safari does not). */
export const thisLine = () => (typeof navigator === "undefined" ? null : (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection ?? null);
