/** What the phone remembers: your stars, where you were, and whether you want sound. */
import { ALL_OPEN, GATE, LEVELS, WORLDS, worldOf } from "../../lib/toss/worlds";
export type Three = [boolean, boolean, boolean];
export interface Save { v: 1; stars: Record<string, Three>; /** levels whose three dares have been read out */ met: string[]; at: string; muted: boolean; /** the hidden buttons you have hit (lib/toss/secrets.ts) */ found: string[]; kicks: number; pulled: boolean }
const KEY = "mind-the-window:v1";
const fresh = (): Save => ({ v: 1, stars: {}, met: [], at: "", muted: false, found: [], kicks: 0, pulled: false });
export function loadSave(): Save { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Save | null; return s && s.v === 1 ? { ...fresh(), ...s } : fresh(); } catch { return fresh(); } }
export function keep(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: this visit only */ } }
export const starsOf = (s: Save, id: string): Three => s.stars[id] ?? [false, false, false];
export const starsIn = (s: Save, w: number) => WORLDS[w].levels.reduce((n, l) => n + starsOf(s, l.id).filter(Boolean).length, 0);
/** A level opens once the one before it has been done; a world opens with a few stars from the one before. */
export function isOpen(s: Save, i: number): boolean {
  const l = LEVELS[i]; if (!l) return false; if (i === 0 || starsOf(s, l.id).some(Boolean)) return true; const w = worldOf(l), first = WORLDS[w].levels[0] === l;
  if (ALL_OPEN && w > 0) return true; return first ? starsIn(s, w - 1) >= GATE : starsOf(s, LEVELS[i - 1].id).some(Boolean);
}
