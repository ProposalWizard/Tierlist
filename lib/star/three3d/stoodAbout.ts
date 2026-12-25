/**
 * STOOD ABOUT: what somebody does with his arms while he waits (25 Dec 2026). Hand-made numbers, no capture.
 *
 * Put on top of his standing clip, every frame, after poseClips and before the arms are cleared:
 *   actor.poseClips(...); actor.setRoot(...); standAbout(T, actor, "folded", t, seed); … actor.endFrame();
 * Each has its own slow movement and nobody is in time with anybody else (`seed`). Every place is worked out from his own
 * body and clothes as he is drawn (`Shape`), so a big man folds his arms round a big chest.
 * See them: npx tsx scripts/story-mode/bench/figure.mts --who=dad --about=folded:1
 */
import type * as THREE from "three";
import { wander } from "../cutscene/fluid";

type Three = typeof import("three");
type V3 = [number, number, number];
export type StoodAbout = "folded" | "hips" | "behind" | "cold";
export const STOOD_ABOUT: Record<StoodAbout, { name: string; line: string }> = {
  folded: { name: "Arms folded", line: "Arms folded, a finger or two moving on his sleeve." },
  hips: { name: "Hands on hips", line: "Hands on hips, elbows out." },
  behind: { name: "Hands behind his back", line: "One hand holding the other behind him." },
  cold: { name: "Cold", line: "Hugging himself and rubbing his arms, shoulders up." },
};

/** The part of the story's actor this needs (cutscene/peopleStub.ts). */
interface Actor {
  root: THREE.Object3D;
  person: { bones: Record<string, THREE.Bone>; body: THREE.SkinnedMesh; root: THREE.Object3D };
  reach(hand: "L" | "R", wrist: THREE.Vector3, along: THREE.Vector3 | null, palm: THREE.Vector3 | null, w: number, pole?: THREE.Vector3): void;
  hand(hand: "L" | "R", pose: "relax" | "flat" | "grip" | "shake", w: number): void;
}
/** How far his clothes come out in front and behind (m from the middle of him), at his chest, his waist and his hips, and his half width there. */
interface Shape { front: V3; back: V3; wide: V3; arm: number }
const SHAPES = new WeakMap<object, Shape>();

const OWN = ["Spine", "Spine01", "Spine02", ...["Left", "Right"].flatMap((s) => [`${s}Shoulder`, `${s}Arm`, `${s}ForeArm`])];
const at = (T: Three, b: THREE.Object3D) => b.getWorldPosition(new T.Vector3());

/** Measured once, from every point of him that is drawn (the arms left out), as he stands now. */
function shapeOf(T: Three, a: Actor): Shape {
  const had = SHAPES.get(a.person);
  if (had) return had;
  const B = a.person.bones, inv = a.root.matrixWorld.clone().invert(), v = new T.Vector3();
  const chest = at(T, B.Spine ?? B.neck).applyMatrix4(inv), hips = at(T, B.Hips).applyMatrix4(inv), sh = at(T, B.LeftArm).applyMatrix4(inv);
  const ys = [chest.y - 0.02, hips.y + 0.16, hips.y + 0.03], half = Math.abs(sh.x - hips.x);
  const s: Shape = { front: [0.1, 0.1, 0.1], back: [0.1, 0.1, 0.1], wide: [0.1, 0.1, 0.1], arm: at(T, B.LeftArm).distanceTo(at(T, B.LeftForeArm)) };
  a.root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isMesh || !m.visible || (m.material as THREE.Material)?.side === T.BackSide || /ink|outline/i.test(m.name)) return;
    const n = m.geometry.getAttribute("position").count, J = m.geometry.getAttribute("skinIndex"), W = m.geometry.getAttribute("skinWeight");
    for (let i = 0; i < n; i += n > 9000 ? 3 : 1) {
      if (m.isSkinnedMesh && J && W) {
        let c = 0;
        for (let k = 1; k < 4; k++) if (W.getComponent(i, k) > W.getComponent(i, c)) c = k;
        if (/Arm|Hand/.test(m.skeleton.bones[J.getComponent(i, c)]?.name ?? "")) continue;
      }
      m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
      const x = v.x - hips.x, z = v.z - hips.z;
      ys.forEach((y, k) => {
        if (Math.abs(v.y - y) > 0.05) return;
        if (Math.abs(x) < half * 0.75) { s.front[k] = Math.max(s.front[k], z); s.back[k] = Math.max(s.back[k], -z); }
        if (k > 0) s.wide[k] = Math.max(s.wide[k], Math.abs(x));
      });
    }
  });
  SHAPES.set(a.person, s);
  return s;
}

/** Put his arms where this one has them at `t` seconds. `seed` 0..1, his own; `w` 0..1 brings it in and out. */
export function standAbout(T: Three, a: Actor, how: StoodAbout, t: number, seed: number, w = 1) {
  if (w <= 0) return;
  a.root.updateMatrixWorld(true);
  const S = shapeOf(T, a), B = a.person.bones, q = a.root.getWorldQuaternion(new T.Quaternion());
  const hips = at(T, B.Hips), shL = at(T, B.LeftArm), shR = at(T, B.RightArm), mid = shL.clone().add(shR).multiplyScalar(0.5);
  const dir = (x: number, y: number, z: number) => new T.Vector3(x, y, z).normalize().applyQuaternion(q);
  // a place: x to his left and z forward from the middle of him, y from his shoulders or his hips
  const from = (o: THREE.Vector3, x: number, y: number, z: number) => new T.Vector3(x, 0, z).applyQuaternion(q).add(new T.Vector3(o.x, o.y + y, o.z));
  const chest = new T.Vector3(hips.x, mid.y, hips.z), A = S.arm / 0.27;
  // these bodies are drawn a little slimmer than their bones (one scale on the whole man), and an arm turned under that
  // falls short: so the arms are placed with it off, at the same place seen without it
  const inner = a.person.root.children[0], drawn = inner.scale.clone(), toRoot = inner.parent!.matrixWorld.clone(), fromRoot = toRoot.clone().invert();
  const send = (h: "L" | "R", to: THREE.Vector3, along: THREE.Vector3, palm: THREE.Vector3, k: number, pole: THREE.Vector3) => {
    const p = to.clone().applyMatrix4(fromRoot).sub(inner.position);
    p.x *= drawn.y / drawn.x; p.z *= drawn.y / drawn.z;
    a.reach(h, p.add(inner.position).applyMatrix4(toRoot).add(moved[h]), along, palm, k, pole);
  };
  // his chest leans and turns a little with his clip: the arms go with it
  const lean = mid.clone().sub(hips).applyQuaternion(q.clone().invert());
  const breath = Math.sin(t * 1.55 + seed * 6.3) * 0.004, idle = wander(t * 0.8, seed * 97), idle2 = wander(t * 0.6, seed * 53 + 7);
  inner.scale.setScalar(drawn.y); a.root.updateMatrixWorld(true);
  // a woman's chest and arms have their own scales too: off the same way, and what that moves her shoulder by is added
  const own = OWN.map((n) => B[n]).filter((b) => b && Math.abs(b.scale.x - 1) + Math.abs(b.scale.y - 1) + Math.abs(b.scale.z - 1) > 1e-3).map((b) => [b, b.scale.clone()] as const);
  const moved = { L: at(T, B.LeftArm).negate(), R: at(T, B.RightArm).negate() };
  for (const [b] of own) b.scale.setScalar(1);
  if (own.length) a.root.updateMatrixWorld(true);
  moved.L.add(at(T, B.LeftArm)); moved.R.add(at(T, B.RightArm));
  if (how === "folded" || how === "cold") {
    const cold = how === "cold", rub = cold ? Math.sin(t * 7.2 + seed * 6) * Math.max(0, Math.sin(t * 0.9 + seed * 9)) * 0.03 : 0;
    const y = -0.245 * A + breath + idle * 0.006, z = S.front[0] + lean.z * 0.7;
    send("L", from(chest, lean.x - 0.02 * A, y - 0.035, z + 0.03), dir(-1, 0.16, -0.12), dir(-0.1, 0, -1), w, dir(0.75, -0.75, 0.05));
    send("R", from(chest, lean.x + (cold ? 0.05 : 0.03) * A, y + (cold ? 0.07 : 0.035) + rub, z + 0.075), dir(1, cold ? 0.42 : 0.06, -0.22), dir(0.1, 0, -1), w, dir(-0.75, -0.75, 0.05));
    a.hand("L", "relax", w); a.hand("R", "relax", w);
  } else if (how === "hips") {
    for (const s of ["L", "R"] as const) {
      const g = s === "L" ? 1 : -1, d = s === "L" ? idle : idle2;
      send(s, from(hips, g * (S.wide[1] + 0.045), 0.13 + breath + d * 0.006, -0.03), dir(-g * 0.28, -0.42, 0.86), dir(-g, -0.1, -0.2), w, dir(g, 0.05, -0.55 + d * 0.12));
      a.hand(s, "relax", w);
    }
  } else {
    const z = -(S.back[2] + 0.035), y = 0.085 + breath;
    send("R", from(hips, -0.055, y, z), dir(1, -0.25, -0.05), dir(0, 0.1, -1), w, dir(-0.75, -0.1, -0.65));
    send("L", from(hips, 0.085, y + 0.015, z - 0.035), dir(-1, -0.3, 0), dir(0, 0, 1), w, dir(0.75, -0.1, -0.65));
    a.hand("R", "relax", w); a.hand("L", "grip", w);
  }
  for (const [b, was] of own) b.scale.copy(was);
  inner.scale.copy(drawn);
  a.root.updateMatrixWorld(true);
}
