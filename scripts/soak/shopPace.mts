/**
 * WHAT YOUR MONEY BUYS IN THE SHOP, season by season (O31, 25 Dec 2026: one of each thing, at one price).
 *
 *   npx tsx scripts/soak/shopPace.mts <robot career json> [share of the money spent on things, 0.6]
 *
 * Reads a career from scripts/soak/robotCareer.mts (money earned by the end of each season), spends a share of it on
 * things and prints what he can buy when: always the dearest thing he can afford that he has not got, as a player
 * does. Then the most fame a pile of money can buy, on the old five-level list and on today's.
 */
import fs from "node:fs";
import { LIFESTYLE_ALL_LEVELS, SHOP_ITEMS, baseIdOf } from "../../lib/star/shopData";
import { itemLifeSeasons, ownedFame } from "../../lib/star/fame";
import type { OwnedItem } from "../../lib/star/types";

const file = process.argv[2], share = Number(process.argv[3] ?? 0.6);
const gbp = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;

if (file) {
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  const rows: { money?: number; earned?: number }[] = Array.isArray(d) ? d : d.seasons ?? d.rows;
  const earned = rows.map((r) => r.earned ?? r.money ?? 0);
  let purse = 0;
  let mine: { it: OwnedItem; left: number | null }[] = [];
  const left = SHOP_ITEMS.length;
  console.log(`one career, ${Math.round(share * 100)}% of his money on things (${left} things in the shop):`);
  earned.forEach((e, s) => {
    purse += (e - (earned[s - 1] ?? 0)) * share;
    const bought: string[] = [];
    for (;;) {
      const next = SHOP_ITEMS.filter((i) => i.price <= purse && !mine.some((m) => m.it.id === i.id)).sort((a, b) => b.price - a.price)[0];
      if (!next) break;
      purse -= next.price;
      mine.push({ it: next, left: itemLifeSeasons(next) });
      bought.push(next.name);
    }
    console.log(`  season ${String(s + 1).padStart(2)}  ${String(bought.length).padStart(2)} new  ${gbp(purse).padStart(12)} left  owns ${String(mine.length).padStart(2)}  fame from things ${ownedFame(mine.map((m) => m.it)).toFixed(1).padStart(5)}  ${bought.slice(0, 6).join(", ")}${bought.length > 6 ? ", …" : ""}`);
    mine = mine.map((m) => ({ ...m, left: m.left === null ? null : m.left - 1 })).filter((m) => m.left === null || m.left > 0);
  });
}

/** The most status a purse can buy from a list, one thing of each family (a knapsack, in 200 steps of the purse). */
function best(list: readonly OwnedItem[], purse: number): { fame: number; things: number } {
  const steps = 400, unit = purse / steps;
  const families = Array.from(new Set(list.map(baseIdOf)));
  let table: { v: number; n: number }[] = Array.from({ length: steps + 1 }, () => ({ v: 0, n: 0 }));
  for (const f of families) {
    const opts = list.filter((i) => baseIdOf(i) === f && i.price <= purse);
    const next = table.map((t) => t);
    for (const o of opts) { const c = Math.max(1, Math.ceil(o.price / unit)); for (let k = c; k <= steps; k++) { const v = table[k - c].v + o.lifestyleValue; if (v > next[k].v) next[k] = { v, n: table[k - c].n + 1 }; } }
    table = next;
  }
  const t = table[steps];
  return { fame: ownedFame([{ lifestyleValue: t.v } as OwnedItem]), things: t.n };
}
console.log("the most fame your money can buy (of 40):");
for (const p of [500, 1_000, 5_000, 20_000, 100_000, 500_000, 2_000_000, 10_000_000]) {
  const o = best(LIFESTYLE_ALL_LEVELS, p), n = best(SHOP_ITEMS, p);
  console.log(`  ${gbp(p).padStart(12)}   old list ${o.fame.toFixed(1).padStart(5)} (${o.things} things)   now ${n.fame.toFixed(1).padStart(5)} (${n.things} things)`);
}
console.log(`every top level on the old list: ${gbp(Array.from(new Set(LIFESTYLE_ALL_LEVELS.map(baseIdOf))).reduce((t, f) => t + Math.max(...LIFESTYLE_ALL_LEVELS.filter((i) => baseIdOf(i) === f).map((i) => i.price)), 0))} · everything today: ${gbp(SHOP_ITEMS.reduce((t, i) => t + i.price, 0))}`);
