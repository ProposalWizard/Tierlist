/**
 * THE CROWD'S CAST (pure; docs/plans/CROWD.md). Who sits or stands in each spot of a crowd: a man, a woman or a
 * kid, which of a few baked looks (the far cards) he is, which clip he plays and from where in it. Everyone is
 * invented: a seeded id goes into the people presets (lib/star/people), so the same seed is the same crowd.
 *
 * Two tiers share one cast. The near spots are real people (Tier A, ./people.ts); every spot behind them is a
 * card cut from a baked picture of one of the same people (Tier B, ./cards.ts). A card's look is a VARIANT: one
 * of a handful of people baked once at load, in the spot's colour group.
 */
import { guardRand } from "../guardOfHonour";
import type { WomanBody } from "../people/women";
import type { Quality3d } from "../three3d/quality";

export type CrowdKind = "man" | "woman" | "kid";
export type CrowdPose = "stand" | "sit";
/** What a whole crowd is doing (a scene sets it as its moments come). */
export type CrowdMood = "idle" | "clap" | "cheer";
/** How a crowd is dressed: fans (the group's colours on a casual set) or smart (suits, blazers, a gown). */
export type CrowdDress = "fan" | "smart";

/** One place a person can be: the floor under his feet (or under his chair), the way he faces (yaw, radians:
 *  0 faces +z, as every person's rest does), standing or sat, and his colour group (a scene's `groups`). */
export interface CrowdSpot { x: number; y: number; z: number; yaw: number; pose?: CrowdPose; group?: number }

/** A colour group: the shirt and trim fans wear (a club's), or smart dress. */
export interface CrowdGroup { shirt: string; trim: string }

export interface CrowdMix {
  /** Share of women (0..1) and of kids (0..1); the rest are men. */
  women: number;
  kids: number;
}

/** How many real people and baked looks a tier affords (the cost table in docs/plans/CROWD.md). */
export interface CrowdBudget {
  /** Real people (Tier A) at most. */
  near: number;
  /** Baked looks (people photographed for the cards), per colour group. */
  variants: number;
  /** A card's cell in the baked picture, pixels (width; height is twice it). */
  cell: number;
  /** Body files a crowd may add to what the scene already loads (each is one more picture on the chip:
   *  5.3 MB plain, about 1.3 MB as a phone's packed twin): new men's heads, women's and kids' bodies. */
  newHeads: number;
  women: readonly WomanBody[];
  kids: readonly ("k1")[];
  /** Real people further than this from the camera draw their lighter triangles (world3d/farBodies.ts). */
  coarseM: number;
  /** ...which stay this close to their own shape, in metres (their clothes, their heads). */
  fit: { off: number; head: number; chest: number };
}
export const CROWD_BUDGET: Record<Quality3d, CrowdBudget> = {
  low: { near: 10, variants: 4, cell: 48, newHeads: 0, women: ["w1"], kids: [], coarseM: 3, fit: { off: 0.016, head: 0.005, chest: 0.003 } },
  medium: { near: 18, variants: 6, cell: 56, newHeads: 1, women: ["w1"], kids: ["k1"], coarseM: 5, fit: { off: 0.012, head: 0.004, chest: 0.002 } },
  high: { near: 28, variants: 8, cell: 64, newHeads: 2, women: ["w1", "w2"], kids: ["k1"], coarseM: 7, fit: { off: 0.008, head: 0.003, chest: 0.002 } },
};

export interface CrowdMember {
  /** A stable id (people presets read it): crowd-<seed>-<n>. */
  id: string;
  kind: CrowdKind;
  /** The clip loop's start, 0..1 of the clip, and the card's clap timing, 0..1. */
  phase: number;
  /** The clip's speed (0.9 .. 1.1): nobody claps on the same beat. */
  rate: number;
  /** Cards only: the look baked for his group (0 .. variants-1), and drawn mirrored. */
  variant: number;
  flip: boolean;
  /** Cards only: a touch lighter or darker (0.88 .. 1.08), so a stand of the same few looks reads as many. */
  shade: number;
}

/** The kind of person at a spot (a kid never in smart dress: the awards and the Ballon d'Or are grown-ups). */
export function kindFor(seed: number, n: number, mix: CrowdMix, dress: CrowdDress): CrowdKind {
  const r = guardRand(seed, n, 901);
  if (dress === "fan" && r < mix.kids) return "kid";
  if (r < mix.kids + mix.women) return "woman";
  return "man";
}

/** Every spot's person (the same seed, the same crowd). */
export function castCrowd(seed: number, count: number, o: { mix: CrowdMix; dress: CrowdDress; variants: number }): CrowdMember[] {
  const out: CrowdMember[] = [];
  for (let n = 0; n < count; n++) {
    out.push({
      id: `crowd-${seed}-${n}`,
      kind: kindFor(seed, n, o.mix, o.dress),
      phase: guardRand(seed, n, 902),
      rate: 0.9 + guardRand(seed, n, 903) * 0.2,
      variant: Math.floor(guardRand(seed, n, 904) * o.variants) % Math.max(1, o.variants),
      flip: guardRand(seed, n, 905) < 0.5,
      shade: 0.88 + guardRand(seed, n, 906) * 0.2,
    });
  }
  return out;
}

/** The baked looks for one colour group: who each variant is (a man, a woman or a kid, by the same mix). */
export function variantKinds(seed: number, group: number, variants: number, mix: CrowdMix, dress: CrowdDress): CrowdKind[] {
  const out: CrowdKind[] = [];
  // spread evenly, not by chance: with 4 looks a 20% share of women is still one woman
  const w = Math.round(variants * mix.women), k = dress === "fan" ? Math.round(variants * mix.kids) : 0;
  for (let v = 0; v < variants; v++) out.push(v < w ? "woman" : v < w + k ? "kid" : "man");
  // shuffled by the seed, so look 0 is not always a woman
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(guardRand(seed + group, i, 907) * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/**
 * Which spots get real people: the `near` spots nearest the camera's usual place (`focus`), never a spot the
 * scene marks off. Returns their indexes, nearest first.
 */
export function nearSpots(spots: readonly CrowdSpot[], focus: readonly [number, number, number], near: number, skip?: (s: CrowdSpot, i: number) => boolean): number[] {
  const d = spots.map((s, i) => ({ i, d: Math.hypot(s.x - focus[0], s.y - focus[1], s.z - focus[2]) }));
  return d.filter(({ i }) => !skip?.(spots[i], i)).sort((a, b) => a.d - b.d).slice(0, Math.max(0, near)).map(({ i }) => i);
}

/** The cells of a baked picture: variants x frames x angles, laid out in rows of `cols`. */
export function atlasLayout(cells: number, cell: number, maxW = 2048): { cols: number; rows: number; w: number; h: number; cw: number; ch: number } {
  const cw = cell, ch = cell * 2;
  let best: { cols: number; rows: number; w: number; h: number; cw: number; ch: number } | null = null;
  // the smallest picture (power-of-two sides, at most maxW a side) that holds every cell; squarer on a tie
  for (let w = 256; w <= maxW; w *= 2) {
    const cols = Math.floor(w / cw);
    const rows = Math.ceil(cells / cols);
    let h = 64;
    while (h < rows * ch) h *= 2;
    if (h > maxW) continue;
    const better = !best || w * h < best.w * best.h || (w * h === best.w * best.h && Math.max(w, h) < Math.max(best.w, best.h));
    if (better) best = { cols, rows, w, h, cw, ch };
  }
  if (best) return best;
  const cols = Math.floor(maxW / cw);
  return { cols, rows: Math.ceil(cells / cols), w: maxW, h: maxW, cw, ch };
}

/** The baked picture's memory on the graphics chip, bytes (RGBA8 plus its mip levels). */
export const atlasBytes = (w: number, h: number) => Math.round(w * h * 4 * 4 / 3);

/** Which side of the crowd the camera sees: the front half (stands), the back half (an audience seen from
 *  behind), "rear" (three angles round his back only: an audience the camera stays behind) or every side. */
export type CardSide = "front" | "back" | "rear" | "full";

/** Card angles: the view from straight in front (0) round to his side or back, degrees, evenly spaced. */
export function cardAngles(side: CardSide): { a0: number; step: number; n: number } {
  return side === "full" ? { a0: -180, step: 45, n: 8 } : side === "back" ? { a0: 90, step: 45, n: 5 } : side === "rear" ? { a0: 135, step: 45, n: 3 } : { a0: -90, step: 45, n: 5 };
}

/** The angle index a card shows: his facing against the line to the camera (radians), mirrored when flipped. */
export function angleIndex(rel: number, a: { a0: number; step: number; n: number }, flip = false): number {
  let deg = (rel * 180) / Math.PI;
  if (flip) deg = -deg;
  deg = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a.n === 8) return ((Math.round((deg - a.a0) / a.step) % 8) + 8) % 8;
  // a half set: measured from its own middle (the back half's middle is 180, across the -180/180 seam)
  const c = a.a0 + (a.step * (a.n - 1)) / 2;
  const d = ((deg - c + 180) % 360 + 360) % 360 - 180;
  return Math.max(0, Math.min(a.n - 1, Math.round((d + c - a.a0) / a.step)));
}

/**
 * An eruption (a goal celebration's beats): from each beat, each fan a moment later by his own `phase` (0..1),
 * the crowd leaps and lands together for a couple of seconds, most with both arms up. -> how high he is off his
 * step (0..1 of the leap) and whether his arms are up. The cards' shader says the same sum (cards.ts VERT).
 */
export function erupt(beats: readonly number[], t: number, phase: number): { lift: number; up: boolean } {
  let lift = 0, on = 0;
  for (const b of beats) {
    const a = t - b - phase * 0.3;
    if (a <= 0 || a >= 2.6) continue;
    lift = Math.max(lift, Math.max(0, Math.sin(a * 11)) * Math.exp(-a * 0.8));
    on = 1;
  }
  return { lift, up: on > 0 && (phase * 7) % 1 > 0.22 };
}
