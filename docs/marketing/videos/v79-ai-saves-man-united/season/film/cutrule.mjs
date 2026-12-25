// How the film spends its time. The rule in words is cut-rule.txt (written before either plan was played); this is the same rule as code.
export const FULL_MAX = 7, ON_CARD = 4, GOALS_MAX = 20;
const KEYS = ["a", "b", "n"], pts = g => g.us > g.them ? 3 : g.us === g.them ? 1 : 0;
/** -> { full: Set of games shown in full, parts: [{ game } or { card: [games] }] for games 1 to 21 }. Games are counted from 0 */
export function cutRule(R) {
  const N = R.games.length, p = R.games.map((_, i) => KEYS.map(k => pts(R.shown[k].games[i]))), splits = p.map(v => new Set(v).size > 1), far = i => Math.max(...p[i]) - Math.min(...p[i]), ais = i => p[i][0] === p[i][1] ? 0 : 1;
  const middle = R.games.map((_, i) => i).filter(i => i > 0 && i < N - 1 && splits[i]).sort((a, b) => far(b) - far(a) || ais(b) - ais(a) || b - a), full = new Set([0, ...middle.slice(0, FULL_MAX), N - 1]), parts = []; let run = [];
  const flush = () => { if (!run.length) return; const cards = Math.ceil(run.length / ON_CARD); let at = 0; for (let c = 0; c < cards; c++) { const n = Math.ceil((run.length - at) / (cards - c)); parts.push({ card: run.slice(at, at + n) }); at += n; } run = []; };
  for (let i = 0; i < N - 1; i++) { if ([1, 2, 3, 7].includes(i)) flush(); if (full.has(i)) { flush(); parts.push({ game: i }); } else run.push(i); } flush();
  return { splits, full, parts };
}
