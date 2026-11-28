/**
 * THE TRANSITION CLIPS SETTING (Harry, 28 Nov 2026): Settings → "Transition clips: On | Off".
 *
 * OFF by default in the career, because cut scenes stay off in the live game until Harry has
 * seen them pass (lib/star/cutscene rules, FACT-UI-014). ON by default on the test page
 * (/star-transitions-dev passes `testPage`). `?transitions=1|0` on any page overrides it for
 * that visit. One device setting (localStorage); nothing on the save.
 */
import { useSyncExternalStore } from "react";
import { testCareerOn } from "../testCareerFlag";

export const TRANSITIONS_KEY = "kib-transition-clips";
const listeners = new Set<() => void>();

export function transitionsOn(testPage = false): boolean {
  try {
    if (typeof window === "undefined") return testPage;
    const q = new URLSearchParams(window.location.search).get("transitions");
    if (q === "1") return true;
    if (q === "0") return false;
    const v = localStorage.getItem(TRANSITIONS_KEY);
    if (v === "on") return true;
    if (v === "off") return false;
    // the test career sees every new thing unless the row was set (lib/star/testCareerFlag.ts)
    return testPage || testCareerOn();
  } catch { return testPage; }
}

export function setTransitionsOn(on: boolean) {
  try { localStorage.setItem(TRANSITIONS_KEY, on ? "on" : "off"); } catch { /* private window: nothing kept */ }
  listeners.forEach((f) => f());
}

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
/** For a Settings row: the career's value (off unless switched on). */
export const useTransitionsOn = () => useSyncExternalStore(subscribe, () => transitionsOn(false), () => false);
