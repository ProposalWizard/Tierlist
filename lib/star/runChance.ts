/**
 * THE CHANCE A RUN WITH THE BALL STARTS FROM, IN A MATCH (Harry, 2 Jan 2027: "Put it in matches"; RUL-3D-053).
 *
 * One of the match's own chances, made the way every other is (chanceMaker.ts), from well outside the box with grass in front
 * (carry.ts roomToRun). Nobody is placed by hand here. Of 500 of each kind, 368 midfield passes and 165 build-ups have the room
 * (2 Jan 2027), so it is found in two or three goes.
 */
import type { Scenario, ScenarioKind } from "./canvasEngine";
import { makeChance, type MakeChanceOptions } from "./chanceMaker";
import { roomToRun } from "./carry";
import { offlineDevPlayEnabled } from "./devMode";

const KINDS: readonly ScenarioKind[] = ["midfield_pass", "buildup", "through_ball", "buildup", "midfield_pass", "long_range"];

/** Null only if none of `goes` had the room (then the match serves its older run). */
export function runChance(rng: () => number, strength: MakeChanceOptions["strength"], formation: MakeChanceOptions["formation"] = null, goes = 40): Scenario | null {
  const from = Math.floor(rng() * KINDS.length);
  for (let i = 0; i < goes; i++) {
    const { sc } = makeChance({ source: { from: "kind", kind: KINDS[(from + i) % KINDS.length] }, rng, strength, formation, memory: null });
    if ((sc.facing ?? "up") === "up" && roomToRun(sc)) return sc;
  }
  return null;
}

/** Test copies only, never the live site: `?dribbles=1` makes every open-play chance of a match a run, so it can be tried without waiting for one. */
export function everyChanceRuns(): boolean {
  if (typeof window === "undefined" || !(process.env.NEXT_PUBLIC_KIB_TEST_BUILD === "1" || offlineDevPlayEnabled())) return false;
  return new URLSearchParams(window.location.search).get("dribbles") === "1";
}
