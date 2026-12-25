/**
 * The yard's questions, as small lists of numbers. Nothing here stores an answer the game
 * could disagree with: the answer is always worked out by playing the ball (ball.ts), once
 * when the question is made (tools/read-the-game/yard.mts) and again on your phone.
 */
import { at, flight, strike, type Bit, type Flight, type Ground, type Kick, type World } from "./ball";
import { manBits, worldOf, type Prop } from "./props";
import type { V3 } from "../../toss/vec";

export type PlaceName = "stadium" | "street" | "beach" | "hall";
/** speed m/s, degrees up, degrees right, side spin, back spin (turns a second) */
export type Hit = [number, number, number, number, number];
export interface CamQ { at: [number, number, number]; look: [number, number, number]; fov: number }
/** What of it really happened: who, in which match, when (Wyscout, CC BY 4.0). Only there when it is true. */
export interface Real { who: string; match: string; when: string; comp: string }
interface Base { place: PlaceName; ground: Ground; cam: CamQ; seed: number; real?: Real }
export interface TrickQ extends Base { k: "trick"; props: Prop[]; ball: [number, number, number]; hit: Hit; stop: number; names: string[] }
export interface WhichQ extends Base { k: "which"; ball: [number, number, number]; hits: Hit[]; stop: number }
export interface LandQ extends Base { k: "land"; ball: [number, number, number]; hit: Hit; stop: number }
export interface BendQ extends Base { k: "bend"; ball: [number, number, number]; hit: Hit; stop: number; wall: [number, number][] }
export interface BounceQ extends Base { k: "bounce"; from: number; nth: 1 | 2 }
export interface PenQ extends Base { k: "pen"; way: "left" | "middle" | "right"; hit: Hit }
export interface SkillQ extends Base { k: "skill" | "name"; move: string; left: boolean; options?: string[] }
export interface TackleQ extends Base { k: "tackle"; left: boolean; /** how far he knocks it each time, metres */ taps: number[] }
export interface LineQ extends Base { k: "line"; /** how far the back of the ball is past the back of the line, metres */ over: number[]; x: number[]; y: number[] }
export interface FlagQ extends Base { k: "flag"; /** how far the runner is past the last man at the kick, metres */ past: number[]; pace: number[]; side: number[] }
export type YardQ = TrickQ | WhichQ | LandQ | BendQ | BounceQ | PenQ | SkillQ | TackleQ | LineQ | FlagQ;

export const v = (p: [number, number, number]): V3 => ({ x: p[0], y: p[1], z: p[2] });
export const kickOf = (b: [number, number, number], h: Hit): Kick => strike(v(b), ...h);
export const GOAL_PROP: Prop = { kind: "goal", x: 0, z: 0 };

export function trickWorld(q: TrickQ): World { return worldOf(q.ground, q.props); }
export const trickFlight = (q: TrickQ) => flight(kickOf(q.ball, q.hit), trickWorld(q));
/** which of the names it ends in; -1 = none */
export const trickEnd = (q: TrickQ, f: Flight) => (f.in ? q.names.indexOf(f.in) : -1);

export type End = "in" | "bar" | "post" | "over" | "wide" | "short";
/** How a shot at goal ended. */
export function endOf(f: Flight): End {
  if (f.in === "goal") return "in";
  if (f.notes.some((n) => n.what === "bar")) return "bar"; if (f.notes.some((n) => n.what === "post")) return "post";
  const p = crossing(f); return !p ? "short" : Math.abs(p.x) > 3.66 ? "wide" : "over";
}
/** Where it crosses the goal line's upright plane. */
export function crossing(f: Flight, z = 0): (V3 & { t: number }) | null {
  const P = f.path; for (let i = 1; i < f.n; i++) if (P[i * 3 + 2] <= z && P[i * 3 - 1] > z) { const u = (P[i * 3 - 1] - z) / (P[i * 3 - 1] - P[i * 3 + 2]), g = (o: number) => P[(i - 1) * 3 + o] + (P[i * 3 + o] - P[(i - 1) * 3 + o]) * u; return { x: g(0), y: g(1), z, t: (i - 1 + u) / 120 }; } return null;
}
const goalWorld = (g: Ground, bits: Bit[] = []) => worldOf(g, [GOAL_PROP], bits);
export const whichFlights = (q: WhichQ) => { const w = goalWorld(q.ground); return q.hits.map((h) => flight(kickOf(q.ball, h), w, 5)); };
export const landFlight = (q: LandQ) => flight(kickOf(q.ball, q.hit), { ground: q.ground, bits: [] }, 9);
export const bendFlight = (q: BendQ) => flight(kickOf(q.ball, q.hit), goalWorld(q.ground, q.wall.flatMap(([x, z]) => manBits(x, z))), 5);
export const penFlight = (q: PenQ) => flight(kickOf([0, 0.11, 11], q.hit), goalWorld(q.ground), 4);
/** A ball dropped from a height: its life, and the top of its nth bounce (the middle of the ball). */
export function bounceOf(q: BounceQ): { f: Flight; top: number; at: number; hit: number } {
  const f = flight({ p: { x: 0, y: q.from, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } }, { ground: q.ground, bits: [] }, 9), P = f.path; let n = 0, top = 0, when = 0, hit = 0;
  for (let i = 1; i < f.n - 1; i++) { const a = P[i * 3 - 2], b = P[i * 3 + 1], c = P[i * 3 + 4]; if (b < a && b <= c && b < 0.3) { n++; if (n === 1) hit = i / 120; if (n > q.nth) break; } if (n === q.nth && b > top) { top = b; when = i / 120; } }
  return { f, top, at: when, hit };
}
/** How much the spin moved it: where it would have been with no spin at all, against where it was. */
export function spinMoved(q: { ball: [number, number, number]; hit: Hit }, t: number, f: Flight): { side: number; up: number } {
  const g = flight(kickOf(q.ball, [q.hit[0], q.hit[1], q.hit[2], 0, 0]), { ground: "grass", bits: [] }, t + 0.05), a = at(f, t), b = at(g, t); return { side: a.x - b.x, up: a.y - b.y };
}
export const near = (d: number, free: number, scale: number) => (d <= free ? 100 : Math.round(100 * Math.exp(-Math.pow((d - free) / scale, 1.2))));
/** Is a spot inside the part of the picture between the strip and the buttons? */
export function inView(c: CamQ, p: V3, edge = 0.9): boolean {
  const f = { x: c.look[0] - c.at[0], y: c.look[1] - c.at[1], z: c.look[2] - c.at[2] }, L = Math.hypot(f.x, f.y, f.z), n = { x: f.x / L, y: f.y / L, z: f.z / L }, rl = Math.hypot(n.x, n.z), r = { x: -n.z / rl, z: n.x / rl };
  const d = { x: p.x - c.at[0], y: p.y - c.at[1], z: p.z - c.at[2] }, far = d.x * n.x + d.y * n.y + d.z * n.z; if (far < 0.3) return false; const right = d.x * r.x + d.z * r.z;
  const up = (d.y - far * n.y) / rl, T = Math.tan((c.fov * Math.PI) / 360) * far; return Math.abs(right) < T * edge && Math.abs(up) < T * edge * 1.02;
}
