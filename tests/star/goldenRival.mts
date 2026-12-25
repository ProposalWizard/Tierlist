/** Your rival for the Golden Ball (lib/star/goldenRival.ts): when he turns up, that he stays, and that he is fair. */
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { NATIONAL_LEAGUE_SOUTH_CLUBS, PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { closeRivalSeason, rivalForSeason } from "../../lib/star/goldenRival";
import { computeBallonDorShortlist } from "../../lib/star/ballonDor";
import type { CareerState } from "../../lib/star/types";

let bad = 0;
const ok = (c: boolean, t: string) => { console.log(`  ${c ? "ok  " : "FAIL"} ${t}`); if (!c) bad++; };
const player = (club: string) => ({ firstName: "Test", lastName: "Player", age: 24, skinTone: "tan", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 }) as never;

const low = makeInitialCareer(player("Maidstone United"), [...NATIONAL_LEAGUE_SOUTH_CLUBS] as never, "national_league_south" as never);
ok(!rivalForSeason(low), "no rival before the Premier League");

const top0 = makeInitialCareer(player("Arsenal"), [...PREMIER_LEAGUE_CLUBS] as never, "premier" as never);
const r1 = rivalForSeason(top0);
ok(!!r1 && r1.now.goals >= 20 && r1.now.goals <= 42, `he turns up in the Premier League, on ${r1?.now.goals} goals`);
ok(JSON.stringify(rivalForSeason(top0)) === JSON.stringify(r1), "the same save always gets the same rival and season");
const closed = closeRivalSeason({ ...top0, goldenRival: r1 } as CareerState, false, r1!.name)!;
ok(closed.balls === 1 && closed.past.length === 1, "a Golden Ball he wins is written down");
const next = rivalForSeason({ ...top0, season: top0.season + 1, goldenRival: closed } as CareerState)!;
ok(next.name === r1!.name && next.balls === 1 && next.now.season === top0.season + 1, "he is the same man next season");

// Who finishes above whom, with and without a big trophy.
const season = (goals: number, his: number, trophy: boolean) => {
  const c = {
    ...top0, goldenRival: { ...r1!, now: { season: top0.season, goals: his, assists: 16 } },
    seasonStats: { ...top0.seasonStats, goals, assists: 8, matchesPlayed: 38, apps: 38 },
    trophies: trophy ? [{ season: top0.season, competition: "Premier League", club: "Arsenal" }] : [],
  } as unknown as CareerState;
  const e = computeBallonDorShortlist(c).entries;
  return { you: e.find((x) => x.isPlayer)?.rank ?? 99, him: e.find((x) => x.name === r1!.name)?.rank ?? 99 };
};
let above = 0, all = 0;
for (let g = 22; g <= 60; g += 2) for (let h = 20; h < g; h += 3) { if (h > 42) break; all++; const x = season(g, h, true); if (x.you < x.him) above++; }
ok(above === all, `win the league and outscore him: you finish above him ${above} of ${all}`);
const poor = season(20, 40, false);
ok(poor.him < poor.you, "no trophy and half his goals: he finishes above you");
console.log(bad ? `\n${bad} FAILED` : "\nall held");
process.exit(bad ? 1 : 0);
