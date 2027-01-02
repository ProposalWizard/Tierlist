/**
 * THE STARS IN THE AIR. Star one is getting it in. Stars two and three are two gold stars that hang in the scene, on the
 * clever way there: the ball takes them as it flies through, and they count if the same go ends up in the target.
 * Where they hang is worked out from real winning kicks (tools/toss/hang.mts writes hang.json), so one good go takes all three
 * and the plain shot misses at least one. A level that is not in the file yet still asks for its stars in words (Level.stars).
 */
import HANG from "./hang.json";
import type { Level, P3, Star } from "./types";

/** Which kick it is for (0 = the first), where it hangs, and how near the ball has to come. */
export type Hung = [leg: number, x: number, y: number, z: number, r: number];
const ALL = HANG as unknown as Record<string, [Hung, Hung] | undefined>, RAW = !!(globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env?.TOSS_WORDS;
const star = ([at, x, y, z, r]: Hung): Star => ({ icon: "in", say: "", at, need: [{ star: [x, y, z], r }] });
/** The level with its two stars in the air. */
const timed = (clock: number): Star => ({ icon: "in", say: "", need: [{ clock }] });
export function hung(l: Level, at = RAW ? undefined : ALL[l.id]): Level { if (l.clock) return { ...l, trick: l.stars, stars: [l.stars[0], timed(l.clock[0]), timed(l.clock[1])] }; return at ? { ...l, trick: l.stars, stars: [{ ...l.stars[0], at: undefined }, star(at[0]), star(at[1])] } : l; }
/** The star this kick can take, or null: how big it is drawn follows from how near it lets the ball come. */
export function starAt(s: Star): { p: P3; r: number } | null { for (const n of s.need) if ("star" in n) return { p: n.star, r: n.r }; return null; }
/** How wide it is drawn, in metres. */
export const wide = (r: number) => (r - 0.1) / 0.62;
