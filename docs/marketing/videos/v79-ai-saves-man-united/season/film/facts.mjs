// One short line under a game, only when something happened. Every line is worked out from the report, so none can be wrong.
import { ME } from "./story.mjs";
import { surname } from "./kit.mjs";
export const squad = (S, k) => k === "n" ? "The nobody save" : `${S.by[k].short}'s United`;   // "Claude's United are out of the bottom three"
const weeks = d => d >= 90 ? "three months" : `${{ 8: "one", 21: "three", 42: "six" }[d] || Math.round(d / 7)} week${d < 14 ? "" : "s"}`;
const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export function captions(S, ratings) {
  const R = S.R, K = ["a", "b", "n"], out = []; let lastType = "", best = 0, under = 0;
  for (let i = 0; i < 21; i++) {
    const G = Object.fromEntries(K.map(k => [k, R.shown[k].games[i]])), c = [], add = (v, type, s) => c.push({ v, type, s }), was = k => S.place[k][i] >= 18, is = k => S.place[k][i + 1] >= 18, are = k => k === "n" ? "is" : "are";
    const free = K.filter(k => was(k) && !is(k)), back = K.filter(k => !was(k) && is(k)), first = k => S.place[k].slice(0, i + 1).every(p => p >= 18);
    if (free.length === 3) add(10, "out", "All three saves are out of the bottom three."); else if (free.includes("a") && free.includes("b")) add(10, "out", "Both AIs are out of the bottom three."); else for (const k of free) add(first(k) ? 9.5 : 8, "out", first(k) ? `${squad(S, k)} ${are(k)} out of the bottom three.` : `${squad(S, k)} ${are(k)} out of it again.`);
    if (back.length === 3) add(9.2, "in", "All three saves are back in the bottom three."); else if (back.includes("a") && back.includes("b")) add(9.2, "in", "Both AIs are back in the bottom three."); else for (const k of back) add(8.4, "in", `${squad(S, k)} ${are(k)} back in the bottom three.`);
    for (const k of ["a", "b"]) { const g = G[k], o = S.dots[k], win = o[i] === "w", run = ch => { let n = 0; for (let j = i; j >= 0 && o[j] === ch; j--) n++; return n; };
      if (win && ["Arsenal", "Man City", "Liverpool", "Chelsea"].includes(g.opp) && G.n.us <= G.n.them) add(8.8, "big", `${squad(S, k)} beat ${g.opp}. The nobody save didn't.`);
      if (run("w") >= 3) add(7.6 + run("w") * .2, "run", `That's ${NUM[run("w")] || run("w")} wins in a row for ${squad(S, k)}.`); if (run("l") >= 3) add(7.4 + run("l") * .2, "run", `${NUM[run("l")][0].toUpperCase() + NUM[run("l")].slice(1)} defeats in a row for ${squad(S, k)}.`);
      const last = g.goals.at(-1); if (last && last.us && last.m >= 84 && g.us - g.them <= 1 && g.us >= g.them) add(8.1, "late", g.us > g.them ? `A winner in the ${last.m}${last.m === 81 || last.m === 91 ? "st" : last.m === 82 ? "nd" : last.m === 83 ? "rd" : "th"} minute for ${squad(S, k)}.` : `A late equaliser saves a point for ${squad(S, k)}.`);
      for (const h of g.hurt) if (h.days >= 21 && (ratings[h.name] || 0) >= 82) add(6.6 + h.days / 60, "hurt", `${squad(S, k)} lose ${surname(h.name)} for ${weeks(h.days)}.`); }
    if (G.a.exact && G.b.exact) add(8.6, "exact", "Both AIs guessed that score exactly."); else for (const k of ["a", "b"]) if (G[k].exact) add(6.9 + (G[k].us + G[k].them > 2 ? 1 : 0), "exact", `${S.by[k].short} guessed that score exactly.`);
    const ahead = S.pts.n[i + 1] - Math.max(S.pts.a[i + 1], S.pts.b[i + 1]); if (ahead > 0 && ahead > under) { add(8.9, "nobody", "The save with no manager is doing better than both AIs."); }
    for (const k of ["a", "b"]) { const d = S.gain[k][i + 1]; if (d >= 3 && d > best) add(6.2 + d / 10, "gap", `${squad(S, k)} are ${d} points better off than the nobody save.`); }
    if (S.sameScore[i] && i > 1) add(5.2, "same", "Same score in all three saves.");
    c.sort((p, q) => q.v - p.v); const pick = c.find(q => q.type !== lastType) || c[0]; if (pick) { out.push(pick.s); lastType = pick.type; if (pick.type === "gap") best = Math.max(S.gain.a[i + 1], S.gain.b[i + 1]); if (pick.type === "nobody") under = ahead; } else { out.push(""); lastType = ""; }
  }
  return out;
}
/** Which saves had this very goal: the line on a filmed goal */
export function whose(S, j) {
  const same = k => S.R.shown[k].games[j.game].goals.some(q => q.m === j.m && q.us === j.us), o = j.side === "a" ? "b" : "a", me = S.by[j.side].short;
  if (same(o) && same("n")) return "In all three saves"; if (same(o)) return "In both AIs' saves, not in the nobody save"; if (same("n")) return `In ${me}'s save and the nobody save`; return `Only in ${me}'s save`;
}
