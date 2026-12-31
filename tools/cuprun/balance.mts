/** How hard is the cup? Plays whole runs with the two computer players.
 *    npx tsx tools/cuprun/balance.mts [runs=40] [deck=first] [part=0]  */
import { DECKS } from "../../lib/cuprun/cup";
import { MANAGERS } from "../../lib/cuprun/managers";
import { newRun, POOL_ALL } from "../../lib/cuprun/run";
import { playCareless, playSensible } from "../../lib/cuprun/bot";
const N = +(process.argv[2] ?? 40), deck = process.argv[3] ?? DECKS[0].id, part = process.argv[4] ?? "0", t0 = Date.now(), start = POOL_ALL.filter((id) => process.env.LOCKED ? !MANAGERS.find((m) => m.id === id)!.lock : true);
const fell: Record<string, number> = {}, had: Record<string, number> = {}, won: Record<string, number> = {}, moves: Record<string, number> = {}; let wins = 0; const rule: Record<string, number> = {};
for (let i = 0; i < N; i++) { const r = playSensible(newRun(`b${part}-${i}`, deck, start)), w = r.phase === "champion"; wins += +w; fell[w ? "won" : `r${r.round}`] = (fell[w ? "won" : `r${r.round}`] ?? 0) + 1; if (!w && r.match === 2) rule[r.rules[r.round - 1]] = (rule[r.rules[r.round - 1]] ?? 0) + 1; for (const o of r.managers) { had[o.id] = (had[o.id] ?? 0) + 1; if (w) won[o.id] = (won[o.id] ?? 0) + 1; } for (const [k, n] of Object.entries(r.played)) moves[k] = (moves[k] ?? 0) + n!; }
const bad: Record<string, number> = {}; let x = 1; for (let i = 0; i < N * 2; i++) { const r = playCareless(newRun(`c${part}-${i}`, deck, start), () => (x = (x * 16807) % 2147483647) / 2147483647); const k = r.phase === "champion" ? "won" : `r${r.round}`; bad[k] = (bad[k] ?? 0) + 1; }
console.log(JSON.stringify({ deck, N, winRate: +(wins / N).toFixed(3), fell, careless: bad, moves, rule, seconds: (Date.now() - t0) / 1000 }));
console.log(MANAGERS.map((m) => `${m.id} ${had[m.id] ?? 0}/${won[m.id] ?? 0}`).join("  "));
