/** The Moon as the picture sees it: the sky, the dust, the base, the one shadow they throw, and the rocket with its fire. */
import * as T from "three";
import { BOWL, height, ROCKET } from "../../../../lib/toss/sets/moon.plan";
import type { Level } from "../../../../lib/toss/types";
import { FILM, LIGHT } from "../../scene/glsl";
import type { Uniforms } from "../../scene/materials";
import type { Moment, Stage } from "../../scene/stage";
import type { Kit } from "../../scene/toys";
import type { Extra } from "../art";
import { base, rocket } from "./base";
import { bowl, dust, sheet } from "./ground";
import { SUN } from "./light";
import { shell } from "./shell";
import { earth, mirrorOf, space } from "./sky";

export const KEEP = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;
const END = "\n#ifdef DIRECT\n  gl_FragColor = vec4(film(col), alpha);\n#else\n  gl_FragColor = vec4(squeeze(col), alpha);\n#endif\n", BIG = 2048;

/** The rocket, its door and its fire. The toy only says when it goes; from then on everything follows from the time. */
export class Ship {
  readonly group = new T.Group(); readonly blast = new T.Group(); private door: T.Mesh; private flame: T.Mesh; private fm: T.ShaderMaterial; private dm: T.ShaderMaterial; /** seconds since the ball went in, below 0 = waiting */ t = -1;
  constructor(kit: Kit, m: T.ShaderMaterial, own: (o: T.ShaderMaterialParameters) => T.ShaderMaterial) {
    const { body, door } = rocket(), b = new T.Mesh(body, m); this.door = new T.Mesh(door, m); this.door.position.set(0, ROCKET.bay.y0 - 0.06, 1.62); this.group.add(b, this.door); this.group.position.set(ROCKET.x, 0, ROCKET.z);
    this.fm = own({ ...KEEP, side: T.DoubleSide, blendDst: T.OneFactor, uniforms: { uT: { value: 0 }, uK: { value: 0 } }, vertexShader: `uniform float uT, uK; varying vec2 q; varying vec3 vP, vN; void main() { q = uv; float k = 1. - uv.y, w = (.34 + .62 * sqrt(k) - .55 * k * k) * (1. + .05 * sin(uT * 47. + k * 9.)); vec3 p = vec3(position.x * w, .55 - k * (4.6 + .5 * sin(uT * 31.)) * uK, position.z * w); vN = normalize(mat3(modelMatrix) * vec3(position.x, .2, position.z)); vec4 a = modelMatrix * vec4(p, 1.); vP = a.xyz; gl_Position = projectionMatrix * viewMatrix * a; }`,
      fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying vec3 vP, vN; uniform float uK, uT; void main() { float k = 1. - q.y, f_ = abs(dot(normalize(vN), normalize(uEye - vP))); float core = smoothstep(.45, 1., f_) * smoothstep(.75, .0, k); vec3 col = mix(vec3(1., .34, .08) * 3., vec3(1., .86, .62) * 16., core); col += vec3(.3, .5, 1.) * 4. * smoothstep(.16, .0, k); float dia = .75 + .25 * sin(k * 34. - uT * 60.); float alpha = clamp(f_ * f_ * (1. - k) * (1. - k * .4) * dia * 1.2 * smoothstep(0., .25, uK), 0., 1.); if (alpha < .004) discard; ${END} }` });
    this.flame = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 28, 14, true), this.fm); this.flame.frustumCulled = false; this.flame.renderOrder = 9; this.group.add(this.flame);
    // dust thrown out along the ground: there is no air to hold it up, so it flies flat and falls
    const g = new T.InstancedBufferGeometry(), n = 150, s = new Float32Array(n * 4); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < s.length; i++) { const x = Math.sin(i * 91.7) * 43758.5; s[i] = x - Math.floor(x); } g.setAttribute("iS", new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    this.dm = own({ ...KEEP, uniforms: { uT: { value: -1 } }, vertexShader: `${LIGHT} attribute vec4 iS; uniform float uT; varying vec2 q; varying vec4 vC; varying float vS; void main() { q = position.xy; vS = iS.w * 40.; float born = .9 + iS.x * 3.4, a = uT - born; if (a < 0. || uT < 0.) { gl_Position = vec4(9.); vC = vec4(0.); return; } float an = iS.y * 6.2832, v = 5. + 9. * iS.z, d = 1.6 + v * a / (1. + a * .28), h = .3 + (1.2 + 2.6 * iS.w) * a - .88 * a * a; float r = .7 + a * 1.5; vec3 p = vec3(${ROCKET.x}., max(h, .15), ${ROCKET.z}.) + vec3(sin(an) * d, 0., cos(an) * d); vec4 c = viewMatrix * vec4(p, 1.); float fire = uFire / (1. + d * d * .05); vC = vec4(vec3(.30, .295, .285) * (uSunK * .55 + vec3(1., .5, .2) * 3.4 * fire), .40 * smoothstep(0., .25, a) * exp(-a * .62)); c.xy += q * r; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying vec4 vC; varying float vS; void main() { float d = length(q), n = textureLod(uGobo, q * .11 + vS, 1.).r * .7 + textureLod(uGobo, q * .27 - vS, 1.).g * .5; float alpha = vC.a * smoothstep(1., .1, d + (n - .55) * .8) * smoothstep(1., .65, d); if (alpha < .004) discard; vec3 col = vC.rgb; ${END} }` });
    const o = new T.Mesh(g, this.dm); o.frustumCulled = false; o.renderOrder = 10; this.blast.add(o); this.pose(-1, kit.u);
  }
  /** Seconds since the ball went in. Shut the door, light it, go. */
  pose(t: number, u: Uniforms) {
    this.t = t; const e = Math.min(1, Math.max(0, (t - 0.15) / 0.75)), k = e * e * (3 - 2 * e); this.door.rotation.x = -(Math.PI / 2 - 0.13) * k; const lit = Math.min(1, Math.max(0, (t - 0.85) / 0.35)), a = Math.max(0, t - 1.35), y = 1.05 * a * a, shake = lit * Math.exp(-a * 1.2) * 0.02;
    this.group.position.set(ROCKET.x + Math.sin(t * 91) * shake - 0.004 * a ** 3, y, ROCKET.z + Math.sin(t * 77) * shake - 0.05 * a ** 2.4); this.group.rotation.set(-0.012 * a ** 1.5, 0.05 * a * a, 0); this.flame.visible = lit > 0; this.fm.uniforms.uT.value = t; this.fm.uniforms.uK.value = lit * (0.75 + 0.6 * Math.min(1, a)); this.dm.uniforms.uT.value = t; this.blast.visible = lit > 0; u.uFire.value = lit * (0.92 + 0.08 * Math.sin(t * 53)) * Math.exp(-y / 26); u.uFlameY.value = y;
  }
}
/** Which ship belongs to which stage, for the toy that sets it off. */
export const SHIPS = new WeakMap<Kit, Ship>(), SHELL = new WeakMap<Kit, T.ShaderMaterial>();

export class Live implements Extra {
  readonly group = new T.Group(); readonly materials: T.ShaderMaterial[] = []; private map: T.WebGLRenderTarget; private kept: T.WebGLRenderTarget[]; private casts: T.Object3D[] = []; private ship: Ship; private gone = false; tris = 0;
  constructor(kit: Kit, private stage: Stage) {
    const u = kit.u, own = (o: T.ShaderMaterialParameters) => { const m = new T.ShaderMaterial({ ...o, uniforms: { ...u, ...o.uniforms } }); m.toneMapped = false; this.materials.push(m); return m; };
    const E = earth(stage.gl), P = mirrorOf(stage.gl); this.kept = [E, P]; u.uPano.value = P.texture;
    const depth = new T.DepthTexture(BIG, BIG, T.UnsignedIntType); depth.compareFunction = T.LessEqualCompare; depth.minFilter = depth.magFilter = T.LinearFilter; this.map = new T.WebGLRenderTarget(BIG, BIG, { depthTexture: depth, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); u.uStill.value = depth;
    const sky = space(u, E.texture), D = dust(u), S = shell(u, true); this.materials.push(sky.material as T.ShaderMaterial, D, S); SHELL.set(kit, S);
    const ground = new T.Mesh(sheet(), D), fine = new T.Mesh(bowl(), D), B = new T.Mesh(base(), S); this.ship = new Ship(kit, S, own); SHIPS.set(kit, this.ship); this.casts = [ground, B, this.ship.group];
    const cup = new T.Mesh(new T.CylinderGeometry(BOWL.hole, BOWL.hole, BOWL.deep, 40, 1, true), own({ side: T.BackSide, vertexShader: "varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = -normal; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; void main() { float k = clamp((vP.y + ${(BOWL.d + BOWL.deep).toFixed(3)}) / ${BOWL.deep}, 0., 1.); vec3 col = vec3(.5) * (allRound(vN) * k * .5 + uSunK * max(dot(vN, uSunDir), 0.) * sunAt(vP)) + vec3(.1, 1., .4) * smoothstep(.82, .9, k) * smoothstep(.98, .92, k) * 1.4; float soft01 = 0., alpha = 1.; ${END} }` })); cup.position.set(BOWL.x, -BOWL.d - BOWL.deep / 2 + 0.01, BOWL.z); const floor = new T.Mesh(new T.CircleGeometry(BOWL.hole, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x020202 })); floor.position.set(BOWL.x, -BOWL.d - BOWL.deep, BOWL.z);
    this.group.add(sky, ground, fine, cup, floor, B, this.ship.group, this.ship.blast); for (const o of [ground, fine, B, cup]) { o.matrixAutoUpdate = false; o.updateMatrix(); } for (const o of [ground, fine, B]) { o.frustumCulled = false; this.tris += o.geometry.getIndex()!.count / 3; }
    this.cast(false);
  }
  /** Draw the still world once from the sun. */
  private cast(gone: boolean) {
    this.gone = gone; const s = new T.Scene(), c = new T.OrthographicCamera(-33, 33, 24, -24, 1, 190), gl = this.stage.gl, D = new T.Vector3(...SUN); s.overrideMaterial = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }); c.position.set(-1, 2, -12).addScaledVector(D, 90); c.lookAt(-1, 2, -12); c.updateMatrixWorld(true);
    const L = gone ? this.casts.slice(0, 2) : this.casts, was = L.map((o) => o.parent), flame = this.ship.group.children[2], on = flame.visible; flame.visible = false; for (const o of L) s.add(o); const to = gl.getRenderTarget(); gl.setRenderTarget(this.map); gl.clear(); gl.render(s, c); gl.setRenderTarget(to); L.forEach((o, i) => (was[i] ?? this.group).add(o)); flame.visible = on; (s.overrideMaterial as T.Material).dispose();
    (this.stage.u.uStillM.value as T.Matrix4).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }
  private sun: T.Vector3 | null = null;
  level(l: Level) {
    const k = this.stage.u.uSunK.value as T.Vector3; this.sun ??= k.clone(); k.copy(this.sun).multiplyScalar(l.id === "moon-map" ? 0.6 : 1); // the map is a little darker, so the numbers on it can be read
    if (!l.toys.some((t) => t.kind === "rocket")) this.ship.pose(-1, this.stage.u); if (!l.toys.some((t) => t.kind === "airlock")) (this.stage.u.uLamp.value as T.Vector4).w = 0; }
  frame(m: Moment) {
    const u = this.stage.u, o = u.uFocus.value as T.Vector4, { p } = m.ball; o.y = Math.max(o.y * 1.6, 60); o.z = Math.max(o.z * 3, 300); u.uFloor.value = p.y > height(p.x, p.z) - 0.2 && p.y < height(p.x, p.z) + 1 ? height(p.x, p.z) : -99;
    if (this.ship.t > 0.6) this.stage.ball.visible = false; const gone = this.ship.group.position.y > 1.5; if (gone !== this.gone) this.cast(gone);
  }
  dispose() { this.map.dispose(); this.map.depthTexture?.dispose(); for (const t of this.kept) t.dispose(); }
}
