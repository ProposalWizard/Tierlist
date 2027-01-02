/** What moves in the Stadium without being a toy: the evening, the crowd, the lights, the town outside, paper in the air. */
import * as T from "three";
import S from "../../../../lib/toss/sets/stadium.json";
import Z from "../../../../lib/toss/toys/stadium.json";
import type { Level, Mood } from "../../../../lib/toss/types";
import { FILM, LIGHT, OUT } from "../../scene/glsl";
import type { Pics, Uniforms } from "../../scene/materials";
import type { Moment, Stage, Tier } from "../../scene/stage";
import type { Kit } from "../../scene/toys";
import type { Extra } from "../art";
import { pitch } from "./surfaces";

export const KEEP = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;
const step = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** The photographed evening down to the rooftops; below that, a town drawn all the way out to the sky, whose lamps come on. */
export function evening(u: Uniforms, pic: T.Texture): T.Mesh {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...u, tSky: { value: pic } }, vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vD; uniform sampler2D tSky; float r2(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float v2(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(r2(i), r2(i + vec2(1., 0.)), k.x), mix(r2(i + vec2(0., 1.)), r2(i + 1.), k.x), k.y); }
void main() { vec3 d = normalize(vD); float el = degrees(asin(clamp(d.y, -1., 1.))), n = uNight; vec2 uv = vec2(atan(d.x, -d.z) * .1591549 + .5, (clamp(el, -5.5, 61.8) + 6.) / 68.); vec3 y = textureLod(tSky, uv, .3).rgb; float lo = smoothstep(14., 4., el); if (lo > 0.) { vec3 a = vec3(0.); float W = 0.; for (int i = -5; i <= 5; i++) { float w = exp(-float(i * i) * .09); a += w * textureLod(tSky, uv + vec2(float(i) * .006, 0.), 3.).rgb; W += w; } y = mix(y, a / W, lo); } vec3 col = y / max(1. - y, .03);
  float side = max(dot(normalize(d.xz), normalize(uSunDir.xz)), 0.), low = exp(-max(el, 0.) / 13.) * side * side; vec3 night = uSkyT * vec3(.50, .66, 1.25) * (1. - .45 * n); col *= mix(night, vec3(1.), pow(1. - n, 2.2)); col += low * vec3(1.2, .30, .10) * smoothstep(0., .5, n) * (1. - n * .72) * .40; col += vec3(.14, .08, .05) * exp(-max(el, 0.) / 9.) * n;
  vec2 sp = vec2(atan(d.x, -d.z) * 60., d.y * 90.), c = floor(sp); float h = r2(c + 7.); vec2 o = sp - c - .5 - (vec2(fract(h * 91.7), fract(h * 47.3)) - .5) * .7; col += vec3(.8, .85, 1.) * step(.965, h) * smoothstep(.09, .0, length(o)) * smoothstep(.6, 1., n) * smoothstep(12., 30., el) * .7;
  float g = max(dot(d, uSunDir), 0.); col += uSunK * (2.0 * smoothstep(.99945, .99975, g) + .16 * pow(g, 90.) + .03 * pow(g, 9.)); vec3 haze = col;
  // the town: trees and roofs on the sky line, then streets and gardens below
  float az = degrees(atan(d.x, -d.z)), line = .1 + .35 * v2(vec2(az * .16, 1.)) + .35 * v2(vec2(az * .9, 5.)); { float k = floor(az / 1.7), q = fract(az / 1.7), r = r2(vec2(k, 3.)); if (r > .55) line = max(line, (.5 + 1.5 * (r - .5)) * step(abs(q - .5), .32 + .1 * r)); } float w = fwidth(el) + 1e-4, in_ = smoothstep(line + w, line - w, el);
  if (in_ > 0.) { float t = (uEye.y + 2.) / max(-d.y, .012); vec2 p = uEye.xz + d.xz * t; float far_ = length(p - uEye.xz), fog = 1. - exp(-far_ / 620.), px = fwidth(p.x) + fwidth(p.y); vec2 p0 = p; p += 110. * (vec2(v2(p0 * .0045), v2(p0 * .0045 + 31.)) - .5) /* no two streets run quite the same way */; vec2 q = p / 27.; q.x += floor(q.y) * .37; vec2 ci = floor(q), f_ = (fract(q) - .5) * 27.; float r = r2(ci), street = max(smoothstep(8.5, 9.5, abs(f_.y)), smoothstep(12.2, 12.8, abs(f_.x))); float tree = smoothstep(.45, .62, v2(p * .19)); vec2 hs = vec2(f_.x, f_.y - 1.5); float roof = step(abs(hs.x), 9.) * step(abs(hs.y), 4.2) * step(.22, r), ridge = hs.y > 0. ? .75 : 1.15;
    vec3 al = mix(vec3(.10, .13, .045), vec3(.045, .07, .025), tree); al = mix(al, mix(vec3(.20, .085, .05), vec3(.10, .10, .11), step(.55, r2(ci + 3.))) * ridge, roof); al = mix(al, vec3(.10, .10, .105), street * (1. - roof)); float much = smoothstep(1.5, 7., px), wood = smoothstep(.42, .66, v2(p0 * vec2(.0036, .0062)) * .65 + v2(p0 * .017) * .35), park = smoothstep(.60, .66, v2(p0 * .0048 + 9.)); al = mix(al, mix(vec3(.13, .11, .085), vec3(.03, .05, .02), wood), much); al = mix(al, mix(vec3(.10, .14, .04), vec3(.15, .15, .07), v2(p0 * .011)), park * .85); vec3 cl = al * (uSkyT * vec3(.52, .55, .62) + uSunK * .10);
    float lamp = smoothstep(3.4 + px, 0., length(vec2(mod(p.x + 13., 26.) - 13., abs(f_.y) - 11.))) ; vec2 wq = fract(hs / vec2(4.5, 3.)) - .5; float win = roof * step(.62, r2(floor(hs / vec2(4.5, 3.)) + ci * 7.)) * smoothstep(.22, .1, max(abs(wq.x), abs(wq.y))); lamp = mix(lamp, .03, much); win = mix(win, .012, much) * (1. - park); cl += n * (vec3(1.5, .85, .35) * lamp * 1.1 + vec3(1.4, .95, .5) * win * .5); cl += n * vec3(.5, .28, .12) * .16;
    vec2 tq = vec2(az * 9., el * 11.); float tw = step(.955, r2(floor(tq) + 2.)) * smoothstep(.35, .1, length(fract(tq) - .5)) * smoothstep(-2.5, -.2, el); cl = mix(cl, haze * .62, fog); cl += vec3(1.5, .95, .5) * tw * n * .8; col = mix(col, cl, in_); }
  float soft01 = 0., alpha = 1.; ${OUT} }` });
  m.toneMapped = false; const o = new T.Mesh(new T.SphereGeometry(20, 48, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}

const PAPER = 420;
/** Gold and navy paper, let go from the roof when it is won. */
function paper(mat: (o: T.ShaderMaterialParameters) => T.ShaderMaterial): T.Mesh {
  const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(PAPER * 4); let s = 77; for (let i = 0; i < a.length; i++) a[i] = (s = (s * 48271) % 2147483647) / 2147483647; g.setAttribute("iS", new T.InstancedBufferAttribute(a, 4)); g.instanceCount = PAPER;
  const m = mat({ side: T.DoubleSide, uniforms: { uFall: { value: new T.Vector4(0, 0, 0, -1) } }, vertexShader: `${LIGHT} attribute vec4 iS; uniform vec4 uFall; varying vec3 vC, vP; void main() { float t = uFall.w * (1.6 + 1.2 * iS.w) - iS.x * 5.; vec3 p = uFall.xyz + vec3((iS.y - .5) * 34., 13. - t * 1., (iS.z - .5) * 30.); p.x += sin(t * 1.4 + iS.w * 30.) * .8; p.z += cos(t * 1.1 + iS.x * 30.) * .8; float a = t * (3. + 4. * iS.w) + iS.y * 9., b = iS.z * 6.28 + t; vec3 X = vec3(cos(b), 0., sin(b)), Y = vec3(-sin(b) * cos(a), sin(a), cos(b) * cos(a)), N = cross(X, Y); float k = t > 0. && p.y > .05 ? 1. : 0.; p += (X * position.x * .085 + Y * position.y * .15) * k; vP = p; vec3 al = iS.w < .45 ? vec3(.85, .48, .05) : iS.w < .75 ? vec3(.03, .07, .3) : vec3(.85); vC = al * (lampAt(p, N * sign(dot(N, uEye - p))) * uLampK + allRound(N) * .6 + uSunK * sunAt(p) * abs(dot(N, uSunDir))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vC, vP; void main() { vec3 col = air(vC, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.visible = false; return o;
}
/** The glare of the floodlights: a soft star round each length of lamps. */
function glare(mat: (o: T.ShaderMaterialParameters) => T.ShaderMaterial): T.Mesh {
  const P: number[] = [], F = S.front, R = S.roof, x = F.x + R.d0 + 1.2, z = F.z + R.d0 + 1.2, y = R.y0 - 0.15; for (let a = -45; a <= 45; a += 7.5) P.push(-x, y, a, x, y, a); for (let a = -24; a <= 24; a += 8) P.push(a, y, -z, a, y, z); for (const q of [0.35, 0.8, 1.22]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push(sx * (F.x - F.r + Math.cos(q) * (F.r + R.d0 + 1.2)), y, sz * (F.z - F.r + Math.sin(q) * (F.r + R.d0 + 1.2)));
  const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("iP", new T.InstancedBufferAttribute(new Float32Array(P), 3)); g.instanceCount = P.length / 3;
  const o = new T.Mesh(g, mat({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: `${LIGHT} attribute vec3 iP; varying vec2 q; varying float vK; void main() { q = position.xy; vec3 v = iP - uEye; float d = length(v); vK = uLampK * smoothstep(3., 12., d) * step(iP.y, 1e3) * smoothstep(1.5, -1., uEye.y - iP.y); vec4 c = viewMatrix * vec4(iP, 1.); c.xyz *= 1. - .6 / d; c.xy += position.xy * vec2(1.9, 1.5) * (1. + d * .016); gl_Position = projectionMatrix * c; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying float vK; void main() { float r = length(q); if (r > 1. || vK < .01) discard; float k = pow(1. - r, 3.) * .20 + .22 * exp(-r * 11.); gl_FragColor = vec4(vec3(1., .96, .88) * k * vK * .42, 1.); }` })); o.frustumCulled = false; o.renderOrder = 8; return o;
}

/** Roughly: is the ball in what it was meant for? The crowd answers this, the rules do not. */
type Aim = (p: { x: number; y: number; z: number }, pose: number[]) => boolean;
function aim(l: Level): Aim {
  const t = l.toys.find((q) => q.id === l.target); if (!t) return () => false; const B = (at: readonly number[], yaw: number, q: { w: number; d: number; h: number; floor: number }): Aim => { const c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180); return (p) => { const x = p.x - at[0], z = p.z - at[2], y = p.y - at[1]; return Math.abs(x * c - z * s) < q.w && Math.abs(x * s + z * c) < q.d && y > q.floor && y < Math.min(q.h, q.floor + 0.55); }; };
  switch (t.kind) {
    case "net": return (_p, o) => o[3] >= 0; case "drum": return (_p, o) => o[0] >= 0; case "screen": return (_p, o) => o[0] >= 0; case "cage": return B(t.at, t.yaw, Z.cage[t.size]); case "topbins": return (p) => Math.abs(p.x - t.at[0] - Z.topbin.x) < Z.topbin.w && p.y > 1.6 && p.y < 2.45 && p.z > t.at[2] + 0.1 && p.z < t.at[2] + 1.7;
    case "spider": return (p, o) => Math.abs(p.x - o[0]) < Z.spider.w && Math.abs(p.z - o[2]) < Z.spider.d && p.y > o[1] && p.y < o[1] + 0.4; case "dugout": return (p) => p.x > t.at[0] - 5 && Math.hypot(p.x - t.at[0], p.z - t.at[2]) < 3.5 && p.y < 2 && (p.x - t.at[0]) * Math.sin((t.yaw * Math.PI) / 180) + (p.z - t.at[2]) * Math.cos((t.yaw * Math.PI) / 180) < -0.3; case "lodge": return (p) => p.z < -S.front.z - S.boxes.d - 0.3 && Math.abs(p.x) < S.lodge.w && p.y > S.lodge.y0 && p.y < S.lodge.y1; case "spot": return (p) => Math.hypot(p.x - t.at[0], p.z - t.at[2]) < Z.spot.r && p.y < 0.5;
    default: return () => false;
  }
}

export class Live implements Extra {
  readonly group = new T.Group(); readonly materials: T.ShaderMaterial[] = []; private u: Uniforms; private at = { night: 0, lamps: 0, crowd: 0 }; private to = { ...this.at }; private was = ""; private base: { sun: T.Vector3; sh: T.Vector3[]; mid: number; haze: T.Vector3 }; private grass: T.Mesh; private cover: T.Mesh; private paper: T.Mesh; private aim: Aim = () => false; private ti = -1; private won = -1; private final = false; private mark = new T.Vector3(); private stay = 0;
  constructor(kit: Kit, private stage: Stage) {
    const u = (this.u = kit.u), V = (n: string) => u[n].value as T.Vector3; this.base = { sun: V("uSunK").clone(), sh: (u.uSh.value as T.Vector3[]).map((x) => x.clone()), mid: u.uMid.value as number, haze: V("uHaze").clone() }; u.uWords.value = kit.pics.words_d;
    const mat = (o: T.ShaderMaterialParameters) => { const m = new T.ShaderMaterial({ ...o, uniforms: { ...u, ...o.uniforms } }); m.toneMapped = false; this.materials.push(m); return m; };
    this.grass = pitch(u, kit.pics as Pics); this.materials.push(this.grass.material as T.ShaderMaterial); this.cover = pitch(u, kit.pics as Pics, true); this.cover.visible = false; this.materials.push(this.cover.material as T.ShaderMaterial); this.paper = paper(mat); this.group.add(this.grass, this.cover, this.paper, glare(mat));
  }
  level(l: Level) {
    const m: Mood = l.mood ?? {}, night = m.night ?? 0; this.to = { night, lamps: m.lamps ?? step(0.1, 0.34, night), crowd: m.crowd ?? 0 }; const id = l.id.split(".")[0]; if (id !== this.was || l.id === id) this.at = { ...this.to }; this.was = id; this.aim = aim(l); this.cover.visible = l.toys.some((t) => t.kind === "spot"); this.ti = l.toys.findIndex((t) => t.id === l.target); this.won = -1; this.stay = 0; this.final = !!l.finale; this.u.uCheer.value = 0; this.u.uHit.value = 0; this.paper.visible = false; (this.u.uScreen.value as T.Vector4).set(0, 0, 0, 0);
  }
  frame(m: Moment) {
    const { at, to, u, base: B } = this, dt = Math.min(0.1, m.dt), k = 1 - Math.exp(-dt / 0.9); for (const n of ["night", "lamps", "crowd"] as const) at[n] += (to[n] - at[n]) * k; const n = at.night, day = 1 - step(0.02, 0.42, n), t = Math.pow(n, 0.7);
    const s = (u.uSkyT.value as T.Vector3).set(1 + (0.085 - 1) * t, 1 + (0.105 - 1) * t, 1 + (0.19 - 1) * t); u.uNight.value = n; u.uLampK.value = at.lamps; u.uCrowd.value = at.crowd; u.uTorch.value = this.final ? 1 : 0; u.uTifo.value = at.crowd > 0.9 ? 1 : 0;
    (u.uSunK.value as T.Vector3).copy(B.sun).multiplyScalar(day); const fill = at.lamps * 0.34; (u.uSh.value as T.Vector3[]).forEach((x, i) => { x.copy(B.sh[i]).multiply(s); if (i === 0) x.addScalar(fill * 2.4); }); u.uMid.value = B.mid * (0.2126 * s.x + 0.7152 * s.y + 0.0722 * s.z) + fill * 0.7; (u.uHaze.value as T.Vector3).copy(B.haze).multiply(s).multiplyScalar(0.4 + 0.6 * day);
    (this.stage.post.last.sunCol.value as T.Vector3).copy(u.uSunK.value as T.Vector3).multiplyScalar(0.42); const o = u.uFocus.value as T.Vector4; o.y = Math.max(o.y * 1.6, 75); o.z = Math.max(o.z * 3, 420); const p = m.ball.p; u.uFloor.value = p.y > S.roof.y1 - 0.2 ? S.roof.y1 : 0;
    // the crowd: up when it is in, and sitting down again when you try once more
    const pose = this.ti >= 0 ? m.poses[this.ti] ?? [] : [], in_ = m.air > 0 && m.ball.show !== false && this.aim(p, pose); if (m.air <= 0) { this.won = -1; this.stay = 0; } else if (in_) { this.stay += dt; if (this.won < 0 && this.stay > 0.12) { this.won = 0; this.mark.set(p.x, p.y, p.z); } } else if (this.won < 0) this.stay = 0; if (this.won >= 0) this.won += dt;
    const up = this.won >= 0 ? 1 : this.final ? 0.18 : 0; u.uCheer.value = (u.uCheer.value as number) + (up - (u.uCheer.value as number)) * (1 - Math.exp(-dt / (up > 0.5 ? 0.16 : 0.5))); u.uHit.value = this.won >= 0 ? this.won : 0; const q = u.uScreen.value as T.Vector4; if (this.won >= 0 && q.x < 1) q.set(2, 0, p.x * 0.2, 0); if (q.x >= 2) q.y = Math.max(0, this.won); if (this.won < 0 && q.x >= 2) q.set(0, 0, 0, 0);
    this.paper.visible = this.won >= 0 && at.crowd > 0.6; if (this.paper.visible) ((this.paper.material as T.ShaderMaterial).uniforms.uFall.value as T.Vector4).set(this.mark.x, this.mark.y, this.mark.z + (this.final ? 12 : 3), this.won);
  }
  tier(t: Tier) { (this.paper.geometry as T.InstancedBufferGeometry).instanceCount = [PAPER, PAPER, 260, 140][t]; }
  dispose() { for (const o of this.group.children) (o as T.Mesh).geometry?.dispose(); }
}
