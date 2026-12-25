/** An attack, as the game describes it each frame: their men, the balls, the bars, the sprinklers and the line you may not cross. */
import * as THREE from "three";
import { RAID_MOST, type RaidPicture } from "@/lib/club/view-api";
import { wx } from "./land";
import { Act, People } from "./people";
import type { Shared } from "./skin";

const MEN = RAID_MOST.men, BALLS = RAID_MOST.balls, BARS = 340, DROPS = 90, TAPS = 12;
const ACT = { run: Act.Jog, kick: Act.Kick, off: Act.Off, cheer: Act.Cheer };

export class RaidShow {
  readonly group = new THREE.Group(); readonly men: People;
  private balls: THREE.InstancedMesh; private spots: THREE.InstancedMesh; private bars: THREE.InstancedMesh; private left: THREE.InstancedBufferAttribute; private water: THREE.InstancedMesh; private line: THREE.Mesh; private lineU = { uRect: { value: new THREE.Vector4() } };
  private was = new Map<number, { x: number; y: number; still: number; t: number }>();
  private o = new THREE.Object3D(); private k1 = new THREE.Color(); private k2 = new THREE.Color();
  constructor(person: THREE.BufferGeometry, thin: THREE.BufferGeometry, private u: Shared) {
    this.men = new People(person, thin, u, MEN); this.group.add(this.men.group);
    const bm = new THREE.MeshStandardMaterial({ roughness: 0.45 });
    // white with twelve dark patches, worked out from which way each point faces
    bm.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvB = normalize(position);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vB;").replace("#include <map_fragment>", "vec3 q = abs(normalize(vB)); float d = max(max(dot(q, vec3(0., .5257, .8507)), dot(q, vec3(.5257, .8507, 0.))), dot(q, vec3(.8507, 0., .5257))); diffuseColor.rgb = mix(vec3(.93), vec3(.03, .035, .05), smoothstep(.925, .94, d));"); };
    this.balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.36, 1), bm, BALLS);
    this.spots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.4, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#0c1408", transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), BALLS);
    const bg = new THREE.PlaneGeometry(1, 1); this.left = new THREE.InstancedBufferAttribute(new Float32Array(BARS), 1); bg.setAttribute("aLeft", this.left);
    this.bars = new THREE.InstancedMesh(bg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
      vertexShader: "attribute float aLeft; varying vec2 q; varying float f; varying float asp; void main(){ q = uv; f = aLeft; vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); asp = s.x / s.y; vec4 c = viewMatrix * vec4(instanceMatrix[3].xyz, 1.); c.xy += position.xy * s; gl_Position = projectionMatrix * c; }",
      fragmentShader: "varying vec2 q; varying float f; varying float asp; void main(){ vec2 e = vec2(q.x * asp, q.y); float edge = min(min(e.x, asp - e.x), min(e.y, 1. - e.y)); float t = clamp((e.x - .2) / (asp - .4), 0., 1.); vec3 on = f > .5 ? mix(vec3(1., .78, .12), vec3(.42, .86, .24), (f - .5) * 2.) : mix(vec3(.95, .16, .1), vec3(1., .78, .12), f * 2.); vec3 c = edge < .2 ? vec3(.04, .06, .05) : t < f ? on * (.82 + .3 * q.y) : vec3(.18, .2, .19); gl_FragColor = vec4(c, edge < .2 ? .85 : 1.); }" }), BARS); this.bars.renderOrder = 8;
    // every drop finds its own place on its arc from the time
    const wg = new THREE.PlaneGeometry(0.07, 0.42), id = new Float32Array(TAPS * DROPS).map((_, i) => i % DROPS); wg.setAttribute("aDrop", new THREE.InstancedBufferAttribute(id, 1));
    this.water = new THREE.InstancedMesh(wg, new THREE.ShaderMaterial({ uniforms: { uTime: u.uTime }, transparent: true, depthWrite: false,
      vertexShader: "attribute float aDrop; uniform float uTime; varying float a; varying float y; void main(){ float r = fract(sin(aDrop * 12.9898) * 43758.5), t = fract(uTime * (.9 + r * .3) + r * 7.), arm = floor(mod(aDrop, 3.)), an = arm * 2.0944 + uTime * 2.6 - t * 1.1 + (r - .5) * .35; float R = 3.2 + 3. * r; vec3 dir = vec3(cos(an), 0., sin(an)); vec3 p = instanceMatrix[3].xyz + dir * R * t + vec3(0., 1.3 + 3.4 * t - 4.7 * t * t, 0.); vec3 v = dir * R + vec3(0., 3.4 - 9.4 * t, 0.); vec4 c = viewMatrix * vec4(p, 1.); vec2 d = normalize((viewMatrix * vec4(v, 0.)).xy + 1e-4); c.xy += d * position.y * 1.5 + vec2(d.y, -d.x) * position.x * 2.2; a = smoothstep(0., .08, t) * (1. - smoothstep(.85, 1., t)); y = uv.y; gl_Position = projectionMatrix * c; }",
      fragmentShader: "varying float a; varying float y; void main(){ gl_FragColor = vec4(.86, .95, 1., a * .8 * sin(y * 3.14)); }" }), TAPS * DROPS); this.water.renderOrder = 3;
    this.line = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...this.lineU, uTime: u.uTime }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
      vertexShader: "varying vec2 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: "varying vec2 w; uniform vec4 uRect; uniform float uTime; void main(){ vec2 c = (uRect.xy + uRect.zw) * .5, h = (uRect.zw - uRect.xy) * .5 - 1.2, d = abs(w - c) - h; float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - 1.2; float ring = 1. - smoothstep(.06, .2, abs(s)), glow = exp(-abs(s) * 1.1) * .3, dash = smoothstep(.35, .45, abs(fract((w.x - w.y) * .35 - uTime * .25) - .5) + .2), fill = s < 0. ? .07 : 0.; gl_FragColor = vec4(mix(vec3(1., .34, .22), vec3(1., .93, .84), ring), max(ring * mix(.45, .95, dash), glow + fill)); }" })); this.line.renderOrder = 2;
    for (const m of [this.balls, this.spots, this.bars, this.water]) { m.count = 0; m.frustumCulled = false; this.group.add(m); } this.line.frustumCulled = false; this.group.add(this.line); this.group.visible = false;
  }
  /** near = draw men with hands and boots; tops = how high each building is; wide = units across the screen, so bars stay readable */
  show(r: RaidPicture, spot: (id: string) => { x: number; z: number; top: number; w: number } | null, wide: number) {
    const o = this.o, t = this.u.uTime.value; this.group.visible = true; let b = 0; const s = Math.min(1.5, Math.max(0.55, wide / 40));
    const bar = (x: number, y: number, z: number, w: number, h: number, f: number) => { if (b >= BARS) return; o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(w, h, 1); o.updateMatrix(); this.bars.setMatrixAt(b, o.matrix); (this.left.array as Float32Array)[b++] = Math.max(0, Math.min(1, f)); };
    for (const id in r.hurt) { const h = r.hurt[id], p = h < 1 ? spot(id) : null; if (p && h > 0) bar(p.x, p.top + (p.w ? 0.9 : 0.5) * s, p.z, p.w ? Math.min(5, 1.6 + p.w * 0.32) * s : 1.25 * s, (p.w ? 0.5 : 0.28) * s, h); }
    this.men.far(wide > (r.men.length > 60 ? 18 : 34)); this.men.cast(r.men.slice(0, MEN).map((m) => { const x = wx(m.x), z = wx(m.y); if (m.hp < 1 && m.act !== "off") bar(x, 3.55 * (0.9 + 0.1 * s), z, 1.3 * s, 0.3 * s, m.hp); return { id: m.id, kind: m.kind, x, z, ry: Math.PI / 2 - m.face, act: m.act === "off" && this.stopped(m.id, m.x, m.y, t) ? Act.Sit : ACT[m.act], ph: m.act === "off" && (this.was.get(m.id)?.still ?? 0) > 0.35 ? -10 : t * (m.act === "run" ? 11 : m.act === "kick" ? 8 : m.act === "off" ? 3.6 : 7) + m.id * 1.7 }; }), this.k1.set(r.kit[0]), this.k2.set(r.kit[1]));
    const n = Math.min(BALLS, r.balls.length); for (let i = 0; i < n; i++) { const q = r.balls[i], x = wx(q.x), z = wx(q.y); o.position.set(x, 0.34 + q.up, z); o.rotation.set(t * 9 + i, i * 2.1, t * 7); o.scale.setScalar(1); o.updateMatrix(); this.balls.setMatrixAt(i, o.matrix); o.position.set(x, 0.13, z); o.rotation.set(0, 0, 0); o.scale.setScalar(1 / (1 + q.up * 0.12)); o.updateMatrix(); this.spots.setMatrixAt(i, o.matrix); }
    this.balls.count = this.spots.count = n; let w = 0; for (const id of r.soak.slice(0, TAPS)) { const p = spot(id); if (!p) continue; o.position.set(p.x, 0, p.z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); for (let i = 0; i < DROPS; i++) this.water.setMatrixAt(w++, o.matrix); } this.water.count = w; this.bars.count = b;
    for (const m of [this.balls, this.spots, this.bars, this.water]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } this.left.needsUpdate = true;
    this.line.visible = !!r.edge; if (r.edge) { const [x0, y0, x1, y1] = r.edge.map(wx); this.lineU.uRect.value.set(x0, y0, x1, y1); this.line.position.set((x0 + x1) / 2, 0.12, (y0 + y1) / 2); this.line.scale.set(x1 - x0 + 10, 1, y1 - y0 + 10); }
  }
  /** a beaten man who is not going anywhere sits down where he is */
  private stopped(id: number, x: number, y: number, t: number) { const w = this.was.get(id); if (!w) { this.was.set(id, { x, y, still: 0, t }); return false; } w.still = Math.hypot(x - w.x, y - w.y) > 0.002 ? 0 : w.still + Math.max(0, t - w.t); w.x = x; w.y = y; w.t = t; return w.still > 0.35; }
  hide() { this.was.clear(); this.group.visible = false; }
  dispose() { this.men.dispose(); for (const m of [this.balls, this.spots, this.bars, this.water, this.line]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
