/** True on a phone: the same width the rest of the site changes at. */
import { useSyncExternalStore } from "react";

const PHONE = "(max-width: 860px)";
export const useNarrow = () => useSyncExternalStore((f) => { const m = matchMedia(PHONE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(PHONE).matches);
