// The balance lab: npx tsx tests/gaffers/lab.mts [matches]. Prints how matches go and how each card does.
import { CARDS, CARD_IDS, type CardId } from "../../lib/gaffers/cards";
import { DT, newMatch, step, type Match } from "../../lib/gaffers/sim";
import { botThink, newBot } from "../../lib/gaffers/bot";
const N = Number(process.argv[2] ?? 300), seed0 = Number(process.argv[3] ?? 1);
let s = seed0; const r = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
const pool = CARD_IDS;
function deck(): CardId[] { for (;;) { const p = [...pool]; for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } const d = p.slice(0, 8); if (d.filter((c) => CARDS[c].stats.kind === "tactic").length <= 3 && d.filter((c) => { const q = CARDS[c].stats; return q.kind === "player" && (q.role === "attack" || q.role === "ranged"); }).length >= 3) return d; } }
const win: Record<string, [number, number, number]> = {}; for (const c of pool) win[c] = [0, 0, 0];
const goalsBy: Record<string, number> = {}, played: Record<string, number> = {}, shotsBy: Record<string, number> = {};
let goals = 0, draws = 0, extra = 0, len = 0, shots = 0, saves = 0, side0 = 0, passes = 0, pick = 0, idleT = 0, ownT = 0, ticks = 0, three = 0, nil = 0, tack = 0, orders = 0;
const t0 = Date.now(); const firstGoal: number[] = [];
for (let n = 0; n < N; n++) {
  const d: [CardId[], CardId[]] = [deck(), deck()];
  const m: Match = newMatch({ seed: Math.floor(r() * 1e9), decks: d });
  const a = newBot(0, 0.9, n * 7 + 1), b = newBot(1, 0.9, n * 13 + 5);
  let first = -1;
  while (m.phase !== "over" && m.tick < 20 * 420) {
    const o = [botThink(a, m, DT), botThink(b, m, DT)].filter(Boolean) as never[]; orders += o.length;
    for (const e of step(m, o)) {
      if (e.e === "goal") { goals++; goalsBy[e.card ?? "none"] = (goalsBy[e.card ?? "none"] ?? 0) + 1; if (first < 0) first = m.t + (m.extra ? 180 : 0); }
      if (e.e === "shot") { shots++; const u = m.units.find((q) => q.id === e.by); if (u) shotsBy[u.card] = (shotsBy[u.card] ?? 0) + 1; }
      if (e.e === "save") saves++; if (e.e === "pass") passes++; if (e.e === "pickup") pick++; if (e.e === "tackle") tack++;
      if (e.e === "deploy") played[e.card] = (played[e.card] ?? 0) + 1 / (CARDS[e.card].stats as { count: number }).count;
      if (e.e === "tactic") played[e.card] = (played[e.card] ?? 0) + 1;
    }
    if (m.phase === "play") { ticks++; if (m.ball.owner) ownT++; else if (m.ball.idle > 0.5) idleT++; }
  }
  if (first >= 0) firstGoal.push(first);
  len += m.t + (m.extra ? 180 : 0); if (m.extra) extra++;
  if (m.winner === 2) draws++; if (m.winner === 0) side0++;
  const [g0, g1] = [m.teams[0].goals, m.teams[1].goals]; if (Math.max(g0, g1) >= 3) three++; if (g0 + g1 === 0) nil++;
  for (const k of [0, 1]) for (const c of d[k]) { win[c][1]++; if (m.winner === k) win[c][0]++; }
}
const p = (a: number, b = N) => Math.round((a / b) * 100) + "%";
console.log(`${N} matches in ${((Date.now() - t0) / 1000).toFixed(1)}s | goals ${(goals / N).toFixed(2)} shots ${(shots / N).toFixed(1)} saves ${(saves / N).toFixed(1)} tackles ${(tack / N).toFixed(0)} passes ${(passes / N).toFixed(1)} pickups ${(pick / N).toFixed(0)} cards ${(orders / N).toFixed(0)}`);
console.log(`length ${(len / N).toFixed(0)}s extra ${p(extra)} draws ${p(draws)} 0-0 ${p(nil)} three-goal wins ${p(three)} side0 wins ${p(side0)} | ball held ${p(ownT, ticks)} dead ${p(idleT, ticks)} | first goal median ${firstGoal.sort((x, y) => x - y)[firstGoal.length >> 1]?.toFixed(0)}s`);
console.log(CARD_IDS.map((c) => ({ c, w: win[c][0] / Math.max(1, win[c][1]) })).sort((x, y) => y.w - x.w).map(({ c, w }) => `${c} ${(w * 100).toFixed(0)}% (play ${((played[c] ?? 0) / Math.max(1, win[c][1])).toFixed(1)}, g ${((goalsBy[c] ?? 0) / Math.max(1, win[c][1])).toFixed(2)}, sh ${((shotsBy[c] ?? 0) / Math.max(1, win[c][1])).toFixed(1)})`).join("\n"));
