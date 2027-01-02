/** How the playground's own toys are drawn. The rules are in lib/toss/toys/playground.ts; the shapes in playground/toys.glb. */
import * as T from "three";
import { type Bell, type Carousel, type Doors, DOORS, type Hoop, type Hopper, type Lights, type Lost, type Mat, type Pigeons, type Ring, type Seesaw, SIZES as Z, type Swing } from "../../../../lib/toss/toys/playground";
import type { ToyBody } from "../../../../lib/toss/toybody";
import type { ToyOf } from "../../../../lib/toss/types";
import { FILM, LIGHT } from "../../scene/glsl";
import { frameIn, frameOut, type Kit, type Painters, part, type Pose, type Round, shadowy, turned, View } from "../../scene/toys";

const DEG = Math.PI / 180, at4 = (p: readonly number[], up: number, r: number): Round => [p[0], p[1] + up, p[2], r];
const loose = (kit: Kit, name: string) => { const g = part(kit, name); g.matrixAutoUpdate = false; return g; };
/** Toys that are one or more parts, each on its own frame. */
abstract class Framed extends View { protected parts: T.Group[] = []; between(a: Pose, b: Pose, k: number, out: Pose = []): Pose { for (let i = 0; i < b.length; i += 12) { const f = turned(a.slice(i, i + 12), b.slice(i, i + 12), k); for (let j = 0; j < 12; j++) out[i + j] = f[j]; } return out; } show(p: Pose) { this.parts.forEach((g, i) => frameIn(g, p, i * 12)); } }

/** The hoop's string net: hangs from the ring, pushed about by what falls through it. */
export function netOf(kit: Kit): T.Mesh {
  const q = Z.hoop, nu = 36, nv = 10, P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (i / nu) * Math.PI * 2, t = j / nv, r = q.rim * (1 - 0.42 * t + 0.10 * Math.sin(t * Math.PI) * -1); P.push(Math.cos(a) * r, -t * q.net - 0.02, Math.sin(a) * r); U.push(i / nu, t); if (i < nu && j < nv) { const k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = kit.own("hoopnet", () => new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { ...kit.u, uPush: { value: new T.Vector3() } }, vertexShader: `uniform vec3 uPush; varying vec3 vP, vN; varying vec2 vUv; void main() { vUv = uv; float t = uv.y; vec3 p = position; p.xz += uPush.xz * t * t * .8; p.y += clamp(uPush.y, -.3, .3) * t * .8; p.xz *= 1. + clamp(-uPush.y, -.2, .35) * .5 * t; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; varying vec2 vUv;
void main() { float row = vUv.y * 5.; vec2 q = vec2(vUv.x * 12. + row * .5, vUv.x * 12. - row * .5), w = fwidth(q), k = .5 - abs(fract(q) - .5); float th = .055 + .03 * step(.93, vUv.y); vec2 c = clamp((th + w * .5 - k) / max(w, vec2(1e-4)), 0., 1.) * min(vec2(1.), th * 2. / max(w, vec2(1e-4))); float alpha = clamp(max(c.x, c.y), 0., 1.); if (alpha < .01) discard; vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; vec3 col = vec3(.78, .79, .80) * (allRound(n) * .9 + uSunK * sunAt(vP) * (.30 + .5 * max(dot(n, uSunDir), 0.))); col = air(col, vP);
#ifdef DIRECT
  col = film(col);
#else
  col = squeeze(col);
#endif
  gl_FragColor = vec4(col, alpha); }` }));
  const o = new T.Mesh(g, m); o.renderOrder = 5; o.userData.own = true; return o;
}

class HoopView extends View {
  private push: T.Vector3;
  constructor(kit: Kit, t: ToyOf<"hoop">) { super(t.id); const g = new T.Group(), b = part(kit, "hoop.body"), n = netOf(kit); g.position.set(t.at[0], t.at[1] + t.h, t.at[2]); g.rotation.y = t.yaw * DEG; this.push = (n.material as T.ShaderMaterial).uniforms.uPush.value; const c = Math.cos(t.yaw * DEG), s = Math.sin(t.yaw * DEG); this.turn = [c, s]; g.add(b, n); g.scale.setScalar(t.k ?? 1); this.group.add(g); }
  private turn: [number, number];
  read(b: ToyBody) { const { net } = b as Hoop; return [net.x, net.y, net.z]; }
  show(p: Pose) { const [c, s] = this.turn; this.push.set(p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c); }
}
class SeesawView extends View {
  private plank: T.Group; private ice: T.Group;
  constructor(kit: Kit, t: ToyOf<"seesaw">) { super(t.id); this.plank = loose(kit, "seesaw.plank"); const f = new T.Group(); this.ice = part(kit, "seesaw.ice"); f.add(part(kit, "seesaw.foot"), this.ice); f.position.set(...t.at); f.rotation.y = t.yaw * DEG; this.group.add(this.plank, f); }
  between(a: Pose, b: Pose, k: number, out: Pose = []) { turned(a, b, k, out); out[12] = b[12]; return out; }
  read(b: ToyBody) { const o: Pose = [], s = b as Seesaw; frameOut(s.f, o); o.push(s.stage); return o; }
  show(p: Pose) { frameIn(this.plank, p, 0); this.ice.visible = p[12] < 2; }
}
class CarouselView extends View {
  private spin = new T.Group(); private pot: T.Group | null = null;
  constructor(kit: Kit, t: ToyOf<"carousel">) { super(t.id); this.spin.add(part(kit, "carousel.deck"), part(kit, t.tub === undefined ? "carousel.rails" : "carousel.wheel")); if (t.tub !== undefined) { this.pot = part(kit, "tub"); this.pot.scale.set(0.42 / 0.27, 0.36 / 0.32, 0.42 / 0.27); /* a big one: it is a long way off */ this.pot.position.set(Z.tub.out, Z.carousel.h + 0.02, 0); this.spin.add(this.pot); } this.group.position.set(...t.at); this.group.add(this.spin); }
  read(b: ToyBody) { return [(b as Carousel).a]; }
  show(p: Pose) { this.spin.rotation.y = p[0]; }
}
class SwingView extends View {
  private seat: T.Group;
  constructor(kit: Kit, t: ToyOf<"swing">) { super(t.id); const g = new T.Group(); g.position.set(...t.at); g.rotation.y = t.yaw * DEG; this.seat = part(kit, "swing.seat"); this.seat.position.y = Z.swing.frame; g.add(part(kit, "swing.frame"), this.seat); this.group.add(g); }
  read(b: ToyBody) { return [(b as Swing).ang]; }
  show(p: Pose) { this.seat.rotation.x = p[0]; }
}
class HopperView extends View {
  private b: T.Group;
  constructor(kit: Kit, t: ToyOf<"hopper">) { super(t.id); this.b = part(kit, "hopper"); this.b.rotation.y = 0.12; this.group.position.set(...t.at); this.group.add(this.b); }
  read(b: ToyBody) { return [(b as Hopper).dip]; }
  show(p: Pose) { const d = Math.max(-0.12, Math.min(0.3, p[0] * 2.4)); this.b.scale.set(1 + d * 0.5, 1 - d, 1 + d * 0.5); }
}
class BellView extends Framed {
  constructor(kit: Kit, t: ToyOf<"bell">) { super(t.id); const a = part(kit, "bell.arm"); a.position.set(t.at[0], t.at[1] + Z.bell.drop, t.at[2]); a.rotation.y = t.yaw * DEG; this.parts = [loose(kit, "bell")]; this.group.add(a, ...this.parts); }
  read(b: ToyBody) { const o: Pose = []; frameOut((b as Bell).f, o); return o; }
}
class DoorsView extends Framed {
  constructor(kit: Kit, t: ToyOf<"doors">) { super(t.id); this.parts = [loose(kit, "door.l"), loose(kit, "door.r")]; this.group.add(...this.parts); }
  read(b: ToyBody) { const o: Pose = []; for (const f of (b as Doors).leaves) frameOut(f, o); return o; }
}
class MatView extends View {
  constructor(kit: Kit, t: ToyOf<"mat">) { super(t.id); const g = part(kit, t.leaves ? "leaves" : "mat"); g.position.set(...t.at); g.rotation.y = t.yaw * DEG; if (t.leaves) g.scale.set(t.w, 1, t.d); this.group.add(g); this.group.visible = t.at[1] > -1; }
  read(_b: ToyBody) { void (_b as Mat); return []; }
}
class LostView extends Framed { constructor(kit: Kit, t: ToyOf<"lost">) { super(t.id); this.parts = [loose(kit, "lost")]; this.group.add(...this.parts); } read(b: ToyBody) { const o: Pose = []; frameOut((b as Lost).f, o); return o; } }
class RingView extends Framed { constructor(kit: Kit, t: ToyOf<"ring">) { super(t.id); this.parts = [loose(kit, "ring")]; this.group.add(...this.parts); } read(b: ToyBody) { const o: Pose = []; frameOut((b as Ring).f, o); return o; } }

/** Pigeons: they potter and peck, and go up all at once in a clatter. `p[0]`: how long ago they went (-1 = still here). */
class PigeonsView extends View {
  private birds: { g: T.Group; l: T.Group; r: T.Group; fold: T.Group; at: T.Vector3; k: number }[];
  private time: T.IUniform;
  constructor(kit: Kit, t: ToyOf<"pigeons">) {
    super(t.id); this.time = kit.u.uTime; this.birds = t.spots.map((a, i) => { const g = new T.Group(), l = part(kit, "pigeon.l"), r = part(kit, "pigeon.r"), fold = part(kit, "pigeon.fold"); for (const [w, s] of [[l, -1], [r, 1]] as const) w.position.set(s * 0.045, 0.13, 0.01); g.add(part(kit, "pigeon.body"), l, r, fold); this.group.add(g); return { g, l, r, fold, at: new T.Vector3(...a), k: i }; });
  }
  read(b: ToyBody) { return [(b as Pigeons).age]; }
  show(p: Pose) {
    const age = p[0], t = this.time.value as number; for (const b of this.birds) {
      const k = b.k * 2.399, late = b.k * 0.05, a = age < 0 ? -1 : age - late, fly = a > 0; b.l.visible = b.r.visible = fly; b.fold.visible = !fly; b.g.visible = a < 3.2;
      if (!fly) { const w = t * 0.9 + k, peck = Math.max(0, Math.sin(w * 1.7)) ** 8; b.g.position.copy(b.at); b.g.position.x += Math.sin(w * 0.31) * 0.07; b.g.rotation.set(peck * 0.55, k + Math.sin(w * 0.4) * 0.5, 0); continue; }
      const dir = k * 0.55 + 2.2, s = Math.min(a, 0.5) * 0.9 + Math.max(0, a - 0.5) * 4.2; b.g.position.set(b.at.x + Math.cos(dir) * s * 0.8, b.at.y + a * 2.3 + a * a * 0.35, b.at.z - Math.abs(Math.sin(dir)) * s * 0.6); b.g.rotation.set(-0.45, Math.atan2(Math.cos(dir), -Math.abs(Math.sin(dir))), 0); const f = Math.sin(a * 52 + k) * 1.05 + 0.15; b.l.rotation.z = f * -1; b.r.rotation.z = f;
    }
  }
}
/** The lights have no shape of their own: they turn the baked lamplight up and down. */
class LightsView extends View { constructor(private kit: Kit, t: ToyOf<"lights">) { super(t.id); } read(b: ToyBody) { return [(b as Lights).k]; } show(p: Pose) { const k = p[0]; this.kit.u.uLamp.value = k <= 0 ? 0 : k < 0.5 ? (Math.sin(k * 90) > 0.1 ? 0.75 : 0.12) : 0.8 + 0.2 * k; } dispose() { this.kit.u.uLamp.value = 1; super.dispose(); } }

const with_ = <V extends View>(v: V, size: Round[], foot: Round | null = null, stand = foot): V => { v.size = size; v.foot = foot; v.stand = stand ? [stand[0], stand[1], stand[2]] : null; return v; };
export const PLAYGROUND_VIEWS: Painters = {
  hoop: (k, t) => { const y = t.yaw * DEG, b = -Z.hoop.reach - Z.hoop.back, x = t.at[0] + Math.sin(y) * b, z = t.at[2] + Math.cos(y) * b; return with_(new HoopView(k, t), [at4(t.at, t.h, 0.95), [x, 0.8, z, 0.5]], [x, z, 0.05, 0.6]); },
  seesaw: (k, t) => with_(new SeesawView(k, t), [at4(t.at, 0.5, 1.45)], [t.at[0], t.at[2], 0.2, 0.4]), carousel: (k, t) => with_(new CarouselView(k, t), [at4(t.at, 0.5, 1.35)], [t.at[0], t.at[2], Z.carousel.r - 0.03, 0.34]),
  swing: (k, t) => with_(new SwingView(k, t), [at4(t.at, 0.8, 1.35), at4(t.at, 2.0, 1.1)]), hopper: (k, t) => with_(new HopperView(k, t), [at4(t.at, 0.4, 0.6)], [t.at[0], t.at[2], 0.2, 0.6]),
  bell: (k, t) => with_(new BellView(k, t), [at4(t.at, 0, 0.45)]), doors: (k, t) => with_(new DoorsView(k, t), [[(DOORS.x[0] + DOORS.x[1]) / 2, 1, DOORS.z, 1.4]]), lights: (k, t) => new LightsView(k, t),
  mat: (k, t) => with_(new MatView(k, t), t.at[1] < -1 ? [] : [at4(t.at, 0.1, Math.max(t.w, t.d) * 0.6)]), lost: (k, t) => with_(new LostView(k, t), [at4(t.at, 0, 0.3)]), ring: (k, t) => with_(new RingView(k, t), [at4(t.at, 0, 0.6)]),
  pigeons: (k, t) => with_(new PigeonsView(k, t), t.spots.map((a) => at4(a, 0.15, 0.3))),
};
