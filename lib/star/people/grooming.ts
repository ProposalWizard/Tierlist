/**
 * HAIR AND BEARDS OVER THE WEEKS (25 Dec 2026; Harry: "the whole hair growth thing we had just doesn't really exist").
 *
 *   beardAt(weeks)        what a beard looks like this many weeks after a clean shave: a shadow, stubble, a short beard that
 *                         stands off the face (beardShell.ts), a full one. Every week is a little longer than the last.
 *   groomOf(id, week)     a team-mate's or a manager's own habits: how often he has his hair cut, how he keeps his beard,
 *                         and so how grown out he is THIS week. Worked out from his name and the week; nothing is saved.
 *
 * The week is the career's own counter across seasons (barber.ts absWeek), handed on with your own hair
 * (bodies.ts setToonYou → setPeopleWeek), so every place that dresses people has it. Pure: no React, no three.js.
 */
import type { FaceId } from "../style3d/toon/faceId";

export type BeardFields = Pick<FaceId, "beardStyle" | "beardCheek" | "beardChin" | "beardMous" | "beardDensity" | "beardLen" | "beardLine" | "beardStrap" | "beardSoul">;
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
/** [weeks since a clean shave, length, how solid, how high up the cheek]. Under 0.3 long it is painted; from there it stands off the face. */
const BEARD_BY_WEEK = [[0, 0, 0, 0.45], [1, 0, 0.5, 0.52], [2, 0.1, 0.78, 0.52], [3, 0.15, 0.88, 0.5], [4, 0.19, 0.94, 0.47], [4.8, 0.3, 0.8, 0.46], [6, 0.4, 0.88, 0.47], [8, 0.62, 0.95, 0.54], [12, 0.98, 1, 0.64], [20, 1.55, 1, 0.75], [30, 1.8, 1, 0.8]] as const;

export function beardAt(weeks: number): BeardFields {
  const w = Math.max(0, weeks), T = BEARD_BY_WEEK;
  const none: BeardFields = { beardStyle: "none", beardCheek: 0, beardChin: 0, beardMous: 0, beardDensity: 0, beardLen: 0, beardLine: 0, beardStrap: 0, beardSoul: 0 };
  if (w < 0.5) return none;
  let k = 1; while (k < T.length - 1 && T[k][0] < w) k++;
  const a = T[k - 1], b = T[k], t = (w - a[0]) / (b[0] - a[0]);
  const len = mix(a[1], b[1], t);
  return { beardStyle: len >= 0.85 ? "full" : len >= 0.3 ? "boxed" : len >= 0.12 ? "heavyStubble" : "stubble", beardCheek: 1, beardChin: 1, beardMous: 1, beardDensity: mix(a[2], b[2], t), beardLen: len, beardLine: mix(a[3], b[3], t), beardStrap: 0, beardSoul: len >= 0.3 ? 1 : 0 };
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = (id: string, what: string, n: number) => hash(`${id}#${what}`) % n;

export interface Groom {
  /** Weeks between his haircuts, and since the last one. */
  every: number; hairWeeks: number;
  /** How much longer than he likes it his beard is (1 as he keeps it), or, on a shaved face, weeks since the razor. */
  beardGrow: number; shaveWeeks: number;
}
/** His own habits and where he is in them this week. Managers go to the barber more often than players. */
export function groomOf(id: string, week: number, role = "player"): Groom {
  const loose = role === "player" && pick(id, "loose", 7) === 0;                 // one in seven lets it grow
  const every = loose ? 14 + pick(id, "every", 5) : role === "player" ? 3 + pick(id, "every", 6) : 3 + pick(id, "every", 4);
  const hairWeeks = (week + pick(id, "phase", 97)) % every;
  const trim = 2 + pick(id, "trim", 4), since = (week + pick(id, "trimAt", 89)) % trim;
  // most shaved men shave every day; one in four lets it go a week or two
  const lazy = pick(id, "razor", 4) === 0 ? (week + pick(id, "razorAt", 83)) % 3 : 0;
  return { every, hairWeeks, beardGrow: 1 + 0.09 * since, shaveWeeks: lazy };
}
/** A look's beard this week: a bare face may have a day or two on it, a beard is a little longer until he trims it. */
export function beardThisWeek(b: BeardFields, g: Groom): BeardFields {
  if (b.beardStyle === "none") return g.shaveWeeks ? beardAt(g.shaveWeeks) : b;
  if (b.beardLen < 0.3) return { ...b, beardDensity: Math.min(0.8, b.beardDensity * g.beardGrow) };
  return { ...b, beardLen: Math.min(1.5, b.beardLen * g.beardGrow) };
}

// ── The week it is ──
let week: number | null = null;
/** The career's week (bodies.ts setToonYou calls it); null: nobody's hair has grown (test pages, the first screen). */
export function setPeopleWeek(w: number | null | undefined): void { week = typeof w === "number" && Number.isFinite(w) ? Math.max(0, Math.round(w)) : null; }
export const peopleWeek = (): number | null => week;
