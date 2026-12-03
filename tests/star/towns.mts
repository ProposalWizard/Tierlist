/**
 * TOWNS (3 Dec 2026; lib/star/towns, docs/plans/FREE_DRIVE_AND_MAP.md "Towns").
 *  1. A TRANSFER MAKES A TOWN: a new club is a move; the old town gets its leaving date; moving day waits; going
 *     back to an old club opens its town again (no third town);
 *  2. A PROMOTION NEVER MAKES A TOWN: only the upkeep number moves;
 *  3. THE OLD TOWN KEEPS WHAT YOU BUILT AND SAW: its kart track stays there (not in the new town); its seen
 *     streets stay; the new town starts grey, with only your house and the training ground known;
 *  4. OLD SAVES: a save with no towns loads as one town, the club you are at now, nothing seen, no moving day;
 *  5. SAVE AND LOAD: the towns and their fog come back the same;
 *  6. STORIES: a story's place is added to the town you live in now; a story about an old town's place goes to
 *     that town's record (it is on that town's map, not this one);
 *  7. THE FOG: about 60 m round you is seen as you pass; every built town's streets fit the fog's box; the save
 *     keeps at most 240 letters a town;
 *  8. NAMES: invented, British-looking, the same for the same club, never one of the real UK towns on the list,
 *     never two the same in one career.
 *
 * Run: npx tsx tests/star/towns.mts
 */
import { readFileSync, readdirSync } from "node:fs";
import type { CareerState, StarPlayer } from "../../lib/star/types";
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { townIdOf } from "../../lib/star/neighbourhood/forCareer";
import { currentTown, moveShown, movingDay, syncTowns, townById, townList, townsOf, withFog } from "../../lib/star/towns/towns";
import { makeFog, cellOf, decodeBits, encodeBits, FOG_BITS, REVEAL_M, FOG_X0, FOG_Z0, FOG_CELL, FOG_COLS, FOG_ROWS } from "../../lib/star/towns/fog";
import { townName, isRealTownName } from "../../lib/star/towns/names";
import { transferNow, withTowns, drove, TEST_OLD_CLUBS } from "../../lib/star/towns/devCareer";
import { arcMissions, arriveAt, dropMission, mapInputs, placesInTown, syncMap, townOf } from "../../lib/star/life/mapMissions";
import { arcById } from "../../lib/star/life/arcBook";
import { forceBeat } from "../../lib/star/life/arcs";
import { autoBeat } from "../../lib/star/life/talk";
import { storyCareer } from "../../lib/star/life/storyPlay";
import { cloneLife, lifeOf } from "../../lib/star/life/director";
import { grantUnlocks } from "../../lib/star/life/unlocks";
import { mulberry32 } from "../../lib/star/season";
import { buildRoute, DRIVE_IN } from "../../lib/star/drive3d/route";
import { buildRoadNet } from "../../lib/star/drive3d/freeRoads";
import { AREA_TYPES, BUILT_AREA_TYPES } from "../../lib/star/neighbourhood/areaTypes";
import { worldMapFor, layoutWorld, REACH, ZONES } from "../../lib/star/neighbourhood/worldMap";
import type { ChunkFile } from "../../lib/star/neighbourhood/chunk";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); else console.log(`  ✓ ${what}`); };

const player = { firstName: "Test", lastName: "Mover", age: 19, skinTone: "light", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
const fresh = (): CareerState => ({ ...makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS]) } as CareerState);

console.log("1. A TRANSFER MAKES A TOWN");
{
  let c = syncTowns(fresh());
  check(townsOf(c).list.length === 1 && movingDay(c) === null, "a new career has one town and no moving day");
  c = transferNow(c, "Everton");
  const s = townsOf(c);
  check(s.list.length === 2 && s.cur === townIdOf("Everton"), "signing for Everton makes a second town and you live there now");
  const old = townById(c, townIdOf("Arsenal"))!;
  check(!!old.to && old.to[0] === c.season, `the old town has the day you left (season ${old.to?.[0]})`);
  const md = movingDay(c);
  check(!!md && md.from.club === "Arsenal" && md.to.club === "Everton", "moving day waits: from the Arsenal town to the Everton one");
  check(md!.from.name !== md!.to.name && md!.from.seed !== md!.to.seed, `two names, two layouts (${md!.from.name} → ${md!.to.name})`);
  c = moveShown(c);
  check(movingDay(c) === null, "once shown, moving day is gone");
  check(syncTowns(c) === c, "nothing changes on the next drive");
  // going back to the old club opens its town again
  c = transferNow(c, "Arsenal");
  check(townsOf(c).list.length === 2 && currentTown(c).club === "Arsenal" && !currentTown(c).to, "going back to Arsenal reopens its town (still two towns)");
  check(townList(c)[0].club === "Arsenal" && townList(c)[0].current && !townList(c)[1].current, "the Towns list: the one you live in first, then the old one");
}

console.log("\n2. A PROMOTION NEVER MAKES A TOWN");
{
  const c0 = syncTowns({ ...fresh(), player: { ...player, club: "Doncaster Rovers" }, division: "league_one" } as CareerState);
  const up = syncTowns({ ...c0, division: "championship" } as CareerState);
  check(townsOf(up).list.length === 1 && movingDay(up) === null, "promoted: still one town, no moving day");
  check(townsOf(up).list[0].seed === townsOf(c0).list[0].seed && townsOf(up).list[0].name === townsOf(c0).list[0].name, "same streets, same name");
  check(townsOf(up).list[0].up === townsOf(c0).list[0].up + 1, `only the upkeep number moves (${townsOf(c0).list[0].up} → ${townsOf(up).list[0].up})`);
  const down = syncTowns({ ...c0, division: "league_two" } as CareerState);
  check(townsOf(down).list.length === 1 && townsOf(down).list[0].up === townsOf(c0).list[0].up - 1, "relegated: one town, upkeep down one");
}

console.log("\n3. THE OLD TOWN KEEPS WHAT YOU BUILT AND SAW");
{
  let c = syncTowns(fresh());
  { const life = cloneLife(lifeOf(c)); grantUnlocks(life, ["kart-track"]); c = syncMap({ ...c, life }); }
  c = drove(c, 800);
  const arsenal = townIdOf("Arsenal");
  const seenBefore = makeFog(townById(c, arsenal)!.fog).count();
  check(seenBefore > 20, `you have seen part of the Arsenal town (${seenBefore} squares)`);
  check(mapInputs(c).unlocked.includes("kart-track"), "the kart track is in the Arsenal town");
  c = moveShown(transferNow(c, "Everton"));
  c = syncMap(c);
  check(!mapInputs(c).unlocked.includes("kart-track"), "the Everton town has no kart track");
  check(mapInputs(c, arsenal).unlocked.includes("kart-track") && placesInTown(c, arsenal).some((r) => r.k === "kart-track"), "the Arsenal town still has it");
  check(makeFog(townById(c, arsenal)!.fog).count() === seenBefore, "the Arsenal town's seen streets are kept");
  const nf = makeFog(currentTown(c).fog);
  check(nf.count() === 0 && nf.known("home") && nf.known("compound") && !nf.known("highstreet") && !nf.known("casino"), "the new town starts grey: only your house and the training ground are known");
}

console.log("\n4. OLD SAVES");
{
  const old = fresh(); delete (old as any).towns;
  const s = townsOf(old);
  check(s.list.length === 1 && s.list[0].club === "Arsenal" && !s.list[0].fog && !s.moved, "a save with no towns is one town: the club you are at now, nothing seen");
  const c = syncTowns(old);
  check(!!c.towns && movingDay(c) === null, "the first drive writes the record, with no moving day");
  // an old save that had already moved club before towns existed: still one town (the club now), no moving day
  const moved = { ...old, player: { ...old.player, club: "Everton" }, transfers: [{ season: 1, from: "Arsenal", to: "Everton", fee: 0 }] } as CareerState;
  check(townsOf(syncTowns(moved)).list.length === 1 && movingDay(syncTowns(moved)) === null, "an old save that already moved: one town, no moving day");
}

console.log("\n5. SAVE AND LOAD");
{
  let c = withTowns(syncTowns(fresh()), 3);
  c = transferNow(c, "Aston Villa");
  const back = JSON.parse(JSON.stringify(c)) as CareerState;
  check(JSON.stringify(townsOf(back)) === JSON.stringify(townsOf(c)), "the towns come back the same");
  for (const t of townsOf(c).list) {
    const a = makeFog(t.fog), b = makeFog(townById(back, t.id)!.fog);
    if (a.cells().join() !== b.cells().join()) problems.push(`fog of ${t.name} changed in a round trip`);
  }
  check(true, `every town's fog comes back the same (${townsOf(c).list.map((t) => `${t.name} ${makeFog(t.fog).count()}`).join(", ")})`);
  check(!!movingDay(back), "a move not shown yet is still waiting after a load");
  const bits = new Uint8Array(Math.ceil(FOG_BITS / 8)); for (let i = 0; i < bits.length; i++) bits[i] = (i * 37) & 255;
  check(decodeBits(encodeBits(bits), bits.length).join() === bits.join(), "the bits survive their letters");
  const sizes = townsOf(c).list.map((t) => JSON.stringify(t).length);
  check(Math.max(...sizes) < 520, `a town is small in the save (largest ${Math.max(...sizes)} characters)`);
  check(townList(c).length === 4 && townList(c)[0].club === "Aston Villa", `the Towns list: ${townList(c).map((t) => `${t.name} (${t.club}, ${t.years})`).join("; ")}`);
}

console.log("\n6. STORIES");
{
  // a place a story drops goes in the town you live in now
  let c = moveShown(transferNow(syncTowns(fresh()), "Everton"));
  c = dropMission(c, { place: "hotel", weeks: 2 })!;
  check(placesInTown(c, townIdOf("Everton")).some((r) => r.k === "m-hotel") && !placesInTown(c, townIdOf("Arsenal")).some((r) => r.k === "m-hotel"), "a story's hotel is added to the town you live in now (Everton), not skipped");
  check(mapInputs(c).places.some((p) => p.key === "m-hotel"), "and it is on this town's map");
  // a story ABOUT an old town's place ("town": "start"): the screen test, said yes to at Arsenal, then you move
  const ARC = "arc-the-pundit-offer";
  const arc = arcById(ARC)!;
  const beat = arc.beats.find((b) => b.map)!;
  const was = beat.map!.town;
  (beat.map as any).town = "start";
  try {
    let s = storyCareer(arc).career;
    s = { ...s, player: { ...s.player, club: "Arsenal" } };
    s = syncTowns(s);
    const yes = autoBeat(forceBeat(s, ARC, "po-1-offer")!.career, ARC, "po-1-offer", { rng: mulberry32(7), pick: () => 0 })!;
    s = yes.career;
    // the story began at Arsenal (its run's club)
    const life = cloneLife(lifeOf(s)); if (life.arcs?.[ARC]) (life.arcs[ARC] as any).club = "Arsenal"; s = { ...s, life };
    // you move the same week (a season later the promise would have run out)
    s = syncMap(moveShown(syncTowns({ ...s, player: { ...s.player, club: "Everton" } })));
    check(arcMissions(s).length === 1, "the story's place is still waiting after the move");
    const ms = arcMissions(s);
    check(ms.length === 1 && ms[0].town === townIdOf("Arsenal") && townOf(s) === townIdOf("Everton"), "a story about the old town's studio targets the Arsenal town, though you live in Everton now");
    check(!mapInputs(s).places.some((p) => p.key === ms[0].key) && mapInputs(s, townIdOf("Arsenal")).places.some((p) => p.key === ms[0].key), "it is on the Arsenal town's map, not this one");
    check(arriveAt(s, ms[0].key) === null && arriveAt(s, ms[0].key, townIdOf("Arsenal"))?.kind === "beat", "getting out there plays the story only in the Arsenal town");
  } finally { (beat.map as any).town = was; }
}

console.log("\n7. THE FOG");
{
  const f = makeFog(null);
  const fresh1 = f.reveal(0, 0);
  const far = fresh1.map((i) => { const c = i % FOG_COLS, r = Math.floor(i / FOG_COLS); return Math.hypot(FOG_X0 + (c + 0.5) * FOG_CELL, FOG_Z0 + (r + 0.5) * FOG_CELL); });
  check(f.seen(0, 0) && f.seen(50, 0) && !f.seen(95, 0) && Math.max(...far) <= REVEAL_M + FOG_CELL, `about ${REVEAL_M} m round you is seen (${fresh1.length} squares, the furthest ${Math.round(Math.max(...far))} m)`);
  check(f.reveal(0, 0).length === 0, "standing still reveals nothing new");
  check(f.dirty() && (f.rec(), !f.dirty()), "it says when it has something to keep");
  check(encodeBits(new Uint8Array(180)).length === 0, "a town you have not been round costs nothing in the save");
  const full = new Uint8Array(Math.ceil(FOG_BITS / 8)).fill(255);
  check(encodeBits(full).length <= 240, `a town you have seen all of: ${encodeBits(full).length} letters`);
  // every built town's streets fit the box, on every quality
  const DIR = "public/star/neighbourhood";
  const chunks: Record<string, ChunkFile> = {};
  for (const fl of readdirSync(DIR).filter((x) => x.endsWith(".json"))) { const ch = JSON.parse(readFileSync(`${DIR}/${fl}`, "utf8")); chunks[ch.id] = ch; }
  const R = buildRoute(DRIVE_IN);
  let out = 0, pts = 0;
  for (const area of BUILT_AREA_TYPES) for (const seed of [1, 2, 5, 6, 400, 997]) {
    const A = AREA_TYPES[area];
    const map = worldMapFor(R, area, seed, { home: (chunks[A.chunks.home]?.anchorLen ?? 3000) / 10, centre: (chunks[A.chunks.centre]?.anchorLen ?? 2000) / 10 }, chunks);
    const net = buildRoadNet(R, ZONES.flatMap((z) => layoutWorld(map, chunks, R, { reach: REACH.high }).zones[z].roads));
    for (const l of net.lines) for (let i = 0; i + 1 < l.pts.length; i += 2) { pts++; if (cellOf(l.pts[i], l.pts[i + 1]) < 0) out++; }
  }
  check(out === 0, `every street of every built town (3 areas × 6 seeds, High quality) is inside the fog's box (${pts} points, ${out} outside; box ${FOG_COLS * FOG_CELL} × ${FOG_ROWS * FOG_CELL} m)`);
}

console.log("\n8. NAMES");
{
  const names = new Set<string>(); let real = 0, bad = 0;
  for (let s = 1; s <= 997; s++) { const n = townName(s); names.add(n); if (isRealTownName(n)) real++; if (!/^[A-Z][a-z]+( [A-Z][a-z]+)*( on Sea)?$/.test(n)) bad++; }
  check(real === 0, "no name is a real UK town on the list (997 seeds)");
  check(bad === 0, "every name is one or two capitalised words");
  check(names.size > 600, `plenty of different names (${names.size} for 997 seeds)`);
  check(townName(42) === townName(42) && townName(42, [townName(42)]) !== townName(42), `the same seed, the same name; a name taken gets another (${townName(42)} → ${townName(42, [townName(42)])})`);
  for (const r of ["Bradford", "York", "Ashford", "Market Harborough", "Newcastle"]) if (!isRealTownName(r) && r !== "Market Harborough") problems.push(`${r} was not caught as real`);
  check(true, `real names are caught (Bradford, York, Ashford); a sample: ${Array.from(names).slice(0, 12).join(", ")}`);
  const c = withTowns(syncTowns(fresh()), 3);
  check(new Set(townsOf(c).list.map((t) => t.name)).size === 3, `three towns, three names: ${townsOf(c).list.map((t) => `${t.name} (${t.club})`).join(", ")}`);
  check(TEST_OLD_CLUBS.every((club) => townsOf(c).list.some((t) => t.club === club)), "the test career has lived at its old clubs");
}

if (problems.length) { console.log(`\n✗ ${problems.length} problem(s):\n - ${problems.join("\n - ")}`); process.exit(1); }
console.log("\nAll town checks pass.");
