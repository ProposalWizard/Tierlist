/** The same footballers as on the map (tools/royale/people.py), alive: ten parts, posed by sums. */
import * as THREE from "three";
import { asset } from "../asset";
import { depth, hull, ink, line } from "./ink";
interface Kind { J: Record<"body" | "head" | "arm" | "fore" | "leg" | "shin", [number, number, number]>; head: number; parts: Record<string, [number, number]> }
export interface Men { geo: Map<string, THREE.BufferGeometry>; kinds: Record<string, Kind> }
/** body, head, left arm, its lower half, right arm, its lower half, left leg, shin, right leg, shin */
const BONES: [string, number][] = [["body", 0], ["head", 1], ["arm", 2], ["fore", 3], ["arm", 4], ["fore", 5], ["leg", 6], ["shin", 7], ["leg", 8], ["shin", 9]];
let kept: Promise<Men> | null = null;
export const men = () => (kept ??= fetchMen().catch((e) => { kept = null; throw e; }));
async function fetchMen(): Promise<Men> {
  const [j, b] = await Promise.all([fetch(asset("/royale/men.json")).then((r) => r.json()), fetch(asset("/royale/men.bin")).then((r) => r.arrayBuffer())]), v = new DataView(b), inks = (j.inks as string[]).map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)), geo = new Map<string, THREE.BufferGeometry>();
  const red = (j.inks as string[]).indexOf("#e8432e"), blue = (j.inks as string[]).indexOf("#2d73bd"), swap = (i: number) => ((j.inks as string[])[i] === j.inks[red] ? blue : i === blue ? red : i);
  /* every man twice: as he is, and with "~" in the other side's shirt */ for (const [base, k] of Object.entries(j.kinds as Record<string, Kind>)) for (const other of [false, true]) { const name = other ? `${base}~` : base; j.kinds[name] = k; const P: number[] = [], N: number[] = [], C: number[] = [], B: number[] = []; for (const [part, bone] of BONES) { const [from, n] = k.parts[part]; for (let i = from; i < from + n; i++) { const o = i * 12; P.push(v.getInt16(o, true) / 1000, v.getInt16(o + 2, true) / 1000, v.getInt16(o + 4, true) / 1000); N.push(v.getInt8(o + 6) / 127, v.getInt8(o + 7) / 127, v.getInt8(o + 8) / 127); C.push(...inks[other ? swap(v.getUint8(o + 9)) : v.getUint8(o + 9)]); B.push(bone); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("bone", new THREE.Float32BufferAttribute(B, 1)); hull(g, B); geo.set(name, g); }
  return { geo, kinds: j.kinds };
}
export interface Pose { lean: number; lift: number; turn: number; head: number; armL: number; armR: number; outL: number; outR: number; elL: number; elR: number; legL: number; legR: number; kneeL: number; kneeR: number }
const REST: Pose = { lean: 0, lift: 0, turn: 0, head: -0.05, armL: 0.15, armR: 0.15, outL: 0.28, outR: 0.28, elL: -0.5, elR: -0.5, legL: 0, legR: 0, kneeL: 0, kneeR: 0 };
export function pose(act: "run" | "kick" | "stand" | "cheer" | "sad" | "ready" | "dive", t: number, big = false, hard = 1): Pose {
  const s = Math.sin(t * 6.2832), c = Math.cos(t * 6.2832), q = { ...REST }; if (act === "run") { const a = (big ? 0.75 : 1) * hard; return { ...q, lean: 0.24 * hard, lift: 0.07 * Math.abs(c), turn: 0.16 * s, head: -0.14, armL: 0.95 * s * a, armR: -0.95 * s * a, elL: -1.35, elR: -1.35, legL: -0.95 * s * a - 0.1, legR: 0.95 * s * a - 0.1, kneeL: 0.55 + 0.75 * Math.max(0, c) + 0.2 * s, kneeR: 0.55 + 0.75 * Math.max(0, -c) - 0.2 * s }; }
  if (act === "kick") { const u = Math.min(1, t / 0.4), v = Math.max(0, (t - 0.4) / 0.6); return { ...q, lean: 0.1 - 0.3 * u, lift: 0.04 * u, turn: 0.35 - 0.7 * u, armL: -1.2 * u, armR: u, outL: 0.9, outR: 0.7, legR: 1.15 * (1 - u) - 1.35 * u * (1 - v * 0.55), kneeR: 1.4 * (1 - u), legL: 0.12, kneeL: 0.25 }; }
  if (act === "cheer") return { ...q, lift: 0.34 * Math.abs(s), armL: -2.7, armR: -2.7, outL: 0.5 + 0.2 * s, outR: 0.5 - 0.2 * s, elL: -0.3, elR: -0.3, legL: -0.25, legR: 0.25, kneeL: 0.5, kneeR: 0.5, head: -0.3 };
  if (act === "sad") return { ...q, lean: 0.5, head: 0.5, armL: -0.45, armR: -0.45, elL: -0.2, elR: -0.2 }; if (act === "ready") return { ...q, lean: 0.38, lift: -0.13, head: -0.3, armL: -0.5 + 0.06 * s, armR: -0.5 - 0.06 * s, outL: 0.75, outR: 0.75, elL: -0.7, elR: -0.7, legL: -0.55, legR: -0.55, kneeL: 1, kneeR: 1 };
  if (act === "dive") return { ...q, head: -0.15, armL: -2.95, armR: -2.85, outL: 0.12, outR: 0.12, elL: -0.12, elR: -0.12, legL: 0.1, legR: -0.35, kneeL: 0.2, kneeR: 0.7 };
  return { ...q, lift: -0.02, armL: 0.05 + 0.05 * s, armR: 0.05 - 0.05 * s, elL: -0.75, elR: -0.75, outL: 0.4, outR: 0.4, legL: -0.08, legR: 0.1 };
}
const M = () => new THREE.Matrix4(), T = M(), RX = M(), RY = M(), RZ = M();
/** how many metres a unit of the map is in the match, so a man is about two metres tall */
export const TALL = 1.02;
export class Man3 {
  readonly group = new THREE.Group(); private bones = { value: Array.from({ length: 10 }, M) }; private k: Kind; readonly name: string; private mats: THREE.Material[];
  constructor(m: Men, name: string, /** other cloth, and then no line round him */ cloth?: (b: { value: THREE.Matrix4[] }) => THREE.Material) { this.name = name; this.k = m.kinds[name]; const g = m.geo.get(name)!, a = cloth ? cloth(this.bones) : ink(this.bones), b = line(2.3, this.bones), c = depth(this.bones), q = new THREE.Mesh(g, a), h = new THREE.Mesh(g, b); h.visible = !cloth; q.castShadow = q.receiveShadow = true; q.customDepthMaterial = c; q.frustumCulled = h.frustumCulled = false; this.mats = [a, b, c]; this.group.add(q, h); this.group.matrixAutoUpdate = false; }
  /** x, z on the grass; yaw: where he looks, 0 = towards +x turning to -z; roll: a dive */
  set(x: number, y: number, z: number, yaw: number, p: Pose, roll = 0, pitch = 0) {
    const J = this.k.J, B = this.bones.value, put = (i: number, up: THREE.Matrix4 | null, at: number[], rx: number, ry: number, rz: number) => { const b = B[i]; b.copy(T.makeTranslation(at[0], at[1], at[2])).multiply(RZ.makeRotationZ(rz)).multiply(RY.makeRotationY(ry)).multiply(RX.makeRotationX(rx)); if (up) b.premultiply(up); };
    put(0, null, J.body, 0, p.lean, p.turn); put(1, B[0], J.head, 0, p.head, -p.turn); for (const [s, i, arm, out, el] of [[1, 2, p.armL, p.outL, p.elL], [-1, 4, p.armR, p.outR, p.elR]] as const) { put(i, B[0], [J.arm[0], J.arm[1] * s, J.arm[2]], out * s, arm, 0); put(i + 1, B[i], J.fore, 0, el, 0); } for (const [s, i, leg, knee] of [[1, 6, p.legL, p.kneeL], [-1, 8, p.legR, p.kneeR]] as const) { put(i, null, [0, J.leg[1] * s, J.leg[2]], 0, leg, 0); put(i + 1, B[i], J.shin, 0, knee, 0); }
    const g = this.group.matrix; g.makeTranslation(x, y + p.lift * TALL, z).multiply(RY.makeRotationY(yaw)); if (pitch) g.multiply(RZ.makeRotationZ(pitch)); if (roll) { const mid = J.body[2] * TALL; g.multiply(T.makeTranslation(0, mid, 0)).multiply(RX.makeRotationX(roll)).multiply(T.makeTranslation(0, -mid, 0)); } g.multiply(RX.makeRotationX(-Math.PI / 2)).multiply(T.makeScale(TALL, TALL, TALL)); this.group.matrixWorldNeedsUpdate = true;
  }
  dispose() { this.mats.forEach((m) => m.dispose()); }
}
