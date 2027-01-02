/** What is above the clouds and is not a doorway: the sky, the rocks, the grass on them, and the light drifting about. */
import * as T from "three";
import { DOORS, type Isle, ISLES, onTop, rim } from "../../../../lib/toss/sets/hall.plan";
import { FILM, LIGHT, OUT } from "../../scene/glsl";
import type { Moment, Stage, Tier } from "../../scene/stage";
import type { Kit } from "../../scene/toys";
import type { Extra } from "../art";
import { HEAVEN } from "./light";

const PASS = "varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }";
const rnd = (n: number) => { const x = Math.sin(n * 127.13 + 3.7) * 43758.5453; return x - Math.floor(x); };
/** Rock the same way round from every side: three pictures of it, mixed by which way the face looks. */
export const ROCK = /* glsl */ `uniform sampler2D tRock, tRockN;
vec3 rockAt(vec3 p, vec3 n, float s, out vec3 m) { vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; vec2 x = p.zy / s, y = p.xz / s, z = p.xy / s; vec2 a = texture2D(tRockN, x).xy * 2. - 1., b = texture2D(tRockN, y).xy * 2. - 1., c = texture2D(tRockN, z).xy * 2. - 1.; m = vec3(0., a.y, a.x) * w.x + vec3(b.x, 0., b.y) * w.y + vec3(c.x, c.y, 0.) * w.z; return texture2D(tRock, x).rgb * w.x + texture2D(tRock, y).rgb * w.y + texture2D(tRock, z).rgb * w.z; }
`;
const STEPS = 22, ROUND = 84;
/** One rock: a flat top with a soft edge, and a ragged root that narrows to a point. */
function isle(i: Isle): T.BufferGeometry {
  const P: number[] = [], I: number[] = [], n = ROUND + 1; const lump = (a: number, t: number) => 0.16 * Math.sin(a * 4 + i.seed + t * 5) + 0.12 * Math.sin(a * 7 - i.seed * 2 + t * 9) + 0.07 * Math.sin(a * 13 + t * 17 + i.seed) + 0.05 * Math.sin(a * 23 - t * 31);
  for (let k = 0; k <= STEPS; k++) for (let j = 0; j < n; j++) {
    const a = ((j % ROUND) / ROUND) * Math.PI * 2, R = rim(i, a); let r: number, y: number;
    if (k < 6) { r = R * [0, 0.3, 0.6, 0.85, 0.955, 1][k]; y = k < 4 ? 0 : k === 4 ? -0.02 : -0.16; } else { const t = (k - 5) / (STEPS - 5), L = lump(a, t), ledge = 0.05 * Math.sin(t * 26 + a * 2); r = R * Math.max(0, (1.03 - t * 0.35) * (1 - t ** 1.7) ** 0.9 * (1 + L * (0.35 + t) + ledge)); y = -0.16 - i.deep * t * (1 + 0.16 * L) - 0.5 * t; }
    P.push(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  for (let k = 0; k < STEPS; k++) for (let j = 0; j < ROUND; j++) { const a = k * n + j, b = a + 1, c = a + n, d = c + 1; if (k) I.push(a, b, c); I.push(b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.getAttribute("normal"); for (let k = 0; k <= STEPS; k++) { const a = k * n, b = a + ROUND, v = new T.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } for (let j = 0; j < n * 4; j++) N.setXYZ(j, 0, 1, 0); g.translate(...i.at); return g;
}
/** The worn way from where you stand to the first door: no grass there. */
const WAY = "float way(vec3 p) { float x = p.x - .35 * sin(p.z * .8); return (1. - smoothstep(.55, 1.05, abs(x))) * step(-7., p.z) * smoothstep(7.9, 5.6, p.z + .5 * sin(p.x * 5.)) * step(-1., p.y); }";
const way = (x: number, z: number) => z > -7 && z < 6.4 && Math.abs(x - 0.35 * Math.sin(z * 0.8)) < 0.95;

export class Live implements Extra {
  readonly group = new T.Group(); readonly materials: T.ShaderMaterial[] = []; tris = 0; private blades: T.InstancedBufferGeometry; private many: number; private kept: T.WebGLRenderTarget; private lit: number[] = DOORS.map(() => 0);
  constructor(kit: Kit, private stage: Stage) {
    const u = kit.u, own = (o: T.ShaderMaterialParameters) => { const m = new T.ShaderMaterial({ ...o, uniforms: { ...u, ...o.uniforms } }); m.toneMapped = false; this.materials.push(m); return m; };
    { /* what shiny things see: the same sky, once, small */ this.kept = new T.WebGLRenderTarget(256, 128, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.kept.texture.wrapS = T.RepeatWrapping; const m = new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: "varying vec2 q; void main() { q = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `${LIGHT}${HEAVEN} varying vec2 q; void main() { float a = (q.x - .5) * 6.2831853, e = (q.y - .5) * 3.1415927; vec3 d = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); gl_FragColor = vec4(sqrt(min(heaven(vec3(0., 3., 0.), d), vec3(3.)) / 3.), 1.); }` }), o = new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), m), s = new T.Scene(), gl = stage.gl, was = gl.getRenderTarget(); o.frustumCulled = false; s.add(o); m.toneMapped = false; gl.setRenderTarget(this.kept); gl.render(s, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); gl.setRenderTarget(was); o.geometry.dispose(); m.dispose(); u.uPano.value = this.kept.texture; }
    const sky = new T.Mesh(new T.SphereGeometry(1, 24, 16), own({ side: T.BackSide, depthWrite: false, vertexShader: "varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }", fragmentShader: `${LIGHT}${FILM}${HEAVEN} varying vec3 d; void main() { vec3 col = heaven(uEye, normalize(d)); float alpha = 1., soft01 = uFocus.w * .8; ${OUT} }` })); sky.frustumCulled = false; sky.renderOrder = 5; // after the rocks: most of it is behind them
    const rock = own({ vertexShader: PASS, uniforms: { tRock: { value: kit.pics.rock_d }, tRockN: { value: kit.pics.rock_nr }, tGrass: { value: kit.pics.lawn_d }, tSlab: { value: kit.pics.slab_d } }, fragmentShader: `${LIGHT}${FILM}${ROCK}${WAY} uniform sampler2D tGrass, tSlab; varying vec3 vP, vN; void main() {
  vec3 n0 = normalize(vN), v = normalize(uEye - vP), m, m2; float big = texture2D(uNoise, vP.xz * .05 + vP.y * .03).r, fine = texture2D(uNoise, vP.xz * .31).g;
  vec3 r = mix(rockAt(vP, n0, 4.2, m), rockAt(vP + 7., n0, 13., m2), .42) * vec3(1.55, 1.36, 1.14); r *= .72 + .5 * smoothstep(.3, .7, texture2D(uNoise, vec2(vP.x + vP.z, vP.y * 3.6) * .045).r); /* lying in beds */
  float top = smoothstep(.62, .84, n0.y + (fine - .5) * .3); vec3 g = mix(vec3(.060, .092, .020), vec3(.150, .135, .040), smoothstep(.35, .7, big)) * (.35 + 2.6 * luma(texture2D(tGrass, vP.xz / 1.9).rgb)) * (.75 + .5 * fine);
  float w = way(vP) * smoothstep(.25, .6, fine + way(vP) * .5); g = mix(g, mix(vec3(.20, .15, .095), r * 1.2, .4) * (.7 + .6 * fine), w);
  vec3 alb = mix(r, g, top), n = normalize(n0 + (m * .9 + m2 * .7) * (1. - .8 * top)); float moss = smoothstep(.45, .75, big + .35 * n0.y) * (1. - top); alb = mix(alb, vec3(.075, .085, .03), moss * .6);
  float sun = toySun(vP, n0) * ballSun(vP) * smoothstep(-.05, .2, dot(n0, uSunDir)), hid = .55 + .45 * smoothstep(-1., .5, n0.y) ; vec3 soft = (allRound(n) * hid + lampAt(vP, n)) * ballSky(vP, n0) * under(vP) * feet(vP.xz); float alpha = 1., soft01 = blurOf(vP);
  vec3 col = air(lit(alb, .9, n, v, soft, sun, .5), vP); ${OUT} }` });
    for (const i of ISLES) { const o = new T.Mesh(isle(i), rock); o.frustumCulled = true; this.group.add(o); this.tris += o.geometry.getIndex()!.count / 3; }
    // ---- grass: one thin leaf each, thick where you stand and at the edges, none on the worn way
    const at: number[] = [], up: number[] = []; let s = 1; for (const i of ISLES) { const n = Math.round(i.r * i.r * 250 * i.grass); for (let k = 0; k < n; k++) { const a = rnd(s++) * 6.2832, q = Math.sqrt(rnd(s++)), x = i.at[0] + Math.cos(a) * q * rim(i, a) * 0.985, z = i.at[2] + Math.sin(a) * q * rim(i, a) * 0.985; if (!onTop(i, x, z) || (i === ISLES[0] && way(x, z)) || DOORS.some((d) => Math.abs(x - d.at[0]) < d.w / 2 + 1 && Math.abs(z - d.at[2] - 0.15) < 1)) continue; if (i === ISLES[0] && Math.hypot(x, z - 4) < 0.45) continue; at.push(x, i.at[1], z, rnd(s++)); up.push(rnd(s++), rnd(s++), rnd(s++) < 0.022 ? 1 + Math.floor(rnd(s++) * 3) : 0); } }
    { /* in any order, so that fewer of them is thinner everywhere */ for (let k = at.length / 4 - 1; k > 0; k--) { const j = Math.floor(rnd(s++) * (k + 1)); for (let c = 0; c < 4; c++) [at[k * 4 + c], at[j * 4 + c]] = [at[j * 4 + c], at[k * 4 + c]]; for (let c = 0; c < 3; c++) [up[k * 3 + c], up[j * 3 + c]] = [up[j * 3 + c], up[k * 3 + c]]; } }
    const g = (this.blades = new T.InstancedBufferGeometry()); g.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.62, 0.55, 0, 0.62, 0.55, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); g.setAttribute("iA", new T.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute("iB", new T.InstancedBufferAttribute(new Float32Array(up), 3)); this.many = at.length / 4; g.instanceCount = this.many;
    const grass = new T.Mesh(g, own({ side: T.DoubleSide, vertexShader: `${LIGHT} attribute vec4 iA; attribute vec3 iB; varying vec3 vC; varying float vS; void main() { float h = position.y, big = texture2D(uNoise, iA.xz * .05).r, tall = (.07 + .15 * iB.x * iB.x) * (.6 + .9 * big) * (iB.z > .5 ? 1.25 : 1.), a = iA.w * 6.2832, lean = .35 + .5 * iB.y; vec2 w = vec2(cos(a), sin(a)), wind = vec2(1., .25) * (.35 * (texture2D(uNoise, iA.xz * .035 - uTime * .05).r - .42) + .05 * sin(uTime * 2.3 + iA.w * 40.)); vec3 p = iA.xyz; bool bloom = iB.z > .5 && h > .5; float wide = bloom ? .021 : .0105 * (1. - .2 * h); vec3 sd = normalize(cross(vec3(0., 1., 0.), uEye - p));
  p += sd * position.x * wide + vec3(0., h * tall, 0.) + vec3(w.x, 0., w.y) * lean * tall * h * h + vec3(wind.x, 0., wind.y) * h * h * tall * 1.6; vec3 tint = mix(vec3(.075, .125, .020), vec3(.26, .235, .055), big * .75 + .25 * iB.y); tint *= .45 + .75 * h; if (bloom) tint = iB.z < 1.5 ? vec3(.85, .80, .70) : iB.z < 2.5 ? vec3(.90, .42, .06) : vec3(.62, .25, .62);
  vec3 n = normalize(vec3(w.x * .35, 1., w.y * .35)), v = normalize(uEye - p); float through = pow(max(dot(-v, uSunDir), 0.), 3.), sun = toySun(iA.xyz + vec3(0., .05, 0.), vec3(0., 1., 0.)) * ballSun(p); vC = tint * (allRound(n) * (.5 + .5 * h) + lampAt(p, n) + uSunK * sun * (.42 + .30 * h + through * 1.5)) * feet(iA.xz) * mix(.55, 1., smoothstep(.14, .5, distance(iA.xz, uBall.xz))); vS = blurOf(p); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); vC = air(vC, p); }`, fragmentShader: `${LIGHT}${FILM} varying vec3 vC; varying float vS; void main() { vec3 col = vC; float alpha = 1., soft01 = vS; ${OUT} }` })); grass.frustumCulled = false; this.group.add(grass);
    this.group.add(sky);
  }
  tier(t: Tier) { this.blades.instanceCount = Math.round(this.many * [1, 0.8, 0.5, 0.28][t]); }
  /** The doors breathe a little; the open one is brightest. */
  frame(m: Moment) { const D = this.stage.u.uDoors.value as T.Vector4[]; DOORS.forEach((d, i) => { D[i].w = (d.open ? 3.1 : 1.15) * (0.92 + 0.08 * Math.sin(m.t * 1.3 + i * 2)) + this.lit[i]; }); }
  /** Somebody knocked: that one flares up. */
  flare(i: number, k: number) { this.lit[i] = k; }
  dispose() { this.group.traverse((o) => (o as T.Mesh).geometry?.dispose()); for (const m of this.materials) m.dispose(); this.kept.dispose(); (this.stage.u.uNoise.value as T.Texture).dispose(); }
}
