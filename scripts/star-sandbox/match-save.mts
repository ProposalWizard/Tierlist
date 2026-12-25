/**
 * A signed-out save that opens on Home with a real match next (for filming one part of the match).
 *
 *   npx tsx scripts/star-sandbox/match-save.mts [division] [club] > save.json     (national_league by default)
 */
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { CHAMPIONSHIP_CLUBS, LEAGUE_ONE_CLUBS, LEAGUE_TWO_CLUBS, NATIONAL_LEAGUE_CLUBS, PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { saveCareer, ANON_SCOPE } from "../../lib/star/storage";
import type { CareerDivision, StarPlayer } from "../../lib/star/types";

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
} as Storage;
const CLUBS: Partial<Record<CareerDivision, readonly string[]>> = {
  premier: PREMIER_LEAGUE_CLUBS, championship: CHAMPIONSHIP_CLUBS, league_one: LEAGUE_ONE_CLUBS, league_two: LEAGUE_TWO_CLUBS, national_league: NATIONAL_LEAGUE_CLUBS,
};
const division = (process.argv[2] ?? "national_league") as CareerDivision, clubs = CLUBS[division];
if (!clubs) throw new Error(`no such division: ${division}`);
const club = process.argv[3] ?? clubs[0];
if (!clubs.includes(club)) throw new Error(`${club} is not in ${division}: ${clubs.join(", ")}`);
const player = { firstName: "Sam", lastName: "Carter", age: 19, skinTone: "medium", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2026 } as StarPlayer;
const made = makeInitialCareer(player, [...clubs], division);
const skills = Object.fromEntries(Object.keys(made.skills ?? {}).map((k) => [k, 88])) as typeof made.skills;
saveCareer({ ...made, skills, energy: 100 }, ANON_SCOPE);
store.set("kib-cookie-consent", "no");
console.log(JSON.stringify(Object.fromEntries(store)));
