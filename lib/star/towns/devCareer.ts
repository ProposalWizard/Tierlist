/**
 * TEST CAREERS WITH TOWNS (the test page /star-drive3d-dev?career=1&towns=3&move=1, the tests and the stills).
 * Never used by a real career. Pure.
 *
 *   withTowns(c, n): the career has lived in n towns: it started at a League One club (built the kart track there,
 *     drove round part of it), moved to a Championship club a season later (drove round a little), then to the
 *     club it is at now. Moving day has been shown for each.
 *   transferNow(c, club): you have just signed for `club` (moving day waits for the next drive).
 */
import type { CareerState } from "../types";
import { cloneLife, lifeOf } from "../life/director";
import { grantUnlocks } from "../life/unlocks";
import { markShown, mapInputs, syncMap } from "../life/mapMissions";
import { buildRoute, DRIVE_IN, at } from "../drive3d/route";
import { makeFog } from "./fog";
import { moveShown, syncTowns, withFog, currentTown } from "./towns";

/** The old clubs of a test career with towns (a League One club, then a Championship club). */
export const TEST_OLD_CLUBS = ["Doncaster Rovers", "Middlesbrough"];

/** Drive the first `metres` of the drive's own road (and its side streets near it): what you would have seen. */
export function drove(c: CareerState, metres: number, more: [number, number][] = []): CareerState {
  const t = currentTown(c);
  const fog = makeFog(t.fog);
  const R = buildRoute(DRIVE_IN);
  for (let s = 0; s <= Math.min(R.length, metres); s += 15) { const p = at(R, s); fog.reveal(p.x, p.z); }
  for (const [x, z] of more) fog.reveal(x, z);
  return withFog(c, t.id, fog.rec());
}

const signFor = (c: CareerState, club: string): CareerState => ({ ...c, player: { ...c.player, club }, season: c.season + 1, week: 1 });

export function withTowns(c0: CareerState, n: number): CareerState {
  if (n < 2) return syncTowns(c0);
  const now = c0.player.club;
  const olds = TEST_OLD_CLUBS.slice(0, Math.min(TEST_OLD_CLUBS.length, n - 1));
  // the career starts at the first old club
  let c: CareerState = syncTowns({ ...c0, player: { ...c0.player, club: olds[0] }, towns: undefined, season: Math.max(1, c0.season - olds.length) });
  // it built the kart track there, and has seen it rise
  { const life = cloneLife(lifeOf(c)); grantUnlocks(life, ["kart-track"]); c = syncMap({ ...c, life }); const m = mapInputs(c); c = markShown(c, { fresh: m.fresh, gone: [] }); }
  c = drove(c, 900);
  // the kart track is found: it is on the map with its picture
  { const t = currentTown(c), fog = makeFog(t.fog); fog.find("kart-track"); fog.find("highstreet"); c = withFog(c, t.id, fog.rec()); }
  for (const club of olds.slice(1)) { c = moveShown(syncTowns(signFor(c, club))); c = drove(c, 420); }
  c = moveShown(syncTowns(signFor(c, now)));
  return c;
}

/** You have just signed for `club`: the next drive opens with moving day. */
export function transferNow(c: CareerState, club: string): CareerState {
  return syncTowns(signFor(syncTowns(c), club));
}
