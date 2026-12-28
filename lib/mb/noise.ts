/** lib/mb/noise.ts — what the things of a place sound like, in every look: a stamp that lands, a boulder that bursts, the grindstone behind you, a jet that starts. Worked out from the clock, so nothing has to be told. */
import { foeAt, jetOn, stampAt, type World } from "./sim";
export type Noise = "slam" | "crack" | "burn" | "fizz" | "thud";
export function noises(w: World, was: number, x: number): [Noise, number][] {
  const t = w.t, lv = w.lv, out: [Noise, number][] = [], near = (X: number) => Math.abs(X - x) < 17; if (t <= was || t - was > 0.5) return out;
  for (const s of lv.stamps ?? []) if (near(s.x)) { const low = s.y + 0.05; if (stampAt(s, t).y < low && stampAt(s, was).y >= low) out.push(["slam", s.x]); }
  lv.foes.forEach((f, i) => { if (f.kind !== "spud" || w.deadAt.has(i)) return; const a = foeAt(f, t); if (a.burst !== undefined && near(a.x) && foeAt(f, was).burst === undefined) out.push(["crack", a.x]); });
  for (const j of lv.jets ?? []) if (near(j.x) && jetOn(j, t) > 0.02 && jetOn(j, was) <= 0.02) out.push([j.kind === "burn" ? "burn" : "fizz", j.x]);
  if (Math.floor(t * 6) !== Math.floor(was * 6)) (lv.rollers ?? []).forEach((_, i) => { const o = w.roller(i); if (o?.go && near(o.x)) out.push(["thud", o.x]); });
  return out;
}
