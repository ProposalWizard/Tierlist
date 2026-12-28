/**
 * HOW YOU STAND OVER THE BALL WHILE THE GAME WAITS FOR YOUR TAP, as the kick camera sees it from right behind you.
 *
 * It was a frame of the swing, held: the drawn-back boot hung in the air and its sole filled the phone. Now he is settled:
 * his weight on the standing leg, the other boot flat on the grass beside the ball, the near arm bent at his waist and the
 * other a little out, neither over the goal, fingers half curled. He breathes, looks up at the goal and back at the ball.
 * Worked out on the body itself each time (every build stands on its own soles). `w`: 0 the clip as it is, 1 settled.
 * Tests: tests/star/kickFeel.mts.
 */
import type * as THREE_NS from "three";

type Bones = Record<string, THREE_NS.Object3D | undefined>;
type Dir = [number, number, number];
/** Upper arm and forearm, each as (out from his side, up, ahead). */
export const SETTLED_ARMS: { kicking: [Dir, Dir]; standing: [Dir, Dir] } = {
  kicking: [[0.22, -0.78, -0.58], [-0.3, -0.12, 0.94]],
  standing: [[0.78, -0.6, -0.12], [0.72, -0.12, 0.6]],
};
/** Both hands: half curled, the thumb in (degrees). */
export const SETTLED_FINGERS = { thumb: [16, 22, 18], index: [30, 42, 24], middle: [36, 48, 28], ring: [40, 52, 30], little: [42, 54, 32], thumbSwing: 26 } as { thumb: Dir; index: Dir; middle: Dir; ring: Dir; little: Dir; thumbSwing: number };
/** The kicking boot, from where the swing has it: this far in towards the standing one (m), toes out (degrees). */
const FOOT = { across: 0.14, toeOut: 8 };

/** Alive while he waits: a breath every `breath` s (the chest and the arms rise, degrees); every `look` s his eyes go `up` degrees, from the ball to the goal. `down`: his head on the ball. */
export const WAITING = { breath: 2.7, chest: 2.2, arms: 2.4, look: 3.6, up: 20, down: 24 };
/** `t` seconds into the wait: the breath (0 out .. 1 in) and how far his eyes are up (0 the ball .. 1 the goal). They start on the ball. */
export function waitingAt(t: number): { breath: number; up: number } {
  const s = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
  const u = t % WAITING.look;
  return { breath: (1 - Math.cos((t / WAITING.breath) * 2 * Math.PI)) / 2, up: s((u - 0.9) / 0.4) * (1 - s((u - 2.4) / 0.45)) };
}

interface Boot { q: THREE_NS.Quaternion; toe: THREE_NS.Quaternion | null; yaw: number }
const boots = new WeakMap<object, Record<string, Boot | null>>();
/** How a boot sits flat on the grass on this body: the foot's and the toes' turn in his own frame, from the pose his skin was made in. */
function bootAtRest(T: typeof THREE_NS, root: THREE_NS.Object3D, side: string): Boot | null {
  let mesh: THREE_NS.SkinnedMesh | undefined;
  root.traverse((o) => { const m = o as THREE_NS.SkinnedMesh; if (!mesh && m.isSkinnedMesh && m.skeleton.bones.some((b) => b.name === `${side}Foot`)) mesh = m; });
  if (!mesh) return null;
  const sk = mesh.skeleton;
  let all = boots.get(sk);
  if (!all) boots.set(sk, all = {});
  if (all[side] !== undefined) return all[side];
  const at = (n: string) => { const i = sk.bones.findIndex((b) => b.name === n); return i < 0 ? null : new T.Matrix4().copy(sk.boneInverses[i]).invert(); };
  const foot = at(`${side}Foot`), toe = at(`${side}ToeBase`);
  if (!foot) return (all[side] = null);
  const p = new T.Vector3(), s = new T.Vector3(), q = new T.Quaternion(), tq = new T.Quaternion(), tp = new T.Vector3();
  foot.decompose(p, q, s);
  if (toe) toe.decompose(tp, tq, s); else tp.copy(p).z += 1;
  return (all[side] = { q, toe: toe ? q.clone().invert().multiply(tq) : null, yaw: Math.atan2(tp.x - p.x, tp.z - p.z) });
}

/** Settle him: the kicking leg and both arms. Everything else is the match's (engineView.ts `settle`). */
export function settledPose(T: typeof THREE_NS, bones: Bones, root: THREE_NS.Object3D, clip: string, w: number): void {
  if (w <= 0) return;
  const left = clip === "kick_l", side = left ? "Left" : "Right", other = left ? "Right" : "Left";
  root.updateMatrixWorld(true);
  const rq = root.getWorldQuaternion(new T.Quaternion()), V = () => new T.Vector3();
  const at = (o: THREE_NS.Object3D) => o.getWorldPosition(V());
  /** Turn a bone to this world turn, `w` of the way. */
  const set = (o: THREE_NS.Object3D, q: THREE_NS.Quaternion) => { o.quaternion.slerp(o.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(q), w); o.updateMatrixWorld(true); };
  const aim = (o: THREE_NS.Object3D, child: THREE_NS.Object3D, to: THREE_NS.Vector3) => set(o, new T.Quaternion().setFromUnitVectors(at(child).sub(at(o)).normalize(), to.clone().normalize()).multiply(o.getWorldQuaternion(new T.Quaternion())));

  const thigh = bones[`${side}UpLeg`], shin = bones[`${side}Leg`], foot = bones[`${side}Foot`], toe = bones[`${side}ToeBase`], stand = bones[`${other}Foot`];
  if (thigh && shin && foot && stand) {
    const k = root.getWorldScale(V()).y, out = left ? 1 : -1, H = at(thigh), A = at(foot), here = A.clone();
    // the ankle: in towards the standing boot, down to that boot's own height
    A.add(V().set(-out * FOOT.across * k, 0, 0).applyQuaternion(rq)); A.y = at(stand).y;
    const a = at(shin).distanceTo(H), c = at(shin).distanceTo(here);
    const d = V().subVectors(A, H), L = Math.min(d.length(), (a + c) * 0.995); d.normalize(); A.copy(H).addScaledVector(d, L);
    // the knee bends ahead, over his toes
    const pole = V().set(out * 0.22, 0, 1).applyQuaternion(rq); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const x = (L * L + a * a - c * c) / (2 * L), K = H.clone().addScaledVector(d, x).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - x * x)));
    aim(thigh, shin, K.sub(H));
    const S = at(shin);
    aim(shin, foot, A.sub(S));
    const b = bootAtRest(T, root, side);
    if (b) {
      const flat = rq.clone().multiply(new T.Quaternion().setFromAxisAngle(V().set(0, 1, 0), out * FOOT.toeOut * (Math.PI / 180) - b.yaw)).multiply(b.q);
      set(foot, flat);
      if (toe && b.toe) { toe.quaternion.slerp(b.toe, w); toe.updateMatrixWorld(true); }
    }
  }
  for (const [s, [up, fore]] of [[side, SETTLED_ARMS.kicking], [other, SETTLED_ARMS.standing]] as const) {
    const arm = bones[`${s}Arm`], elbow = bones[`${s}ForeArm`], hand = bones[`${s}Hand`], m = s === "Left" ? 1 : -1;
    if (!arm || !elbow || !hand) continue;
    aim(arm, elbow, V().set(up[0] * m, up[1], up[2]).applyQuaternion(rq));
    aim(elbow, hand, V().set(fore[0] * m, fore[1], fore[2]).applyQuaternion(rq));
  }
}
