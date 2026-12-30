/** What moves in the Street without being a toy: the evening itself, rain, the wet road's mirror, birds on the wire, a train far off. */
import * as T from "three";
import type { Level, Mood } from "../../../../lib/toss/types";
import S from "../../../../lib/toss/sets/street.json";
import { FILM, LIGHT, OUT } from "../../scene/glsl";
import type { Uniforms } from "../../scene/materials";
import type { Moment, Stage, Tier } from "../../scene/stage";
import { dress, type Kit } from "../../scene/toys";
import type { Extra } from "../art";
import { Mirror } from "./road";

const DROPS = 620, KEEP = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;
const END = "\n#ifdef DIRECT\n  gl_FragColor = vec4(film(col), alpha);\n#else\n  gl_FragColor = vec4(squeeze(col), alpha);\n#endif\n";
const step = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** A bulb behind glass, a lamp shade, a tail light. LAMP: comes on with the street; BED: with the bedroom. */
export function bulb(u: Uniforms, power: number, def = ""): T.ShaderMaterial {
  const m = new T.ShaderMaterial({ defines: def ? { [def]: "" } : {}, uniforms: { ...u, uPower: { value: power } }, vertexShader: `attribute vec4 color_1; varying vec3 vP, vN, vTint; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vTint = color_1.rgb * 1.6; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN, vTint; uniform float uPower; void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); float on = 1.;
#ifdef LAMP
  on = lampOn(vP);
#endif
#ifdef HOOK
  on = clamp(uHook.w, .03, 1.);
#endif
#ifdef BED
  on = uBed;
#endif
  float face = abs(dot(n, v)); vec3 col = vTint * uPower * on * (.55 + .75 * face * face) + mirror(reflect(-v, n), .1) * (.05 + .5 * pow(1. - face, 4.)) + vec3(.05, .055, .06) * uSkyT; col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` }); m.toneMapped = false; return m;
}
/** The rooms behind the windows: each lights up at its own moment as it gets dark. */
export function room(u: Uniforms): T.ShaderMaterial {
  const m = new T.ShaderMaterial({ uniforms: { ...u }, vertexShader: `attribute vec4 color_1; varying vec3 vP; varying vec4 vT; varying vec2 vQ; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vQ = uv * 16.; vT = vec4(color_1.rgb * 1.6, color_1.a); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vP; varying vec4 vT; varying vec2 vQ; void main() { float on = step(vT.a, .97) * smoothstep(vT.a - .02, vT.a + .02, uNight * .95 + .10); vec2 q = vQ - vec2(.5, .72); float g = exp(-dot(q, q) * 3.2); vec3 col = vT.rgb * vT.rgb * on * (.35 + 1.5 * g) * 1.35 + vec3(.028, .030, .036) * uSkyT; col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` }); m.toneMapped = false; return m;
}
/** The same photographed sky from sunset to night: it dims and turns blue, the glow by the sun goes last, stars come out. */
export function dusk(u: Uniforms, pic: T.Texture): T.Mesh {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...u, tSky: { value: pic } }, vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vD; uniform sampler2D tSky; void main() { vec3 d = normalize(vD); float el = degrees(asin(clamp(d.y, -1., 1.))); vec2 uv = vec2(atan(d.x, -d.z) * .1591549 + .5, (clamp(el, -5.9, 61.8) + 6.) / 68.); vec3 y = textureLod(tSky, uv, .4).rgb; /* the photograph stops above the roofs: below that, smear it into one soft glow */ if (el < 13.) { vec3 s = vec3(0.); for (int i = -3; i <= 3; i++) s += textureLod(tSky, vec2(uv.x + float(i) * .013, uv.y), 5.).rgb; y = mix(y, s / 7., smoothstep(13., 7.5, el)); } vec3 col = y / max(1. - y, .03);
  float side = max(dot(normalize(d.xz), normalize(uSunDir.xz)), 0.), low = exp(-max(el, 0.) / 9.) * side * side; vec3 night = uSkyT * vec3(1.05, 1.15, 1.5); col *= mix(night, vec3(1.), pow(1. - uNight, 1.6)) * 1.; col += low * vec3(1.1, .30, .10) * uNight * (1. - uNight * .72) * .55;
  vec2 sp = vec2(atan(d.x, -d.z) * 60., d.y * 90.), c = floor(sp); float h = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5); vec2 o = sp - c - .5 - (vec2(fract(h * 91.7), fract(h * 47.3)) - .5) * .7; col += vec3(.8, .85, 1.) * step(.955, h) * smoothstep(.09, .0, length(o)) * smoothstep(.55, 1., uNight) * smoothstep(8., 26., el) * (.35 + .65 * fract(h * 311.));
  float g = max(dot(d, uSunDir), 0.); col = mix(vec3(luma(col)), col, .92) * mix(vec3(1.), vec3(.80, .37, .42), low); col += uSunK * (1.6 * smoothstep(.9990, .9996, g) + .16 * pow(g, 60.) + .02 * pow(g, 8.)); col = mix(col, uHaze * (.35 + 1.3 * side * side), smoothstep(2.5, -1.5, el)); float soft01 = 0., alpha = 1.; ${OUT} }` });
  m.toneMapped = false; const o = new T.Mesh(new T.SphereGeometry(20, 48, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}

export class Live implements Extra {
  readonly group = new T.Group(); readonly materials: T.ShaderMaterial[] = []; private mirror: Mirror; private u: Uniforms; private at = { rain: 0, night: 0, lamps: 0 }; private to = { ...this.at }; private base: { sun: T.Vector3; sh: T.Vector3[]; mid: number; haze: T.Vector3 }; private rain: T.Mesh; private birds: T.Mesh; private train: T.Group; private was = ""; private bed = 0; private fly = 0;
  constructor(private kit: Kit, private stage: Stage) {
    const u = (this.u = kit.u), V = (n: string) => u[n].value as T.Vector3; this.mirror = new Mirror(stage); u.uLamps.value = kit.pics.lamps; this.base = { sun: V("uSunK").clone(), sh: (u.uSh.value as T.Vector3[]).map((x) => x.clone()), mid: u.uMid.value as number, haze: V("uHaze").clone() };
    this.rain = this.makeRain(); this.birds = this.makeBirds(); this.group.add(this.rain, this.birds); this.wires(); this.train = this.makeTrain(); this.city = this.makeCity(); this.group.add(this.train, this.city);
  }
  private mat(o: T.ShaderMaterialParameters) { const m = new T.ShaderMaterial({ ...o, uniforms: { ...this.u, ...o.uniforms } }); m.toneMapped = false; this.materials.push(m); return m; }
  private makeRain() {
    const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(DROPS * 4); let r = 7; for (let i = 0; i < s.length; i++) s[i] = (r = (r * 16807) % 2147483647) / 2147483647; g.setAttribute("iS", new T.InstancedBufferAttribute(s, 4)); g.instanceCount = DROPS;
    const o = new T.Mesh(g, this.mat({ ...KEEP, side: T.DoubleSide, vertexShader: `${LIGHT} attribute vec4 iS; varying vec2 q; varying vec4 vC; void main() { q = position.xy; vec3 box = vec3(11., 8., 13.), vel = vec3(.5, -9.5 - 2. * iS.w, .3); vec3 lo = vec3(uEye.x - 5.5, max(0., uEye.y - 4.), uEye.z - 6.5), p = lo + mod(iS.xyz * box + vel * uTime - lo, box); vec3 d = p - uEye, a = normalize(vel), s = normalize(cross(a, d)); float l = length(d); p += -a * position.y * .30 + s * position.x * max(.0016, l * .0006); float inside = step(5., p.x) + step(p.x, -5.); float f = max(dot(normalize(d), uSunDir), 0.); vC = vec4(allRound(vec3(0., 1., 0.)) * .8 + uSunK * f * f * f * .55 + lampAt(p, normalize(-d)) * .8, uRain * .30 * smoothstep(.6, 1.6, l) * step(iS.w, uRain + .05) * (1. - step(.5, inside) * step(p.y, 5.5) * step(p.z, 5.6))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying vec4 vC; void main() { float alpha = vC.a * (1. - q.x * q.x) * smoothstep(0., .3, q.y) * smoothstep(1., .5, q.y); if (alpha < .004) discard; vec3 col = vC.rgb; ${END} }` })); o.frustumCulled = false; o.renderOrder = 12; return o;
  }
  /** Sparrows on the wire: off they go when the ball is kicked. */
  private makeBirds() {
    const g = new T.InstancedBufferGeometry(), b = new T.SphereGeometry(0.045, 8, 6); b.scale(0.8, 0.9, 1.5); const P: number[] = Array.from(b.getAttribute("position").array), W: number[] = new Array(P.length / 3).fill(0), I: number[] = Array.from(b.index!.array); const tri = (v: number[], w: number[]) => { const k = P.length / 3; P.push(...v); W.push(...w); I.push(k, k + 1, k + 2); };
    tri([0, 0.01, 0.05, 0.03, 0.02, 0.15, -0.03, 0.02, 0.15], [0, 0, 0]); tri([0, 0.055, -0.07, 0.012, 0.045, -0.105, -0.012, 0.045, -0.105], [0, 0, 0]); for (const s of [1, -1]) tri([s * 0.02, 0.025, -0.05, s * 0.02, 0.025, 0.05, s * 0.19, 0.03, 0.04], [0, 0, s]);
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("aW", new T.Float32BufferAttribute(W, 1)); g.setIndex(I); const A: number[] = []; for (let i = 0; i < 9; i++) { const t = 0.2 + i * 0.045 + (i % 3) * 0.011, w = this.wire(1, t); A.push(w.x, w.y + 0.045, w.z, (i * 0.37) % 1); } g.setAttribute("iA", new T.InstancedBufferAttribute(new Float32Array(A), 4)); g.instanceCount = 9;
    const o = new T.Mesh(g, this.mat({ side: T.DoubleSide, uniforms: { uFly: { value: 0 } }, vertexShader: `${LIGHT} attribute float aW; attribute vec4 iA; uniform float uFly; varying vec3 vP; void main() { float t = max(0., uFly - iA.w * .35), a = iA.w * 6.28 + 1.; vec3 p = position; float fl = step(.001, t); p.y += abs(aW) * fl * sin(uTime * 42. + iA.w * 9.) * .12; p.x -= aW * (1. - fl) * .165; float c = cos(a), s = sin(a); p.xz = mat2(c, -s, s, c) * p.xz; vec3 go = vec3(sin(a), 0., cos(a)) * -1.; p += iA.xyz + go * t * (2.6 + t * 1.5) + vec3(0., t * 2.1 + .35 * sin(t * 5. + iA.w * 7.), 0.); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `${LIGHT}${FILM} varying vec3 vP; void main() { vec3 col = vec3(.03, .025, .02) * uSkyT; col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` })); o.frustumCulled = false; return o;
  }
  /** Telephone wires: from the pole to the houses and away. */
  private ends: [number[], number[], number][] = [[[4.5, 7.42, -8.7], [4.75, 5.4, 3.2], 0.5], [[4.2, 7.42, -8.7], [-4.95, 5.35, -2.6], 0.55], [[4.2, 7.07, -8.7], [-4.95, 5.35, -14], 0.4], [[4.6, 7.42, -8.7], [4.6, 7.42, -46], 1.1], [[4.4, 7.07, -8.7], [4.4, 7.07, -46], 1.2]];
  private wire(i: number, t: number) { const [a, b, sag] = this.ends[i]; return new T.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t); }
  private wires() { this.ends.forEach((_, i) => { const p = Array.from({ length: 15 }, (_x, k) => this.wire(i, k / 14)), m = new T.Mesh(dress(new T.TubeGeometry(new T.CatmullRomCurve3(p), 26, 0.011, 4), [0.012, 0.012, 0.014]), this.kit.mat("plain")); this.group.add(m); }); }
  /** Where the last kick is going: a lit city past the viaduct. It only comes out once it is properly night. */
  private city: T.Mesh;
  private makeCity() {
    const P: number[] = [], N: number[] = [], A: number[] = [], I: number[] = []; let r = 11; const rnd = (a: number, b: number) => a + ((r = (r * 16807) % 2147483647) / 2147483647) * (b - a);
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, seed: number, lit = 1) => { for (const [n, u, v] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]]]) { const k = P.length / 3, H = [w / 2, h / 2, d / 2]; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + (n[0] + u[0] * a + v[0] * b) * H[0], y + h / 2 + (n[1] + u[1] * a + v[1] * b) * H[1], z + (n[2] + u[2] * a + v[2] * b) * H[2]); N.push(...n); const across = Math.abs(u[0]) ? w : d; A.push(((a + 1) / 2) * across, n[1] ? -1 : ((b + 1) / 2) * h, seed, lit); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); } };
    for (let row = 0; row < 4; row++) for (let i = 0; i < 24; i++) { const x = -96 + i * 8.2 + rnd(-3, 3), z = -96 - row * 17 + rnd(-5, 5), c = Math.exp(-(((x + 26) / 34) ** 2)) + 0.55 * Math.exp(-(((x - 38) / 18) ** 2)), h = rnd(6, 11) + row * 2.5 + c * rnd(4, 11 + row * 8), w = rnd(5, 9.5), s = rnd(0, 1); box(x, 0, z, w, h, w * rnd(0.7, 1.1), s); if (h > 22 && rnd(0, 1) > 0.4) box(x + rnd(-1, 1), h, z, w * 0.55, rnd(2, 6), w * 0.5, s + 0.31); }
    for (const [x, z, h] of [[-9, -100, 30], [30, -118, 36]]) { box(x, 0, z, 0.7, h, 0.7, 0, 0); box(x + 6, h, z, 24, 0.6, 0.6, 0, 0); box(x, h, z, 0.5, 4, 0.5, 0, 0); box(x, h + 4, z, 0.35, 0.35, 0.35, 0, 2); box(x + 17.5, h - 9, z, 0.12, 9, 0.12, 0, 0); } // cranes, a red light on top
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("aW", new T.Float32BufferAttribute(A, 4)); g.setIndex(I);
    const o = new T.Mesh(g, this.mat({ vertexShader: `attribute vec4 aW; varying vec3 vP, vN; varying vec4 vW; void main() { vP = position; vN = normal; vW = aW; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; varying vec4 vW; float h1(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } void main() {
  vec3 col = vec3(.012, .013, .022) + vec3(.10, .045, .03) * max(dot(vN, uSunDir), 0.) + vec3(.004, .006, .014) * max(vN.y, 0.);
  if (vW.w > 1.5) col = vec3(5., .25, .12) * (.35 + .65 * step(.5, fract(uTime * .55)));
  else if (vW.w > .5 && vW.y > 0.) { vec2 s = vec2(mix(1.15, 2.3, step(.6, vW.z)), 1.55), q = vW.xy / s, c = floor(q), f = fract(q), w = fwidth(q); float k = h1(c + vW.z * 91.), floor_ = h1(vec2(c.y, vW.z * 37.)), on = step(mix(.80, .52, step(.72, floor_)), k); vec2 e = smoothstep(vec2(.16, .22) - w, vec2(.16, .22) + w, f) * smoothstep(vec2(.16, .22) - w, vec2(.16, .22) + w, 1. - f); vec3 tone = mix(vec3(1., .58, .24), vec3(.95, .85, .66), step(.6, h1(c.yx + vW.z * 13.))); tone = mix(tone, vec3(.45, .7, 1.), step(.955, h1(c + 7.3))); float far = clamp(max(w.x, w.y) * 1.3, 0., 1.); col += tone * mix(e.x * e.y * on * (.6 + 1.7 * h1(c + 3.1)), .16, far) * smoothstep(0., 1.5, vW.y); col += vec3(1., .5, .2) * .22 * exp(-vW.y * .32); }
  vec3 d = normalize(vP - uEye); float g = max(dot(d, uSunDir), 0.); col = mix(col, uHaze * (.5 + 2.2 * g * g * g) + vec3(.05, .025, .02), 1. - exp(-distance(vP, uEye) * .0042)); float soft01 = 0., alpha = 1.; ${OUT} }` })); o.frustumCulled = false; o.visible = false; return o;
  }
  private makeTrain() {
    const g = new T.Group(), P: number[] = [], N: number[] = [], I: number[] = [], add = (x0: number, x1: number, y0: number, y1: number, z: number) => { const k = P.length / 3; P.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); for (let i = 0; i < 4; i++) N.push(0, 0, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (let c = 0; c < 4; c++) for (let i = 0; i < 9; i++) add(c * 19 + 1 + i * 1.95, c * 19 + 2.35 + i * 1.95, 1.35, 2.35, 0.03); const w = new T.BufferGeometry(); w.setAttribute("position", new T.Float32BufferAttribute(P, 3)); w.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); w.setIndex(I); const lit = new T.Mesh(dress(w, [1, 0.72, 0.4]), this.kit.mat("glow")); lit.frustumCulled = false;
    const P2 = P.splice(0), void_ = P2.length; void void_; N.length = 0; I.length = 0; for (let c = 0; c < 4; c++) add(c * 19, c * 19 + 18.4, 0.3, 3.3, 0); const b = new T.BufferGeometry(); b.setAttribute("position", new T.Float32BufferAttribute(P, 3)); b.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); b.setIndex(I); const body = new T.Mesh(dress(b, [0.06, 0.05, 0.055]), this.kit.mat("plain")); body.frustumCulled = false; g.add(body, lit); g.position.set(-200, 8.6, -79.4); return g;
  }
  level(l: Level) {
    const m: Mood = l.mood ?? {}, night = m.night ?? 0; this.to = { rain: m.rain ?? 0, night, lamps: m.lamps ?? step(0.16, 0.42, night) }; const id = l.id.split(".")[0]; if (id !== this.was || l.id === id) this.at = { ...this.to }; this.was = id;
    this.bed = l.target === "bedroom" ? 0.7 : l.cam.at[0] > 5 ? 1 : night > 0.35 && night < 0.95 ? 0.6 : 0;
  }
  frame(m: Moment) {
    const { at, to, u, base: B } = this, k = 1 - Math.exp(-Math.min(0.1, m.dt) / 0.9); for (const n of ["rain", "night", "lamps"] as const) at[n] += (to[n] - at[n]) * k; const n = at.night, day = (1 - step(0, 0.62, n)), t = Math.pow(n, 0.8);
    (u.uSkyT.value as T.Vector3).set(1 + (0.085 - 1) * t, 1 + (0.115 - 1) * t, 1 + (0.20 - 1) * t); const s = u.uSkyT.value as T.Vector3; u.uNight.value = n; u.uRain.value = at.rain; u.uLampK.value = at.lamps; (u.uSunK.value as T.Vector3).copy(B.sun).multiplyScalar(day); (u.uSh.value as T.Vector3[]).forEach((x, i) => x.copy(B.sh[i]).multiply(s)); u.uMid.value = B.mid * (0.2126 * s.x + 0.7152 * s.y + 0.0722 * s.z); (u.uHaze.value as T.Vector3).copy(B.haze).multiply(s).multiplyScalar(0.35 + 0.65 * day);
    (this.stage.post.last.sunCol.value as T.Vector3).copy(u.uSunK.value as T.Vector3).multiplyScalar(0.42); u.uBed.value = Math.max(this.bed, u.uWoke.value as number); this.rain.visible = at.rain > 0.02; this.city.visible = n > 0.94; this.fly = m.air > 0 ? m.air : 0; (this.birds.material as T.ShaderMaterial).uniforms.uFly.value = this.fly; this.train.position.x = -150 + ((m.t * 15 + 120) % 420); this.mirror.draw();
  }
  tier(t: Tier) { this.mirror.tier(t); (this.rain.geometry as T.InstancedBufferGeometry).instanceCount = [DROPS, DROPS, 380, 200][t]; }
  dispose() { this.mirror.dispose(); this.group.traverse((o) => (o as T.Mesh).geometry?.dispose()); }
}
