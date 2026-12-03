/**
 * TOWNS (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "Towns"). Harry decided how towns work when you change club:
 *
 *  1. The map is locked to the CLUB, not the division (../neighbourhood/forCareer.ts). A promotion never makes a
 *     town; only a move to another club does. ("Maybe naturally the area starts improving if your club becomes
 *     richer": a later job; `up` keeps the upkeep hook.)
 *  2. A transfer is a real move: a new town, "greyed till you drive past" (./fog.ts).
 *  3. "Multiple locations and you can go visit old friends / keep up with old stories": the old towns stay, with
 *     what you built in them, and you can go back.
 *  4. "The towns really are going to be quite similar — maybe just a randomised layout and a re-skin": a new town
 *     is the club's seeded layout (the same area types and real-street chunks) with the club's training ground.
 *  5. A story never skips because a town lacks a place: it ADDS it to the town you are in
 *     (../life/mapMissions.ts), unless the story is about an old town's place.
 *
 * THE SAVE (`career.towns`, additive): the list of towns (club, invented name, seed, area type, upkeep, when you
 * arrived and left, what you have seen in it). A town's id is the club's slug, the same id every place record in
 * the story registry carries (../life/mapMissions.ts `t`), so "the places in this town" is `placesInTown(c, id)`.
 *
 * NO HOOK ON THE TRANSFER ITSELF. `syncTowns` compares the club you play for with the town you live in: a new
 * club is a move (the old town closes, the new one opens, and "moving day" waits to be shown on the next drive).
 * So a transfer by any route (the summer window, a dev skip, an old save) is caught the same way. An old save
 * with no `towns` loads as one town: the club you are at now, nothing seen, no moving day.
 *
 * Pure: no three.js, no React.
 */
import type { CareerState } from "../types";
import type { AreaTypeId } from "../neighbourhood/areaTypes";
import { mapForCareer, townIdOf } from "../neighbourhood/forCareer";
import { townName } from "./names";
import type { FogRec } from "./fog";

export interface TownRec {
  /** The club's slug: the same id the place records carry (../life/mapMissions.ts `t`). */
  id: string;
  club: string;
  /** Invented, British-sounding, never a real place (./names.ts). */
  name: string;
  /** The layout's seed (the club's: ../neighbourhood/worldMap.ts mapSeedOf). */
  seed: number;
  area: AreaTypeId;
  /** How well kept its streets were the last time you lived there (0 to 4; a hook, nothing draws it yet). */
  up: number;
  /** When you arrived: [season, week]. */
  from: [number, number];
  /** When you left (absent: you live here now). */
  to?: [number, number];
  /** What you have seen of it (./fog.ts). */
  fog?: FogRec;
}

export interface TownsState {
  v: 1;
  list: TownRec[];
  /** The town you live in now. */
  cur: string;
  /** You moved and the drive has not shown moving day yet: the town you left. */
  moved?: string;
}

type Careerish = Pick<CareerState, "player" | "season" | "week"> & Partial<Pick<CareerState, "towns" | "division">>;

const nowOf = (c: Careerish): [number, number] => [c.season ?? 1, c.week ?? 0];

function newTown(c: Careerish, club: string, taken: string[]): TownRec {
  const m = mapForCareer({ player: { club }, division: c.division });
  return { id: townIdOf(club), club, name: townName(m.seed, taken), seed: m.seed, area: m.area, up: m.upkeep, from: nowOf(c) };
}

/** The career's towns. An old save (no record yet) has one: the club you are at now. Never changes the career. */
export function townsOf(c: Careerish): TownsState {
  if (c.towns?.v === 1 && c.towns.list.length) return c.towns;
  const t = newTown(c, c.player.club || "", []);
  return { v: 1, list: [t], cur: t.id };
}

/** The town you live in now (the club you play for). */
export function currentTown(c: Careerish): TownRec {
  const s = townsOf(c), id = townIdOf(c.player.club || "");
  return s.list.find((t) => t.id === id) ?? s.list.find((t) => t.id === s.cur) ?? s.list[0];
}

export function townById(c: Careerish, id: string): TownRec | null {
  return townsOf(c).list.find((t) => t.id === id) ?? null;
}

/**
 * Bring the towns up to date with the career: the first record for an old save; a MOVE when you now play for
 * another club (the old town gets its leaving date, the new town is made, or an old one you return to is opened
 * again, and moving day waits to be shown); the upkeep of the town you live in. The same object when nothing
 * changed (a promotion changes only the upkeep number; it never makes a town).
 */
export function syncTowns<C extends Careerish>(c: C): C {
  const before = c.towns?.v === 1 && c.towns.list.length ? c.towns : null;
  const s: TownsState = before ? { ...before, list: before.list.map((t) => ({ ...t })) } : townsOf(c);
  const club = c.player.club || "";
  const id = townIdOf(club);
  if (s.cur !== id) {
    const old = s.list.find((t) => t.id === s.cur);
    if (old && !old.to) old.to = nowOf(c);
    let t = s.list.find((x) => x.id === id);
    if (t) { delete t.to; t.from = nowOf(c); }
    else { t = newTown(c, club, s.list.map((x) => x.name)); s.list.push(t); }
    s.moved = s.cur;
    s.cur = id;
  }
  const here = s.list.find((t) => t.id === id)!;
  const up = mapForCareer({ player: { club }, division: c.division }).upkeep;
  if (here.up !== up) here.up = up;
  if (before && JSON.stringify(s) === JSON.stringify(before)) return c;
  return { ...c, towns: s };
}

/** Moving day is waiting: the town you left and the one you live in now. */
export function movingDay(c: Careerish): { from: TownRec; to: TownRec } | null {
  const s = townsOf(c);
  if (!s.moved) return null;
  const from = s.list.find((t) => t.id === s.moved), to = s.list.find((t) => t.id === s.cur);
  return from && to && from.id !== to.id ? { from, to } : null;
}

/** Moving day has been shown. */
export function moveShown<C extends Careerish>(c: C): C {
  const s = townsOf(c);
  if (!s.moved) return c;
  const { moved: _m, ...rest } = s;
  return { ...c, towns: rest };
}

/** Keep what you have seen of one town. */
export function withFog<C extends Careerish>(c: C, id: string, fog: FogRec): C {
  const s = townsOf(c);
  const i = s.list.findIndex((t) => t.id === id);
  if (i < 0) return c;
  if (JSON.stringify(s.list[i].fog ?? null) === JSON.stringify(fog)) return c;
  const list = s.list.map((t, k) => (k === i ? { ...t, fog } : t));
  return { ...c, towns: { ...s, list } };
}

/** The years you lived there, as words: "2027–2029", or "since 2029". */
export function townYears(c: Careerish, t: TownRec): string {
  const y0 = (c.player.startYear ?? 2027) - 1;
  const a = y0 + t.from[0], b = t.to ? y0 + t.to[0] : null;
  return b === null ? `since ${a}` : a === b ? `${a}` : `${a}–${b}`;
}

export interface TownListItem { id: string; name: string; club: string; years: string; current: boolean }

/** Your towns for the map's "Towns" list: the one you live in first, then the old ones, the latest left first. */
export function townList(c: Careerish): TownListItem[] {
  const s = townsOf(c);
  const here = currentTown(c);
  const old = s.list.filter((t) => t.id !== here.id).sort((a, b) => (b.to?.[0] ?? 0) * 100 + (b.to?.[1] ?? 0) - ((a.to?.[0] ?? 0) * 100 + (a.to?.[1] ?? 0)));
  return [here, ...old].map((t) => ({ id: t.id, name: t.name, club: t.club, years: townYears(c, t), current: t.id === here.id }));
}
