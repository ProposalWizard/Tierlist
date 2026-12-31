/**
 * HAIR THAT MOVES (Harry: "lack of hair physics"): the one swing every kind of hair uses, and the men's own hair joined to it.
 *
 *   swingUniforms / swingOn / hairSpring   the swing (made 20 Nov 2026 for the modelled hairstyles of hair.ts, which still
 *                                          hands them on; the new women use them through people/womenHair.ts)
 *   moveHair(T, person)                    a man's own locs, braids or long back, sculpted into his head (tools/heads3d)
 *
 * The men: how far each point may move was written into the head's file when it was made (Grow.uv: along the hair's own
 * little patch of picture, 0 at the root to 1 at the tip). One damped spring per man, no extra draw, no extra triangle.
 * It is worked out just before he is drawn, so no scene has to remember to call it; a man nobody sees costs nothing, a
 * man far away (under FAR_PX pixels tall) is left still, and on the Low setting it is off. A head with no loose hair is
 * not touched at all: its material, its shader and its picture are the same as before.
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import { quality3dTier } from "../../three3d/quality";

type Three = typeof THREE;

export interface SwingDials {
  stiffness: number; damping: number; amount: number; max: number; length: number; lift: number;
  /** The quick kind: how much of the head's own speed the hair keeps (1: a steady run does not stream it back at all). */
  follow?: number;
  /** How much the hair opens outwards as the head drops (each step of a run). */
  flare?: number;
}
/**
 * The swing's dials (Harry on the first film: "it seems decent"; then a touch more weight, so the
 * locs never swing out level): the spring (a period of about 0.75 s, settled in about a second), how much
 * of the trail the hair takes, the most a tip may move (metres: under 20 degrees off the hang on
 * shoulder locs), the pendulum's length and the most a tip may rise (how
 * much a tip rises as it swings out).
 */
/** A shoulder's radius for the hair (hair.ts SWING_VERT), as a share of the span between the two shoulder joints:
 *  the shoulder's own half-thickness with the sleeve over it. */
export const SHOULDER_R = 0.24;
// test pages only: ?hairshoulder=0 shows the hair without it (the before picture)
const NO_SHOULDERS = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("hairshoulder") === "0";
export const TOON_HAIR_SWING: SwingDials = { stiffness: 70, damping: 6.5, amount: 0.75, max: 0.06, length: 0.16, lift: 0.012 };
/** The vertex shader's share of the swing (both the hair and its ink line). */
export const SWING_PARS = `
uniform vec3 uSwing;
uniform vec3 uSwingC;
uniform vec2 uSwingTop;
uniform vec4 uShA[2];
uniform vec4 uShB[2];
attribute vec2 aSwing;
// out of one shoulder: a tapered tube from the collarbone's start (a) to the shoulder joint (b), radius in w
vec3 hairOffShoulder(vec3 x, vec4 a, vec4 b) {
  if (b.w <= 0.0) return x;
  vec3 ab = b.xyz - a.xyz;
  float t = clamp(dot(x - a.xyz, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  vec3 c = a.xyz + ab * t;
  float r = mix(a.w, b.w, t);
  vec3 d = x - c;
  float l = length(d);
  if (l >= r) return x;
  // straight out from the tube; a point on its line goes up
  return c + (l > 1e-4 ? d / l : vec3(0.0, 1.0, 0.0)) * r;
}`;
export const SWING_VERT = `
{
  vec3 swO = uSwing * aSwing.x;
  vec2 swR = transformed.xz - uSwingC.xy;
  float swL = length(swR);
  if (swL > 1e-4) { swR /= swL; float swD = dot(swO.xz, swR); if (swD < 0.0) swO.xz -= swR * swD; swO.xz += swR * max(uSwing.y, 0.0) * aSwing.x; }
  // hair has weight: a tip rises only a little as it swings out, and loose hair never comes up past the ears
  swO.y = min(dot(swO.xz, swO.xz) / (2.0 * uSwingC.z), uSwingTop.y) * step(1e-4, aSwing.x);
  transformed += swO;
  if (aSwing.x > 0.0 && position.y < uSwingTop.x) transformed.y = min(transformed.y, uSwingTop.x);
  // loose hair (locs, braids, a ponytail) never goes into the shoulders when the head turns or the shoulders
  // rise: the shoulders, moved into the head's own rest pose each frame (update), push it out over the top
  if (aSwing.x > 0.0) { transformed = hairOffShoulder(transformed, uShA[0], uShB[0]); transformed = hairOffShoulder(transformed, uShA[1], uShB[1]); }
}`;
export interface SwingUniforms { uSwing: { value: THREE.Vector3 }; uSwingC: { value: THREE.Vector3 }; uSwingTop: { value: THREE.Vector2 }; uShA: { value: THREE.Vector4[] }; uShB: { value: THREE.Vector4[] } }

/** The swing's numbers for one person. */
export function swingUniforms(T: Three, p: Person3D, lift = 0): SwingUniforms {
  const J = (p.meta.joints as Record<string, [number, number, number]>).Head ?? [0, p.meta.face.eyeY - 0.03, 0.03];
  return { uSwing: { value: new T.Vector3() }, uSwingC: { value: new T.Vector3(0, J[2] - 0.015, TOON_HAIR_SWING.length) }, uSwingTop: { value: new T.Vector2(p.meta.face.eyeY + 0.015 + lift, TOON_HAIR_SWING.lift) }, uShA: { value: [new T.Vector4(), new T.Vector4()] }, uShB: { value: [new T.Vector4(), new T.Vector4()] } };
}
/** Hair sculpted into a body's own mesh (the new women, people/womenHair.ts) swings by the same rule: this material's points with an aSwing move. */
export function swingOn(mat: THREE.Material, sw: SwingUniforms): void {
  const own = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = function (sh, r) { own.call(mat, sh, r); Object.assign(sh.uniforms, sw); sh.vertexShader = sh.vertexShader.replace("void main() {", `${SWING_PARS}\nvoid main() {`).replace("#include <skinning_vertex>", `${SWING_VERT}\n#include <skinning_vertex>`); };
  mat.customProgramCacheKey = () => `${key ? key() : ""}-swing`; mat.needsUpdate = true;
}
/** What moves it: call `update` once a frame, after the pose. */
export function hairSpring(T: Three, p: Person3D, sw: SwingUniforms | null, shoulderK = 1, S: SwingDials = TOON_HAIR_SWING): { update(dt: number): void; settle(): void } {
  const bones = p.body.skeleton.bones, J = (p.meta.joints as Record<string, [number, number, number]>).Head ?? [0, p.meta.face.eyeY - 0.03, 0.03];
  // one weight on a spring, trailing a point behind and below the head (rest pose → world by the head bone's own skin matrix)
  const head = p.bones.Head;
  const hi = bones.indexOf(head);
  const skinM = new T.Matrix4(), inv3 = new T.Matrix3(), target = new T.Vector3(), q = new T.Vector3(), vel = new T.Vector3(), off = new T.Vector3();
  const anchor = new T.Vector3(0, J[1] - 0.12, J[2] - 0.12);
  let live = false; const was = new T.Vector3(), tv = new T.Vector3(), at = new T.Vector3();
  const aim = () => {
    head.updateWorldMatrix(true, false);
    skinM.multiplyMatrices(head.matrixWorld, p.body.skeleton.boneInverses[hi]).multiply(p.body.bindMatrix);
    target.copy(anchor).applyMatrix4(skinM);
  };
  // the shoulders in the head's rest pose (the space the hair's vertices are in): each a tapered tube from the
  // collarbone's start to the shoulder joint, its radius the shoulder's own (a share of the shoulder span) plus the
  // shirt (SHOULDER_R); hair the head carries round past them is pushed out over the top (SWING_VERT)
  const shBones = (["Left", "Right"] as const).map((s) => [p.bones[`${s}Shoulder`], p.bones[`${s}Arm`]] as const);
  const sa = new T.Vector3(), sb = new T.Vector3(), skInv = new T.Matrix4();
  const shoulders = () => {
    if (!sw || shBones.some(([a, b]) => !a || !b) || NO_SHOULDERS) return;
    skInv.copy(skinM).invert();
    const span = shBones[0][1].getWorldPosition(sa).distanceTo(shBones[1][1].getWorldPosition(sb));
    const scale = new T.Vector3().setFromMatrixScale(skinM).x || 1;
    const r = (span / scale) * SHOULDER_R * shoulderK;
    shBones.forEach(([a, b], k) => {
      a.getWorldPosition(sa).applyMatrix4(skInv); b.getWorldPosition(sb).applyMatrix4(skInv);
      sw.uShA.value[k].set(sa.x, sa.y, sa.z, r * 0.55); sw.uShB.value[k].set(sb.x, sb.y, sb.z, r);
    });
  };
  const settle = () => { if (!sw) return; aim(); q.copy(target); was.copy(target); vel.set(0, 0, 0); sw.uSwing.value.set(0, 0, 0); live = true; shoulders(); };
  const update = (dt: number) => {
    if (!sw || !(dt > 0)) return;
    if (!live) { settle(); return; }
    aim();
    // moved somewhere else in one frame (a cut, a teleport): start again at rest
    if (q.distanceTo(target) > 0.6) { settle(); return; }
    if (S.follow) {
      // the quick kind: what slows it is moving against the HEAD more than against the air, so in a steady run it
      // streams back only a little and it is each step, turn and stop that throws it
      const D = Math.min(dt, 0.1), n = Math.ceil(D * 120), h = D / n;
      tv.subVectors(target, was).divideScalar(dt);
      for (let i = 0; i < n; i++) {
        // (from where the head was when this small step began: a step ahead, the hair led the run by 5 cm at 6 m/s)
        at.lerpVectors(was, target, i / n);
        vel.x += (S.stiffness * (at.x - q.x) - S.damping * (vel.x - S.follow * tv.x)) * h;
        vel.y += (S.stiffness * (at.y - q.y) - S.damping * (vel.y - tv.y)) * h;
        vel.z += (S.stiffness * (at.z - q.z) - S.damping * (vel.z - S.follow * tv.z)) * h;
        q.addScaledVector(vel, h);
      }
      was.copy(target);
    }
    let left = S.follow ? 0 : Math.min(dt, 0.1);
    while (left > 1e-5) {
      const h = Math.min(left, 1 / 90);
      vel.x += (S.stiffness * (target.x - q.x) - S.damping * vel.x) * h;
      vel.y += (S.stiffness * (target.y - q.y) - S.damping * vel.y) * h;
      vel.z += (S.stiffness * (target.z - q.z) - S.damping * vel.z) * h;
      q.addScaledVector(vel, h);
      left -= h;
    }
    // how far the weight trails, in the head's own rest pose, never more than `max`
    off.subVectors(q, target);
    inv3.setFromMatrix4(skinM).invert();
    off.applyMatrix3(inv3).multiplyScalar(S.amount);
    const l = off.length();
    if (S.follow) { if (l > 1e-6) off.multiplyScalar((S.max * Math.tanh(l / S.max)) / l); off.y *= S.flare ?? 0; } else { off.y = 0; if (l > S.max) off.multiplyScalar(S.max / l); }
    sw.uSwing.value.copy(off);
    shoulders();
  };
  return { update, settle };
}


/** The men's own hair: quick and small. It settles in under half a second (tests/star/hairMove.mts); `max` by head below. */
export const MEN_HAIR_SWING: SwingDials = { stiffness: 210, damping: 17, amount: 1.3, max: 0.03, length: 0.16, lift: 0.012, follow: 0.96, flare: 1 };
/** The heads with loose hair, and the most a tip may move on each (metres). */
export const MOVING_HAIR: Partial<Record<string, number>> = { h12: 0.052, h13: 0.05, h15: 0.016, h25: 0.012 };
/** One head's own dials: hair that may move little also swings less for the same step, or it would sit at its limit and settle late. */
export const menSwing = (head: string): SwingDials => { const max = MOVING_HAIR[head] ?? 0; return { ...MEN_HAIR_SWING, max, amount: MEN_HAIR_SWING.amount * Math.min(1, max / 0.03) }; };
/** A man drawn smaller than this (screen pixels, his whole height) has still hair; full movement from `full`. */
export const FAR_PX = { none: 110, full: 170 };

type Geo = THREE.BufferGeometry;
/** How loose each point is, from the hair's own patch of the picture. */
function markLoose(T: Three, geo: Geo, patch: readonly number[]): void {
  if (geo.getAttribute("aSwing")) return;
  const uv = geo.getAttribute("uv"), [x, y, w] = patch, a = new Uint8Array(uv.count * 4), e = 0.002;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    if (u > x - e && u < x + w + e && v > y - e && v < y + w + e) a[i * 4] = Math.round(255 * Math.min(1, Math.max(0, (u - x) / w - 0.01)));
  }
  geo.setAttribute("aSwing", new T.BufferAttribute(a, 4, true));
}

export function moveHair(T: Three, p: Person3D): void {
  const max = MOVING_HAIR[p.toonHead ?? ""], patch = (p.meta as { hairPatch?: number[] }).hairPatch;
  if (!max || !patch || !p.bones.Head || quality3dTier() === "low") return;
  markLoose(T, p.body.geometry, patch);
  const sw = swingUniforms(T, p), spring = hairSpring(T, p, sw, 0.8, menSwing(p.toonHead!));
  swingOn(p.body.material as THREE.Material, sw); swingOn(p.outline.material as THREE.Material, sw);
  let geo: Geo = p.body.geometry, last = -1, still = true; const at = new T.Vector3(), eye = new T.Vector3(), size = new T.Vector2();
  const tick = (r: THREE.WebGLRenderer, cam: THREE.Camera) => {
    const now = performance.now() / 1000; if (now === last) return;
    const dt = last < 0 ? 0 : now - last; last = now;
    // (his mesh was made again: a beard, a suit, his hair grown. Marked after this frame, or the card keeps the old list)
    if (p.body.geometry !== geo) { geo = p.body.geometry; const g = geo; if (!g.getAttribute("aSwing")) queueMicrotask(() => markLoose(T, g, patch)); }
    const pc = cam as THREE.PerspectiveCamera, h = r.getDrawingBufferSize(size).y;
    const px = pc.isPerspectiveCamera ? (1.8 * pc.projectionMatrix.elements[5] * h) / 2 / Math.max(0.1, at.setFromMatrixPosition(p.bones.Head.matrixWorld).distanceTo(eye.setFromMatrixPosition(cam.matrixWorld))) : 999;
    if (px < FAR_PX.none) { if (!still) { sw.uSwing.value.set(0, 0, 0); still = true; } return; }
    // first seen, or not for a while: at rest
    if (still || dt > 0.4 || dt <= 0) { spring.settle(); still = false; return; }
    spring.update(dt);
    if (px < FAR_PX.full) sw.uSwing.value.multiplyScalar((px - FAR_PX.none) / (FAR_PX.full - FAR_PX.none));
  };
  for (const m of [p.body, p.outline]) { const before = m.onBeforeRender; m.onBeforeRender = function (...a) { before?.apply(this, a); tick(a[0], a[2]); }; }
}
