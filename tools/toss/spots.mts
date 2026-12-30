/**
 * WHERE A SECRET BUTTON COULD GO. Kicks at random and writes down the walls the ball really meets that are in the
 * picture and away from the way in.   npx tsx tools/toss/spots.mts [level or world ...] [--secs=5] [--ground: floors instead of walls]
 * Each line: where (x,y,z), which way the wall faces, how many kicks in a hundred meet it, and where on the screen (0..1).
 */
import { pull } from "../../lib/toss/aim";
import { leg } from "../../lib/toss/legs";
import { Sim } from "../../lib/toss/sim";
import { LEVELS } from "../../lib/toss/worlds";

const ids = process.argv.slice(2).filter((a) => !a.startsWith("--")), secs = Number(process.argv.find((a) => a.startsWith("--secs="))?.slice(7) ?? 5);
for (const L of LEVELS.filter((l) => !ids.length || ids.includes(l.id) || ids.includes(l.set))) {
  const l = leg(L, 0), [ex, ey, ez] = l.cam.at, d = [l.cam.look[0] - ex, l.cam.look[1] - ey, l.cam.look[2] - ez], m = Math.hypot(...d), f = d.map((x) => x / m), rl = Math.hypot(f[0], f[2]), r = [-f[2] / rl, 0, f[0] / rl], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], h = Math.tan((l.cam.fov * Math.PI) / 360);
  const seen = (p: { x: number; y: number; z: number }) => { const q = [p.x - ex, p.y - ey, p.z - ez], dot = (a: number[]) => a[0] * q[0] + a[1] * q[1] + a[2] * q[2], z = dot(f); return z < 0.5 ? null : [0.5 + dot(r) / (z * h * (390 / 844)) / 2, 0.5 - dot(u) / (z * h) / 2]; };
  const cells = new Map<string, { n: number; p: number[]; face: number; s: number[]; on: string }>(), own = new Set(l.toys.map((t) => t.id)); let s = 99, i = 0; const R = () => (s = (s * 48271) % 2147483647) / 2147483647, t0 = Date.now();
  for (; Date.now() - t0 < secs * 1000 && i < 3000; i++) {
    const len = (0.12 + 0.88 * R()) * 0.235, a = (R() - 0.5) * 1.6, k = pull(l, Math.sin(a) * len, Math.cos(a) * len); if (!k) continue; const sim = new Sim(l, true); sim.kick(k); while (sim.phase === "fly" && sim.air < 3.2) sim.step(); const met = new Set<string>();
    for (const e of sim.events) { if (e.e !== "hit" || !e.bounce || (process.argv.includes("--ground") ? e.n.y < 0.8 : Math.abs(e.n.y) > 0.2) || own.has(e.toy) || e.toy === l.target) continue; const v = seen(e.at); if (!v || v[0] < 0.06 || v[0] > 0.94 || v[1] < 0.08 || v[1] > (process.argv.includes("--ground") ? 0.72 : 0.66) || (v[0] < 0.26 && v[1] < 0.22)) continue; const key = [e.at.x, e.at.y, e.at.z].map((x) => Math.round(x / 0.45)).join() + e.toy; if (met.has(key)) continue; met.add(key); const c = cells.get(key) ?? { n: 0, p: [e.at.x, e.at.y, e.at.z], face: Math.round((Math.atan2(e.n.x, e.n.z) * 180) / Math.PI), s: v, on: `${e.toy}/${e.part}` }; c.n++; cells.set(key, c); }
  }
  console.log(`${l.id} ${l.name} (${i})`); for (const c of [...cells.values()].filter((c) => c.n / i > 0.006 && c.n / i < 0.06).sort((a, b) => a.s[0] - b.s[0]).slice(0, 12)) console.log(`   ${c.p.map((x) => x.toFixed(2)).join(",")}  faces ${c.face}  ${((100 * c.n) / i).toFixed(1)}%  at ${c.s.map((x) => x.toFixed(2)).join(",")}  ${c.on}`);
}
