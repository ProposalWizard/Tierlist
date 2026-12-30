/**
 * THE LOOK OF SETTINGS (card C4; Harry, 30 Dec 2026: "use picture tiles but for the account and saves screen use 'your ground'
 * version"). Every page is Picture tiles: a photograph for each group. The account and saves pages are Your ground: your own
 * 3D player at the ground this career has reached, filling the screen behind dark gold cards.
 */
import type { PageId } from "./pages";

export type SettingsLook = "pictures" | "ground";
/** Everything about who you are and your saves. */
export const GROUND_PAGES: readonly PageId[] = ["account", "code", "delete"];
export const lookOf = (page: PageId): SettingsLook => (GROUND_PAGES.includes(page) ? "ground" : "pictures");

/**
 * Deleting an account really works. FALSE: nothing is built behind it yet, so the row is only on the test page and the
 * game never shows it. What it needs: the Brain note (grep "Settings" in brain/_index-ui.md).
 */
export const DELETE_ACCOUNT_READY = false;
