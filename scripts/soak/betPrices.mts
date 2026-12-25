/**
 * What the casino's league and cup bets pay back, from robot careers: the book on day one of each season
 * against who really won it. Run: npx tsx scripts/soak/betPrices.mts <first seed> <careers>
 */
import { robot, PROFILES } from "./robotCareer.mts";
import { oddsFor, entrantsFor, BET_COMPETITIONS } from "../../lib/star/competitionBetting";
import type { CareerState } from "../../lib/star/types";
const [seed, n] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 5)];
const pay: Record<string, number[][]> = Object.fromEntries(BET_COMPETITIONS.map(b => [b.id, [[0, 0], [0, 0], [0, 0], [0, 0]]]));
let missing = 0, own = 0;
for (let k = 0; k < n; k++) {
  let books: Record<string, { name: string; odds: number }[]> | null = null, club = "";
  await robot(PROFILES[k % PROFILES.length], seed + k * 17, 20, "England", (c: CareerState) => {
    const won = (c.lastSeasonWinners ?? {}) as Record<string, string | undefined>;
    if (books) for (const [id, book] of Object.entries(books)) {
      if (won[id] && !book.some(b => b.name === won[id])) missing++;
      if (won[id] === club) own++;
      book.forEach((b, i) => { const p = pay[id][i < 1 ? 0 : i < 3 ? 1 : i < 6 ? 2 : 3]; p[0]++; if (b.name === won[id]) p[1] += b.odds; });
    }
    club = c.player.club;
    books = Object.fromEntries(BET_COMPETITIONS.map(b => [b.id, oddsFor(entrantsFor(b.id, c), b.id)]));
  });
}
console.log("Paid back for every £1:  favourite | 2nd-3rd | 4th-6th | the rest");
for (const [id, p] of Object.entries(pay)) console.log(id.padEnd(16), p.map(([a, b]) => (b / a).toFixed(2)).join(" | "), ` (${p[0][0]} seasons)`);
console.log("winners not in the book:", missing, "· won by your own club:", own);
