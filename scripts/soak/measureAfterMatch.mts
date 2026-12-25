/**
 * HOW MANY SCREENS COME BETWEEN FULL TIME AND HOME (Everything Left N2, 25 Dec 2026).
 * Plays robot careers with the game's own rules and, after every match, walks the
 * same checks in the same order as continueAfterMatch (app/star-dev/page.tsx).
 *
 *   npx tsx scripts/soak/measureAfterMatch.mts [seed] [seasons] [division] [club]
 */
import { makeInitialCareer, creditMatchResult, advanceSeason, checkForContractOffer, markContractOfferUsed } from "../../lib/star/careerFlow";
import { finaliseMatch } from "../../lib/star/matchStats";
import { nextFixtureFor } from "../../lib/star/competitions";
import { mulberry32 } from "../../lib/star/season";
import { knockoutRoundupFor } from "../../lib/star/knockoutView";
import { currentRound, lastSixteenIndex } from "../../lib/star/cups";
import { periodDue, decide, applyDecision } from "../../lib/star/intl/career";
import { CHAMPIONSHIP_CLUBS, LEAGUE_ONE_CLUBS, LEAGUE_TWO_CLUBS, NATIONAL_LEAGUE_CLUBS, NATIONAL_LEAGUE_NORTH_CLUBS, PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { inventedSquadFor } from "../../lib/star/leagueSquads";
import type { CareerDivision, CareerState, Fixture, MatchStats, StarPlayer } from "../../lib/star/types";

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: () => null, get length() { return store.size; },
} as Storage;
const SEED = Number(process.argv[2] ?? 1), SEASONS = Number(process.argv[3] ?? 3), DIV = (process.argv[4] ?? "national_league_north") as CareerDivision;
const CLUBS: Partial<Record<CareerDivision, readonly string[]>> = { premier: PREMIER_LEAGUE_CLUBS, championship: CHAMPIONSHIP_CLUBS, league_one: LEAGUE_ONE_CLUBS, league_two: LEAGUE_TWO_CLUBS, national_league: NATIONAL_LEAGUE_CLUBS, national_league_north: NATIONAL_LEAGUE_NORTH_CLUBS };
const clubs = CLUBS[DIV]!, club = process.argv[5] ?? clubs[8];
const rng = mulberry32(SEED * 7919 + 13);
function matchFor(career: CareerState, fixture: Fixture): MatchStats {
  const r = rng(); const goals = r < 0.45 ? 0 : r < 0.85 ? 1 : r < 0.97 ? 2 : 3; const assists = rng() < 0.3 ? 1 : 0;
  const us = goals + (rng() < 0.55 ? 1 : 0) + (rng() < 0.2 ? 1 : 0), them = rng() < 0.35 ? 0 : rng() < 0.75 ? 1 : 2;
  return finaliseMatch(4 + goals + Math.floor(rng() * 3), goals, assists, 20 + Math.floor(rng() * 15), 90, us, them, career, [], null, [], fixture);
}
const player = { firstName: "Robo", lastName: "Average", age: 17, skinTone: "light", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
let c: CareerState = { ...makeInitialCareer(player, [...clubs], DIV), unlocks: undefined } as CareerState;
c = { ...c, contract: { ...c.contract, club, seasonsRemaining: 3 } };
/** The browser loads every club's squad; here they are the game's own invented ones, so the transfer windows really run. */
const withSquads = (x: CareerState): CareerState => { const have = new Set((x.leagueSquads ?? []).map((q) => q.club)); const miss = x.league.map((t) => t.name).filter((n) => !have.has(n) && n !== x.player.club); return miss.length ? { ...x, leagueSquads: [...(x.leagueSquads ?? []), ...miss.map((n) => inventedSquadFor(n))] } : x; };
c = withSquads(c);
const koShown = new Set<string>(); let poShown = "";
const hist = new Map<number, number>(), kinds = new Map<string, number>(), busiest: { n: number; what: string }[] = []; let matches = 0;
/** What comes up between the social feed and Home, in the game's own order. */
function screensAfter(f: Fixture): string[] {
  const out: string[] = [];
  if (c.lastTransferWindowKey && c.lastTransferWindowKey !== c.deadlineDayShownFor) { out.push("Deadline Day"); c = { ...c, deadlineDayShownFor: c.lastTransferWindowKey }; }
  const ko = knockoutRoundupFor(c, f); if (ko && !koShown.has(ko.key)) { koShown.add(ko.key); out.push(`${ko.competition} round-up`); }
  if (f.kind === "cup") {
    const state = c.cupState?.find((s) => s.competition === f.competition), round = state ? currentRound(state) : null;
    const fresh = round && round.ties.length >= 2 && round.ties.every((t) => t.hs === undefined && !t.legs?.length), inIt = !!round && round.ties.some((t) => t.home === c.player.club || t.away === c.player.club);
    if (fresh && inIt && !(state!.rounds.length - 1 > lastSixteenIndex(state!))) out.push(`${f.competition} draw`);
  }
  if (c.playOffState) {
    const up = nextFixtureFor(c), over = !!c.playOffState.yourRunOver && f.kind === "playoff", key = up?.kind === "playoff" ? `${c.season}:${up.round}:${up.week}` : over ? `${c.season}:end` : "";
    if (key && key !== poShown) { poShown = key; out.push("Play-off round-up"); }
  }
  if (!c.fixtures.some((x) => !x.played)) return out;
  for (let k = 0; k < 3; k++) { const p = periodDue(c); if (!p) break; const d = decide(c, p); c = applyDecision(c, d); out.push(d.called ? "England call-up" : "England squad, not you"); }
  const offer = checkForContractOffer(c); if (offer) { c = markContractOfferUsed(c, offer); out.push("Contract offer"); }
  return out;
}
for (let s = 0; s < SEASONS; s++) {
  let g = 0;
  while (g++ < 300) {
    const next = nextFixtureFor(c); if (!next) break;
    c = creditMatchResult(c, next, matchFor(c, next)).career; matches++;
    const s2 = screensAfter(next); hist.set(s2.length, (hist.get(s2.length) ?? 0) + 1); for (const k of s2) kinds.set(k, (kinds.get(k) ?? 0) + 1);
    if (s2.length >= 2) busiest.push({ n: s2.length, what: `season ${c.season}, after ${next.competition} v ${next.opponent}: ${s2.join(" → ")}` });
  }
  c = withSquads(advanceSeason(c, false, false).career); if (c.contract.seasonsRemaining <= 1) c = { ...c, contract: { ...c.contract, seasonsRemaining: 3 } };
}
console.log(`${DIV} ${club} seed ${SEED}: ${matches} matches in ${SEASONS} seasons`);
console.log("screens after the feed:", [...hist].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}: ${v} (${Math.round((v / matches) * 100)}%)`).join(" · "));
console.log([...kinds].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · "));
for (const b of busiest.sort((a, z) => z.n - a.n).slice(0, 6)) console.log("  ", b.n, b.what);
