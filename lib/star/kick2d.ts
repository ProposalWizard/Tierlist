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

/**
 * At the team sheets: the 3D kick screen's code and pictures are fetched and unpacked while you read them, so it is built
 * soon after kick-off and the first chance has it. Nothing is drawn. Returns the stop (you left before it began).
 */
export function warmKick2d(tod: import("./style3d/real/assets").TimeOfDay): () => void {
  let off = false;
  const go = () => {
    void (async () => {
      const { quality3dTier } = await import("./three3d/quality");
      if (off) return;
      // no 3D on this phone: the kick screen's picture instead (still3d/kick.ts)
      void import("./still3d/kick").then((k) => k.warmKickStill(tod === "night"));
      if (!kick2dAllowed(quality3dTier(), thisLine())) return;
      const [three, look, people] = await Promise.all([import("three"), import("./style3d/real/look"), import("./people3d"), import("./style3d/engineView")]);
      if (off) return;
      look.preloadRealLook(three, tod, { play: true });
      await people.warmPeople3d();
    })().catch(() => { /* the match loads it itself */ });
  };
  const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
  const t = window.setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 1500 }) : go()), 400);
  return () => { off = true; clearTimeout(t); };
}
