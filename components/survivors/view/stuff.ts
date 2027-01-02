/** What you walk up to: bags, chests, tables and tunnels, baked like the places; the kit in its own little pictures; flare smoke. */
import * as THREE from "three";
import { asset } from "@/lib/gameAsset";
import { KITS, RARE, RARES } from "@/lib/survivors/kit";
import { type Mouth, type Smoke, type Stand } from "@/lib/survivors/world";
import { PEEP, shapes } from "./ground";
/** the order tools/survivors/places/stuff.py lays them out in */
const enum Part { Bag, BagOpen, Chest, ChestTop, Table, Spot, Deal, Horn, Bench, Tunnel }
const PARTS = 10, GAP = 1400, MOST = 12, ICONS = 48, PUFFS = 54, ACROSS = 8, DOWN = 6;
export const RARE_COL = (i: number) => RARES[RARE[KITS[i]?.rare ?? "sunday"]].col;
const COIN = KITS.length;
export class Stuff {
  readonly group = new THREE.Group(); private parts: THREE.InstancedMesh[] = []; private o = new THREE.Object3D(); private c = new THREE.Color(); private dead = false; /** where you are: what stands between you and the camera goes thin */ readonly me = { value: new THREE.Vector3() }; private tint = { value: new THREE.Color(1, 1, 1) };
  private icons: THREE.Mesh; private ia: THREE.InstancedBufferAttribute[]; private ig = new THREE.InstancedBufferGeometry(); private n = 0; private kit = { value: null as THREE.Texture | null };
  private puffs: THREE.Mesh; private pa: THREE.InstancedBufferAttribute[]; private pg = new THREE.InstancedBufferGeometry(); private p = 0;
  constructor() {
    const quad = (g: THREE.InstancedBufferGeometry, most: number, names: string[]) => { g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.instanceCount = 0; return names.map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); };
    this.ia = quad(this.ig, ICONS, ["iA", "iB"]); this.pa = quad(this.pg, PUFFS, ["iA", "iB"]);
    // a piece of kit: its picture, with a thick rim of light in the colour of how rare it is
    this.icons = new THREE.Mesh(this.ig, new THREE.ShaderMaterial({ uniforms: { uK: this.kit }, transparent: true, depthWrite: false, vertexShader: `attribute vec4 iA, iB; varying vec2 vU; varying vec2 vQ; varying vec4 vC; void main(){ float k = floor(iB.w), a = fract(iB.w); vU = (vec2(mod(k, ${ACROSS}.), floor(k / ${ACROSS}.)) + vec2(position.x + .5, .5 - position.y)) / vec2(${ACROSS}., ${DOWN}.); vQ = position.xy; vC = vec4(iB.rgb, a); vec4 v = viewMatrix * vec4(iA.xyz, 1.); v.xy += position.xy * iA.w; gl_Position = projectionMatrix * v; }`, fragmentShader: `uniform sampler2D uK; varying vec2 vU, vQ; varying vec4 vC; void main(){ vec4 t = texture2D(uK, vec2(vU.x, 1. - vU.y)); float r = 0.; vec2 px = vec2(.055 / ${ACROSS}., .055 / ${DOWN}.); for (int i = 0; i < 8; i++) { float a = float(i) * .785; vec2 q = vQ + vec2(cos(a), sin(a)) * .055; if (abs(q.x) < .5 && abs(q.y) < .5) r = max(r, texture2D(uK, vec2(vU.x, 1. - vU.y) + vec2(cos(a), sin(a)) * px).a); } float al = max(t.a, r) * min(1., vC.a * 1.02); if (al < .02) discard; gl_FragColor = vec4(mix(vC.rgb, t.rgb, t.a), al);\n#include <colorspace_fragment>\n}` })); this.icons.frustumCulled = false; this.icons.renderOrder = 7;
    this.puffs = new THREE.Mesh(this.pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: `attribute vec4 iA, iB; varying vec2 vQ; varying vec4 vC; varying float vS; void main(){ vQ = position.xy * 2.; vC = iB; vS = iA.x * 3.1 + iA.z; vec4 v = viewMatrix * vec4(iA.xyz, 1.); v.xy += position.xy * iA.w; gl_Position = projectionMatrix * v; }`, fragmentShader: `varying vec2 vQ; varying vec4 vC; varying float vS; float h(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); } void main(){ vec2 p = vQ * 1.7 + floor(vS * 7.); float w = n(p) * .6 + n(p * 2.3) * .4, r = length(vQ) + (w - .5) * .8, a = smoothstep(1., .25, r) * vC.a; if (a < .01) discard; vec3 c = vC.rgb * (.62 + .6 * smoothstep(-.9, .9, vQ.y + (w - .5) * 1.6)); gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n}` })); this.puffs.frustumCulled = false; this.puffs.renderOrder = 8; this.group.add(this.icons, this.puffs);
    const load = (n: string) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(asset(`/last-man-on/${n}.webp`), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, no));
    void load("kit").then((t) => { if (this.dead) t.dispose(); else this.kit.value = t; }, () => {}); void Promise.all([load("places/stuff-things"), fetch(asset("/last-man-on/places/stuff.bin")).then((r) => r.arrayBuffer())]).then(([skin, b]) => { if (this.dead) { skin.dispose(); return; } this.cut(shapes(b).solid, skin); }, () => {});
  }
  /** one mesh becomes ten, by where along the row each triangle stands */
  private cut(g: THREE.BufferGeometry, skin: THREE.Texture) {
    const P = g.attributes.position, I = g.index!, to: number[][] = Array.from({ length: PARTS }, () => []); for (let i = 0; i < I.count; i += 3) { const k = Math.max(0, Math.min(PARTS - 1, Math.round((P.getX(I.getX(i)) + P.getX(I.getX(i + 1)) + P.getX(I.getX(i + 2))) / 3 / GAP))); to[k].push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); }
    const mat = new THREE.ShaderMaterial({ uniforms: { uTex: { value: skin }, uTint: this.tint, uMe: this.me }, side: THREE.DoubleSide, vertexShader: `varying vec2 vU; varying vec3 vC, vP; void main(){ vec3 p = vec3(position.x, position.z, -position.y) * .01; vU = uv; vC = instanceColor; vec4 w = instanceMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `uniform sampler2D uTex; uniform vec3 uTint; varying vec2 vU; varying vec3 vC, vP; ${PEEP} void main(){ float k = peep(vP); if (k < .999 && k < grid(gl_FragCoord.xy)) discard; gl_FragColor = vec4(texture2D(uTex, vU).rgb * uTint * vC, 1.);\n#include <colorspace_fragment>\n}` });
    to.forEach((l, k) => { const q = new THREE.BufferGeometry(), pos = new Float32Array(l.length * 3), uv = new Float32Array(l.length * 2); l.forEach((v, i) => { pos[i * 3] = P.getX(v) - k * GAP; pos[i * 3 + 1] = P.getY(v); pos[i * 3 + 2] = P.getZ(v); uv[i * 2] = g.attributes.uv.getX(v); uv[i * 2 + 1] = g.attributes.uv.getY(v); }); q.setAttribute("position", new THREE.BufferAttribute(pos, 3)); q.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); const m = new THREE.InstancedMesh(q, mat, MOST); m.setColorAt(0, this.c.set("#fff")); m.count = 0; m.frustumCulled = false; this.parts.push(m); this.group.add(m); }); g.dispose();
  }
  /** the light of where you are */
  light(r: number, g: number, b: number) { this.tint.value.setRGB(r, g, b); }
  begin() { for (const m of this.parts) m.count = 0; this.n = this.p = 0; }
  private put(k: Part, x: number, y: number, turn: number, s: number, lit = 1, up = 0) { const m = this.parts[k]; if (!m || m.count >= MOST) return; const o = this.o; o.position.set(x, up, -y); o.rotation.set(0, turn, 0); o.scale.setScalar(s); o.updateMatrix(); m.setColorAt(m.count, this.c.setRGB(lit, lit, lit)); m.setMatrixAt(m.count++, o.matrix); }
  /** a piece of kit in the air; -1 is a coin */
  icon(i: number, x: number, h: number, y: number, s: number, a = 1) { if (this.n >= ICONS || !this.kit.value) return; const k = i < 0 ? COIN : i, A = this.ia[0].array as Float32Array, B = this.ia[1].array as Float32Array, o = this.n++ * 4; A[o] = x; A[o + 1] = h; A[o + 2] = -y; A[o + 3] = s; this.c.set(i < 0 ? "#7a4a06" : RARE_COL(i)); B[o] = this.c.r; B[o + 1] = this.c.g; B[o + 2] = this.c.b; B[o + 3] = k + Math.min(0.99, a); }
  puff(x: number, h: number, y: number, s: number, a: number, col: string) { if (this.p >= PUFFS) return; const A = this.pa[0].array as Float32Array, B = this.pa[1].array as Float32Array, o = this.p++ * 4; A[o] = x; A[o + 1] = h; A[o + 2] = -y; A[o + 3] = s; this.c.set(col); B[o] = this.c.r; B[o + 1] = this.c.g; B[o + 2] = this.c.b; B[o + 3] = a; }
  stand(q: Stand, t: number, can: boolean) {
    const pop = q.since < 0.35 ? 1 + Math.sin((q.since / 0.35) * Math.PI) * 0.25 : 1, shiver = q.k > 0 ? 1 + Math.sin(t * 40) * 0.02 * q.k : 1, s = pop * shiver, bob = Math.sin(t * 2.2 + q.x) * 0.14, lit = q.used ? 0.55 : 1; switch (q.kind) {
      case "bag": this.put(q.used ? Part.BagOpen : Part.Bag, q.x, q.y, 0.25, s * 1.12, lit); break;
      case "trunk": this.put(q.used ? Part.ChestTop : Part.Chest, q.x, q.y, -0.2, s * 1.2, lit); break;
      case "table": this.put(Part.Table, q.x, q.y, 0, s, lit); if (!q.used) this.icon(q.item, q.x, 2.35 + bob, q.y, 2, can ? 1 : 0.75); break;
      case "spot": this.put(Part.Spot, q.x, q.y, 0, s, lit); break;
      case "deal": this.put(Part.Deal, q.x, q.y, 0, s, lit); if (!q.used) this.icon(q.item, q.x, 3 + bob, q.y, 2.1); break;
      case "wind": this.put(Part.Horn, q.x, q.y, 0.5, s * 1.1, lit); break;
      case "physio": this.put(Part.Bench, q.x, q.y, 0.2, s * 1.1, lit); break;
    }
  }
  /** the way out, its mouth turned to the ring in front of it */
  mouth(m: Mouth, t: number) { if (!m.to) return; const dx = m.cx - m.x, dy = m.cy - m.y, live = m.door === "live" ? 1 + Math.sin(t * 9) * 0.015 : 1; this.put(Part.Tunnel, m.x, m.y, Math.atan2(dx, -dy), live, m.door === "open" ? 1.15 : 1); }
  smoke(q: Smoke, t: number) { const col = ["#ff5a5a", "#5ac8ff", "#ffb83a"][q.col % 3], k = Math.min(1, q.t / 1.2) * Math.min(1, Math.max(0, (q.last - q.t) / 2.5)); for (let i = 0; i < 17; i++) { const sd = (i * 0.618) % 1, a = i * 2.4 + t * 0.12 * (sd - 0.5), r = Math.sqrt((i + 0.5) / 17) * q.r * (0.5 + 0.5 * Math.min(1, q.t / 2)), life = (t * (0.1 + sd * 0.07) + sd) % 1; this.puff(q.x + Math.cos(a) * r, 0.9 + life * 2.6, q.y + Math.sin(a) * r, 4.2 + sd * 2.4 + life * 1.5, k * 0.8 * Math.sin(life * Math.PI), col); } }
  end() { for (const m of this.parts) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } this.ig.instanceCount = this.n; this.pg.instanceCount = this.p; for (const [l, n] of [[this.ia, this.n], [this.pa, this.p]] as const) for (const a of l) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  dispose() { this.dead = true; for (const m of this.parts) { m.geometry.dispose(); m.dispose(); } const a = this.parts[0]?.material as THREE.ShaderMaterial | undefined; (a?.uniforms.uTex.value as THREE.Texture | undefined)?.dispose(); a?.dispose(); this.ig.dispose(); this.pg.dispose(); (this.icons.material as THREE.Material).dispose(); (this.puffs.material as THREE.Material).dispose(); this.kit.value?.dispose(); }
}

