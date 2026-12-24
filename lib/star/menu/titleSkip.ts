/**
 * Skip the main menu and go straight in? For automated drivers (the playtest harnesses open /star-dev and
 * expect the dashboard) and anyone who asks:
 *   /star-dev?title=0, localStorage "star-title-skip" = "1", or a browser driven by Playwright
 *   (navigator.webdriver) unless localStorage "star-title-force" = "1" (how the menu itself is filmed).
 * Moved here from TitleScreen.tsx (28 Nov 2026) so the game's first download does not carry the old title.
 * The opening's "Tap to start" follows the same rule (app/star-dev/page.tsx Boot).
 */
export function titleScreenSkipped(): boolean {
  try {
    if (new URLSearchParams(window.location.search).get("title") === "0") return true;
    if (localStorage.getItem("star-title-skip") === "1") return true;
    if (navigator.webdriver && localStorage.getItem("star-title-force") !== "1") return true;
  } catch { /* private mode: show it */ }
  return false;
}
