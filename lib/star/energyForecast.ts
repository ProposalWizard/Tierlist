/**
 * WHERE YOUR ENERGY ENDS UP (walkthrough card M7, Harry, Dec 2026).
 *
 * The line under Low, Medium and High in a match: "65 left at 90'" if you
 * stay on that button, or "Empty at 77'" if it runs out first. Worked out
 * from the energy you have now, the minute, and what this competition costs
 * (energy.ts), so it moves as the match goes on. Sprinting costs extra and
 * is not guessed at.
 */
import { energyPerMinute, clampEnergy, ENERGY_MODES, type EnergyMode } from "./energy";

export interface EnergyForecast { text: string; tone: "good" | "low" | "empty" }

/** One button. `end` is the last minute of normal play it looks at (90, or 105/120 in extra time). */
export function energyForecast(energy: number, minute: number, mode: EnergyMode, factor = 1, end = 90): EnergyForecast {
  const now = clampEnergy(energy), perMin = energyPerMinute(mode, factor);
  if (now <= 0) return { text: "Empty", tone: "empty" };
  const left = now - Math.max(0, end - minute) * perMin;
  if (left <= 0 && perMin > 0) return { text: `Empty at ${Math.min(end, Math.floor(minute + now / perMin))}'`, tone: "empty" };
  const n = Math.max(1, Math.round(left));
  // In added time the 90 has gone: say what is left now, nothing more to work out.
  return { text: minute >= end ? `${n} left` : `${n} left at ${end}'`, tone: n < 50 ? "low" : "good" };
}

export function energyForecasts(energy: number, minute: number, factor = 1, end = 90): Record<EnergyMode, EnergyForecast> {
  return Object.fromEntries(ENERGY_MODES.map(m => [m, energyForecast(energy, minute, m, factor, end)])) as Record<EnergyMode, EnergyForecast>;
}
