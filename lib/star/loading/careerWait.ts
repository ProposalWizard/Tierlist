/**
 * THE WAIT FOR A SAVE (card B5): switching saves dropped the player from the main menu to a dark, almost empty
 * "Loading career…". Now the wait wears the opening's golden ball (components/star/loading/CareerWait.tsx), by the
 * loading screens' own no-flash rule (noFlash.ts):
 *
 *   from the main menu     the menu stays up; the golden ball comes only if the save is not in after `menu` ms
 *                          (measured on a device: about half a second, so most switches never show it)
 *   from anywhere else     the golden ball at once: there is nothing to keep up
 *   once up                at least noFlash's minimum, then its fade onto the game: never a blink
 *
 * The first load is not this: the opening covers it (BootScreen). The page says when (`setCareerWait`).
 */
import { useSyncExternalStore } from "react";

export const CAREER_WAIT = { menu: 800, other: 0 } as const;

export interface CareerWait { loading: boolean; /** The main menu is still up under it. */ menu: boolean }
const IDLE: CareerWait = { loading: false, menu: false };
let now: CareerWait = IDLE;
const listeners = new Set<() => void>();

export function setCareerWait(next: CareerWait | null): void {
  const n = next ?? IDLE;
  if (n.loading === now.loading && n.menu === now.menu) return;
  now = n;
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useCareerWait = () => useSyncExternalStore(subscribe, () => now, () => IDLE);
