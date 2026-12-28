/**
 * THE GROUND AND THE WEATHER A MATCH'S 3D IS DRAWN IN (28 Dec 2026): how big the stands are comes from the home club's own
 * number of places (facilities.ts, so a club that builds seats gets its bigger ground), the wet pitch from the fixture's
 * own weather. Drawing only: nothing here reaches the engine.
 */
import type { CareerState, Fixture } from "./types";
import type { Conditions } from "./weather";
import type { MatchPlace } from "./style3d/real/bigMatch";
import { facilitiesFor } from "./facilities";
import { homeClubOf } from "./matchWeather";

/** Under SMALL places: a few steps and one little stand. Under MID: one tier all round. From there: the two-tier bowl. */
export const SMALL_UNDER = 8000, MID_UNDER = 26000;
export const groundSize = (places: number): MatchPlace["size"] => (places < SMALL_UNDER ? "small" : places < MID_UNDER ? "mid" : "big");
export const rainOf = (w: Conditions["weather"]): number => (w === "heavy" ? 1 : w === "rain" ? 0.6 : 0);

export function matchPlace(career: CareerState, fixture: Fixture, conditions: Conditions): MatchPlace {
  const home = homeClubOf(career, fixture); // "" = a national stadium
  return { size: home ? groundSize(facilitiesFor(career, home).stadiumCapacity) : "big", rain: rainOf(conditions.weather) };
}
