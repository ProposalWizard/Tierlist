/**
 * THE STILL OF YOU ON THE MAIN MENU (card E1): the first picture of the moving man (you3d.ts, draw(0)), kept on this device
 * beside the careers page's pictures (youPicture/store.ts), so the menu has him on it before any 3D has loaded. With no
 * career yet he is the same man for everyone, so that one comes with the game. Pure but for the one line kept in
 * localStorage. Test: tests/star/careerMenu.mts.
 */
import type { CareerState } from "../../types";
import { youLook, type YouLook } from "../../youPicture/look";
import type { Stage } from "./look";

/** Change this when he is drawn differently (pose, light, camera): every kept still is then made again. */
export const MENU_YOU_VERSION = 1;
/** Nobody yet: a lad in a plain white shirt, on the park at dawn. */
export const FIRST_STILL = "/star/menu/place/you-new.webp";

/** The man on the menu for this save; with none (or one that cannot say who he is), the lad of a new career. */
export function menuYou(c: CareerState | null, stage: Stage): YouLook {
  return (c && youLook(c, stage)) || { ...youLook({ player: { firstName: "", lastName: "", club: "", skinTone: "tan", hairColour: "brown", head3d: "h1", body3d: "c1" }, league: [] } as unknown as CareerState, "new")!, ground: stage };
}
export const stillKey = (l: YouLook) => `menu${MENU_YOU_VERSION}|${l.key}`;

/** The still shown last. After a haircut, new boots or a new number the old one stands there until the new one is made. */
const LAST = "star-menu-you";
/** Who he is, whatever he wears, and where: only the same man in the same place may stand in for himself. */
const who = (l: YouLook) => [l.ground, l.own, l.you.body, l.you.skin].join("|");
export function lastStill(l: YouLook): string | null {
  try { const v = JSON.parse(localStorage.getItem(LAST) ?? "null") as { who: string; key: string } | null; return v?.who === who(l) ? v.key : null; } catch { return null; }
}
export function noteStill(l: YouLook): void {
  try { localStorage.setItem(LAST, JSON.stringify({ who: who(l), key: stillKey(l) })); } catch { /* private or full: he is made again */ }
}
