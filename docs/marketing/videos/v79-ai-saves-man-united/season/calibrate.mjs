// Sets every club's attack and defence number, so that "United exactly as they are" ends the way the real forecast says.
//   node calibrate.mjs [seasons=20000]     -> calibration.json (frozen) + the check table on screen
// 1. Start: half the FC 27 rating of the club's usual eleven, half what the club has really done in its 16 games.
// 2. Move each club up or down (attack and defence together) until its AVERAGE final points match Opta's published forecast.
// 3. United alone are set on Opta's relegation chance, 41.3%. The other five relegation chances are never fitted: they are the check.
// Development seasons only (9,000,001 and up). Seasons 1 to 10,000, the ones that count, are never run here.
import fs from "fs"; import path from "path";
import { T, L, U, TEAMS, TI, ME, MEI, GAMES, here, numbers, PLAYERS, playSeason, makeDice, CAL as OLD } from "./engine.mjs";
import * as E from "./engine.mjs";
import { NOBODY } from "./plan.mjs";
export const OPTA = {   // printed by Sports Illustrated from Opta's supercomputer: 20 Dec (bottom six), 6 Dec after matchday 14 (the rest). Newcastle, Hull and Everton were not printed.
  points20Dec: { Fulham: 38.84, Coventry: 39.03, "Man United": 38.25, Sunderland: 37.84, "Crystal Palace": 35.94, Ipswich: 34.68 },
  down20Dec: { Fulham: 36.56, Coventry: 39.26, "Man United": 41.30, Sunderland: 43.79, "Crystal Palace": 57.32, Ipswich: 65.51 },
  points6Dec: { Arsenal: 78.45, "Man City": 68.59, Liverpool: 64.72, Brighton: 62.96, Brentford: 57.08, Bournemouth: 57.11, Leeds: 56.58, Chelsea: 56.03, "Aston Villa": 52.44, Spurs: 52.24, Forest: 45.16 },
};
const S = TEAMS.map(t => L.clubs[t].squadRating), M = S.reduce((a, b) => a + b) / 20, { baseXg: B, slope: K, home: H } = T.score;
// ---- "what they have really done": the attack and defence numbers that best explain the 160 real results in the game's own score model
export function fitResults(ridge = 0.02) {
  const n = 40, X = Array.from({ length: n }, () => new Float64Array(n)), y = new Float64Array(n);
  const row = (a, d, target) => { for (const [i, si] of [[a, 1], [20 + d, -1]]) { y[i] += si * target; for (const [j, sj] of [[a, 1], [20 + d, -1]]) X[i][j] += si * sj; } };
  for (const [h, a, x, z] of L.played) { row(TI[h], TI[a], (x - B) / K - H); row(TI[a], TI[h], (z - B) / K + H); }   // attack - defence = (goals - 1.5)/0.065 -/+ 3
  for (let i = 0; i < n; i++) { X[i][i] += ridge * 16; y[i] += ridge * 16 * M; }
  for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(X[r][i]) > Math.abs(X[p][i])) p = r; [X[i], X[p]] = [X[p], X[i]]; [y[i], y[p]] = [y[p], y[i]];
    for (let r = 0; r < n; r++) if (r !== i) { const f = X[r][i] / X[i][i]; if (f) { for (let c = i; c < n; c++) X[r][c] -= f * X[i][c]; y[r] -= f * y[i]; } } }
  const v = [...y].map((q, i) => q / X[i][i]); return { att: v.slice(0, 20), def: v.slice(20) };
}
// a 6 December forecast covers 24 games: keep its points a game and play them from today's table
const after14 = TEAMS.map(t => L.played.reduce((s, [h, a, x, y, r]) => s + (r > 14 ? 0 : h === t ? (x > y ? 3 : x === y ? 1 : 0) : a === t ? (y > x ? 3 : x === y ? 1 : 0) : 0), 0));
export const TARGET = TEAMS.map((t, i) => OPTA.points20Dec[t] ?? (OPTA.points6Dec[t] ? +(L.table[t].pts + 22 * (OPTA.points6Dec[t] - after14[i]) / 24).toFixed(2) : null));
export function build(shift, R = fitResults()) {
  const att = S.map((s, i) => (s + R.att[i]) / 2 + shift[i]), def = S.map((s, i) => (s + R.def[i]) / 2 + shift[i]);
  const [att0, def0] = numbers(NOBODY.formation, s => PLAYERS[NOBODY.eleven[s]].ovr);
  const games = GAMES.map(g => { const o = TI[g.opp], gap = (att[o] + def[o]) / 2 - (att[MEI] + def[MEI]) / 2 + (g.home ? -H : H); return { n: g.n, gap: +gap.toFixed(2), cls: gap > T.classGap ? "stronger" : gap < -T.classGap ? "weaker" : "level" }; });
  const r = v => +v.toFixed(3); return { shift: shift.map(r), att: att.map(r), def: def.map(r), me: { att: r(att[MEI]), def: r(def[MEI]), att0: r(att0), def0: r(def0) }, games };
}
export function run(cal, n, plan = NOBODY, from = 9000001) {
  Object.assign(E.CAL, cal); const down = new Float64Array(20), P = new Float64Array(20), champ = [], line17 = [], line18 = [], last = []; let g = 0, won = 0; const places = new Float64Array(21);
  for (let i = 0; i < n; i++) { const r = playSeason(makeDice(from + i), plan, { table: true }), f = r.final; f.forEach(([t, p, , gf], k) => { P[t] += p; g += gf; if (k >= 17) down[t]++; }); champ.push(f[0][1]); line17.push(f[16][1]); line18.push(f[17][1]); last.push(f[19][1]); places[r.place]++; won += r.won; }
  const mean = a => a.reduce((x, y) => x + y) / a.length; return { n, down: TEAMS.map((_, i) => 100 * down[i] / n), points: TEAMS.map((_, i) => P[i] / n), champ: mean(champ), line17: mean(line17), line18: mean(line18), last: mean(last), goals: g / n / 380, won: won / n, places };
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(here, "calibrate.mjs")) {
  const N = +(process.argv[2] || 20000), R = fitResults(), shift = TEAMS.map(() => 0), quick = Math.min(N, 3000);
  for (let k = 0; k < 7; k++) { const n = k < 5 ? quick : N, r = run(build(shift, R), n), known = TEAMS.map((_, i) => i).filter(i => TARGET[i] != null && i !== MEI);
    let worst = 0; for (const i of known) { const e = TARGET[i] - r.points[i]; worst = Math.max(worst, Math.abs(e)); shift[i] += e / 1.95; }
    const e = r.down[MEI] - OPTA.down20Dec[ME]; shift[MEI] += e / 9; console.log(`round ${k + 1} (${n} seasons): worst club is ${worst.toFixed(2)} points from its forecast · United go down ${r.down[MEI].toFixed(1)}%`); }
  const cal = build(shift, R), r = run(cal, N, NOBODY, 9500001);   // the final check uses fresh dev seasons
  fs.writeFileSync(path.join(here, "calibration.json"), JSON.stringify(cal).replace(/("shift":|"att":|"def":|"me":|"games":)/g, "\n$1") + "\n");
  console.log(`\nCHECK on ${N} fresh seasons: United go down ${r.down[MEI].toFixed(1)}% (Opta 41.3%), points ${r.points[MEI].toFixed(1)} (Opta 38.25)`);
  console.log("club            squad  shift  attack defence | points  target | down%  Opta down%");
  for (const i of TEAMS.map((_, i) => i).sort((a, b) => r.points[b] - r.points[a])) { const t = TEAMS[i]; console.log(`${t.padEnd(15)} ${S[i].toFixed(1)}  ${shift[i].toFixed(1).padStart(5)}   ${cal.att[i].toFixed(1)}   ${cal.def[i].toFixed(1)}  |  ${r.points[i].toFixed(1).padStart(5)}  ${(TARGET[i]?.toFixed(1) ?? "-").padStart(5)}  | ${r.down[i].toFixed(1).padStart(5)}  ${OPTA.down20Dec[t] ?? ""}`); }
  console.log(`champions ${r.champ.toFixed(1)} · 17th ${r.line17.toFixed(1)} · 18th ${r.line18.toFixed(1)} · bottom ${r.last.toFixed(1)} · goals a game (all 38 rounds) ${r.goals.toFixed(2)}`);
  console.log("games:", cal.games.map((g, i) => `${g.n}${GAMES[i].home ? "H" : "A"} ${GAMES[i].opp} ${g.gap} ${g.cls}`).join(" | "));
}
