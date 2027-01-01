/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * LIVE MATCH: LEGS THAT REACH THE BALL (from Leo's dribbling). First it is
 * decided where each foot goes: behind the ball for a touch, round it for a
 * stepover, past it for a planted foot, otherwise where the run has it. Then the
 * hip drops if it must, and hip and knee bend so the foot is really there.
 * Only for the man you play, and your friend's. Only the picture: the match never reads it.
 */
import { BALL_R, CX, angDiff, clamp, hyp, smooth, speedOf, type Ball, type Man } from "./base";
import { AT, AWAY, MOVE, PUSH, TRICKS, type Feet } from "./feet";

/** One man's feet, as the picture needs them. show: what a stick holds just now (a way on the pitch). wind: how far back his kicking leg is, 0..1. */
export interface Stepping { id: number; f: Feet; show?: { i: number; plant: boolean; a: number } | null; wind?: number }
interface Goal { x: number; y: number; z: number; rate: number; out: number; toe: number; w: number }
const SIDE = ["Left", "Right"], ANKLE = 0.1;

/** Two bones from root to target, the knee towards pole. Returns where the knee goes. */
export function knee(V: any, root: any, target: any, pole: any, l1: number, l2: number, out: any) {
  const d0 = V.subVectors(target, root).length(), d = clamp(d0, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.004); V.normalize(); if (d !== d0) target.copy(root).addScaledVector(V, d);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), side = Math.sqrt(Math.max(0, l1 * l1 - along * along)), k = pole.dot(V); out.copy(pole).addScaledVector(V, -k).normalize().multiplyScalar(side).addScaledVector(V, along).add(root); return out;
}

export class Legs {
  private at: any[]; private w = [0, 0]; private drop = 0; private rest: any[]; private v: any[]; private q: any[]; private out = [0, 0]; private toe = [0, 0];
  /** How far the touching foot is from the ball (m), for checking. */ near = 9; on = false;
  constructor(private T: any, private p: any) {
    this.at = [0, 1].map(() => new T.Vector3()); this.v = Array.from({ length: 9 }, () => new T.Vector3()); this.q = Array.from({ length: 5 }, () => new T.Quaternion());
    // how a foot lies flat on the floor, seen from his body: from the pose the model was made in
    this.rest = SIDE.map((s) => { const q = new T.Quaternion(); for (let o = p.bones[`${s}Foot`]; o && o !== p.root; o = o.parent) q.premultiply(p.rest.get(o)?.[1] ?? o.quaternion); return q; });
  }
  private goal(i: number, m: Man, s: Stepping, b: Ball): Goal | null {
    const F = s.f, sp = speedOf(m), fx = Math.cos(m.face), fy = Math.sin(m.face), sd = i ? 1 : -1, near = hyp(b.x - m.x, b.y - m.y) < 1.5 && b.z < 0.7;
    const g = (x: number, y: number, z: number, rate: number, out = 0, toe = 0, w = 1): Goal => ({ x, y, z, rate, out, toe, w });
    // against the ball, pushing it this way: with the toes going forward, with the side of the foot going across
    const behind = (a: number, rate: number, w = 1) => { const e = angDiff(m.face, a), c = Math.cos(e), off = BALL_R + 0.055 + Math.max(0, c) * 0.125, inside = Math.sin(e) * sd < -0.3; return g(b.x - Math.cos(a) * off, b.y - Math.sin(a) * off, ANKLE + 0.015 + Math.max(0, c) * 0.03, rate, inside ? 0.85 : Math.abs(Math.sin(e)) > 0.3 ? -0.35 : 0, Math.max(0, c) * 0.25, w); };
    if (near && F.on === PUSH && F.i === i) return Math.abs(angDiff(m.face, F.a)) > 2.2 ? g(b.x, b.y, BALL_R * 2 + 0.06, 45, 0, 0.3) : behind(F.a, 45);
    if (near && F.on === MOVE) {
      const gx = Math.cos(F.f), gy = Math.sin(F.f), rx = -gy * F.dir, ry = gx * F.dir, t = F.t;
      switch (TRICKS[F.k]) {
        case "chop": return F.i === i ? behind(Math.atan2(ry, rx), 45) : g(m.x + gx * 0.45 + rx * 0.16, m.y + gy * 0.45 + ry * 0.16, ANKLE + Math.max(0, 0.1 - t), 30);
        case "croqueta": return F.i === i ? behind(Math.atan2(ry - gy * -0.4, rx + gx * 0.4), 45) : null;
        case "elastico": return F.i === i ? behind(Math.atan2(ry, rx), 45) : null;
        case "rainbow": { const late = t >= 0.17, k = i && !late ? 0.19 : -0.19; return g(b.x + gx * k, b.y + gy * k, i ? Math.max(ANKLE, b.z) : late ? 0.35 : ANKLE, 40, 0, i ? 0 : 0.5); }
      }
    }
    if (near && F.on === AWAY && F.t < 0.1 && F.i === i && F.job > 1) return behind(Math.atan2(b.vy, b.vx), 45); // follows it through
    if (F.over < 0.36 && F.i === i && near) { const u = smooth(F.over / 0.36), a = m.face + sd * (-2.5 + 4.2 * u); return g(b.x + Math.cos(a) * 0.33, b.y + Math.sin(a) * 0.33, ANKLE + 0.07 + Math.max(0, Math.cos(a - m.face)) * 0.16, 26, 0.3); }
    if (s.show && s.show.i === i && near) { const a = s.show.a; return s.show.plant ? g(m.x + fx * 0.5 - fy * 0.13 * sd, m.y + fy * 0.5 + fx * 0.13 * sd, ANKLE, 20) : g(b.x + Math.cos(a) * 0.31, b.y + Math.sin(a) * 0.31, ANKLE + 0.05 + Math.max(0, Math.cos(a - m.face)) * 0.12, 22, 0.3); }
    if (i === 1 && s.wind && s.wind > 0 && near) { const k = clamp(1 - (sp - 1.5) / 3, 0, 1); if (k > 0) return g(m.x - fx * (0.12 + 0.42 * s.wind) - fy * 0.16, m.y - fy * (0.12 + 0.42 * s.wind) + fx * 0.16, ANKLE + 0.1 + 0.36 * s.wind, 14, 0.1, 0.6, k); }
    // the running touch: his right foot comes through as the ball comes back to him
    if (i === 1 && near && F.on === AT && sp > 0.7 && !m.shield) { const u = F.ph > Math.PI ? F.ph - Math.PI * 2 : F.ph, w = u < 0 ? smooth((u + 1.5) / 0.9) : 1 - smooth((u - 0.35) / 0.8); if (w > 0.01) { const q = behind(m.face, 40, w); const late = clamp((-0.15 - u) / 1.35, 0, 1) * 0.32 - 0.05 - clamp((sp - 5) / 3, 0, 1) * 0.09; /* the quicker he goes, the further he stretches for it */ q.x -= fx * late; q.y -= fy * late; return q; } }
    return null;
  }
  /** After his clips have posed him and he has been put in his place. */
  fit(m: Man, s: Stepping | null, b: Ball, sy: number, dt: number) {
    const { T, p } = this, [hip, kn, an, tg, pole, dir, tmp, k1, toe] = this.v, [pq, dq, rq, fq, wq] = this.q, goals = [0, 1].map((i) => (s ? this.goal(i, m, s, b) : null));
    for (const i of [0, 1]) { const w = goals[i]?.w ?? 0; this.w[i] = w > this.w[i] ? this.w[i] + (w - this.w[i]) * (1 - Math.exp(-dt * 38)) : this.w[i] + (w - this.w[i]) * (1 - Math.exp(-dt * 16)); if (this.w[i] < 0.01 && !goals[i]) this.w[i] = 0; }
    this.near = 9; this.on = this.w[0] > 0 || this.w[1] > 0 || this.drop > 0.002; if (!this.on) { this.drop = 0; return; }
    p.root.updateMatrixWorld(true); const sp = speedOf(m), ank = [new T.Vector3(), new T.Vector3()], want = [new T.Vector3(), new T.Vector3()]; let need = 0;
    for (const i of [0, 1]) {
      const g = goals[i]; p.bones[`${SIDE[i]}Foot`].getWorldPosition(ank[i]); if (this.w[i] === 0) { this.at[i].copy(ank[i]); want[i].copy(ank[i]); continue; }
      if (g) { if (this.at[i].distanceTo(ank[i]) > 1.6) this.at[i].copy(ank[i]); tg.set(g.x - CX, g.z * sy, g.y); dir.subVectors(tg, this.at[i]); const d = dir.length(), st = Math.min(d, (g.rate + sp) * dt); if (d > 1e-5) this.at[i].addScaledVector(dir, st / d); this.out[i] += (g.out - this.out[i]) * (1 - Math.exp(-dt * 25)); this.toe[i] += (g.toe - this.toe[i]) * (1 - Math.exp(-dt * 25)); }
      else { this.at[i].x += m.vx * dt; this.at[i].z += m.vy * dt; }
      want[i].copy(ank[i]).lerp(this.at[i], this.w[i]);
      p.bones[`${SIDE[i]}UpLeg`].getWorldPosition(hip); p.bones[`${SIDE[i]}Leg`].getWorldPosition(kn); const r = hip.distanceTo(kn) + kn.distanceTo(ank[i]) - 0.01, h = Math.hypot(want[i].x - hip.x, want[i].z - hip.z), up = Math.sqrt(Math.max(0.05, r * r - Math.min(h * h, r * r * 0.9))); need = Math.max(need, (hip.y - want[i].y - up) * this.w[i]);
    }
    // not far enough down to reach it: he sinks a little
    this.drop += (clamp(need, 0, 0.19) - this.drop) * (1 - Math.exp(-dt * (need > this.drop ? 24 : 9))); p.root.position.y -= this.drop; p.root.updateMatrixWorld(true); p.root.getWorldQuaternion(rq);
    const bend = (bone: any, from: any, to: any, a: any) => { dir.subVectors(from, a).normalize(); tmp.subVectors(to, a).normalize(); dq.setFromUnitVectors(dir, tmp); bone.parent.getWorldQuaternion(pq); wq.copy(pq).invert().multiply(dq).multiply(pq); bone.quaternion.premultiply(wq); bone.updateMatrixWorld(true); };
    for (const i of [0, 1]) {
      const up = p.bones[`${SIDE[i]}UpLeg`], lo = p.bones[`${SIDE[i]}Leg`], ft = p.bones[`${SIDE[i]}Foot`]; up.getWorldPosition(hip); lo.getWorldPosition(kn); ft.getWorldPosition(an); ft.getWorldQuaternion(fq); const l1 = hip.distanceTo(kn), l2 = kn.distanceTo(an);
      // the knee keeps pointing the way the run had it, and never backwards
      tg.copy(want[i]); dir.subVectors(an, hip).normalize(); pole.subVectors(kn, hip); pole.addScaledVector(dir, -pole.dot(dir)); tmp.set(0.1 * (i ? -1 : 1), 0, 1).applyQuaternion(rq); if (pole.length() < 0.03 || pole.dot(tmp) < 0) pole.copy(tmp); else pole.normalize().lerp(tmp, 0.35 + 0.4 * this.w[i]); pole.normalize();
      knee(toe, hip, tg, pole, l1, l2, k1); bend(up, kn, k1, hip); lo.getWorldPosition(kn); ft.getWorldPosition(an); bend(lo, an, tg, kn);
      // and the foot lies as it should: flat, or pointed, turned out to use the inside
      if (this.w[i] > 0) { const yaw = (i ? -1 : 1) * this.out[i]; dq.setFromAxisAngle(tmp.set(0, 1, 0), yaw); wq.setFromAxisAngle(tmp.set(1, 0, 0), this.toe[i]); pq.copy(rq).multiply(dq).multiply(wq).multiply(this.rest[i]); fq.slerp(pq, this.w[i]); }
      ft.parent.getWorldQuaternion(pq); ft.quaternion.copy(pq.invert().multiply(fq)); ft.updateMatrixWorld(true);
      if (s && goals[i] && this.w[i] > 0.9) { p.bones[`${SIDE[i]}ToeBase`]?.getWorldPosition(toe); ft.getWorldPosition(an); tmp.set(b.x - CX, b.z, b.y); this.near = Math.min(this.near, tmp.distanceTo(toe) - BALL_R, tmp.distanceTo(an) - BALL_R); }
    }
  }
}
