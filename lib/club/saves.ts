/**
 * OLD SAVES INTO NEW ONES. A player's club is never lost to an update: each step takes a save one version up, and they run in turn.
 * Never edit a step that has gone out. Before raising SAVE_VERSION, keep a real save of the old version in tests/club/saves.
 */
import { PLAYER_IDS } from "./data";
import { sane, SAVE_VERSION, type Club } from "./rules";
type Old = Record<string, unknown> & { v: number };
const STEPS: Record<number, (c: Old) => Old> = {
  /** 1 to 2: away days. */
  1: (c) => ({ ...c, v: 2, resting: [], stars: {} }),
  /** 2 to 3: what you take from a club is gone from it for a while. */
  2: (c) => ({ ...c, v: 3, purse: {} }),
  /** 3 to 4: other clubs come to you. */
  3: (c) => ({ ...c, v: 4, visits: [], nextVisit: 0, owed: {} }),
};
/** The club in today's shape, or null if this is not a club (or is from a newer game than this one). */
export function upgrade(raw: unknown): Club | null {
  let c = raw as Old; if (!c || typeof c !== "object" || !Number.isInteger(c.v) || c.v < 1 || c.v > SAVE_VERSION) return null; c = JSON.parse(JSON.stringify(c)) as Old;
  while (c.v < SAVE_VERSION) c = STEPS[c.v](c);
  // A new kind of player needs no step of its own: you simply have none yet.
  c.players = { ...Object.fromEntries(PLAYER_IDS.map((p) => [p, 0])), ...(c.players as object) }; return sane(c) ? c : null;
}
