/**
 * PLACES A STORY PUTS ON THE DRIVING MAP (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "Places a story adds").
 *
 * Harry, 3 Dec: "how does the map adapt to a new story telling you to go to say a TV studio to film a new
 * documentary (a temporary mission), or a new permanent area opening like the go kart track."
 *
 * Two kinds, one record each in the save (`life.mp`, at most 24):
 *  - PERMANENT: an unlock that is a place (lib/star/drive3d/placeDefs.ts `unlock`: the kart track, the cage
 *    pitch, the rec, your mural, your statue). It stands in the TOWN it was built in, for good.
 *  - TEMPORARY (a mission): a story beat with `map` (types.ts BeatMap), or a plain call to `dropMission` with no
 *    story at all. It has a last week; after that it leaves the map.
 *
 * TOWNS. Every record carries its town: the club's slug it was built at. A transfer makes a new town; the old
 * town's records stay (`placesInTown`). A story's place is ADDED to the town you live in now (it is never
 * skipped because this town has no such place); only a beat with `"town": "start"` targets the town the story
 * began in. Moving day and visiting an old town: ../towns/towns.ts (the `inTown` arguments below).
 *
 * The map shows a new place rising once (`s` on its record) and an ended mission sinking once (`x`), so both
 * are remembered between drives. Pure: no React, no three.js.
 */
import type { CareerState } from "../types";
import type { ArcBeat, LifeArc, LifeState, MapRec } from "./types";
import { arcsOf, beatMapUntil } from "./arcs";
import { arcById } from "./arcBook";
import { cloneLife, lifeOf } from "./director";
import { lifeWeek } from "./people";
import { promiseDef } from "./promises";
import { clubSlug, unlocksOf } from "./unlocks";
import { placeDefOf, placeForUnlock, type InlinePlaceDef, type PlaceOpens } from "../drive3d/placeDefs";
import type { PlacedInput } from "../drive3d/mapPlaces";

export const MAX_MAP_RECS = 24;

/** The town you live in now: your club's slug. */
export const townOf = (c: Pick<CareerState, "player">): string => clubSlug(c.player.club || "");

const recsOf = (life: LifeState | undefined): MapRec[] => life?.mp ?? [];

/** How long is left, in words (the story clock counts in weeks). */
export function leftWords(weeks: number): string {
  return weeks <= 0 ? "Last week" : weeks === 1 ? "1 week left" : `${weeks} weeks left`;
}

export interface ArcMission { key: string; arc: string; beat: string; place: string | InlinePlaceDef; name?: string; line?: string; by: string; until: number; town: string }

const missionKey = (_arcId: string, beatId: string) => `m-${beatId}`;

/** The story missions that are on the map now (a beat with `map` that is waiting to be played). */
export function arcMissions(c: CareerState): ArcMission[] {
  const out: ArcMission[] = [];
  let runs: ReturnType<typeof arcsOf>;
  try { runs = arcsOf(c); } catch { return out; }
  for (const [id, run] of Object.entries(runs)) {
    const arc: LifeArc | undefined = arcById(id);
    for (const beat of (arc?.beats ?? []) as ArcBeat[]) {
      const m = beat.map;
      if (!arc || !m) continue;
      const until = beatMapUntil(c, arc, run, beat);
      if (until === null || lifeWeek(c) > until) continue;
      const due = "promise" in m.until ? promiseDef(id, m.until.promise)?.dueText : "";
      out.push({
        key: missionKey(id, beat.id), arc: id, beat: beat.id, place: m.place, name: m.name, line: m.line,
        by: due ? `Be there: ${due}` : `Be there within ${Math.max(1, until - lifeWeek(c))} week${until - lifeWeek(c) === 1 ? "" : "s"}`,
        until, town: m.town === "start" ? clubSlug(run.club || c.player.club || "") : townOf(c),
      });
    }
  }
  return out;
}

export interface MissionDrop {
  /** A definition id (lib/star/drive3d/placeDefs.ts) or your own. */
  place: string | InlinePlaceDef;
  /** Its key on the map (default: "m-" + the definition's id). Dropping the same key again replaces it. */
  key?: string;
  name?: string;
  line?: string;
  /** "Be there by Thursday" (default: made from the weeks). */
  by?: string;
  /** How many weeks it stays (0 = this week only). */
  weeks: number;
  /** The town it goes in (default: the one you live in now). */
  town?: string;
  /** What opens when you get out (default: nothing: a marker to drive to). */
  opens?: PlaceOpens;
}

/**
 * Put a TEMPORARY place with a deadline on the map, with no story (a random mission, a job from a text …):
 * one plain call. It gets a spot of the kind its definition asks for, in the town you live in now. It is shown
 * rising the next time the map opens, and leaves when its weeks run out (or `endMission` is called).
 * Null when the place is not a real definition.
 */
export function dropMission(c: CareerState, m: MissionDrop): CareerState | null {
  const def = placeDefOf(m.place);
  if (!def) return null;
  const life = cloneLife(lifeOf(c));
  const now = lifeWeek(c);
  const key = m.key ?? `m-${def.id}`;
  const rec: MapRec = {
    k: key, p: m.place, t: m.town ?? townOf(c), w: now, u: now + Math.max(0, Math.round(m.weeks)),
    ...(m.name ? { n: m.name } : {}), ...(m.line ? { l: m.line } : {}), ...(m.by ? { b: m.by } : {}), ...(m.opens ? { o: m.opens } : {}),
  };
  life.mp = [...recsOf(life).filter((r) => r.k !== key), rec].slice(-MAX_MAP_RECS);
  return { ...c, life };
}

/** A mission is done (or called off): it sinks the next time the map opens, then its record goes. */
export function endMission(c: CareerState, key: string): CareerState {
  const life = cloneLife(lifeOf(c));
  life.mp = recsOf(life).map((r) => (r.k === key && r.u !== undefined && !r.x ? { ...r, x: 1 as const } : r));
  return { ...c, life };
}

/**
 * Bring the records up to date with the career: a record for every place unlock (in the town you live in when it
 * is first seen), one for every story mission on the map now, and every temporary record whose time is up marked
 * as over. Returns the career (the same object when nothing changed).
 */
export function syncMap(c: CareerState): CareerState {
  if (!c.life) return c;
  const now = lifeWeek(c), town = townOf(c);
  const before = recsOf(c.life);
  let recs = before.map((r) => ({ ...r }));
  // for good: the unlocks that are places
  for (const u of Array.from(unlocksOf(c.life))) {
    const def = placeForUnlock(u);
    if (def && !recs.some((r) => r.k === def.id)) recs.push({ k: def.id, p: def.id, t: town, w: now });
  }
  // the story missions on the map now
  const live = arcMissions(c);
  for (const m of live) {
    const tag = `${m.arc}|${m.beat}`;
    const was = recs.find((r) => r.a === tag && !r.x);
    const fields = { p: m.place, u: m.until, b: m.by, ...(m.name ? { n: m.name } : {}), ...(m.line ? { l: m.line } : {}) };
    if (!was) recs.push({ k: m.key, t: m.town, w: now, a: tag, ...fields });
    else {
      // it follows you: a "here" mission moves to the town you live in now, and rises there
      if (was.t !== m.town) { was.t = m.town; delete was.s; }
      Object.assign(was, fields);
    }
  }
  // over: a story mission no longer on the map (played, or its deadline gone), a plain one past its week
  for (const r of recs) {
    if (r.x || r.u === undefined) continue;
    if (r.a ? !live.some((m) => `${m.arc}|${m.beat}` === r.a) : now > r.u) r.x = 1;
  }
  // one that ended before it was ever shown has nothing to sink
  recs = recs.filter((r) => !(r.x && !r.s)).slice(-MAX_MAP_RECS);
  if (JSON.stringify(recs) === JSON.stringify(before)) return c;
  return { ...c, life: { ...c.life, mp: recs } };
}

/** The map has shown these rising (`fresh`) and these sinking (`gone`): remember it. */
export function markShown(c: CareerState, shown: { fresh: string[]; gone: string[] }, inTown?: string): CareerState {
  if (!c.life) return c;
  const town = inTown ?? townOf(c);
  const mp = recsOf(c.life)
    .filter((r) => !(r.x && r.t === town && shown.gone.includes(r.k)))
    .map((r) => (r.t === town && shown.fresh.includes(r.k) && !r.s ? { ...r, s: 1 as const } : r));
  return { ...c, life: { ...c.life, mp } };
}

/** Every place record of one town (built for good, and its missions). */
export function placesInTown(c: Pick<CareerState, "life">, town: string): MapRec[] {
  return recsOf(c.life).filter((r) => r.t === town);
}

/** Every town this career has a place in, the one you live in first. */
export function townsOf(c: CareerState): string[] {
  const here = townOf(c);
  return [here, ...Array.from(new Set(recsOf(c.life).map((r) => r.t))).filter((t) => t !== here)];
}

export interface MapInputs {
  /** The place unlocks that stand in THIS town (lib/star/drive3d/scene.ts free.unlocked). */
  unlocked: string[];
  /** The temporary places, the ones over, and what is new (free.places). */
  places: PlacedInput[];
  /** Keys new since the map was last looked at (free.fresh). */
  fresh: string[];
  /** The mission to offer the route to when a drive starts: the one with the least time left. */
  dest: string | null;
}

/** What the drive's map needs for the town you live in now (or `inTown`: an old town you are visiting, with
 *  what you built there and any story still waiting there). Call `syncMap` first. */
export function mapInputs(c: CareerState, inTown?: string): MapInputs {
  const now = lifeWeek(c), town = inTown ?? townOf(c);
  const here = placesInTown(c, town);
  const unlocked: string[] = [], places: PlacedInput[] = [], fresh: string[] = [];
  let dest: string | null = null, soonest = Infinity;
  for (const r of here) {
    const def = placeDefOf(r.p);
    if (!def) continue;
    if (r.u === undefined) {
      if (def.unlock) unlocked.push(def.unlock); else places.push({ def: r.p, key: r.k, name: r.n, line: r.l, opens: r.o, unlocked: true, town: r.t });
      if (!r.s) fresh.push(r.k);
      continue;
    }
    const left = r.u - now;
    places.push({
      def: r.p, key: r.k, name: r.n, town: r.t,
      line: r.l ?? (r.a ? "A story is waiting for you here." : def.line),
      opens: r.x ? null : r.a ? { kind: "story" } : r.o ?? null,
      ...(r.x ? { gone: true } : { temp: { by: r.b ?? `Be there within ${Math.max(1, left)} week${left === 1 ? "" : "s"}`, left: leftWords(left) }, wanted: true, fresh: !r.s }),
    });
    if (!r.x && left < soonest) { soonest = left; dest = r.k; }
  }
  return { unlocked, places, fresh, dest };
}

/** You got out at this place: the story beat that plays, or what else opens. Null: nothing of a story's. */
export function arriveAt(c: CareerState, key: string, inTown?: string): { kind: "beat"; arc: string; beat: string } | { kind: "opens"; opens: PlaceOpens } | null {
  const r = placesInTown(c, inTown ?? townOf(c)).find((x) => x.k === key && !x.x);
  if (!r) return null;
  if (r.a) { const [arc, beat] = r.a.split("|"); return { kind: "beat", arc, beat }; }
  return r.o ? { kind: "opens", opens: r.o } : null;
}
