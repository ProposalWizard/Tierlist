/** The ring on the Moon and the doors above the clouds: a plain kick goes through the ring, and every name leads to its own door. npx tsx tests/toss/portal.mts */
import assert from "node:assert/strict";
import { GATE, HALL, WAYS } from "../../lib/toss/portal";
import { DOORS } from "../../lib/toss/sets/hall.plan";
import { Sim } from "../../lib/toss/sim";
import type { Kick, Level } from "../../lib/toss/types";
const go = (l: Level, k: Kick) => { const s = new Sim(l); s.kick(k); let n = 0; while (s.phase !== "over" && n++ < 20000) s.step(); assert.equal(s.phase, "over", "a ball that never stops"); return s.events; };
DOORS.forEach((d, i) => { for (const off of [-0.02, 0, 0.02]) { const ev = go(HALL, { ...WAYS[i], power: WAYS[i].power + off / 2, yaw: WAYS[i].yaw + off }), inn = ev.some((e) => e.e === "in"), knocked = ev.filter((e) => e.e === "does" && e.what === "soon").map((e) => (e as { toy: string }).toy); if (d.open) assert.ok(inn, `${d.id}: its kick does not go in`); else { assert.ok(!inn, `${d.id} is not open yet`); assert.equal(knocked[0], d.id, `the kick for ${d.id} knocks on ${knocked[0]}`); } } });
let inn = 0, all = 0; for (let p = 0.3; p <= 0.9; p += 0.1) for (const yaw of [-0.06, 0, 0.06]) { all++; if (go(GATE, { power: p, yaw, sx: 0, sy: 0 }).some((e) => e.e === "in")) inn++; }
assert.ok(inn / all > 0.5, `only ${inn} of ${all} straight kicks go through the ring`);
console.log(`portal: ok (${inn} of ${all} straight kicks go through the ring)`);
