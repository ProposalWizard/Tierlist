import { forceChancesMode } from "../../lib/star/newChances";
import { makeChance } from "../../lib/star/chanceMaker";
import { newSelectionMemory } from "../../lib/star/scenarioSelect";
import { EVEN_KIND_MIX, EVEN_KINDS, REAL_MIX, newKindBag, nextEvenKind, realMixRound } from "../../lib/star/kindMix";
import { kindsForZone, newMatch, advanceUntilInvolved, resolveScenario } from "../../lib/star/hiddenMatch";
import type { ScenarioKind } from "../../lib/star/canvasEngine";

/**
 * AN EVEN MIX OF HIGHLIGHTS (lib/star/kindMix.ts). Harry, 3 Oct 2026: "too
 * many cutbacks … evenly distribute highlights for now."
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
function mulberry32(a: number) {
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

check(EVEN_KIND_MIX, "the even mix is on");
// B10 (20 Oct 2026) put headers and volleys back in the bag; Mikey, 30 Nov
// 2026, took them out again (lib/star/switchedOffKinds.ts).
check(!EVEN_KINDS.includes("volley") && !EVEN_KINDS.includes("header"), "headers and volleys are out of the even mix");
check(EVEN_KINDS.length === 8, "a round of the even mix is 8 kinds (10 less header and volley)");

// The bag: each kind once per round, never twice in a row.
const bag = newKindBag(), rng = mulberry32(7);
let prev: ScenarioKind | undefined;
for (let round = 0; round < 500; round++) {
  const seen = new Set<ScenarioKind>();
  for (let i = 0; i < EVEN_KINDS.length; i++) {
    const k = nextEvenKind(bag, rng);
    check(k !== prev, `round ${round}: ${k} twice in a row`);
    seen.add(k); prev = k;
  }
  check(seen.size === EVEN_KINDS.length, `round ${round}: not every kind once`);
}

// Through the real chance maker, with requests that used to favour cutbacks.
// The even mix deals requests on the Chances: Old path; New chances (live by
// default since Full highlights rebuild went On, 22 Oct 2026) deal from the
// match's own request instead (chanceMaker newRequestKind, chanceJudge.mts).
forceChancesMode("old");
const counts: Record<string, number> = {};
const sel = newSelectionMemory();
const r2 = mulberry32(11);
const N = 1600;
for (let i = 0; i < N; i++) {
  const zone = i % 2 ? "box" : "attacking";
  const request = { zone, kinds: kindsForZone(zone as "box", "left"), reason: "test", lane: "left" as const };
  const made = makeChance({ source: { from: "request", request, position: "RW" }, rng: r2, selection: sel });
  counts[made.sc.kind] = (counts[made.sc.kind] ?? 0) + 1;
}
const share = N / EVEN_KINDS.length;
for (const k of EVEN_KINDS) check(Math.abs((counts[k] ?? 0) - share) <= 1, `${k}: ${counts[k] ?? 0} of ${N}, wanted ${share}`);

forceChancesMode(null);

// A set piece is still a set piece.
const corner = makeChance({
  source: { from: "request", request: { zone: "box", kinds: ["corner"], reason: "corner", pattern: "set_piece" }, position: "ST" },
  rng: mulberry32(3), selection: newSelectionMemory(),
});
check(corner.sc.kind === "corner", "a corner request still gives a corner");

// ── The real mix (free Wyscout central forwards, REAL_MIX); live through roleMix.ts, tests/star/roleMix.mts ──
{
  const round = realMixRound();
  // 17, and one more each for the header and the volley when they are switched on.
  const len = 17 + EVEN_KINDS.filter((k) => k === "header" || k === "volley").length;
  check(round.length === len, `a real-mix round is ${len} deals (${round.length})`);
  const bag = newKindBag(), dealt: Record<string, number> = {};
  const rr = mulberry32(11);
  for (let i = 0; i < len * 40; i++) { const k = nextEvenKind(bag, rr, true); dealt[k] = (dealt[k] ?? 0) + 1; }
  for (const k of EVEN_KINDS) check((dealt[k] ?? 0) === (REAL_MIX[k] ?? 1) * 40, `real mix: ${k} ${dealt[k] ?? 0}, wanted ${(REAL_MIX[k] ?? 1) * 40}`);
  const deep = (dealt.midfield_pass ?? 0) + (dealt.buildup ?? 0) + (dealt.through_ball ?? 0);
  check(deep / (len * 40) > 0.45, "about half the real mix is deep");
  check(dealt.one_on_one! * 8 < len * 40, "fewer one-on-ones than the even mix's one in 8");
}

// Deep touches: about 9 highlights a striker, and none of it without the switch.
{
  const count = (deep: boolean) => {
    let n = 0;
    for (let m = 0; m < 200; m++) {
      const r = mulberry32(1 + m * 7919), st = newMatch(r);
      const inp = { teamStrength: 70, oppStrength: 70, playerSkill: 65, pace: 60, position: "ST", deepTouches: deep };
      for (let g = 0; g < 400; g++) {
        const s = advanceUntilInvolved(st, inp, r, 90); if (!s.request) break;
        n++; resolveScenario(st, r() < 0.4 ? "delivered" : "saved"); if (st.minute >= 90) break;
      }
    }
    return n / 200;
  };
  const before = count(false), after = count(true);
  check(before > 5 && before < 7.5, `old: about 6 highlights a match (${before.toFixed(2)})`);
  check(after > 8 && after < 10.5, `new: about 9 highlights a match (${after.toFixed(2)})`);
}

if (problems.length) { console.error(problems.slice(0, 20).join("\n")); process.exit(1); }
console.log("kindMix: " + EVEN_KINDS.map((k) => `${k} ${counts[k]}`).join(", "));
