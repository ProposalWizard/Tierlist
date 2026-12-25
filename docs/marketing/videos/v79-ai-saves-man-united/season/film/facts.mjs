// One short line under a game or a card, only when something happened. Every line is worked out from the report, so none can be wrong.
import { ME } from "./story.mjs";
import { surname } from "./kit.mjs";
export const squad = (S, k) => k === "n" ? "The nobody save" : `${S.by[k].short}'s United`;   // "Claude's United are out of the bottom three"
const weeks = d => d >= 90 ? "three months" : `${{ 8: "one", 21: "three", 42: "six" }[d] || Math.round(d / 7)} week${d < 14 ? "" : "s"}`;
const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export function captions(S, ratings) {
  const R = S.R, K = ["a", "b", "n"], out = []; let lastType = "", best = 0, under = 0;
  for (let i = 0; i < 21; i++) {
    const G = Object.fromEntries(K.map(k => [k, R.shown[k].games[i]])), c = [], add = (v, type, s, card) => c.push({ v, type, s, card: card || s }), g0 = G.n, line = g => `${g0.home ? ME : g0.opp} ${g0.home ? `${g.us}-${g.them}` : `${g.them}-${g.us}`} ${g0.home ? g0.opp : ME}`, was = k => S.place[k][i] >= 18, is = k => S.place[k][i + 1] >= 18, are = k => k === "n" ? "is" : "are";
    const free = K.filter(k => was(k) && !is(k)), back = K.filter(k => !was(k) && is(k)), first = k => S.place[k].slice(0, i + 1).every(p => p >= 18);
    if (free.length === 3) add(10, "out", "All three saves are out of the bottom three."); else if (free.includes("a") && free.includes("b")) add(10, "out", "Both AIs are out of the bottom three."); else for (const k of free) add(first(k) ? 9.5 : 8, "out", first(k) ? `${squad(S, k)} ${are(k)} out of the bottom three.` : `${squad(S, k)} ${are(k)} out of it again.`);
    if (back.length === 3) add(9.2, "in", "All three saves are back in the bottom three."); else if (back.includes("a") && back.includes("b")) add(9.2, "in", "Both AIs are back in the bottom three."); else for (const k of back) add(8.4, "in", `${squad(S, k)} ${are(k)} back in the bottom three.`);
    for (const k of ["a", "b"]) { const g = G[k], o = S.dots[k], win = o[i] === "w", run = ch => { let n = 0; for (let j = i; j >= 0 && o[j] === ch; j--) n++; return n; };
      if (win && ["Arsenal", "Man City", "Liverpool", "Chelsea"].includes(g.opp) && G.n.us <= G.n.them) add(8.8, "big", `${squad(S, k)} beat ${g.opp}. The nobody save didn't.`);
      if (run("w") >= 3) add(7.6 + run("w") * .2, "run", `That's ${NUM[run("w")] || run("w")} wins in a row for ${squad(S, k)}.`); if (run("l") >= 3) add(7.4 + run("l") * .2, "run", `${NUM[run("l")][0].toUpperCase() + NUM[run("l")].slice(1)} defeats in a row for ${squad(S, k)}.`);
      const last = g.goals.at(-1); if (last && last.us && last.m >= 84 && g.us - g.them <= 1 && g.us >= g.them) add(8.1, "late", g.us > g.them ? `A winner in the ${last.m}${last.m === 81 || last.m === 91 ? "st" : last.m === 82 ? "nd" : last.m === 83 ? "rd" : "th"} minute for ${squad(S, k)}.` : `A late equaliser saves a point for ${squad(S, k)}.`, `${squad(S, k)} ${g.us > g.them ? "beat" : "draw with"} ${g.opp} in the ${last.m}${last.m === 91 ? "st" : last.m % 10 === 1 && last.m !== 11 ? "st" : last.m % 10 === 2 ? "nd" : last.m % 10 === 3 ? "rd" : "th"} minute.`);
      for (const h of g.hurt) if (h.days >= 21 && (ratings[h.name] || 0) >= 82) add(6.6 + h.days / 60, "hurt", `${squad(S, k)} lose ${surname(h.name)} for ${weeks(h.days)}.`); }
    if (G.a.exact && G.b.exact) add(8.6, "exact", "Both AIs guessed that score exactly.", `Both AIs guessed ${line(G.a)} exactly.`); else for (const k of ["a", "b"]) if (G[k].exact) add(6.9 + (G[k].us + G[k].them > 2 ? 1 : 0), "exact", `${S.by[k].short} guessed that score exactly.`, `${S.by[k].short} guessed ${line(G[k])} exactly.`);
    const ahead = S.pts.n[i + 1] - Math.max(S.pts.a[i + 1], S.pts.b[i + 1]); if (ahead > 0 && ahead > under) { add(8.9, "nobody", "The save with no manager is doing better than both AIs."); }
    for (const k of ["a", "b"]) { const d = S.gain[k][i + 1]; if (d >= 3 && d > best) add(6.2 + d / 10, "gap", `${squad(S, k)} are ${d} points better off than the nobody save.`); }
    // what the split was, when nothing bigger happened in it
    if (S.split[i]) { const r = Object.fromEntries(K.map(k => [k, G[k].us > G[k].them ? 3 : G[k].us === G[k].them ? 1 : 0])), did = { 3: "win", 1: "draw", 0: "lose" }, does = { 3: "wins", 1: "draws", 0: "loses" }, A = S.by.a.short, B = S.by.b.short;
      if (r.a === r.b) add(7, "split", r.a > r.n ? `Both AIs ${did[r.a]} it. The nobody save ${does[r.n]}.`.replace("draw it", "draw") : `The nobody save ${does[r.n]}. Both AIs ${did[r.a]}.`); else { const hi = r.a > r.b ? "a" : "b", lo = hi === "a" ? "b" : "a"; add(7.2, "split", r.n === r[lo] ? `Only ${S.by[hi].short} gets ${r[hi] === 3 ? "the win" : "a point"}.` : r.n === r[hi] ? `${S.by[lo].short} ${does[r[lo]]}. The other two ${did[r[hi]]}.` : `${S.by[hi].short} ${does[r[hi]]}, ${S.by[lo].short} ${does[r[lo]]}, the nobody save ${does[r.n]}.`); } }
    c.sort((p, q) => q.v - p.v); const pick = c.find(q => q.type !== lastType) || c[0]; if (pick) { out.push(pick); lastType = pick.type; if (pick.type === "gap") best = Math.max(S.gain.a[i + 1], S.gain.b[i + 1]); if (pick.type === "nobody") under = ahead; } else { out.push(null); lastType = ""; }
  }
  return out;
}
/** The one line on a card of games that ended the same: something that happened in one of them, or the points they brought */
export function cardLine(S, games, turn) {
  const big = games.map(i => S.caps[i]).filter(c => c && c.v >= 7.4).sort((p, q) => q.v - p.v)[0]; if (big) return games.length > 1 ? big.card : big.s; const n = games.length, got = k => S.pts[k][games.at(-1) + 1] - S.pts[k][games[0]], p = got("n"); if (got("a") !== p || got("b") !== p) return `Points from ${n === 1 ? "this game" : `these ${n}`}: ${S.by.a.short} ${got("a")}, ${S.by.b.short} ${got("b")}, nobody ${p}.`; const P = p === 0 ? "no points" : p === 1 ? "1 point" : `${p} points`; if (n === 1) return "";
  return [`${P[0].toUpperCase() + P.slice(1)} from ${n} games, whoever is in charge.`, `${n} more games, ${P}. Still no difference.`, `The next ${n} bring ${P} in every save.`, `${P[0].toUpperCase() + P.slice(1)} from these ${n}, in all three saves.`][turn % 4];
}
/** Which saves had this goal (the same minute, the same end of the pitch; the scorer can be another man) */
export const inSaves = (S, j) => ["a", "b", "n"].filter(k => k === j.side || S.R.shown[k].games[j.game].goals.some(q => q.m === j.m && q.us === j.us));
/** The line on a filmed goal, in parts: [{ keys: the saves it is about, words }]. The same chance can fall to another man in another save (an AI's own signing takes it): then the line names him, because the name in the box is only right for one save */
export function whose(S, j) {
  const man = k => S.R.shown[k].games[j.game].goals.find(q => q.m === j.m && q.us === j.us).who, other = new Map(); if (j.us) for (const k of inSaves(S, j)) if (k !== j.side && man(k) !== j.who) other.set(man(k), [...(other.get(man(k)) || []), k]);
  if (other.size) return [...other].map(([w, keys]) => ({ keys, words: `${surname(w)} scores it` })); return [{ keys: inSaves(S, j), words: allOf(S, j) }];
}
function allOf(S, j) {
  const l = inSaves(S, j).join(""), A = S.by.a.short, B = S.by.b.short; return l === "abn" ? "A goal in all three saves" : l === "ab" ? "A goal in both AIs' saves" : l === "an" ? `${A}'s save and the nobody save` : l === "bn" ? `${B}'s save and the nobody save` : l === "n" ? "Only in the nobody save" : `Only in ${l === "a" ? A : B}'s save`;
}
