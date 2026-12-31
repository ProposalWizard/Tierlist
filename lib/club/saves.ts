/**
 * OLD SAVES INTO NEW ONES. A player's club is never lost to an update: each step takes a save one version up, and they run in turn.
 * Never edit a step that has gone out. Before raising SAVE_VERSION, keep a real save of the old version in tests/club/saves.
 */
import { CLUB_NAMES, CUPS, PLAYER_IDS } from "./data";
import { sane, SAVE_VERSION, type Club } from "./rules";
type Old = Record<string, unknown> & { v: number };
const STEPS: Record<number, (c: Old) => Old> = {
  /** 1 to 2: away days. */
  1: (c) => ({ ...c, v: 2, resting: [], stars: {} }),
  /** 2 to 3: what you take from a club is gone from it for a while. */
  2: (c) => ({ ...c, v: 3, purse: {} }),
  /** 3 to 4: other clubs come to you. */
  3: (c) => ({ ...c, v: 4, visits: [], nextVisit: 0, owed: {} }),
  /** 4 to 5: the captain, the league, the kit bag and home matches. Cups for the stars already won, so nobody starts at the bottom again. */
  4: (c) => ({ ...c, v: 5, name: CLUB_NAMES[Math.abs(Math.floor(Number(c.seed))) % CLUB_NAMES.length], kit: 0, captain: { level: 0, end: 0 }, cups: Object.entries(c.stars as Record<string, number>).reduce((n, [foe, k]) => n + k * CUPS.fresh(Number(foe)), 0), rose: 0, bag: { stars: 0, from: 0 }, match: { next: 0, played: 0, won: 0 } }),
  /**
   * 5 to 6: land is bought, and there is more of it: 64 squares each way, not 44, so everything moves in by 10.
   * You keep at least what your stadium had opened (22, 28, 34, 40, then 42). Old visits were drawn on the old land: they go.
   */
  5: (c) => { const at = (k: { x: number; y: number }) => ({ ...k, x: k.x + 10, y: k.y + 10 }), all = c.buildings as { type: string; level: number; x: number; y: number }[]; return { ...c, v: 6, land: Math.min(4, Math.max(0, (all.find((b) => b.type === "stadium")?.level ?? 1) - 1)), visits: [], buildings: all.map(at), obstacles: (c.obstacles as { x: number; y: number }[]).map(at) }; },
  /** 6 to 7: your five, who play the match once you have broken in. */
  6: (c) => ({ ...c, v: 7, five: [0, 0, 0, 0, 0] }),
};
/** The club in today's shape, or null if this is not a club (or is from a newer game than this one). */
export function upgrade(raw: unknown): Club | null {
  let c = raw as Old; if (!c || typeof c !== "object" || !Number.isInteger(c.v) || c.v < 1 || c.v > SAVE_VERSION) return null; c = JSON.parse(JSON.stringify(c)) as Old;
  while (c.v < SAVE_VERSION) c = STEPS[c.v](c);
  // A new kind of player needs no step of its own: you simply have none yet.
  c.players = { ...Object.fromEntries(PLAYER_IDS.map((p) => [p, 0])), ...(c.players as object) }; return sane(c) ? c : null;
}
