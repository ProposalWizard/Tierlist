/** What moves at the Dam without being a toy: the morning itself, the waters, the forest, spray, splashes, and the gates that open at the very end. */
import * as T from "three";
import S from "../../../../lib/toss/sets/dam.json";
import { land, river, water as waterAt } from "../../../../lib/toss/sets/damland";
import { DAM_TOYS as Z } from "../../../../lib/toss/toys/dam";
import type { Level, Mood } from "../../../../lib/toss/types";
import { f, FILM, LIGHT, OUT } from "../../scene/glsl";
import type { Uniforms } from "../../scene/materials";
import type { Moment, Stage, Tier } from "../../scene/stage";
import type { Kit } from "../../scene/toys";
import type { Extra } from "../art";
import { KEEP } from "../stadium/live";
import { stream, water } from "./surfaces";

const step = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const seeded = (s: number) => () => (s = (s * 48271) % 2147483647) / 2147483647;
const quad = (n: number, per: number) => { const g = new T.InstancedBufferGeometry(), r = seeded(41 + n), a = new Float32Array(n * 4); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < a.length; i++) a[i] = r(); g.setAttribute("iS", new T.InstancedBufferAttribute(a, 4)); const k = new Float32Array(n); for (let i = 0; i < n; i++) k[i] = i % per; g.setAttribute("iK", new T.InstancedBufferAttribute(k, 1)); g.instanceCount = n; return g; };
const SEE = /* glsl */ `
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), alpha);
#endif
`;

/** The clear sky with the snow mountains all round it, and the sun just over them. */
export function morning(u: Uniforms, pic: T.Texture): T.Mesh {
  u.uSkyPic.value = pic; pic.wrapS = T.RepeatWrapping;
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...u }, vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }",
    fragmentShader: `${LIGHT}${FILM} varying vec3 vD; void main() { vec3 d = normalize(vD); float el = degrees(asin(clamp(d.y, -1., 1.))), g = max(dot(d, uSunDir), 0.); vec3 col = skyIn(d, 0.); float side = max(dot(normalize(d.xz), normalize(uSunDir.xz)), 0.);
  // before the sun is up everything is blue, with a warm line where it is coming
  float e = uEarly; col *= mix(vec3(1.), vec3(.24, .33, .60), e) ; col += vec3(1.0, .48, .20) * .42 * e * exp(-max(el - 4., 0.) / 11.) * pow(side, 4.) + vec3(.55, .32, .34) * .16 * e * exp(-max(el, 0.) / 16.); float k = 1. - .86 * e; col += k * uSunK * (2.6 * smoothstep(.99950, .99978, g) + .20 * pow(g, 110.) + .045 * pow(g, 12.)); vec3 m_ = mistCol(d); col = mix(col, m_, max(smoothstep(7., -3., el) * .62, smoothstep(3.2, .2, el) * .94)); if (el < -3.) col = mix(col, m_ * .9, smoothstep(-3., -6., el)); float soft01 = 0., alpha = 1.; ${OUT} }` });
  m.toneMapped = false; const o = new T.Mesh(new T.SphereGeometry(20, 48, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}

/** One fir: a trunk and nine skirts of hanging branches, each cut to points and no two turned the same. */
function fir(rings: number, pts: number): T.BufferGeometry {
  const P: number[] = [], N: number[] = [], K: number[] = [], I: number[] = [], r = seeded(7); const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, k: number) => { const l = Math.hypot(nx, ny, nz); P.push(x, y, z); N.push(nx / l, ny / l, nz / l); K.push(k); return P.length / 3 - 1; };
  for (let i = 0; i < rings; i++) { const q = i / (rings - 1), y = 0.10 + 0.78 * q, R = (0.205 - 0.165 * q) * (0.9 + 0.2 * r()), h = 0.20 - 0.07 * q, top = put(0, y + h, 0, 0, 1, 0, 0.75), off = r() * 6.28; const a: number[] = []; for (let j = 0; j < pts * 2; j++) { const t = off + (j / pts) * Math.PI, tip = j % 2 === 0, d = R * (tip ? 1 + 0.28 * (r() - 0.5) : 0.52), c = Math.cos(t), s = Math.sin(t); a.push(put(c * d, y - (tip ? 0.055 * (1.2 - q) : -0.03), s * d, c, 0.55, s, tip ? 1 : 0.28)); } for (let j = 0; j < pts * 2; j++) I.push(top, a[(j + 1) % (pts * 2)], a[j]); }
  const b: number[] = []; for (let j = 0; j < 4; j++) { const t = (j / 4) * 6.283, c = Math.cos(t) * 0.014, s = Math.sin(t) * 0.014; b.push(put(c, 0, s, c, 0, s, -1), put(c * 0.6, 0.2, s * 0.6, c, 0, s, -1)); } for (let j = 0; j < 4; j++) { const k = (j * 2 + 2) % 8, q = j * 2; I.push(b[q], b[q + 1], b[k + 1], b[q], b[k + 1], b[k]); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("iC", new T.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
/** Where they stand: on slopes they can hold on to, in woods with clearings, never where a ball is meant to go. */
function places(want: number, far: boolean): Float32Array {
  const r = seeded(far ? 77 : 5), out: number[] = [], F = S.flume, c = Math.sin((F.yaw * Math.PI) / 180), n = -Math.cos((F.yaw * Math.PI) / 180), P = S.power; let go = 0;
  while (out.length < want * 4 && go++ < want * 60) {
    const s = r() < 0.5 ? -1 : 1, lake = r() < (far ? 0.42 : 0.30), z = lake ? (far ? 20 + r() * 420 : -40 + r() * 170) : far ? -230 - r() * 330 : -20 - r() * 225, x = s * (lake ? 92 + r() * (far ? 150 : 52) : (far ? 30 : 40) + Math.pow(r(), 0.8) * (far ? 190 : 84)), up = Math.hypot(x, z - S.arch.z);
    if (up < S.arch.up + 5 && up > S.arch.down - 26 && z > -60) continue; const e = 2.2, far_ = z < -230 || z > 130 || Math.abs(x) > 150 ? 11 : 4, y = Math.min(land(x, z), (land(x + far_, z) + land(x - far_, z) + land(x, z + far_) + land(x, z - far_)) / 4), g = Math.hypot(land(x + e, z) - land(x - e, z), land(x, z + e) - land(x, z - e)) / (2 * e); if (g > 1.25 || y > 74 || y < (z > 0 || (z > -75 && Math.abs(x) > 90) ? -2.6 : -80.2)) continue;
    if (Math.sin(x * 0.05 + 2) * Math.sin(z * 0.043) + Math.sin(x * 0.021 - z * 0.03) * 0.6 < -0.22 + 0.7 * r() - 0.35) continue;
    const dx = x - F.at[0], dz = z - F.at[2], al = dx * c + dz * n, ac = Math.abs(-dx * n + dz * c); if (al > -14 && al < 90 && ac < F.w + 7) continue; if (Math.abs(x - P.x) < P.w + 9 && Math.abs(z - P.z) < P.d + 9) continue; if (S.ledge.some((l) => Math.abs(x - l.x) < l.w + 6 && Math.abs(z - l.z) < l.d + 6)) continue; if (Math.hypot(x - S.stand[0], z - S.stand[2]) < 13) continue; if (Math.abs(Math.abs(x) - 82) < 7 && Math.abs(z + 35) < 7) continue;
    out.push(x, y - 0.5, z, (7 + 8 * r()) * (1 - 0.3 * step(40, 74, y))); if (z < -262) out[out.length - 4] -= 0.0016 * (-262 - z) ** 2; if (z > 152) out[out.length - 4] += 0.0012 * (z - 152) ** 2;
  }
  return new Float32Array(out);
}
function forest(mat: (o: T.ShaderMaterialParameters) => T.ShaderMaterial, far: boolean): T.Mesh {
  const b = fir(far ? 3 : 9, far ? 4 : 7), g = new T.InstancedBufferGeometry(); for (const k of ["position", "normal", "iC"]) g.setAttribute(k, b.getAttribute(k)); g.setIndex(b.getIndex()); const a = places(far ? 1900 : 520, far); g.setAttribute("iP", new T.InstancedBufferAttribute(a, 4)); g.instanceCount = a.length / 4; g.userData.all = a.length / 4;
  const m = mat({ side: T.DoubleSide, vertexShader: `${LIGHT} attribute vec4 iP; attribute float iC; varying vec3 vC, vP; ${far ? "" : "varying vec4 vL; "}void main() { ${far ? "" : "vL = vec4(position.xz * 20., iC < 0. ? -1. : iC == .75 ? 0. : 1., iP.x + position.y * 40.); "}float h = fract(sin(dot(iP.xz, vec2(12.99, 78.23))) * 43758.5), a = h * 6.283, c = cos(a), s = sin(a), w = iP.w * (.85 + .5 * fract(h * 7.)); vec3 p = vec3(c * position.x - s * position.z, position.y, s * position.x + c * position.z), n = vec3(c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z); p *= vec3(w, iP.w, w); p.xz += sin(uTime * .9 + iP.x) * .006 * position.y * position.y * iP.w; p += iP.xyz; vP = p;
  vec3 al = iC < 0. ? vec3(.075, .052, .036) : mix(vec3(.010, .020, .013), mix(vec3(.030, .058, .030), vec3(.052, .064, .026), fract(h * 13.)), iC); float frost = (.10 + .30 * uEarly) * step(.9, iC) * (.4 + .6 * position.y); al = mix(al, vec3(.50, .56, .62), frost); float sun = sunAt(iP.xyz + vec3(0., position.y * iP.w * .9 + 1., 0.)), nl = max(dot(n, uSunDir) * .7 + .3, 0.); vec3 v = normalize(uEye - p); float thru = pow(max(dot(-v, uSunDir), 0.), 5.) * step(.9, iC); vC = al * (uSkyT * (.45 + .75 * position.y) * max(n.y * .4 + .8, .3) * 1.15 + uSunK * sun * (nl + thru * 1.6)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vC, vP; ${far ? "" : "varying vec4 vL; "}void main() { vec3 base = vC; ${far ? "" : `
  if (vL.z >= 0.) { /* needles: thin twigs running out to the edge, each ending where it likes; from far off they melt together */ float a = atan(vL.x, vL.y) * 15. + vL.w * .01, near_ = 1. - smoothstep(.25, .8, fwidth(vL.x) + fwidth(vL.y)), t = abs(fract(a) - .5) * 2., own = fract(sin(floor(a) * 78.2) * 437.5), fine = abs(fract(a * 3. + vL.z * 2.) - .5) * 2.; if (vL.z > 1. - near_ * (.10 + .42 * own) * smoothstep(.15, .8, t) - near_ * .12 * fine) discard; base *= mix(1., (1.25 - .75 * t) * (.8 + .4 * fine), near_ * .85) * (.62 + .55 * vL.z); }`}
  vec3 col = air(base, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; return o;
}

/** The four gates in the wall: where each jet starts and which way it goes. */
const HOLES = [-12.2, -5.2, 8.8, 15.8].map((a) => { const r = 109.9, t = (a * Math.PI) / 180; return { at: [Math.sin(t) * r, -47.2, S.arch.z + Math.cos(t) * r], to: [-Math.sin(t) * 19, 1.5, -Math.cos(t) * 19] }; });
const V3 = (v: number[]) => `vec3(${v.map(f).join(", ")})`, PICK = (k: "at" | "to") => HOLES.map((h, i) => (i < 3 ? `k < ${i}.5 ? ${V3(h[k])} : ` : V3(h[k]))).join("");
/** They open when the last shot is in. */
function jets(mat: (o: T.ShaderMaterialParameters) => T.ShaderMaterial): T.Mesh {
  const N = 26, M = 12, P: number[] = [], I: number[] = []; for (let k = 0; k < 4; k++) { const o = P.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) P.push(i / N, (j / M) * 6.2832, k); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = o + i * (M + 1) + j; I.push(a, a + 1, a + M + 2, a, a + M + 2, a + M + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const o = new T.Mesh(g, mat({ ...KEEP, side: T.DoubleSide, vertexShader: `${LIGHT} varying vec3 vP, vN; varying vec4 q; void main() { float k = position.z, t = position.x * 2.72, a = position.y; vec3 p0 = ${PICK("at")}, d = ${PICK("to")}; vec3 p = p0 + d * t - vec3(0., 4.9 * t * t, 0.), f_ = normalize(d - vec3(0., 9.8 * t, 0.)), x = normalize(cross(f_, vec3(0., 1., 0.))), y = cross(x, f_); float R = .95 + 1.5 * t + .25 * sin(a * 3. + t * 9. - uTime * 14. + k); vN = x * cos(a) + y * sin(a); p += vN * R; vP = p; q = vec4(a, t, k, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; varying vec4 q; void main() { if (uJets <= 0. || q.y > uJets * 1.15) discard; float s = q.y * 2.3 - uTime * 2.4 + q.z * .37, a = texture2D(uWaves, vec2(q.x / 6.2832 * 2., s * .42)).b, b = texture2D(uWaves, vec2(q.x / 6.2832 * 5., s * 1.1)).b; vec3 v = normalize(uEye - vP); float face = abs(dot(normalize(vN), v)), w = a * .6 + b * .4, sun = sunAt(vP), lead = smoothstep(uJets * 1.15, uJets * 1.15 - .25, q.y); float alpha = smoothstep(.12 + .10 * q.y, .62, w + face * .55 - .16 * q.y) * lead * (1. - .30 * smoothstep(1.9, 2.72, q.y)); vec3 col = mix(vec3(.50, .62, .66), vec3(.92, .96, .98), w) * (uSkyT * 1.1 + uSunK * sun * (.24 + .22 * max(dot(normalize(vN), uSunDir), 0.))); col = air(col, vP); ${SEE} }` })); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; return o;
}
/** Water dust: where the flume comes down, over the river, and a great deal of it under the jets. */
function spray(mat: (o: T.ShaderMaterialParameters) => T.ShaderMaterial, n: number): T.Mesh {
  const o = new T.Mesh(quad(n, 8), mat({ ...KEEP, vertexShader: `${LIGHT} attribute vec4 iS; attribute float iK; varying vec2 q; varying float vA; varying vec3 vP; void main() { q = position.xy; float life = iK < 2.5 ? 2.6 : 5.5, t = fract(uTime / life + iS.x), s, a; vec3 p;
  if (iK < 2.5) { p = vec3(-20., -81.5, -84.) + vec3((iS.y - .5) * 9., 0., (iS.z - .5) * 7.) + vec3((iS.w - .5) * 6., 11. * t - 7. * t * t, -4. * t); s = 1.0 + 4.0 * t; a = .34 * sin(3.14 * t); }
  else if (iK < 3.5) { p = vec3((iS.y - .5) * 46., -80.5 + 5. * iS.z + t * 2., -40. - iS.w * 90.); s = 8. + 8. * iS.z; a = .10 * sin(3.14 * t) * (.4 + uEarly); }
  else { float k = iK - 4.; vec3 p0 = ${PICK("at")}, d = ${PICK("to")}; p = p0 + d * 2.72 - vec3(0., 36., 0.) + vec3((iS.y - .5) * 15., 1. + 17. * t * iS.w, (iS.z - .5) * 18. + 9. * t); s = 3. + 11. * t; a = .36 * sin(3.14 * t) * smoothstep(1.9, 4., uJets); }
  vA = a; vP = p; vec4 c = viewMatrix * vec4(p, 1.); c.xy += position.xy * s; if (a < .004 || -c.z < s * .6) c.z = 1.; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying float vA; varying vec3 vP; void main() { float r = length(q); if (r > 1.) discard; float n = texture2D(uWaves, q * .22 + vP.xz * .07 + uTime * .01).b; float alpha = pow(1. - r, 1.3) * vA * smoothstep(.15, .7, n + .15); vec3 d = normalize(vP - uEye); vec3 col = vec3(.80, .88, .94) * uSkyT + uSunK * sunAt(vP) * (.20 + .35 * pow(max(dot(d, uSunDir), 0.), 6.)); col = air(col, vP); ${SEE} }` })); o.frustumCulled = false; o.renderOrder = 7; return o;
}
/** A real rainbow stands at 42 degrees round the place opposite the sun, wherever there is spray in the light. */
function rainbow(mat: (o: T.ShaderMaterialParameters) => T.ShaderMaterial): T.Mesh {
  const g = new T.PlaneGeometry(190, 96), o = new T.Mesh(g, mat({ transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: "varying vec3 vP; varying vec2 q; void main() { q = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${LIGHT}${FILM} varying vec3 vP; varying vec2 q; vec3 hue(float t) { return clamp(vec3(1.5 - abs(t - .05) * 3.2, 1.35 - abs(t - .5) * 3.4, 1.4 - abs(t - .95) * 3.0), 0., 1.); } void main() { if (uJets < 1.6) discard; vec3 d = normalize(vP - uEye); float a = degrees(acos(clamp(dot(d, -uSunDir), -1., 1.))), t = (42.6 - a) / 2.6, k = smoothstep(-.1, .1, t) * smoothstep(1.1, .9, t), t2 = (a - 50.2) / 4.2, k2 = smoothstep(-.1, .1, t2) * smoothstep(1.1, .9, t2) * .28; float here_ = smoothstep(0., .18, q.x) * smoothstep(1., .82, q.x) * smoothstep(1., .55, q.y) * smoothstep(1.6, 4.6, uJets); vec3 col = (hue(t) * k + hue(t2) * k2 + vec3(.06) * smoothstep(42., 39., a)) * here_ * .34; gl_FragColor = vec4(col, 1.); }` })); o.position.set(4, -42, -52); o.frustumCulled = false; o.renderOrder = 9; o.visible = false; return o;
}
/** What jumps up where a ball goes in. */
function crown(mat: (o: T.ShaderMaterialParameters) => T.ShaderMaterial): T.Mesh {
  const o = new T.Mesh(quad(260, 4), mat({ ...KEEP, uniforms: { uRingY: { value: new T.Vector4() } }, vertexShader: `${LIGHT} attribute vec4 iS; attribute float iK; uniform vec4 uRingY; varying vec2 q; varying float vA; varying vec3 vP; void main() { q = position.xy; vec4 r = iK < .5 ? uRings[0] : iK < 1.5 ? uRings[1] : iK < 2.5 ? uRings[2] : uRings[3]; float y0 = iK < .5 ? uRingY.x : iK < 1.5 ? uRingY.y : iK < 2.5 ? uRingY.z : uRingY.w, t = r.z - iS.x * .06, a = iS.y * 6.283, up = (2.2 + 5. * iS.z * iS.z) * r.w, out_ = (.5 + 1.5 * iS.w) * r.w; vec3 p = vec3(r.x + cos(a) * (.12 + out_ * t), y0 + up * t - 4.9 * t * t, r.y + sin(a) * (.12 + out_ * t)); float s = (.022 + .05 * iS.w * iS.w + .05 * t) * (.6 + r.w); vA = t > 0. && p.y > y0 - .05 ? .9 : 0.; vP = p; vec4 c = viewMatrix * vec4(p, 1.); float D = -c.z; c.xy += position.xy * max(s, D * .0016); if (vA < .1) c.z = 1.; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying float vA; varying vec3 vP; void main() { float r = length(q); if (r > 1.) discard; float alpha = smoothstep(1., .3, r) * vA; vec3 col = air(vec3(.80, .88, .92) * (uSkyT * 1.1 + uSunK * sunAt(vP) * .4), vP); ${SEE} }` })); o.frustumCulled = false; o.renderOrder = 7; return o;
}

/** WHERE IT HAS TO GO: a gold ring opening over the target and a thin shaft of light standing on it, until the ball is on its way. A place to go by first (the cushion, the flume) gets a white one. */
function marks(mat: (o: T.ShaderMaterialParameters) => T.ShaderMaterial): T.Mesh[] {
  const add = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const, own = () => ({ uMark: { value: new T.Vector4(0, 0, 0, 1) }, uUp: { value: new T.Vector4(0, 1, 0, 0) }, uHue: { value: new T.Vector3(1, 0.62, 0.14) } });
  return [0, 1].flatMap(() => {
    const uniforms = own(); const ring = new T.Mesh(new T.PlaneGeometry(2, 2), mat({ ...add, uniforms, vertexShader: `${LIGHT} uniform vec4 uMark, uUp; varying vec2 q; void main() { q = position.xy * 1.9; vec3 n = uUp.xyz, x = normalize(cross(abs(n.y) > .7 ? vec3(0., 0., 1.) : vec3(0., 1., 0.), n)), y = cross(n, x); gl_Position = projectionMatrix * viewMatrix * vec4(uMark.xyz + (x * q.x + y * q.y) * uMark.w + n * .06, 1.); }`,
      fragmentShader: `uniform float uTime; uniform vec4 uUp; uniform vec3 uHue; varying vec2 q; void main() { float r = length(q), w = fwidth(r) * 1.3 + .035, t = fract(uTime * .62), g = smoothstep(w, 0., abs(r - 1.)) * .55 + smoothstep(w * 1.4, 0., abs(r - 1. - .8 * t)) * (1. - t) * .9 + .10 * smoothstep(1., .2, r); gl_FragColor = vec4(uHue * g * uUp.w * .8, 1.); }` }));
    const beam = new T.Mesh(new T.PlaneGeometry(2, 1).translate(0, 0.5, 0), mat({ ...add, uniforms, vertexShader: `${LIGHT} uniform vec4 uMark, uUp; varying vec2 q; void main() { q = vec2(position.x, position.y); vec3 d = uMark.xyz - uEye; float D = length(d); vec3 x = normalize(cross(vec3(0., 1., 0.), d + vec3(.001, 0., 0.))); gl_Position = projectionMatrix * viewMatrix * vec4(uMark.xyz + x * position.x * min(uMark.w * .55, D * .03) + vec3(0., position.y * (D * .22 + 1.), 0.), 1.); }`,
      fragmentShader: `uniform float uTime; uniform vec4 uUp; uniform vec3 uHue; varying vec2 q; void main() { float e = 1. - abs(q.x), g = (e * e * .30 + smoothstep(.75, 1., e) * .25) * pow(1. - q.y, 1.6) * smoothstep(0., .04, q.y) * (.75 + .25 * sin(uTime * 3.9 - q.y * 9.)); gl_FragColor = vec4(uHue * g * uUp.w, 1.); }` }));
    for (const o of [ring, beam]) { o.frustumCulled = false; o.renderOrder = 8; o.visible = false; } return [ring, beam];
  });
}

const SPRAY = 176;
export class Live implements Extra {
  readonly group = new T.Group(); readonly materials: T.ShaderMaterial[] = []; private u: Uniforms; private at = 0; private to = 0; private was = ""; private base: { sun: T.Vector3; sh: T.Vector3[]; mid: number; haze: T.Vector3 }; private near: T.Mesh; private far: T.Mesh; private jets: T.Mesh; private bow: T.Mesh; private spray: T.Mesh; private crown: T.Mesh; private ti = -1; private last = { y: 99, air: 0 }; private turn = 0; private flow = 0;
  constructor(kit: Kit, private stage: Stage) {
    const u = (this.u = kit.u), V = (n: string) => u[n].value as T.Vector3; this.base = { sun: V("uSunK").clone(), sh: (u.uSh.value as T.Vector3[]).map((x) => x.clone()), mid: u.uMid.value as number, haze: V("uHaze").clone() };
    const mat = (o: T.ShaderMaterialParameters) => { const m = new T.ShaderMaterial({ ...o, uniforms: { ...u, ...o.uniforms } }); m.toneMapped = false; this.materials.push(m); return m; }, own = (o: T.Mesh) => { this.materials.push(o.material as T.ShaderMaterial); return o; };
    this.near = forest(mat, false); this.far = forest(mat, true); this.jets = jets(mat); this.bow = rainbow(mat); this.spray = spray(mat, SPRAY); this.crown = crown(mat); this.marks = marks(mat); this.group.add(...this.marks); this.lake = own(water(u, true)); this.river = own(water(u, false)); this.group.add(this.lake, this.river, own(stream(u)), this.near, this.far, this.jets, this.spray, this.crown, this.bow);
  }
  private lake: T.Mesh; private river: T.Mesh; private marks: T.Mesh[]; private show = 0; private goal = -1; private high: [number, number, number, number, number, number, number] = [0, 0, 0, 0, 0, 1, 0]; private aim: readonly number[] | null = null;
  /** The mouth of what this kick is for: where it is from the toy's own place, how wide, which way it opens. */
  private aims(l: Level) {
    this.goal = l.toys.findIndex((t) => t.id === l.target); this.aim = l.aim ?? null; const t = l.toys[this.goal]; if (!t) return; const at = "at" in t ? (t.at as readonly number[]) : [0, 0, 0];
    const Y = (up: number, r: number): typeof this.high => [at[0], at[1] + up, at[2], r, 0, 1, 0]; if (t.kind === "tub") { const H = S.power.hatch, W = S.tower; if (t.as === "hatch") this.high = [H[0], S.power.y + 0.1, H[1], H[2], 0, 1, 0]; else if (t.as === "roof") this.high = [W.x, W.y + W.lip, W.z, W.w, 0, 1, 0]; else { const q = Z[t.as]; this.high = Y(q.h, Math.min(q.w, q.d)); } } else if (t.kind === "lifering") this.high = Y(Z.ring.tube, Z.ring.r); else if (t.kind === "tank") this.high = Y(Z.tank.h, Z.tank.r); else if (t.kind === "damhoop") this.high = Y(0, Z.hoop.r); else if (t.kind === "polo") this.high = [at[0], at[1] + Z.polo.h / 2, at[2] - 0.1, Z.polo.h * 0.8, 0, 0, -1];
    else if (t.kind === "duck") this.high = [0, Z.duck.tube * 1.5, 0, Z.duck.r - Z.duck.tube, 0, 1, 0]; else if (t.kind === "goal") { const a = (t.yaw * Math.PI) / 180; this.high = [at[0], at[1] + t.h / 2, at[2], t.h * 0.8, Math.sin(a), 0, Math.cos(a)]; } else if (t.kind === "cradle") this.high = [0, Z[t.as].h, 0, Math.min(Z[t.as].w, Z[t.as].d), 0, 1, 0]; else if (t.kind === "gallery") { const A = S.arch, r = A.down + (A.base - A.down) * ((A.crest - t.y) / (A.crest - A.foot)) - Z.gallery.out, a = (t.deg * Math.PI) / 180; this.high = [Math.sin(a) * r, t.y + Z.gallery.h / 2, A.z + Math.cos(a) * r - 0.1, Z.gallery.h * 0.75, 0, 0, -1]; }
  }
  private mark(m: Moment, dt: number) {
    this.show += ((m.air > 0 || this.goal < 0 ? 0 : 1) - this.show) * (1 - Math.exp(-dt / (m.air > 0 ? 0.12 : 0.5))); const h = this.high, p = m.poses[this.goal], own = h[0] === 0 && h[2] === 0 && p; this.marks.forEach((o, i) => { const u = (o.material as T.ShaderMaterial).uniforms, first = i > 1; o.visible = this.show > 0.02 && (!first || !!this.aim); if (!o.visible) return; const q = u.uMark.value as T.Vector4, n = u.uUp.value as T.Vector4;
      if (first) { q.set(this.aim![0], this.aim![1], this.aim![2], 2.6); n.set(0, 1, 0, this.show); (u.uHue.value as T.Vector3).set(0.55, 0.75, 0.95); } else { q.set(h[0] + (own ? p[0] : 0), h[1] + (own ? p[1] : 0), h[2] + (own ? p[2] : 0), h[3]); n.set(h[4], h[5], h[6], this.show); } });
  }
  level(l: Level) { this.aims(l); const door = l.toys.find((t) => t.kind === "gallery"); (this.u.uDoor.value as T.Vector3).set(door?.kind === "gallery" ? door.deg : 0, door?.kind === "gallery" ? door.y : 0, door ? 1 : 0); const m: Mood = l.mood ?? {}; this.to = m.night ?? 0; const id = l.id.split(".")[0]; if (id !== this.was || l.id === id) this.at = this.to; this.was = id; this.ti = l.finale ? l.toys.findIndex((t) => t.id === l.target) : -1; for (const r of this.u.uRings.value as T.Vector4[]) r.z = -1; this.last = { y: 99, air: 0 }; this.u.uJets.value = 0; }
  private splash(x: number, y: number, z: number, k: number) { const i = this.turn++ % 4; (this.u.uRings.value as T.Vector4[])[i].set(x, z, 0, k); ((this.crown.material as T.ShaderMaterial).uniforms.uRingY.value as T.Vector4).setComponent(i, y); }
  frame(m: Moment) {
    const { u, base: B } = this, dt = Math.min(0.1, m.dt); this.at += (this.to - this.at) * (1 - Math.exp(-dt / 0.9)); const e = this.at, s = (u.uSkyT.value as T.Vector3).set(1.16 - 0.76 * e, 1.07 - 0.57 * e, 0.98 - 0.24 * e), sun = Math.pow(1 - e, 0.8) * 0.97 + 0.03;
    u.uEarly.value = e; u.uLampK.value = step(0.28, 0.62, e); (u.uSunK.value as T.Vector3).copy(B.sun).multiplyScalar(sun).multiply(new T.Vector3(1, 1 - 0.20 * e, 1 - 0.38 * e)); (u.uSh.value as T.Vector3[]).forEach((x, i) => x.copy(B.sh[i]).multiply(s)); u.uMid.value = B.mid * (0.2126 * s.x + 0.7152 * s.y + 0.0722 * s.z); (u.uHaze.value as T.Vector3).copy(B.haze).multiply(s); (u.uMist.value as T.Vector3).set(0.030 * step(0.45, 1, e), 0.0010 + 0.0055 * Math.min(1, e * 1.4), 0);
    (this.stage.post.last.sunCol.value as T.Vector3).copy(u.uSunK.value as T.Vector3).multiplyScalar(0.42); const o = u.uFocus.value as T.Vector4; o.y = Math.max(o.y * 1.6, 130); o.z = Math.max(o.z * 3, 900);
    // the ball and the water
    const p = m.ball.p, w = waterAt(p.x, p.z), g = land(p.x, p.z), deck = Math.hypot(p.x, p.z - S.arch.z) < S.arch.up && Math.hypot(p.x, p.z - S.arch.z) > S.arch.down - 0.6 && p.y > -0.5; u.uFloor.value = deck ? 0 : Math.max(w ?? -200, g); if (m.air < this.last.air - 0.02 || m.air <= 0) { if (this.last.air > 0) for (const r of u.uRings.value as T.Vector4[]) r.z = -1; this.last.y = 99; }
    for (const r of u.uRings.value as T.Vector4[]) if (r.z >= 0) r.z += dt; if (m.air > 0 && m.ball.show !== false) { if (w !== null && w > g && this.last.y > w + 0.16 && p.y <= w + 0.16) { const v = (this.last.y - p.y) / Math.max(dt, 0.004); this.splash(p.x, w, p.z, Math.min(1.9, 0.45 + v * 0.06)); } this.last.y = p.y; } this.last.air = m.air;
    this.flow = (this.flow + dt * 0.22) % 1000; (this.river.material as T.ShaderMaterial).uniforms.uFlow.value = this.flow;
    this.mark(m, dt); const pose = this.ti >= 0 ? m.poses[this.ti] : null, j = pose && pose[0] > 0.7 ? pose[0] - 0.7 : 0; u.uJets.value = j; this.jets.visible = j > 0; this.bow.visible = j > 1.5;
  }
  tier(t: Tier) { const k = [1, 1, 0.7, 0.45][t]; for (const f_ of [this.near, this.far]) (f_.geometry as T.InstancedBufferGeometry).instanceCount = Math.round(f_.geometry.userData.all * k); (this.spray.geometry as T.InstancedBufferGeometry).instanceCount = [SPRAY, SPRAY, 112, 64][t]; }
  dispose() { for (const o of this.group.children) (o as T.Mesh).geometry?.dispose(); (this.u.uShade.value as T.Texture).dispose(); (this.u.uWaves.value as T.Texture).dispose(); }
}
export const RIVER = river;
