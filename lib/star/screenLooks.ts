/**
 * WHICH LOOK EACH RESTYLED SCREEN WEARS: THE WAY BACK (Mikey, 1 Dec 2026).
 *
 * "I want the ability to go back to the previous design very quickly: if I say
 * go back to the previous design for the shop, you just go back to exactly how
 * it is right now." On 1 Dec 2026 the Stats page (with Contract and
 * Achievements), the Shop, Training and the Store moved to the League page's
 * look. Their frozen originals are in components/star/legacy-ui-2026-12/
 * (read its README).
 *
 * To go back to one screen: change its word here from "new" to "old". One
 * word, one screen, nothing else to touch. Not a Settings row on purpose
 * (RUL-UI-001: decided looks get no switch); this is a line for the team.
 *
 *   stats    Stats, Records, Achievements, Contract (StatsTabs.tsx)
 *   shop     the Shop (shop/MenuShop.tsx)
 *   training the Training page (SkillsScreen.tsx and its green pitch backdrop)
 *   store    the Store (store/StoreView.tsx)
 */
export type ScreenLook = "new" | "old";

export const SCREEN_LOOKS = {
  stats: "new",
  shop: "new",
  training: "new",
  store: "new",
} as const satisfies Record<string, ScreenLook>;

export type RestyledScreen = keyof typeof SCREEN_LOOKS;

/** True when this screen should wear its frozen original. */
export const wearsOld = (screen: RestyledScreen): boolean => (SCREEN_LOOKS[screen] as ScreenLook) === "old";
