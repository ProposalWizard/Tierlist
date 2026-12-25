/**
 * WET TUESDAY: the footballer (public/wet-tuesday/men.bin, made by
 * tools/wet-tuesday/men.py). One small body shared by everybody: 3,800
 * triangles, one draw each. Kit, skin, hair, gloves and build are painted or
 * stretched here. No loader needed, just numbers.
 */
import * as T from "three";
import { asset } from "../../gameAsset";

interface Head { n: number; ni: number; bones: string[]; parent: number[]; rest: number[][]; fps: number; clips: Record<string, [number, number, number, number]>; tall: number; at: Record<string, number> }
export interface Men { geo: T.BufferGeometry; head: Head; clips: Map<string, T.AnimationClip>; hit: (c: string) => number }
export async function loadMen(): Promise<Men> {
  const [head, bin] = await Promise.all([fetch(asset("/wet-tuesday/men.json")).then((r) => r.json() as Promise<Head>), fetch(asset("/wet-tuesday/men.bin")).then((r) => r.arrayBuffer())]);
  const { n, ni, at } = head, S = 2.2 / 32767, raw = new Int16Array(bin, at.pos, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < pos.length; i++) pos[i] = raw[i] * S;
  const nr = new Int8Array(bin, at.nor, n * 3), nor = new Float32Array(n * 3); for (let i = 0; i < nor.length; i++) nor[i] = nr[i] / 127;
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.BufferAttribute(nor, 3)); const kd = new Uint8Array(bin, at.kind, n * 2), kf = new Float32Array(n * 2); for (let i = 0; i < n; i++) { kf[i * 2] = kd[i * 2]; kf[i * 2 + 1] = kd[i * 2 + 1] / 255; }
  geo.setAttribute("aKind", new T.BufferAttribute(kf, 2)); geo.setAttribute("skinIndex", new T.BufferAttribute(new Uint8Array(bin, at.jo, n * 4), 4)); geo.setAttribute("skinWeight", new T.BufferAttribute(new Uint8Array(bin, at.we, n * 4), 4, true)); geo.setIndex(new T.BufferAttribute(new Uint16Array(bin, at.idx, ni), 1)); geo.computeBoundingSphere();
  const B = head.bones.length, frames = Object.values(head.clips).reduce((s, c) => s + c[1], 0), q = new Int16Array(bin, at.q, frames * B * 4), p = new Int16Array(bin, at.p, frames), clips = new Map<string, T.AnimationClip>();
  for (const [name, [from, count, loop]] of Object.entries(head.clips)) {
    const N = loop ? count + 1 : count, times = Array.from({ length: N }, (_, i) => i / head.fps), tr: T.KeyframeTrack[] = [];
    for (let b = 0; b < B; b++) { const v: number[] = []; for (let i = 0; i < N; i++) { const o = (from + (i % count)) * B * 4 + b * 4; v.push(q[o] / 32767, q[o + 1] / 32767, q[o + 2] / 32767, q[o + 3] / 32767); } tr.push(new T.QuaternionKeyframeTrack(`${head.bones[b]}.quaternion`, times, v)); }
    const r = head.rest[0], v: number[] = []; for (let i = 0; i < N; i++) v.push(r[0], r[1] + p[from + (i % count)] / 10000, r[2]); tr.push(new T.VectorKeyframeTrack("pelvis.position", times, v));
    clips.set(name, new T.AnimationClip(name, (N - 1) / head.fps, tr));
  }
  return { geo, head, clips, hit: (c) => head.clips[c]?.[3] ?? 0 };
}

export interface Look { shirt: string; trim: string; shorts?: string; socks?: string; skin?: string; hair?: string; gloves?: boolean; pony?: boolean; bald?: boolean; bib?: boolean; wide?: number; tall?: number }
export const SKINS = ["#e9b893", "#d79c74", "#b87a52", "#8a5636", "#5c3723", "#f0c8a8"], HAIRS = ["#17110e", "#2c1c12", "#5b3a20", "#0d0b0b", "#a8752e", "#7a2f16"];
export class Fig {
  root = new T.Group(); mix: T.AnimationMixer; mesh: T.SkinnedMesh; bones: Record<string, T.Bone> = {}; private act = new Map<string, T.AnimationAction>(); private base = ""; private shot: T.AnimationAction | null = null; shotName = ""; private shotT = 0; private fade = 0.12; col: { value: T.Color[] }; flash = { value: 0 }; ghost = { value: 1 }; private look = { value: new T.Vector2() }; face = 0;
  constructor(private men: Men, look: Look, rim: { value: T.Color }) {
    const h = men.head, list = h.bones.map((n, i) => { const b = new T.Bone(); b.name = n; const p = h.parent[i], r = h.rest[i], o = p < 0 ? [0, 0, 0] : h.rest[p]; b.position.set(r[0] - o[0], r[1] - o[1], r[2] - o[2]); this.bones[n] = b; return b; }); h.parent.forEach((p, i) => { if (p >= 0) list[p].add(list[i]); });
    this.col = { value: Array.from({ length: 10 }, () => new T.Color()) }; const u = { uCol: this.col, uFlash: this.flash, uRim: rim, uLook: this.look };
    const mat = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aKind; uniform vec2 uLook; flat varying float vKi; varying vec2 vK; varying vec3 vR;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvK = aKind; vKi = aKind.x; vR = position; if (aKind.x > 7.5 && aKind.x < 8.5 && uLook.x < 0.5) transformed = vec3(0.0, 1.62, 0.0); if (aKind.x > 4.5 && aKind.x < 5.5 && uLook.y > 0.5) transformed = mix(transformed, vec3(0.0, 1.66, 0.0), 0.12);");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uCol[10]; uniform float uFlash; uniform vec3 uRim; flat varying float vKi; varying vec2 vK; varying vec3 vR;")
        .replace("vec4 diffuseColor = vec4( diffuse, opacity );", `int k = int(vKi + 0.5); float nk = length(vec2(vR.x, vR.z + 0.035)); bool trim = false;
          // Straight edges on the cloth, whatever the triangles do: a round collar, level shorts, level sock tops.
          if ((k == 0 || k == 1) && vR.y > 1.3 && abs(vR.x) < 0.24) { bool skin = nk < 0.088 || (vR.y > 1.53 && abs(vR.x) < 0.1); k = skin ? 0 : 1; trim = !skin && nk < 0.106; }
          if (k == 0 && vR.y > 0.93 && vR.y <= 1.3) k = 1; if (k == 0 && vR.y > 0.585 && vR.y <= 0.93) k = 2; if (k == 0 && vR.y < 0.45 && vR.y > 0.1) k = 3;
          vec3 paint = uCol[0]; for (int i = 1; i < 10; i++) if (i == k) paint = uCol[i];
          if (trim || (k == 1 && abs(vR.x) > 0.32)) paint = uCol[2]; if (k == 3 && vR.y > 0.415) paint = uCol[1];
          if (k == 0 || k == 6 || k == 7) paint *= vec3(1.06, 0.9, 0.8);
          float ao = k == 1 ? max(vK.y, 0.66) : vK.y; paint *= mix(0.34, 1.0, smoothstep(0.12, 0.85, ao)); vec4 diffuseColor = vec4(paint, opacity);`)
        .replace("#include <opaque_fragment>", `float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.4); vec3 upv = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); outgoingLight += uRim * fr * (0.35 + 0.65 * clamp(dot(normal, upv) + 0.25, 0.0, 1.0)) * (0.4 + 0.6 * ao) * (k == 0 || k == 6 || k == 7 ? vec3(0.62, 0.5, 0.42) : vec3(1.0)); outgoingLight = mix(outgoingLight, vec3(1.3), uFlash);\n#include <opaque_fragment>`);
    }; mat.customProgramCacheKey = () => "wt-man-2";
    this.mesh = new T.SkinnedMesh(men.geo, mat); this.mesh.add(list[0]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(list)); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.root.add(this.mesh); this.mix = new T.AnimationMixer(this.mesh); this.dress(look);
  }
  dress(l: Look) {
    const c = this.col.value, skin = l.skin ?? SKINS[0], sh = l.shorts ?? l.trim; c[0].set(skin); c[1].set(l.shirt); c[2].set(sh); c[3].set(l.socks ?? l.shirt); c[4].set("#0c0d10"); c[5].set(l.bald ? skin : l.hair ?? HAIRS[0]); c[6].set(l.gloves ? l.shirt : skin); c[7].set(l.gloves ? "#e9f3f5" : skin); c[8].copy(c[5]); c[9].set("#120d0b"); this.look.value.set(l.pony ? 1 : 0, l.bald ? 1 : 0);
    const w = l.wide ?? 1, t = l.tall ?? 1; this.mesh.scale.set(t * w, t, t * w);
  }
  private get(n: string) { let a = this.act.get(n); if (!a) { a = this.mix.clipAction(this.men.clips.get(n)!); this.act.set(n, a); } return a; }
  /** The move that goes on until told otherwise. */
  loop(n: string, rate = 1, fade = 0.16) { const a = this.get(n); a.timeScale = rate; if (this.base === n) return; const was = this.base ? this.get(this.base) : null; const share = was && /jog|run|dribble|walk/.test(n) && /jog|run|dribble|walk/.test(this.base); a.reset().setLoop(T.LoopRepeat, 1e9).play(); if (share) a.time = (was!.time / was!.getClip().duration) * a.getClip().duration; if (was && !this.shot) { a.setEffectiveWeight(1); was.crossFadeTo(a, fade, false); } else if (was) { was.stop(); } if (this.shot) a.setEffectiveWeight(0); else if (!was) a.setEffectiveWeight(1); this.base = n; }
  /** Once, then back to what he was doing. from = seconds in, so the boot meets the ball on time. */
  once(n: string, rate = 1, from = 0, fade = 0.08) { if (!this.men.clips.has(n)) return; const a = this.get(n), old = this.shot; if (old && old !== a) old.fadeOut(fade); a.reset(); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = rate; a.time = from; a.setEffectiveWeight(1).fadeIn(fade).play(); if (this.base && !old) this.get(this.base).fadeOut(fade); this.shot = a; this.shotName = n; this.shotT = (a.getClip().duration - from) / rate; this.fade = 0.16; }
  get busy() { return !!this.shot; }
  end(fade = 0.16) { if (!this.shot) return; this.shot.fadeOut(fade); this.shot = null; this.shotName = ""; if (this.base) { const b = this.get(this.base); b.enabled = true; b.setEffectiveWeight(1).fadeIn(fade).play(); } }
  update(dt: number) { if (this.shot && (this.shotT -= dt) <= this.fade) this.end(this.fade); this.mix.update(dt); }
  /** Turn towards an angle the short way round. */
  turn(to: number, dt: number, k = 12) { let d = to - this.face; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; this.face += d * Math.min(1, dt * k); this.root.rotation.y = this.face; }
  dispose() { this.mix.stopAllAction(); (this.mesh.material as T.Material).dispose(); this.mesh.skeleton.dispose(); this.root.removeFromParent(); }
}
