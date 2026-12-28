/**
 * PLAYSTYLES (card M64, Dec 2026): you can feel the difference in one match,
 * and no style is the best one every time. 2,000 matches a style, through the
 * unseen match, your chances settled by "Sim this match"'s odds.
 */
import { measureStyle } from "../../scripts/playstyle-measure.mts";
const problems: string[] = [];
const check = (ok: boolean, what: string) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) problems.push(what); };
const N = 2000;
const run = (us: number, them: number, home?: boolean) => ({
  d: measureStyle("defensive", us, them, home, N, 65, "ST"),
  b: measureStyle("balanced", us, them, home, N, 65, "ST"),
  a: measureStyle("attacking", us, them, home, N, 65, "ST"),
});
const even = run(75, 75), weaker = run(62, 87, false), stronger = run(84, 70, true);
const f = (n: number) => n.toFixed(2);
check(even.a.near - even.b.near > 0.35, `Attack: more chances near goal (${f(even.b.near)} → ${f(even.a.near)}; it was +0.27)`);
check(even.b.near - even.d.near > 0.35, `Defend: fewer near goal (${f(even.b.near)} → ${f(even.d.near)})`);
check(even.a.ga - even.b.ga > 0.17, `Attack lets in more (${f(even.b.ga)} → ${f(even.a.ga)}; it was +0.09)`);
check(even.b.ga - even.d.ga > 0.17, `Defend lets in fewer (${f(even.b.ga)} → ${f(even.d.ga)})`);
check(even.a.gf > even.b.gf && even.d.gf < even.b.gf, `goals for: Defend ${f(even.d.gf)}, Balanced ${f(even.b.gf)}, Attack ${f(even.a.gf)}`);
check(Math.max(even.a.pts, even.b.pts, even.d.pts) - Math.min(even.a.pts, even.b.pts, even.d.pts) < 0.2, `even sides: points within 0.2 (${f(even.d.pts)} / ${f(even.b.pts)} / ${f(even.a.pts)})`);
check(weaker.d.pts > weaker.a.pts + 0.05, `a much weaker side does best on Defend (${f(weaker.d.pts)} v ${f(weaker.a.pts)})`);
check(stronger.d.pts <= stronger.b.pts + 0.03, `a stronger side gains nothing from Defend (${f(stronger.d.pts)} v ${f(stronger.b.pts)})`);
check(even.a.yours > even.b.yours && even.a.pts < even.b.pts + 0.03, "Attack gets you more goals but not more points");
if (problems.length) { console.log(`${problems.length} problem(s)`); process.exit(1); }
console.log("playstyles: all good");
