/**
 * LIVE MATCH: THE CAMERA (v2). It looks up the pitch from behind you, never
 * spins by itself, and always works out how far back it must stand to have
 * BOTH you and the ball in the picture. Drag to look round, pinch or scroll to
 * zoom; it comes back by itself once you run on. Pure numbers.
 */
import { CX, L, W, U, angDiff, clamp, dirY, goalY, hyp, lerp, type Side } from "./base";

export type CamMode = "close" | "high" | "tv";
export interface CamSee { you: { x: number; y: number; vx: number; vy: number }; ball: { x: number; y: number; z: number; vx: number; vy: number }; team: Side; yours: boolean; charging: boolean; spot?: { x: number; y: number } | null; /** The man your pass would find: worth stepping back a little to see. */ mate?: { x: number; y: number } | null }
/** What your finger or mouse has done to it. */
export interface CamHand { yaw: number; tilt: number; zoom: number; rest: number; held: boolean }
export const newHand = (): CamHand => ({ yaw: 0, tilt: 0, zoom: 1, rest: 9, held: false });
/** px,py,pz: where it is; lx,ly,lz: what it looks at (pitch x, y, height). heading: the way "up" on your stick means. */
export interface Cam { px: number; py: number; pz: number; lx: number; ly: number; lz: number; fov: number; heading: number; ready: boolean; mode: CamMode | "wide"; shake: number; yaw: number; kick?: number; f?: { x: number; y: number; d: number; t: number; a: number } }
export const newCam = (): Cam => ({ px: CX, py: L / 2 + 14, pz: 7, lx: CX, ly: L / 2, lz: 1, fov: 50, heading: -Math.PI / 2, ready: false, mode: "close", shake: 0, yaw: 0, kick: 0 });

export function stepCam(c: Cam, s: CamSee, mode: CamMode, aspect: number, dt: number, hand: CamHand) {
  const { you, ball: b } = s, f = dirY(s.team), gy = goalY(s.team), tall = aspect < 0.9, up = f < 0 ? -Math.PI / 2 : Math.PI / 2;
  // your own look round fades once you let go and get moving
  hand.rest += dt; if (!hand.held && hand.rest > 2.6 && hyp(you.vx, you.vy) > 2.5) { const k = Math.exp(-dt * 1.4); hand.yaw *= k; hand.tilt *= k; }
  const u = U(s.team, you.y), close = clamp((u - 62) / 36, 0, 1), side = mode === "tv";
  let base = side ? Math.PI : up;
  if (!side) { const way = Math.atan2(CX - you.x, Math.max(10, Math.abs(gy - you.y))) * lerp(0.1, 0.55, close); base += f < 0 ? way : -way; if (s.spot) base = Math.atan2(gy - s.spot.y, CX - s.spot.x) * 0.7 + up * 0.3; }
  const want = base + hand.yaw, hx = Math.cos(want), hy = Math.sin(want), rx = -hy, ry = hx;
  // the ball, but never let one a mile away drag the camera into the sky
  let bx = b.x - you.x, by = b.y - you.y; const bd = hyp(bx, by), far = 36; if (bd > far) { bx *= far / bd; by *= far / bd; }
  const bf = bx * hx + by * hy, br = bx * rx + by * ry, w = s.yours ? 0.25 : 0.5;
  const ahead = s.yours ? (side ? 0 : lerp(7, 4.2, close)) : side ? 0 : clamp(3 - Math.max(0, bf) * 0.2, 0, 3);
  const Ff = bf * w + ahead + (side ? 0 : 0), Fr = br * w + (side && s.yours ? 5 : 0), fov = side ? 34 : tall ? 56 : 45, tn = Math.tan(fov * Math.PI / 360);
  let D = (side ? 34 : mode === "high" ? 30 : 21) * (tall ? 1.05 : 1), th = side ? 0.5 : mode === "high" ? 0.72 : 0.47; const D0 = D, xm = 0.8, top = 0.66, bot = -0.52;
  for (let i = 0; i < 34; i++) {
    const c0 = Math.cos(th), s0 = Math.sin(th); let ok = true;
    for (const [pf, pr] of [[0, 0], [bf, br]]) { const df = pf - Ff, dr = pr - Fr, dep = D + df * c0; if (dep < 3) { ok = false; break; } const sy = df * s0 / dep / tn, sx = dr / dep / (tn * aspect); if (Math.abs(sx) > xm || sy > top || sy < bot) { ok = false; break; } }
    if (ok || D > 62) break; D += 1.5; if (!side) th = Math.min(0.86, th + 0.018);
  }
  if (s.mate && s.yours && !s.charging && D < 33) { // a step or two back for him, never a leap
    const mx = s.mate.x - you.x, my = s.mate.y - you.y, mf = mx * hx + my * hy, mr = mx * rx + my * ry, most = Math.max(D, D0 + 11);
    while (D < most) { const c0 = Math.cos(th), s0 = Math.sin(th), df = mf - Ff, dr = mr - Fr, dep = D + df * c0; if (dep > 3) { const sy = df * s0 / dep / tn, sx = dr / dep / (tn * aspect); if (Math.abs(sx) < 0.9 && sy > -0.8 && sy < 0.85) break; } D += 1; if (!side) th = Math.min(0.62, th + 0.01); }
  }
  D *= hand.zoom; th = clamp(th + hand.tilt, 0.16, 1.25);
  const tx = you.x + hx * Ff + rx * Fr, ty = you.y + hy * Ff + ry * Fr;
  let q = c.f; if (!q || !c.ready || hyp(tx - q.x, ty - q.y) > 45) q = c.f = { x: tx, y: ty, d: D, t: th, a: want };
  // follow you closely, widen quickly, close in slowly: it never lurches
  const e = (r: number) => 1 - Math.exp(-dt * r); q.x += (tx - q.x) * e(5.2); q.y += (ty - q.y) * e(5.2); q.d += (D - q.d) * e(D > q.d ? 3.4 : 1.5); q.t += (th - q.t) * e(hand.held ? 14 : 2.4); q.a += angDiff(q.a, want) * e(hand.held ? 16 : 1.9);
  const ax = Math.cos(q.a), ay = Math.sin(q.a), sp = s.yours ? clamp(hyp(you.vx, you.vy) - 6, 0, 3) : 0; c.kick = (c.kick ?? 0) * Math.exp(-dt * 7);
  c.lx = q.x; c.ly = q.y; c.lz = 0.6; c.px = q.x - ax * Math.cos(q.t) * q.d; c.py = q.y - ay * Math.cos(q.t) * q.d; c.pz = 0.6 + Math.sin(q.t) * q.d;
  // over the stands, never inside them
  const out = Math.max(Math.abs(c.px - CX) - W / 2, -c.py, c.py - L) - 7.5; if (out > 0) c.pz = Math.max(c.pz, 2.6 + out * 0.62);
  const fv = fov + sp * 1.3 - c.kick * 5 - (s.charging ? 2.5 : 0); c.fov = c.ready ? c.fov + (fv - c.fov) * e(7) : fv; c.heading = q.a; c.yaw = q.a - up; c.ready = true; c.mode = mode; c.shake = Math.max(0, c.shake - dt * 2.4);
}

/** The stick on the screen (right, down) → a way on the pitch. */
export function stickWay(heading: number, sx: number, sy: number) { const c = Math.cos(heading), s = Math.sin(heading); return { x: -s * sx - c * sy, y: c * sx - s * sy }; }

export type ReplayCam = "boots" | "keeper" | "net" | "tv" | "side";
export const REPLAY_CAMS: ReplayCam[] = ["net", "side", "keeper", "boots"];
/** HERO REPLAY: the same goal from the boots, the keeper's eyes, behind the net. */
export function replayCam(c: Cam, kind: ReplayCam, b: { x: number; y: number; z: number }, who: { x: number; y: number; face: number }, gk: { x: number; y: number }, team: Side, dt: number, first: boolean) {
  const gy = goalY(team), f = dirY(team); let px: number, py: number, pz: number, lx = b.x, ly = b.y, lz = b.z, fov = 42;
  if (kind === "boots") { const a = who.face; px = who.x - Math.cos(a) * 2.6 - Math.sin(a) * 1.1; py = who.y - Math.sin(a) * 2.6 + Math.cos(a) * 1.1; pz = 0.45; fov = 55; }
  else if (kind === "keeper") { px = gk.x; py = gk.y + f * 2.4; pz = 2.3; lz = Math.max(0.6, b.z * 0.6); fov = 60; if (hyp(b.x - gk.x, b.y - gk.y) < 5 || (b.y - gk.y) * f > 0) { lx = gk.x; ly = gk.y - f * 6; lz = 0.9; } }
  else if (kind === "net") { px = CX + (b.x < CX ? 2.6 : -2.6); py = gy + f * 1.15; pz = 1.9; fov = 62; }
  else if (kind === "side") { const s = who.x < CX ? -1 : 1; px = clamp(who.x + s * 9, -6, 74); py = lerp(who.y, gy, 0.35); pz = 2.4; fov = 40; }
  else { px = CX + 38; py = b.y; pz = 16; fov = 30; }
  const k = first ? 1 : 1 - Math.exp(-dt * 7), kp = first ? 1 : 1 - Math.exp(-dt * (kind === "boots" ? 5 : 3));
  c.px += (px - c.px) * kp; c.py += (py - c.py) * kp; c.pz += (pz - c.pz) * kp; c.lx += (lx - c.lx) * k; c.ly += (ly - c.ly) * k; c.lz += (lz - c.lz) * k; c.fov = fov; c.heading = Math.atan2(c.ly - c.py, c.lx - c.px); c.ready = true;
}
