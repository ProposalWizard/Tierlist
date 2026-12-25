/** READ THE GAME: what is kept on this device. Nothing leaves it. */
import { cardsOf, OLD, ROUNDS, SKILLS, type Round, type Skill } from "./kinds";

export interface Save {
  v: 1;
  /** finished daily tests, by number: the five marks */
  days: Record<string, number[]>;
  /** what those five rounds were (missing on tests from before the mix: OLD) */
  kinds: Record<string, Round[]>;
  /** a daily test you left half way: the marks so far */
  half: { n: number; pts: number[]; mix?: 2 } | null;
  /** next extra test */
  practice: number;
  /** extra tests: total mark and how many, for each skill */
  more: Partial<Record<Skill, [number, number]>>; tests: number;
  sound: boolean;
  /** the name on your dares */
  me: string;
}
const KEY = "kib-read-the-game";
export const fresh = (): Save => ({ v: 1, days: {}, half: null, practice: 1, more: {}, tests: 0, kinds: {}, sound: true, me: "" });
/** A save from the first version keeps its days, streak and name. Its half-played test had other questions, so that starts again. */
export function bring(s: Partial<Save> & { extra?: Record<string, [number, number]> }): Save {
  const n: Save = { ...fresh(), ...s }; if (n.half && n.half.mix !== 2) n.half = null;
  if (s.extra && !s.more) { n.more = {}; "BPDKS".split("").forEach((k, i) => { const e = s.extra![k]; if (!e?.[1]) return; const o = n.more[OLD[i].skill] ?? [0, 0]; n.more[OLD[i].skill] = [o[0] + e[0], o[1] + e[1]]; }); n.tests = s.extra.B?.[1] ?? 0; }
  delete (n as { extra?: unknown }).extra; return n;
}
export function readSave(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s?.v === 1) return bring(s);
  } catch { /* private mode or a broken save: start again */ }
  return fresh();
}
export function writeSave(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* full or blocked: the game still plays */ } }
export const sum = (p: number[]) => p.reduce((a, b) => a + b, 0);
/** Tests in a row up to today, or yesterday if today's is still to do. */
export function streak(s: Save, today: number): number { let d = s.days[today] ? today : today - 1, n = 0; while (d > 0 && s.days[d]) { n++; d--; } return n; }
/** The five rounds of a day you played: names and skills. */
export const daySkills = (s: Save, n: number | string): { title: string; skill: Skill }[] => (s.kinds[n] ? s.kinds[n].map((k) => ROUNDS[k] ?? OLD[0]) : OLD);
/** Your average out of 100 in each skill, over everything you have played; null = not tried yet. */
export function skills(s: Save): (number | null)[] {
  return SKILLS.map((k) => { let [t, n] = s.more[k] ?? [0, 0]; for (const [d, p] of Object.entries(s.days)) daySkills(s, d).forEach((r, i) => { if (r.skill === k) { t += p[i] ?? 0; n++; } }); return n ? Math.round(t / n) : null; });
}
/** Your average test, out of 500. */
export const average = (s: Save) => { let t = 0, n = 0; for (const p of Object.values(s.days)) { t += sum(p); n += 5; } for (const e of Object.values(s.more)) { t += e[0]; n += e[1]; } return n ? (t / n) * 5 : 0; };
export const played = (s: Save) => Object.keys(s.days).length + s.tests;
/** A finished test goes in the book. */
export function finish(s: Save, daily: boolean, n: number, pts: number[]): Save {
  const kinds = cardsOf(n, daily).map((c) => c.kind); if (daily) return s.days[n] ? { ...s, half: null } : { ...s, days: { ...s.days, [n]: pts }, kinds: { ...s.kinds, [n]: kinds }, half: null };
  const more = { ...s.more }; kinds.forEach((k, i) => { const o = more[ROUNDS[k].skill] ?? [0, 0]; more[ROUNDS[k].skill] = [o[0] + pts[i], o[1] + 1]; }); return { ...s, more, tests: s.tests + 1, practice: Math.max(s.practice, n + 1) };
}
