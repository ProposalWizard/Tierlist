/**
 * Unsaveable: the boards of "Play on", nine divisions of twenty.
 *
 *   npx tsx tools/unsaveable/ladder.mts
 *
 * Run it after build.py. Writes public/unsaveable/ladder.txt, one board a line: the division, then six
 * questions (or *n: our own tic-tac-toe board number n in classics.json). What makes a board harder:
 * fewer players a normal fan could still name in its tightest square once the keeper has had his, a
 * better keeper, and less obvious questions. Our own boards are measured the same way and put where they fit.
 * The daily and extra matches (grids.txt) are not touched.
 */
import fs from "node:fs";
import path from "node:path";
import { condition, meets, playerKey, type Player } from "../../lib/unsaveable/data";
import { keeperKnows } from "../../lib/unsaveable/grids";
import { DIVISIONS } from "../../lib/unsaveable/boards";
import { all, bag, BIG, clash, HOME, HONOUR, LEAGUE, MID, NAT, ODD, pick, rnd, ROOT, square, TOURNEY, type Bag } from "./parts.mts";

const EACH = 20;
const TOP12 = "ars che liv mci mun tot new avl eve whu rma bar".split(" "), GIANTS = "ENG ENG ENG FRA FRA BRA ESP NED".split(" ");
/** The questions that came out of our own boards. */
const KNOWN: Bag = [["pgb", 3], ["pom", 5], ["g1h", 4], ["tra", 3], ["gby", 3], ["clf", 5], ["wcf", 4], ["euf", 3]];
const DEEP: Bag = [["wfs", 3], ["cfs", 4], ["elf", 4], ["nlf", 3], ["ppy", 3], ["pyy", 3], ["sat", 3], ["but", 2], ["l1t", 2], ["ptt", 2], ["say", 2], ["ggl", 2], ["pic", 2]];
const NEW = new Set([...KNOWN, ...DEEP].map((x) => x[0]));
/** Pairs that say the same thing twice, on top of the ones the daily matches avoid. */
const TWICE = "wcf wfs|clf cfs|clf ucl|cfs ucl|elf uel|euf eur|wcf wc|wfs wc|pgb ets|pgb g1h|g1h Lpl|pgb Lpl|pom Lpl|ggl Lpl|ppy Lpl|pyy Lpl|g1h nop|pgb nop|pom nop|ggl nop|ppy nop|pyy nop|ppy pyy|sat Lsa|say Lsa|sat say|but Lbu|l1t Ll1|pic Lll|ggl GK|tra Lpl".split("|").map((x) => x.split(" "));
const twice = (a: string, b: string) => clash(a, b) || TWICE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** The famous ones, by question: quick to cross. */
const stars = all.filter((p) => p.fame >= 70), sets = new Map<string, Set<Player>>();
const starsOf = (id: string) => { let s = sets.get(id); if (!s) { const n = condition(id).n; sets.set(id, (s = new Set(stars.filter((p) => meets(p, n) >= (condition(id).kind === "club" ? 1 : 0))))); } return s; };
function quick(a: string, b: string) { const x = starsOf(a), y = starsOf(b); let n = 0; for (const p of x.size < y.size ? x : y) if ((x.size < y.size ? y : x).has(p)) n++; return n; }

/** Nine different men, one a square? */
function fills(sq: Player[][]) {
  const has = new Map<Player, number>();
  const put = (i: number, seen: Set<Player>): boolean => sq[i].some((p) => { if (seen.has(p)) return false; seen.add(p); const o = has.get(p); if (o !== undefined && !put(o, seen)) return false; has.set(p, i); return true; });
  return sq.every((_, i) => put(i, new Set()));
}
/** How many a normal fan could still name in each square. */
const left = (l: { p: Player }[], div: number) => l.slice(keeperKnows(DIVISIONS[div].keeper, l.length, true)).filter((x) => x.p.fame >= 70);
/** 0 to about 6: how easy a board is, its tightest squares counting most. */
const ease = (counts: number[]) => { const s = counts.map((n) => Math.log2(1 + n)).sort((a, b) => a - b); return (s[0] * 3 + s[1] * 2 + s.slice(2).reduce((a, b) => a + b, 0)) / 12; };

// for each division: how many a fan could name in its tightest square (from, to), and how many answers a square needs at all
const TIGHT: [number, number, number][] = [[7, 99, 8], [6, 20, 7], [5, 12, 7], [5, 9, 7], [4, 7, 6], [3, 6, 6], [3, 5, 5], [2, 4, 4], [1, 3, 3]];
/** No board may be easier than this over all its squares, so each division is harder than the one before. */
const EASIEST = [9, 4.7, 4.3, 4.05, 3.85, 3.65, 3.4, 3.15, 2.9];
const bags = {
  easyHon: bag([["epl", 4], ["ucl", 3], ["wc", 2], ["GK", 3], ["Lll", 3], ["Lsa", 2], ["w22", 3], ["w18", 2], ["Lpl", 1]]), hon: bag(HONOUR), lea: bag(LEAGUE), tou: bag(TOURNEY), odd: bag(ODD), known: bag(KNOWN), deep: bag(DEEP),
};
const QUICK = new Map<string, number>();
const crossing = (a: string, b: string) => { const k = a < b ? a + b : b + a; let n = QUICK.get(k); if (n === undefined) QUICK.set(k, (n = quick(a, b))); return n; };
/** Three questions down the side first, then clubs (or one more question) that have enough names for all three. */
function draw(div: number): string[] | null {
  const lo = TIGHT[div][0], nat = () => (div < 2 ? pick(GIANTS) : pick(NAT));
  const pool = div < 1 ? TOP12 : rnd() < [1, 0.95, 0.8, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45][div] ? BIG : MID.concat(BIG);
  const fun = () => pick(pick([bags.hon, bags.lea, bags.tou, bags.odd])), fresh = () => pick(rnd() < (div < 4 ? 0.8 : div < 6 ? 0.5 : 0.2) ? bags.known : bags.deep);
  const side = div < 1 ? [nat(), rnd() < 0.25 ? nat() : pick(bags.easyHon), pick(bags.easyHon)] : [rnd() < 0.6 ? nat() : fun(), fun(), rnd() < (div < 2 ? 0.4 : div < 6 ? 0.8 : 1) ? fresh() : fun()];
  const works = (t: string) => side.every((s) => s !== t && !twice(s, t) && crossing(t, s) >= lo), can = pool.filter(works);
  if (can.length < 3) return null;
  const extra = div > 1 && rnd() < 0.35 ? fresh() : null, top = extra && works(extra) ? [extra, pick(can), pick(can)] : [pick(can), pick(can), pick(can)];
  for (const l of [side, top]) for (let i = 2; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return [...top, ...side];
}
const seen = new Set<string>(), uses = new Map<string, number>();
function make(div: number, recent: string[][]): { grid: string[]; ease: number } {
  const [lo, hi, need] = TIGHT[div], k = DIVISIONS[div].keeper;
  for (let go = 0; go < 400_000; go++) {
    const g = draw(div); if (!g) continue;
    const top = g.slice(0, 3), side = g.slice(3);
    if (new Set(g).size < 6 || recent.slice(div ? -3 : -2).flat().some((x) => g.includes(x) && condition(x).kind !== "nation")) continue;
    if (g.some((x) => (uses.get(x) ?? 0) > (NEW.has(x) ? 14 : 24))) continue;
    if (g.filter((x) => HOME[x] === "Lpl").length > 3 || !g.some((x) => HOME[x] === "Lpl" || /^(ENG|epl|Lpl|cel|ran|pgb|pom|g1h|ppy|pyy|ggl)$/.test(x))) continue;
    if (top.some((a, i) => top.some((b, j) => i < j && twice(a, b) && condition(a).kind !== "club")) || side.some((a, i) => side.some((b, j) => i < j && NEW.has(a) && NEW.has(b) && twice(a, b)))) continue;
    const key = g.slice().sort().join(); if (seen.has(key)) continue;
    const sq = side.flatMap((s) => top.map((t) => square(t, s)));
    if (sq.some((l) => l.length < need)) continue;
    const n = sq.map((l) => left(l, div)), low = Math.min(...n.map((x) => x.length));
    if (low < lo || low > hi || (div < 6 && n.some((x) => x.filter((a) => a.p.born >= 1980).length < Math.min(3, lo)))) continue;
    const e = ease(n.map((x) => x.length)); if (e > EASIEST[div]) continue;
    if (!fills(sq.map((l) => l.slice(keeperKnows(k, l.length, true)).map((a) => a.p)))) continue;
    seen.add(key); g.forEach((x) => uses.set(x, (uses.get(x) ?? 0) + 1));
    return { grid: g, ease: e };
  }
  throw new Error(`no board found for ${DIVISIONS[div].name}`);
}

// our own boards: measured, then put in from Non-League up, the easiest first
const classics = JSON.parse(fs.readFileSync(path.join(ROOT, "public/unsaveable/classics.json"), "utf8")) as { boards: { title: string; sq: { a: string }[] }[] };
const byKey = new Map<string, Player>(); for (const p of all) { const k = playerKey(p); if (!byKey.has(k)) byKey.set(k, p); }
const ours = classics.boards.map((b, i) => {
  const sq = b.sq.map((s) => s.a.match(/.{5}/g)!.map((k) => byKey.get(k)!));
  if (sq.some((l) => l.some((p) => !p)) || !fills(sq)) throw new Error(`${b.title} cannot be filled`);
  return { i, title: b.title, ease: ease(sq.map((l) => l.filter((p) => p.fame >= 70).length)) };
}).sort((a, b) => b.ease - a.ease);
const PLACES = [0, 1, 2, 2, 2, 2, 3, 3, 2];
const lines: string[] = []; let next = 0;
DIVISIONS.forEach((d, div) => {
  const mine = ours.slice(next, (next += PLACES[div])), made: { grid: string[]; ease: number }[] = [];
  while (made.length < EACH - mine.length) made.push(make(div, made.map((x) => x.grid)));
  made.sort((a, b) => b.ease - a.ease);
  const out = made.map((x) => x.grid.join(" "));
  // one of ours every few boards, never the first
  mine.forEach((c, i) => out.splice(Math.round(((i + 1) * EACH) / (mine.length + 1)) - 1, 0, `*${c.i}`));
  lines.push(...out.map((x) => `${div} ${x}`));
  console.log(d.name.padEnd(17), `ease ${made[0].ease.toFixed(2)} to ${made[made.length - 1].ease.toFixed(2)}`, "| ours:", mine.map((c) => `${c.title} ${c.ease.toFixed(2)}`).join(", ") || "-");
});
fs.writeFileSync(path.join(ROOT, "public/unsaveable/ladder.txt"), lines.join("\n") + "\n");
const plain = lines.filter((l) => !l.includes("*")).map((l) => l.split(" ").slice(1)), pairs = new Set(plain.flatMap((g) => g.slice(3).flatMap((s) => g.slice(0, 3).map((t) => [s, t].sort().join("+")))));
console.log(lines.length, "boards,", ours.length, "of them ours;", pairs.size, "different squares on the new ones;", new Set(plain.flat()).size, "different questions,", new Set(plain.flat().filter((x) => NEW.has(x))).size, "of them new;", plain.filter((g) => g.some((x) => NEW.has(x))).length, "boards use a new one");
