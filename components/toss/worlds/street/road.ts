/** Wet ground: a real mirror picture of the street, broken up by the tarmac and stretched the way wet roads stretch lights. */
import * as T from "three";
import { FILM, LIGHT, OUT, QUICK } from "../../scene/glsl";
import { BUMP, type Pics, type Uniforms, VERT } from "../../scene/materials";
import type { Stage, Tier } from "../../scene/stage";

export const roadUniforms = (): Uniforms => ({ uMir: { value: null }, uMirM: { value: new T.Matrix4() }, uMirOn: { value: 0 }, uWet: { value: 1 }, /* puddles somebody put there (x, z, half sizes), and how much drier the rest is */ uPud: { value: Array.from({ length: 3 }, () => new T.Vector4(0, 99, 0.1, 0.1)) }, uDry: { value: 0 } });

export function wet(u: Uniforms, pics: Pics, name: "tar" | "pave"): T.ShaderMaterial {
  const m = new T.ShaderMaterial({ defines: { STILL: "", LAMPS: "", [name.toUpperCase()]: "" }, vertexShader: VERT, uniforms: { ...u, tD: { value: pics[`${name}_d`] }, tNR: { value: pics[`${name}_nr`] } }, fragmentShader: `${LIGHT}${FILM}
varying vec3 vP, vN; varying vec2 vUv; centroid varying vec3 vSoft, vTint, vLamp; centroid varying vec2 vSunPaint;
uniform sampler2D tD, tNR, uMir; uniform mat4 uMirM; uniform float uMirOn, uWet, uDry; uniform vec4 uPud[3];
${BUMP}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(hash(i), hash(i + vec2(1., 0.)), k.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), k.x), k.y); }
// ---- rings where drops land, two layers of them
vec2 rings(vec2 p) { vec2 g = vec2(0.); for (int i = 0; i < 2; i++) { vec2 q = p * (i == 0 ? 5.2 : 7.7) + float(i) * 13.7, c = floor(q); float h = hash(c), t = fract(uTime * 1.5 + h * 9.); vec2 o = q - c - .5 - (vec2(hash(c + 3.1), hash(c + 7.7)) - .5) * .5; float d = length(o), r = t * .5, k = smoothstep(.07, 0., abs(d - r)) * (1. - t) * step(h, uRain * .9); g += o / max(d, 1e-3) * k * sign(d - r); } return g; }
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP); vec3 pic = texture2D(tD, vUv).rgb, nr = texture2D(tNR, vUv).rgb; float far = distance(vP, uEye);
  float low = noise(vP.xz * .52) * .62 + noise(vP.xz * 1.7 + 4.) * .28 + noise(vP.xz * 5.) * .10;
  #ifdef PAVE
    low -= .07;
  #else
    low += .10 * smoothstep(2.35, 3.05, abs(vP.x)) * step(vP.z, 7.4); // water lies along the kerbs
  #endif
  low -= uDry;
  #ifdef TAR
    for (int i = 0; i < 3; i++) { vec2 e = (vP.xz - uPud[i].xy) / uPud[i].zw; low = mix(low, .82, smoothstep(1.06, .86, length(e) + (noise(vP.xz * 3.1) - .5) * .28)); }
  #endif
  float pool = smoothstep(.50, .60, low + (1. - nr.z) * .06) * uWet, damp = uWet;
  vec3 b = bump(n, vP, vUv, (nr.xy * 2. - 1.) * mix(.9, .28, damp) * (1. - pool)); vec2 rg = uRain > .01 && far < 9. ? rings(vP.xz) * uRain * (.35 + .65 * pool) * smoothstep(9., 4., far) : vec2(0.);
  b = normalize(b + vec3(rg.x, 0., rg.y) * .35 + pool * .004 * vec3(sin(vP.x * 9. + uTime * 1.1), 0., cos(vP.z * 8. - uTime)));
  float rough = mix(clamp(nr.z * .9, .2, 1.), .20, damp * .75); rough = mix(rough, .045, pool);
  vec3 alb = pic * vTint * mix(1., .52, damp) * mix(1., .8, pool); alb = mix(alb, alb * .85, 0.);
  vec3 soft = softGround(vP.xz) * mix(1., clamp(luma(vSoft) / max(luma(softGround(vP.xz)), .02), .3, 1.05), .25);
  if (abs(vP.x) > 8.8 || vP.z < -45.5) soft = vSoft * uSkyT + vLamp * lampOn(vP);
  float edge = step(abs(vP.x), 8.8) * step(-45.5, vP.z), sun = mix(vSunPaint.x, textureLod(uSheet, groundAt(vP.xz), 0.).r, edge) * toySun(vP, vN);
  float ff = feet(vP.xz), un = under(vP); soft *= ff * ballSky(vP, vec3(0., 1., 0.)) * un; sun *= ballSun(vP) * un;
  // the sun on wet ground is a long streak, not a dot
  float nv = max(dot(b, v), .02), F = .022 + .978 * pow(1. - nv, 5.); vec3 col = alb * (soft + uSunK * max(uSunDir.y, 0.) * sun);
  vec3 h = normalize(uSunDir + v); float a = max(rough * rough, .012), a2 = a * a, nh = max(dot(b, h), 0.), q = nh * nh * (a2 - 1.) + 1.; col += uSunK * sun * min(a2 / (q * q), 40.) * F * .11;
  vec3 r = reflect(-v, b); r.y = abs(r.y); vec3 see;
  if (uMirOn > .5) {
    vec4 m = uMirM * vec4(vP.x, 0., vP.z, 1.); vec2 at = m.xy / m.w; float k = mix(1., .22, pool) * rough / .2; at += b.xz * vec2(.10, .16) * mix(.55, 1., pool); float lod = mix(2.6, .0, pool) * min(1., 8. / far + .35);
    see = vec3(0.); float w = 0.; for (int i = -3; i <= 3; i++) { float o = float(i), g = exp(-o * o * .16); see += unsqueeze(textureLod(uMir, clamp(at + vec2(o * .0015, o * .017) * k * mix(1., .5, smoothstep(4., 20., far)), .002, .998), lod).rgb) * g; w += g; } see = min(see / w, vec3(12.));
  } else see = mirror(r, max(rough, .12)) + vec3(1., .6, .28) * lampOn(vP) * .25;
  // rough wet stone gives back less the rougher it is, but at a slant almost everything
  col = mix(col, see, clamp(F * mix(.62, 1., pool) * damp + pool * .02, 0., 1.) * mix(1., un, .75));
  col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.;
  ${OUT}
}` });
  m.toneMapped = false; return m;
}

const UP = new T.Vector3(0, 1, 0), MESH = /^(tar|pave|slab@g|plain@g|slab@y)/;
/** On a phone what you see in a puddle is drawn every other frame (the road reads it from where the camera was then, so it lies still), but at once after a cut. */
export class Turns {
  private n = 0; private at = new T.Vector3(1e9, 0, 0); private q = new T.Quaternion();
  skip(cam: T.Camera) { if (!QUICK) return false; const cut = this.at.distanceToSquared(cam.position) > 0.25 || Math.abs(this.q.dot(cam.quaternion)) < 0.9992; if (!cut && this.n++ % 2) return true; this.n = 1; this.at.copy(cam.position); this.q.copy(cam.quaternion); return false; }
}
/** Draws the street upside down, once a frame, into a small picture the road reads. */
export class Mirror {
  private cam = new T.PerspectiveCamera(); private rt: T.WebGLRenderTarget | null = null; private flat: T.Object3D[] | null = null; private share = 0.5; private on = true; private look = new T.Vector3(); private M = new T.Matrix4();
  /** `flat`: which pieces are the mirror (not drawn in it). `y`: how high it lies. `clip`: leave out what is under it (needed when there is a lot down there). */
  constructor(private stage: Stage, private mesh = MESH, public y = 0, private clip = false) {}
  private turn = new Turns(); private plane = new T.Plane(); private cp = new T.Vector4(); private q = new T.Vector4();
  tier(t: Tier) { this.on = t < 3; this.share = [0.5, 0.42, 0.3, 0.3][t]; this.stage.u.uMirOn.value = this.on ? 1 : 0; }
  draw() {
    const { gl, scene, u, cam } = this.stage; if (!this.on || cam.position.y < this.y + 0.05) return; if (this.turn.skip(cam)) return; const W = gl.domElement.width, H = gl.domElement.height, w = Math.max(64, Math.round(W * this.share)), h = Math.max(64, Math.round(H * this.share));
    if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, samples: 0 }); u.uMir.value = this.rt.texture; }
    if (!this.flat) { this.flat = []; scene.traverse((o) => { if (this.mesh.test((o.userData.name as string) ?? "")) this.flat!.push(o); }); }
    // stand under the road, looking up at what it mirrors
    const c = this.cam; c.position.copy(cam.position); c.position.y = 2 * this.y - c.position.y; cam.getWorldDirection(this.look); this.look.y *= -1; this.look.add(c.position); c.up.set(0, 1, 0); c.lookAt(this.look); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.updateMatrixWorld(true);
    (u.uMirM.value as T.Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(this.M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    if (this.clip) { const p = this.plane.set(UP, -this.y + 0.02).applyMatrix4(c.matrixWorldInverse), k = this.cp.set(p.normal.x, p.normal.y, p.normal.z, p.constant), e = c.projectionMatrix.elements, q = this.q.set((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; }
    const eye = u.uEye.value as T.Vector3, keep = eye.clone(), hid = u.uFocus.value.w; eye.copy(c.position); u.uFocus.value.w = 0; this.stage.cull(c); for (const o of this.flat) o.visible = false; const tex = u.uMir.value; u.uMir.value = null;
    gl.setRenderTarget(this.rt); gl.clear(); gl.render(scene, c); gl.setRenderTarget(null); u.uMir.value = tex; eye.copy(keep); u.uFocus.value.w = hid; for (const o of this.flat) o.visible = true;
  }
  dispose() { this.rt?.dispose(); this.rt = null; }
}
