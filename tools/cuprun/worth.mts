/** Is any manager useless, or far too good? Starts the same runs with each one already in the dugout and says how much farther they go.
 *    npx tsx tools/cuprun/worth.mts [runs=4; 24 for a fair answer, about ten minutes] [part=0] [parts=1]  */
import { MANAGERS } from "../../lib/cuprun/managers";
import { newRun, POOL_ALL } from "../../lib/cuprun/run";
import { playSensible } from "../../lib/cuprun/bot";
const N = +(process.argv[2] ?? 4), part = +(process.argv[3] ?? 0), parts = +(process.argv[4] ?? 1);
const far = (id?: string) => { let s = 0, w = 0; for (let i = 0; i < N; i++) { const r = newRun(`w${i}`, "first", POOL_ALL); if (id) r.managers.push({ id, n: MANAGERS.find((m) => m.id === id)!.start ?? 0, paid: 5, key: 9999 }); const e = playSensible(r); s += (e.round - 1) * 3 + e.match + (e.phase === "champion" ? 1 : 0); w += +(e.phase === "champion"); } return `${(s / N).toFixed(1)} matches, ${w} cups`; };
if (!part) console.log("nobody", far()); MANAGERS.forEach((m, i) => { if (i % parts === part) console.log(m.id, far(m.id)); });
