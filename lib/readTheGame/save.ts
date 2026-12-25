/** READ THE GAME: what is kept on this device. Nothing leaves it. */
import { ORDER, type Kind } from "./moment";

export interface Save {
  v: 1;
  /** finished daily tests, by number: the five marks */
  days: Record<string, number[]>;
  /** a daily test you left half way: the marks so far */
  half: { n: number; pts: number[] } | null;
  /** next extra test */
  practice: number;
  /** extra tests: total mark and how many, for each kind of question */
  extra: Record<Kind, [number, number]>;
  sound: boolean;
  /** the name on your dares */
  me: string;
}
const KEY = "kib-read-the-game";
export const fresh = (): Save => ({ v: 1, days: {}, half: null, practice: 1, extra: { B: [0, 0], P: [0, 0], D: [0, 0], K: [0, 0], S: [0, 0] }, sound: true, me: "" });
export function readSave(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s?.v === 1) return { ...fresh(), ...s, extra: { ...fresh().extra, ...s.extra } };
  } catch { /* private mode or a broken save: start again */ }
  return fresh();
}
export function writeSave(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* full or blocked: the game still plays */ } }
export const sum = (p: number[]) => p.reduce((a, b) => a + b, 0);
/** Tests in a row up to today, or yesterday if today's is still to do. */
export function streak(s: Save, today: number): number { let d = s.days[today] ? today : today - 1, n = 0; while (d > 0 && s.days[d]) { n++; d--; } return n; }
/** Your average out of 100 in each skill, over everything you have played; null = not tried yet. */
export function skills(s: Save): (number | null)[] {
  return ORDER.map((k, i) => { let [t, n] = s.extra[k]; for (const p of Object.values(s.days)) { t += p[i] ?? 0; n++; } return n ? Math.round(t / n) : null; });
}
export const played = (s: Save) => Object.keys(s.days).length + s.extra.B[1];
