/**
 * STORY-BUILT THINGS (job N, 28 Nov 2026).
 *
 * Harry, 28 Nov: "if a story leads to something, follow through. If the story is leading to a race against
 * your team in go-karts, offer it for 1 mil to build."
 *
 * When a story leads to a place or an activity the game did not have, the story OFFERS it: you pay with the
 * career's own money (`career.money`), and it exists in your world for good. It is an unlock from the
 * registry (./unlocks.ts), so it is kept in the save the same way every unlock is (`life.ul`, 4 bytes) and
 * read back with `has(<id>)`. Nothing else is added to the save: an offer is worked out from what the
 * stories already keep (the beats played, the ending: `arcsOf`), so an old save loads unchanged and is
 * offered whatever its finished stories earned.
 *
 * Some things the story GIVES (the kit man's corner: the hundred-balls ending already grants it); those
 * cost nothing and simply appear. Pure: no React, no three.js.
 */
import type { CareerState } from "../types";
import { arcsOf } from "./arcs";
import { grantUnlocks, unlocksOf, UNLOCK_BY_ID } from "./unlocks";
import type { LifeState } from "./types";

export interface StoryBuild {
  /** The unlock it is (./unlocks.ts id). */
  id: string;
  /** Its walk-around place (lib/star/world3d/storyPlaces/plan.ts) or its own screen ("kart-track"). */
  place: "den-corner" | "cage-pitch" | "town-mural" | "kart-track";
  name: string;
  /** Where it appears in your world. */
  where: string;
  /** What it costs (£, the career's money). 0 = the story gives it. */
  price: number;
  /** Which story offers it: after a beat has played, or once it ended a certain way. */
  offeredBy: { arc: string; beat?: string; ends?: string[] }[];
  /** The offer card: one line in the story's voice. */
  offer: string;
  /** Once built: what you can do there. */
  use: string;
}

export const BUILDS: StoryBuild[] = [
  {
    id: "kart-track", place: "kart-track", name: "Your own kart track", where: "Out of town, off the ring road",
    price: 1_000_000,
    offeredBy: [{ arc: "arc-the-karting", beat: "kar-1" }],
    offer: "The track owner rings: the old karting circuit on the industrial estate is for sale. Buy it, and the squad can race there whenever you like.",
    use: "Race the squad there any time: three laps, full screen.",
  },
  {
    id: "hundred-balls-corner", place: "den-corner", name: "The hundred-balls corner", where: "The far corner of your garden",
    price: 0,
    offeredBy: [{ arc: "arc-hundred-balls", ends: ["took-the-bag", "took-the-bag-thursdays"] }],
    offer: "He gave you his ball bag. It goes in the corner of your garden, with a cone and a goal.",
    use: "His ball bag, a cone, a goal with a tyre on the bar. Do his hundred there.",
  },
  {
    id: "cage-pitch", place: "cage-pitch", name: "The cage pitch", where: "On the estate in town",
    price: 250_000,
    offeredBy: [{ arc: "arc-legends-boots" }],
    offer: "He paid for one cage on the estate where he grew up. The council says there's room for another in your town, if someone pays for it.",
    use: "A town cage with floodlights and your name on the plaque. Hold a kickabout or a talk there.",
  },
  {
    id: "town-mural", place: "town-mural", name: "Your mural", where: "The gable end on the drive to training",
    price: 40_000,
    offeredBy: [{ arc: "arc-the-wall", ends: ["the-mural"] }],
    offer: "The lads who painted the wall have run out of paint and the council wants it varnished. Pay for it and it stays up for good.",
    use: "Your face on the last house before the training ground. You drive past it every morning.",
  },
];

export const BUILD_BY_ID = new Map(BUILDS.map((b) => [b.id, b]));

/** Has a story earned this offer in this career (its beat played, or it ended the right way)? */
export function earned(c: CareerState, b: StoryBuild): boolean {
  const runs = arcsOf(c);
  return b.offeredBy.some((o) => {
    const r = runs[o.arc];
    if (!r) return false;
    if (o.beat) return (r.f?.[o.beat]?.length ?? 0) > 0;
    if (o.ends?.length) return !!r.done && o.ends.includes(r.done);
    return !!r.done;
  });
}

/** Is it built (in the career's unlocks)? */
export function isBuilt(c: Pick<CareerState, "life">, id: string): boolean {
  return unlocksOf(c.life).has(id);
}

/** The offers this career has now: earned, not built yet. A free one (the story gives it) is never offered: it just appears. */
export function openOffers(c: CareerState): StoryBuild[] {
  return BUILDS.filter((b) => b.price > 0 && earned(c, b) && !isBuilt(c, b.id));
}

/** What you have built (or been given), in the registry's order. */
export function builtThings(c: Pick<CareerState, "life">): StoryBuild[] {
  const has = unlocksOf(c.life);
  return BUILDS.filter((b) => has.has(b.id));
}

export type BuildResult = { ok: true; career: CareerState; paid: number } | { ok: false; why: "not-offered" | "built" | "money" | "no-life"; short?: number };

/**
 * Pay for it and build it: the money comes off `career.money`, the unlock goes into `life.ul`. Pure (a new
 * career; the old one is untouched). `force` (the test page): build it without the story having offered it.
 */
export function buildIt(c: CareerState, id: string, o: { force?: boolean } = {}): BuildResult {
  const b = BUILD_BY_ID.get(id);
  if (!b || !UNLOCK_BY_ID.has(id)) return { ok: false, why: "not-offered" };
  if (!c.life) return { ok: false, why: "no-life" };
  if (isBuilt(c, id)) return { ok: false, why: "built" };
  if (!o.force && !earned(c, b)) return { ok: false, why: "not-offered" };
  const money = Math.floor(c.money ?? 0);
  if (money < b.price) return { ok: false, why: "money", short: b.price - money };
  const life: LifeState = { ...c.life };
  grantUnlocks(life, [id]);
  return { ok: true, paid: b.price, career: { ...c, money: money - b.price, life } };
}
