/** What the defences do in an attack: the keeper's throwing arm, and the floodlights lit. */
import * as THREE from "three";
import type { Thing } from "@/lib/club/view-api";
import { wx, sit } from "./land";
import type { Model } from "./set";

interface Own extends Model { man: number[]; arm: number[]; rest: Float32Array; k: number }
/** Each keeper gets his own copy of his points, so his arm can move and nobody else's does. */
export function keeperOf(m: Model): Model {
  const own = (g: THREE.BufferGeometry, p: THREE.BufferAttribute) => { const n = new THREE.BufferGeometry(); for (const a in g.attributes) n.setAttribute(a, a === "position" ? p : g.attributes[a]); n.setIndex(g.index); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere; return n; };
  const p = (m.geo.attributes.position as THREE.BufferAttribute).clone(), man: number[] = [], arm: number[] = []; let hi = 0;
  // the man stands in front of the goal line, in the middle; his gloves are the widest part of him
  const his = (i: number) => p.getZ(i) > 0.74 && p.getY(i) > 0.1 && Math.abs(p.getX(i)) < 1.32; for (let i = 0; i < p.count; i++) if (his(i)) { man.push(i); hi = Math.max(hi, p.getY(i)); } const k = (hi - 0.08) / 1.8;
  for (const i of man) if (p.getX(i) > 0.235 * k && p.getY(i) > 0.08 + 1.02 * k && p.getY(i) < 0.08 + 1.42 * k) arm.push(i);
  return { ...m, geo: own(m.geo, p), far: own(m.far, p), man, arm, rest: Float32Array.from(p.array), k } as Own;
}
/** t seconds into a throw (0.6 long): arm back over the head, then through, with a leap. */
export function swing(model: Model, t: number) {
  const m = model as Own; if (!m.arm) return; const p = m.geo.attributes.position as THREE.BufferAttribute, r = m.rest, over = t >= 0.6, a = over ? 0 : t < 0.14 ? -2.5 * (t / 0.14) : t < 0.28 ? -2.5 + 3.3 * ((t - 0.14) / 0.14) : 0.8 * (1 - (t - 0.28) / 0.32), up = over ? 0 : Math.sin(Math.min(1, t / 0.42) * Math.PI) * 0.5, s = Math.sin(a), c = Math.cos(a), sy = 0.08 + 1.25 * m.k, sz = 1 + 0.08 * m.k;
  for (const i of m.man) p.setXYZ(i, r[i * 3], r[i * 3 + 1] + up, r[i * 3 + 2]);
  // swung about the shoulder, reaching out further than the arm hangs so it reads from far up
  for (const i of m.arm) { const x = r[i * 3], y = r[i * 3 + 1] - sy, z = r[i * 3 + 2] - sz, reach = (x - 0.2 * m.k) * Math.min(1, Math.abs(a)); p.setXYZ(i, x - reach * 0.7, sy + y * c - z * s - reach * s * 1.3 + up, sz + y * s + z * c + reach * c * (a > 0 ? 1.3 : -0.2)); }
  p.needsUpdate = true;
}

/** Floodlights in an attack: a star at the lamps and a pool of light on the grass. */
export class Beams {
  readonly group = new THREE.Group(); /** how many buildings were shut when this was laid */ dark = -1;
  private pool: THREE.InstancedMesh; private star: THREE.InstancedMesh; private o = new THREE.Object3D();
  constructor() {
    const look = (pool: boolean) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: pool, blending: THREE.AdditiveBlending,
      vertexShader: pool ? "varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }" : "varying vec2 q; void main(){ q = uv * 2. - 1.; vec4 c = viewMatrix * vec4(instanceMatrix[3].xyz, 1.); c.xy += position.xy * instanceMatrix[0][0]; gl_Position = projectionMatrix * c; }",
      fragmentShader: pool ? "varying vec2 q; void main(){ float r = length(q), d = 1. - smoothstep(.55, 1., r); gl_FragColor = vec4(vec3(1., .90, .60) * d * (.20 + .10 * smoothstep(.5, .93, r)), 1.); }" : "varying vec2 q; void main(){ float r = length(q), d = max(0., 1. - r); float ray = max(0., 1. - abs(q.y) * 14.) * max(0., 1. - abs(q.x)) + max(0., 1. - abs(q.x) * 14.) * max(0., 1. - abs(q.y)); gl_FragColor = vec4(vec3(1., .95, .78) * (d * d * d * 1.1 + ray * ray * .5), 1.); }" });
    this.pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), look(true), 24); this.star = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), look(false), 24); this.pool.renderOrder = 2; this.star.renderOrder = 5; for (const m of [this.pool, this.star]) { m.frustumCulled = false; this.group.add(m); } this.group.visible = false;
  }
  lay(built: Map<string, { t: Thing; m: Model }>, shut: Map<string, unknown>) {
    let n = 0; const o = this.o; this.dark = shut.size; built.forEach(({ t, m }, id) => { if (t.kind !== "floodlight" || shut.has(id) || n >= 24) return; const x = wx(t.x + t.w / 2), z = wx(t.y + t.h / 2), q = m.lamps[0]; if (!q) return; const l = q.map((v) => v * sit(t.kind)); o.position.set(x, 0.22, z); o.scale.setScalar(l[3] * 1.35); o.updateMatrix(); this.pool.setMatrixAt(n, o.matrix); o.position.set(x + 0.2, l[1] + 0.55, z + 0.2); o.scale.setScalar(2.2 + l[3] * 0.16); o.updateMatrix(); this.star.setMatrixAt(n++, o.matrix); });
    built.forEach(({ t, m }, id) => { if (t.kind !== "stadium" || shut.has(id)) return; for (const q of m.lamps) { const l = q.map((v) => v * sit(t.kind)); if (l[1] < 5 || n >= 24) continue; const x = wx(t.x + t.w / 2) + l[0], z = wx(t.y + t.h / 2) + l[2]; o.position.set(x * 0.35 + wx(t.x + t.w / 2) * 0.65, 0.3, z * 0.35 + wx(t.y + t.h / 2) * 0.65); o.scale.setScalar(6); o.updateMatrix(); this.pool.setMatrixAt(n, o.matrix); o.position.set(x, l[1] + 0.4, z); o.scale.setScalar(4.4); o.updateMatrix(); this.star.setMatrixAt(n++, o.matrix); } });
    for (const m of [this.pool, this.star]) { m.count = n; m.instanceMatrix.needsUpdate = true; } this.group.visible = n > 0;
  }
  dispose() { for (const m of [this.pool, this.star]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } }
}
