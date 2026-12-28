// Squad generation and helper utilities for the star career mode.
// Generates a realistic named squad for each club and provides pickers
// used during match resolution to assign goal/assist credit to named players.

import { mulberry32 } from "./season";
import { fakeFaceFor } from "./fakeFaces";
import type { SquadPlayer } from "./types";

// No famous players' names here (Harry, 25 Dec 2026: "no real stars"; a playtest
// had Mbappe on both sides in the sixth level). Swap a name in place, never
// reorder: the seed picks by position, so everyone else keeps his name. The two
// lists must not spell a real star between them either (Ruben + Dias; card L2,
// tests/star/inventedNames.mts).
export const FIRST_NAMES = [
  "Jack", "Harry", "Ryan", "Tom", "James", "Charlie", "Oliver", "Luke", "George",
  "Mason", "Marcus", "Jordan", "Theo", "Emre", "Kai", "Luca", "Bruno", "Flavio",
  "Carlos", "Diego", "Pablo", "Sergio", "Alexis", "Pierre", "Antoine", "Oumar",
  "Ibrahim", "Moussa", "Mamadou", "Mohamed", "Rayan", "Roberto", "Andres",
  "Killian", "Vitor", "Rodrigo", "Ivan", "Victor", "Christian", "Wilfried",
  "Ruben", "Davi", "Bento", "Raphael", "Gabriel", "Eddie", "Callum", "Ben",
];

export const LAST_NAMES = [
  "Smith", "Jones", "Williams", "Brown", "Taylor", "Anderson", "Wright", "Walker",
  "Clarke", "Mitchell", "Barrett", "Nkrumah", "Traore", "Diallo", "Ba", "Coulibaly",
  "Silva", "Santos", "Costa", "Ferreira", "Rodrigues", "Garcia", "Martinez", "Lopez",
  "Heredia", "Moreno", "Solano", "Gomez", "Mendoza", "Diop", "Sanogo", "Sylla",
  "Savin", "Kovac", "Petrov", "Marlow", "Hartmann", "Weber", "Stanton", "Saleh",
  "Fonseca", "Mbaye", "Duarte", "Carvalho", "Osei", "Watson", "Wilkes", "Tully",
];

// Squad layout: first 12 are the regular starting rotation, rest are depth/bench.
const SQUAD_POSITIONS: Array<SquadPlayer["position"]> = [
  "GK", "CB", "CB", "RB", "LB",
  "CDM", "CM", "CM",
  "RW", "LW", "CAM",
  "ST",
  // Bench / depth (indices 12-19)
  "GK", "CB", "CDM", "CM",
  "RW", "LW", "CAM", "ST",
];

export function generateSquad(seed: number): SquadPlayer[] {
  const rng = mulberry32(seed);
  const usedNames = new Set<string>();
  return SQUAD_POSITIONS.map((pos, i) => {
    let full = "";
    let tries = 0;
    while (!full || usedNames.has(full)) {
      const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
      const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
      full = `${first} ${last}`;
      if (++tries > 60) { full = `${first}${i}`; break; }
    }
    usedNames.add(full);
    const id = `sp_${i}`;
    return {
      id,
      name: full,
      shortName: full.split(" ")[1],
      position: pos,
      seasonGoals: 0,
      seasonAssists: 0,
      careerGoals: 0,
      careerAssists: 0,
      // Nobody real to photograph — a fake one instead of the plain "no
      // photo" circle every consumer used to fall back to. Keyed off
      // `seed` too, not just the positional `id` (which is only "sp_0",
      // "sp_1"… — identical across every club) — otherwise every club's
      // generated goalkeeper would share the exact same fake face. Hashed
      // rather than drawn from `rng`, so this can never shift which names
      // the SAME seed generates for players after this one in the list.
      imageUrl: fakeFaceFor(`${seed}:${id}`),
    };
  });
}

// Hash a club name to a stable numeric seed so each club always gets the same squad.
export function clubNameSeed(name: string): number {
  let h = 5381;
  for (let i = 0; i < name.length; i++) {
    h = (((h << 5) + h) ^ name.charCodeAt(i)) | 0;
  }
  return h >>> 0;
}

// Pick a squad member to credit as the scorer of a team goal (non-user).
// Weighted toward attacking positions.
//
// Generic over anything shaped like a squad player — not just SquadPlayer —
// so the exact same weighting can name an OPPONENT's scorer too, off their
// own starting XI (see CanvasMatch.tsx's opponent-goal branch), rather than
// duplicating this logic for a second, parallel "who scored" picker.
export function pickSquadScorer<T extends { id: string; position: SquadPlayer["position"] }>(
  squad: T[], rng: () => number,
): T | null {
  const attackers = squad.filter(p => ["ST", "CAM", "LW", "RW"].includes(p.position));
  const mids = squad.filter(p => ["CM", "CDM"].includes(p.position));
  const r = rng();
  const pool = r < 0.65 ? attackers : r < 0.90 ? mids : squad.filter(p => p.position !== "GK");
  const from = pool.length > 0 ? pool : squad.filter(p => p.position !== "GK");
  if (from.length === 0) return null;
  return from[Math.floor(rng() * from.length)];
}

// Optionally pick an assister (different from scorer).
// Returns null 35% of the time to model unassisted goals.
//
// Reported directly, from a real month-long save: one teammate ended up with
// ~20 assists, a couple more with 7-10, and literally everyone else on the
// XI stuck at zero all season. Root cause — this used to hard-exclude ST/CB
// from ever registering an assist at all (only CM/CAM/LW/RW/CDM/RB/LB were
// eligible), then picked UNIFORMLY within that small, fixed pool every
// single week. With a static saved lineup, that is the same 5-7 names drawn
// from all season — plain variance over that few players, that many draws,
// reliably produces one runaway leader and several stuck at zero, and a
// striker or centre-back could never break in no matter how the season
// went. Now every outfield position is reachable (a striker's lay-off, a
// centre-back's knockdown from a corner — both real, just rarer) via a
// weighted pool shaped like `pickSquadScorer`'s, not a uniform draw over a
// handful of names.
export function pickSquadAssist<T extends { id: string; position: SquadPlayer["position"] }>(
  squad: T[], excludeId: string, rng: () => number,
): T | null {
  if (rng() < 0.35) return null;
  const eligible = (p: T) => p.id !== excludeId && p.position !== "GK";
  const primary = squad.filter(p => eligible(p) && ["CM", "CAM", "LW", "RW", "CDM"].includes(p.position));
  const secondary = squad.filter(p => eligible(p) && ["ST", "RB", "LB"].includes(p.position));
  const rest = squad.filter(p => eligible(p) && !["CM", "CAM", "LW", "RW", "CDM", "ST", "RB", "LB"].includes(p.position));
  const r = rng();
  const pool = r < 0.70 ? primary : r < 0.95 ? secondary : rest;
  const from = pool.length > 0 ? pool : squad.filter(eligible);
  if (from.length === 0) return null;
  return from[Math.floor(rng() * from.length)];
}
