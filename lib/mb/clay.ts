/**
 * lib/mb/clay.ts — the one surface everything in Mo and Barry is made of
 * (Leo, 25 Dec 2026: "the enemies barely look like they're a real part of our
 * game"). Heroes, bugs, pots, ground and plants all use it, so they share the
 * same soft light, the same lit edge and the same sway.
 *
 * `sway`: plants. They move on the beat of the music, and lean away from
 * whoever runs past. All of that happens on the graphics chip.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Shared by every surface; view.ts sets them once a frame. */
export const U = { uT: { value: 0 }, /** beats since the tune began */ uB: { value: 0 }, /** each hero: x, y, speed, 1 = there */ uP0: { value: new THREE.Vector4() }, uP1: { value: new THREE.Vector4() }, uP2: { value: new THREE.Vector4() }, uP3: { value: new THREE.Vector4() }, uRim: { value: new THREE.Color("#fff") }, uWind: { value: 1 }, uSoil: { value: null as THREE.Texture | null }, uSoilN: { value: null as THREE.Texture | null }, uBark: { value: null as THREE.Texture | null }, uBarkN: { value: null as THREE.Texture | null }, uSun: { value: new THREE.Color("#fff") } };
/** The same, by seat. */ export const WALKS = [U.uP0, U.uP1, U.uP2, U.uP3].map((u) => u.value); export const nobody = () => { for (const v of WALKS) v.w = 0; };
/** Photographed surfaces (public/mb/tex). A flat grey stands in until they arrive. */
let asked = true; export function surfaces() { if (asked) return; asked = true; const flat = (r: number, g: number, b: number) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; }, L = new THREE.TextureLoader(); for (const [k, f, n] of [["uSoil", "soil_d", 0], ["uSoilN", "soil_nr", 1], ["uBark", "bark_d", 0], ["uBarkN", "bark_nr", 1]] as const) { U[k].value = n ? flat(128, 128, 200) : flat(128, 128, 128); L.load(`/mb/tex/${f}.webp`, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (!n) t.colorSpace = THREE.SRGBColorSpace; U[k].value = t; }); } }
/** The wind, the beat and whoever runs past. */ export const SWAY = `uniform float uT; uniform float uB; uniform vec4 uP0; uniform vec4 uP1; uniform vec4 uP2; uniform vec4 uP3; uniform float uWind;
vec3 swayBy(vec3 wp, float h){ float b = uB * 3.14159265; float w = (sin(b + wp.x * 0.55 + wp.z * 0.4) * 0.6 + sin(uT * 1.7 + wp.x * 0.23) * 0.4) * uWind; vec3 o = vec3(w * 0.16 * h, -abs(w) * 0.03 * h, 0.0);
 vec4 q[4]; q[0] = uP0; q[1] = uP1; q[2] = uP2; q[3] = uP3; for (int i = 0; i < 4; i++) { if (q[i].w == 0.0) continue; vec2 d = wp.xy - q[i].xy; float n = q[i].w * exp(-dot(d, d) * 0.9); o.x += (clamp(q[i].z * 0.06, -0.55, 0.55) + sign(d.x) * 0.16) * n * h; o.y -= 0.14 * n * h; } return o; }`;
export interface ClayOpts extends THREE.MeshStandardMaterialParameters { /** how far it moves; 0 = still */ sway?: number; rim?: number; /** a photographed surface under the colour */ skin?: "soil" | "bark" | "stone"; /** how big its grain is */ grain?: number; /** fixed to the thing itself, not to the place */ local?: boolean; /** light shines through it, and leaves show their veins */ leaf?: boolean }
const SKIN = `uniform sampler2D uD; uniform sampler2D uN; varying vec3 vP; varying vec3 vNo; vec3 tpw(){ vec3 w = pow(abs(normalize(vNo)), vec3(4.0)); return w / (w.x + w.y + w.z); } vec3 tpd(sampler2D t, float b){ vec3 w = tpw(); return texture2D(t, vP.zy, b).rgb * w.x + texture2D(t, vP.xz, b).rgb * w.y + texture2D(t, vP.xy, b).rgb * w.z; }`;
export function clay({ sway = 0, rim = 0.55, skin: _photo, grain = 0.3, local = false, leaf = false, ...o }: ClayOpts = {}) {
  const skin = undefined as ClayOpts["skin"]; void _photo; // round 7: clean drawn colour everywhere, no photographs
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.25, ...o, roughness: Math.min(o.roughness ?? 0.72, 0.36) }); // glossy, clean, no ink line (Mikey, 28 Dec 2026)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uRimK: { value: rim }, uSway: { value: sway } });
    if (sway) s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nuniform float uSway;\n${SWAY}`).replace("#include <project_vertex>", `vec4 mvPosition = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n mvPosition = instanceMatrix * mvPosition; float tall = length(instanceMatrix[1].xyz) * max(0.0, position.y);\n#else\n float tall = max(0.0, position.y);\n#endif\n vec4 wpS = modelMatrix * mvPosition; wpS.xyz += swayBy(wpS.xyz, min(tall, 3.0) * uSway); mvPosition = viewMatrix * wpS; gl_Position = projectionMatrix * mvPosition;`);
    if (skin) { const soil = skin !== "bark"; s.uniforms.uD = soil ? U.uSoil : U.uBark; s.uniforms.uN = soil ? U.uSoilN : U.uBarkN; const bump = { soil: 1.5, bark: 1.5, stone: 0.55 }[skin], deep = { soil: 0.95, bark: 0.7, stone: 0.4 }[skin];
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP; varying vec3 vNo;").replace("#include <begin_vertex>", `#include <begin_vertex>\n vec4 pp = vec4(position, 1.0); vec3 nn = normal;\n#ifdef USE_INSTANCING\n nn = mat3(instanceMatrix) * nn; ${local ? "pp.xyz += instanceMatrix[3].xyz * 0.37;" : "pp = instanceMatrix * pp;"}\n#endif\n vP = ${local ? "pp.xyz" : "(modelMatrix * pp).xyz"} * ${grain.toFixed(3)}; vNo = nn;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${SKIN}`).replace("#include <color_fragment>", `#include <color_fragment>\n vec3 td = tpd(uD, 0.0) / max(tpd(uD, 7.0), vec3(0.004)); float tl = dot(td, vec3(0.333)); diffuseColor.rgb *= mix(vec3(1.0), clamp(mix(vec3(tl), td, 0.5), 0.2, 2.4), ${deep.toFixed(2)});`).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n vec3 tn = tpd(uN, 0.0); roughnessFactor = clamp(roughnessFactor * (0.55 + tn.z * 0.6), 0.08, 1.0);").replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n { vec3 w = tpw(); vec2 h = (tn.xy * 2.0 - 1.0) * ${bump.toFixed(2)}; vec3 dn = vec3(h, 0.0) * w.z + vec3(0.0, h.y, h.x) * w.x + vec3(h.x, 0.0, h.y) * w.y; normal = normalize(normal + mat3(viewMatrix) * dn); }`); }
    if (leaf) { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vL = uv;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vL; uniform vec3 uSun;").replace("#include <color_fragment>", "#include <color_fragment>\n float thin = 0.35; if (vL.x > 1.5) { thin = 1.0; float sd = abs(vL.x - 3.0); float mid = 1.0 - smoothstep(0.03, 0.10, sd); float f = abs(fract(vL.y * 9.0 - sd * 2.4) - 0.5); float vein = (1.0 - smoothstep(0.03, 0.12, f)) * smoothstep(0.02, 0.2, sd); diffuseColor.rgb *= 1.0 + mid * 0.45 + vein * 0.22 - smoothstep(0.75, 1.0, sd) * 0.18; }").replace("#include <opaque_fragment>", "{ vec3 ld = normalize((viewMatrix * vec4(-0.38, 0.72, 0.55, 0.0)).xyz); float back = max(0.0, dot(-normal, ld)) + 0.35 * max(0.0, dot(normal, ld)); outgoingLight += diffuseColor.rgb * diffuseColor.rgb * uSun * back * thin * 1.7; }\n#include <opaque_fragment>"); }
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uRim; uniform float uRimK;").replace("#include <opaque_fragment>", `{ float f = 1.0 - max(0.0, dot(normal, normalize(vViewPosition))); vec3 up = normalize((viewMatrix * vec4(-0.35, 0.9, 0.2, 0.0)).xyz); float lit = 0.45 + 0.55 * dot(normal, up); outgoingLight += uRim * pow(f, 2.6) * max(0.0, lit) * uRimK; outgoingLight += diffuseColor.rgb * 0.10 * (1.0 - f); }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `clay${sway ? 1 : 0}/${leaf}`; /* amounts are numbers handed over, not new surfaces: every different surface costs a wait the first time */ return m;
}

export const C = (c: string) => new THREE.Color(c);
export const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise, 0 to 1. */
export const noise = (x: number, y: number) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, f = (a: number) => a * a * (3 - 2 * a), g = (i: number, j: number) => rnd((X + i) * 1.37 + (Y + j) * 57.31), a = g(0, 0), b = g(1, 0), c = g(0, 1), d = g(1, 1), U = f(u), V = f(v); return a + (b - a) * U + (c - a) * V + (a - b - c + d) * U * V; };
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
type Col = string | ((x: number, y: number, z: number) => THREE.Color);
export function paint(g: THREE.BufferGeometry, col: Col) { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, a = new Float32Array(p.count * 3), c = typeof col === "string" ? C(col) : null; for (let i = 0; i < p.count; i++) { const k = c ?? (col as (x: number, y: number, z: number) => THREE.Color)(p.getX(i), p.getY(i), p.getZ(i)); a.set([k.r, k.g, k.b], i * 3); } q.setAttribute("color", new THREE.BufferAttribute(a, 3)); if (!q.attributes.uv) q.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); return q; }
/** Bottom colour to top colour, over the shape's own height. */
export function fade(g: THREE.BufferGeometry, lo: string, hi: string) { g.computeBoundingBox(); const b = g.boundingBox!, a = C(lo), c = C(hi), h = Math.max(1e-4, b.max.y - b.min.y); return paint(g, (_x, y) => a.clone().lerp(c, Math.min(1, Math.max(0, (y - b.min.y) / h)))); }
export const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
/** 1 = full shapes, lower = simpler ones (far away, weak phones). Only plain() changes it. */
let fine = 1; const seg = (n: number, min: number) => Math.max(Math.min(min, n), Math.round(n * fine));
export const isPlain = () => fine < 1;
export function plain<T>(k: number, make: () => T): T { fine = k; try { return make(); } finally { fine = 1; } }
export const ball = (r: number, sx = 1, sy = 1, sz = 1, d = 16) => new THREE.SphereGeometry(r, seg(d, 4), Math.max(3, Math.round(seg(d, 4) * 0.7))).scale(sx, sy, sz);
export const rod = (a: number, b: number, h: number, n = 8) => new THREE.CylinderGeometry(a, b, h, seg(n, 4));
export const spin = (pts: [number, number][], n = 20) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(Math.round(pts.length * (fine < 1 ? 2 : 4))).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), seg(n, 7));
export const merge = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map((g) => { const q = g.index ? g.toNonIndexed() : g; if (!q.attributes.uv) q.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; }))!;
/** A flat leaf or petal, rounded, pointing up from its foot. */
export function petal(w: number, h: number, bend = 0.2, tip = 1, n = 6) { n = seg(n, 2); const uv: number[] = [], pos: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const u = i / n, ww = w * Math.pow(Math.sin(Math.PI * Math.pow(u, tip) * 0.94 + 0.06), 0.8), z = -bend * u * u; pos.push(-ww, u * h, z, 0, u * h, z + w * 0.22, ww, u * h, z); uv.push(2, u, 3, u, 4, u); } for (let i = 0; i < n; i++) { const a = i * 3; for (const k of [0, 1]) idx.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }

/** Switched off by Mikey, 28 Dec 2026: the look is clean glossy 3D. */ const INKED_LINES = false as boolean;
/* ── the ink line ── a dark shell a little bigger than the shape, seen only round its edge. */
const inks = new Map<string, THREE.MeshBasicMaterial>();
const ink = (w: number, c: string) => { const k = w + c; let m = inks.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide, fog: false }); m.onBeforeCompile = (s) => { s.uniforms.uInkW = { value: w }; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uInkW;").replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += normalize(normal) * uInkW;"); }; m.customProgramCacheKey = () => "ink"; m.userData.keep = true; inks.set(k, m); } return m; };
/** Put a line round everything in here. */
export function outline(o: THREE.Object3D, w = 0.035, c = "#2a1238") { if (!INKED_LINES) return;
  const l: THREE.Mesh[] = []; o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && m.geometry.attributes.normal && !(m.material as THREE.Material).transparent && !m.userData.ink && m.castShadow) { m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere!.radius > 0.13) l.push(m); } });
  for (const m of l) { const im = m as THREE.InstancedMesh; let q: THREE.Mesh; if (im.isInstancedMesh) { const n = new THREE.InstancedMesh(m.geometry, ink(w, c), im.count); n.instanceMatrix = im.instanceMatrix; q = n; } else q = new THREE.Mesh(m.geometry, ink(w, c)); q.frustumCulled = m.frustumCulled; q.userData.ink = true; q.castShadow = q.receiveShadow = false; m.add(q); }
}
