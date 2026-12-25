/**
 * MONEY ACROSS A WHOLE CAREER (docs/money-balance-oct2026.md).
 *
 * 1. No wage passes PREMIER_WAGE_CAP. Until 11 Oct 2026 a renewal compounded off the wage you already had: a star at
 *    Liverpool reached ★271k a week by season 20, 2.7x the cap, and saveGuard.ts treats the cap as the limit of a legal
 *    save. Since 25 Dec 2026 a renewal is what your club pays a man as good as you (lib/star/renewal.ts, its own test
 *    is renewal.mts), so it stops at the club's own top.
 * 2. The 20-season simulator (scripts/money-sim/sim.mts) runs end to end on
 *    the real career code, is deterministic, and keeps every wage under the
 *    cap.
 */
import { PREMIER_WAGE_CAP } from "../../lib/star/economy";
import { SHAPES, runCareer } from "../../scripts/money-sim/sim.mts";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// ── The simulator ────────────────────────────────────────────────────────
const star = SHAPES.find(s => s.id === "star")!;
const average = SHAPES.find(s => s.id === "average")!;

const starRows = runCareer(star);
check(starRows.length === 20, `the star career plays 20 seasons (got ${starRows.length})`);
for (const r of starRows) {
  check(r.wage <= PREMIER_WAGE_CAP, `season ${r.season}: the star's wage is under the cap (★${r.wage})`);
  check(Number.isFinite(r.bank) && r.bank >= 0, `season ${r.season}: the bank is a real, non-negative number (★${r.bank})`);
}
check(starRows[19].division === "premier", "the star ends in the Premier League");

// A good player who stays at a mid-table club is paid like its best man, not like Liverpool's (the old way: ★27k at Brentford).
const good = SHAPES.find(s => s.id === "good")!;
const goodNow = runCareer(good), goodOld = runCareer(good, { oldRenewals: true });
check(goodNow[19].wage < goodOld[19].wage, `at the same club for 12 seasons, the new talks stop sooner (★${goodNow[19].wage}, was ★${goodOld[19].wage})`);

const a1 = runCareer(average, { seasons: 8 });
const a2 = runCareer(average, { seasons: 8 });
check(JSON.stringify(a1) === JSON.stringify(a2), "the simulator is deterministic: two runs, same numbers");
check(a1[0].division === "national_league" && a1[0].wage <= 50,
  `the average career starts in the National League on NSS money (★${a1[0].wage} a week)`);

if (problems.length) {
  console.log("FAIL");
  for (const p of problems) console.log(`  ✗ ${p}`);
  process.exit(1);
}
console.log("PASS — every wage stays under the cap; the 20-season money simulator runs, deterministic");
