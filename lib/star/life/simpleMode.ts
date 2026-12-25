/**
 * SIMPLE MODE (Harry, 24 Dec 2026): "Like if people want to just play the game simply in the 2D, just do
 * their thing … put on a simple mode toggle … during the game we explain the random events and say there's an
 * easy way to turn these off in the settings."
 *
 * On = just the football: no stories and no random events in a career. Off (the default) = things happen.
 * One device setting (localStorage), nothing on the save. A story you are in WAITS: the weeks it was off are
 * added to its dates when you switch back (pause.ts), so no promise breaks and no offer goes while you play
 * the simple way. It hides nothing you go to yourself (the house, the garden, the shop): those never interrupt.
 *
 * `simpleModeTold` = the message at the very first event has been answered (StoryPlayer, SimpleModeCard).
 * Read it through flag.ts lifeInCareer(), never on its own.
 */
import { useSyncExternalStore } from "react";

export const SIMPLE_MODE_KEY = "kib-simple-mode";
export const SIMPLE_TOLD_KEY = "kib-simple-mode-told";
const listeners = new Set<() => void>();
const read = (k: string): boolean => { try { return typeof window !== "undefined" && localStorage.getItem(k) === "1"; } catch { return false; } };
const write = (k: string, on: boolean) => { try { if (on) localStorage.setItem(k, "1"); else localStorage.removeItem(k); } catch { /* private window: nothing kept */ } listeners.forEach((f) => f()); };

export const simpleModeOn = (): boolean => read(SIMPLE_MODE_KEY);
export const setSimpleMode = (on: boolean): void => write(SIMPLE_MODE_KEY, on);
export const simpleModeTold = (): boolean => read(SIMPLE_TOLD_KEY);
export const setSimpleModeTold = (told: boolean): void => write(SIMPLE_TOLD_KEY, told);

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useSimpleMode = (): boolean => useSyncExternalStore(subscribe, simpleModeOn, () => false);
