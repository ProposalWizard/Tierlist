/**
 * Everything Left P2/P3: a Premier League club that goes through Europe's knockout PLAY-OFF round
 * (9th-24th in the league phase) and wins every cup tie. tests/star/fixtureClashes.mts wins every
 * European game, so never plays that round. Run: npx tsx scripts/soak/measureClashes.mts
 */
import { makeIdentity, attachClub, creditMatchResult, simulateMissedFixture } from "../../lib/star/careerFlow";
import { nextFixtureFor, seedEurope } from "../../lib/star/competitions";
import { fixtureTimestamp } from "../../lib/star/calendar";
import * as C from "../../lib/star/clubs";
import type { CareerState, MatchStats, StarPlayer } from "../../lib/star/types";

const stats = (us: number, them: number) => ({ chances: 2, goals: 0, assists: 0, passes: 10, rating: 7, starMan: false, bossChange: 0, teamChange: 0, fansChange: 0, wage: 0, goalBonus: 0, sponsorPay: 0, totalCash: 0, homeScore: us, awayScore: them, minutes: 90 }) as MatchStats;
const DAY = 86_400_000;
for (const comp of ["Champions League", "Europa League"] as const) {
  const close = new Map<string, number>();
  let playoffs = 0, seasons = 0, games = 0;
  for (const club of ["Arsenal", "Crystal Palace", "Leeds United", "Everton", "Sunderland", "Brentford"]) {
    for (let season = 1; season <= 3; season++) {
      const p = { firstName: "Clash", lastName: club, age: 24, skinTone: "light", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
      const id = makeIdentity(p, "premier");
      id.season = season;
      let c: CareerState = attachClub(id, club, [...C.PREMIER_LEAGUE_CLUBS], "premier");
      c = { ...c, europeanQualification: comp, cups: (c.cups ?? []), fixtures: c.fixtures.filter((f) => f.kind !== "europe") };
      const e = seedEurope(c);
      c = { ...c, euroState: e.state ?? undefined, fixtures: [...c.fixtures, ...e.fixtures] };
      const played: { t: number; label: string }[] = [];
      let md = 0, hadPlayoff = false;
      for (let g = 0; g < 200; g++) {
        const next = nextFixtureFor(c);
        if (!next) break;
        const t = fixtureTimestamp(c.player.startYear, c.season, next.week, next.kind, "premier");
        const label = `${next.competition ?? "League"} ${next.round ?? ""}`.trim();
        if (/Round of 32/.test(label) && next.kind === "europe") hadPlayoff = true;
        if (next.kind === "international") { c = simulateMissedFixture(c, next).career; continue; }
        played.push({ t, label });
        let s = stats(1, 1);
        if (next.kind === "europe") s = /MD/i.test(label) ? (++md <= 4 ? stats(2, 0) : stats(0, 2)) : stats(3, 0);
        else if (next.kind === "cup") s = stats(2, 0);
        c = creditMatchResult(c, next, s).career;
      }
      seasons++; games += played.length; if (hadPlayoff) playoffs++;
      played.sort((a, b) => a.t - b.t);
      for (let i = 1; i < played.length; i++) {
        const gap = Math.round((played[i].t - played[i - 1].t) / DAY);
        if (gap < 3) { const k = `${gap} days: ${played[i - 1].label} -> ${played[i].label}`; close.set(k, (close.get(k) ?? 0) + 1); }
      }
    }
  }
  console.log(`${comp}: ${seasons} seasons, ${games} games, knockout play-off reached in ${playoffs}`);
  for (const [k, n] of close) console.log(`  ${k} x${n}`);
  if (!close.size) console.log("  no two games closer than 3 days");
}
