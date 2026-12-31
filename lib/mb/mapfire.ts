/**
 * lib/mb/mapfire.ts — what stands beside each stop of Ember Mountain on the world map (Mikey, 28 Dec 2026: "low effort,
 * unclear what the theme is … maps and levels should match"). Every one shows what its level is about, and is built of the
 * same black rock, crystals and burning trees as the levels are (tools/mb/art/ember.py).
 */
import * as THREE from "three";
import { C, outline, paint, rnd } from "./clay";
import { MAPS } from "./map";
import { done, flag, flames, hut, lantern, part, steam, teapot, type Landmark, type Mats } from "./mapart";
import { CROP } from "./mapplants";
import { cut, Heap, leaf, set, stem, taper, turned, type V } from "./shape";
import { sculpted } from "./sculpt";

const PI = Math.PI, WOOD = ["#5d3630", "#b5785a"] as [string, string], BRASS = ["#a8691c", "#ffd766"] as [string, string], SILVER = ["#7f95ba", "#f4f9ff"] as [string, string];
/** One of the mountain's own sculpted shapes. */
const bit = (g: THREE.Object3D, m: Mats, name: string, p: V, s: number | V = 1, ry = 0, line = 0.028) => { const o = new THREE.Mesh(sculpted("ember", name), name.startsWith("tree") || name === "flower" ? m.leaf : m.paint); o.position.set(...p); o.rotation.y = ry; if (typeof s === "number") o.scale.setScalar(s); else o.scale.set(...s); o.castShadow = o.receiveShadow = true; if (line) outline(o, line); g.add(o); return o; };
const stone = (h: Heap, p: V, s: number, i = 0) => h.add("paint", set(CROP.coal(), p, [i * 1.3, i * 2.1, i * 0.7], s));
/** A pool of lava that slowly swells, with bubbles that rise and pop. */
function pool(g: THREE.Group, m: Mats, r: number, at: V = [0, 0.05, 0], squash = 0.7) {
  const o = new THREE.Mesh(paint(new THREE.CircleGeometry(r, 40).rotateX(-PI / 2), (x, _y, z) => { const d = Math.hypot(x, z) / r, w = Math.sin(x * 3.1 + Math.sin(z * 2.7) * 1.4) * Math.sin(z * 3.7 + 1); return d > 0.93 ? C("#7a1410") : w > 0.45 ? C("#ffe27a") : w > 0.05 ? C("#ffa02a") : C("#ff5a1a"); }), m.glow); o.position.set(...at); o.scale.z = squash; g.add(o);
  const bubs = Array.from({ length: 4 }, (_, i) => { const b = new THREE.Mesh(paint(new THREE.SphereGeometry(0.24, 12, 8), (_x, y) => (y > 0.08 ? C("#fff0a0") : C("#ff8a2a"))), m.glow); b.position.set(at[0] + Math.sin(i * 2.4) * r * 0.5, at[1], at[2] + Math.cos(i * 2.4) * r * 0.5 * squash); g.add(b); return b; });
  return (t: number) => bubs.forEach((b, i) => { const u = (t * 0.45 + i * 0.27) % 1; b.scale.setScalar(u < 0.9 ? 0.2 + u : Math.max(0.01, (1 - u) * 8)); b.position.y = at[1] - 0.12 + u * 0.18; });
}
/** An arch of piled black rock, with something behind it. */
function arch(h: Heap, W: number, H: number, s = 1.9, z = 0) { for (let i = 0; i <= 12; i++) { const a = PI * (i / 12), k = 0.86 + rnd(i * 3 + W) * 0.4; stone(h, [-Math.cos(a) * W, Math.sin(a) * H + 0.1, z + (rnd(i * 5) - 0.5) * 0.2], s * k, i + W); } for (const x of [-1, 1]) for (let i = 0; i < 3; i++) stone(h, [x * (W + 0.35 + rnd(i) * 0.4), 0.15, z + 0.3 - i * 0.4], s * 0.7, i * x + 9); }

function home(m: Mats): Landmark { // the tunnel back to the garden: you can see the green at the other end
  const h = new Heap(); arch(h, 1.45, 2.5, 2.2); h.add("glow", set(cut([[-1.35, 0], [-1.25, 1.4], [-0.7, 2.2], [0, 2.4], [0.7, 2.2], [1.25, 1.4], [1.35, 0]], 0.02, 0, false), [0, 0, -0.3]), ["#2a1a44", "#120a24"]); h.add("glow", set(new THREE.CircleGeometry(0.62, 26), [0, 0.95, -0.26]), "#8ade68"); h.add("glow", set(new THREE.CircleGeometry(0.62, 26, 0, PI), [0, 0.95, -0.25]), "#a8e4ff"); h.add("glow", set(new THREE.CircleGeometry(0.15, 16), [0.2, 1.22, -0.24]), "#fff6c0");
  for (const [x, y, l] of [[-1.0, 2.35, 1.3], [0.55, 2.7, 1.0], [1.15, 2.1, 1.5]]) { h.add("leaf", stem([[x, y, 0.5], [x + 0.08, y - l * 0.5, 0.62], [x - 0.04, y - l, 0.56]], taper(0.05, 0.02), 10, 6), ["#1f7a52", "#7fce5e"]); for (let k = 0; k < 5; k++) h.add("leaf", set(leaf(0.16, 0.34, { n: 4, m: 2, cup: 0.3, curl: 0.4 }), [x + 0.04, y - l * (0.15 + k * 0.18), 0.62], [1.2, k * 2.4, 0]), ["#1f7a52", "#a4e06a"]); }
  return { g: done(h, m) };
}
function shore(m: Mats): Landmark { // 1 Cinder Shore: black beach, a burnt rowing boat, a pool of lava
  const g = new THREE.Group(), h = new Heap(), run = pool(g, m, 1.9, [0.3, 0.06, 0.5]); for (let i = 0; i < 17; i++) { const a = (i / 17) * PI * 2; stone(h, [0.3 + Math.sin(a) * 2.0, 0.05, 0.5 + Math.cos(a) * 1.42], 0.75 + rnd(i) * 0.6, i); }
  h.add("wood", set(turned([[0, -1.5], [0.3, -1.25], [0.55, -0.6], [0.6, 0], [0.55, 0.6], [0.3, 1.25], [0, 1.5]], 18), [-0.9, 0.35, -0.85], [PI / 2, 0.35, 1.2], [1, 1, 0.75]), WOOD); h.add("wood", stem([[-0.2, 0.2, -1.3], [0.05, 1.8, -1.35], [-0.1, 3.3, -1.3]], taper(0.09, 0.05), 8, 7), WOOD); h.add("cloth", set(cut([[0, 0], [1.25, 0.35], [0.95, 0.8], [1.15, 1.15], [0, 1.5]], 0.04, 0.01, false), [-0.05, 1.7, -1.3], [0, -0.2, 0]), ["#a8283a", "#ff8a5a"]);
  done(h, m, g); bit(g, m, "basalt", [-2.0, 0, -1.2], 1.5, 0.4); bit(g, m, "basalt", [2.1, 0, -1.0], [0.9, 0.8, 0.9], 2); return { g, tick: run };
}
function geysers(m: Mats): Landmark { // 2 Geyser Field: three spouts that go off in turn
  const g = new THREE.Group(), at: V[] = [[-1.5, 0, 0.3], [0.3, 0, -0.9], [1.6, 0, 0.5]], jets = at.map((p, i) => { bit(g, m, "vent", p, 1.5 + (i === 1 ? 0.5 : 0), i * 2); const j = new THREE.Group(), n = 9; for (let k = 0; k < n; k++) j.add(new THREE.Mesh(paint(new THREE.SphereGeometry(0.3, 12, 9), k % 3 ? "#fff6ee" : "#ffd9b8"), m.paint)); j.position.set(p[0], 1.0 + (i === 1 ? 0.35 : 0), p[2]); g.add(j); return j; });
  return { g, tick: (t) => jets.forEach((j, i) => { const c = (t * 0.42 + i / 3) % 1, up = c < 0.5 ? Math.sin((c / 0.5) * PI) : 0; j.visible = up > 0.02; j.children.forEach((q, k) => { const u = (k / 9 + t * 1.6) % 1; q.position.set(Math.sin(k * 2.4 + t * 3) * (0.08 + u * u * 0.6), u * 3.4 * up, Math.cos(k * 2.4) * (0.08 + u * u * 0.5)); q.scale.setScalar((0.5 + u * 1.3) * Math.min(1, up * 2) * (u > 0.85 ? (1 - u) / 0.15 : 1)); }); }) };
}
function boulders(m: Mats): Landmark { // 3 Boulder Run: the stone spout that throws them
  const g = new THREE.Group(), s = bit(g, m, "cart", [-1.3, 0, 0], 1.05), balls = [0, 1].map(() => bit(g, m, "spud.body", [0, 0, 0], 0.8)), R = 0.55; void s;
  return { g, tick: (t) => balls.forEach((b, i) => { const u = (t * 0.42 + i * 0.5) % 1, x = 0.1 + u * 3.4, drop = 2.3 + 1.2 * u * 3 - 7.5 * u * u * 1.6, land = 0.43; b.position.set(x - 0.2, u < land ? Math.max(R, drop) : R + Math.abs(Math.sin((u - land) * 13)) * 0.6 * (1 - u), 0.15 + u * 0.7); b.rotation.z = -u * 9; b.scale.setScalar(0.8 * Math.min(1, u * 12) * (u > 0.93 ? Math.max(0.01, (1 - u) / 0.07) : 1)); }) };
}
function gorge(m: Mats): Landmark { // 4 Firewind Gorge: two cliffs, and fire blown between them
  const g = new THREE.Group(); for (const s of [-1, 1]) { bit(g, m, "basalt", [s * 1.75, 0, -0.3], [1.7, 3.3, 1.7], s, 0.02); bit(g, m, "basalt", [s * 2.35, 0, 0.75], [1.1, 1.5, 1.1], s * 2, 0.024); } const h = new Heap(); for (const [x, y, z] of [[-1.9, 4.1, -0.5], [1.75, 4.1, -0.5]]) flag(h, [x, y, z], 1.7, ["#c2283e", "#ff9a5a"], 1); done(h, m, g); const f = flames(g, m, [[-0.5, 0, -0.1, 0.55], [0.35, 0, 0.1, 0.7]]);
  const w = Array.from({ length: 7 }, (_, i) => { const o = new THREE.Mesh(paint(set(leaf(0.16, 1.1, { n: 5, m: 1, cup: 0.2, curl: 0.5, tip: 0.5 }), [0, 0, 0], [0, 0, 0]), i % 2 ? "#ffd24a" : "#ff7a2a"), m.glow); g.add(o); return o; });
  return { g, tick: (t) => { f(t); w.forEach((o, i) => { const u = (t * (0.5 + rnd(i) * 0.25) + rnd(i * 3)) % 1; o.position.set(Math.sin(i * 2.1 + u * 5) * 0.75, 0.4 + u * 4.6, 0.2 + Math.cos(i * 1.7 + u * 5) * 0.35); o.rotation.set(-1.2, 0, Math.sin(u * 5 + i) * 0.5); o.scale.setScalar(Math.sin(u * PI)); }); } };
}
function shaft(m: Mats): Landmark { // 5 The Crystal Shaft: a deep lit hole ringed with crystals, and a lift
  const g = new THREE.Group(), h = new Heap(); h.add("glow", set(new THREE.CircleGeometry(1.35, 32), [0, 0.12, 0.35], [-PI / 2, 0, 0]), "#3a1a6a"); h.add("glow", set(new THREE.CircleGeometry(0.85, 32), [0, 0.14, 0.4], [-PI / 2, 0, 0]), "#a85ae0"); h.add("glow", set(new THREE.CircleGeometry(0.4, 32), [0, 0.16, 0.45], [-PI / 2, 0, 0]), "#ffc4ff"); for (let i = 0; i < 13; i++) { const a = (i / 13) * PI * 2; stone(h, [Math.sin(a) * 1.55, 0.12, 0.35 + Math.cos(a) * 1.4], 1.0 + rnd(i) * 0.4, i); } done(h, m, g); for (const [x, z, s, r] of [[-1.7, -0.6, 2.2, 0.3], [1.75, -0.5, 1.9, 2], [0.1, -1.45, 2.9, 1], [-2.3, 0.6, 1.1, 3], [2.35, 0.7, 1.2, 4]]) bit(g, m, "crystal", [x, 0, z], s, r, 0.022);
  const p = Array.from({ length: 10 }, (_, i) => { const o = new THREE.Mesh(paint(new THREE.OctahedronGeometry(0.12), i % 2 ? "#ffd0ff" : "#ff9ae0"), m.glow); g.add(o); return o; }); return { g, tick: (t) => p.forEach((o, i) => { const u = (t * 0.28 + i / 10) % 1; o.position.set(Math.sin(i * 2.4) * 0.8, 0.2 + u * 4.2, 0.4 + Math.cos(i * 2.4) * 0.5); o.rotation.y = t * 2 + i; o.scale.setScalar(Math.sin(u * PI) * 1.4); }) };
}
function cave(m: Mats): Landmark { // 6 The Dark Crystals: a cave mouth, crystals inside, and something looking out
  const g = new THREE.Group(), h = new Heap(); arch(h, 1.6, 2.7, 2.5); arch(h, 1.9, 3.0, 2.3, -0.9); h.add("glow", set(cut([[-1.5, 0], [-1.4, 1.5], [-0.8, 2.4], [0, 2.65], [0.8, 2.4], [1.4, 1.5], [1.5, 0]], 0.02, 0, false), [0, 0, -0.35]), ["#3a2470", "#0e0820"]); done(h, m, g); bit(g, m, "crystal", [-0.85, 0, 0.1], 1.05, 0.4, 0.02); bit(g, m, "crystal", [0.95, 0, 0.15], 0.8, 2, 0.02); bit(g, m, "crystal", [2.4, 0, 0.5], 1.2, 1, 0.022);
  const e = new Heap(); for (const x of [-0.2, 0.2]) { e.add("glow", set(new THREE.SphereGeometry(0.13, 10, 8), [x, 0, 0], [0, 0, 0], [1, 1.25, 0.5]), "#fff3b0"); e.add("glow", set(new THREE.SphereGeometry(0.055, 8, 6), [x, 0, 0.06], [0, 0, 0], [1, 1.3, 0.5]), "#24112e"); } const eyes = e.group(m); eyes.position.set(0, 1.35, -0.2); g.add(eyes); return { g, tick: (t) => { const k = t % 4.6; eyes.scale.y = k < 0.14 || (k > 0.35 && k < 0.47) ? 0.08 : 1; eyes.position.x = Math.sin(t * 0.6) * 0.3; } };
}
function swing(m: Mats): Landmark { // 7 The Swinging Rocks: a great stone on a chain
  const g = new THREE.Group(), h = new Heap(); for (const s of [-1, 1]) bit(g, m, "basalt", [s * 2.05, 0, -0.4], [1.15, 3.1, 1.15], s, 0.024); h.add("wood", stem([[-2.7, 4.0, -0.4], [0, 4.2, -0.4], [2.7, 4.0, -0.4]], () => 0.2, 10, 9), WOOD); done(h, m, g); const p = new THREE.Group(); p.position.set(0, 4.1, -0.35); g.add(p); const c = new Heap(); for (let i = 0; i < 8; i++) c.add("metal", set(new THREE.TorusGeometry(0.13, 0.045, 6, 12), [0, -0.2 - i * 0.24, 0], [0, i % 2 ? PI / 2 : 0, 0], [0.8, 1.25, 1]), ["#4a4260", "#b8b0d0"]); p.add(done(c, m)); bit(p, m, "spud.body", [0, -2.75, 0], 1.05);
  return { g, tick: (t) => { p.rotation.z = Math.sin(t * 1.7) * 0.62; } };
}
/** 8 Pilfer's Peak: the mountain itself, with his front door in the side and stolen silver round the top. */
function peak(m: Mats): Landmark {
  const g = new THREE.Group(), K = 0.84, h = new Heap(), top = 5.45; bit(g, m, "volcano", [0, -0.05, -1.2], [K, 0.9, K], 0, 0.012);
  h.add("glow", set(cut([[-0.75, 0], [-0.72, 1.05], [0, 1.75], [0.72, 1.05], [0.75, 0]], 0.02, 0, false), [0, 0.02, 4.35]), ["#ffb04a", "#5a1a3e"]); h.add("wood", stem([[-0.95, 0, 4.3], [-0.93, 1.15, 4.36], [0, 2.08, 4.36], [0.93, 1.15, 4.36], [0.95, 0, 4.3]], () => 0.17, 22, 8), ["#c98a5e", "#ffe0b0"]); for (let i = 0; i < 11; i++) { const a = PI * (i / 10); stone(h, [-Math.cos(a) * 1.35, Math.sin(a) * 2.3 + 0.1, 3.9], 1.7, i); } for (let i = 0; i < 4; i++) for (const s of [-1, 1]) stone(h, [s * 1.4, 0.3 + i * 0.3, 3.2 - i * 0.3], 1.9, i * s);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.3, x = Math.sin(a) * 1.55, z = -1.2 + Math.cos(a) * 1.55; h.add("metal", stem([[x, top - 0.4, z], [x * 1.1, top + 0.55, z + Math.cos(a) * 0.15], [x * 1.14, top + 1.1, z + Math.cos(a) * 0.2]], () => 0.07, 8, 6), SILVER); if (i % 3) h.add("metal", set(new THREE.SphereGeometry(0.32, 14, 10), [x * 1.16, top + 1.4, z + Math.cos(a) * 0.22], [-0.15, a, 0], [0.78, 1.25, 0.34]), i % 3 === 1 ? SILVER : BRASS); else for (const k of [-0.16, 0, 0.16]) h.add("metal", stem([[x * 1.14 + Math.cos(a) * k, top + 1.05, z + Math.cos(a) * 0.2 - Math.sin(a) * k], [x * 1.16 + Math.cos(a) * k, top + 1.6, z + Math.cos(a) * 0.24 - Math.sin(a) * k]], taper(0.05, 0.025), 3, 5), BRASS); }
  for (const s of [-1, 1]) { flag(h, [s * 2.0, 0.9, 3.4], 2.5, ["#5a2a8c", "#c070e0"], s); flag(h, [s * 2.55, 2.2, 1.6], 2.1, ["#5a2a8c", "#c070e0"], s); } h.add("metal", set(new THREE.TorusGeometry(0.42, 0.1, 8, 20), [0, 2.75, 4.05]), BRASS); done(h, m, g); const ln = lantern(); ln.scale.setScalar(1.5); ln.position.set(0, 2.5, 4.6); g.add(ln);
  const s = steam(g, [0, top + 0.3, -1.2], m.paint, 7, "#7a6488", { s: 2.1, h: 4.2, dx: 1.4 }), lava = Array.from({ length: 9 }, (_, i) => { const o = new THREE.Mesh(paint(new THREE.SphereGeometry(0.17, 10, 8), i % 2 ? "#ffd24a" : "#ff7a2a"), m.glow); g.add(o); return o; });
  return { g, tick: (t) => { s(t); ln.rotation.z = Math.sin(t * 1.4) * 0.1; lava.forEach((o, i) => { const u = (t * 0.55 + i / 9) % 1, a = i * 2.4; o.position.set(Math.sin(a) * u * 2.2, top - 0.6 + u * 6.4 - u * u * 6.6, -1.2 + Math.cos(a) * u * 2.2); o.scale.setScalar(1.3 - u); }); } };
}
/** The landmark of a stop on Ember Mountain. */
export function fireMark(i: number, m: Mats): Landmark { const n = MAPS[1].nodes[i]; return n.kind === "gift" || n.kind === "pairs" ? hut(m, n.kind === "pairs") : n.kind === "on" ? teapot(m) : n.kind === "home" ? home(m) : [shore, geysers, boulders, gorge, shaft, cave, swing, peak][n.lv! - 24](m); }
