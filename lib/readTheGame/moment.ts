/** Unpacks the real moments (tools/read-the-game/build.py writes them, about 1.5 KB each). */
import pack from "./pack.json";
import { clamp, type Spot } from "./view";

export type Kind = "B" | "P" | "D" | "K" | "S";
export type Side = "you" | "mate" | "opp" | "keeper";
export interface Man { side: Side; x: Float32Array; y: Float32Array }
export interface Grid { n: number; c: Spot; pts: Float32Array; left: Int8Array; does: Uint8Array }
export interface Moment {
  kind: Kind; comp: string; match: string; minute: string; from: string; outcome: string; body: string;
  /** seconds from the first picture: when it freezes, and when the big thing happens */
  t: number; go: number; man: number; men: Man[]; ball: { x: Float32Array; y: Float32Array; z: Float32Array };
  end: Spot & { z: number | null }; flip: boolean;
  grid?: Grid; pro?: number; pass?: { to: number; got: number; top: number };
  marks?: Record<number, { pts: number; why: "real" | "off" | "cut" | "tight" | "safe" | "good" }>; find?: number[]; c?: Spot;
}
export const DT = 0.2, LAST = 4;
const AB = pack.letters, N = AB.length, at = new Map(Array.from(AB, (c, i) => [c, i]));
const one = (s: string, i: number) => at.get(s[i]) ?? 0, two = (s: string, i: number) => (one(s, i) * N + one(s, i + 1) - 400) / 10;
const SIDE: Record<string, Side> = { Y: "you", M: "mate", O: "opp", K: "keeper" };

export function readMoment(line: string, flip = false): Moment {
  const f = line.split("|"), k = f[0] as Kind, fx = (x: number) => (flip ? 68 - x : x);
  const men = f[10].split(",").map((s): Man => {
    const n = (s.length - 5) / 2 + 1, x = new Float32Array(n), y = new Float32Array(n);
    let cx = two(s, 1), cy = two(s, 3); x[0] = fx(cx); y[0] = cy;
    for (let i = 1; i < n; i++) { cx += (one(s, 3 + i * 2) - 43) / 10; cy += (one(s, 4 + i * 2) - 43) / 10; x[i] = fx(cx); y[i] = cy; }
    return { side: SIDE[s[0]], x, y };
  });
  const b = f[11], n = b.length / 5, ball = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n) };
  for (let i = 0; i < n; i++) { ball.x[i] = fx(two(b, i * 5)); ball.y[i] = two(b, i * 5 + 2); ball.z[i] = one(b, i * 5 + 4) / 12; }
  const e = f[12], m: Moment = { kind: k, comp: f[1], match: f[2], minute: f[3], from: f[4], outcome: f[5], body: f[6], t: +f[7], go: +f[8], man: +f[9], men, ball, flip, end: { x: fx(two(e, 0)), y: two(e, 2), z: e.length > 4 ? one(e, 4) / 12 : null } };
  if (k === "D" || k === "K") {
    const g = +f[13], pts = new Float32Array(g * g), left = new Int8Array(g * g), does = new Uint8Array(g * g);
    for (let r = 0; r < g; r++) for (let c = 0; c < g; c++) {
      const i = r * g + c, j = r * g + (flip ? g - 1 - c : c), v = f[15][i], w = one(f[16], i);
      pts[j] = v === " " ? -1 : one(f[15], i) / (N - 1); left[j] = w % 24; does[j] = v === " " ? 0 : Math.floor(w / 24);
    }
    m.grid = { n: g, c: { x: fx(two(f[14], 0)), y: two(f[14], 2) }, pts, left, does }; m.pro = +f[17];
    if (f[18]) { const [to, got, top] = f[18].split(",").map(Number); m.pass = { to, got, top }; }
  }
  if (k === "P") {
    const [got, top] = f[14].split(",").map(Number); m.pass = { to: +f[13], got, top };
    m.marks = Object.fromEntries(f[15].split(",").map((s) => { const [i, p, w] = s.split(":"); return [+i, { pts: +p, why: +i === +f[13] ? "real" : w }]; })) as Moment["marks"];
  }
  if (k === "S") { m.find = f[13].split(",").map(Number); m.c = { x: fx(two(f[14], 0)), y: two(f[14], 2) }; }
  if (k === "B") m.c = { x: fx(two(f[13], 0)), y: two(f[13], 2) };
  return m;
}
/** Smooth place in a list of pictures 0.2 s apart (Catmull-Rom, so nobody turns on a corner). */
export function along(v: Float32Array, t: number): number {
  const f = clamp(t / DT, 0, v.length - 1), i = Math.min(v.length - 2, Math.floor(f)), u = f - i, a = v[Math.max(0, i - 1)], b = v[i], c = v[i + 1], d = v[Math.min(v.length - 1, i + 2)];
  return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
}
/** Where man i is, t seconds in. After the last picture he runs on and slows down. */
export function manAt(m: Moment, i: number, t: number): Spot {
  const p = m.men[i];
  if (t <= LAST) return { x: along(p.x, t), y: along(p.y, t) };
  const n = p.x.length - 1, vx = (p.x[n] - p.x[n - 2]) / (2 * DT), vy = (p.y[n] - p.y[n - 2]) / (2 * DT), s = (1 - Math.exp(-(t - LAST) * 1.6)) / 1.6;
  return { x: p.x[n] + vx * s, y: p.y[n] + vy * s };
}
export const ballAt = (m: Moment, t: number) => ({ x: along(m.ball.x, t), y: along(m.ball.y, t), z: Math.max(0, along(m.ball.z, t)) });

export const PACK = { days: pack.days, more: pack.more, per: pack.per };
export const ORDER: Kind[] = ["B", "P", "D", "K", "S"];
/** The five questions of test n (0 = the first). After the last one they come round again the other way about. */
export function placeOf(n: number, daily: boolean): { file: number; row: number; flip: boolean } {
  const size = daily ? PACK.days : PACK.more, i = ((n % size) + size) % size, j = daily ? i : PACK.days + i;
  return { file: Math.floor(j / PACK.per), row: (j % PACK.per) * 5, flip: Math.floor(n / size) % 2 === 1 };
}
