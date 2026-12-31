/** Everyone who is not a player in a match: fans on the paths, men training, builders. One draw for all of them, one for their shadows. */
import * as THREE from "three";
import type { ClubState, Player } from "@/lib/club/view-api";
import { rng, wx } from "./land";
import type { Shared } from "./skin";

const SKIN = ["#f0c4a0", "#e0a878", "#c68a5c", "#9a6440", "#6e4429", "#f4d2b4"], HAIR = ["#2a1c14", "#51341f", "#7c5230", "#15120f", "#b98a4c", "#8d8a86"], COAT = ["#3f5d7a", "#6a7f58", "#8a5a48", "#d9c7a0", "#4c4f57", "#b0713e", "#7a6a8a", "#3a6a68"], LEGS = ["#2f3b4d", "#4a4a48", "#6a5a48", "#23262c", "#59687c"];
export const enum Act { Walk, Jog, Stand, Hammer, Cheer, Sit, Kick, Off }
export interface Man { x: number; y: number; z: number; ry: number; act: Act; ph: number; sp: number; k: number; kick?: (m: Man, dt: number) => void }
const MOST = 420, MUD = new THREE.Color("#4d4032");
/** how each kind of man is built: wide, tall */
const BUILD: Partial<Record<Player, [number, number]>> = { sunday: [1.12, 1], winger: [0.88, 0.96], centrehalf: [1.26, 1.2], nine: [1.1, 1.12], keeper: [1.08, 1.14], captain: [1.12, 1.08] };
export interface Cast { id: number; kind: Player; x: number; z: number; ry: number; act: Act; ph: number }

export class People {
  readonly group = new THREE.Group(); readonly men: Man[] = []; private looks: Float32Array; private seen = new Map<number, Float32Array>();
  private mesh: THREE.InstancedMesh; private dark: THREE.InstancedMesh; private col: THREE.InstancedBufferAttribute[]; private move: THREE.InstancedBufferAttribute; private R = rng(11); private most: number; private thin: THREE.BufferGeometry; private full: THREE.BufferGeometry; private o = new THREE.Object3D();
  constructor(geo: THREE.BufferGeometry, thin: THREE.BufferGeometry, private u: Shared, N = MOST) {
    this.looks = new Float32Array(N * 15); this.most = N;
    const g = geo.clone(); this.col = ["iShirt", "iLegs", "iSkin", "iHair", "iSock"].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); g.setAttribute(n, a); return a; }); this.move = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute("iMove", this.move); this.thin = thin.clone(); this.thin.setAttribute("iMove", this.move); ["iShirt", "iLegs", "iSkin", "iHair", "iSock"].forEach((n, i) => this.thin.setAttribute(n, this.col[i])); this.full = g;
    const swing = `
      float part = aExt.z, act = iMove.y, ph = iMove.x, sn = sin(ph), a = 0., pv = 0.; float amp = act < .5 ? .55 : act < 1.5 ? .95 : act > 6.5 ? .3 : 0.;
      if (part > .5 && part < 1.5) { a = sn * amp; pv = .88; } else if (part > 1.5 && part < 2.5) { a = -sn * amp; pv = .88; } else if (part > 2.5 && part < 3.5) { a = -sn * amp * .85; pv = 1.37; } else if (part > 3.5) { a = sn * amp * .85; pv = 1.37; }
      if (part > 2.5) { if (act > 2.5 && act < 3.5 && part > 3.5) a = -1.5 - sin(ph) * .9; if (act > 3.5 && act < 4.5) a = -2.7 + sin(ph + part) * .25; if (act > 1.5 && act < 2.5) a = sin(ph * .3 + part) * .12; if (act > 4.5 && act < 5.5) a = -.7; if (act > 5.5 && act < 6.5) a = sn * .8 * (part > 3.5 ? 1. : -1.); if (act > 6.5) a = a * .15 + .3; } else if (part > .5 && act > 4.5 && act < 5.5) a = -1.5; else if (part > 1.5 && act > 5.5 && act < 6.5) a = sn > 0. ? -1.45 * sn : -.75 * sn; else if (part > .5 && act > 5.5 && act < 6.5) a = .12;
      if (part > .5) { float c = cos(a), s = sin(a); vec3 q = transformed - vec3(0., pv, 0.); transformed = vec3(q.x, c * q.y - s * q.z + pv, s * q.y + c * q.z); NORMALTURN }
      transformed.y += amp * abs(cos(ph)) * .10 + (act > 3.5 && act < 4.5 ? abs(sin(ph)) * .45 : 0.); if (act > .5 && act < 1.5) transformed.z += (transformed.y - .8) * .14; if (act > 6.5) { float up = max(0., transformed.y - .82), hd = max(0., transformed.y - 1.42); transformed.z += up * .30 + up * up * .52 + hd * .55; transformed.y -= up * up * .30 + hd * .35; } else if (act > 4.5 && act < 5.5 && ph < -5.) { float up = max(0., transformed.y - .82), hd = max(0., transformed.y - 1.42); transformed.z += up * .22 + up * up * .3 + hd * .75; transformed.y -= up * up * .16 + hd * .45; }`;
    const head = "attribute vec4 aCol, aExt; attribute vec3 iShirt, iLegs, iSkin, iHair, iSock; attribute vec2 iMove;";
    const m = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uNight = u.uNight;
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${head} varying vec3 vC; varying float vS;`).replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvec3 tn = objectNormal;")
        .replace("#include <defaultnormal_vertex>", `vec3 transformed = position; ${swing.replace("NORMALTURN", "objectNormal = vec3(tn.x, c * tn.y - s * tn.z, s * tn.y + c * tn.z);")}\n#include <defaultnormal_vertex>`).replace("#include <begin_vertex>", `vS = aExt.y / 255.; vec3 k = aCol.rgb;
          vC = k.r > .9 && k.g < .1 && k.b < .1 ? iShirt : k.g > .9 && k.r < .1 ? iLegs : k.b > .9 && k.r < .1 ? iSkin : k.b > .9 && k.g < .1 ? iHair : k.r > .9 && k.g > .9 && k.b < .1 ? iSock : pow(k, vec3(2.2));`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vC; varying float vS;").replace("#include <common>", "#include <common>\nuniform float uNight;").replace("#include <map_fragment>", "diffuseColor.rgb = vC;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vC * uNight * .5;").replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= vS; reflectedLight.indirectSpecular *= vS;");
    };
    m.customProgramCacheKey = () => "club-people";
    const d = new THREE.ShaderMaterial({ uniforms: { uSun: u.uSun, uNight: u.uNight }, transparent: true, depthWrite: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.MultiplyBlending, premultipliedAlpha: true,
      vertexShader: `${head.replace("attribute vec3 iShirt, iLegs, iSkin, iHair, iSock;", "")} uniform vec3 uSun; void main(){ vec3 transformed = position; ${swing.replace("NORMALTURN", "")} vec4 w = instanceMatrix * vec4(transformed, 1.); float g = instanceMatrix[3].y; float h = max(0., w.y - g); w.xz -= uSun.xz / uSun.y * h; w.y = g + .03; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: "uniform float uNight; void main(){ gl_FragColor = vec4(mix(vec3(.50,.53,.62), vec3(.8), uNight), 1.); }" });
    this.dark = new THREE.InstancedMesh(this.thin, d, N); this.mesh = new THREE.InstancedMesh(g, m, N); this.dark.renderOrder = 1; for (const q of [this.dark, this.mesh]) { q.frustumCulled = false; q.count = 0; this.group.add(q); } this.mesh.receiveShadow = true;
  }
  /** from far off nobody sees fingers */
  far(v: boolean) { this.mesh.geometry = v ? this.thin : this.full; }
  clear() { this.men.length = 0; }
  add(m: Partial<Man> & { x: number; z: number }, who: "fan" | "player" | "builder" | "staff"): Man | null {
    const i = this.men.length; if (i >= this.most) return null; const R = this.R, pick = (a: string[]) => a[(R() * a.length) | 0], put = (k: number, c: THREE.Color) => c.toArray(this.looks, i * 15 + k * 3), hex = (h: string) => new THREE.Color(h), k1 = this.u.uKit1.value, k2 = this.u.uKit2.value;
    const loyal = R() < 0.45; put(0, who === "player" ? k1 : who === "builder" ? hex("#f07818") : who === "staff" ? k2 : loyal ? (R() < 0.75 ? k1 : k2) : hex(pick(COAT))); put(1, who === "player" ? k2 : hex(pick(LEGS))); put(2, hex(pick(SKIN))); put(3, who === "builder" ? hex("#ffd021") : R() < 0.25 && who === "fan" ? k1 : hex(pick(HAIR))); put(4, who === "player" ? k1 : hex(pick(LEGS)));
    const q: Man = { y: 0, ry: R() * 6.28, act: Act.Stand, ph: R() * 6.28, sp: 1, k: 0.96 + R() * 0.14, ...m }; this.men.push(q); return q;
  }
  private mud = new THREE.Color();
  /** An attack's men: exactly these, in these colours. The same id always looks the same. */
  cast(list: Cast[], k1: THREE.Color, k2: THREE.Color) {
    const o = this.o, mv = this.move.array as Float32Array, im = this.mesh.instanceMatrix, cols = this.col.map((c) => c.array as Float32Array);
    list.forEach((m, i) => {
      let l = this.seen.get(m.id); if (!l) { const R = rng(m.id * 7919 + 5); R(); const pick = (a: string[]) => new THREE.Color(a[(R() * a.length) | 0]); l = new Float32Array(6); pick(SKIN).toArray(l, 0); pick(HAIR).toArray(l, 3); this.seen.set(m.id, l); }
      const [w, h] = BUILD[m.kind] ?? [1, 1]; o.position.set(m.x, 0.04, m.z); o.rotation.set(0, m.ry, 0); o.scale.set(1.6 * w, 1.6 * h, 1.6 * w); o.updateMatrix(); o.matrix.toArray(im.array, i * 16); mv[i * 2] = m.ph; mv[i * 2 + 1] = m.act;
      const sad = m.act === Act.Off || m.act === Act.Sit; if (m.act === Act.Sit) { o.position.y = -1.22 * h; o.updateMatrix(); o.matrix.toArray(im.array, i * 16); } const put = (c: THREE.Color, k: number) => (sad ? this.mud.copy(c).lerp(MUD, 0.5) : c).toArray(cols[k], i * 3); put(k1, 0); put(k2, 1); put(k1, 4); for (let c = 0; c < 3; c++) { cols[2][i * 3 + c] = l[c]; cols[3][i * 3 + c] = l[3 + c]; }
    });
    (this.dark.instanceMatrix.array as Float32Array).set((im.array as Float32Array).subarray(0, list.length * 16)); { const d = this.dark.instanceMatrix.array as Float32Array; list.forEach((m, i) => { if (m.act === Act.Sit) { d[i * 16 + 13] = 0; d[i * 16 + 5] *= 0.55; } }); } im.needsUpdate = this.dark.instanceMatrix.needsUpdate = this.move.needsUpdate = true; this.col.forEach((c) => (c.needsUpdate = true)); this.mesh.count = this.dark.count = list.length;
  }
  /** After cast(): lay one man out exactly so (a keeper at full stretch), his shadow with him. */
  pose(i: number, m: THREE.Matrix4, ground = 0.04) { m.toArray(this.mesh.instanceMatrix.array, i * 16); m.toArray(this.dark.instanceMatrix.array, i * 16); (this.dark.instanceMatrix.array as Float32Array)[i * 16 + 13] = Math.max(ground, m.elements[13]); }
  /** Fill the paths, the training pitch and the queues from what stands on the land. */
  settle(s: ClubState, watching: number[][] = []) {
    this.clear(); this.R = rng(11); const R = this.R, roads = s.things.filter((t) => t.kind === "road"), on = new Map(roads.map((t) => [t.x + "," + t.y, t])), crowd = s.crowd ?? 0.5;
    for (const w of watching) this.add({ x: w[0], y: w[1], z: w[2], ry: (w[3] * Math.PI) / 180 + (R() - 0.5) * 0.6 }, "fan");
    if (roads.length) for (let i = 0, n = Math.min(140, Math.round(roads.length * 0.95 * crowd * 2)); i < n; i++) {
      let c = roads[(R() * roads.length) | 0], to = c, from = c; const lane = (R() - 0.5) * 1.1, sp = 0.85 + R() * 0.5; const next = () => { const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => on.get(c.x + a + "," + (c.y + b))).filter((q): q is (typeof roads)[number] => !!q), w = o.filter((q) => q !== from); from = c; to = (w.length ? w : o)[(R() * (w.length || o.length)) | 0] ?? c; };
      next(); let t = R(); const go = (m: Man, dt: number) => { t += dt * sp * 0.75; if (t >= 1) { t -= 1; c = to; next(); } const ax = wx(c.x + 0.5), az = wx(c.y + 0.5), bx = wx(to.x + 0.5), bz = wx(to.y + 0.5), dx = bx - ax, dz = bz - az; const X = ax + dx * t - Math.sign(dz) * lane * 0.6, Z = az + dz * t + Math.sign(dx) * lane * 0.6, k = Math.min(1, dt * 5) || 1; const want = Math.atan2(X - m.x || dx * 1e-3, Z - m.z || dz * 1e-3); m.x += (X - m.x) * k; m.z += (Z - m.z) * k; let d = want - m.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); m.ry += d * Math.min(1, dt * 7); m.ph += dt * sp * 7.5; };
      const m = this.add({ x: wx(c.x + 0.5), z: wx(c.y + 0.5), act: Act.Walk, kick: go }, "fan"); if (m) { go(m, 0); m.ry = Math.atan2(to.x - c.x, to.y - c.y); }
    }
    for (const t of s.things) {
      const cx = wx(t.x + t.w / 2), cz = wx(t.y + t.h / 2);
      if (t.kind === "pies" || t.kind === "tickets" || t.kind === "turnstiles") for (let i = 0; i < 5; i++) this.add({ x: cx - 0.8 + i * 0.62 + R() * 0.2, z: cz + 1.75 + (i % 2) * 0.55 + R() * 0.2, y: 0.08, ry: Math.PI + (R() - 0.5) * 1.6 }, "fan");
      if (t.kind === "shop") for (let i = 0; i < 4; i++) this.add({ x: cx - 1.8 + i * 1.1, z: cz + 2.5 + R() * 0.6, y: 0.08, ry: Math.PI + (R() - 0.5) * 2 }, "fan");
      if (t.kind === "training") {
        const n = Object.values(s.players ?? {}).reduce((a, b) => a + (b ?? 0), 0); for (let i = 0; i < Math.min(9, n); i++) { let a = (i / Math.min(9, n)) * 0.42; const P = 2 * (8.6 + 6.6); const go = (m: Man, dt: number) => { a = (a + (dt * 2.6) / P) % 1; let d = a * P; let X: number, Z: number; if (d < 8.6) { X = -4.3 + d; Z = 2.7; m.ry = Math.PI / 2; } else if ((d -= 8.6) < 6.6) { X = 4.3; Z = 2.7 - d; m.ry = Math.PI; } else if ((d -= 6.6) < 8.6) { X = 4.3 - d; Z = -3.9; m.ry = -Math.PI / 2; } else { d -= 8.6; X = -4.3; Z = -3.9 + d; m.ry = 0; } m.x = cx + X; m.z = cz + Z; m.ph += dt * 10; }; const m = this.add({ x: cx, z: cz, y: 0.1, act: Act.Jog, kick: go }, "player"); if (m) go(m, 0); }
        for (let i = 0; i < Math.min(4, n - 9); i++) this.add({ x: cx - 2.4 + i * 1.1, z: cz - 1.6 + (i % 2) * 2.4, y: 0.1, act: i % 2 ? Act.Jog : Act.Stand, kick: i % 2 ? (m, dt) => (m.ph += dt * 9) : undefined }, "player"); if (n) this.add({ x: cx + 3.4, z: cz + 1.6, y: 0.1, ry: -2 }, "staff");
      }
      if (t.kind === "stadium" && t.level) for (let i = 0; i < 22; i++) { const side = i < 11 ? 1 : -1, r = i % 11, X = r === 0 ? side * 7.1 : side * (1 + Math.ceil(r / 4) * 1.75 + R()), Z = r === 0 ? 0 : (((r - 1) % 4) - 1.5) * 2.3 + R(); const x0 = cx + X, z0 = cz + Z, p = R() * 9; let t2 = p; const go = (m: Man, dt: number) => { t2 += dt; const nx = x0 + Math.sin(t2 * 0.5 + p) * (r ? 1.5 : 0.1), nz = z0 + Math.cos(t2 * 0.43 + p * 2) * (r ? 1.1 : 0.7), dx = nx - m.x, dz = nz - m.z; if (dt) m.ry = Math.atan2(dx, dz); m.x = nx; m.z = nz; m.ph += dt * 8; }; const m = this.add({ x: x0, z: z0, y: 0.11, act: Act.Jog, kick: go }, i < 11 ? "player" : "staff"); if (m) { go(m, 0); m.ry = -side * 1.57 + R() - 0.5; } }
      if (t.kind === "hut") for (let i = 0; i < Math.min(3, s.builders ?? 1); i++) this.add({ x: cx + 1.2 - i * 0.7, z: cz + 1.7, act: Act.Stand, ry: 0.4 }, "builder");
    }
    for (const t of s.things) if (t.busy !== undefined || t.clearing || (t.level === 0 && t.kind !== "road")) { const cx = wx(t.x + t.w / 2), cz = wx(t.y + t.h / 2), n = t.w >= 9 ? 4 : 2; for (let i = 0; i < n; i++) this.add({ x: cx + ((i + 0.5) / n - 0.5) * t.w * 1.5, z: cz + t.h + 0.35, ry: Math.PI + (R() - 0.5) * 0.5, act: Act.Hammer, kick: (m, dt) => (m.ph += dt * 8) }, "builder"); }
    this.step(0);
  }
  /** Everyone moves; only those within `reach` of the middle of the screen are drawn. */
  step(dt: number, x = 0, z = 0, reach = 1e9) {
    const o = this.o, mv = this.move.array as Float32Array, im = this.mesh.instanceMatrix, dm = this.dark.instanceMatrix, cols = this.col.map((c) => c.array as Float32Array); let n = 0;
    this.men.forEach((m, i) => {
      if (m.kick) m.kick(m, dt); else m.ph += dt * 2; if ((m.x - x) ** 2 + (m.z - z) ** 2 > reach * reach) return;
      o.position.set(m.x, m.y, m.z); o.rotation.set(0, m.ry, 0); o.scale.setScalar(m.k * 1.12); o.updateMatrix(); o.matrix.toArray(im.array, n * 16); mv[n * 2] = m.ph; mv[n * 2 + 1] = m.act; for (let k = 0; k < 5; k++) for (let c = 0; c < 3; c++) cols[k][n * 3 + c] = this.looks[i * 15 + k * 3 + c]; n++;
    });
    (dm.array as Float32Array).set((im.array as Float32Array).subarray(0, n * 16)); im.needsUpdate = dm.needsUpdate = this.move.needsUpdate = true; this.col.forEach((c) => (c.needsUpdate = true)); this.mesh.count = this.dark.count = n;
  }
  dispose() { this.full.dispose(); this.thin.dispose(); (this.mesh.material as THREE.Material).dispose(); (this.dark.material as THREE.Material).dispose(); this.mesh.dispose(); this.dark.dispose(); }
}
