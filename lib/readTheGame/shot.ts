/** What the ball does after the strike, and how the keeper goes for it. Also: can this defender get to that pass? */
import type { Deed } from "./bodies";
import { ballAt, LAST, type Moment } from "./moment";
import { clamp, mix, type Spot } from "./view";

export type End = "goal" | "saved" | "blocked" | "wide" | "post";
export interface Ball { x: number; y: number; z: number }
export interface Shot { end: End; /** when it is decided */ at: number; ball(t: number): Ball; keeper?: { deed?: Deed; to: Spot; from: number; at: number }; blocker?: { man: number; to: Spot; at: number }; line: [Spot, Spot] }
const luck = (m: Moment, n: number) => { const s = Math.sin(m.end.x * 91.7 + m.go * 37.3 + n * 12.9898) * 43758.5453; return s - Math.floor(s); };

/** @param keeper where he stands at the strike. @param rule set when the player put him there: does he stop it? */
export function shotOf(m: Moment, keeper: { man: number; at: Spot } | null, big: number, rule?: boolean, stopper?: { man: number; at: Spot }): Shot {
  const b = ballAt(m, LAST), e = m.end, head = /head/i.test(m.body), v = head ? 14 : 23, wideOf = Math.abs(e.x - 34) - 3.66, gap = (p: Spot, q: Spot) => Math.hypot(p.x - q.x, p.y - q.y);
  let end: End = m.outcome === "Goal" ? "goal" : m.outcome === "Post" ? "post" : e.y > 1.2 ? (keeper && gap(keeper.at, e) < 3 ? "saved" : "blocked") : wideOf > 0.1 || (e.z ?? 1) > 2.5 || (m.outcome === "Off T") ? "wide" : "saved";
  let to = { x: e.x, y: e.y }, z = e.z ?? (end === "wide" ? (wideOf > 0.1 ? 0.3 + luck(m, 1) * 1.4 : 2.9 + luck(m, 1)) : end === "blocked" ? 0.3 + luck(m, 1) * 0.7 : 0.35 + luck(m, 1) * 1.2);
  if (end === "goal") { to = { x: clamp(e.x, 30.6, 37.4), y: 0 }; z = Math.min(z, 2.2); }
  if (end === "post") to = { x: e.x > 34 ? 37.72 : 30.28, y: 0 };
  if (rule !== undefined && (end === "goal" || end === "saved")) {                  // your keeper, not the real one
    if (to.y > 0 && b.y > to.y + 0.5) { const k = b.y / (b.y - to.y); to = { x: clamp(b.x + (to.x - b.x) * k, 30.7, 37.3), y: 0 }; }
    z = Math.min(z, 2.2); end = rule ? "saved" : "goal";
  }
  if (stopper) end = "blocked";
  const D = Math.max(0.5, gap(b, to)), T = D / v, arc = 0.12 + D * (head ? 0.02 : 0.009), fly = (u: number): Ball => ({ x: mix(b.x, to.x, u), y: mix(b.y, to.y, u), z: Math.max(0.05, mix(b.z, z, u) + arc * 4 * u * (1 - u)) });
  const along = (p: Spot) => clamp(((p.x - b.x) * (to.x - b.x) + (p.y - b.y) * (to.y - b.y)) / (D * D), 0.05, 1);
  let stop = 1, hold = false, out: Shot["keeper"], blocker: Shot["blocker"];
  if (keeper) {
    const k = keeper.at, u = end === "saved" && rule === undefined ? 1 : along(k), p = fly(u), side = p.x >= k.x ? 1 : -1, dx = Math.abs(p.x - k.x), reach = 1.05 * big, at = LAST + u * T, chest = dx < 0.75 && p.z < 1.9;
    if (end === "saved") { stop = u; hold = chest; out = chest ? { deed: { move: "gclaim", at, mirror: false }, to: { x: p.x, y: Math.max(0.3, p.y - 0.25) }, from: LAST, at } : { deed: { move: p.z > 1.05 ? "gdiveh" : "gdivel", at, mirror: side < 0 }, to: { x: p.x - side * reach, y: Math.max(0.25, p.y - 0.1) }, from: LAST - 0.05, at }; }
    else if (end === "goal" || (end !== "blocked" && Math.abs(to.x - k.x) < 5.5 && z < 3)) out = { deed: { move: p.z > 1.05 ? "gdiveh" : "gdivel", at: at + 0.06, mirror: side < 0 }, to: { x: k.x + side * clamp(dx - reach - 0.45, 0, 1.3), y: k.y }, from: LAST, at: at + 0.06 };
  }
  if (end === "blocked") {
    const near = stopper ?? m.men.map((p, man) => ({ man, side: p.side, at: { x: p.x[p.x.length - 1], y: p.y[p.y.length - 1] } })).filter((p) => p.side === "opp" || p.side === "keeper").sort((p, q) => gap(p.at, to) - gap(q.at, to))[0];
    if (stopper) stop = along(stopper.at); if (near) { const p = fly(stop); blocker = { man: near.man, to: { x: p.x, y: Math.max(0.2, p.y - 0.3) }, at: LAST + stop * T }; }
  }
  const at = LAST + stop * T, P = fly(stop), turn = luck(m, 3) > 0.5 ? 1 : -1, away = P.x > 34 ? 1 : -1;
  const fall = (z0: number, vz: number, s: number) => { let h = z0, vv = vz, left = s; while (left > 0) { const d = Math.min(0.02, left); vv -= 9.8 * d; h += vv * d; if (h < 0.05) { h = 0.05; vv = Math.abs(vv) > 1 ? -vv * 0.5 : 0; } left -= d; } return h; };
  const roll = (s: number, k: number) => (1 - Math.exp(-s * k)) / k;
  return {
    end, at, keeper: out, blocker, line: [b, to],
    ball(t) {
      if (t <= at) return fly(clamp((t - LAST) / T, 0, 1));
      const s = t - at;
      if (end === "goal") { const g = clamp(s / 0.1, 0, 1); return { x: clamp(P.x + ((P.x - b.x) / D) * 1.3 * g, 30.55, 37.45), y: -1.45 * g + 0.25 * roll(Math.max(0, s - 0.1), 3), z: fall(P.z, 0.4, s) }; }
      if (end === "wide") { const go = Math.min(1, s * (v / 6.6)), y = P.y - 6.4 * go; return { x: P.x + ((P.x - b.x) / D) * 6.4 * go, y: go < 1 ? y : y + 0.9 * roll(s - 6.6 / v, 3), z: go < 1 ? P.z + (P.z - b.z) * go * 0.2 : fall(Math.min(P.z, 1.2), 0, s - 6.6 / v) }; }
      if (hold) return { x: P.x, y: P.y + 0.15, z: 1.15 };
      if (end === "saved") return { x: P.x + away * 5.5 * roll(s, 1.5), y: Math.max(0.2, P.y + 2.4 * roll(s, 1.5)), z: fall(P.z, 1.6, s) };
      return { x: P.x + turn * 3.4 * roll(s, 1.3), y: P.y + (end === "post" ? 6.5 : 5) * roll(s, 1.4), z: fall(P.z, 1.8, s) };
    },
  };
}
/** Metres a man covers from standing: a beat to react, then up to full speed (the same as tools/read-the-game/model.py). */
export function run(t: number) { const u = Math.max(0, t - 0.4), tv = 6.6 / 5; return u < tv ? 2.5 * u * u : 2.5 * tv * tv + 6.6 * (u - tv); }
/** Where and when a man standing at p gets to the last pass. */
export function cutOut(m: Moment, p: Spot): { at: number; spot: Spot } {
  const go = m.go, got = m.pass!.got, a = ballAt(m, go), b = ballAt(m, got), D = Math.hypot(b.x - a.x, b.y - a.y), sp = Math.max(8, D / (got - go)), high = m.pass!.top > 1.9;
  let best = { s: -9, u: 1 };
  for (let i = 0; i < 24; i++) { const u = 0.08 + (0.92 * i) / 23; if (high && i < 21) continue; const s = run((D * u) / sp) + 0.6 - Math.hypot(a.x + (b.x - a.x) * u - p.x, a.y + (b.y - a.y) * u - p.y); if (s > 0.2 && best.s <= 0.2) { best = { s, u }; break; } if (s > best.s) best = { s, u }; }
  const at = go + best.u * (got - go), q = ballAt(m, at); return { at, spot: { x: q.x, y: q.y } };
}
