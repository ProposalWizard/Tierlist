// Turns report.json into what the film needs: places, points, dots, right results, which games split the saves. No numbers are made up here.
export const ME = "Man United";
const pts = (a, b) => a > b ? 3 : a === b ? 1 : 0;
export function story(R, after = {}) {
  const S = { R, test: R.test, after, sides: R.sides, by: Object.fromEntries(R.sides.map(s => [s.key, s])), ti: Object.fromEntries(R.teams.map((t, i) => [t, i])) }; S.me = S.ti[ME];
  for (const s of S.sides) s.short = s.name === "CLAUDE" ? "Claude" : s.name === "CHATGPT" ? "ChatGPT" : s.name === "NOBODY" ? "Nobody" : s.name.replace("TEST PLAN", "Test plan");
  S.place = {}; S.pts = {}; S.dots = {}; S.right = {}; S.exact = {}; S.gain = {}; S.table = {};
  const t0 = R.start.map(r => [S.ti[r.team], r.pts, r.gf - r.ga, r.gf]);
  for (const s of S.sides) { const g = R.shown[s.key].games; S.place[s.key] = [20, ...g.map(q => q.place)]; S.pts[s.key] = [11, ...g.map(q => q.pts)]; S.dots[s.key] = g.map(q => q.us > q.them ? "w" : q.us === q.them ? "d" : "l"); S.table[s.key] = [t0, ...g.map(q => q.table)]; let r = 0, e = 0; S.right[s.key] = [0, ...g.map(q => r += q.right ? 1 : 0)]; S.exact[s.key] = [0, ...g.map(q => e += q.exact ? 1 : 0)]; }
  S.gap = Object.fromEntries(S.sides.map(s => [s.key, S.table[s.key].map(rows => gapOf(S, rows))]));
  for (const k of ["a", "b"]) S.gain[k] = S.pts[k].map((v, i) => v - S.pts.n[i]);
  // a game "splits" the saves when the points are not the same for all three
  S.split = R.games.map((_, i) => { const p = S.sides.map(s => { const g = R.shown[s.key].games[i]; return pts(g.us, g.them); }); return new Set(p).size > 1; });
  S.sameScore = R.games.map((_, i) => new Set(S.sides.map(s => { const g = R.shown[s.key].games[i]; return g.us + "-" + g.them; })).size === 1);
  const xa = new Set(Object.values(S.by.a.plan.eleven)), xb = Object.values(S.by.b.plan.eleven); S.agree = xb.filter(n => xa.has(n)); S.onlyA = [...xa].filter(n => !xb.includes(n)); S.onlyB = xb.filter(n => !xa.has(n));
  const usual = new Set(Object.values(S.by.n.plan.eleven)); S.changes = { a: Object.values(S.by.a.plan.eleven).filter(n => !usual.has(n)), b: xb.filter(n => !usual.has(n)) };
  // the season: who finished higher. The verdict: who stayed up more often in 10,000
  const v = k => R.shown[k].place * 1000 - R.shown[k].points; S.seasonOrder = ["a", "b"].sort((x, y) => v(y) - v(x) || R.shown[x].gd - R.shown[y].gd);   // lower first
  S.level = R.shown.a.place === R.shown.b.place && R.shown.a.points === R.shown.b.points && R.shown.a.gd === R.shown.b.gd;
  S.winner = R.verdict.winner; S.loser = S.winner ? (S.winner === "a" ? "b" : "a") : null; return S;
}
/** Points from safety: clear of 18th when safe, behind 17th when not. Half a point is added so that "level on points" still shows which side of the line it is */
export const gapOf = (S, rows) => { const n = rows.findIndex(r => r[0] === S.me); return n <= 16 ? .5 + rows[n][1] - rows[17][1] : -.5 - (rows[16][1] - rows[n][1]); };
/** The live table on the last day in one save, after minute m */
export function lastDay(S, key, m) {
  const R = S.R, prev = S.table[key][21], P = Object.fromEntries(prev.map(r => [r[0], r.slice(1)])), g = R.shown[key].games[21], add = (i, a, b) => { P[i][0] += pts(a, b); P[i][1] += a - b; P[i][2] += a; }; const L = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.slice()])); for (const k in L) P[k] = L[k];
  for (const o of R.rounds[21].others) { let h = 0, a = 0; for (const q of o.goals) if (Math.abs(q) <= m) q > 0 ? h++ : a++; add(S.ti[o.home], h, a); add(S.ti[o.away], a, h); }
  let us = 0, them = 0; for (const q of g.goals) if (q.m <= m) q.us ? us++ : them++; add(S.me, us, them); add(S.ti[g.opp], them, us);
  const rows = Object.entries(P).map(([k, v]) => [+k, ...v]).sort((x, y) => y[1] - x[1] || y[2] - x[2] || y[3] - x[3] || x[0] - y[0]); return { rows, us, them, place: rows.findIndex(r => r[0] === S.me) + 1 };
}
