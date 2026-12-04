/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * CONTACT SHADOWS: a soft dark patch under every person, car and kart, so nobody floats (3D audit fix 1,
 * Dec 2026: "people float on Low", 13 areas). One instanced draw for the whole scene, on every tier.
 *
 *   const cs = installContactShadows(T, scene);          // after the scene is built; it runs itself
 *   cs.add(car, { w: 1.9, l: 4.4 });                     // a car or a kart: its own footprint
 *   person.userData.noContactShadow = true;               // a person with its own patch already (any ancestor)
 *
 * How it works:
 *   - People are found by themselves: every skinned mesh, grouped by its skeleton (body, hair and clothes
 *     share one), looked for again every `rescan` frames. So people added later get a patch too.
 *   - The patch sits under the middle of his two feet (the LeftFoot / RightFoot bones), stretched along the
 *     line between them, and fades and spreads as the feet leave the ground (a jump, a dive).
 *   - It updates itself in `scene.onBeforeRender` (three calls it once per render of the scene), so a scene
 *     needs one line, not a change to its loop.
 *   - Strength follows the renderer: no shadow map (Low, or the governor's "off" rung) = a clear patch;
 *     a live shadow map (Medium, High) = a faint contact darkening only, so it does not double the real
 *     shadow (`withShadows`, about half).
 *   - Never casts, never writes depth; drawn after the floor (renderOrder 1), pulled forward a hair
 *     (polygon offset) so it never flickers into the floor.
 */
import type * as THREE from "three";

export interface ContactShadowOptions {
  /**
   * The floor height (metres), or a function of x, z. Default 0. "root": each person's own top node (the one
   * the scene moves him by) stands on the floor, as in the street (pavement and road at two heights).
   */
  groundY?: number | ((x: number, z: number) => number) | "root";
  /** Patch darkness with no shadow map (Low). Default 0.62. */
  strength?: number;
  /** Patch darkness while a shadow map is live (Medium, High): only the contact. Default 0.26. */
  withShadows?: number;
  /** At most this many patches (the nearest to the camera win). Default 48. */
  max?: number;
  /** Look for new people every N renders. Default 30. */
  rescan?: number;
  /** Beyond this distance from the camera a patch fades out (metres). Default 60. */
  far?: number;
  /** Size of a person's patch, as a multiple of the usual (0.6 m across). Default 1. */
  personScale?: number;
}

export interface ContactShadows {
  /** A car, a kart or any rigid thing: a patch `w` wide and `l` long under it, turning with it. */
  add(obj: THREE.Object3D, size: { w: number; l: number; opacity?: number }): void;
  remove(obj: THREE.Object3D): void;
  /** Look for people now (after adding a crowd of them at once). */
  refresh(): void;
  /** How many patches the last frame drew. */
  count(): number;
  readonly mesh: THREE.InstancedMesh;
  dispose(): void;
}

const FOOT = /^(mixamorig:?)?(LeftFoot|RightFoot|foot_[lr]|Foot_[LR])$/;
/** The ankle bone stands about this high when the foot is flat on the floor (metres). */
const ANKLE_H = 0.085;
/** The patch lies this far above the floor: over the lines and decals a place paints at 1 to 2 cm. */
const LIFT = 0.024;
/** Over this height above the floor (metres, from the ankle at rest) a person's patch is gone. */
const FADE_H = 1.1;

interface Person { key: string; meshes: any[]; feet: any[]; hips: any; top: any }
interface Rigid { obj: any; w: number; l: number; opacity: number }

const VERT = /* glsl */ `
attribute float aShade;
varying vec2 vUv;
varying float vShade;
void main() {
  vUv = uv;
  vShade = aShade;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`;
const FRAG = /* glsl */ `
uniform float uStrength;
varying vec2 vUv;
varying float vShade;
void main() {
  vec2 d = (vUv - 0.5) * 2.0;
  float r2 = dot(d, d);
  // a soft core with a long falloff: dark right under the feet, nothing at the rim
  float a = exp(-r2 * 3.2) * (1.0 - smoothstep(0.7, 1.0, r2));
  gl_FragColor = vec4(0.0, 0.0, 0.0, a * vShade * uStrength);
}`;

function visibleChain(o: any): boolean {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}
function optedOut(o: any): boolean {
  for (let p = o; p; p = p.parent) if (p.userData?.noContactShadow) return true;
  return false;
}

export function installContactShadows(T: any, scene: THREE.Scene, o: ContactShadowOptions = {}): ContactShadows {
  const max = o.max ?? 48, rescan = o.rescan ?? 30, far = o.far ?? 60, pScale = o.personScale ?? 1;
  const strength = o.strength ?? 0.62, withShadows = o.withShadows ?? 0.26;
  const byRoot = o.groundY === "root";
  const ground = typeof o.groundY === "function" ? o.groundY : (() => (typeof o.groundY === "number" ? o.groundY : 0));

  const geo = new T.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const shade = new T.InstancedBufferAttribute(new Float32Array(max), 1);
  shade.setUsage?.(T.DynamicDrawUsage);
  geo.setAttribute("aShade", shade);
  const mat = new T.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms: { uStrength: { value: strength } },
    transparent: true, depthWrite: false, depthTest: true, fog: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const mesh = new T.InstancedMesh(geo, mat, max);
  mesh.instanceMatrix.setUsage?.(T.DynamicDrawUsage);
  mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.renderOrder = 1; mesh.name = "contact-shadows";
  mesh.userData.noContactShadow = true;
  (mesh as any).raycast = () => {};
  scene.add(mesh);

  let people: Person[] = [];
  const rigid: Rigid[] = [];
  let frame = 0;
  const v = new T.Vector3(), v2 = new T.Vector3(), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), sc = new T.Vector3(), pos = new T.Vector3();

  const scan = () => {
    const by = new Map<string, Person>();
    scene.traverse((m: any) => {
      if (!m.isSkinnedMesh || !m.skeleton?.bones?.length) return;
      if (optedOut(m)) return;
      const bones = m.skeleton.bones, key = bones[0].uuid;
      let p = by.get(key);
      if (!p) {
        const feet = bones.filter((b: any) => FOOT.test(b.name)).slice(0, 2);
        const hips = bones.find((b: any) => /hips$/i.test(b.name)) ?? bones[0];
        let top = m;
        while (top.parent && top.parent !== scene) top = top.parent;
        p = { key, meshes: [], feet, hips, top };
        by.set(key, p);
      }
      p.meshes.push(m);
    });
    people = Array.from(by.values());
  };

  type Cand = { d2: number; x: number; y: number; z: number; yaw: number; w: number; l: number; s: number };
  const cands: Cand[] = [];
  const update = (renderer: any, camera: any) => {
    if (frame++ % rescan === 0) scan();
    const shadowsLive = !!renderer?.shadowMap?.enabled;
    mat.uniforms.uStrength.value = shadowsLive ? withShadows : strength;
    const cam = camera?.matrixWorld?.elements;
    const cx = cam ? cam[12] : 0, cy = cam ? cam[13] : 0, cz = cam ? cam[14] : 0;
    cands.length = 0;
    for (const p of people) {
      let shown = false;
      for (const m of p.meshes) if (m.parent && visibleChain(m)) { shown = true; break; }
      if (!shown) continue;
      let x: number, z: number, footY: number, yaw = 0, spread = 0;
      if (p.feet.length === 2) {
        p.feet[0].getWorldPosition(v); p.feet[1].getWorldPosition(v2);
        x = (v.x + v2.x) / 2; z = (v.z + v2.z) / 2; footY = Math.min(v.y, v2.y);
        const dx = v2.x - v.x, dz = v2.z - v.z;
        spread = Math.min(1.2, Math.hypot(dx, dz));
        yaw = Math.atan2(dx, dz);
      } else {
        p.hips.getWorldPosition(v);
        x = v.x; z = v.z; footY = NaN; // no feet bones: flat on the floor
      }
      const g = byRoot ? (p.top.getWorldPosition(v2), v2.y) : ground(x, z);
      const h = Number.isNaN(footY) ? 0 : Math.max(0, footY - g - ANKLE_H);
      const fade = Math.max(0, 1 - h / FADE_H);
      if (fade <= 0.01) continue;
      const d2 = (x - cx) ** 2 + (g - cy) ** 2 + (z - cz) ** 2;
      const distFade = 1 - Math.max(0, Math.min(1, (Math.sqrt(d2) - far * 0.75) / (far * 0.25)));
      if (distFade <= 0) continue;
      const grow = 1 + h * 0.6;
      // the patch: along the feet line it covers both feet; across, a foot's length and a bit
      cands.push({ d2, x, y: g, z, yaw, l: (0.62 + spread) * grow * pScale, w: 0.6 * grow * pScale, s: fade * fade * distFade });
    }
    for (const r of rigid) {
      if (!r.obj.parent || !visibleChain(r.obj)) continue;
      r.obj.updateWorldMatrix(true, false);
      r.obj.matrixWorld.decompose(pos, q, sc);
      const g = ground(pos.x, pos.z);
      const h = Math.max(0, pos.y - g);
      const fade = Math.max(0, 1 - h / (FADE_H * 2));
      if (fade <= 0.01) continue;
      v.set(0, 0, 1).applyQuaternion(q);
      const d2 = (pos.x - cx) ** 2 + (g - cy) ** 2 + (pos.z - cz) ** 2;
      const distFade = 1 - Math.max(0, Math.min(1, (Math.sqrt(d2) - far * 0.75) / (far * 0.25)));
      if (distFade <= 0) continue;
      cands.push({ d2, x: pos.x, y: g, z: pos.z, yaw: Math.atan2(v.x, v.z), w: r.w * 1.15, l: r.l * 1.08, s: fade * distFade * r.opacity });
    }
    if (cands.length > max) cands.sort((a, b) => a.d2 - b.d2);
    const n = Math.min(max, cands.length);
    for (let i = 0; i < n; i++) {
      const c = cands[i];
      q.setFromAxisAngle(up, c.yaw);
      m4.compose(pos.set(c.x, c.y + LIFT, c.z), q, sc.set(c.w, 1, c.l));
      mesh.setMatrixAt(i, m4);
      shade.array[i] = c.s;
    }
    mesh.count = n;
    if (typeof window !== "undefined") (window as any).__contactShadows = { patches: n, people: people.length, live: shadowsLive };
    mesh.instanceMatrix.needsUpdate = true;
    shade.needsUpdate = true;
  };

  const prev = (scene as any).onBeforeRender;
  (scene as any).onBeforeRender = function (renderer: any, s: any, camera: any, target: any) {
    if (typeof prev === "function") prev.call(this, renderer, s, camera, target);
    try { update(renderer, camera); } catch { /* a person being torn down mid-frame: next frame */ }
  };

  return {
    mesh,
    add(obj, size) { rigid.push({ obj, w: size.w, l: size.l, opacity: size.opacity ?? 1 }); obj.userData.noContactShadow = true; },
    remove(obj) { const i = rigid.findIndex((r) => r.obj === obj); if (i >= 0) rigid.splice(i, 1); },
    refresh: scan,
    count: () => mesh.count,
    dispose() {
      (scene as any).onBeforeRender = prev ?? (() => {});
      mesh.removeFromParent(); geo.dispose(); mat.dispose();
      people = []; rigid.length = 0;
    },
  };
}
