"use client";
import { useSyncExternalStore } from "react";

/** A computer, or a big tablet on its side: room for the groups and the open page side by side. */
const WIDE = "(min-width: 900px) and (min-aspect-ratio: 1/1)";
const subscribe = (f: () => void) => { const m = window.matchMedia(WIDE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
export const useMediaWide = () => useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);
