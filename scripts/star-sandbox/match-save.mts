/**
 * A signed-out save that opens on Home with a real match next (for filming one part of the match).
 *
 *   npx tsx scripts/star-sandbox/match-save.mts [division] [club] > save.json     (national_league by default)
 *     --until "FA Cup"   play on (the game's own rules) until the next match is that competition
 *     --from 3           ... but not before that many matches of it have been played
 *     --seasons 2        play that many whole seasons first
 *     --window           stop just before the match after which a transfer window's business comes out (Deadline Day)
 *     --offer            good form and no contract offer yet this season: the club's offer comes after the next match
 *     --open             everything already unlocked, no first-time tours
 */
import { makeInitialCareer, creditMatchResult, advanceSeason } from "../../lib/star/careerFlow";
import { finaliseMatch } from "../../lib/star/matchStats";
import { offerWageFor, goalBonusFor, assistBonusFor } from "../../lib/star/economy";
import { nextFixtureFor } from "../../lib/star/competitions";
import { inventedSquadFor } from "../../lib/star/leagueSquads";
import { mulberry32 } from "../../lib/star/season";
import { CHAMPIONSHIP_CLUBS, LEAGUE_ONE_CLUBS, LEAGUE_TWO_CLUBS, NATIONAL_LEAGUE_CLUBS, PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { saveCareer, ANON_SCOPE } from "../../lib/star/storage";
import type { CareerDivision, CareerState, StarPlayer } from "../../lib/star/types";

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
} as Storage;
const CLUBS: Partial<Record<CareerDivision, readonly string[]>> = {
  premier: PREMIER_LEAGUE_CLUBS, championship: CHAMPIONSHIP_CLUBS, league_one: LEAGUE_ONE_CLUBS, league_two: LEAGUE_TWO_CLUBS, national_league: NATIONAL_LEAGUE_CLUBS,
};
const flag = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };
const words = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !["--until", "--from", "--seasons"].includes(all[i - 1]));
const division = (words[0] ?? "national_league") as CareerDivision, clubs = CLUBS[division];
if (!clubs) throw new Error(`no such division: ${division}`);
const club = words[1] ?? clubs[0];
if (!clubs.includes(club)) throw new Error(`${club} is not in ${division}: ${clubs.join(", ")}`);
const player = { firstName: "Sam", lastName: "Carter", age: 19, skinTone: "medium", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2026 } as StarPlayer;
const made0 = makeInitialCareer(player, [...clubs], division);
// The wage a trial really ends in: makeInitialCareer alone signs you on a Premier League wage in every division.
const pay = offerWageFor(club, division, 30, 0, 0);
const made: CareerState = { ...made0, contract: { club, wage: pay, goalBonus: goalBonusFor(pay), assistBonus: assistBonusFor(pay), seasonsRemaining: 3 } };
const skills = Object.fromEntries(Object.keys(made.skills ?? {}).map((k) => [k, 88])) as typeof made.skills;
let c: CareerState = { ...made, skills, energy: 100 };
if (process.argv.includes("--open")) c = { ...c, unlocks: undefined };
const until = flag("--until"), from = Number(flag("--from") ?? 0), seasons = Number(flag("--seasons") ?? 0);
const WINDOW = process.argv.includes("--window"), OFFER = process.argv.includes("--offer");
if (until || seasons || WINDOW) {
  const rng = mulberry32(4242);
  const squads = (x: CareerState): CareerState => { const have = new Set((x.leagueSquads ?? []).map((q) => q.club)); return { ...x, leagueSquads: [...(x.leagueSquads ?? []), ...x.league.map((t) => t.name).filter((n) => !have.has(n) && n !== club).map((n) => inventedSquadFor(n))] }; };
  c = squads({ ...c, contract: { ...c.contract, club, seasonsRemaining: 3 } });
  let met = 0; const s0 = c.season;
  for (let i = 0; i < 600; i++) {
    const next = nextFixtureFor(c);
    if (!next) { if (c.season - s0 >= seasons + 1) break; c = squads(advanceSeason(c, false, false).career); if (!until && c.season - s0 >= seasons) break; continue; }
    if (until && c.season - s0 >= seasons && next.competition === until && met++ >= from) break;
    const goals = rng() < 0.4 ? 0 : rng() < 0.8 ? 1 : 2, us = goals + 1 + (rng() < 0.4 ? 1 : 0), them = rng() < 0.6 ? 0 : 1;
    const after = creditMatchResult(c, next, finaliseMatch(6, goals, rng() < 0.3 ? 1 : 0, 25, 90, us, them, c, [], null, [], next)).career;
    if (WINDOW && c.season - s0 >= seasons && after.lastTransferWindowKey !== c.lastTransferWindowKey) break;
    c = after;
  }
  // What each match would have shown is behind you: only the next match's own screens are new.
  c = { ...c, deadlineDayShownFor: c.lastTransferWindowKey, energy: 100, contractFormOfferSeason: c.season, contractStarMilestones: [3, 4, 5] };
  const n = nextFixtureFor(c); console.error(`season ${c.season}, next: ${n?.competition ?? "league"} ${n?.round ?? ""} v ${n?.opponent}`);
}
if (OFFER) c = { ...c, form: [8.1, 8.4, 7.9, 8.2, 8.6], contractFormOfferSeason: undefined, contractStarMilestones: [3, 4, 5], contract: { ...c.contract, seasonsRemaining: 2 } };
saveCareer(c, ANON_SCOPE);
store.set("kib-cookie-consent", "no");
console.log(JSON.stringify(Object.fromEntries(store)));
