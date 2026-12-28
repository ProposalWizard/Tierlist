/**
 * COMING OFF (walkthrough card M9, Harry, Dec 2026): what the fourth official's
 * board says when the manager takes you off, and the warning before it.
 * Words and names only: who comes off, and when, is still selection.ts hookCheck.
 */
import type { CareerState, Fixture } from "./types";
import type { HookReason } from "./selection";
import { energyPerMinute, type EnergyMode } from "./energy";
import { formationOf } from "./formations";
import { matchdayFor, resolveLineupFor, type SheetPlayer } from "./teamsheet";

export interface SubBoardInfo { minute: number; yourNumber: number; on: { number: number; name: string } | null; title: string; text: string }

const LINE: Record<string, number> = { GK: 0, CB: 1, LB: 1, RB: 1, LWB: 1, RWB: 1, CDM: 2, CM: 2, CAM: 2, LM: 3, RM: 3, LW: 3, RW: 3, CF: 4, ST: 4 };

/** The best man on your bench for your position: the same role first, then the nearest line. Never the keeper. */
export function pickReplacement<T extends Pick<SheetPlayer, "role" | "overall">>(bench: T[], position: string): T | null {
  const mine = LINE[position] ?? 4;
  const cost = (p: T) => (p.role === position ? 0 : 10 + 10 * Math.abs((LINE[p.role] ?? 4) - mine)) - (p.overall ?? 60) / 100;
  return bench.filter(p => p.role !== "GK").sort((a, b) => cost(a) - cost(b))[0] ?? null;
}

/** A team-mate's number. The game has no real ones, so a man keeps one made from his id: the same every match, never yours. */
export function mateNumber(id: string, yours: number): number {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const n = 12 + (h % 24);
  return n === yours ? n + 24 : n;
}

/** The man who comes on for you, off the same sheet the team sheets show. Null when there is no bench to read. */
export function replacementFor(career: CareerState, fixture: Fixture, yours: number): { number: number; name: string } | null {
  if (fixture.kind === "international" && !(career.externalSquads ?? []).some(s => s.club === fixture.opponent)) return null;
  try {
    const saved = resolveLineupFor(career, career.player.club);
    const xi = saved && saved.xi.some(Boolean) ? { formation: formationOf(saved.formation), xi: saved.xi } : undefined;
    const md = matchdayFor(career, fixture, true, undefined, saved?.bench, xi);
    const p = pickReplacement((md.home.yours ? md.home : md.away).bench.filter(b => !b.isYou), career.player.position);
    return p ? { number: mateNumber(p.id, yours), name: p.short } : null;
  } catch { return null; }
}

/** Why, in plain words, and what to do about it. */
export function subWords(a: {
  reason: HookReason; planned?: boolean; energy: number; mode: EnergyMode; factor: number;
  /** Your energy when you came on, and how many minutes were left then. */
  startEnergy: number; minutesToPlay: number; rating: number; lead: number;
}): { title: string; text: string } {
  if (a.planned) return { title: "A planned change", text: "The manager wants a look at someone else." };
  if (a.reason === "rested") return { title: "Job done", text: `You are ${a.lead} goals up, so the manager saves your legs for the next match.` };
  if (a.reason === "form") return { title: "The manager wants a change", text: `Your rating was ${a.rating.toFixed(1)}. A goal, an assist or good passes keep you on.` };
  const name = { low: "Low", medium: "Medium", high: "High" }[a.mode];
  const e = Math.round(a.energy);
  const was = e <= 0 ? `You ran on ${name} and hit empty.` : `You ran on ${name} and had ${e} energy left.`;
  const lasts = (m: EnergyMode) => a.startEnergy - energyPerMinute(m, a.factor) * a.minutesToPlay >= 25;
  const tip = a.mode === "high" && lasts("medium") ? "Medium would have lasted the match."
    : a.mode !== "low" && lasts("low") ? "Low would have lasted the match."
      : "Start fresher next time: days off fill you up.";
  return { title: "Your legs have gone", text: `${was} ${tip}` };
}

/** The line in the commentary when your energy drops under the point where the risk starts. */
export function tiredWarning(floor: number, mode: EnergyMode): string {
  return mode === "low" ? `Under ${floor} energy. The manager may take you off.`
    : `Under ${floor} energy. Slow down or the manager may take you off.`;
}
