/**
 * THE INTRO'S GATE: has the opening let go of the screen yet? (28 Nov 2026)
 *
 * The main menu (components/star/menu/career/CareerMenu.tsx) is drawn under the opening while the opening
 * plays, so it is ready the moment "Tap to start" is tapped. Its entrance (the choices rising in)
 * waits for this gate, so it plays where it can be seen, not hidden under the intro. Opened by
 * app/star-dev/page.tsx's Boot the moment the opening starts to fade (or at once when there is
 * none). Pure counting, like state.ts.
 *
 * And its HOLD (30 Dec 2026): the opening has played and stands on "Tap to start". The game is loaded and nothing on the
 * screen needs the phone's main thread, so the menu under it may make your 3D player now (career/YouStanding.tsx) and has
 * him there when the tap comes.
 */
import { useSyncExternalStore } from "react";

let open = false, holding = false;
const listeners = new Set<() => void>();

export function introGateOpen(): boolean { return open; }
export function openIntroGate(): void {
  if (open) return;
  open = true;
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
/** True once the opening has let go (false on the server, so the first draw matches). */
export const useIntroGate = () => useSyncExternalStore(subscribe, introGateOpen, () => false);

export function introHolds(): void {
  if (holding) return;
  holding = true;
  listeners.forEach((f) => f());
}
/** True once the opening stands on "Tap to start". */
export const useIntroHold = () => useSyncExternalStore(subscribe, () => holding, () => false);
