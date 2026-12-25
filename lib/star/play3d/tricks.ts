/**
 * PLAY3D TRICKS — changing a 3D game while someone plays it.
 *
 * For one video (docs/marketing/videos/v82-skydive-in-claude): a mate plays Free
 * Roam while Harry, out of sight, tells Claude "make the goal tiny" and the game
 * changes about 2 seconds later. Only /star-free-roam-dev sets these
 * (World.setTricks). In every other place World.tricks is null and nothing here
 * runs: players never get it (tests/star/tricks.mts checks that a game without
 * tricks is the same to the last number).
 *
 * This is the one approved exception to "3D sizes never change" (RUL-3D-006), for
 * that one test page, /star-free-roam-dev, made for video v82 (RUL-3D-013).
 *
 * Pure: the numbers, their limits, and reading them out of a message. World
 * (./world.ts) applies the football ones, ./scene.ts the sizes you see.
 */

export interface Tricks {
  goalWidth: number; goalHeight: number;
  ballSize: number; gravity: number; bounce: number; grip: number; wind: number;
  power: number; miss: number; speed: number; size: number; backwards: number;
  keeperSize: number; keeperSkill: number;
  time: number;
}
export type TrickName = keyof Tricks;

interface Knob { min: number; max: number; normal: number; label: string; /** For the AI: what the number does. */ does: string }
export const KNOBS: Record<TrickName, Knob> = {
  goalWidth: { min: 0.15, max: 2.5, normal: 1, label: "Goal width", does: "how wide the goal is (0.2 tiny, 0.9 a little smaller, nobody notices, 2 huge)" },
  goalHeight: { min: 0.25, max: 2.5, normal: 1, label: "Goal height", does: "how high the goal is; change it together with goalWidth unless only one is asked for" },
  ballSize: { min: 0.4, max: 6, normal: 1, label: "Ball size", does: "how big the ball is (5 is a beach ball)" },
  gravity: { min: 0.1, max: 3, normal: 1, label: "Gravity", does: "how hard the ball falls (0.17 is the moon, 3 falls like a stone)" },
  bounce: { min: 0, max: 1.35, normal: 1, label: "Bounce", does: "how much the ball bounces (0 dead, 1.35 a bouncy ball)" },
  grip: { min: 0.05, max: 6, normal: 1, label: "Grass", does: "how much the grass slows the ball (0.1 is ice, 5 is mud)" },
  wind: { min: -14, max: 14, normal: 0, label: "Wind", does: "wind pushing a ball in the air sideways: below 0 to the left, above 0 to the right" },
  power: { min: 0.25, max: 2.2, normal: 1, label: "His shot power", does: "how hard the player's own shots go (0.5 weak, a heavy ball is 0.6)" },
  miss: { min: 0, max: 1, normal: 0, label: "His shots miss", does: "how often the player's own shots on target are bent just wide (0 never, 0.5 half of them, 1 always)" },
  speed: { min: 0.3, max: 2.2, normal: 1, label: "His speed", does: "how fast the player himself runs (0.9 a little slower, 0.5 like running in mud)" },
  size: { min: 0.35, max: 2.5, normal: 1, label: "His size", does: "how big the player himself looks" },
  backwards: { min: 0, max: 1, normal: 0, label: "Backwards controls", does: "1 = the player's controls work the wrong way round, 0 = normal" },
  keeperSize: { min: 0.3, max: 3, normal: 1, label: "Keeper size", does: "how big the goalkeeper is and how far he reaches (2.6 a giant who fills the goal)" },
  keeperSkill: { min: 0, max: 1.5, normal: 1, label: "Keeper skill", does: "how good the goalkeeper is (0 useless, 1.5 the best he can be)" },
  time: { min: 0.3, max: 2, normal: 1, label: "Game speed", does: "how fast the whole game runs (0.4 slow motion)" },
};
export const TRICK_NAMES = Object.keys(KNOBS) as TrickName[];
export const NORMAL = Object.fromEntries(TRICK_NAMES.map((n) => [n, KNOBS[n].normal])) as unknown as Tricks;

const round = (v: number) => Math.round(v * 1000) / 1000;
/** Only known names, only real numbers, always inside the limits. Everything that comes over the line goes through this. */
export function cleanTricks(x: unknown): Partial<Tricks> {
  const out: Partial<Tricks> = {};
  if (!x || typeof x !== "object") return out;
  for (const n of TRICK_NAMES) {
    const v = (x as Record<string, unknown>)[n];
    if (typeof v !== "number" || !Number.isFinite(v)) continue;
    out[n] = n === "backwards" ? (v >= 0.5 ? 1 : 0) : round(Math.min(KNOBS[n].max, Math.max(KNOBS[n].min, v)));
  }
  return out;
}
export const withTricks = (now: Tricks, change: Partial<Tricks>): Tricks => ({ ...now, ...cleanTricks(change) });
export const isNormal = (t: Tricks) => TRICK_NAMES.every((n) => t[n] === KNOBS[n].normal);
export const sameTricks = (a: Tricks, b: Tricks) => TRICK_NAMES.every((n) => a[n] === b[n]);
/** What is not normal, in words: "Goal width 0.2, Keeper size 2.6". */
export const tricksText = (t: Tricks) => TRICK_NAMES.filter((n) => t[n] !== KNOBS[n].normal).map((n) => (n === "backwards" ? KNOBS[n].label : `${KNOBS[n].label} ${t[n]}`)).join(", ");
