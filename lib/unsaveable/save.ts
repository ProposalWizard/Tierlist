/** UNSAVEABLE: what is kept on this device. Nothing leaves it. */
export interface Played { pts: number; goals: number; lines: number; keys: (string | null)[] }
export interface Half { n: number; ms: number; keys: (string | null)[] }
export interface Save {
  v: 1;
  /** finished daily matches, by number */
  days: Record<string, Played>;
  /** a daily match you left half way */
  half: Half | null;
  /** next extra match */
  practice: number;
  /** "Play on": board -> [stars, best points] */
  ladder: Record<string, [number, number]>;
  /** every player you have scored with: key -> [name, best tier 0-4, times] */
  book: Record<string, [string, number, number]>;
  sound: boolean;
  /** the name on your challenges */
  me: string;
}
const KEY = "kib-unsaveable";
export const fresh = (): Save => ({ v: 1, days: {}, half: null, practice: 1, ladder: {}, book: {}, sound: true, me: "" });
export function readSave(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s?.v === 1) return { ...fresh(), ...s };
  } catch { /* private mode or a broken save: start again */ }
  return fresh();
}
export function writeSave(s: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* full or blocked: the game still plays */ }
}
/** Matches in a row up to today, or yesterday if today's is still to play. */
export function streak(s: Save, today: number): number {
  let d = s.days[today] ? today : today - 1, n = 0;
  while (d > 0 && s.days[d]) { n++; d--; }
  return n;
}
export const bestScore = (s: Save) => Object.values(s.days).reduce((m, d) => Math.max(m, d.pts), 0);
