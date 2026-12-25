/** What the phone remembers: your stars, where you were, and whether you want sound. */
export type Three = [boolean, boolean, boolean];
export interface Save { v: 1; stars: Record<string, Three>; /** levels whose three dares have been read out */ met: string[]; at: string; muted: boolean; kicks: number; pulled: boolean }
const KEY = "mind-the-window:v1";
const fresh = (): Save => ({ v: 1, stars: {}, met: [], at: "", muted: false, kicks: 0, pulled: false });
export function loadSave(): Save { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Save | null; return s && s.v === 1 ? { ...fresh(), ...s } : fresh(); } catch { return fresh(); } }
export function keep(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: this visit only */ } }
export const starsOf = (s: Save, id: string): Three => s.stars[id] ?? [false, false, false];
/** A level opens once the one before it has been done. */
export const isOpen = (s: Save, ids: string[], i: number) => i === 0 || starsOf(s, ids[i - 1]).some(Boolean) || starsOf(s, ids[i]).some(Boolean);
