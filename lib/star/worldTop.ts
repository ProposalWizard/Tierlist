import type { LeagueSquad } from "./types";

/**
 * THE TOP OF THE WORLD STAYS THE SAME HEIGHT (Everything Left R2, 30 Dec 2026).
 *
 * Measured on robot careers: the best 20 men averaged 89.5 at the start and 94 after about ten seasons, because young
 * men with potential kept climbing while the old stars faded only slowly. Your own 90 meant less every year.
 *
 * So there is only so much room at the top: TOP_ROOM is how many men in the world can be rated this high or higher,
 * the real numbers of season one plus about a tenth. A young man climbs when there is room, which an older star's
 * fading or retiring makes. Nobody is ever marked down, so an old save keeps the stars it has and settles by itself.
 */
export const TOP_ROOM: readonly [rating: number, men: number][] = [
  [80, 470], [81, 370], [82, 275], [83, 210], [84, 142], [85, 100], [86, 67], [87, 47], [88, 33], [89, 21], [90, 10], [91, 4], [92, 2],
];
/** One man at a time may go higher than the table: the best of his age. */
export const ABOVE_ROOM = 1;
const LOWEST = TOP_ROOM[0][0];
const room = (rating: number) => TOP_ROOM.find(([r]) => r === rating)?.[1] ?? ABOVE_ROOM;

/** `before` and `after` are the same squads on either side of the summer. Returns `after` with the climbs that had no
 *  room cut short. Best first, so the men closest to the top get the places. */
export function holdTheTop<T extends LeagueSquad[][]>(before: LeagueSquad[][], after: T): T {
  const was = new Map<string, number>(before.flat().flatMap((s) => s.players.map((p) => [`${s.club}|${p.id}`, p.overall] as [string, number])));
  const count = new Map<number, number>();
  const add = (from: number, to: number) => { for (let r = Math.max(LOWEST, Math.floor(from) + 1); r <= to; r++) count.set(r, (count.get(r) ?? 0) + 1); };
  const climbs: { key: string; from: number; to: number }[] = [];
  for (const s of after.flat()) for (const p of s.players) {
    const key = `${s.club}|${p.id}`, from = was.get(key);
    if (from !== undefined && p.overall > from && p.overall >= LOWEST) { climbs.push({ key, from, to: p.overall }); add(0, from); }
    else add(0, p.overall);
  }
  const held = new Map<string, number>();
  for (const c of climbs.sort((a, b) => b.to - a.to || b.from - a.from || (a.key < b.key ? -1 : 1))) {
    let r = c.from;
    while (r < c.to && (r + 1 < LOWEST || (count.get(Math.floor(r) + 1) ?? 0) < room(Math.floor(r) + 1))) r = Math.min(c.to, Math.floor(r) + 1);
    add(c.from, r);
    if (r < c.to) held.set(c.key, r);
  }
  if (!held.size) return after;
  return after.map((list) => list.map((s) => (s.players.some((p) => held.has(`${s.club}|${p.id}`))
    ? { ...s, players: s.players.map((p) => { const r = held.get(`${s.club}|${p.id}`); return r === undefined ? p : { ...p, overall: r }; }) } : s))) as T;
}
