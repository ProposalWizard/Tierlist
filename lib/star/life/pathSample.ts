/**
 * A career that has met its stories (job W, test page only): `seasons` seasons of the story world with every
 * reply picked by the dice, so the end-of-career path tree (careerPath.ts) has something to draw on
 * /star-life-dev?path=1. Stories are off in real careers; nothing here reaches one.
 */
import type { CareerState } from "../types";
import { arcMoment } from "./arcs";
import { autoBeat } from "./talk";
import { rollMatch, turnWeek, weekMoments } from "./sim";

export function storySample(c0: CareerState, seasons: number, rng: () => number): CareerState {
  let c = c0;
  const pick = (n: number) => Math.floor(rng() * n);
  for (let w = 0; w < seasons * 46; w++) {
    c = turnWeek(c, rng);
    const facts = rollMatch(rng);
    for (const m of [...weekMoments(c)]) {
      const r = arcMoment(c, m, { rng, facts });
      c = r.career;
      for (const sc of r.screens) { const a = autoBeat(c, sc.arc, sc.beat, { rng, facts, pick }); if (a) c = a.career; }
      for (const o of r.offers) if (rng() < 0.6) { const a = autoBeat(c, o.arc, o.beat, { rng, facts, pick }); if (a) c = a.career; }
    }
  }
  return c;
}
