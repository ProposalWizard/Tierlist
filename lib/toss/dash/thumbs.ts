/** Made-up thumbs for Home for Tea: they only see what you see, and can only slide and pull. Used by tools/toss/dash.mts and tests/toss/dash.mts. */
import type { Kick } from "../types";
import { BINS, DARE, type Gap, home, lane, out } from "./course";
import type { Dash } from "./race";

export interface Thumb { /** steers round things */ looks: boolean; /** goes for his legs */ meg: boolean; kicks: Partial<Record<Gap["id"], Kick>>; /** seconds late */ late?: number }
const K = (power: number, yaw = 0): Kick => ({ power, yaw, sx: 0, sy: 0 });
export const THUMBS = {
  best: { looks: true, meg: true, kicks: { van: K(0.55), car: K(0.7), window: K(0.74) } } as Thumb,
  steady: { looks: true, meg: false, kicks: { window: K(0.74) } } as Thumb,
  kicker: { looks: true, meg: false, kicks: { van: K(0.55), car: K(0.7), window: K(0.74) } } as Thumb,
  asleep: { looks: false, meg: false, kicks: { window: K(0.74) } } as Thumb,
  wild: { looks: false, meg: false, kicks: { van: K(1, 0.5), car: K(0.1, -0.6), window: K(0.9, 0.3) } } as Thumb,
};
/** A clear way down the road. */
const WAY: [number, number][] = [[0, 0.85], [out(5.5), 0.3], [out(3), 0.3], [out(-0.5), -0.1], [out(-3), 0.1], [out(-6), 0.9], [out(-8), 1.9], [out(-11), 1.8], [out(-16), 1], [out(-19), 1.2], [out(-23), -0.3], [out(-30), 0], [home(-35), 0.3], [DARE.s - 6, 0.6]], BACK: [number, number][] = [[DARE.s + 3, 0.2], [home(-20), 0], [home(-15), -0.5], [home(-11), -0.35], [home(-9), -0.3], [home(-3), 0.2], [home(1), 0], [home(3), 0]];
export function dashThumb(t: Thumb) {
  let seen = -1, tries = -1; void BINS;
  return (d: Dash): { lane: number; kick?: Kick } => {
    const g = d.gap; let kick: Kick | undefined; if (g && d.aim() && t.kicks[g.id]) { if (seen < 0) seen = d.t; const ready = g.id === "window" ? d.mode === "stand" && d.t > seen + 0.5 : d.t > seen + 0.15; if (ready && tries !== d.tells.length) { kick = { ...t.kicks[g.id]! }; if (g.id === "window" && d.tries) { kick.yaw *= 0.5 ** d.tries; kick.power += (0.74 - kick.power) * (1 - 0.5 ** d.tries); } seen = -1; tries = d.tells.length; } } else if (!g) seen = -1;
    if (!t.looks) return { lane: 0.4, kick }; const s = d.sb + 1.2, off = -DARE.x; if (s > DARE.s - 6 && s < DARE.s + 2.4) return { lane: t.meg ? off : off + 1.15, kick }; return { lane: s < DARE.s ? lane(WAY, s) : lane(BACK, s), kick };
  };
}
