import type { LeaguePlayer, LeagueSquad, LeagueTeam, SquadPlayer } from "./types";
import { generateSquad, clubNameSeed } from "./squadData";
import { shortNameOf } from "./realSquad";
import { STAR_FIFA_YEAR, SQUAD_FETCH_INIT } from "./edition";
import { getTuning } from "./tuningStore";
import { divisionOf } from "./clubs";
import { rememberFetchedSquads } from "./squadSaveCodec";
import { profileOf } from "./data/clubProfiles";
import { squadRating, dataRating } from "./world/clubRating";
import type { CareerDivision } from "./calendar";

/**
 * THE OTHER NINETEEN DRESSING ROOMS.
 *
 * Your own club's squad lives on `career.squad` and is a full `SquadPlayer` —
 * it has to be, because those men appear on the pitch, get named in commentary
 * and carry career totals. Nobody else's does. The rest of the division only
 * ever needs to answer one question — "who scored?" — so it is stored as thin as
 * that question allows: an id, a name, a position, a rating, and this season's
 * two numbers.
 *
 * Measured: twenty squads stored this way are 15.6 KB. Stored as full
 * `SquadPlayer`s, with image URLs and nationalities, they are 105 KB. Neither
 * threatens a 5 MB budget, but the thin one leaves the room for the things that
 * come after — transfers, matchups, a squad you can actually look at.
 */

type Pos = SquadPlayer["position"];

/**
 * How many of a club's players the CAREER keeps, and in what order.
 *
 * A matchday squad, not a wage bill: it exists to answer "who scored?" in
 * matches you are not in, and a club's twenty-fifth choice never will. Twenty
 * is therefore a CEILING and never a quota — a club with sixteen players fit
 * to fill these slots keeps sixteen. (It used to be topped up to twenty with
 * invented names; see buildLeagueSquad for why that is gone.)
 *
 * The squad builder asks for `keepAll` and gets the lot, because there the
 * question is different — you are picking a side, and a side is picked from
 * everybody.
 */
const POSITION_ORDER: Pos[] = [
  "GK", "CB", "CB", "RB", "LB", "CDM", "CM", "CM", "RW", "LW", "CAM", "ST",
  "GK", "CB", "CDM", "CM", "RW", "LW", "CAM", "ST",
];

/** SoFIFA writes positions as a list, and inconsistently. Split on non-letters. */
function positionsOf(raw: string): string[] {
  return (raw || "").split(/[^A-Za-z]+/).map(p => p.trim().toUpperCase()).filter(Boolean);
}

const NEIGHBOURS: Record<Pos, string[]> = {
  GK: [],
  CB: ["RB", "LB", "CDM"],
  RB: ["RM", "RWB", "CB", "RW"],
  LB: ["LM", "LWB", "CB", "LW"],
  CDM: ["CM", "CB"],
  CM: ["CDM", "CAM", "LM", "RM"],
  CAM: ["CM", "LW", "RW", "ST", "LM", "RM"],
  RW: ["RM", "LW", "ST", "CAM"],
  LW: ["LM", "RW", "ST", "CAM"],
  ST: ["CF", "LW", "RW", "CAM"],
};

/** Every position he's listed for that this game actually models. See
 *  realSquad.ts's identical helper — kept local rather than shared because
 *  the two files already duplicate positionsOf/fit/NEIGHBOURS this way. */
const VALID_ROLES = new Set<Pos>(["GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LW", "RW", "ST"]);
export function rolesOf(raw: string): Pos[] {
  const out: Pos[] = [];
  for (const tok of positionsOf(raw)) {
    const role = tok as Pos;
    if (VALID_ROLES.has(role) && !out.includes(role)) out.push(role);
  }
  return out;
}

function fit(slot: Pos, positions: string): number {
  const ps = positionsOf(positions);
  if (ps.length === 0) return 0;
  if (slot === "GK") return ps[0] === "GK" ? 100 : 0;
  if (ps.includes("GK")) return 0;
  if (ps[0] === slot) return 100;
  if (ps.includes(slot)) return 82;
  const near = NEIGHBOURS[slot] ?? [];
  for (let i = 0; i < near.length; i++) if (ps.includes(near[i])) return 64 - i * 6;
  return OUT_OF_POSITION_FIT;
}

/** `fit` for a man playing nowhere near his own position: a body, not a fit. */
export const OUT_OF_POSITION_FIT = 12;

/** What the endpoint gives back, of the parts we use. */
export interface RosterRow {
  id: string; name: string; positions: string; overall: number;
  image?: string; nation?: string; age?: number; highPotential?: boolean;
  worldClassPotential?: boolean;
  /** See LeaguePlayer's own six attribute fields (types.ts). */
  pace?: number; shooting?: number; passing?: number;
  dribbling?: number; defending?: number; physical?: number;
}

/**
 * Fill a shape from a roster.
 *
 * Greedy by SLOT rather than by player, the same way `realSquad.ts` does it and
 * for the same reason: taking the twenty best players and then assigning
 * positions gives you four centre-backs and no left-back.
 */
export function buildLeagueSquad(club: string, roster: RosterRow[], keepAll = false): LeagueSquad {
  // A club with zero rows is the same problem as a club with a few, just at
  // the far end of it — see the "thin club fields a short bench" note just
  // below, which already stopped a THIN real squad being padded out with
  // invented names. This used to reach for `generatedSquad` at exactly
  // zero, which is how a whole fake player — "Bernardo Clark", by name —
  // ended up posing as a real signing once the international transfer
  // window (leagueTransfers.ts's runInternationalWindow) started actually
  // trading players in and out of `externalSquads`: one European club this
  // career has no real rows for yet still got a full invented XI, silently
  // indistinguishable from its real neighbours, and one of them then moved
  // for real money to a club that does exist. An empty squad here is
  // honest — this club has no real players on record — and every consumer
  // already has to tolerate a club with FEW real players without crashing,
  // so tolerating one with none is the same handling at its limit, not new.
  //
  // One deliberate, narrowly-scoped exception: League One/Two/National
  // League/its pool are genuinely new to this game and will NEVER have a
  // real DB row — see clubs.ts's own note on why these three tiers exist as
  // real hats with generated squads rather than played divisions. Falling
  // back to a generated squad ONLY for a club actually tagged one of these
  // four divisions (never for a Championship/pool/premier club that merely
  // has a temporarily-thin real fetch) keeps the "Bernardo Clark" bug this
  // comment describes from ever coming back for clubs that DO have real
  // data on file.
  if (!roster.length) {
    const div = divisionOf(club);
    if (div === "league_one" || div === "league_two" || div === "national_league"
      || div === "national_league_north" || div === "national_league_south") {
      return generatedSquad(club, avgOverallFor(club));
    }
    return { club, players: [] };
  }

  const taken = new Set<string>();
  const players: LeaguePlayer[] = [];

  for (const slot of POSITION_ORDER) {
    let best: RosterRow | null = null;
    let bestScore = -1;
    let bestFit = 0;
    for (const p of roster) {
      if (taken.has(p.id)) continue;
      const f = fit(slot, p.positions);
      if (f <= 0) continue;
      const score = f * 100 + p.overall;
      if (score > bestScore) { bestScore = score; best = p; bestFit = f; }
    }
    if (!best) continue;
    taken.add(best.id);
    players.push({
      // A man who only fills this slot as a spare body (fit 12: nothing in
      // his positions is this slot or next to it) keeps his own position.
      // Labelled with the slot, Man City's centre-back Khusanov became their
      // second striker on day one (no second real striker to fill it) and
      // scored like one: Golden Boot, 24 goals (Mikey's playtest, 8 Oct 2026).
      id: best.id, name: best.name, position: bestFit > OUT_OF_POSITION_FIT ? slot : naturalPosition(best.positions),
      overall: best.overall || 65, goals: 0, assists: 0,
      // Left genuinely absent, not backfilled with a fake face here —
      // `shouldUpgradeLeagueSquads` below reads exactly this field's real
      // coverage to detect a stale pre-image snapshot; baking a fake value
      // into every row would make that ratio always read 100% and blind
      // the detector forever. The fake-face fallback for display lives at
      // the render/Identity layer instead (CanvasMatch.tsx's
      // `oppXIForCast`), never written back into this field.
      ...(best.image ? { image: best.image } : {}),
      ...(best.nation ? { nation: best.nation } : {}),
      ...(best.age ? { age: best.age } : {}),
      ...(best.highPotential ? { highPotential: true } : {}),
      ...(best.worldClassPotential ? { worldClassPotential: true } : {}),
      ...(best.pace ? { pace: best.pace } : {}),
      ...(best.shooting ? { shooting: best.shooting } : {}),
      ...(best.passing ? { passing: best.passing } : {}),
      ...(best.dribbling ? { dribbling: best.dribbling } : {}),
      ...(best.defending ? { defending: best.defending } : {}),
      ...(best.physical ? { physical: best.physical } : {}),
      positions: rolesOf(best.positions),
    });
  }

  // ── A thin club fields a short bench, not an invented one ──
  //
  // This used to top a club up to twenty from `generatedSquad`, whose names
  // are a random first name and a random surname drawn from two lists of real
  // footballers — so West Ham lined up with "Andres Modric" and "Vinicius
  // Muller" sitting among their actual squad. Reported as exactly that.
  //
  // Nothing needs twenty. Nine substitutes is a maximum a real team sheet is
  // allowed, never a quota it has to meet, and every consumer here reads the
  // array as "whoever this club has": `autoPick` fills the eleven it can,
  // `averageStartingXIRating` averages the first eleven, the bench is
  // `slice(0, 9)` of whatever is left. A club with sixteen real players now
  // shows sixteen real players.

  // ── …and everybody else, when the whole squad is wanted ──
  //
  // The shape above is filled first on purpose, so the twenty who would start
  // and sit are in a sensible order. What is left over is the rest of the
  // register — the fourth-choice keeper, the academy right-back — appended in
  // rating order and each in his own position rather than squeezed into a slot
  // the formation happened to have going spare.
  if (keepAll) {
    for (const p of roster) {
      if (taken.has(p.id)) continue;
      taken.add(p.id);
      players.push(rowToLeaguePlayer(p));
    }
  }
  return { club, players };
}

/**
 * Saves made before the out-of-position fix (8 Oct 2026) still carry the old
 * slot labels: Man City's Khusanov stored as a striker. Once a load has filled
 * each player's real positions back in (hydrateSquads), anybody labelled with
 * a position that is nowhere near his own goes back to his own. Returns the
 * same array when nothing needed changing.
 */
export function relabelOutOfPosition(squads: LeagueSquad[]): LeagueSquad[] {
  let changed = false;
  const out = squads.map(s => {
    let clubChanged = false;
    const players = s.players.map(p => {
      if (!p.positions?.length || p.positions.includes(p.position)) return p;
      const raw = p.positions.join(",");
      if (fit(p.position, raw) > OUT_OF_POSITION_FIT) return p;
      clubChanged = true;
      return { ...p, position: naturalPosition(raw) };
    });
    if (!clubChanged) return s;
    changed = true;
    return { ...s, players };
  });
  return changed ? out : squads;
}

/**
 * Squads follow their clubs up and down the ladder. `clubs` is next season's
 * division. A club in `league` but not in `clubs` moves to `external`; a club
 * in `clubs` with no league squad takes its own from `external` if it has
 * one there. Anything still missing is fetched by the page, as before.
 */
export function moveSquadsWithLadder(
  league: LeagueSquad[], external: LeagueSquad[], clubs: string[],
): { leagueSquads: LeagueSquad[]; externalSquads: LeagueSquad[] } {
  const inDivision = new Set(clubs);
  const staying = league.filter(s => inDivision.has(s.club));
  const leaving = league.filter(s => !inDivision.has(s.club));
  const have = new Set(staying.map(s => s.club));
  const arriving = external.filter(s => inDivision.has(s.club) && !have.has(s.club));
  const leavingClubs = new Set(leaving.map(s => s.club));
  return {
    leagueSquads: [...staying, ...arriving],
    externalSquads: [
      ...external.filter(s => !inDivision.has(s.club) && !leavingClubs.has(s.club)),
      ...leaving,
    ],
  };
}

/**
 * A fetched squad with nobody in it who already plays for another club in
 * this career. The database still lists a player at his day-one club after
 * the game has sold him; without this he would turn up twice.
 */
export function withoutPlayersElsewhere(fresh: LeagueSquad[], world: LeagueSquad[]): LeagueSquad[] {
  const placed = new Map<string, string>();
  for (const s of world) for (const p of s.players) placed.set(p.id, s.club);
  return fresh.map(s => {
    const players = s.players.filter(p => { const at = placed.get(p.id); return !at || at === s.club; });
    return players.length === s.players.length ? s : { ...s, players };
  });
}

/**
 * Your own club's full register, added to the squad the career already has
 * rather than replacing it: only men the career has no record of at all are
 * added. Replacing it (mergeLeagueSquadStats) undid every transfer the club
 * had made, the moment you signed for it.
 */
export function addFullRoster(full: LeagueSquad, current: LeagueSquad | undefined, world: LeagueSquad[]): LeagueSquad {
  // Still on its made-up stand-ins (standInSquads.ts): the real register takes over, not joins them.
  if (!current || (current.players.length > 0 && current.players.every(p => p.id.startsWith("gen:")))) return withoutPlayersElsewhere([full], world)[0];
  const known = new Set<string>();
  for (const s of world) for (const p of s.players) known.add(p.id);
  for (const p of current.players) known.add(p.id);
  const extra = full.players.filter(p => !known.has(p.id));
  return extra.length ? { ...current, players: [...current.players, ...extra] } : current;
}

/** A row as a `LeaguePlayer`, in his own natural position — no formation slot
 *  assumed. Shared by `buildLeagueSquad`'s `keepAll` branch and
 *  `fetchFreeAgents`, neither of which is filling XI/bench order. */
function rowToLeaguePlayer(p: RosterRow): LeaguePlayer {
  return {
    id: p.id, name: p.name, position: naturalPosition(p.positions),
    overall: p.overall || 60, goals: 0, assists: 0,
    // See buildLeagueSquad's own note just above — same reason this stays
    // a real-or-absent field rather than ever getting a fake value baked in.
    ...(p.image ? { image: p.image } : {}),
    ...(p.nation ? { nation: p.nation } : {}),
    ...(p.age ? { age: p.age } : {}),
    ...(p.highPotential ? { highPotential: true } : {}),
    ...(p.worldClassPotential ? { worldClassPotential: true } : {}),
    ...(p.pace ? { pace: p.pace } : {}),
    ...(p.shooting ? { shooting: p.shooting } : {}),
    ...(p.passing ? { passing: p.passing } : {}),
    ...(p.dribbling ? { dribbling: p.dribbling } : {}),
    ...(p.defending ? { defending: p.defending } : {}),
    ...(p.physical ? { physical: p.physical } : {}),
    positions: rolesOf(p.positions),
  };
}

/** What he actually is, for a man the formation had no slot for. */
export function naturalPosition(positions: string): Pos {
  const ps = positionsOf(positions);
  const VALID: Pos[] = ["GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LW", "RW", "ST"];
  for (const p of ps) {
    if ((VALID as string[]).includes(p)) return p as Pos;
    // The ones SoFIFA uses that our ten do not.
    if (p === "LM") return "LW";
    if (p === "RM") return "RW";
    if (p === "LWB") return "LB";
    if (p === "RWB") return "RB";
    if (p === "CF") return "ST";
  }
  return "CM";
}

/**
 * The target average overall for a generated (fake) squad, by which of the
 * new lower divisions the club is actually in — given directly: League One
 * clubs with no real data average 63, League Two 58, National League (and
 * its four-club waiting pool, "same tier as National League") 55. Every
 * other generated club (Championship, the old five-club promotion pool,
 * "Other") keeps the flat ~73 this function always used, unchanged.
 */
function avgOverallFor(club: string): number {
  const div = divisionOf(club);
  if (div === "league_one") return 63;
  if (div === "league_two") return 58;
  if (div === "national_league") return 55;
  // National League North/South (1 Oct 2026): one rung below, three points
  // lower — the same size of step League Two -> National League takes.
  // North/South 53 and Step 3 50, as given (2 Oct 2026 club sheet); a club
  // with its own figure in that sheet uses it.
  const given = profileOf(club)?.avgRating;
  if (given !== undefined && (div === "national_league_north" || div === "national_league_south" || div === "step3_north" || div === "step3_south")) return given;
  if (div === "national_league_north" || div === "national_league_south") return 53;
  if (div === "step3_north" || div === "step3_south") return 50;
  return 73;
}

/**
 * Nobody real available: the club still has a team, it is just an invented
 * one. `avgOverall` centres the generated ratings — the original flat
 * `62 + (hash % 22)` is exactly what falls out of the default (73), kept
 * byte-identical for every existing caller that doesn't pass one.
 */
/**
 * An invented squad for a club the career holds no players for, centred on
 * its division's level (Mikey's phone test, 17 Nov 2026: a cup opponent
 * fielded "every single free agent that was available").
 */
export function inventedSquadFor(club: string): LeagueSquad {
  return generatedSquad(club, avgOverallFor(club));
}

function generatedSquad(club: string, avgOverall = 73): LeagueSquad {
  const low = Math.max(30, Math.round(avgOverall) - 11);
  return {
    club,
    players: generateSquad(clubNameSeed(club)).map((p, i) => ({
      id: `gen:${club}:${i}`,
      name: p.name,
      position: p.position,
      overall: low + ((clubNameSeed(club) + i * 7) % 22),
      goals: 0,
      assists: 0,
      image: p.imageUrl,
    })),
  };
}

/**
 * Was this division fetched before faces and flags existed?
 *
 * `image` and `nation` were added to the query well after clubs started being
 * cached — a career already holding a full set of `leagueSquads` never re-fetches
 * (see `fetchLeagueSquads`'s caller, which only asks when the list is empty), so
 * every save made before this landed is stuck showing initials and no flag for
 * the other nineteen clubs forever, while its OWN squad — fetched by a different
 * path that always carried these fields — looks fine. That mismatch is the whole
 * bug: one side of the pitch has faces, the other does not.
 *
 * `nation` is the primary signal rather than `image`: a database can legitimately
 * have no photo for plenty of players, but a whole division with not one
 * nationality set is not a sparse import, it is a cache from before the column
 * was read.
 *
 * The second check exists for a narrower, later bug: a career loaded from a
 * STALE save can have nations but very few images — a snapshot taken before an
 * image merge finished, then written back over a more complete local copy by
 * the cloud-save load path (see loadCareerFromCloud's caller). `nation` and
 * `image` come off the same fetched row and a real fetch never returns one
 * without the other, so plenty of nations paired with almost no images is not
 * "some players legitimately have no photo" — it is exactly this. A generated
 * filler player (topping up a thin roster) has neither field, so it never
 * counts against the ratio; only rows that came from a real fetch do.
 */
export function shouldUpgradeLeagueSquads(squads: LeagueSquad[]): boolean {
  if (squads.length === 0) return false;
  // Regens (worldAgeing.ts, ids "rg<season>.") are invented boys with no
  // flag or photo on purpose — a world twenty seasons old is nearly all of
  // them, and that is not a cache from before flags existed.
  const real = squads.flatMap(s => s.players).filter(p => !/^rg\d+\./.test(p.id));
  if (real.length === 0) return false;
  const withNation = real.filter(p => p.nation);
  if (withNation.length === 0) return true;
  // Below this it takes only ONE real nationality anywhere to trust the rest
  // of the import — see that exact test. The ratio below needs an actual
  // sample to mean anything, or a division holding one genuine sparse entry
  // and nothing else would fail it on pure bad luck.
  if (withNation.length < 20) return false;
  const withImage = withNation.filter(p => p.image).length;
  return withImage / withNation.length < 0.5;
}

/**
 * The same staleness problem as `shouldUpgradeLeagueSquads`, for
 * `career.externalSquads` (the Champions/Europa/Other clubs
 * `runInternationalWindow` — leagueTransfers.ts — trades with). A club here
 * can genuinely have never been scraped at all rather than merely be
 * missing a field — see `fc27_clone_european_clubs.sql`'s own header for
 * several real examples of a club sitting on zero rows until a spelling fix
 * landed — so the signal is simply how many of the fetched clubs came back
 * with anybody on the books at all, not per-player field quality. Without
 * this, a career that first fetched the wider world before such a fix
 * shipped is stuck for the rest of that save: the fetch on `app/star-dev/
 * page.tsx` only ever runs again while the array is still completely empty,
 * and a handful of real clubs is enough to make it non-empty forever.
 *
 * `expectedClubs`, when given, catches a DIFFERENT kind of staleness the
 * ratio below can't see at all: reported directly from a real save fourteen
 * seasons in, where Champions League opponents the CURRENT code expects
 * (Sturm Graz, Young Boys, Ajax — see euro.ts's own header for the fuller
 * story) had a full XI of free agents instead of a real squad, even though
 * plenty of OTHER clubs in the same `externalSquads` snapshot resolved
 * fine. Root cause: `clubs.ts`'s CHAMPIONS_LEAGUE_CLUBS/EUROPA_LEAGUE_CLUBS
 * (what `externalClubsFor` fetches) has been edited many times since this
 * feature shipped — clubs added, moved between lists, renamed — and a save
 * whose snapshot was taken before one of those edits landed keeps a
 * perfectly healthy-LOOKING array (most of what's in it has real players)
 * that simply never contains the newer club at all. `withPlayers / length`
 * can't detect an absence; only comparing against what the game would fetch
 * TODAY can. Passed as `externalClubsFor(...)`'s own current output at both
 * call sites in app/star-dev/page.tsx.
 *
 * ── A third kind, neither of the above catches: a club that IS present,
 * with a full XI of players, every one of them fake ──
 *
 * Reported directly, with a specific example: a cup tie against Lincoln
 * City fielded a lineup of invented names (`Luke Mbappe`, `Andres Watkins`)
 * even though real Lincoln City data has been in the database the whole
 * time — checked directly, not assumed. `fetchLeagueSquads` falls back to
 * `generatedSquad` per club on a failed request (a network hiccup, or the
 * fetch racing a page that reached a cup draw before this ever resolved
 * once) — and a generated squad is twenty non-empty entries, so it passes
 * BOTH checks above (`withPlayers` counts it as "has players"; `have` counts
 * the club as present) and is never seen as thin OR missing. Once baked
 * into a save, that one club's fake squad survives forever — every later
 * load re-passes the exact same two checks. `generatedSquad`'s own ids
 * (`gen:${club}:${i}`) are the tell: a real fetch never produces one, so any
 * club whose entire roster is generated ids is exactly this staleness, not
 * a club that's merely thin.
 */
export function shouldUpgradeExternalSquads(squads: LeagueSquad[], expectedClubs?: string[]): boolean {
  if (squads.length === 0) return false;
  const withPlayers = squads.filter(s => s.players.length > 0).length;
  if (withPlayers / squads.length < 0.5) return true;
  if (squads.some(s => s.players.length > 0 && s.players.every(p => p.id.startsWith("gen:")))) return true;
  if (!expectedClubs) return false;
  const have = new Set(squads.map(s => s.club));
  return expectedClubs.some(c => !have.has(c));
}

/**
 * Go and get the division.
 *
 * One request for every club at once — see app/api/star/league-squads. Never
 * throws: a career that cannot be created is very much worse than a career
 * whose Burnley are invented.
 */
export async function fetchLeagueSquads(
  clubs: string[],
  year = STAR_FIFA_YEAR,
  keepAll = false,
): Promise<LeagueSquad[]> {
  // Shared per club for a few seconds, so the several parts of the career
  // that ask for the same clubs at start-up make ONE request between them.
  // Measured 28 Sep 2026: the same 163 KB division was downloaded twice and
  // a near-copy a third time on the first screen (~480 KB of repeats).
  const now = Date.now();
  const missing = clubs.filter(c => {
    const hit = squadRowCache.get(`${year}|${c}`);
    return !hit || now - hit.at > SQUAD_SHARE_MS;
  });
  if (missing.length) {
    const req = fetch(`/api/star/league-squads?clubs=${encodeURIComponent(missing.join("|"))}&year=${year}`, SQUAD_FETCH_INIT)
      .then(async (res) => (res.ok ? ((await res.json()) as { squads?: Record<string, RosterRow[]> }).squads ?? {} : null))
      .catch(() => null);
    for (const c of missing) {
      const key = `${year}|${c}`;
      const rows = req.then((squads) => {
        // A failed request is not remembered, so the next ask tries again.
        if (!squads) { squadRowCache.delete(key); return null; }
        return squads[c] ?? [];
      });
      squadRowCache.set(key, { at: now, rows });
    }
  }
  const rows = await Promise.all(clubs.map(c => squadRowCache.get(`${year}|${c}`)!.rows));
  const fetched: LeagueSquad[] = [];
  const squads = clubs.map((c, i) => {
    const r = rows[i];
    if (!r) return generatedSquad(c, avgOverallFor(c));
    const sq = buildLeagueSquad(c, r, keepAll);
    fetched.push(sq);
    return sq;
  });
  // What the database says about each of these players, this session —
  // the reference a save leaves out and later fills back in from. See
  // lib/star/squadSaveCodec.ts. Only this season's edition, and only clubs
  // whose download actually came back.
  if (year === STAR_FIFA_YEAR && fetched.length) rememberFetchedSquads(fetched);
  return squads;
}

/** How long a club's downloaded rows are shared between callers. */
const SQUAD_SHARE_MS = 30_000;
const squadRowCache = new Map<string, { at: number; rows: Promise<RosterRow[] | null> }>();

/**
 * A reserved club name, never a real one, that tells `/api/star/league-squads`
 * to answer with whoever is currently out of contract instead of an actual
 * club's roster — see that route for the `club = 'free' OR 'Free'` it reads.
 */
export const FREE_AGENTS_CLUB = "Free Agents";

/**
 * Whoever the database currently has out of contract.
 *
 * Admin marks a player this way by typing "free" or "Free" (either casing) as
 * his club — a free-text field, not a picker, so both slip through — and he
 * stays a real, signable footballer rather than falling out of the world:
 * `runTransferWindow` treats this exactly like one more dressing room, except
 * nobody has to sell FROM it and its players will drop further below their
 * own level than a contracted man ever would, to actually get taken on. See
 * the file header there for why.
 *
 * No `keepAll`/formation logic here — a free agent is not being fitted into
 * anyone's matchday squad, just listed, so every row comes back exactly as
 * `rowToLeaguePlayer` reads it.
 */
export async function fetchFreeAgents(year = STAR_FIFA_YEAR): Promise<LeaguePlayer[]> {
  try {
    const res = await fetch(`/api/star/league-squads?clubs=${encodeURIComponent(FREE_AGENTS_CLUB)}&year=${year}`, SQUAD_FETCH_INIT);
    if (!res.ok) return [];
    const data = await res.json() as { squads?: Record<string, RosterRow[]> };
    return (data.squads?.[FREE_AGENTS_CLUB] ?? []).map(rowToLeaguePlayer);
  } catch {
    return [];
  }
}

// ── Who scored ──────────────────────────────────────────────────────────────

/**
 * How likely a man in this position is to be the one who put it in.
 *
 * Roughly the shape of a real season's scoring: forwards get most of them,
 * midfielders a decent share, full-backs and centre-halves the odd one, and the
 * goalkeeper never. Multiplied by how good he is, so a club's best striker
 * outscores its fourth choice without either being guaranteed.
 */
const SCORE_WEIGHT: Record<Pos, number> = {
  ST: 30, CAM: 13, LW: 14, RW: 14, CM: 7, CDM: 2.5, CB: 2.5, LB: 1.2, RB: 1.2, GK: 0,
};

/** …and who tends to make them. Wide men and creators, not the centre-halves. */
const ASSIST_WEIGHT: Record<Pos, number> = {
  LW: 18, RW: 18, CAM: 16, CM: 12, ST: 10, LB: 7, RB: 7, CDM: 4, CB: 2, GK: 0.3,
};

/**
 * A bench player weighs far less than a starter, not the same. `buildLeagueSquad`
 * fills `players` in `POSITION_ORDER`, so index 0-10 are the actual starting XI
 * (same convention `averageStartingXIRating` already uses) and everything from
 * 11 on is the bench — reserves who play a fraction of a real season's minutes,
 * not a ~45% share of it.
 *
 * Reported directly, with a real match-week count: roughly 16 of that week's
 * goalscorers across the division weren't in the starting lineups the user had
 * built at all. Before this, `weightedPick` only weighted by position+rating —
 * a bench player at the same position and a similar rating to a starter scored
 * almost as often as the starter himself, and since a squad has more bench
 * slots than starting ones at most positions, most goals landed on non-starters
 * purely by the numbers, with no actual bug in who could start. This discount
 * doesn't remove bench goals entirely (a sub really can come off the bench and
 * score) — it makes them the minority they are in a real match week.
 */
const BENCH_WEIGHT = 0.22;

function weightedPick(
  players: LeaguePlayer[],
  weights: Record<Pos, number>,
  rng: () => number,
  exclude?: string,
  quality: (p: LeaguePlayer) => number = scorerQuality,
): LeaguePlayer | null {
  let total = 0;
  const w: number[] = [];
  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    const q = quality(p);
    const bench = i >= 11 ? BENCH_WEIGHT : 1;
    const x = p.id === exclude ? 0 : (weights[p.position] ?? 1) * q * bench;
    w.push(x); total += x;
  }
  if (total <= 0) return null;
  let r = rng() * total;
  for (let i = 0; i < players.length; i++) {
    r -= w[i];
    if (r <= 0) return players[i];
  }
  return players[players.length - 1] ?? null;
}

/** Rating tilts who scores, but never to the point where only the best man
 *  scores: a 70 is worth about half a 90, not a twentieth. */
function scorerQuality(p: LeaguePlayer): number {
  return 0.55 + (Math.max(40, Math.min(99, p.overall)) - 40) / 59 * 0.9;
}

/**
 * Who makes them leans much harder on quality than who scores them: a real
 * season has a few creators far ahead of everyone (13-20 assists), and plenty
 * of them make more goals than they score. With the scorer's own gentle tilt,
 * the assist king finished on 10-14 and only 1 in 7 regular contributors had
 * more assists than goals (measured, 4 real-data seasons; Mikey's playtest, 8
 * Oct 2026). His passing, where the database has it, counts too.
 */
function creatorQuality(p: LeaguePlayer): number {
  const r = (Math.max(40, Math.min(99, p.overall)) - 40) / 59;
  const passing = p.passing ? Math.pow(Math.max(40, p.passing) / 75, 2) : 1;
  return (0.25 + Math.pow(r, 3) * 2.4) * passing;
}

/** Share of goals with an assist: about three in four in a real league. */
const ASSIST_SHARE = 0.74;

export interface SimGoal {
  m: number;
  s: string;
  a?: string;
  /**
   * The scorer's real full name and position — absent from every OTHER field
   * on this record on purpose (`s` is the short name a scoreline already
   * wants), but the one thing a media post about a goal nobody watched still
   * needs: matching a real terrace chant (media/chants.ts) or a stat-page
   * line needs the exact full name, not "M. Salah".
   */
  full?: string;
  role?: string;
}

/**
 * Put names to the goals in a match nobody played.
 *
 * Mutates the squad's season tallies as it goes — that is the whole point:
 * scoring in these matches is what makes a Golden Boot table real rather than a
 * formula run over team strength, which is what it used to be.
 */
export function nameGoals(squad: LeagueSquad | undefined, count: number, rng: () => number): SimGoal[] {
  if (!squad || count <= 0) return [];
  const out: SimGoal[] = [];
  for (let i = 0; i < count; i++) {
    const scorer = weightedPick(squad.players, SCORE_WEIGHT, rng);
    if (!scorer) break;
    scorer.goals += 1;
    // Most goals are made by somebody. The rest are solo, deflected, or the sort
    // nobody claims.
    const assister = rng() < ASSIST_SHARE
      ? weightedPick(squad.players, ASSIST_WEIGHT, rng, scorer.id, creatorQuality)
      : null;
    if (assister) assister.assists += 1;
    out.push({
      m: 2 + Math.floor(rng() * 88),
      s: shortNameOf(scorer.name),
      full: scorer.name,
      role: scorer.position,
      ...(assister ? { a: shortNameOf(assister.name) } : {}),
    });
  }
  return out.sort((a, b) => a.m - b.m);
}

/**
 * The same choice as `nameGoals` — who scores, who makes it — without
 * touching the squad. The world season (world/leagues.ts) keeps its own
 * goal counts, so the squads' tallies (read by your league's awards) stay
 * your league's alone.
 */
export function pickGoalIds(
  squad: LeagueSquad | undefined, count: number, rng: () => number,
): { id: string; name: string; m: number; assistId?: string; assist?: string }[] {
  if (!squad || count <= 0) return [];
  const out: { id: string; name: string; m: number; assistId?: string; assist?: string }[] = [];
  for (let i = 0; i < count; i++) {
    const scorer = weightedPick(squad.players, SCORE_WEIGHT, rng);
    if (!scorer) break;
    const assister = rng() < ASSIST_SHARE
      ? weightedPick(squad.players, ASSIST_WEIGHT, rng, scorer.id, creatorQuality)
      : null;
    out.push({
      id: scorer.id, name: scorer.name, m: 2 + Math.floor(rng() * 88),
      ...(assister ? { assistId: assister.id, assist: assister.name } : {}),
    });
  }
  return out.sort((a, b) => a.m - b.m);
}

/** One of the opponent's goals, already decided live — see OppGoalEvent
 *  (types.ts) and CanvasMatch.tsx's opponent-goal branch. */
export interface NamedOppGoal {
  id: string;
  assistId?: string;
  m: number;
  s: string;
  a?: string;
}

/**
 * Put names to goals that were already scored, live, in front of the player.
 *
 * The other half of `nameGoals`: that function is for the nine matches
 * nobody watched, rolling a fresh weighted pick because there is no real
 * event to name. A match the player just played through is a real event —
 * the commentary already showed a name the moment the ball crossed the
 * line — so re-rolling here would show a SECOND, different scorer on the
 * results page from the one the player just watched score. Mutates the
 * same season tallies `nameGoals` does, by id rather than by a fresh
 * weighted draw, so the Golden Boot table still credits the right man; an
 * id with no match in `squad` (the "Team-mate" fallback CanvasMatch uses
 * when nobody could be picked, or a squad this function was never handed)
 * simply isn't credited — the name still shows on the scoresheet either way.
 */
export function creditNamedGoals(squad: LeagueSquad | undefined, goals: NamedOppGoal[]): SimGoal[] {
  const byId = new Map((squad?.players ?? []).map(p => [p.id, p]));
  for (const g of goals) {
    const scorer = byId.get(g.id);
    if (scorer) scorer.goals += 1;
    if (g.assistId) {
      const assister = byId.get(g.assistId);
      if (assister) assister.assists += 1;
    }
  }
  return goals
    .map(g => ({ m: g.m, s: g.s, ...(g.a ? { a: g.a } : {}) }))
    .sort((a, b) => a.m - b.m);
}

/** A new season: the table resets, and so does everybody's tally. */
export function resetLeagueSquads(squads: LeagueSquad[]): LeagueSquad[] {
  return squads.map(s => ({ ...s, players: s.players.map(p => ({ ...p, goals: 0, assists: 0 })) }));
}

/**
 * WONDERKIDS ACTUALLY GROW.
 *
 * Requested directly: a player admin has ticked "High Potential" — the
 * database's own `high_potential` column, one boy scouted at a time — "has
 * the ability to increase their overall rating," where before, no squad
 * player anywhere (not the other nineteen clubs, not the wider world) ever
 * had their `overall` move at all once a season was built (confirmed
 * directly against this file and leagueTransfers.ts: neither has ever
 * written to `overall` outside squad construction). Called once per season
 * rollover, on both `career.leagueSquads` and `career.externalSquads` — see
 * careerFlow.ts's `advanceSeason`.
 *
 * Deliberately modest and age-gated rather than a guaranteed climb: a real
 * wonderkid does not hit his ceiling every single season, and one already
 * the wrong side of `wonderkidAgeCeiling` has presumably already had his
 * growth spurt — the flag stays on his record (it is a scouting judgement
 * about who he WAS, not undone retroactively), it just stops paying out.
 * Capped short of the very top ratings (`wonderkidGrowthCap`) so a whole
 * career of ticks does not quietly mint a division full of 99s.
 */
/** A stable 0..1 number off a player's own id — his own hidden destiny,
 *  decided once (effectively at the moment he's first tagged, since this
 *  is a pure function of an id that never changes) rather than re-rolled
 *  every season. Same FNV-1a-style hash `promotion.ts`'s own `nameNoise`
 *  and `facilities.ts`'s own `hash` already use for exactly this "a stable
 *  fraction off a name/id, well spread across 0..1" job — a plain djb2
 *  variant tried here first badly under-spread on short numeric-suffixed
 *  ids specifically (whole blocks of ids sharing the same output), which
 *  is exactly the id shape real sofifa ids and this file's own test ids
 *  both have. */
function destinySeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * Which ceiling THIS player's growth actually stops at — requested
 * directly, and explicitly NOT a strict "World Class always beats High
 * Potential" rule: both tiers draw from the same two real ceilings, just
 * with different odds of landing on the higher one. A High Potential
 * player is usually capped at the ordinary ceiling but can occasionally
 * "go above and beyond" into the World Class one (`breakoutChance`); a
 * World Class player usually reaches the higher ceiling but can
 * occasionally underachieve into the ordinary one (`underachieveChance`)
 * — "they don't always hit the highest tiers." Exported so a caller (or a
 * test) can know a specific player's real destiny without re-deriving the
 * hash by hand.
 */
export function growthCeilingFor(playerId: string, worldClassPotential?: boolean): number {
  const cap = getTuning("wonderkids.growthCap");
  const worldClassCap = getTuning("wonderkids.worldClassGrowthCap");
  const seed = destinySeed(playerId);
  if (worldClassPotential) {
    return seed < getTuning("wonderkids.underachieveChance") ? cap : worldClassCap;
  }
  return seed < getTuning("wonderkids.breakoutChance") ? worldClassCap : cap;
}

/**
 * Requested directly: a club's OWN training-ground level (already real,
 * per-club, deterministic data — see facilities.ts) should make its
 * wonderkids actually grow faster there, not just be a cosmetic number a
 * majority owner can upgrade. `trainingTierFor` is threaded in as a plain
 * function rather than importing `facilitiesFor` here directly — this file
 * already sits underneath `investments.ts` (which imports `leagueSquads.ts`
 * for `FREE_AGENTS_CLUB`), and `facilitiesFor` lives in `facilities.ts`,
 * which itself imports `investments.ts` — importing it here would cycle.
 * `careerFlow.ts`, which already depends on both, supplies the real lookup;
 * omitting it (existing callers, tests) keeps every wonderkid at the
 * unmodified baseline speed, same as before this existed.
 */
export const TRAINING_TIER_MULTIPLIER: Record<1 | 2 | 3, number> = { 1: 0.7, 2: 1.0, 3: 1.4 };

/**
 * Reported directly, from a real save five seasons in: two 97s, two 96s and
 * two 94s had already turned up — going from 82 to 89-91 in five seasons is
 * fine ("a good player to a great and world-class one"), but 91 up past
 * that has to be dramatically harder each further point, since it's the
 * gap between "world-class" and "one of the best of all time." Below
 * `wonderkids.eliteDampingStart` (91), this returns exactly `rawGain` —
 * ordinary growth is completely untouched. Past it, `rawGain` is walked up
 * ONE POINT AT A TIME, each point's own share scaled down by
 * `eliteDampingRate` raised to how far past the start line it already is —
 * compounding, so 92 costs more than 91 did, 93 more again, and so on. This
 * is deliberately NOT a flat multiplier applied once at the season's
 * starting overall: a big single-season raw gain (a World Class player's
 * growthMax * worldClassMultiplier can be double digits) would otherwise
 * jump straight from, say, 85 to 95 in one go and never actually pay the
 * elite-tier cost for any of the points in between.
 */
function applyEliteDamping(startingOverall: number, rawGain: number): number {
  const start = getTuning("wonderkids.eliteDampingStart");
  const rate = getTuning("wonderkids.eliteDampingRate");
  let overall = startingOverall;
  let remaining = rawGain;
  let total = 0;
  while (remaining > 0) {
    const step = Math.min(remaining, 1);
    const over = Math.max(0, overall - start);
    total += step * Math.pow(rate, over);
    overall += step;
    remaining -= step;
  }
  return total;
}

export function growWonderkids(
  squads: LeagueSquad[], rng: () => number,
  trainingTierFor?: (club: string) => 1 | 2 | 3,
): LeagueSquad[] {
  const ageCeiling = getTuning("wonderkids.ageCeiling");
  const chance = getTuning("wonderkids.growthChance");
  const minGain = getTuning("wonderkids.growthMin");
  const maxGain = getTuning("wonderkids.growthMax");
  // World Class is the stronger tier above High Potential, added directly
  // afterward — the same growth roll, just scaled up, rather than a second
  // parallel mechanic. Every World Class player also carries
  // `highPotential: true` (enforced at the admin PATCH route), so the age
  // gate above already applies to him unchanged. His actual CEILING is a
  // separate question from how often/how much he grows per season — see
  // growthCeilingFor's own note on why the two tiers' ceilings genuinely
  // overlap rather than one strictly dominating the other.
  const worldClassMultiplier = getTuning("wonderkids.worldClassMultiplier");
  return squads.map(s => {
    const trainingMultiplier = TRAINING_TIER_MULTIPLIER[trainingTierFor?.(s.club) ?? 2];
    return {
    ...s,
    players: s.players.map(p => {
      if (!p.highPotential || (p.age ?? 0) >= ageCeiling) return p;
      const tierChance = Math.min(1, (p.worldClassPotential ? chance * worldClassMultiplier : chance) * trainingMultiplier);
      if (rng() >= tierChance) return p;
      const tierMin = (p.worldClassPotential ? minGain * worldClassMultiplier : minGain) * trainingMultiplier;
      const tierMax = (p.worldClassPotential ? maxGain * worldClassMultiplier : maxGain) * trainingMultiplier;
      const rawGain = tierMin + rng() * (tierMax - tierMin);
      const gain = Math.round(applyEliteDamping(p.overall, rawGain));
      const ceiling = growthCeilingFor(p.id, p.worldClassPotential);
      return { ...p, overall: Math.min(ceiling, p.overall + gain) };
    }),
    };
  });
}

/**
 * A CLUB'S STRENGTH, READ OFF THE MEN WHO'D ACTUALLY START.
 *
 * `LeagueTeam.strength` used to be a number rolled once when the division was
 * built (buildLeague, 55 + up to 35) and never touched again for the rest of
 * the club's existence — the same number whether its actual eleven were
 * genuine internationals or academy fill-ins, and unmoved by a transfer
 * window or two seasons of a striker developing.
 *
 * `buildLeagueSquad` already fills a club's twenty in a fixed priority order
 * — the shape's first slots first — so the players who would start are
 * already sitting at the front of the array; nothing has to be inferred
 * about who plays where a second time. The 20 filler entries a thin/generated
 * roster gets (see buildLeagueSquad/generatedSquad) carry a real `overall`
 * too, so every club has an answer, not just the ones with a real roster
 * behind them.
 */
export function averageStartingXIRating(squad: LeagueSquad | undefined): number | null {
  if (!squad || squad.players.length === 0) return null;
  const xi = squad.players.slice(0, 11);
  return Math.round(xi.reduce((sum, p) => sum + p.overall, 0) / xi.length);
}

/**
 * Refresh every club's strength from its current squad.
 *
 * Call this any time `leagueSquads` changes — a fresh fetch, a merge, a
 * season rollover — so `LeagueTeam.strength` stays a live reading of the
 * squad rather than a number that only agreed with it on the day it was
 * cached. A club with no squad entry yet (fetch still in flight, or failed)
 * keeps whatever strength it already had rather than losing it.
 */
export function syncLeagueStrengthFromSquads(
  league: LeagueTeam[], squads: LeagueSquad[],
  /**
   * The division this table is (Mikey, 19 Oct 2026). Given, a club whose
   * squad is invented is rated from its club data instead of its invented
   * XI, whose ratings are a hash of its name (world/clubRating.ts). Absent:
   * every club reads its XI, as before (the frozen Old UI passes none).
   */
  division?: CareerDivision,
): LeagueTeam[] {
  const byClub = new Map(squads.map(s => [s.club, s]));
  const peers = league.map(t => t.name);
  return league.map((t) => {
    const squad = byClub.get(t.name);
    if (division && squad) {
      const real = squadRating(squad) !== null ? averageStartingXIRating(squad) : null;
      return { ...t, strength: real ?? Math.round(dataRating(t.name, division, peers)) };
    }
    const rating = averageStartingXIRating(squad);
    return rating === null ? t : { ...t, strength: rating };
  });
}


/**
 * The same, for the other nineteen clubs. See mergeSquadStats — including
 * the note there on why this deliberately does NOT keep a `previous`-only
 * player: it can't tell "the in-career transfer engine moved him" apart
 * from "a real database correction removed him", and the latter has to
 * keep working for a career already in progress.
 */
export function mergeLeagueSquadStats(fresh: LeagueSquad[], previous: LeagueSquad[]): LeagueSquad[] {
  const before = new Map(previous.map(sq => [sq.club, new Map(sq.players.map(p => [p.id, p]))]));
  return fresh.map(sq => ({
    ...sq,
    players: sq.players.map((p) => {
      const was = before.get(sq.club)?.get(p.id);
      return was ? { ...p, goals: was.goals, assists: was.assists } : p;
    }),
  }));
}

/**
 * Bring a career's wider world up to date with a fresh fetch WITHOUT
 * throwing away what the career did to it.
 *
 * The load path used to do `mergeLeagueSquadStats(fresh, saved)` whenever
 * `shouldUpgradeExternalSquads` said the saved world looked stale — and,
 * measured against the real database on 28 Sep 2026, that is EVERY load:
 * 66 of the 172 clubs have no real players yet and are always generated,
 * which trips the "whole roster is generated ids" check even on a perfectly
 * fresh fetch. So every reload replaced the entire wider world with the
 * database's copy and kept only goals and assists: players the
 * international window had moved, wonderkid growth outside your division,
 * signings and sales at a club you own outside it, your son's place in a
 * squad there — all quietly undone on refresh.
 *
 * This keeps each club the career already has, and only takes the fetch's
 * version of a club when the career has nothing real for it:
 *  - a club the save doesn't have at all (the club lists have grown since),
 *  - a club with nobody in it,
 *  - a club whose whole roster is invented (`gen:` ids) when the database
 *    now has real players for it — the upgrade that check exists for.
 * Goals already scored carry over by player id, as before. Clubs the save
 * has that the fetch didn't ask about (owned clubs filed here by setSquad)
 * are kept. A failed fetch (everything generated) therefore never replaces
 * a real roster with an invented one.
 */
export function reconcileExternalSquads(
  current: LeagueSquad[], fresh: LeagueSquad[],
  /** A club emptied on purpose — a merger's absorbed club (clubPowers.ts's
   *  mergeClubs marks it `dissolvedInto`) — stays empty. */
  emptiedOnPurpose: (club: string) => boolean = () => false,
): LeagueSquad[] {
  const have = new Map(current.map(s => [s.club, s]));
  const isGen = (s: LeagueSquad) => s.players.length > 0 && s.players.every(p => p.id.startsWith("gen:"));
  const out: LeagueSquad[] = [];
  const seen = new Set<string>();
  for (const f of fresh) {
    seen.add(f.club);
    const cur = have.get(f.club);
    const freshIsReal = f.players.some(p => !p.id.startsWith("gen:"));
    if (cur && cur.players.length === 0 && emptiedOnPurpose(f.club)) {
      out.push(cur);
    } else if (!cur || cur.players.length === 0 || (isGen(cur) && freshIsReal)) {
      out.push(cur ? mergeLeagueSquadStats([f], [cur])[0] : f);
    } else {
      out.push(cur);
    }
  }
  for (const s of current) if (!seen.has(s.club)) out.push(s);
  return out;
}

/**
 * Settings → "Refresh Player Photos": bring every player's PHOTO up to date
 * from a fresh fetch, and nothing else.
 *
 * It used to run `mergeLeagueSquadStats(fresh, saved)`, which replaces each
 * club with the database's copy and keeps only goals and assists — so
 * pressing the button undid transfers, wonderkid growth, signings and sales
 * at clubs you own, exactly like the old reload did (see
 * reconcileExternalSquads). Now a player keeps everything the career gave
 * him and only his `image` changes, matched by id; a club the career has
 * nothing real for still comes in whole, the same way a load does.
 */
export function refreshLeagueSquadPhotos(
  current: LeagueSquad[], fresh: LeagueSquad[],
  emptiedOnPurpose: (club: string) => boolean = () => false,
): LeagueSquad[] {
  const photo = new Map<string, string>();
  for (const s of fresh) for (const p of s.players) if (p.image) photo.set(p.id, p.image);
  const withPhotos = current.map(s => {
    let changed = false;
    const players = s.players.map(p => {
      const img = photo.get(p.id);
      if (!img || img === p.image) return p;
      changed = true;
      return { ...p, image: img };
    });
    return changed ? { ...s, players } : s;
  });
  return reconcileExternalSquads(withPhotos, fresh, emptiedOnPurpose);
}

/** Did this fetch actually reach the database? A failed one comes back as
 *  nothing but invented (`gen:`) players. */
export function isRealFetch(squads: LeagueSquad[]): boolean {
  return squads.some(s => s.players.some(p => !p.id.startsWith("gen:")));
}
