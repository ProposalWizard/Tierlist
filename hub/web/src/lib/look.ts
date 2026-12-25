/** Light, dark or whatever the device is set to. Kept on this device. */
export type Look = "auto" | "light" | "dark";
const KEY = "hub-look";
export const lookNow = (): Look => { try { const v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : "auto"; } catch { return "auto"; } };
export function setLook(l: Look) { try { if (l === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, l); } catch { /* private window */ } wear(l); }
export function wear(l: Look = lookNow()) { const r = document.documentElement; if (l === "auto") delete r.dataset.look; else r.dataset.look = l; }

/** A small thing remembered on this device: the last profile, a folded side bar. */
export const keep = { get: (k: string): string | null => { try { return localStorage.getItem(`hub-${k}`); } catch { return null; } }, set: (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(`hub-${k}`); else localStorage.setItem(`hub-${k}`, v); } catch { /* private window */ } } };
