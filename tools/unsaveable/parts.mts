/**
 * Unsaveable: what schedule.mts (daily and practice) and ladder.mts ("Play on") share: the
 * players, the bags of questions, which pairs say the same thing twice, and how many names a
 * normal fan could give for a square.
 */
import fs from "node:fs";
import path from "node:path";
import { CONDITIONS, condition, meets, parsePlayers } from "../../lib/unsaveable/data";
import { answersFor } from "../../lib/unsaveable/rules";
import { KEEPERS, keeperKnows } from "../../lib/unsaveable/grids";

export const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), "../..");
const read = (f: string, from = 0) => parsePlayers(fs.readFileSync(path.join(ROOT, "public/unsaveable", f), "utf8"), from);
export const core = read("players.txt"), all = core.concat(read("deep.txt", core.length));

let seed = 20261225;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

// how often each question comes up (0 = never)
export const BIG = "ars avl che eve liv mci mun new tot whu lei lee for sou sun wol cry bha rma bar atm juv acm int rom nap bay dor psg mar aja ben fcp cel ran".split(" ");
export const MID = "bou bre ful bla mid der por bir sto wba nor wat bol val sev vil bet laz fio ata par lev s04 rbl bmg sge svw lyo mon lil psv fey scp gal fen lag mia nas hil boc riv san fla cor spf".split(" ");
export const NAT = "ENG ENG FRA FRA BRA BRA ARG ARG ESP GER ITA NED NED POR POR BEL SCO WAL IRL NIR DEN SWE NOR CRO SRB NGA GHA CIV SEN CMR MAR ALG URU COL USA AUS JPN KOR TUR AUT SUI POL CZE JAM COD MLI EGY MEX".split(" ");
export type Bag = [string, number][];
export const HONOUR: Bag = [["wc", 3], ["ucl", 4], ["eur", 2], ["cop", 1], ["afc", 2], ["uel", 2], ["cap", 3], ["bdo", 1], ["b10", 3], ["epl", 5], ["nop", 4], ["bs3", 2], ["pmg", 5], ["f1h", 2], ["ets", 1], ["uts", 1]];
export const LEAGUE: Bag = [["Lpl", 3], ["Lll", 3], ["Lsa", 3], ["Lbu", 3], ["Ll1", 3], ["Lml", 3], ["Lsp", 4], ["Ltu", 2], ["Lne", 2]];
export const TOURNEY: Bag = [["w90", 2], ["w94", 1], ["w98", 2], ["w02", 2], ["w06", 2], ["w10", 2], ["w14", 2], ["w18", 2], ["w22", 3], ["w26", 4], ["e96", 2], ["e00", 1], ["e04", 2], ["e08", 1], ["e12", 1], ["e16", 1], ["e20", 1], ["e24", 2]];
export const ODD: Bag = [["GK", 6], ["tal", 4], ["sml", 4], ["one", 4], ["hyp", 3], ["ini", 3], ["yng", 4], ["old", 3], ["cLON", 5], ["cPAR", 5], ["cMAN", 3], ["cLIV", 3], ["cBUE", 2], ["cGLA", 2], ["cDUB", 1], ["cCAT", 2], ["cAMS", 2]];
export const bag = (b: Bag) => b.flatMap(([id, w]) => Array<string>(w).fill(id));
export const honour = bag(HONOUR), league = bag(LEAGUE), tourney = bag(TOURNEY), odd = bag(ODD);
export const FUN = [...HONOUR, ...LEAGUE, ...TOURNEY, ...ODD];
FUN.forEach(([id]) => condition(id)); [...BIG, ...MID, ...NAT].forEach((id) => condition(id));

// pairs that say the same thing twice
export const HOME: Record<string, string> = {};
for (const [l, clubs] of Object.entries({ Lpl: "ars avl bou bre bha bur che cry eve ful lee lei liv mci mun new for sun tot whu wol sou bla mid der por bir sto wba qpr hul nor ips wat wig bol shu shw car swa cha rea cov", Lll: "rma bar atm val sev vil rso ath bet mal", Lsa: "juv acm int rom nap laz fio ata par sam udi gen tor", Lbu: "bay dor lev s04 rbl wob hsv bmg vfb sge svw tsg", Ll1: "psg mar lyo mon lil nic ren gbx ste", Lne: "aja psv fey", Ltu: "gal fen bes", Lml: "lag mia nyc nyr laf dcu", Lsp: "nas hil itt ahl" }))
  for (const c of clubs.split(" ")) HOME[c] = l;
export const SAME = new Set(["Lpl epl", "Lpl nop", "Lpl bs3", "epl nop", "bs3 nop", "epl bs3", "bdo b10", "pmg nop", "ets nop", "Lpl ets", "f1h b10", "f1h bdo", "yng old"]);
export const kindOf = (id: string) => condition(id).kind;
export function clash(a: string, b: string) {
  if (a === b || HOME[a] === b || HOME[b] === a || SAME.has(`${a} ${b}`) || SAME.has(`${b} ${a}`)) return true;
  if ((HOME[a] === "Lpl" && b === "nop") || (HOME[b] === "Lpl" && a === "nop")) return true;
  const ka = kindOf(a), kb = kindOf(b);
  if (ka !== "club" && ka !== "list" && ka === kb) return true;
  return /^[we]\d/.test(a) && /^[we]\d/.test(b);
}

export const squares = new Map<string, ReturnType<typeof answersFor>>();
export function square(a: string, b: string) {
  const k = `${a} ${b}`;
  let r = squares.get(k);
  if (!r) squares.set(k, (r = answersFor(all, a, b)));
  return r;
}
// quick counts first: how many a normal fan could name for every pair
export const known = new Map<string, number>();
{
  const ids = CONDITIONS.filter((c) => HOME[c.id] || NAT.includes(c.id) || BIG.includes(c.id) || MID.includes(c.id) || FUN.some((f) => f[0] === c.id));
  for (const p of core) {
    if (p.fame < 55) continue;
    const mine = ids.filter((c) => meets(p, c.n) >= 1).map((c) => c.id);
    for (const a of mine) for (const b of mine) known.set(`${a} ${b}`, (known.get(`${a} ${b}`) ?? 0) + 1);
  }
}

export function good(a: string, b: string, k: (typeof KEEPERS)[number], easy: number): number {
  if (clash(a, b) || (known.get(`${a} ${b}`) ?? 0) < easy) return -1;
  const r = square(a, b);
  if (r.length < 9) return -1;
  const left = r.slice(keeperKnows(k, r.length)).filter((x) => x.p.fame >= 70);
  // most people playing are young: early in the week every square needs names from this century
  const recent = left.filter((x) => x.p.born >= 1980).length;
  return left.length < easy || recent < (k.knows <= 3 ? 4 : k.knows <= 5 ? 3 : 1) ? -1 : left.length;
}
