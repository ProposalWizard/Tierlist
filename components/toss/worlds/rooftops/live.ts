/** What moves on the Rooftops without being a toy: the evening, the city, the birds, the mirror in the puddles, a crane at rest. */
import * as T from "three";
import S from "../../../../lib/toss/sets/rooftops.json";
import type { Level, Mood } from "../../../../lib/toss/types";
import { FILM, LIGHT, OUT } from "../../scene/glsl";
import type { Uniforms } from "../../scene/materials";
import type { Moment, Stage, Tier } from "../../scene/stage";
import { type Kit, part } from "../../scene/toys";
import type { Extra } from "../art";
import { Mirror } from "../street/road";
import { buildings, ground, lights, starlings } from "./city";
import type { Shop } from "./plan";
import { beams, bodies, cars } from "./traffic";

export const KEEP = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;
const step = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** The photographed sunset, from the sun on the rooftops to night: the fire low down goes last, then stars. */
export function sunset(u: Uniforms, pic: T.Texture): T.Mesh {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...u, tSky: { value: pic } }, vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vD; uniform sampler2D tSky; void main() { vec3 d = normalize(vD); float el = degrees(asin(clamp(d.y, -1., 1.))); vec2 uv = vec2(atan(d.x, -d.z) * .1591549 + .5, (clamp(el, -5.5, 61.8) + 6.) / 68.); vec3 y = textureLod(tSky, uv, .3).rgb; float lo = smoothstep(17., 5., el); if (lo > 0.) { vec3 a = vec3(0.); float W = 0.; for (int i = -6; i <= 6; i++) { float w = exp(-float(i * i) * .07); a += w * textureLod(tSky, uv + vec2(float(i) * .0045, 0.), 2.5).rgb; W += w; } y = mix(y, a / W, lo); } /* the photo is stretched thin down here: smooth it along the sky, or it shows as streaks */ vec3 col = y / max(1. - y, .03);
  float side = max(dot(normalize(d.xz), normalize(uSunDir.xz)), 0.), low = exp(-max(el, 0.) / 13.) * side * side; float n = uNight; vec3 night = uSkyT * vec3(.62, .72, 1.25) * (1. - .55 * n); col *= mix(night, vec3(1.), pow(1. - n, 2.4)); col += low * vec3(1.3, .30, .09) * smoothstep(0., .5, n) * (1. - n * .62) * .42;
  col += vec3(.16, .085, .045) * exp(-max(el, 0.) / 7.) * n * max(uCity, clamp(uFront / 120., 0., 1.)); // the town's own glow
  vec2 sp = vec2(atan(d.x, -d.z) * 60., d.y * 90.), c = floor(sp); float h = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5); vec2 o = sp - c - .5 - (vec2(fract(h * 91.7), fract(h * 47.3)) - .5) * .7; float dark = 1. - .55 * max(uCity, clamp(uFront / 120., 0., 1.)); col += vec3(.8, .85, 1.) * step(.955, h) * smoothstep(.09, .0, length(o)) * smoothstep(.5, 1., n) * smoothstep(8., 26., el) * (.35 + .65 * fract(h * 311.)) * dark * 1.6;
  float g = max(dot(d, uSunDir), 0.); col += uSunK * (2.2 * smoothstep(.99945, .99975, g) + .20 * pow(g, 90.) + .035 * pow(g, 9.)); col = mix(col, uHaze * (.34 + 1.5 * pow(g, 6.) + .5 * g * g), smoothstep(1.5, -1.5, el)); float soft01 = 0., alpha = 1.; ${OUT} }` });
  m.toneMapped = false; const o = new T.Mesh(new T.SphereGeometry(20, 48, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}

const MAST = new T.Vector3(S.crane.at[0], S.crane.top, S.crane.at[1]);
/** The crane's arm. It turns to stand over whatever it is carrying. */
export class Jib {
  readonly group = new T.Group(); private trolley: T.Group;
  constructor(k: Kit) { for (const n of ["jib.arm", "jib.cab", "jib.lamp", "jib.beacon"]) if (k.has(n)) this.group.add(part(k, n)); this.trolley = part(k, "trolley.body"); this.group.add(this.trolley); this.group.position.copy(MAST); this.over(6, -12); this.group.traverse((o) => o.layers.set(0)); }
  over(x: number, z: number) { const dx = x - MAST.x, dz = z - MAST.z; this.group.rotation.y = -Math.atan2(dz, dx); this.trolley.position.x = Math.hypot(dx, dz); }
}

export class Live implements Extra {
  readonly group = new T.Group(); readonly materials: T.ShaderMaterial[] = []; private mirror: Mirror; private u: Uniforms; private at = { night: 0, lamps: 0, city: 1 }; private to = { ...this.at }; private was = ""; private base: { sun: T.Vector3; sh: T.Vector3[]; mid: number; haze: T.Vector3 };
  private jib: Jib; private birds: T.Mesh; private cap: T.Group | null = null; private rides = false; private rest = 0;
  constructor(kit: Kit, private stage: Stage) {
    const u = (this.u = kit.u), V = (n: string) => u[n].value as T.Vector3; this.mirror = new Mirror(stage, /^roof@a/, 0, true); this.base = { sun: V("uSunK").clone(), sh: (u.uSh.value as T.Vector3[]).map((x) => x.clone()), mid: u.uMid.value as number, haze: V("uHaze").clone() };
    const mat = (o: T.ShaderMaterialParameters) => { const m = new T.ShaderMaterial({ ...o, uniforms: { ...u, ...o.uniforms } }); m.toneMapped = false; this.materials.push(m); return m; };
    this.birds = starlings(mat); this.jib = new Jib(kit); const shops: Shop[] = [], traffic = cars(); this.group.add(buildings(mat, shops), ground(mat), bodies(mat, traffic), beams(mat, KEEP, traffic, shops), lights(mat, KEEP, traffic), this.birds, this.jib.group);
    const b = new T.Group(); for (const n of ["button.plate", "button.trim"]) b.add(part(kit, n)); this.cap = part(kit, "button.cap"); b.add(this.cap); b.position.set(S.switch.at[0], S.switch.at[1], S.switch.at[2]); this.group.add(b);
  }
  level(l: Level) {
    const m: Mood = l.mood ?? {}, night = m.night ?? 0; this.to = { night, lamps: m.lamps ?? step(0.16, 0.4, night), city: m.lamps === 0 ? 0 : 1 }; const id = l.id.split(".")[0]; if (id !== this.was || l.id === id) this.at = { ...this.to }; this.was = id; this.jib.group.visible = !l.toys.some((t) => t.kind === "hook"); if (l.target !== "power" && !l.toys.some((t) => t.kind === "power")) this.u.uFront.value = 0;
    const G = l.toys.find((t) => t.id === l.target && t.kind === "goal"), y = ((G && "yaw" in G ? G.yaw : 0) * Math.PI) / 180, A = this.u.uAim.value as T.Vector4; if (G && "at" in G) A.set(G.at[0] + Math.sin(y) * 2.6, G.at[1] + 2.6, G.at[2] + Math.cos(y) * 2.6, 17); else A.w = 0;
    this.rides = !!l.on?.startsWith("hook"); this.rest = l.ball[1]; const r = S.roofs.a; void r; if (!l.toys.some((t) => t.kind === "skylight")) this.u.uWoke.value = 0; this.u.uWarm.value = l.target === "skylight" ? 0.42 : Math.min(0.8, 0.3 + night);
  }
  /** The top of whatever is under the ball, for its shadow side. */
  private floor(m: Moment) { const { p } = m.ball; if (this.rides && m.air <= 0) return p.y - 0.11; for (const r of Object.values(S.roofs)) if (p.x > r.x[0] && p.x < r.x[1] && p.z > r.z[0] && p.z < r.z[1] && p.y > r.y - 0.1) return r.y; return -99; }
  frame(m: Moment) {
    const { at, to, u, base: B } = this, k = 1 - Math.exp(-Math.min(0.1, m.dt) / 0.9); for (const n of ["night", "lamps", "city"] as const) at[n] += (to[n] - at[n]) * k; const n = at.night, day = 1 - step(0.02, 0.5, n), t = Math.pow(n, 0.75), front = u.uFront.value as number;
    const s = (u.uSkyT.value as T.Vector3).set(1 + (0.105 - 1) * t, 1 + (0.125 - 1) * t, 1 + (0.22 - 1) * t); u.uNight.value = n; u.uCity.value = at.city; u.uLampK.value = Math.max(at.lamps, front > 34 ? (front < 37 ? 0.3 : 1) : 0); const f = front - 17; u.uSign.value = Math.max(at.city, f < 0 ? 0 : f < 2 ? 1.3 : f < 4 ? 0.1 : f < 5.5 ? 1 : f < 7 ? 0.25 : 1) * (0.55 + 0.45 * n);
    (u.uSunK.value as T.Vector3).copy(B.sun).multiplyScalar(day); (u.uSh.value as T.Vector3[]).forEach((x, i) => x.copy(B.sh[i]).multiply(s)); u.uMid.value = B.mid * (0.2126 * s.x + 0.7152 * s.y + 0.0722 * s.z); (u.uHaze.value as T.Vector3).copy(B.haze).multiply(s).multiplyScalar(0.35 + 0.65 * day);
    (this.stage.post.last.sunCol.value as T.Vector3).copy(u.uSunK.value as T.Vector3).multiplyScalar(0.42); u.uBed.value = Math.max(u.uWarm.value as number, u.uWoke.value as number); u.uFloor.value = this.floor(m); const o = u.uFocus.value as T.Vector4; o.y = Math.max(o.y * 1.6, 60); o.z = Math.max(o.z * 3, 300); u.uGlow.value = Math.max(u.uGlow.value as number, 0.12 + 0.95 * n * (B.mid / (u.uMid.value as number))); u.uMirY.value = this.mirror.y; if (this.cap) this.cap.position.z = front > 0 ? -0.075 : 0; this.birds.visible = n < 0.85; this.mirror.draw();
  }
  tier(t: Tier) { this.mirror.tier(t); (this.birds.geometry as T.InstancedBufferGeometry).instanceCount = [420, 420, 260, 140][t]; }
  dispose() { this.mirror.dispose(); for (const o of this.group.children) (o as T.Mesh).geometry?.dispose(); }
}
