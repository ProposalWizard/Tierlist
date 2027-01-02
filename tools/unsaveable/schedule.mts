/**
 * Unsaveable: pick the daily grids and the practice grids.
 *
 *   npx tsx tools/unsaveable/schedule.mts [days] [practice]
 *
 * Writes public/unsaveable/grids.txt: one grid a line, six condition ids, the
 * three along the crossbar then the three down the post. The first line is the
 * day in lib/unsaveable/grids.ts (FIRST_DAY); after the daily ones come the
 * practice ones. Every square is checked with the game's own rules: enough
 * answers, and enough names a normal fan knows once the keeper has had his.
 */
import fs from "node:fs";
import path from "node:path";
import { condition } from "../../lib/unsaveable/data";
import { FIRST_DAY, KEEPERS, keeperKnows } from "../../lib/unsaveable/grids";
import { BIG, clash, good, HOME, honour, known, league, MID, NAT, odd, pick, rnd, ROOT, square, tourney } from "./parts.mts";

const DAYS = Number(process.argv[2] ?? 400), PRACTICE = Number(process.argv[3] ?? 500);

const recent: string[][] = [];
/** `gap` days before a question may come back; if nothing fits, a day less, and so on. */
function make(k: (typeof KEEPERS)[number], gap: number): string[] {
  if (gap < 0) throw new Error(`no grid found for ${k.name}`);
  const used = new Set(gap ? recent.slice(-gap).flat() : []), hard = k.knows;
  const easy = hard <= 1 ? 6 : hard <= 3 ? 5 : 4;
  for (let go = 0; go < 60000; go++) {
    const club = () => pick(rnd() < 0.72 ? BIG : MID);
    // three along the crossbar: clubs, and now and then an honour; down the post:
    // a country, something odd, and one more
    const top = [club(), club(), rnd() < 0.65 ? club() : pick(honour)];
    const r = rnd();
    const side = [rnd() < 0.75 ? pick(NAT) : pick(honour), pick(odd), r < 0.3 ? pick(honour) : r < 0.55 ? pick(league) : r < 0.8 ? pick(tourney) : club()];
    if (rnd() < 0.5) [side[1], side[2]] = [side[2], side[1]];
    const six = [...top, ...side];
    if (new Set(six).size < 6 || six.some((c) => used.has(c))) continue;
    if (six.filter((x) => HOME[x] === "Lpl").length > 3 || !six.some((x) => HOME[x] === "Lpl" || x === "ENG" || x === "epl" || x === "Lpl" || x === "cel" || x === "ran")) continue;
    if (side.some((s) => top.some((t) => clash(s, t) || (known.get(`${t} ${s}`) ?? 0) < easy))) continue;
    if (side.every((s) => top.every((t) => good(t, s, k, easy) >= 0))) { recent.push(six); return six; }
  }
  return make(k, gap - 1);
}

const out: string[][] = [];
const first = new Date(`${FIRST_DAY}T12:00:00Z`);
for (let d = 0; d < DAYS; d++) out.push(make(KEEPERS[(new Date(first.getTime() + d * 864e5).getUTCDay() + 6) % 7], 5));
recent.length = 0;
for (let i = 0; i < PRACTICE; i++) out.push(make(KEEPERS[i % 7], 4));
if (process.env.SHOW) for (const g of out.slice(0, Number(process.env.SHOW))) {
  console.log(`\n${g.slice(0, 3).map((c) => condition(c).big).join(" | ")}  //  ${g.slice(3).map((c) => condition(c).big).join(" | ")}`);
  const k = KEEPERS[(first.getUTCDay() + 6 + out.indexOf(g)) % 7];
  for (const s of g.slice(3)) for (const t of g.slice(0, 3)) { const r = square(t, s), n = keeperKnows(k, r.length); console.log(`   ${condition(t).big} x ${condition(s).big} (${r.length}) saves ${r.slice(0, n).map((x) => x.p.name).join(", ")} | ${r.slice(n, n + 6).map((x) => `${x.p.name} ${x.tier.id[0]}`).join(", ")}`); }
}
fs.writeFileSync(path.join(ROOT, "public/unsaveable/grids.txt"), `${DAYS}\n${out.map((g) => g.join(" ")).join("\n")}\n`);
console.log(DAYS, "daily,", PRACTICE, "practice;", new Set(out.map((g) => g.join())).size, "different");
