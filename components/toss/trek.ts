/** Flies one way of a join (lib/toss/joins.ts): the ball along its hops, the camera through its places. It only knows time. */
import * as T from "three";
import type { Eye, Way } from "../../lib/toss/joins";
import { ALL_SHARP } from "./director";
import { inShot, smooth } from "./rig";
import type { Shot } from "./scene/stage";

type V = { x: number; y: number; z: number };
const vec = (p: readonly number[]) => new T.Vector3(p[0], p[1], p[2]);
interface Key { u: number; at: T.Vector3; by: boolean; look: T.Vector3 | null; hold: number; fov: number }

export class Trek {
  t = 0; readonly secs: number; readonly p: T.Vector3; /** how fast it turns over, for the picture of the ball */ spin = 0; private keys: Key[]; private from: T.Vector3; private road: T.CatmullRomCurve3 | null = null; private was = new T.Vector3(); private B = new T.Vector3();
  /** `start`: the picture now; `ball`: where it is now; `end`: the picture it must finish on. `carry`: puts the toy it rides on at a place, and says where that leaves the ball. */
  constructor(readonly way: Way, start: Shot | null, ball: V, private end: Shot | null, private carry?: { from: V; to: (at: T.Vector3) => V }) {
    this.from = way.from ? vec(way.from) : new T.Vector3(ball.x, ball.y, ball.z); this.p = this.from.clone(); this.was.copy(this.p); this.secs = way.drives?.secs ?? way.hops.reduce((n, h) => n + h.secs, 0);
    if (way.drives && carry) this.road = new T.CatmullRomCurve3([new T.Vector3(carry.from.x, carry.from.y, carry.from.z), ...way.drives.path.map(vec)], false, "centripetal");
    const key = (e: Eye, fov: number): Key => ({ u: e.u, at: vec(e.at), by: !!e.by, look: e.look ? vec(e.look) : null, hold: e.hold ?? 0, fov: e.fov ?? fov }), whole = (s: Shot, u: number): Key => ({ u, at: s.at.clone(), by: false, look: s.look.clone(), hold: 1, fov: s.fov });
    this.keys = [...(start ? [whole(start, 0)] : []), ...way.eyes.map((e) => key(e, start?.fov ?? end?.fov ?? 60)), ...(end ? [whole(end, 1)] : [])];
  }
  get done() { return this.t >= this.secs; }
  /** The ball, `t` seconds in. */
  private ball(t: number, out: T.Vector3) {
    if (this.road && this.carry) { const u = Math.min(1, t / this.secs), b = this.carry.to(this.road.getPointAt(Math.min(1, u * u * (1.6 - 0.6 * u)))); return out.set(b.x, b.y, b.z); }
    let a = this.from, left = t; for (const h of this.way.hops) { const b = vec(h.to); if (left >= h.secs) { left -= h.secs; a = b; continue; } const k = left / h.secs, e = h.pace === "in" ? k * k * (1.5 - 0.5 * k) : h.pace === "out" ? 1 - (1 - k) ** 2 : k; out.copy(a).lerp(b, e); out.y += 4 * (h.h ?? 0) * e * (1 - e); return out; } return out.copy(a);
  }
  /** One place of the camera, seen from where the ball is now. */
  private at(k: Key, out: T.Vector3) { return k.by ? out.copy(this.p).add(k.at) : out.copy(k.at); }
  step(dt: number): Shot {
    this.t = Math.min(this.secs, this.t + dt); this.ball(this.t, this.p); this.spin = dt > 0 ? this.p.distanceTo(this.was) / 0.11 : 0; this.was.copy(this.p); const u = this.t / this.secs, K = this.keys; let i = 0; while (i < K.length - 2 && u > K[i + 1].u) i++;
    const a = K[i], b = K[Math.min(K.length - 1, i + 1)], k = b.u > a.u ? Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u))) : 1, P = (n: number) => this.at(K[Math.min(K.length - 1, Math.max(0, n))], new T.Vector3()), p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), U = (n: number) => K[Math.min(K.length - 1, Math.max(0, n))].u, d = Math.max(1e-3, b.u - a.u);
    const m = (q: T.Vector3, r: T.Vector3, ua: number, ub: number, stop: boolean) => (stop || ub - ua < 1e-3 ? new T.Vector3() : r.clone().sub(q).multiplyScalar(d / (ub - ua))), m1 = m(p0, p2, U(i - 1), U(i + 1), i === 0), m2 = m(p1, p3, U(i), U(i + 2), i + 1 >= K.length - 1), k2 = k * k, k3 = k2 * k;
    const at = p1.multiplyScalar(2 * k3 - 3 * k2 + 1).addScaledVector(m1, k3 - 2 * k2 + k).addScaledVector(p2, -2 * k3 + 3 * k2).addScaledVector(m2, k3 - k2); // one smooth line through all its places, still at both ends
    const e = smooth(k), hold = a.hold + (b.hold - a.hold) * e, L = (x: Key) => x.look ?? this.p, far = Math.max(1, this.B.copy(this.p).sub(at).length()), dir = this.p.clone().sub(at).normalize(), to = L(a).clone().lerp(L(b), a.look && b.look ? e : b.look ? 1 : 0).sub(at).normalize(), look = at.clone().addScaledVector(dir.lerp(to, hold).normalize(), far), s: Shot = { at, look, fov: a.fov + (b.fov - a.fov) * e, sharp: ALL_SHARP, wide: true };
    return u >= 1 && this.end ? this.end : inShot(s, this.p, 0.72, -0.88, 0.8);
  }
}
