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
import { CONDITIONS, condition, meets, parsePlayers, type Player } from "../../lib/unsaveable/data";
import { answersFor } from "../../lib/unsaveable/rules";
import { FIRST_DAY, KEEPERS, keeperKnows } from "../../lib/unsaveable/grids";

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), "../..");
const read = (f: string, from = 0) => parsePlayers(fs.readFileSync(path.join(ROOT, "public/unsaveable", f), "utf8"), from);
const core = read("players.txt"), all = core.concat(read("deep.txt", core.length));
const DAYS = Number(process.argv[2] ?? 400), PRACTICE = Number(process.argv[3] ?? 500);

let seed = 20261225;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

// how often each question comes up (0 = never)
const BIG = "ars avl che eve liv mci mun new tot whu lei lee for sou sun wol cry bha rma bar atm juv acm int rom nap bay dor psg mar aja ben fcp cel ran".split(" ");
const MID = "bou bre ful bla mid der por bir sto wba nor wat bol val sev vil bet laz fio ata par lev s04 rbl bmg sge svw lyo mon lil psv fey scp gal fen lag mia nas hil boc riv san fla cor spf".split(" ");
const NAT = "ENG ENG FRA FRA BRA BRA ARG ARG ESP GER ITA NED NED POR POR BEL SCO WAL IRL NIR DEN SWE NOR CRO SRB NGA GHA CIV SEN CMR MAR ALG URU COL USA AUS JPN KOR TUR AUT SUI POL CZE JAM COD MLI EGY MEX".split(" ");
type Bag = [string, number][];
const HONOUR: Bag = [["wc", 3], ["ucl", 4], ["eur", 2], ["cop", 1], ["afc", 2], ["uel", 2], ["cap", 3], ["bdo", 1], ["b10", 3], ["epl", 5], ["nop", 4], ["bs3", 2], ["pmg", 5], ["f1h", 2], ["ets", 1], ["uts", 1]];
const LEAGUE: Bag = [["Lpl", 3], ["Lll", 3], ["Lsa", 3], ["Lbu", 3], ["Ll1", 3], ["Lml", 3], ["Lsp", 4], ["Ltu", 2], ["Lne", 2]];
const TOURNEY: Bag = [["w90", 2], ["w94", 1], ["w98", 2], ["w02", 2], ["w06", 2], ["w10", 2], ["w14", 2], ["w18", 2], ["w22", 3], ["w26", 4], ["e96", 2], ["e00", 1], ["e04", 2], ["e08", 1], ["e12", 1], ["e16", 1], ["e20", 1], ["e24", 2]];
const ODD: Bag = [["GK", 6], ["tal", 4], ["sml", 4], ["one", 4], ["hyp", 3], ["ini", 3], ["yng", 4], ["old", 3], ["cLON", 5], ["cPAR", 5], ["cMAN", 3], ["cLIV", 3], ["cBUE", 2], ["cGLA", 2], ["cDUB", 1], ["cCAT", 2], ["cAMS", 2]];
const bag = (b: Bag) => b.flatMap(([id, w]) => Array<string>(w).fill(id));
const honour = bag(HONOUR), league = bag(LEAGUE), tourney = bag(TOURNEY), odd = bag(ODD);
const FUN = [...HONOUR, ...LEAGUE, ...TOURNEY, ...ODD];
FUN.forEach(([id]) => condition(id)); [...BIG, ...MID, ...NAT].forEach((id) => condition(id));

// pairs that say the same thing twice
const HOME: Record<string, string> = {};
for (const [l, clubs] of Object.entries({ Lpl: "ars avl bou bre bha bur che cry eve ful lee lei liv mci mun new for sun tot whu wol sou bla mid der por bir sto wba qpr hul nor ips wat wig bol shu shw car swa cha rea cov", Lll: "rma bar atm val sev vil rso ath bet mal", Lsa: "juv acm int rom nap laz fio ata par sam udi gen tor", Lbu: "bay dor lev s04 rbl wob hsv bmg vfb sge svw tsg", Ll1: "psg mar lyo mon lil nic ren gbx ste", Lne: "aja psv fey", Ltu: "gal fen bes", Lml: "lag mia nyc nyr laf dcu", Lsp: "nas hil itt ahl" }))
  for (const c of clubs.split(" ")) HOME[c] = l;
const SAME = new Set(["Lpl epl", "Lpl nop", "Lpl bs3", "epl nop", "bs3 nop", "epl bs3", "bdo b10", "pmg nop", "ets nop", "Lpl ets", "f1h b10", "f1h bdo", "yng old"]);
const kindOf = (id: string) => condition(id).kind;
function clash(a: string, b: string) {
  if (a === b || HOME[a] === b || HOME[b] === a || SAME.has(`${a} ${b}`) || SAME.has(`${b} ${a}`)) return true;
  if ((HOME[a] === "Lpl" && b === "nop") || (HOME[b] === "Lpl" && a === "nop")) return true;
  const ka = kindOf(a), kb = kindOf(b);
  if (ka !== "club" && ka !== "list" && ka === kb) return true;
  return /^[we]\d/.test(a) && /^[we]\d/.test(b);
}

const squares = new Map<string, ReturnType<typeof answersFor>>();
function square(a: string, b: string) {
  const k = `${a} ${b}`;
  let r = squares.get(k);
  if (!r) squares.set(k, (r = answersFor(all, a, b)));
  return r;
}
// quick counts first: how many a normal fan could name for every pair
const known = new Map<string, number>();
{
  const ids = CONDITIONS.filter((c) => HOME[c.id] || NAT.includes(c.id) || BIG.includes(c.id) || MID.includes(c.id) || FUN.some((f) => f[0] === c.id));
  for (const p of core) {
    if (p.fame < 55) continue;
    const mine = ids.filter((c) => meets(p, c.n) >= 1).map((c) => c.id);
    for (const a of mine) for (const b of mine) known.set(`${a} ${b}`, (known.get(`${a} ${b}`) ?? 0) + 1);
  }
}

function good(a: string, b: string, k: (typeof KEEPERS)[number], easy: number): number {
  if (clash(a, b) || (known.get(`${a} ${b}`) ?? 0) < easy) return -1;
  const r = square(a, b);
  if (r.length < 9) return -1;
  const left = r.slice(keeperKnows(k, r.length)).filter((x) => x.p.fame >= 70);
  // most people playing are young: early in the week every square needs names from this century
  const recent = left.filter((x) => x.p.born >= 1980).length;
  return left.length < easy || recent < (k.knows <= 3 ? 4 : k.knows <= 5 ? 3 : 1) ? -1 : left.length;
}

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
