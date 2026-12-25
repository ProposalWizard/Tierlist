/**
 * The phone's clock turned into game time, and the save.
 *
 * The club keeps its own time (club.t). The save also notes what the phone's clock said (wall). Coming back,
 * the club moves on by however far the phone's clock has moved: never backwards, never more than 30 days.
 * So a clock put back stops nothing for longer than it takes to look again, and a clock put a year forward and
 * back does not leave the club waiting a year. Putting it forward to skip a wait does work on a phone: only a
 * server can stop that.
 */
import { newClub, type Club } from "./rules";
import { upgrade } from "./saves";
const DAY = 864e5, MOST = 30 * DAY;
/** Game time now, given the club's time when the phone's clock said `wall`. */
export const gameTime = (clubTime: number, wall: number, wallNow: number) => { const gone = wallNow - wall; return Math.round(clubTime + (Number.isFinite(gone) ? Math.min(MOST, Math.max(0, gone)) : 0)); };

export interface Saved { club: Club; wall: number }
export const pack = (club: Club, wall: number) => JSON.stringify({ club, wall } satisfies Saved);
/** A save that will not open is never thrown away: `broken` tells the caller to keep a copy. */
export function unpack(text: string | null, wallNow: number, seed: number): Saved & { fresh: boolean; broken: boolean } {
  let broken = false;
  if (text) { try { const s = JSON.parse(text) as Saved, club = upgrade(s?.club); if (club && Number.isFinite(s.wall)) return { club, wall: s.wall, fresh: false, broken: false }; } catch { /* not a save */ } broken = true; }
  return { club: newClub(wallNow, seed), wall: wallNow, fresh: true, broken };
}
