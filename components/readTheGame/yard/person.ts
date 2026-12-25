/** One footballer in 3D: our own body (public/star/onebody), painted in a kit, posed from the clips in moves.bin. */
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

export type Kit = "white" | "red" | "orange" | "lime" | "blue";
const KITS: Record<Kit, [number, number, number]> = { white: [0xf2f5fb, 0xdfe7f7, 0xf2f5fb], red: [0xc4122b, 0x7c0b1c, 0xc4122b], orange: [0xff7a12, 0x23180f, 0xff7a12], lime: [0xd7f22c, 0x18233c, 0xd7f22c], blue: [0x1c49c9, 0x0d2566, 0x1c49c9] };
const TRIM: Record<Kit, number> = { white: 0x1c2f5c, red: 0xf4f0ea, orange: 0x23180f, lime: 0x18233c, blue: 0xf2f5fb };
const SKINS = [0xe0ab86, 0xc78a63, 0x94603f, 0x633c26, 0x432718], HAIRS = [0x120d0a, 0x3a2415, 0x1a1512];
/** bone turns as 16-bit steps, and the hips' place: written by tools/read-the-game/moves.mjs */
export interface Moves { bones: string[]; fps: number; clips: Record<string, { n: number; at: number; secs: number; loop?: boolean; [k: string]: unknown }>; q: Int16Array; h: Float32Array }
export interface Body { scene: THREE.Object3D; meta: { kit: { hemY: number; sockY: number; bootY: number }; skinAvg: number[]; quant?: { scale: number; offset: number[] } }; ready?: boolean }

const FRAG = `
  float rb=(diffuseColor.r-diffuseColor.b)/max(.001,diffuseColor.r),lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
  float cloth=(1.-smoothstep(.16,.34,rb))*step(vRest.y,1.50)*smoothstep(.05,.16,lum);float hand=step(abs(vRest.x),.30);
  float boot=step(vRest.y,uCut.z);float fold=clamp(lum/.72,.35,1.25);
  vec3 kit=vRest.y>uCut.x?uShirt:(vRest.y>uCut.y?uShorts:uSocks);
  // the shirt goes all the way up: over the shoulders to a collar, and down the arms to a hem
  vec2 nk=vec2(vRest.x-.004,vRest.z+.058);float nr=length(nk),front=smoothstep(0.,.05,nk.y)*smoothstep(.06,.0,abs(nk.x));
  float gap=max(nr-.077-front*.010,(mix(1.522,1.462,smoothstep(-.05,.02,nk.y))-vRest.y)*.9);
  float ax=abs(vRest.x),al=clamp(dot(vec2(ax-.17,vRest.y-1.436),vec2(.322,-.947)),-.2,.5);
  float body=step(uCut.x,vRest.y)*smoothstep(-.0015,.0015,gap)*step(vRest.y,1.562)*(1.-smoothstep(.155,.160,al)*step(.17,ax));
  float neck=(1.-smoothstep(.013,.016,gap))*step(1.40,vRest.y)*body,cuff=smoothstep(.139,.143,al)*body*step(.17,ax);
  float bare=body*(1.-cloth);cloth=max(cloth*step(vRest.y,1.45),body);fold=mix(fold,.93,bare);kit=mix(kit,uTrim,max(neck,cuff));
  vec3 skin=uSkin*clamp(lum/uSkinLum,.3,1.7);
  float isHair=step(1.5,vRest.y)*(1.-smoothstep(.05,.11,lum));
  vec3 c=mix(skin,kit*fold,cloth);c=mix(c,uHair*clamp(lum*14.,.5,1.6),isHair);c=mix(c,vec3(.05,.055,.07),boot*(1.-smoothstep(.2,.3,rb)*.0));
  diffuseColor.rgb=mix(c,vec3(.55,.85,1.),uGhost);`;

export class Person {
  root = new THREE.Group(); private bones: (THREE.Bone | undefined)[]; private hips?: THREE.Bone; private quat = new THREE.Quaternion(); private quat2 = new THREE.Quaternion();
  private u: Record<string, { value: unknown }>; readonly mesh: THREE.SkinnedMesh; private mat: THREE.MeshStandardMaterial;
  constructor(body: Body, private moves: Moves, kit: Kit, seed = 0) {
    const g = clone(body.scene); this.root.add(g); this.mesh = g.getObjectByName("Body") as THREE.SkinnedMesh; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    const [a, b, c] = KITS[kit], skin = SKINS[(seed * 3 + 1) % 5], col = (h: number) => new THREE.Color(h), S = body.meta.skinAvg, K = body.meta.kit;
    this.u = { uShirt: { value: col(a) }, uShorts: { value: col(b) }, uTrim: { value: col(TRIM[kit]) }, uSocks: { value: col(c) }, uSkin: { value: col(skin) }, uHair: { value: col(HAIRS[seed % 3]) }, uSkinLum: { value: S[0] * 0.3 + S[1] * 0.59 + S[2] * 0.11 }, uCut: { value: new THREE.Vector3(K.hemY, K.sockY, K.bootY) }, uGhost: { value: 0 } };
    const m = (this.mat = (this.mesh.material as THREE.MeshStandardMaterial).clone()); m.roughness = 0.72; m.side = THREE.FrontSide;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest=position;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest;uniform vec3 uShirt,uShorts,uSocks,uSkin,uHair,uCut,uTrim;uniform float uSkinLum,uGhost;").replace("#include <map_fragment>", `#include <map_fragment>${FRAG}`); };
    m.customProgramCacheKey = () => "rtg-man"; this.mesh.material = m;
    const all = new Map<string, THREE.Bone>(); g.traverse((o) => { if ((o as THREE.Bone).isBone || moves.bones.includes(o.name)) all.set(o.name, o as THREE.Bone); }); this.bones = moves.bones.map((n) => all.get(n)); this.hips = all.get("Hips");
    // fingers rest half closed, never a flat hand
    all.forEach((o, n) => { const f = n.match(/(Left|Right)Hand(Index|Middle|Ring|Little|Thumb)(\d)/); if (f && f[2] !== "Thumb") o.rotateX(0.45); });
  }
  set ghost(v: number) { this.u.uGhost.value = v; this.mat.transparent = v > 0; this.mat.opacity = v > 0 ? 0.45 : 1; this.mesh.castShadow = !v; }
  place(x: number, z: number, yaw: number, y = 0) { this.root.position.set(x, y, z); this.root.rotation.y = yaw; return this; }
  length(clip: string) { return this.moves.clips[clip].secs; }
  info(clip: string) { return this.moves.clips[clip]; }
  /** Puts him in that picture of that move; with a second move, a share k of the way into it. */
  pose(clip: string, t: number, to?: string, t2 = 0, k = 0) {
    const M = this.moves, a = this.frame(clip, t), b = to && k > 0 ? this.frame(to, t2) : null, q = this.quat, r = this.quat2, one = (f: { i: number; j: number; u: number }, bone: number, o: THREE.Quaternion) => { const n = M.bones.length, p = (f.i * n + bone) * 4, s = (f.j * n + bone) * 4, Q = M.q, w = 1 - f.u; let d = 0; for (let e = 0; e < 4; e++) d += Q[p + e] * Q[s + e]; const v = d < 0 ? -f.u : f.u; o.set(Q[p] * w + Q[s] * v, Q[p + 1] * w + Q[s + 1] * v, Q[p + 2] * w + Q[s + 2] * v, Q[p + 3] * w + Q[s + 3] * v).normalize(); };
    this.bones.forEach((o, i) => { if (!o) return; one(a, i, q); if (b) { one(b, i, r); q.slerp(r, k); } o.quaternion.copy(q); });
    if (this.hips) { const h = (f: { i: number; j: number; u: number }, e: number) => M.h[f.i * 3 + e] * (1 - f.u) + M.h[f.j * 3 + e] * f.u, v = [0, 1, 2].map((e) => (b ? h(a, e) * (1 - k) + h(b, e) * k : h(a, e))); this.hips.position.set(v[0], v[1], v[2]); }
    return this;
  }
  private frame(clip: string, t: number) { const c = this.moves.clips[clip]; if (!c) throw new Error(`no move called ${clip}`); const last = c.n - 1; let f = (t * last) / c.secs; f = c.loop ? ((f % last) + last) % last : Math.min(last, Math.max(0, f)); const i = Math.min(last, Math.floor(f)); return { i: c.at + i, j: c.at + Math.min(last, i + 1), u: f - i }; }
  /** Where a joint is now, in the world. */
  joint(n: string, o = new THREE.Vector3()) { const b = this.bones[this.moves.bones.indexOf(n)]; this.root.updateMatrixWorld(true); return b ? o.setFromMatrixPosition(b.matrixWorld) : o; }
  free() { this.mat.dispose(); }
}
/** The packed body's 16-bit places back to metres, once. */
export function unpackBody(body: Body) {
  if (body.ready) return; body.ready = true; const q = body.meta.quant, m = body.scene.getObjectByName("Body") as THREE.SkinnedMesh; if (!q) return; const g = m.geometry, pos = g.getAttribute("position"), n = pos.count, P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { P[i * 3] = pos.getX(i) * q.scale + q.offset[0]; P[i * 3 + 1] = pos.getY(i) * q.scale + q.offset[1]; P[i * 3 + 2] = pos.getZ(i) * q.scale + q.offset[2]; } g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.computeBoundingSphere();
  const D = new THREE.Matrix4().makeScale(q.scale, q.scale, q.scale).setPosition(q.offset[0], q.offset[1], q.offset[2]).invert(); for (const b of m.skeleton.boneInverses) b.multiply(D);
}
