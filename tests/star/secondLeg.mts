import { firstLegOf, aggregateWords, firstLegScore } from "../../lib/star/secondLeg";
import { cupFixtureFor, settleCupTie } from "../../lib/star/competitions";
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import type { CareerState, Fixture, StarPlayer } from "../../lib/star/types";

/** The total score in a second leg (M55): every kind of two-legged tie, from your side whoever was at home. */
let bad = 0;
const eq = (a: unknown, b: unknown, what: string) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.error(`FAIL ${what}: ${JSON.stringify(a)} not ${JSON.stringify(b)}`); } };
const you = PREMIER_LEAGUE_CLUBS[3], opp = PREMIER_LEAGUE_CLUBS[8];
const player = { firstName: "T", lastName: "P", age: 20, skinTone: "light", club: you, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
const base = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");

for (const youHome of [true, false]) {
  // League Cup, through the game's own first leg: you lose it 1-2.
  const c = { ...base, cupState: [{ competition: "League Cup", rounds: [{ name: "Round of 32", ties: [] }, { name: "Round of 16", ties: [] }, { name: "Quarter-Final", ties: [] },
    { name: "Semi-Final", ties: [youHome ? { home: you, away: opp } : { home: opp, away: you }] }] }] } as unknown as CareerState;
  const leg1 = cupFixtureFor(c.cupState![0], c, 3)!;
  eq(firstLegOf(c, leg1), null, "no line in a first leg");
  const o = settleCupTie(c, leg1, 1, 2)!;
  eq(firstLegOf({ ...c, cupState: o.states }, o.nextFixture!), { us: 1, them: 2 }, `League Cup, first leg at home ${youHome}`);
  // Play-offs: the first leg is at the tie's own home club.
  const po = { ...base, playOffState: { semis: [{ home: youHome ? you : opp, away: youHome ? opp : you, legs: [youHome ? { hs: 1, as: 2 } : { hs: 2, as: 1 }] }, { home: "x", away: "y", legs: [] }] } } as unknown as CareerState;
  const f = { week: 1, opponent: opp, home: !youHome, played: false, kind: "playoff", competition: "Play-Offs" } as Fixture;
  eq(firstLegOf(po, { ...f, round: "Semi-Final, Second Leg" }), { us: 1, them: 2 }, "play-offs");
  eq(firstLegOf(po, { ...f, round: "Semi-Final, First Leg" }), null, "play-offs, first leg");
}
const euro = (legs: object[]) => ({ ...base, euroState: { competition: "Champions League", ties: [{ round: "Quarter-Final", opponent: opp, opponentStrength: 80, legs }] } }) as unknown as CareerState;
const ef = { week: 1, opponent: opp, home: true, played: false, kind: "europe", competition: "Champions League" } as Fixture;
eq(firstLegOf(euro([{ home: false, us: 1, them: 2 }, { home: true }]), ef), { us: 1, them: 2 }, "Europe");
eq(firstLegOf(euro([{ home: false }, { home: true }]), ef), null, "Europe, first leg");
eq(firstLegOf(euro([{ home: true }]), ef), null, "Europe, the final");
eq(firstLegOf(base, { ...ef, kind: "international", intlKo: { level: "et-pens", firstLeg: { us: 0, them: 3 } } } as Fixture), { us: 0, them: 3 }, "international");
eq(firstLegOf(base, base.fixtures[0]), null, "a league match");

const first = { us: 1, them: 2 };
eq([0, 1, 2].map((us) => aggregateWords(first, us, 0, "Arsenal", "Chelsea")), ["Chelsea lead 2-1 on aggregate", "Level 2-2 on aggregate", "Arsenal lead 3-2 on aggregate"], "each goal moves it");
eq([firstLegScore(first, true), firstLegScore(first, false)], ["1-2", "2-1"], "first leg in tonight's order");
if (bad) process.exit(1);
console.log("PASS second leg");
