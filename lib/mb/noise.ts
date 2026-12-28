/** lib/mb/noise.ts — what the things of a place sound like, in every look: a stamp that lands, a boulder that bursts, the grindstone behind you, a jet that starts. Worked out from the clock, so nothing has to be told. */
import { CATCH, GRAB, OFF, THROW } from "./pilfer"; import { foeAt, jetOn, ROLL_DOWN, ROLL_SOON, SHUT, stampAt, type World } from "./sim";
export type Noise = "slam" | "crack" | "burn" | "fizz" | "thud" | "caw" | "shut" | "whistle";
export function noises(w: World, was: number, x: number): [Noise, number][] {
  const t = w.t, lv = w.lv, out: [Noise, number][] = [], near = (X: number) => Math.abs(X - x) < 17; if (t <= was || t - was > 0.5) return out;
  for (const s of lv.stamps ?? []) if (near(s.x)) { const low = s.y + 0.05; if (stampAt(s, t).y < low && stampAt(s, was).y >= low) out.push(["slam", s.x]); }
  lv.foes.forEach((f, i) => { if (f.kind !== "spud" || w.deadAt.has(i)) return; const a = foeAt(f, t); if (a.burst !== undefined && near(a.x) && foeAt(f, was).burst === undefined) out.push(["crack", a.x]); });
  for (const j of lv.jets ?? []) if (near(j.x) && jetOn(j, t) > 0.02 && jetOn(j, was) <= 0.02) out.push([j.kind === "burn" ? "burn" : "fizz", j.x]);
  if (Math.floor(t * 6) !== Math.floor(was * 6)) (lv.rollers ?? []).forEach((_, i) => { const o = w.roller(i); if (o?.go && near(o.x)) out.push(["thud", o.x]); });
  (lv.rollers ?? []).forEach((r, i) => { const s = w.rolls[i]; if (!s.n || !near(r.x)) return; const down = s.t0 + ROLL_DOWN; if (t >= down && was < down) out.push(["slam", r.x]); if (t < s.t0 + ROLL_SOON && t > s.t0 && Math.floor(t * 9) !== Math.floor(was * 9)) out.push(["fizz", r.x]); });
  const A = lv.boss, b = w.boss; if (A && b) { const at = (e: number) => t >= b.t0 + e && was < b.t0 + e; if (A.shut && b.hp === (A.hp ?? 0) && at(SHUT + 0.12)) out.push(["slam", x]); if (A.kind === "magpie" && !b.hp) { if (at(1.1)) out.push(["slam", x]); for (const e of [1.5, 1.62, 1.74, 1.86, 1.98, 2.1, 2.25, 2.4]) if (at(e)) out.push(["thud", x]); if (at(1.5) || at(CATCH + 0.25) || at(OFF)) out.push(["caw", x]); if (at(GRAB)) out.push(["shut", x]); if (at(THROW)) out.push(["whistle", x]); } }
  return out;
}
