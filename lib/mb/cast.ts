/**
 * lib/mb/cast.ts — everyone in Mo and Barry: the two heroes, the garden's
 * bugs and the bosses. Their shapes are sculpted (sculpt.ts, made by
 * tools/mb/art/heroes.py, foes.py and bosses.py); here they are put together
 * from their moving parts, all in the same clay (clay.ts).
 *
 * Mo is a small round river stone with a tuft of moss. Barry is a tall seed
 * pod with a berry topknot and a leaf scarf. They face +x.
 */
import * as THREE from "three"; import { TINT, type Hero } from "./who";
import { at, ball, C, clay, merge, paint, rod } from "./clay";
import { sculpted } from "./sculpt"; import { CLEAN } from "./scenes";

export interface Face { eyes: THREE.Group; lids: THREE.Object3D[]; brows: THREE.Object3D[]; smile: THREE.Object3D; open: THREE.Object3D }
export interface Body { /** how each surface glows by itself, kept while it flashes */ glow?: (readonly [THREE.MeshStandardMaterial, THREE.Color, number])[]; lit?: boolean; root: THREE.Group; lean: THREE.Group; torso: THREE.Object3D; legL: THREE.Object3D; legR: THREE.Object3D; armL: THREE.Object3D; armR: THREE.Object3D; /** from the elbow down */ foreL: THREE.Object3D; foreR: THREE.Object3D; tuft: THREE.Object3D[]; face: Face; kite: THREE.Object3D; sling: THREE.Object3D; legs: THREE.Object3D; coat: THREE.Object3D; /** the chilli coat and the sycamore wings */ chilli: THREE.Object3D; wing: THREE.Object3D; blades: THREE.Object3D[]; /** 0 small, 1 tall; springs between the two */ big: number; bigV: number; seed: THREE.Object3D; mats: THREE.MeshStandardMaterial[]; run: number; /** going up in a jump: 0 to 1 */ up: number; sq: number; sqV: number; air: number; turn: number; blink: number; x: number; y: number; hip: number; /** how far above that the middle of the body is */ top: number; flip: number; low: number; spin: number; puff: THREE.Mesh; /** 0 to 1: how wide the mouth is, from the voice */ talk: number; swim: number; tilt: number; idle: number }
/** One surface for everything sculpted: skin, cloth and shoes. `kind` picks how shiny; they are all the same recipe, so none of them costs a wait. */
export const SOFT = CLEAN ? { roughness: 0.62, rim: 0.2, envMapIntensity: 0.62 } : { roughness: 0.36, rim: 0.26, envMapIntensity: 0.8 }, WET = { roughness: 0.08, rim: 0.1, envMapIntensity: 1.7 } as const, HAIR = CLEAN ? { roughness: 0.58, rim: 0.28, envMapIntensity: 0.65 } : { roughness: 0.3, rim: 0.4, envMapIntensity: 0.8 };
/** What stands up on each head: where it grows from, and how far each piece leans. */ const HEAD = [{ at: [-0.03, 0.47], tufts: [[-0.55, -0.02], [-0.1, 0.03], [0.4, 0]] }, { at: [-0.12, 0.5], tufts: [[-0.75, -0.05], [0.1, 0], [0.8, 0.05]] }, { at: [-0.09, 0.58], tufts: [[-0.95, -0.05], [0.05, 0], [0.85, 0.05]] }, { at: [-0.02, 0.46], tufts: [[-0.5, -0.03], [-0.05, 0.02], [0.45, 0]] }];
/** The four with real bodies (tools/mb/art/heroes_c.py), behind `?clean`: every part of them, and `c.`, what they wear. */ const BODY = /^(mo|ba|pi|di|c)\./;
export function hero(id: Hero): Body {
  /* n: what they look like; w: whose clothes fit */ const mats: THREE.MeshStandardMaterial[] = [], T = CLEAN, n = ["mo", "ba", "pi", "di"][id], w = T ? "c" : id & 1 ? "ba" : "mo", moss = T || !(id & 1), hip = T ? 0.52 : moss ? 0.44 : 0.52, top = T ? 0.33 : moss ? 0.36 : 0.34;
  const mk = (o: Parameters<typeof clay>[0]) => { const m = clay(o); mats.push(m); return m; }, skin = mk(SOFT), wet = mk(WET), hair = mk(HAIR), sheet = mk({ ...SOFT, side: THREE.DoubleSide }), leafy = mk({ ...HAIR, side: THREE.DoubleSide }), gold = mk({ roughness: 0.2, metalness: 0.55, rim: 0.4 });
  const S = (name: string, m = skin, shade = true) => { const o = new THREE.Mesh(sculpted(T && BODY.test(name) ? "heroes_c" : id > 1 && name.startsWith(n) ? "heroes2" : "heroes", name), m); o.castShadow = shade; return o; }, G = (x = 0, y = 0, z = 0, ...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.position.set(x, y, z); if (o.length) g.add(...o); return g; };
  const root = new THREE.Group(), lean = new THREE.Group(), torso = new THREE.Group(), tuft: THREE.Object3D[] = []; root.add(lean); lean.add(torso);
  torso.add(S(`${n}.body`, moss ? skin : mk({ ...SOFT, roughness: 0.24 })), S(`${n}.scarf`));
  if (moss) { torso.add(S(`${n}.hair`, hair)); (T ? HEAD[id].tufts : id ? [[-0.95, -0.03], [0.05, 0], [0.85, 0.05]] : [[-0.55, -0.02], [-0.1, 0.03], [0.4, 0.0]]).forEach(([a, z], i) => { const g = G(T ? HEAD[id].at[0] - a * 0.12 : -a * 0.2 - 0.03, T ? HEAD[id].at[1] : 0.47, z, S(`${n}.tuft${i}`, id && !T ? leafy : hair)); g.rotation.z = a; tuft.push(g); torso.add(g); }); }
  else { const g = G(0, 0.53, 0, S(`${n}.berry`, id > 1 ? leafy : mk({ ...HAIR, roughness: 0.14, rim: 0.12 }))); tuft.push(g); torso.add(g); for (const s of [-1, 1]) { const l = G(-0.03, 0.53, s * 0.06, S(`${n}.leaf`, hair)); l.rotation.set(s * 1.05, 0, 0.2); tuft.push(l); torso.add(l); } }
  { const t = moss ? G(...(T ? [-0.12, -0.02, 0.18] : [-0.2, -0.26, 0.45]) as [number, number, number], S(`${n}.tail`, sheet)) : G(-0.16, -0.105, 0.355, S(`${n}.tail`, sheet)); t.rotation.y = moss ? 0.35 : 0.3; tuft.push(t); torso.add(t); }
  // The face: big eyes with lids and brows, a smile that opens when they talk.
  const R = T ? 0.244 : moss ? 0.42 : 0.3, ey = T ? 0.256 : moss ? 0.115 : 0.245, eyes = new THREE.Group(), lids: THREE.Object3D[] = [], brows: THREE.Object3D[] = []; torso.add(eyes);
  const stick = (o: THREE.Object3D, a: number, y: number, r = R) => { const q = G(Math.cos(a) * r, y, Math.sin(a) * r, o); q.rotation.y = -a; return q; };
  for (const s of [-1, 1]) { const a = s * (T ? 0.42 : moss ? 0.36 : 0.46), lid = S(`${n}.lid`, skin, false), br = S(`${n}.brow`, skin, false); lid.scale.y = 0.001; br.rotation.x = s * 0.12; lids.push(lid); brows.push(br); eyes.add(stick(S(`${n}.eye`, wet, false), a, ey), stick(lid, a, ey), stick(br, a, ey + (T ? 0.142 : moss ? 0.235 : 0.215), R + 0.035)); }
  const my = T ? 0.052 : moss ? -0.105 : 0.055, far = T ? 0.276 : moss ? 0.472 : 0.352, smile = S(`${n}.smile`, skin, false), open = S(`${n}.open`, skin, false); torso.add(stick(smile, 0, my, far), stick(open, 0, my - 0.025, far - 0.006)); open.scale.y = 0.001;
  const legL = G(0, hip, 0.17, S(`${n}.leg`)), legR = G(0, hip, -0.17, S(`${n}.leg`)); lean.add(legL, legR);
  // Arms (Mikey, 27 Dec 2026: "like a regular able-bodied person … don't go inside of his body"): a shoulder on the outside of the body,
  // an upper arm, an elbow, a forearm and a gloved hand. The swing is put on last (order ZXY), so however high or far he reaches, the arm keeps its distance from his side.
  const arm = (s: number) => { const o = G(-0.02, T ? -0.075 : moss ? 0.07 : 0.12, s * (T ? 0.25 : moss ? 0.485 : 0.385), S(`${n}.arm`)), f = G(0, T ? -0.14 : -0.19, 0, S(`${n}.fore${s > 0 ? "L" : "R"}`)); o.rotation.order = "ZXY"; o.add(f); return [o, f] as const; }, [armL, foreL] = arm(1), [armR, foreR] = arm(-1); torso.add(armL, armR); torso.position.y = hip + top;
  // What they can carry and wear.
  const kite = G(0, moss ? 1.45 : 1.7, 0, S("kite", sheet)); lean.add(kite); const sling = G(-0.3, 0.05, -0.12, S("sling", sheet)), legs = G(0, 0, 0, S(`${w}.legs`)), coat = G(0, 0, 0, S(`${w}.coat`)), capY = T ? 0.5 : 0.46, hat = G(-0.04, capY, 0, S(`${w}.hat`)); hat.rotation.z = 0.12;
  const chilli = G(0, 0, 0, S(`${w}.jacket`), S(`${w}.gold`, gold), hat), wing = G(0, 0, 0, S(`${w}.wing.scarf`), S(`${w}.gold2`, wet)), blades = [-1, 1].map((q) => { const m = S("blade", sheet), o = G(-0.26, 0.16, q * 0.14, m); m.rotation.y = q * 0.7; o.rotation.x = q * 1.05; o.rotation.z = 0.5; wing.add(o); return o as THREE.Object3D; }); torso.add(sling, legs, coat, chilli, wing);
  const seed = new THREE.Group(); { const l: THREE.BufferGeometry[] = [paint(at(rod(0.02, 0.02, 0.6, 5), 0, 0.3, 0), "#d9ecb8")]; for (let i = 0; i < 16; i++) { const a = i * 2.4, b = 0.35 + (i % 4) * 0.28; l.push(paint(at(rod(0.008, 0.012, 0.5, 4), 0, 0.25, 0, 0, 0, b).rotateY(a).translate(0, 0.58, 0), "#f4faff"), paint(at(ball(0.07, 1, 1, 1, 7), -Math.sin(b) * 0.5, Math.cos(b) * 0.5, 0).rotateY(a).translate(0, 0.58, 0), "#ffffff")); } const m = new THREE.Mesh(merge(l), clay({ emissive: "#8fa6c0", emissiveIntensity: 0.35 })); seed.add(m); seed.position.y = moss ? 1.22 : 1.55; } root.add(seed);
  const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.98, 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: C(TINT[id][1]) }, t: { value: 0 } }, vertexShader: "varying vec3 n; varying vec3 v; uniform float t; void main(){ vec3 p = position * (1.0 + 0.035 * sin(t * 5.0 + position.y * 4.0) + 0.02 * sin(t * 7.3 + position.x * 5.0)); vec4 m = modelViewMatrix * vec4(p, 1.0); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }", fragmentShader: "varying vec3 n; varying vec3 v; uniform vec3 c; uniform float t; void main(){ float f = 1.0 - max(0.0, dot(n, v)); vec3 r = 0.5 + 0.5 * cos(6.283 * (f * 1.3 + n.y * 0.4 + t * 0.12) + vec3(0.0, 2.1, 4.2)); float s = smoothstep(0.93, 0.99, dot(n, normalize(vec3(-0.45, 0.62, 0.64)))); gl_FragColor = vec4(mix(c, mix(c, r, 0.45), f) + s, 0.10 + pow(f, 2.2) * 0.75 + s * 0.9); }" })); puff.position.y = 0.62; root.add(puff);
  return { root, lean, torso, legL, legR, armL, armR, foreL, foreR, tuft, face: { eyes, lids, brows, smile, open }, kite, sling, legs, coat, chilli, wing, blades, big: 0, bigV: 0, seed, mats, run: 0, sq: 1, sqV: 0, air: 0, up: 0, turn: 1, blink: 2, x: 0, y: 0, hip, top, flip: 0, low: 1, spin: 0, puff, talk: 0, swim: 0, tilt: 0, idle: 0 };
}

/* ── the garden's bugs ── */
export interface Bug { g: THREE.Group; body: THREE.Object3D; parts: THREE.Object3D[]; mats: THREE.Material[]; turn: number }
/** The same eye for every creature: white, a dark middle, a glint, and a brow that makes them cross. */
const F = (n: string) => sculpted("foes", n), EMBER = new Set(["dozer", "burr", "moth", "wasp", "toad", "spider", "cinder", "spud"]), SEA = new Set(["dozer", "chick", "moth", "wasp", "burr", "pill"]);
/** `fiery`: Ember Mountain has its own creatures. They move the same way, so only the shapes are different (tools/mb/art/ember.py). */
export function bugMesh(kind: string, fiery = false, gear = "", coast = false): Bug {
  const file = kind === "spud" && gear ? gear : kind === "goon" ? "castle" : fiery && EMBER.has(kind) ? "ember" : coast && SEA.has(kind) ? "sea" : "foes";
  const g = new THREE.Group(), body = new THREE.Group(), mats: THREE.Material[] = [], parts: THREE.Object3D[] = []; g.add(body);
  const mk = (o: Parameters<typeof clay>[0]) => { const m = clay(o); mats.push(m); return m; }, skin = mk(SOFT), wet = mk(WET), shiny = mk({ ...SOFT, roughness: 0.16, envMapIntensity: 1.1 });
  const S = (n: string, m: THREE.Material = skin, shade = true) => { const o = new THREE.Mesh(sculpted(file, `${kind}.${n}`), m); o.castShadow = shade; return o; }, hang = (o: THREE.Object3D, x = 0, y = 0, z = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.add(o); g.add(q); parts.push(q); return q; };
  const feet = (n: number, x0: number, dx: number, z: number, y: number) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) hang(S("foot"), x0 + i * dx, y, s * z); };
  const thin = (o: number, glow?: string) => { const m = mk({ ...SOFT, side: THREE.DoubleSide, transparent: true, opacity: o, ...(glow ? { emissive: glow, emissiveIntensity: 0.3 } : {}) }); return m; }, hot = (c: string, k: number) => mk({ ...SOFT, emissive: c, emissiveIntensity: k });
  if (kind === "dozer") { body.add(S("shell", shiny), S("body"), S("eyes", wet, false)); feet(3, -0.28, 0.25, 0.3, 0.22); for (const s of [-1, 1]) hang(S("feeler"), 0.46, 0.62, s * 0.1); }
  else if (kind === "drip") body.add(S("body", mk({ roughness: 0.06, rim: 0.7, envMapIntensity: 1.6 })), S("eyes", wet, false));
  else if (kind === "moth") { body.add(S("body"), S("eyes", wet, false)); for (const s of [-1, 1]) hang(S(s > 0 ? "wingL" : "wingR"), 0, 0.55, s * 0.12); }
  else if (kind === "toad") { body.add(S("body", shiny), S("eyes", wet, false)); hang(S("throat"), 0.4, 0.34, 0); }
  else if (kind === "pill") { const b = new THREE.Group(); b.position.y = 0.45; b.add(S("ball", shiny)); body.add(b); parts.push(b); const f = hang(S("body"), 0, 0.45, 0); f.add(S("eyes", wet, false)); }
  else if (kind === "fin") { body.add(S("body", shiny), S("eyes", wet, false)); hang(S("tail"), -0.46, 0.42, 0); }
  else if (kind === "jelly") { const b = new THREE.Group(); b.add(S("bell", thin(0.88, "#c04fd8")), S("body", skin, false), S("eyes", wet, false)); body.add(b); parts.push(b); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; hang(S("arm"), Math.cos(a) * 0.26, 0.46, Math.sin(a) * 0.26); } }
  else if (kind === "mole") { body.add(S("body"), S("eyes", wet, false), S("wet", wet, false)); hang(S("dirt")); }
  else if (kind === "wasp") { body.add(S("body", shiny), S("eyes", wet, false)); const m = thin(0.75); for (const s of [-1, 1]) hang(S(s > 0 ? "wingL" : "wingR", m, false), -0.02, 0.66, s * 0.1); }
  else if (kind === "chick") { body.add(S("shell", shiny), S("body"), S("eyes", wet, false)); feet(2, -0.2, 0.36, 0.25, 0.22); }
  else if (kind === "cinder") { const h = new THREE.Group(), c = new THREE.Group(); h.add(S("hot", hot("#ff5a10", 0.75))); c.add(S("cold", shiny)); body.add(h, c, S("body", skin, false), S("eyes", wet, false)); parts.push(h, c); feet(2, -0.16, 0.32, 0.22, 0.16); }
  else if (kind === "spud") { const b = new THREE.Group(); b.position.y = 0.72; b.add(S("body"), S("eyes", wet, false)); body.add(b); parts.push(b); }
  else if (kind === "spark") body.add(S("body", hot("#ff4a00", 0.1)), S("eyes", wet, false));
  else if (kind === "burr") body.add(S("body"), S("eyes", wet, false));
  else if (kind === "goon") { body.add(S("body"), S("eyes", wet, false)); for (const s of [-1, 1]) hang(S(s > 0 ? "wingL" : "wingR"), -0.02, 0.54, s * 0.36); feet(1, 0.02, 0, 0.16, 0.2); }
  else { kind = "spider"; body.add(S("body"), S("eyes", wet, false)); for (let i = 0; i < 8; i++) hang(S(`leg${i}`), ((i >> 1) - 1.5) * 0.1, 0.45, (i % 2 ? 1 : -1) * 0.28); const th = new THREE.Mesh(paint(at(rod(0.012, 0.012, 1, 4), 0, 0.5, 0), "#f4f0ff"), skin); hang(th, 0, 0.8, 0); }
  g.scale.setScalar(1.1); if (file === "ember" && kind === "moth") body.scale.setScalar(1.12); return { g, body, parts, mats, turn: 0 };
}

/** Wick the firefly: small, round and very bright. parts: wings, then the light. */
export function wick() { const g = new THREE.Group(), w: THREE.Object3D[] = []; g.add(new THREE.Mesh(F("wick.body"), clay(SOFT)), new THREE.Mesh(F("wick.eyes"), clay(WET))); const l = new THREE.Mesh(F("wick.light"), clay({ ...SOFT, emissive: "#ffc21a", emissiveIntensity: 1.4 })); g.add(l); const m = clay({ ...SOFT, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }); for (const s of [-1, 1]) { const o = new THREE.Group(); o.position.set(-0.04, 0.4, s * 0.07); const q = new THREE.Mesh(F("wick.wing"), m); q.rotation.set(s * 0.9, 0, 0.7, "ZYX"); o.add(q); g.add(o); w.push(o); } g.scale.setScalar(1.25); return { g, wings: w, light: l }; }
/** The brass lantern Pilfer keeps Wick in, with a tiny Wick inside. */
export function lantern() { const g = new THREE.Group(), m = new THREE.Mesh(F("lantern"), clay({ roughness: 0.2, metalness: 0.45, rim: 0.3 })); m.castShadow = true; const w = wick(); w.g.scale.setScalar(0.42); w.g.position.set(0, -0.54, 0); g.add(m, w.g); const gl = new THREE.Mesh(ball(0.24, 1, 1, 1, 14).translate(0, -0.33, 0), new THREE.MeshBasicMaterial({ color: "#ffd86a", transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(gl); return g; }

/* ── the bosses ── */
export interface Boss { g: THREE.Group; b: THREE.Group; parts: THREE.Object3D[]; kind: string }
export function bossMesh(kind = "beetle"): Boss {
  const g = new THREE.Group(), b = new THREE.Group(), parts: THREE.Object3D[] = []; g.add(b); if (!["carp", "hornet", "magpie", "teapot", "slush", "icing"].includes(kind)) kind = "beetle"; const file = kind === "slush" || kind === "icing" ? "bosses2" : "bosses";
  const skin = clay(SOFT), wet = clay(WET), shiny = clay({ ...SOFT, roughness: 0.15, envMapIntensity: 1.15 }), gold = clay({ roughness: 0.16, metalness: 0.5, rim: 0.3, envMapIntensity: 1.3 }), S = (n: string, m: THREE.Material = skin, shade = true) => { const o = new THREE.Mesh(sculpted(file, n.includes(".") ? n : `${kind}.${n}`), m); o.castShadow = shade; return o; };
  const hang = (o: THREE.Object3D, x: number, y: number, z: number, to: THREE.Group = b) => { const q = new THREE.Group(); q.position.set(x, y, z); q.add(o); to.add(q); parts.push(q); return q; }, both = (f: (s: 1 | -1) => void) => { f(-1); f(1); };
  if (kind === "carp") { /* Old Gulp: a huge golden pond carp with whiskers */ b.add(S("body", shiny), S("eyes", wet, false)); hang(S("tail"), -1.45, 1.05, 0); both((s) => { hang(S(s > 0 ? "finL" : "finR"), 0.25, 0.75, s * 0.85); hang(S("beard"), 1.5, 0.55, s * 0.3); }); }
  else if (kind === "hornet") { /* the Paper Queen */ b.add(S("body"), S("eyes", wet, false), S("gold"), S("gem", wet, false)); const m = clay({ ...SOFT, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }); both((s) => { for (const q of [0, 1]) hang(S(`${s > 0 ? "wingL" : "wingR"}${q}`, m, false), 0.35 - q * 0.4, 1.72, s * 0.3); }); }
  else if (kind === "magpie") { /* Lord Pilfer: a stout magpie in a waistcoat, with a lantern that is not his. parts: wing, wing, leg, leg, tail, lantern */ b.add(S("body"), S("eyes", wet, false), S("gold", gold)); both((s) => hang(S(s > 0 ? "wingL" : "wingR"), -0.05, 1.85, s * 0.82)); both((s) => hang(S("foot"), 0.02, 0.5, s * 0.36)); hang(S("tail"), -0.75, 1.05, 0); const o = lantern(); o.position.set(0.55, 1.1, 1.05); b.add(o); parts.push(o); }
  else if (kind === "teapot") { /* his flying machine: a brass teapot under a striped cloth, with Pilfer looking out of the top. parts: cloth, propeller, lid, bird, lantern */ b.add(S("brass", gold)); hang(S("cloth"), 0, 3.6, 0); hang(S("prop"), -1.95, 0.9, 0); hang(S("lid", gold), -0.72, 1.86, 0).rotation.z = 0.75; const o = hang(S("teapotbird.body"), 0.05, 1.68, 0); o.add(S("teapotbird.eyes", wet, false)); const ln = lantern(); ln.position.set(0.95, 0.15, 1.2); b.add(ln); parts.push(ln); }
  else if (kind === "slush") { /* King Slush. parts: arm, arm */ b.add(S("body"), S("eyes", wet, false), S("gold", gold), S("gem", wet, false)); both((s) => hang(S(s > 0 ? "armL" : "armR"), 0.1, 1.86, s * 0.74)); }
  else if (kind === "icing") { /* Sir Sprinkle. parts: foot, foot, shield, lance */ b.add(S("body"), S("eyes", wet, false), S("gem", wet, false)); both((s) => hang(S("foot"), 0.02, 0.48, s * 0.45, g)); hang(S("shield"), 0.75, 1.15, 0.95); hang(S("lance"), 0.35, 1.2, -0.95); }
  else { /* the beetle king */ b.add(S("shell", shiny), S("body"), S("eyes", wet, false), S("gold", gold), S("gem", wet, false)); for (let i = 0; i < 3; i++) both((s) => { hang(S("foot"), -0.75 + i * 0.65, 0.52, s * 0.82, g); }); }
  return { g, b, parts, kind };
}
/** Bend the elbows to suit whatever the shoulders are doing: bent for a run, loose at rest, nearly straight when he reaches up. */
export function elbows(h: Body, go: number, dt: number) { for (const [a, f] of [[h.armL, h.foreL], [h.armR, h.foreR]]) { const z = a.rotation.z, up = Math.max(0, Math.min(1, (Math.abs(z) - 1.4) / 1.2)), want = (0.22 + go * (1.05 + Math.max(-0.35, Math.min(0.35, -z * 0.35)))) * (1 - up) + 0.28 * up; f.rotation.z += (want - f.rotation.z) * (1 - Math.exp(-22 * dt)); } }
