/**
 * A STAR'S MONEY, SEASON BY SEASON (V11): what he has earned, how much of it is sponsors, and how much of the shop
 * (scripts/soak/shopPace.mts) that is. He never spends a penny, so it is the most anyone could have.
 *
 *   npx tsx scripts/soak/measureMoney.mts [profile=star] [careers=2] [save rows to file]
 */
import fs from "node:fs";
import { PROFILES, robot } from "./robotCareer.mts";
import { SHOP_ITEMS } from "../../lib/star/shopData";

const p = PROFILES.find((x) => x.name === (process.argv[2] ?? "star"))!, n = Number(process.argv[3] ?? 2);
const gbp = (v: number) => `£${Math.round(v).toLocaleString("en-GB")}`;
const all = SHOP_ITEMS.reduce((t, i) => t + i.price, 0);
for (let seed = 1; seed <= n; seed++) {
  const { rows } = await robot(p, seed);
  let sp = 0;
  console.log(`${p.name} ${seed}`);
  for (const r of rows) {
    sp += r.sponsorPaid;
    if ([1, 3, 5, 8, 10, 12, 15, 20].includes(r.season)) console.log(`  season ${String(r.season).padStart(2)} ${r.division.padEnd(22)} wage ${gbp(r.wage).padStart(9)} sponsors a week ${gbp(r.sponsorWeekly).padStart(9)}  earned ${gbp(r.money).padStart(12)}  of it sponsors ${Math.round((100 * sp) / Math.max(1, r.money))}%  is ${((100 * r.money) / all).toFixed(0)}% of the whole shop`);
  }
  if (process.argv[4]) fs.writeFileSync(process.argv[4].replace(".json", `-${seed}.json`), JSON.stringify(rows));
}
