/**
 * The crowd kit on or off for one page (docs/plans/CROWD.md): ?crowd=0 builds each scene's old crowd (boxes,
 * capsules), for a before still. Not a Settings row: the kit is the crowd (RUL-UI-001).
 */
export function crowdKitOn(): boolean {
  if (typeof window === "undefined") return true;
  try { return new URLSearchParams(window.location.search).get("crowd") !== "0"; } catch { return true; }
}
