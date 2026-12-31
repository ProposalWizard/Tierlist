/** Things to aim for. Each pays gold tickets once. `have` out of `want` draws its bar. */
import { PLAYER_IDS, type BuildingId } from "./data";
import type { Club } from "./rules";
export interface Goal { id: string; name: string; want: number; tickets: number; have: (c: Club) => number }
const best = (type: BuildingId) => (c: Club) => c.buildings.reduce((n, b) => (b.type === type ? Math.max(n, b.level) : n), 0);
const many = (type: BuildingId) => (c: Club) => c.buildings.filter((b) => b.type === type && b.level > 0).length;
const squad = (c: Club) => PLAYER_IDS.reduce((n, p) => n + c.players[p], 0) + c.resting.reduce((n, r) => n + r.n, 0);
const stars = (c: Club) => Object.values(c.stars).reduce((n, k) => n + k, 0);
const g = (id: string, name: string, want: number, tickets: number, have: Goal["have"]): Goal => ({ id, name, want, tickets, have });
export const GOALS: Goal[] = [
  g("clear5", "Clear 5 things off your land", 5, 2, (c) => c.tally.cleared),
  g("squad5", "Have 5 players", 5, 2, squad),
  g("stadium2", "Stadium to level 2", 2, 5, best("stadium")),
  g("shop", "Open a club shop", 1, 2, many("shop")),
  g("turn3", "Turnstiles to level 3", 3, 2, best("turnstiles")),
  g("cash25k", "Collect 25,000 cash", 25000, 3, (c) => c.tally.cash),
  g("academy", "Open an academy", 1, 3, many("academy")),
  g("clear20", "Clear 20 things off your land", 20, 5, (c) => c.tally.cleared),
  g("squad16", "Have 16 players", 16, 3, squad),
  g("stadium3", "Stadium to level 3", 3, 10, best("stadium")),
  g("wall20", "Lay 20 pieces of wall", 20, 3, many("wall")),
  g("light", "Put up a floodlight", 1, 3, many("floodlight")),
  g("statue2", "Statue to level 2", 2, 4, best("statue")),
  g("cash1m", "Collect a million cash", 1000000, 8, (c) => c.tally.cash),
  g("cannon4", "Ball cannon to level 4", 4, 5, best("cannon")),
  g("clear50", "Clear 50 things off your land", 50, 10, (c) => c.tally.cleared),
  g("stadium4", "Stadium to level 4", 4, 15, best("stadium")),
  g("keeper", "Sign a keeper for the gate", 1, 4, many("keeper")),
  g("stars6", "Win 6 stars away", 6, 3, stars),
  g("stars20", "Win 20 stars away", 20, 6, stars),
  g("squad40", "Have 40 players", 40, 6, squad),
  g("stadium5", "Stadium to level 5", 5, 15, best("stadium")),
  g("stars45", "Win 45 stars away", 45, 10, stars),
  g("stadium6", "Stadium to level 6", 6, 15, best("stadium")),
  g("cash10m", "Collect 10 million cash", 10000000, 12, (c) => c.tally.cash),
  g("cannon6", "Ball cannon to level 6", 6, 10, best("cannon")),
  g("stadium7", "Stadium to level 7", 7, 20, best("stadium")),
  g("squad80", "Have 80 players", 80, 10, squad),
  g("stadium8", "Stadium to level 8", 8, 20, best("stadium")),
  g("stars90", "Win every star there is", 90, 40, stars),
  g("stadium9", "Stadium to level 9", 9, 25, best("stadium")),
  g("stadium10", "The biggest stadium in the world", 10, 50, best("stadium")),
];
export const ready = (c: Club) => GOALS.filter((k) => !c.claimed.includes(k.id) && k.have(c) >= k.want);
