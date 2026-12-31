/**
 * Plays the club builder for 14 days as three kinds of person, and prints how it goes.
 *   npx tsx tests/club/econ.mts          the table
 *   npx tsx tests/club/econ.mts --log    every move of the first visit
 * The people are made up: they act every few seconds, collect, build what they can, and save for the stadium.
 */
import { BASE_HOLDS, BUILDINGS, BUILDING_IDS, CLEAR, LANDS, TOP_STADIUM, type BuildingId } from "../../lib/club/data";
import { act, advance, buildersOf, canPay, holds, newClub, nextTime, openLand, priceOf, reachable, spotFor, stadiumLevel, stadiumOf, standing, waiting, whyNotClear, whyNotLand, nextLand, whyNotPlace, whyNotTrain, whyNotUpgrade, type Action, type Club } from "../../lib/club/rules";
import { STADIUM_WANTS } from "../../lib/club/data";
import { ready } from "../../lib/club/goals";

const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR, LOG = process.argv.includes("--log");
interface Kind { name: string; visits: number[]; mins: number; think: number }
const DAYS = Number(process.argv.find((a) => a.startsWith("--days="))?.slice(7) ?? 14);
export const KINDS: Kind[] = [
  { name: "casual", visits: [8, 20], mins: 6, think: 6 },
  { name: "regular", visits: [8, 13, 18, 22], mins: 8, think: 4.5 },
  { name: "keen", visits: [7.5, 10, 12.5, 15, 17, 19, 21, 23], mins: 12, think: 3 },
];
const ORDER: BuildingId[] = ["turnstiles", "scout", "turnstiles", "pies", "training", "changing", "hut", "tickets", "cannon", "vault", "shop", "academy", "scout", "statue", "sprinkler"];

/** The next sensible thing to do, or null when there is nothing. */
function choose(c: Club, t: number, leaving: boolean): Action | null {
  const g = ready(c)[0]; if (g) return { do: "claim", goal: g.id };
  for (const b of c.buildings) { const w = waiting(c, b, t); if (w && (w.n >= w.of * 0.35 || (b.batch && w.n > 0)) && w.n > 20 && holds(c, w.coin) - c[w.coin] > 20) return { do: "collect", id: b.id }; }
  const s = stadiumOf(c), lv = s.level; if (!whyNotUpgrade(c, s)) return { do: "upgrade", id: s.id };
  const saving = lv < TOP_STADIUM && !s.job && standing(c) >= STADIUM_WANTS[lv] && holds(c, "cash") >= BUILDINGS.stadium.cost[lv]; // nearly there: stop spending cash
  const fine = (p: { cash?: number }) => !saving || !p.cash || p.cash <= BUILDINGS.stadium.cost[lv] * 0.06;
  if (!whyNotLand(c) && fine({ cash: nextLand(c)!.cost * (reachable(c, c.obstacles.find((o) => reachable(c, o)) ?? { x: -1, y: -1, type: "tree", id: 0 }) && lv > c.land + 2 ? 0 : 0.4) })) return { do: "land" };
  if (buildersOf(c).free) {
    const { from, to } = openLand(c), types = [...ORDER, ...BUILDING_IDS.filter((k) => k !== "stadium" && k !== "wall")] /* walls are for taste: nobody has to buy them */;
    for (const type of types) if (!whyNotPlace(c, type) && fine(priceOf(c, type, 1))) { const at = spotFor(c, type, (from + to) / 2 + 3, (from + to) / 2 + 3); if (at) return { do: "place", type, ...at }; }
    // Room for the next stadium first, then the cheapest upgrade.
    const up = c.buildings.filter((b) => b.type !== "stadium" && !whyNotUpgrade(c, b) && fine(priceOf(c, b.type, b.level + 1)));
    const next = lv < TOP_STADIUM ? BUILDINGS.stadium.cost[lv] : 0, cost = (b: Club["buildings"][number]) => BUILDINGS[b.type].cost[b.level] / (BUILDINGS[b.type].store && holds(c, "cash") < next && b.type === "tickets" ? 100 : BUILDINGS[b.type].flow ? 2 : 1);
    const time = (b: Club["buildings"][number]) => BUILDINGS[b.type].secs[b.level];
    if (leaving) { const big = c.obstacles.find((k) => CLEAR[k.type].secs >= 6 * 3600 && !whyNotClear(c, k)), long = up.filter((b) => time(b) >= 6 * 3600 && time(b) <= 10 * 3600).sort((a, b) => cost(a) - cost(b))[0]; if (long) return { do: "upgrade", id: long.id }; if (big) return { do: "clear", id: big.id }; up.sort((a, b) => time(b) - time(a)); } else up.sort((a, b) => cost(a) - cost(b)); if (up[0]) return { do: "upgrade", id: up[0].id };
    const o = c.obstacles.find((k) => CLEAR[k.type].secs < 3600 && !whyNotClear(c, k) && fine({ cash: CLEAR[k.type].cost })); if (o) return { do: "clear", id: o.id };
  } else if (!whyNotPlace(c, "hut")) { const at = spotFor(c, "hut", 28, 40); if (at) return { do: "place", type: "hut", ...at }; }
  for (const b of c.buildings) if (b.batch && !b.job && t < b.batch.end && (leaving ? "long" : "short") !== b.batch.size && (leaving || b.batch.end - t > BUILDINGS[b.type].batch!.short.secs * 1000)) return { do: "batch", id: b.id, size: leaving ? "long" : "short" };
  const pitch = c.buildings.find((b) => b.type === "training" && b.level > 0);
  if (pitch && c.talent > 400) for (const p of ["centrehalf", "winger", "sunday"] as const) if (!whyNotTrain(c, pitch, p)) return { do: "train", id: pitch.id, player: p };
  return null;
}
const name = (c: Club, a: Action) => { const b = "id" in a ? c.buildings.find((k) => k.id === a.id)?.type ?? c.obstacles.find((k) => k.id === a.id)?.type : ""; return `${a.do} ${"type" in a ? a.type : ""}${b}${"size" in a ? " " + a.size : ""}${"player" in a ? a.player : ""}${"goal" in a ? a.goal : ""}`; };

/** The jobs of 6 to 10 hours on offer now: open to you, whatever they cost; and those you could pay for. */
function overnight(c: Club) {
  const long = (s: number) => s >= 6 * 3600 && s <= 10 * 3600; let all = c.obstacles.filter((o) => long(CLEAR[o.type].secs) && reachable(c, o)), up = c.buildings.filter((b) => { const d = BUILDINGS[b.type]; return b.level > 0 && b.level < d.cost.length && d.needs[b.level] <= stadiumLevel(c) && long(d.secs[b.level]); });
  const n = all.length + up.length; all = all.filter((o) => o.job || c.cash >= CLEAR[o.type].cost); up = up.filter((b) => b.job || canPay(c, priceOf(c, b.type, b.level + 1))); return { offered: n > 0, payable: all.length + up.length > 0 };
}

export function live(k: Kind, seed: number, days = DAYS) {
  let c = newClub(0, seed); const day: number[] = [], reach = [0, 0, ...Array<number>(9).fill(NaN)], acts: number[] = []; let nights = 0, offered = 0, payable = 0, blank = 0, worst = 0, idle = 0, all = 0, deadVisits = 0, visits = 0, gapAt = 0;
  /** Runs on to t, counting builders with nothing to do. */
  const watch = (t: number) => { while (c.t < t) { const b = buildersOf(c), to = Math.max(c.t + 1, Math.min(t, nextTime(c))); idle += b.free * (to - c.t); all += b.total * (to - c.t); c = advance(c, to).club; } };
  const visit = (start: number, mins: number, first: boolean) => {
    visits++; let did = 0, gap = 0; const end = start + mins * MIN;
    let on = { offered: false, payable: false };
    for (let t = start; t < end; t += k.think * 1000) {
      watch(t); if (end - t < 90e3) { const q = overnight(c); on = { offered: on.offered || q.offered, payable: on.payable || q.payable }; } const a = choose(c, t, end - t < 60e3);
      if (!a) { if (first) { gap += k.think; if (gap > 20) blank += k.think; if (gap > worst) { worst = gap; gapAt = t; } } continue; }
      const r = act(c, a, t); if (!r.ok) throw new Error(`${k.name} could not ${name(c, a)}: ${r.why}`); if (LOG && first) console.log((t / MIN).toFixed(1).padStart(5), name(c, a).padEnd(28), `cash ${r.club.cash} talent ${r.club.talent} tickets ${r.club.tickets}`);
      c = r.club; did++; gap = 0; const lv = stadiumLevel(c); if (Number.isNaN(reach[lv])) reach[lv] = t / DAY;
    }
    const lv = stadiumLevel(c); if (Number.isNaN(reach[lv])) reach[lv] = end / DAY; if (lv > 1) { nights++; offered += +on.offered; payable += +on.payable; } if (did < 4) deadVisits++; acts.push(did);
  };
  visit(0, 15, true); const firstCash = c.tally.cash;
  // Day 1 began at 18:00 for everyone.
  const born = 18 * HOUR;
  for (let d = 0; d < days; d++) { for (const h of k.visits) { const at = d * DAY + h * HOUR - born; if (at > 20 * MIN) visit(at, k.mins, false); } day.push(stadiumLevel(advance(c, d * DAY + DAY - born).club)); }
  return { c, offered: offered / nights, payable: payable / nights, day, reach, blank, worst, gapAt: gapAt / MIN, idle: idle / all, deadVisits, visits, firstCash, acts: acts.slice(1).reduce((a, b) => a + b, 0) / (acts.length - 1) };
}

/** Can every price be saved up for with the stores you may have by then? */
export function stuck(): string[] {
  const out: string[] = []; const base = BASE_HOLDS;
  for (let lv = 1; lv <= TOP_STADIUM; lv++) for (const coin of ["cash", "talent"] as const) {
    const [store] = BUILDING_IDS.filter((b) => BUILDINGS[b].store?.coin === coin), d = BUILDINGS[store]; let top = 0; d.needs.forEach((n, i) => { if (n <= lv) top = i + 1; }); const most = base[lv - 1] + d.limit[lv - 1] * d.store!.adds[top - 1];
    if (coin === "cash") for (const l of LANDS) if (l.needs === lv && l.cost > most) out.push(`${l.name} costs ${l.cost}, stadium ${lv} can hold ${most}`);
    for (const b of BUILDING_IDS) BUILDINGS[b].cost.forEach((n, i) => { if (BUILDINGS[b].coin === coin && BUILDINGS[b].needs[i] === lv && n > most) out.push(`${b} level ${i + 1} costs ${n} ${coin}, stadium ${lv} can hold ${most}`); });
  }
  return out;
}

if (process.argv[1]?.endsWith("econ.mts")) {
  const mid = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }, seeds = LOG ? [1] : [1, 2, 3, 4];
  for (const k of KINDS) {
    const r = seeds.map((s) => live(k, s)), when = (lv: number) => { const v = mid(r.map((x) => (Number.isNaN(x.reach[lv]) ? 99 : x.reach[lv]))); return v > 98.9 ? "not yet" : v < 0.02 ? `${(v * 1440).toFixed(1)} min` : `day ${(v + 1).toFixed(1)}`; };
    console.log(`\n${k.name.padEnd(8)} ${k.visits.length} visits a day of ${k.mins} min`);
    console.log(`  stadium at the end of each day  ${r[0].day.map((_, d) => mid(r.map((x) => x.day[d]))).join(" ")}`);
    console.log(`  reached 2: ${when(2)}   3: ${when(3)} ${[4, 5, 6, 7, 8, 9, 10].map((l) => `   ${l}: ${when(l)}`).join("")}`);
    console.log(`  first 15 min: ${mid(r.map((x) => x.blank)).toFixed(0)} s of waiting more than 20 s with nothing to do, longest wait ${Math.max(...r.map((x) => x.worst)).toFixed(0)} s (at ${mid(r.map((x) => x.gapAt)).toFixed(1)} min)`);
    console.log(`  builders idle ${(mid(r.map((x) => x.idle)) * 100).toFixed(0)}% of all time · ${mid(r.map((x) => x.acts)).toFixed(0)} moves a visit · ${mid(r.map((x) => x.deadVisits))} of ${r[0].visits} visits with under 4 moves`);
    console.log(`  leaving a visit from stadium 2 on: a 6 to 10 hour job was on offer ${(mid(r.map((x) => x.offered)) * 100).toFixed(0)}% of the time, and could be paid for ${(mid(r.map((x) => x.payable)) * 100).toFixed(0)}%`);
    const c = r[0].c; console.log(`  after ${DAYS} days: ${standing(c)} buildings, ${buildersOf(c).total} builders, ${c.cash} cash, ${c.talent} talent, ${c.tickets} tickets, ${Object.values(c.players).join("/")} players`);
  }
  const s = stuck(); console.log(s.length ? `\nDEAD ENDS\n${s.join("\n")}` : "\nno price is bigger than the stores can hold"); if (s.length) process.exitCode = 1;
 
}
