/**
 * AGE (Harry, 25 Dec 2026, RUL-3D-016: "I think it's weird if 16 year olds look the same as 30 year olds").
 * Pure: no three.js. Test: tests/star/peopleAge.mts.
 *
 * Who he is (skull, nose, eyes, colours) comes from his id and never changes. Age is a second layer on top:
 *   ageLook(id, years, who)      how old he looks and what that does: 0 … 1 numbers, his body, his beard
 *   ageFace(face, id, years)     his face at that age (faceId.ts faceIdFor puts it on whenever it is told an age)
 *   beardForAge(beard, look)     the most facial hair he can have yet (weeks of growth go through this too)
 *   greyAt / hairlineAt          when his hair goes
 * The body is put on by ageBody.ts. HEIGHT is for scenes and places only: in a match every man keeps the one fixed
 * size (RUL-3D-006), so a body marked `fixedHeight` takes the width and not the height.
 * Everybody ages at his own rate, from his id; one in ten can grow a beard early.
 */
import { hashId } from "../style3d/toon/bodies";
import { FACE_LIMITS } from "../style3d/toon/faceLimits"; // not from faceId.ts: that brings the 3D people into the first download
import type { FaceId } from "../style3d/toon/faceId";

/** The body's scale at an age: across, up, front to back; the middle's own extra (0 none), front to back twice as much. */
export interface AgeBody { w: number; h: number; d: number; belly: number; /** the neck's extra length (a share of it) */ neck: number; /** arms, thighs and trunk taken in, metres */ slim: number; /** the shoulder joints moved in (a share) */ shoulder: number; /** 0 … 1 the head carried forward */ stoop: number }
export interface AgeLook {
  years: number;
  /** How old he looks (his own rate). */
  looks: number;
  /** 1 a boy of 16 … 0 filled out at 24. */
  young: number;
  /** 0 until 30 … 1 at 37: a leaner face, the first lines. */
  lean: number;
  /** 0 at 37 … 1 at 68. */
  old: number;
  /** 0 … 1 the weight put on since thirty (some never do). */
  heavy: number;
  /** How much beard he can grow: 0 none … 1 all of it. */
  beard: number;
  body: AgeBody;
}
export interface AgeWho { woman?: boolean; /** You: the ordinary rate, so your seasons show evenly. */ you?: boolean }

const unit = (id: string, what: string) => hashId(`${id}#age-${what}`) / 4294967296;
/** −1 … 1, more often near 0. */
const mid = (id: string, what: string) => unit(id, what) + unit(id, `${what}2`) - 1;
const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v));

export function ageLook(id: string, years: number, who: AgeWho = {}): AgeLook {
  // (his own rate: up to two years either way in his teens, four by the time he is sixty; it never runs backwards)
  const rate = who.you ? 0 : mid(id, "rate");
  const looks = years + rate * (2 + Math.max(0, years - 18) * 0.045);
  const young = 1 - ramp(16.5, 24.5, looks), lean = ramp(27.5, 35, looks), old = ramp(37, 68, looks);
  const early = !who.you && unit(id, "early") < 0.1 ? 3.5 : 0;
  const beard = who.woman ? 0 : ramp(16.5, 24, looks + early);
  const tall = who.you ? 0 : mid(id, "tall") * 0.014;
  const heavy = unit(id, "heavy") < (who.woman ? 0.7 : 0.6) ? ramp(28, 54, looks) * (0.55 + 0.45 * unit(id, "heavyk")) : 0;
  const w = who.woman ? 0.85 : 1;
    // (some women thicken at the waist from about 40, some hardly do)
    const stout = unit(id, "stout") < 0.68 ? 0.7 + 0.3 * unit(id, "stout2") : 0.15;
  return {
    years, looks, young, lean, old, heavy, beard,
    body: {
      w: 1 - 0.05 * w * young - 0.012 * (1 - ramp(24, 32, looks)) + 0.06 * heavy + (who.woman ? 0.07 * stout * ramp(38, 64, looks) : 0), d: 1 - 0.045 * w * young + 0.07 * heavy,
      h: 1 + tall - 0.034 * w * young - 0.018 * ramp(62, 80, looks),
      belly: 0.13 * heavy + (who.woman ? 0.3 * stout * ramp(40, 64, looks) : 0),
      neck: (who.woman ? 0.02 : 0.12) + 0.13 * w * young - 0.05 * heavy, slim: (who.woman ? 0.004 : 0.0105) * young, shoulder: 0.11 * w * young + 0.045 * ramp(50, 72, looks),
      stoop: ramp(46, 74, looks) * (0.3 + 0.7 * unit(id, "stoop")),
    },
  };
}

type Beard = Pick<FaceId, "beardStyle" | "beardCheek" | "beardChin" | "beardMous" | "beardDensity" | "beardLen" | "beardLine" | "beardStrap" | "beardSoul">;
const BARE: Beard = { beardStyle: "none", beardCheek: 0, beardChin: 0, beardMous: 0, beardDensity: 0, beardLen: 0, beardLine: 0, beardStrap: 0, beardSoul: 0 };
/** What a beard is on somebody this old: a faint moustache, then patchy stubble, then a short one, then as given. */
export function beardForAge<B extends Beard>(b: B, can: number): B {
  if (b.beardStyle === "none" || can >= 0.92) return b;
  if (can < 0.06) return { ...b, ...BARE };
  if (can < 0.3) return { ...b, beardStyle: "stubble", beardCheek: 0, beardChin: Math.min(b.beardChin, 0.35 * ramp(0.12, 0.3, can)), beardMous: Math.min(b.beardMous, 0.6), beardDensity: Math.min(b.beardDensity, 0.3), beardLen: 0, beardStrap: 0 };
  if (can < 0.65) return { ...b, beardStyle: b.beardStyle === "stubble" ? "stubble" : "heavyStubble", beardCheek: Math.min(b.beardCheek, 0.3 + can * 0.7), beardChin: Math.min(b.beardChin, 0.35 + can * 0.8), beardMous: Math.min(b.beardMous, 0.3 + can * 0.8), beardDensity: Math.min(b.beardDensity, 0.3 + 0.5 * can), beardLen: Math.min(b.beardLen, 0.12), beardLine: Math.min(b.beardLine, 0.3) };
  return { ...b, beardCheek: Math.min(b.beardCheek, 0.4 + 0.65 * can), beardLen: Math.min(b.beardLen, 0.3 + (can - 0.65) * 1.6), beardLine: Math.min(b.beardLine, 0.45) };
}
/** The biggest beard step (barber.ts: 0 clean … 4 full) he can grow at this age. */
export const beardStepCap = (can: number) => (can < 0.06 ? 0 : can < 0.3 ? 1 : can < 0.65 ? 2 : can < 0.92 ? 3 : 4);

/** How grey his hair is, 0 … 1 (some start at 27, some not before 37). */
export function greyAt(id: string, look: AgeLook): number {
  const from = 27 + 10 * unit(id, "grey");
  return Math.min(0.95, ramp(from, from + 24, look.looks) * (0.75 + 0.3 * unit(id, "greyk")));
}
/** The grey at his temples comes first. */
export function templeAt(id: string, look: AgeLook): number { const from = 25 + 10 * unit(id, "grey"); return ramp(from, from + 13, look.looks); }
/** His hairline: "as" he had it, "receding", or "thinning" on top; about half the men, from their late thirties on. */
export function hairlineAt(id: string, look: AgeLook): "as" | "receding" | "thinning" {
  if (unit(id, "line") > 0.62) return "as";
  const from = 30 + 18 * unit(id, "linefrom");
  return look.looks > from + 14 ? "thinning" : look.looks > from ? "receding" : "as";
}

/** His face at this age: the same bones, eyes and colours; softer and rounder when young, leaner, then lined and heavier. */
export function ageFace(f: FaceId, id: string, years: number, who: AgeWho = {}): FaceId {
  const a = ageLook(id, years, who), y = a.young, n = a.lean * (1 - a.old), o = a.old;
  const L = FACE_LIMITS, S = L.shape, s = f.shape;
  const g = who.woman ? 0.7 : 1;
  return {
    // (the beard first: it hands the whole face back, and last it undid everything below it for every grown man)
    ...(who.woman ? f : beardForAge(f, a.beard)), ageLook: a,
    // (a boy's eyes may go a little past a man's biggest)
    eyeUp: clamp(f.eyeUp * (1 + 0.3 * y - 0.1 * n - 0.16 * o), [L.eyeUp[0], L.eyeUp[1] + 0.0012 * y]), eyeW: clamp(f.eyeW * (1 + 0.09 * y - 0.03 * o), [L.eyeW[0], L.eyeW[1] + 0.0008 * y]), irisR: clamp(f.irisR * (1 + 0.1 * y), [L.irisR[0], L.irisR[1] + 0.0006 * y]),
    browT: clamp(f.browT * (1 - 0.42 * g * y), [L.browT[0] * (1 - 0.25 * y), L.browT[1] * (1 - 0.3 * y)]), browDensity: clamp(f.browDensity - 0.22 * y - 0.18 * o, [0.55, 1]),
    hood: Math.min(1, f.hood + 0.4 * o), socket: Math.min(1, f.socket * (1 - 0.6 * y) + 0.12 * n + 0.2 * o),
    underEye: Math.min(1, f.underEye * (1 - y) + 0.35 * a.lean + 0.6 * o),
    lipUp: clamp(f.lipUp * (1 - 0.25 * o), L.lipUp), lipLow: clamp(f.lipLow * (1 - 0.15 * o), L.lipLow), lipTone: f.lipTone * (1 - 0.22 * o),
    blush: Math.min(0.75, f.blush + 0.14 * y),
    temple: templeAt(id, a),
    age: Math.min(1, 0.62 * a.lean + 0.45 * ramp(36, 60, a.looks)),
    shape: {
      ...s,
      // (a boy's jaw and width have not come in yet: half of what will set him apart)
      jawW: clamp((s.jawW ?? 0) * (1 - 0.5 * y) - 0.05 * g * y + 0.03 * o + 0.012 * a.heavy, S.jawW), chinW: clamp((s.chinW ?? 0) * (1 - 0.4 * y) - 0.06 * g * y, S.chinW), chinLen: clamp((s.chinLen ?? 0) - 0.003 * y, S.chinLen),
      chinZ: clamp((s.chinZ ?? 0) - 0.0018 * g * y, S.chinZ),
      cheek: clamp((s.cheek ?? 0) - 0.0034 * y + 0.0042 * n, S.cheek), full: clamp((s.full ?? 0) * (1 - 0.6 * y) + 0.0024 * y - 0.0048 * n * (1 - a.heavy) + 0.0024 * o + 0.0034 * a.heavy, S.full),
      noseW: clamp((s.noseW ?? 0) - 0.14 * y + 0.1 * o, S.noseW), noseLen: clamp((s.noseLen ?? 0) - 0.0032 * y + 0.0036 * o, S.noseLen), noseBridge: clamp((s.noseBridge ?? 0) - 0.0015 * y, S.noseBridge),
      faceLen: clamp((s.faceLen ?? 0) - 0.0075 * y + 0.002 * o, S.faceLen), browRidge: clamp((s.browRidge ?? 0) - 0.0042 * g * y, S.browRidge),
      lips: clamp((s.lips ?? 0) - 0.15 * o, S.lips), ear: clamp((s.ear ?? 0) + 0.1 * o, S.ear),
      neckW: clamp((s.neckW ?? 0) - 0.1 * g * y + 0.03 * o, S.neckW), faceW: clamp((s.faceW ?? 0) * (1 - 0.4 * y) - 0.04 * n * (1 - a.heavy) + 0.02 * o + 0.02 * a.heavy, S.faceW), taper: clamp((s.taper ?? 0) - 0.03 * y, S.taper),
    },
  };
}
