/**
 * Is a loading screen up? (coordinator, 28 Nov 2026: the first-match energy
 * tip showed over the matchday programme as it lifted). While any loading
 * screen is on the phone, nothing may appear over or under it: tutorial
 * pointers wait (components/star/PointerTour.tsx), and the 3D match is held
 * (components/star/Match3DLayer.tsx) so its clock and first tip start at the lift.
 * Pure counting (tests/star/loadingScreens.mts); the React hook reads it.
 */
import { useSyncExternalStore } from "react";

let up = 0;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

/** A loading screen came up: call the returned function when it has gone. Safe to call that twice. */
export function curtainUp(): () => void {
  up++;
  tell();
  let done = false;
  return () => { if (done) return; done = true; up = Math.max(0, up - 1); tell(); };
}
export function curtainShowing(): boolean { return up > 0; }

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
/** True while any loading screen is up (false on the server). */
export const useCurtainUp = () => useSyncExternalStore(subscribe, curtainShowing, () => false);

// ── A transition clip over the screen (lib/star/transitions, 28 Nov 2026) ──
// While a clip covers the phone the loading screen under it stays down (the clip is the wait);
// and the clip asks whether the place under it is still loading before it hands over.
let clips = 0, waiting = 0;
const clipListeners = new Set<() => void>();
const tellClips = () => clipListeners.forEach((f) => f());

/** A transition clip came up: call the returned function when it has gone. Safe to call twice. */
export function transitionUp(): () => void {
  clips++;
  tellClips();
  let done = false;
  return () => { if (done) return; done = true; clips = Math.max(0, clips - 1); tellClips(); };
}
export function transitionShowing(): boolean { return clips > 0; }
const subscribeClips = (f: () => void) => { clipListeners.add(f); return () => { clipListeners.delete(f); }; };
/** True while a transition clip covers the screen. */
export const useTransitionUp = () => useSyncExternalStore(subscribeClips, transitionShowing, () => false);

/** A place began loading (its loading screen mounted with loading: true, shown or not yet). */
export function placeLoading(): () => void {
  waiting++;
  let done = false;
  return () => { if (done) return; done = true; waiting = Math.max(0, waiting - 1); };
}
/** Is any place still loading (whether or not its screen is showing)? */
export function placeStillLoading(): boolean { return waiting > 0; }
