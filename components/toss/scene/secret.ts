/**
 * WHAT HIDES A COLLECTIBLE, and how it opens (lib/toss/secrets.ts says which stands where). Each one is dressed as
 * something that belongs there: a rock, a bird box, a stopped clock, a robot pigeon. Hit it and it gives itself away,
 * and one of the eight Knowitball collectibles (prizes.ts) comes out and turns. All from one number: how long ago it was hit.
 */
import * as T from "three";
import { type Disguise, HIDE, type Secret } from "../../../lib/toss/secrets";
import type { SecretBox } from "../../../lib/toss/toys";
import type { ToyBody } from "../../../lib/toss/toybody";
import type { ToyOf } from "../../../lib/toss/types";
import { FILM, LIGHT, OUT } from "./glsl";
import { enamel, prize, TALL } from "./prizes";
import { dress, type Kit, part, type Pose, SHARED, shadowy, View } from "./toys";

/** Found before this kick: they stay open, and empty. */
export const OPEN = new Set<string>();
/** Where the collectible ends up, in the disguise's own space and in the world (for the camera). */
const outAt = (as: Disguise): [number, number, number] => { const H = HIDE[as]; return H.up ? [0, H.c[1] + H.h[1] + H.tall * 0.62, 0.04] : [0, 0.05, 0.16 + H.tall * 0.75]; };
export const prizeAt = (s: Pick<Secret, "at" | "yaw" | "as">) => { const a = (s.yaw * Math.PI) / 180, [x, y, z] = outAt(s.as); return { x: s.at[0] + Math.cos(a) * x + Math.sin(a) * z, y: s.at[1] + y, z: s.at[2] - Math.sin(a) * x + Math.cos(a) * z }; };

/** The light in the hole. */
const glow = (kit: Kit, name: string, c: [number, number, number]) => kit.own(name, () => new T.ShaderMaterial({ uniforms: { ...kit.u, uLit: { value: 0 } }, vertexShader: "varying vec3 vP; varying vec2 vQ; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vQ = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `${LIGHT}${FILM} uniform float uLit; varying vec3 vP; varying vec2 vQ; void main() { float d = length(vQ); vec3 col = mix(vec3(.012, .009, .007), vec3(${c.map((x) => x.toFixed(2)).join(", ")}) * (1.15 - .8 * d), uLit); float soft01 = 0., alpha = 1.; ${OUT} }` }));

const back = (x: number) => { const k = Math.min(1, Math.max(0, x)) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; }, ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }; const bounce = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k < 0.55 ? (k / 0.55) ** 2 : 1 - 0.16 * Math.sin(((k - 0.55) / 0.45) * Math.PI) * (1 - (k - 0.55) / 0.45); };
const mesh = (k: Kit, g: T.BufferGeometry, tint: [number, number, number]) => { const m = new T.Mesh(dress(g, tint), k.mat("plain")); m.userData.own = true; return m; };
const box = (k: Kit, w: number, h: number, d: number, tint: [number, number, number], x: number, y: number, z: number) => { const m = mesh(k, new T.BoxGeometry(w, h, d), tint); m.position.set(x, y, z); return m; };

type C3 = [number, number, number];
/** One disguise: what moves, `a` seconds after the hit (`now` = the world's clock, for things that fidget). `hole`: where the light comes from, its half sizes. */
interface Trick { move(a: number, now: number): void; hole: { at: C3; w: number; h: number; round?: boolean } }
const RED: C3 = [0.8, 0.06, 0.04], IRON: C3 = [0.23, 0.24, 0.26], CREAM: C3 = [0.78, 0.74, 0.64];
const TRICKS: Record<Disguise, (g: T.Group, k: Kit) => Trick> = {
  // a garden stone, a bit too light when you hit it: the top half is a lid
  rock: (g, k) => {
    const lump = (from: number, len: number, inside = false) => { const o = new T.SphereGeometry(1, 30, 14, 0, Math.PI * 2, from, len), p = o.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.10 * Math.sin(x * 5 + 1) * Math.cos(z * 4.2) + 0.05 * Math.sin(x * 11 + z * 9) + 0.05 * Math.cos(y * 9 + x * 3); p.setXYZ(i, x * n * 0.165, y * n * 0.105, z * n * 0.135); } o.computeVertexNormals(); return mesh(k, o, inside ? [0.1, 0.1, 0.1] : [0.36, 0.345, 0.31]); };
    const lid = new T.Group(), top = lump(0, Math.PI / 2), low = lump(Math.PI / 2, Math.PI / 2); low.position.y = 0.075; lid.position.set(0, 0.075, -0.13); top.position.z = 0.13; lid.add(top); g.add(low, lid);
    return { move: (a) => { lid.rotation.x = -1.95 * back((a - 0.12) / 0.34); }, hole: { at: [0, 0.08, 0], w: 0.12, h: 0.1, round: true } };
  },
  // a bird box on the fence: the whole front drops open
  birdbox: (g, k) => {
    const wood: C3 = [0.42, 0.28, 0.16], dark: C3 = [0.2, 0.13, 0.08]; g.add(box(k, 0.24, 0.02, 0.17, wood, 0, -0.16, 0.085), box(k, 0.02, 0.32, 0.17, wood, -0.11, 0, 0.085), box(k, 0.02, 0.32, 0.17, wood, 0.11, 0, 0.085));
    for (const s of [-1, 1]) { const r = box(k, 0.19, 0.018, 0.24, dark, s * 0.075, 0.205, 0.1); r.rotation.z = -s * 0.62; g.add(r); }
    const door = new T.Group(), ring = mesh(k, new T.TorusGeometry(0.036, 0.008, 8, 24), dark), eye = mesh(k, new T.CircleGeometry(0.034, 24), [0.012, 0.01, 0.008]), perch = mesh(k, new T.CylinderGeometry(0.007, 0.007, 0.07, 8).rotateX(Math.PI / 2), dark); door.position.set(0, -0.15, 0.165); door.add(box(k, 0.2, 0.32, 0.014, wood, 0, 0.16, 0)); ring.position.set(0, 0.21, 0.009); eye.position.set(0, 0.21, 0.0085); perch.position.set(0, 0.135, 0.04); door.add(ring, eye, perch); g.add(door);
    return { move: (a) => { door.rotation.x = 2.3 * bounce((a - 0.1) / 0.55); }, hole: { at: [0, 0, 0.02], w: 0.1, h: 0.15 } };
  },
  // the school clock, stopped at five to three: it was a cuckoo clock all along
  clock: (g, k) => {
    const door = new T.Group(), rim = mesh(k, new T.CylinderGeometry(0.26, 0.27, 0.05, 44).rotateX(Math.PI / 2), [0.13, 0.08, 0.05]); door.position.set(-0.26, 0, 0.03); rim.position.x = 0.26; door.add(rim);
    const face = mesh(k, new T.CircleGeometry(0.225, 44), CREAM); face.position.set(0.26, 0, 0.0262); door.add(face); for (let i = 0; i < 12; i++) { const w = (i / 12) * Math.PI * 2, m = box(k, i % 3 ? 0.009 : 0.016, i % 3 ? 0.028 : 0.044, 0.004, [0.02, 0.02, 0.02], 0.26 + Math.sin(w) * 0.19, Math.cos(w) * 0.19, 0.029); m.rotation.z = -w; door.add(m); }
    const hand = (len: number, w: number, z: number) => { const h = new T.Group(); h.position.set(0.26, 0, z); h.add(box(k, w, len, 0.004, [0.02, 0.02, 0.02], 0, len * 0.42, 0)); door.add(h); return h; }, hr = hand(0.12, 0.018, 0.032), mn = hand(0.175, 0.012, 0.036); g.add(door);
    return { move: (a) => { const s = ease(a / 0.5); mn.rotation.z = Math.PI / 6 - s * (Math.PI * 4 + Math.PI / 6); hr.rotation.z = -Math.PI * 0.486 - s * Math.PI * 0.35; door.rotation.y = -2.2 * back((a - 0.42) / 0.3); }, hole: { at: [0, 0, 0.012], w: 0.23, h: 0.23, round: true } };
  },
  // one pigeon does not go up with the rest: its key stops, its eye lights and it tips back like a pedal bin
  pigeon: (g, k) => {
    const bird = new T.Group(), key = new T.Group(); bird.position.z = -0.1; const real = new T.Group(); real.position.z = 0.1; if (k.has("pigeon.body")) real.add(part(k, "pigeon.body"), part(k, "pigeon.fold")); bird.add(real);
    const eye = mesh(k, new T.SphereGeometry(0.0125, 12, 8), RED), wire = box(k, 0.004, 0.075, 0.004, IRON, 0, 0.285, 0.17), tip = mesh(k, new T.SphereGeometry(0.0095, 10, 8), RED); eye.position.set(0.026, 0.215, 0.185); tip.position.set(0, 0.325, 0.17); const eye2 = eye.clone(); eye2.position.x = -0.026; real.add(eye, eye2, wire, tip); real.children.slice(-4).forEach((o) => { o.position.z -= 0.1; });
    for (const s of [-1, 1]) { const loop = mesh(k, new T.TorusGeometry(0.021, 0.0065, 8, 18), [0.55, 0.42, 0.16]); loop.position.x = s * 0.024; key.add(loop); } key.add(box(k, 0.008, 0.008, 0.05, [0.55, 0.42, 0.16], 0, 0, 0)); key.children[2].position.y = 0; key.rotation.order = "YXZ"; const stem = new T.Group(); stem.position.set(0, 0.19, -0.03); stem.rotation.x = -1.1; stem.add(key); real.add(stem); g.add(bird);
    return { move: (a, now) => { if (!a) { key.rotation.z = now * 1.6; const n = Math.floor(now * 0.8), f = Math.min(1, (now * 0.8 - n) * 9), st = (i: number) => Math.round(Math.sin(i * 12.9) * 2) * 0.2; real.rotation.y = st(n - 1) + (st(n) - st(n - 1)) * f; bird.rotation.x = 0; return; } real.rotation.y = Math.sin(a * 60) * 0.12 * Math.max(0, 1 - a / 0.3); key.rotation.z = 0; bird.rotation.x = -1.75 * back((a - 0.24) / 0.3); }, hole: { at: [0, 0.012, 0], w: 0.09, h: 0.09, round: true } };
  },
  // bricks that stand a finger's width proud of the wall: they slide in and away
  brick: (g, k) => {
    const all: T.Object3D[] = [], cl: C3[] = [[0.36, 0.23, 0.15], [0.31, 0.2, 0.13], [0.39, 0.26, 0.17], [0.34, 0.215, 0.14]]; [[-0.07, 0.09], [0.07, 0.09], [-0.07, 0], [0.07, 0], [-0.07, -0.09], [0.07, -0.09]].forEach(([x, y], i) => { const b = box(k, 0.132, 0.08, 0.05, cl[(i * 3) % 4], x, y, 0); all.push(b); g.add(b); });
    return { move: (a) => all.forEach((b, i) => { const s = i % 2 ? 1 : -1, d = a - 0.1 - i * 0.05; b.position.z = -0.03 * ease(a / 0.07) - 0.02 + 0.02 * (a ? 0 : 1) + (d > 0 ? 0.075 * ease(d / 0.12) : 0); b.position.x = s * (0.07 + 0.17 * back((d - 0.12) / 0.28)); }), hole: { at: [0, 0, 0.006], w: 0.14, h: 0.13 } };
  },
  // the burglar alarm on the wall, like the one on every house: its light goes, and the front falls off its hinge
  alarm: (g, k) => {
    const door = new T.Group(), lens = mesh(k, new T.CylinderGeometry(0.038, 0.045, 0.045, 24), [0.03, 0.12, 0.62]); g.add(box(k, 0.38, 0.28, 0.05, [0.5, 0.42, 0.1], 0, 0, 0.025)); lens.position.set(0, 0.165, 0.055); g.add(lens);
    const blink = new T.Mesh(new T.SphereGeometry(0.06, 16, 10), glow(k, "secret-blue", [0.35, 0.9, 6])); blink.userData.own = true; blink.position.copy(lens.position); g.add(blink); door.position.set(0, -0.14, 0.058); door.add(box(k, 0.38, 0.28, 0.05, [0.86, 0.66, 0.1], 0, 0.14, 0.02)); for (let i = -2; i <= 2; i++) door.add(box(k, 0.13, 0.008, 0.004, [0.1, 0.08, 0.03], 0, 0.075 + i * 0.018, 0.047)); door.add(box(k, 0.2, 0.05, 0.004, [0.1, 0.08, 0.03], 0, 0.2, 0.047)); g.add(door);
    return { move: (a) => { blink.visible = a > 0 && a < 3 && a % 0.3 < 0.16; (blink.material as T.ShaderMaterial).uniforms.uLit.value = 1; door.rotation.x = 2.5 * bounce((a - 0.3) / 0.6); }, hole: { at: [0, 0, 0.052], w: 0.17, h: 0.12 } };
  },
  // a vent in the wall of the hut: the slats turn, then it swings
  vent: (g, k) => {
    const door = new T.Group(), slats: T.Object3D[] = []; g.add(box(k, 0.62, 0.5, 0.012, [0.012, 0.012, 0.012], 0, 0, 0.004)); door.position.set(0.3, 0, 0.03); for (const [w, h, x, y] of [[0.62, 0.035, -0.3, 0.235], [0.62, 0.035, -0.3, -0.235], [0.035, 0.5, 0, 0], [0.035, 0.5, -0.6, 0]]) door.add(box(k, w, h, 0.035, IRON, x, y, 0)); for (let i = 0; i < 8; i++) { const s = box(k, 0.56, 0.056, 0.007, [0.3, 0.31, 0.33], -0.3, -0.19 + i * 0.054, 0); slats.push(s); door.add(s); } g.add(door);
    return { move: (a) => { slats.forEach((s, i) => { s.rotation.x = -0.75 + 2.3 * ease((a - i * 0.03) / 0.2); }); door.rotation.y = 2.1 * back((a - 0.4) / 0.32); }, hole: { at: [0, 0, 0.012], w: 0.28, h: 0.22 } };
  },
  // somebody's boots, left on the touchline to dry: one of them is not a boot
  boots: (g, k) => {
    const black: C3 = [0.035, 0.035, 0.04], add = (geo: T.BufferGeometry, c: C3, x: number, y: number, z: number, to: T.Object3D) => { const m = mesh(k, geo, c); m.position.set(x, y, z); to.add(m); return m; }, boot = (o: T.Group, top: T.Object3D, trim: C3) => {
      add(new T.CapsuleGeometry(0.066, 0.19, 8, 20).rotateX(Math.PI / 2).scale(1, 0.28, 1), [0.7, 0.68, 0.62], 0, 0.04, 0.02, o); for (const [x, z] of [[-0.035, 0.11], [0.035, 0.11], [-0.04, 0.03], [0.04, 0.03], [-0.03, -0.09], [0.03, -0.09]]) add(new T.CylinderGeometry(0.011, 0.008, 0.03, 10), trim, x, 0.014, z, o);
      add(new T.SphereGeometry(0.066, 22, 14).scale(1, 0.95, 1.65), black, 0, 0.082, 0.055, top); add(new T.SphereGeometry(0.066, 20, 14).scale(0.95, 1.1, 1.05), black, 0, 0.095, -0.075, top); add(new T.CylinderGeometry(0.056, 0.064, 0.16, 22), black, 0, 0.19, -0.07, top); add(new T.TorusGeometry(0.056, 0.012, 10, 26).rotateX(Math.PI / 2), trim, 0, 0.272, -0.07, top); add(new T.BoxGeometry(0.06, 0.12, 0.012), trim, 0, 0.27, -0.012, top).rotation.x = 0.45;
      for (let i = 0; i < 4; i++) add(new T.CapsuleGeometry(0.0055, 0.06, 4, 8).rotateZ(Math.PI / 2), [0.85, 0.83, 0.76], 0, 0.135 + i * 0.028, 0.045 - i * 0.02, top); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(new T.BoxGeometry(0.004, 0.055, 0.016), trim, s * 0.0655, 0.1, 0.07 - i * 0.032, top).rotation.x = 0.5; };
    const a_ = new T.Group(), b_ = new T.Group(), lid = new T.Group(), up = new T.Group(); boot(a_, a_, [0.75, 0.42, 0.04]); a_.position.set(-0.1, 0, 0.03); a_.rotation.set(0, 0.35, 0); up.position.set(0, -0.055, 0.17); lid.position.set(0, 0.055, -0.17); lid.add(up); boot(b_, up, [0.75, 0.42, 0.04]); b_.add(lid); b_.position.set(0.1, 0, 0); g.add(a_, b_); g.scale.setScalar(1.18);
    return { move: (a) => { b_.rotation.z = Math.sin(a * 46) * 0.09 * (a ? Math.max(0, 1 - a / 0.34) : 0); lid.rotation.x = -1.9 * back((a - 0.24) / 0.32); }, hole: { at: [0.118, 0.07, 0], w: 0.06, h: 0.12, round: true } };
  },
  // one of the sprinklers in the grass has come up early: it spins, and its cap flips over
  sprinkler: (g, k) => {
    const dark: C3 = [0.03, 0.034, 0.03], add = (geo: T.BufferGeometry, c: C3, x: number, y: number, z: number, to: T.Object3D = g) => { const m = mesh(k, geo, c); m.position.set(x, y, z); to.add(m); return m; }; add(new T.CylinderGeometry(0.17, 0.175, 0.03, 36), dark, 0, 0.012, 0); add(new T.TorusGeometry(0.155, 0.012, 8, 36).rotateX(Math.PI / 2), [0.1, 0.24, 0.06], 0, 0.03, 0); add(new T.CylinderGeometry(0.085, 0.1, 0.13, 30), dark, 0, 0.09, 0);
    const turn = new T.Group(), cap = new T.Group(); turn.position.y = 0.155; cap.position.z = -0.1; add(new T.CylinderGeometry(0.108, 0.1, 0.07, 32), dark, 0, 0.035, 0.1, cap); add(new T.CylinderGeometry(0.105, 0.108, 0.008, 32), [0.1, 0.26, 0.06], 0, 0.074, 0.1, cap); add(new T.CylinderGeometry(0.022, 0.03, 0.07, 14).rotateX(Math.PI / 2 - 0.35), [0.72, 0.43, 0.05], 0, 0.04, 0.215, cap); turn.add(cap); g.add(turn);
    return { move: (a, now) => { turn.rotation.y = a ? turn.rotation.y : Math.sin(now * 0.55) * 1.1; if (a) turn.rotation.y = 9 * ease(a / 0.4); cap.rotation.x = -2.0 * back((a - 0.38) / 0.3); }, hole: { at: [0, 0.158, 0], w: 0.085, h: 0.085, round: true } };
  },
  // a garden gnome, eight floors up: his hat is a lid
  gnome: (g, k) => {
    const skin: C3 = [0.72, 0.42, 0.3], hat = new T.Group(), add = (geo: T.BufferGeometry, c: C3, x: number, y: number, z: number, to: T.Object3D = g) => { const m = mesh(k, geo, c); m.position.set(x, y, z); to.add(m); return m; };
    add(new T.CylinderGeometry(0.085, 0.115, 0.2, 24), [0.06, 0.16, 0.34], 0, 0.13, 0); for (const s of [-1, 1]) { add(new T.SphereGeometry(0.045, 14, 10).scale(1, 0.6, 1.5), [0.07, 0.05, 0.04], s * 0.05, 0.025, 0.035); add(new T.CapsuleGeometry(0.026, 0.1, 4, 10), [0.06, 0.16, 0.34], s * 0.105, 0.155, 0.03).rotation.set(-0.5, 0, s * 0.25); } add(new T.TorusGeometry(0.1, 0.01, 8, 28).rotateX(Math.PI / 2), [0.05, 0.03, 0.02], 0, 0.13, 0);
    add(new T.SphereGeometry(0.075, 20, 14), skin, 0, 0.265, 0); add(new T.SphereGeometry(0.02, 12, 8), [0.75, 0.32, 0.24], 0, 0.262, 0.08); add(new T.ConeGeometry(0.075, 0.16, 20).rotateX(Math.PI).scale(1, 1, 0.55), [0.8, 0.78, 0.72], 0, 0.185, 0.055); for (const s of [-1, 1]) add(new T.SphereGeometry(0.008, 8, 6), [0.01, 0.01, 0.01], s * 0.028, 0.284, 0.068);
    hat.position.set(0, 0.3, -0.08); add(new T.ConeGeometry(0.085, 0.22, 24), [0.62, 0.05, 0.035], 0, 0.105, 0.08, hat); g.add(hat); return { move: (a) => { g.rotation.z = Math.sin(a * 40) * 0.05 * (a ? Math.max(0, 1 - a / 0.35) : 0); hat.rotation.x = -2.1 * back((a - 0.2) / 0.34); }, hole: { at: [0, 0.312, 0], w: 0.06, h: 0.06, round: true } };
  },
  // a beaver sitting up on his log by the lake, a stick in his hands: his head tips back
  beaver: (g, k) => {
    const fur: C3 = [0.25, 0.125, 0.055], pale: C3 = [0.42, 0.25, 0.125], dark: C3 = [0.035, 0.026, 0.022], head = new T.Group(), add = (geo: T.BufferGeometry, c: C3, x: number, y: number, z: number, to: T.Object3D = g) => { const m = mesh(k, geo, c); m.position.set(x, y, z); to.add(m); return m; };
    add(new T.CylinderGeometry(0.17, 0.19, 1.25, 18).rotateZ(Math.PI / 2), [0.20, 0.13, 0.08], 0.1, -0.02, 0).rotation.y = 0.25; for (const s of [-1, 1]) add(new T.CircleGeometry(0.168, 18).rotateY((s * Math.PI) / 2), [0.52, 0.36, 0.2], 0.1 + s * 0.607, -0.02, -s * 0.155).rotation.y = 0.25; add(new T.CylinderGeometry(0.035, 0.05, 0.3, 8), [0.2, 0.13, 0.08], 0.5, 0.2, -0.1).rotation.z = -0.5;
    const body = new T.LatheGeometry([[0, 0.1], [0.2, 0.12], [0.255, 0.24], [0.245, 0.4], [0.19, 0.56], [0.15, 0.62]].map(([x, y]) => new T.Vector2(x, y)), 28); add(body, fur, 0, 0, 0); add(new T.SphereGeometry(0.19, 22, 16).scale(0.9, 1.25, 0.5), pale, 0, 0.35, 0.155);
    for (const s of [-1, 1]) { add(new T.SphereGeometry(0.085, 14, 10).scale(1, 0.5, 1.7), dark, s * 0.13, 0.15, 0.2); add(new T.CapsuleGeometry(0.05, 0.16, 5, 12), fur, s * 0.19, 0.44, 0.13).rotation.set(-1.05, 0, -s * 0.5); add(new T.SphereGeometry(0.042, 12, 8), dark, s * 0.11, 0.42, 0.245); add(new T.SphereGeometry(0.045, 12, 8).scale(1, 1, 0.5), fur, s * 0.115, 0.215, -0.02, head); add(new T.SphereGeometry(0.018, 10, 8), [0.008, 0.007, 0.006], s * 0.082, 0.14, 0.135, head); add(new T.SphereGeometry(0.06, 14, 10).scale(1.05, 0.8, 0.9), pale, s * 0.042, 0.065, 0.165, head); add(new T.BoxGeometry(0.024, 0.05, 0.012), [0.75, 0.62, 0.36], s * 0.0135, 0.005, 0.205, head); }
    add(new T.CylinderGeometry(0.018, 0.022, 0.46, 8).rotateZ(Math.PI / 2), [0.46, 0.33, 0.19], 0, 0.425, 0.28).rotation.z = 0.12; add(new T.SphereGeometry(0.17, 24, 16).scale(1, 0.88, 1.02), fur, 0, 0.12, 0.02, head); add(new T.SphereGeometry(0.032, 12, 8).scale(1.3, 0.8, 0.8), dark, 0, 0.11, 0.212, head); add(new T.SphereGeometry(0.17, 18, 10).scale(0.85, 0.16, 1.7), [0.06, 0.045, 0.04], 0.02, 0.13, -0.42); head.position.set(0, 0.62, -0.1); for (const c of head.children) c.position.z += 0.1; g.add(head);
    return { move: (a, now) => { head.rotation.set(a ? -2.0 * back((a - 0.12) / 0.34) : 0.05 * Math.max(0, Math.sin(now * 0.7)) * Math.sin(now * 9), a ? 0 : 0.35 * Math.sin(now * 0.37) * Math.max(0, Math.sin(now * 0.21)), 0); }, hole: { at: [0, 0.635, 0], w: 0.14, h: 0.14, round: true } };
  },
  // an eagle's nest on the ledge: three eggs in it, and the big one is a lid
  nest: (g, k) => {
    let s = 5; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; const tint: C3[] = [[0.24, 0.17, 0.11], [0.34, 0.26, 0.17], [0.16, 0.115, 0.08]], sets: T.Matrix4[][] = [[], [], []], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    for (let i = 0; i < 210; i++) { const a = r() * 6.283, h = r(), R = 0.52 + 0.34 * h + (r() - 0.5) * 0.16, L = 0.5 + 0.75 * r(); e.set((r() - 0.5) * 0.5, -a + (r() - 0.5) * 0.7, (r() - 0.5) * 0.42, "YXZ"); sets[i % 3].push(m.clone().compose(new T.Vector3(Math.cos(a) * R, 0.05 + h * 0.6, Math.sin(a) * R), q.setFromEuler(e), new T.Vector3(0.7 + 0.8 * r(), L, 0.7 + 0.8 * r()))); }
    sets.forEach((all, j) => { const one = new T.CylinderGeometry(0.014, 0.022, 1, 5).rotateX(Math.PI / 2), n = one.getAttribute("position").count, pos = new Float32Array(all.length * n * 3), nor = new Float32Array(all.length * n * 3), I: number[] = [], v = new T.Vector3(), w = new T.Vector3(); all.forEach((x, i) => { const sc = new T.Vector3().setFromMatrixScale(x), M = new T.Matrix4().extractRotation(x), t = new T.Vector3().setFromMatrixPosition(x); for (let c = 0; c < n; c++) { v.fromBufferAttribute(one.getAttribute("position"), c).multiply(new T.Vector3(sc.x, sc.z, sc.y)).applyMatrix4(M).add(t); w.fromBufferAttribute(one.getAttribute("normal"), c).applyMatrix4(M); pos.set([v.x, v.y, v.z], (i * n + c) * 3); nor.set([w.x, w.y, w.z], (i * n + c) * 3); } for (const c of Array.from(one.getIndex()!.array)) I.push(c + i * n); }); const b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(pos, 3)); b.setAttribute("normal", new T.BufferAttribute(nor, 3)); b.setAttribute("uv", new T.BufferAttribute(new Float32Array(all.length * n * 2), 2)); b.setIndex(I); g.add(mesh(k, b, tint[j])); });
    const bed = mesh(k, new T.SphereGeometry(0.68, 26, 10, 0, 6.2832, 1.5708, 1.5708).scale(1, 0.55, 1), [0.13, 0.095, 0.06]); bed.position.y = 0.42; const moss = mesh(k, new T.CircleGeometry(0.66, 28).rotateX(-Math.PI / 2), [0.3, 0.25, 0.14]); moss.position.y = 0.4; g.add(bed, moss);
    const egg = (x: number, z: number, R: number, c: C3, to: T.Object3D = g) => { const o = new T.SphereGeometry(R, 24, 18), p = o.getAttribute("position"); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / R; p.setXYZ(i, p.getX(i) * (1 - 0.16 * y), p.getY(i) * 1.28, p.getZ(i) * (1 - 0.16 * y)); } o.computeVertexNormals(); const h = mesh(k, o, c); h.position.set(x, R * 0.95, z); to.add(h); return h; };
    const nestle = new T.Group(); nestle.position.y = 0.4; g.add(nestle); egg(0.34, 0.16, 0.15, [0.66, 0.6, 0.48], nestle).rotation.z = -0.4; egg(-0.33, 0.2, 0.15, [0.7, 0.63, 0.5], nestle).rotation.z = 0.35; const lid = new T.Group(); lid.position.set(0, 0.4, -0.24); egg(0, 0.24, 0.235, [0.74, 0.66, 0.5], lid); g.add(lid);
    return { move: (a, now) => { lid.rotation.x = a ? -1.7 * back((a - 0.14) / 0.36) : 0; lid.rotation.z = a ? 0 : 0.03 * Math.max(0, Math.sin(now * 0.9)) * Math.sin(now * 17); }, hole: { at: [0, 0.415, 0], w: 0.2, h: 0.2, round: true } };
  },
};
class SecretView extends View {
  private body = new T.Group(); private trick: Trick; private hole: T.Mesh; private prize = new T.Group(); private clock: T.IUniform;
  constructor(kit: Kit, private t: ToyOf<"secret">) {
    super(t.id); const g = this.group, H = HIDE[t.as]; this.clock = kit.u.uTime; g.position.set(...t.at); g.rotation.y = (t.yaw * Math.PI) / 180; this.trick = TRICKS[t.as](this.body, kit); g.add(shadowy(this.body)); const o = this.trick.hole;
    this.hole = new T.Mesh(o.round ? new T.CircleGeometry(1, 32) : new T.PlaneGeometry(2, 2), glow(kit, "secret-glow", [2.6, 1.35, 0.32])); this.hole.scale.set(o.w, o.h, 1); this.hole.position.set(...o.at); if (H.up) this.hole.rotation.x = -Math.PI / 2; this.hole.userData.own = true; g.add(this.hole);
    const m = enamel(kit), own = prize(t.shape, m); own.position.y = -TALL[t.shape] / 2; if (t.shape === "stadium") own.rotation.x = 0.62; /* looked at from above, so you can see the pitch */ this.prize.add(own); g.add(this.prize);
    this.size = [[t.at[0], t.at[1] + H.c[1], t.at[2], Math.hypot(...H.h) + 0.12]]; if (H.up) this.stand = [t.at[0], t.at[2], H.h[0]];
  }
  read(b: ToyBody) { return [(b as SecretBox).age]; }
  show(p: Pose) {
    const was = OPEN.has(this.id), a = was ? 99 : p[0], H = HIDE[this.t.as], o = this.trick.hole; this.trick.move(a, this.clock.value as number); this.hole.visible = a > 0.05;
    (this.hole.material as T.ShaderMaterial).uniforms.uLit.value = was ? 0 : ease((a - 0.12) / 0.2) * (1 - 0.6 * ease((a - 1.4) / 0.8)); const from = 0.4, k = was ? 0 : ease((a - from) / 0.55); this.prize.visible = k > 0; if (k <= 0) return;
    const to = outAt(this.t.as), s = (H.tall / TALL[this.t.shape]) * (0.2 + 0.8 * back((a - from) / 0.6)); this.prize.scale.setScalar(s); this.prize.position.set(o.at[0] + (to[0] - o.at[0]) * k, o.at[1] + (to[1] - o.at[1]) * k + 0.015 * Math.sin(a * 2.6) * k, o.at[2] + (to[2] - o.at[2]) * k); this.prize.rotation.y = (1 - ease((a - from) / 1.1)) * -7 + a * 0.9 - 1.8;
  }
}
SHARED.secret = (k: Kit, t: ToyOf<"secret">) => new SecretView(k, t);
