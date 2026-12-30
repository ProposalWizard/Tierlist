/**
 * YOUR OWN RACEHORSE PAYS FOR ITSELF, SLOWLY (O39, 30 Dec 2026).
 *   npx tsx tests/star/horseOwner.mts
 *
 * Each horse on sale is raced through many ten-season stretches, 48 matches a
 * season, the same energy, purses and weekly keep as the game. A good owner
 * races only a fully rested horse; a careless one races whenever it is allowed.
 */
import { HORSES_FOR_SALE, horseRacePrize, horseUpkeep } from "../../lib/star/horse";
import { ownHorseScores, finishOf, seededRng, MY_HORSE_RACE_COST } from "../../lib/star/casinoRules";
import type { Horse } from "../../lib/star/types";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const rng = seededRng(41);
const MATCHES = 48, SEASONS = 10, RUNS = 300;

for (const { horse, price } of HORSES_FOR_SALE) {
  const play = (raceAt: number) => {
    let money = 0, races = 0, wins = 0;
    for (let k = 0; k < RUNS; k++) {
      const h: Horse = { ...horse, energy: 100, racesRun: 0, racesWon: 0, earnings: 0 };
      for (let m = 0; m < MATCHES * SEASONS; m++) {
        if (h.energy >= raceAt) {
          const f = finishOf(ownHorseScores(h, rng).scores, 0);
          money += horseRacePrize(f, h); races++; if (f === 1) wins++;
          h.energy -= MY_HORSE_RACE_COST;
        }
        money -= horseUpkeep(h);
        h.energy = Math.min(100, h.energy + 20);
      }
    }
    return { season: money / RUNS / SEASONS, wins: wins / races };
  };
  const good = play(100), careless = play(MY_HORSE_RACE_COST);
  const back = price / good.season;
  console.log(`${horse.name.padEnd(14)} £${price.toLocaleString("en-GB").padStart(7)}  good owner £${Math.round(good.season).toLocaleString("en-GB")} a season (wins ${(good.wins * 100).toFixed(0)}%), price back in ${back.toFixed(1)} seasons · careless £${Math.round(careless.season).toLocaleString("en-GB")} a season`);
  check(back > 6.5 && back < 14, `${horse.name}: price back after about seven to twelve seasons (${back.toFixed(1)})`);
  check(careless.season < good.season, `${horse.name}: resting it pays better`);
}
if (problems.length) { console.log("FAIL\n" + problems.join("\n")); process.exit(1); }
console.log("PASS — a rested racehorse pays back its price and keep in about ten seasons");
