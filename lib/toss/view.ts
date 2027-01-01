/**
 * WHERE TO STAND. The one place that says what makes a good picture of a kick, used by the game to
 * pick a view from wherever a ball has really stopped, and by the tests to check every one of them:
 * room for the camera, nothing between it and the ball or the target, and both of them well inside
 * the picture (the ball low, the target above it).
 */
import { type Collider, touch } from "./shapes";
import { SETS } from "./sets";
import { BALL_R } from "../star/play3d/constants";
import type { ToyBody } from "./toybody";
import { buildToys } from "./toys";
import type { Cam, Level, P3 } from "./types";
import type { V3 } from "./vec";

/** A phone held upright: how wide the picture is against its height. */
export const PHONE = 390 / 844;
const HILL = { h: 0, x: 0, z: 0 };

/** What you cannot see through. Nets, wires, ropes and leaves do not count. */
const solid = (c: Collider) => { if (c.surf === "net" || c.surf === "cloth" || c.surf === "leaf" || c.surf === "glass" || c.surf === "water") return false; const s = c.s; if (s.k === "rod") return s.r > 0.07; if (s.k === "box") { const h = [s.h.x, s.h.y, s.h.z].sort((a, b) => a - b); return h[1] > 0.09; } return true; };
/** Where the middle of a shape is in the world. */
const middle = (c: Collider): V3 => { const m = c.f.m, b = c.bc, p = c.f.p; return { x: p.x + m[0] * b.x + m[1] * b.y + m[2] * b.z, y: p.y + m[3] * b.x + m[4] * b.y + m[5] * b.z, z: p.z + m[6] * b.x + m[7] * b.y + m[8] * b.z }; };
const still = new Map<string, { c: Collider; m: V3 }[]>(), setOf = (l: Level) => { let w = still.get(l.set); if (!w) still.set(l.set, (w = SETS[l.set]!.parts().map((c) => ({ c, m: middle(c) })))); return w; };
const AT: V3 = { x: 0, y: 0, z: 0 };

/** Eyes for one level: `toys` as they stand (moving ones where they are now). */
export class Sight {
  constructor(readonly l: Level, readonly toys: ToyBody[] = buildToys(l)) {}
  /** Is there a good place to stand here? */
  room(p: V3, r = 0.2): boolean { const S = SETS[this.l.set]!, B = S.ground, g = this.l.area ? { ...B, ...this.l.area } : B, wide = this.l.area && (p.y > 7 || p.x < B.x0 || p.x > B.x1 || p.z < B.z0 || p.z > B.z1) /* past the world's own edge, or above its roofs: only what is really there counts */; return p.x > g.x0 - 0.4 && p.x < g.x1 + 0.4 && p.z > g.z0 - 0.4 && p.z < g.z1 + 0.4 && (wide || !S.room || S.room(p)) && this.open(p, r); }
  /** Is this spot in the open: not in the ground, and not in anything? */
  open(p: V3, r: number): boolean {
    const g = SETS[this.l.set]!.ground; if (!g.none && p.y < (g.hill?.(p.x, p.z, HILL).h ?? 0) + 0.12 + r) return false;
    for (const { c, m } of setOf(this.l)) { const d = c.br + r; if ((p.x - m.x) ** 2 + (p.y - m.y) ** 2 + (p.z - m.z) ** 2 < d * d && touch(c, p, r)) return false; }
    for (const t of this.toys) for (const c of t.parts) if (c.surf !== "net" && c.surf !== "cloth" && touch(c, p, r)) return false;
    return true;
  }
  /** Can you see `b` from `a`? `but`: toys that do not count (the target itself, what the ball sits on). */
  clear(a: V3, b: V3, but: readonly string[] = []): boolean {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, far = Math.hypot(dx, dy, dz); if (far < 0.4) return true; const S = SETS[this.l.set]!, end = 1 - 0.2 / far;
    const cut = (c: Collider, m: V3) => { // only the stretch of the line that is near this thing
      const k = Math.min(1, Math.max(0, ((m.x - a.x) * dx + (m.y - a.y) * dy + (m.z - a.z) * dz) / (far * far))), ex = a.x + dx * k - m.x, ey = a.y + dy * k - m.y, ez = a.z + dz * k - m.z, off = ex * ex + ey * ey + ez * ez, R = c.br + 0.02; if (off > R * R) return false;
      const half = Math.sqrt(R * R - off) / far, k0 = Math.max(0, k - half), k1 = Math.min(end, k + half), n = Math.max(1, Math.ceil(((k1 - k0) * far) / 0.09)); for (let i = 0; i <= n; i++) { const q = k0 + ((k1 - k0) * i) / n; if (q > end) break; AT.x = a.x + dx * q; AT.y = a.y + dy * q; AT.z = a.z + dz * q; if (touch(c, AT, 0.02)) return true; } return false;
    };
    if (S.blocks) { const n = Math.max(8, Math.ceil(far / 0.2)); for (let i = 1; i < n; i++) { const q = i / n; if (q > end) break; if (S.blocks(a.x + dx * q, a.y + dy * q, a.z + dz * q)) return false; } }
    for (const { c, m } of setOf(this.l)) if (solid(c) && !but.includes(c.toy) && cut(c, m)) return false;
    for (const t of this.toys) if (!but.includes(t.id)) for (const c of t.parts) if (solid(c) && cut(c, middle(c))) return false;
    return true;
  }
}

export interface Eyes { at: V3; look: V3; fov: number }
/** Where a spot is in the picture: x and y from -1 (left, bottom) to 1, and how far off (`d` below 0 = behind you). */
export function inPicture(e: Eyes, p: V3, wide = PHONE): { x: number; y: number; d: number } {
  let fx = e.look.x - e.at.x, fy = e.look.y - e.at.y, fz = e.look.z - e.at.z; const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; const h = Math.hypot(fx, fz) || 1e-6, rx = -fz / h, rz = fx / h, ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const qx = p.x - e.at.x, qy = p.y - e.at.y, qz = p.z - e.at.z, d = qx * fx + qy * fy + qz * fz, t = Math.tan((e.fov * Math.PI) / 360) * Math.max(1e-3, d); return { x: (qx * rx + qz * rz) / (t * wide), y: (qx * ux + qy * uy + qz * uz) / t, d };
}
const v = (p: readonly number[]): V3 => ({ x: p[0], y: p[1], z: p[2] });
export const eyesOf = (c: Cam): Eyes => ({ at: v(c.at), look: v(c.look), fov: c.fov });

/** How the ball and the target must sit in the picture while you aim. The buttons and the three dares are along the top. */
export const FRAME = { ball: { x: 0.62, lo: -0.93, hi: -0.1 }, aim: { x: 0.86, lo: -0.45, hi: 0.8 } } as const;
export interface Verdict { ok: boolean; why: string[] }
/** Is this a view you can aim from? `ball` and `aim` are middles (of the ball, of the way in). */
export function judge(s: Sight, e: Eyes, ball: V3, aim: V3, target: string, on?: string): Verdict {
  const why: string[] = [], b = inPicture(e, ball), m = inPicture(e, aim), F = FRAME;
  if (b.d < 0.5 || Math.abs(b.x) > F.ball.x || b.y < F.ball.lo || b.y > F.ball.hi) why.push(`ball at ${b.x.toFixed(2)},${b.y.toFixed(2)}`);
  if (m.d < 0.5 || Math.abs(m.x) > F.aim.x || m.y < F.aim.lo || m.y > F.aim.hi) why.push(`target at ${m.x.toFixed(2)},${m.y.toFixed(2)}`);
  if (!s.open(e.at, 0.04)) why.push("camera in something"); { // all of it, not only its middle: a seat back may not cut it in half
    const dx = ball.x - e.at.x, dz = ball.z - e.at.z, d = Math.hypot(dx, dz) || 1, w = BALL_R * 0.75, but: string[] = []; if (![0, w, -w].every((k) => s.clear(e.at, { x: ball.x - (dz / d) * k, y: ball.y, z: ball.z + (dx / d) * k }, but))) why.push("ball hidden");
  } if (!s.clear(e.at, aim, [target])) why.push("target hidden");
  return { ok: !why.length, why };
}

/** A look that puts the ball low in the picture and the target above it, from this place. */
function framed(at: V3, ball: V3, aim: V3): Eyes | null {
  const by = Math.atan2(ball.x - at.x, -(ball.z - at.z)), ay = Math.atan2(aim.x - at.x, -(aim.z - at.z)); let turn = ay - by; while (turn > Math.PI) turn -= 2 * Math.PI; while (turn < -Math.PI) turn += 2 * Math.PI; if (Math.abs(turn) > 0.7) return null;
  const bh = Math.hypot(ball.x - at.x, ball.z - at.z), ah = Math.hypot(aim.x - at.x, aim.z - at.z), low = Math.atan2(at.y - ball.y, bh), high = Math.atan2(at.y - aim.y, ah), open = low - high; if (open < 0.02) return null; // the target has to be above the ball
  const fov = Math.min(82, Math.max(56, ((open * 180) / Math.PI) / 0.62)), t = Math.tan((fov * Math.PI) / 360), over = Math.max(0, open - 2 * Math.atan(0.62 * t)), tip = low - Math.atan(0.6 * t) - over * 0.35, yaw = by + turn * 0.55, c = Math.cos(tip); // a very steep one gives a little at both ends
  return { at, look: { x: at.x + Math.sin(yaw) * c * 6, y: at.y - Math.sin(tip) * 6, z: at.z - Math.cos(yaw) * c * 6 }, fov };
}
/**
 * The best place to take a kick from: `ball` is where it lies (its middle). `want` is the view the
 * level asks for, kept if it works from here; otherwise the nearest thing to it that does.
 */
export function viewFrom(l: Level, ball: V3, want?: Cam, toys?: ToyBody[]): Cam {
  const s = new Sight(l, toys), T = s.toys.find((t) => t.id === l.target)!, aim = l.aim ? v(l.aim) : T.mouth()!.p, as = (e: Eyes): Cam => ({ at: [e.at.x, e.at.y, e.at.z], look: [e.look.x, e.look.y, e.look.z], fov: e.fov });
  if (want && judge(s, eyesOf(want), ball, aim, l.target, l.on).ok) return want;
  const far = Math.hypot(aim.x - ball.x, aim.z - ball.z), away = far > 0.3 ? Math.atan2(ball.x - aim.x, ball.z - aim.z) : 0, home = want ? Math.atan2(want.at[0] - ball.x, want.at[2] - ball.z) : away, tries: { e: Eyes; cost: number }[] = [];
  for (const d of [3.4, 3, 2.6, 2.2, 1.8, 1.4, 1, 0.7, 0.45, 0.3, 0.2]) for (const up of [1.3, 1.7, 2.1, 2.6, 3.2, 4, 5]) for (const a of [0, 8, -8, 16, -16, 26, -26, 38, -38, 52, -52, 70, -70]) {
    const an = away + (a * Math.PI) / 180, e = framed({ x: ball.x + Math.sin(an) * d, y: ball.y - BALL_R + up, z: ball.z + Math.cos(an) * d }, ball, aim); if (!e) continue;
    const b = inPicture(e, ball), m = inPicture(e, aim), F = FRAME; if (Math.abs(b.x) > F.ball.x || Math.abs(m.x) > F.aim.x || b.y < F.ball.lo || b.y > F.ball.hi || m.y < F.aim.lo || m.y > F.aim.hi || m.d < 0.5) continue; let off = an - home; while (off > Math.PI) off -= 2 * Math.PI; while (off < -Math.PI) off += 2 * Math.PI;
    tries.push({ e, cost: Math.abs(Math.hypot(d, up) - 3.1) * 0.5 + Math.abs(up - 1.6) * 0.45 + Math.max(0, 1 - d) * 5 /* straight down on the ball: only when nothing else will do */ + Math.abs(a) * 0.022 + (want ? Math.abs(off) * 0.35 : 0) + Math.abs(b.x) * 0.5 + Math.abs(m.x) * 0.4 + Math.max(0, m.y - 0.5) * 3 });
  }
  tries.sort((x, y) => x.cost - y.cost); for (const { e } of tries) if (s.room(e.at, 0.16) && judge(s, e, ball, aim, l.target, l.on).ok) return as(e);
  for (const { e } of tries) if (s.room(e.at, 0.12) && s.clear(e.at, ball, l.on ? [l.on] : [])) return as(e); // at worst: you can see the ball, and which way it has to go
  return want ?? as(framed({ x: ball.x + Math.sin(away) * 2.4, y: ball.y + 2.4, z: ball.z + Math.cos(away) * 2.4 }, ball, aim) ?? { at: { x: ball.x, y: ball.y + 3, z: ball.z + 2 }, look: aim, fov: 66 });
}
export const asP3 = (p: V3): P3 => [p.x, p.y, p.z];
