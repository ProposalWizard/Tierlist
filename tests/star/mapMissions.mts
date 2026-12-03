/**
 * PLACES A STORY PUTS ON THE DRIVING MAP (3 Dec 2026; lib/star/life/mapMissions.ts, lib/star/drive3d/placeDefs.ts,
 * lib/star/neighbourhood/forCareer.ts).
 *  1. THE STREETS BELONG TO THE CLUB: for every club on the English ladder, a promotion or a relegation never
 *     changes the map (its area and its layout); only the "upkeep" value moves;
 *  2. A PERMANENT PLACE: buying the kart track puts one record in the save, in the town you live in; it is new
 *     until the map has shown it, then it is just there; getting out opens the kart race;
 *  3. TOWNS: after a move to another club the old town keeps its places, the new town does not have them, and a
 *     story's place is added to the town you live in NOW;
 *  4. A TEMPORARY PLACE WITH NO STORY: one plain call drops it; it has its deadline; it ends when its weeks run
 *     out, is shown leaving once, then its record is gone;
 *  5. A STORY'S PLACE (the worked example: the screen test's studio): saying yes puts the studio on the map with
 *     its deadline; with the map on the beat waits for you to drive there; arriving opens that beat; playing it
 *     takes the studio off; never turning up breaks the promise (it costs you) and takes the studio off;
 *  6. the save keeps the records (migrate) and never more than 24.
 *
 * Run: npx tsx tests/star/mapMissions.mts
 */
import { mapForCareer, clubHomeLevel, townIdOf } from "../../lib/star/neighbourhood/forCareer";
import * as CLUBS from "../../lib/star/clubs";
import type { CareerDivision } from "../../lib/star/calendar";
import type { CareerState } from "../../lib/star/types";
import { arriveAt, arcMissions, dropMission, endMission, mapInputs, markShown, placesInTown, syncMap, townOf, townsOf, MAX_MAP_RECS } from "../../lib/star/life/mapMissions";
import { arcById } from "../../lib/star/life/arcBook";
import { arcMoment, forceBeat, playEnding } from "../../lib/star/life/arcs";
import { autoBeat } from "../../lib/star/life/talk";
import { storyCareer, jumpTo } from "../../lib/star/life/storyPlay";
import { cloneLife, lifeOf } from "../../lib/star/life/director";
import { lifeWeek } from "../../lib/star/life/people";
import { clubSlug, grantUnlocks } from "../../lib/star/life/unlocks";
import { migrateLife } from "../../lib/star/life/migrate";
import { PLACE_DEFS, PLACE_DEF_BY_ID, placeForUnlock } from "../../lib/star/drive3d/placeDefs";
import { mulberry32 } from "../../lib/star/season";
import { beatMapProblems, validateArcBook } from "../../lib/star/life/validateArcs";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); else console.log(`  ✓ ${what}`); };

console.log("1. THE STREETS BELONG TO THE CLUB");
{
  const DIVS: CareerDivision[] = ["premier", "championship", "league_one", "league_two", "national_league"] as CareerDivision[];
  const lists = [CLUBS.PREMIER_LEAGUE_CLUBS, CLUBS.CHAMPIONSHIP_CLUBS, CLUBS.LEAGUE_ONE_CLUBS, CLUBS.LEAGUE_TWO_CLUBS, CLUBS.NATIONAL_LEAGUE_CLUBS, CLUBS.NATIONAL_LEAGUE_NORTH_CLUBS, CLUBS.NATIONAL_LEAGUE_SOUTH_CLUBS];
  let clubs = 0, moved = 0, upkeeps = new Set<number>();
  for (const list of lists) for (const club of list) {
    clubs++;
    const maps = DIVS.map((division) => mapForCareer({ player: { club }, division }));
    if (new Set(maps.map((m) => `${m.area}|${m.seed}|${m.town}`)).size !== 1) moved++;
    for (const m of maps) upkeeps.add(m.upkeep);
  }
  check(moved === 0, `no club's map changes with its division (${clubs} clubs, each in 5 divisions; ${moved} changed)`);
  check(upkeeps.size >= 3 && Math.min(...upkeeps) >= 0 && Math.max(...upkeeps) <= 4, `the upkeep value is what moves (seen: ${Array.from(upkeeps).sort().join(", ")})`);
  const up = mapForCareer({ player: { club: CLUBS.LEAGUE_TWO_CLUBS[0] }, division: "league_one" as CareerDivision }), same = mapForCareer({ player: { club: CLUBS.LEAGUE_TWO_CLUBS[0] }, division: "league_two" as CareerDivision });
  check(up.upkeep === same.upkeep + 1 && same.upkeep === 2, "a promotion raises upkeep by one; the club in its listed division is 2");
  check(clubHomeLevel("Arsenal") === 0 && clubHomeLevel("No Such Club") === null, "a club's listed division is fixed; a club in no list has none");
  check(townIdOf("Brighton & Hove Albion") === clubSlug("Brighton & Hove Albion"), "the town's id is the story book's own club slug");
  check(mapForCareer({ player: { club: "Arsenal" } }).seed !== mapForCareer({ player: { club: "Everton" } }).seed, "two clubs have two layouts");
  const made = DIVS.map((division) => mapForCareer({ player: { club: "No Such Club" }, division }));
  check(new Set(made.map((m) => `${m.area}|${m.seed}`)).size === 1, "a made-up club (in no list) keeps one map in every division too");
}

const rng = mulberry32(7);
const pundit = arcById("arc-the-pundit-offer")!;
const base = (): CareerState => storyCareer(pundit).career;
const withUnlock = (c: CareerState, id: string): CareerState => { const life = cloneLife(lifeOf(c)); grantUnlocks(life, [id]); return { ...c, life }; };

console.log("\n2. A PERMANENT PLACE");
let c = base();
{
  check(mapInputs(syncMap(c)).unlocked.length === 0 && (syncMap(c).life?.mp ?? []).length === 0, "a career with nothing built has no records");
  c = syncMap(withUnlock(c, "kart-track"));
  const here = placesInTown(c, townOf(c));
  check(here.length === 1 && here[0].k === "kart-track" && here[0].t === townOf(c) && here[0].u === undefined, "the kart track has one record, in the town you live in, with no end");
  let m = mapInputs(c);
  check(m.unlocked.includes("kart-track") && m.fresh.includes("kart-track"), "it is on the map, and new");
  check(syncMap(c) === c, "bringing the records up to date twice changes nothing");
  c = markShown(c, { fresh: ["kart-track"], gone: [] });
  m = mapInputs(c);
  check(m.unlocked.includes("kart-track") && m.fresh.length === 0, "once the map has shown it, it is just there");
  const o = PLACE_DEF_BY_ID.get("kart-track")!.opens;
  check(o?.kind === "game" && o.game === "karting", "getting out at it opens the kart race");
  check(PLACE_DEFS.filter((d) => d.unlock).every((d) => placeForUnlock(d.unlock!) === d), "every place unlock finds its definition");
}

console.log("\n3. TOWNS");
{
  const old = townOf(c);
  const other = CLUBS.PREMIER_LEAGUE_CLUBS.find((x) => clubSlug(x) !== old)!;
  let moved: CareerState = syncMap({ ...c, player: { ...c.player, club: other } });
  check(townOf(moved) === clubSlug(other) && townOf(moved) !== old, "a move to another club is another town");
  check(mapInputs(moved).unlocked.length === 0, "the new town does not have the old town's kart track");
  check(placesInTown(moved, old).some((r) => r.k === "kart-track"), "the old town still has it");
  moved = dropMission(moved, { place: "hotel", weeks: 2 })!;
  check(placesInTown(moved, townOf(moved)).some((r) => r.k === "m-hotel") && !placesInTown(moved, old).some((r) => r.k === "m-hotel"), "a new place is added to the town you live in now");
  check(townsOf(moved)[0] === townOf(moved) && townsOf(moved).includes(old) && townsOf(moved).length === 2, "the career knows both towns, the one you live in first");
  const back = syncMap({ ...moved, player: { ...moved.player, club: c.player.club } });
  check(mapInputs(back).unlocked.includes("kart-track") && !mapInputs(back).places.some((p) => p.key === "m-hotel"), "back in the old town: its kart track, and not the other town's hotel");
}

console.log("\n4. A TEMPORARY PLACE WITH NO STORY");
{
  check(dropMission(c, { place: "no-such-place", weeks: 1 }) === null, "a place that is not in the registry is refused");
  let d = dropMission(c, { place: "restaurant", name: "The Copper Kettle", by: "Be there by Thursday", weeks: 1, opens: { kind: "story-place", place: "cage-pitch" } })!;
  d = syncMap(d);
  let m = mapInputs(d);
  const p = m.places.find((x) => x.key === "m-restaurant");
  check(!!p && p.name === "The Copper Kettle" && p.temp?.by === "Be there by Thursday" && p.temp.left === "1 week left" && p.wanted === true && p.fresh === true, "it is on the map with its name, its deadline and a star, and is new");
  check(m.dest === "m-restaurant", "the drive offers the route to it");
  const a = arriveAt(d, "m-restaurant");
  check(a?.kind === "opens" && a.opens.kind === "story-place", "getting out there opens what it was given");
  check(dropMission(d, { place: "restaurant", weeks: 3 })!.life!.mp!.filter((r) => r.k === "m-restaurant").length === 1, "dropping the same one again replaces it");
  const own = dropMission(d, { place: { id: "boat-yard", name: "The boat yard", icon: "office", site: "edge" }, weeks: 0 })!;
  check(mapInputs(syncMap(own)).places.some((x) => x.key === "m-boat-yard" && x.temp?.left === "Last week"), "a place of your own (not in the registry) works too");
  d = markShown(d, { fresh: ["m-restaurant"], gone: [] });
  const later = syncMap({ ...d, week: d.week + 2 });
  m = mapInputs(later);
  check(m.places.find((x) => x.key === "m-restaurant")?.gone === true && m.dest === null && arriveAt(later, "m-restaurant") === null, "after its weeks it is over: shown leaving, no route, nothing opens");
  const after = markShown(later, { fresh: [], gone: ["m-restaurant"] });
  check(!(after.life?.mp ?? []).some((r) => r.k === "m-restaurant"), "once it has been seen to leave, its record is gone");
  const never = syncMap({ ...dropMission(c, { place: "park", weeks: 0 })!, week: c.week + 3 });
  check(!(never.life?.mp ?? []).some((r) => r.k === "m-park"), "one that ended before the map ever showed it leaves no trace");
  const ended = syncMap(endMission(d, "m-restaurant"));
  check(mapInputs(ended).places.find((x) => x.key === "m-restaurant")?.gone === true, "a mission can be ended by a call too");
  check(endMission(c, "kart-track").life!.mp!.every((r) => !r.x), "a permanent place cannot be ended");
}

console.log("\n5. A STORY'S PLACE: the screen test's studio");
{
  let s = base();
  check(arcMissions(s).length === 0, "before the phone call there is no studio");
  const yes = autoBeat(forceBeat(s, "arc-the-pundit-offer", "po-1-offer")!.career, "arc-the-pundit-offer", "po-1-offer", { rng, pick: () => 0 });
  check(!!yes && yes.end === "yes", "you say yes to the screen test");
  s = syncMap(yes!.career);
  const ms = arcMissions(s);
  check(ms.length === 1 && ms[0].name === "Pike Lane Studios" && ms[0].place === "tv-studio" && /Sunday/.test(ms[0].by) && ms[0].town === townOf(s), `the studio is on the map of the town you live in, with its deadline ("${ms[0]?.by}")`);
  const m = mapInputs(s);
  const p = m.places.find((x) => x.key === ms[0].key);
  check(!!p?.temp && p.fresh === true && p.opens?.kind === "story" && m.dest === ms[0].key, "it is new, has a clock, opens the story, and the drive offers the route");
  // the map is on: the beat waits for you; the map is off: it plays where it always did
  const until = ms[0].until;
  const atWeek = { ...s, week: s.week + Math.max(0, until - lifeWeek(s)) };
  const on = arcMoment(atWeek, "home:evening", { rng: mulberry32(3), mapOn: true });
  check(!on.screens.some((b) => b.arc === "arc-the-pundit-offer" && b.beat === "po-2-studio"), "with the map on, the screen test does not start by itself");
  const a = arriveAt(s, ms[0].key);
  check(a?.kind === "beat" && a.arc === "arc-the-pundit-offer" && a.beat === "po-2-studio", "getting out at the studio opens the screen test");
  s = markShown(s, { fresh: [ms[0].key], gone: [] });
  // you turn up
  const o = forceBeat(s, "arc-the-pundit-offer", "po-2-studio")!;
  const played = syncMap(playEnding(o.career, o.live, "kind", { rng }).career);
  check(arcMissions(played).length === 0 && mapInputs(played).places.find((x) => x.key === ms[0].key)?.gone === true, "after the screen test the studio is shown leaving the map");
  check((lifeOf(played).promises ?? []).some((x) => x.id === "p-studio" && x.st === "kept"), "turning up kept the promise");
  // you never turn up
  const j = jumpTo(s, until + 2, "arc-the-pundit-offer", mulberry32(5));
  const missed = syncMap(j.career);
  check((lifeOf(missed).promises ?? []).some((x) => x.id === "p-studio" && x.st === "broken"), "never turning up breaks the promise (your agent remembers)");
  check(arcMissions(missed).length === 0 && mapInputs(missed).places.find((x) => x.key === ms[0].key)?.gone === true && arriveAt(missed, ms[0].key) === null, "and the studio is shown leaving the map");
  // a "no" never puts it there
  const no = autoBeat(forceBeat(base(), "arc-the-pundit-offer", "po-1-offer")!.career, "arc-the-pundit-offer", "po-1-offer", { rng, pick: () => 2 });
  check(!!no && arcMissions(no.career).length === 0, "saying no never puts the studio on the map");
}

console.log("\n5b. A STORY'S PLACE IS CHECKED (validateArcs.ts beatMapProblems)");
{
  const studio = pundit.beats.find((b) => b.map)!;
  check(beatMapProblems(pundit, studio).length === 0, "the screen test's studio passes the checks");
  check(validateArcBook([pundit]).filter((p) => /map:/.test(p.problem)).length === 0, "the story book's check finds nothing wrong with it");
  const bad = (m: unknown) => beatMapProblems(pundit, { ...studio, map: m as typeof studio.map });
  check(bad({ ...studio.map, place: "moon-base" }).some((x) => /registry/.test(x)), "a place not in the registry is refused");
  check(bad({ ...studio.map, until: { promise: "p-nope" } }).some((x) => /not one of this story/.test(x)), "a promise the story does not have is refused");
  check(bad({ ...studio.map, until: { weeks: 2, missed: "no-such-end" } }).some((x) => /missed/.test(x)), "a missed ending the beat does not have is refused");
  check(bad({ ...studio.map, name: "A name far too long for the little map card" }).some((x) => /28/.test(x)), "a name too long for the card is refused");
  check(bad({ ...studio.map, place: { id: "boat-yard", name: "The boat yard", icon: "rocket", site: "edge" } }).some((x) => /picture/.test(x)), "a story's own place with an unknown picture is refused");
  const first = { ...pundit.beats[0], map: studio.map };
  check(beatMapProblems({ ...pundit, beats: [first, ...pundit.beats.slice(1)] }, first).some((x) => /first beat/.test(x)), "the story's first beat cannot be a place on the map");
}

console.log("\n6. THE SAVE");
{
  let d = c;
  for (let i = 0; i < 30; i++) d = dropMission(d, { place: "park", key: `m-${i}`, weeks: 4 })!;
  check(d.life!.mp!.length === MAX_MAP_RECS, `never more than ${MAX_MAP_RECS} records`);
  const kept = migrateLife(JSON.parse(JSON.stringify(c.life)));
  check(JSON.stringify(kept.mp) === JSON.stringify(c.life!.mp), "the save keeps the records as they were");
  const bad = migrateLife({ ...JSON.parse(JSON.stringify(c.life)), mp: [{ k: "x" }, null, 4, { k: "ok", p: "park", t: "arsenal", w: 3 }] });
  check(bad.mp?.length === 1 && bad.mp[0].k === "ok", "a broken record is dropped, a good one kept");
}

if (problems.length) { console.error(`\n✗ ${problems.length} problem(s):\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("\nmap missions: all good");
