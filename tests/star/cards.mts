/**
 * YELLOW AND RED CARDS (card M10): real rates, a side with ten is weaker, the
 * man sent off never scores again, and nothing happens without match flow.
 *   N=6000 npx tsx tests/star/cards.mts
 */
import { newMatch, stepInvolved, resolveScenario } from "../../lib/star/hiddenMatch";
import { matchInputsFor, simpleMatchSpec } from "../../lib/star/matchInputs";
import { manInSlot, menDown, stillOn, type Booking, type CardSide } from "../../lib/star/cards";
import { mulberry32 } from "../../lib/star/season";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) problems.push(what); };
const N = Number(process.env.N ?? 4000);
const run = (inputs: ReturnType<typeof matchInputsFor>, n: number, start?: Booking[]) => {
  const r = { yellow: 0, second: 0, red: 0, off: 0, us: 0, them: 0, yours: 0, side: { user: 0, opponent: 0 } as Record<CardSide, number>, same: 0, late: 0, ball: 0 };
  for (let m = 0; m < n; m++) {
    const rng = mulberry32(m * 7919 + 3), st = newMatch(rng);
    if (start) st.bookings = start;
    const lines = new Set<string>(); let off = false;
    while (st.minute < 93) {
      const { events, request } = stepInvolved(st, inputs, rng, 93);
      if (st.possession === "user") r.ball++;
      for (const e of events) if (e.card) {
        r[e.card.kind]++; r.side[e.card.side]++;
        if (e.card.kind !== "yellow") off = true;
        if (e.card.minute > 45) r.late++;
        if (lines.has(e.text)) r.same++; lines.add(e.text);
        if (/\{man\}|\{men\}/.test(e.text) || !e.text.includes("{club}") || e.text.includes("—")) problems.push(`bad line: ${e.text}`);
      }
      if (request) { r.yours++; resolveScenario(st, rng() < 0.12 ? "goal" : "saved"); }
    }
    if (off) r.off++;
    r.us += st.userScore; r.them += st.oppScore;
  }
  return r;
};
const even = matchInputsFor(simpleMatchSpec({ teamStrength: 75, oppStrength: 75, skill: 65, position: "ST" }));
const a = run(even, N);
const y = a.yellow / N, reds = a.off / N;
check(Math.abs(y - 3.8) < 0.35, `${y.toFixed(2)} yellows a match (real 3.8)`);
check(reds > 0.13 && reds < 0.21, `a sending off in 1 match of ${(1 / reds).toFixed(1)} (real 1 in 6); ${(a.second / N).toFixed(3)} second yellows, ${(a.red / N).toFixed(3)} straight reds`);
check(a.late / (a.yellow + a.second + a.red) > 0.58, `${(100 * a.late / (a.yellow + a.second + a.red)).toFixed(0)}% after half time`);
check(Math.abs(a.side.user / (a.side.user + a.side.opponent) - 0.5) < 0.05, `yours ${(100 * a.side.user / (a.side.user + a.side.opponent)).toFixed(0)}% of them between even sides`);
check(a.same / N < 0.005, `a card line comes twice in ${a.same} matches of ${N} (ten bookings or more)`);
// ── what ten men costs, from the first minute ──
const theirRed: Booking[] = [{ side: "opponent", kind: "red", slot: 4, minute: 0 }], ourRed: Booking[] = [{ side: "user", kind: "red", slot: 4, minute: 0 }];
const up = run(even, N, theirRed), dn = run(even, N, ourRed);
const g = (n: number) => (n / N).toFixed(2);
console.log(`   goals a match, eleven v eleven ${g(a.us)}-${g(a.them)} · they have ten ${g(up.us)}-${g(up.them)} · you have ten ${g(dn.us)}-${g(dn.them)} · your chances ${g(a.yours)} / ${g(up.yours)} / ${g(dn.yours)}`);
check(up.us / a.us > 1.2 && up.us / a.us < 1.75 && up.them / a.them < 0.85, "against ten: more goals, fewer against");
check(dn.them / a.them > 1.2 && dn.them / a.them < 1.75 && dn.us / a.us < 0.85, "with ten: the other way round");
check(up.yours > a.yours * 1.05 && dn.yours < a.yours * 0.95, "and more, or fewer, chances for you");
// ── switched off with the old match ──
check(run({ ...even, matchFlow: false }, 200).yellow === 0, "no cards without match flow");
check(run({ ...even, farewell: true } as never, 100).yellow === 0, "no cards in your farewell match");
// ── men and slots ──
const xi = ["GK", "ST", "LW", "CB", "CB", "LB", "RB", "CDM", "CM", "RW", "CAM"].map((position, i) => ({ id: `${i}`, position }));
check(manInSlot(xi, 0)?.position === "CB" && manInSlot(xi, 4)?.position === "CDM" && manInSlot(xi, 9)?.position === "ST", "slots run back to front");
const b: Booking[] = [{ side: "user", kind: "yellow", slot: 9, minute: 10 }, { side: "user", kind: "second", slot: 9, minute: 50 }];
check(stillOn(xi, b, "user", 50).length === 11 && stillOn(xi, b, "user", 51).every((p) => p.position !== "ST") && stillOn(xi, b, "opponent").length === 11, "gone from the minute after, his side only");
check(menDown(b).user === 1 && menDown(b).opponent === 0, "one man down");
if (problems.length) { console.log(`${problems.length} problem(s)`); process.exit(1); }
console.log("cards: all good");
