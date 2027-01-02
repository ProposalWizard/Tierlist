/**
 * THE COLLECTIBLES: one for each Knowitball game, in enamel and gold on the same black foot. (Harry, 30 Dec 2026:
 * "the collectibles need to look better, on the site they should refer to other games as well".)
 * Made in code from rounded shapes, about 0.3 tall, standing on y = 0. `npm`-free pictures for the shelf are taken of
 * these very shapes: tools/toss/shelf.mjs.
 */
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Shape } from "../../../lib/toss/secrets";
import { FILM, LIGHT, OUT } from "./glsl";
import type { Kit } from "./toys";

type C = [number, number, number];
/** Colours as light, and how much of a metal each is. */
const GOLD: C = [1, 0.5, 0.085], BLACK: C = [0.012, 0.012, 0.016], WHITE: C = [0.82, 0.8, 0.74], RED: C = [0.6, 0.012, 0.012], BLUE: C = [0.006, 0.06, 0.5], GREEN: C = [0.012, 0.2, 0.035], ORANGE: C = [0.82, 0.13, 0.004], YELLOW: C = [0.85, 0.42, 0.005], CORAL: C = [0.8, 0.045, 0.02], PURPLE: C = [0.085, 0.012, 0.3], SKY: C = [0.08, 0.28, 0.55];
export const TALL: Record<Shape, number> = { glove: 0.33, tiers: 0.3, board: 0.3, grid: 0.31, card: 0.33, stadium: 0.24, ball: 0.33, window: 0.32, ten: 0.33, blind: 0.33, loud: 0.33, shirt: 0.33 };

/** Gold and enamel that carry a little light of their own, so they read in a dark street as well as in the sun. */
export const enamel = (kit: Kit) => kit.own("secret-enamel", () => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...kit.u }, vertexShader: "attribute vec4 paint; varying vec3 vP, vN; varying vec4 vC; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vC = paint; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; varying vec4 vC;
void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; vec3 r = reflect(-v, n), h = normalize(v + vec3(.35, .8, .2)); float nv = max(dot(n, v), 0.), F = pow(1. - nv, 4.), s = pow(max(dot(n, h), 0.), 90.), band = smoothstep(-.25, .75, r.y) * .5 + .32 * smoothstep(.55, .9, sin(r.x * 5. + r.y * 3.)); vec3 m = min(mirror(r, .12), vec3(1.4)), c = vC.rgb;
  vec3 metal = c * (m * .45 + allRound(n) * .16 + .07 + band * .5 + .08 * n.y) + vec3(1., .8, .42) * (s * 1.7 + F * .3); vec3 gloss = c * (allRound(n) * .45 + .24 + .2 * (n.y * .5 + .5) + .22 * nv) + (m * .5 + .25 * band) * (.05 + .75 * F) + vec3(s * 1.1);
  vec3 col = mix(gloss, metal, vC.a); float soft01 = blurOf(vP) * .3, alpha = 1.; ${OUT} }` }));

/** One part: its shape, its colour, where. Gold is a metal; everything else is enamel. */
const paint = (g: T.BufferGeometry, c: C) => { const n = g.getAttribute("position").count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([...c, c === GOLD ? 1 : 0], i * 4); g.setAttribute("paint", new T.BufferAttribute(a, 4)); return g; };
const rb = (w: number, h: number, d: number, r = 0.008) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const cyl = (a: number, b: number, h: number) => new T.CylinderGeometry(a, b, h, 48);
const slab = (pts: [number, number][], d: number, bevel: number, smooth = true) => { const v = pts.map(([x, y]) => new T.Vector2(x, y)), s = new T.Shape(smooth ? new T.SplineCurve([...v, v[0]]).getPoints(90) : v); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5 }).translate(0, 0, -d / 2); };
const star = (r: number, y: number): [number, number][] => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * 0.44 : r; return [Math.cos(a) * q, y + Math.sin(a) * q]; });

/** A football: gold or white, with its patches standing just proud. */
function football(add: Add, r: number, at: C, skin: C, patch: C) {
  add(new T.SphereGeometry(r, 48, 32), skin, ...at); const t = (1 + Math.sqrt(5)) / 2, dirs = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((d) => new T.Vector3(...(d as C)).normalize());
  dirs.forEach((d) => { const near = dirs.filter((e) => e !== d && e.angleTo(d) < 1.2), ring = near.map((e) => d.clone().lerp(e, 0.335).normalize()), x = ring[0].clone().addScaledVector(d, -ring[0].dot(d)).normalize(), y = d.clone().cross(x); ring.sort((a, b) => Math.atan2(a.dot(y), a.dot(x)) - Math.atan2(b.dot(y), b.dot(x)));
    const p: number[] = [], N = 5, put = (v: T.Vector3) => { v.normalize().multiplyScalar(r * 1.012); p.push(v.x, v.y, v.z); }; for (let i = 0; i < 5; i++) { const a = ring[i], b = ring[(i + 1) % 5], P = (u: number, w: number) => d.clone().multiplyScalar(1 - u - w).addScaledVector(a, u).addScaledVector(b, w); for (let j = 0; j < N; j++) for (let k = 0; k < N - j; k++) { put(P(j / N, k / N)); put(P((j + 1) / N, k / N)); put(P(j / N, (k + 1) / N)); if (k < N - j - 1) { put(P((j + 1) / N, k / N)); put(P((j + 1) / N, (k + 1) / N)); put(P(j / N, (k + 1) / N)); } } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(p.map((q) => q / (r * 1.012)), 3)); add(g, patch, ...at);
    ring.forEach((q) => { const e = near.map((m) => m.clone().lerp(d, 0.335).normalize()).sort((a, b) => a.angleTo(q) - b.angleTo(q))[0], pts = [0, 0.25, 0.5, 0.75, 1].map((u) => q.clone().lerp(e, u).normalize().multiplyScalar(r * 1.002)); if (q.x + q.y * 1.3 + q.z * 1.7 < e.x + e.y * 1.3 + e.z * 1.7) add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 6, r * 0.018, 6), patch, ...at); }); });
}
type Add = (g: T.BufferGeometry, c: C, x?: number, y?: number, z?: number, turn?: C) => void;
/** Everything stands on this: a black foot with a gold band. */
const foot = (add: Add, r = 0.075) => { add(cyl(r, r * 1.08, 0.03), BLACK, 0, 0.015); add(new T.TorusGeometry(r * 1.03, 0.0045, 12, 64), GOLD, 0, 0.02, 0, [Math.PI / 2, 0, 0]); add(cyl(r * 0.62, r * 0.86, 0.014), GOLD, 0, 0.037); };

const MAKE: Record<Shape, (add: Add) => void> = {
  // Unsaveable: the keeper's glove, open, ready
  glove: (add) => {
    foot(add); add(cyl(0.036, 0.044, 0.05), GOLD, 0, 0.066); add(rb(0.095, 0.05, 0.05, 0.018), WHITE, 0, 0.112); add(rb(0.099, 0.014, 0.054, 0.006), CORAL, 0, 0.112); add(rb(0.112, 0.1, 0.05, 0.022), CORAL, 0, 0.172); add(rb(0.09, 0.078, 0.02, 0.01), WHITE, 0, 0.172, 0.022);
    [[-0.043, 0.232, 0.13, 0.062], [-0.0145, 0.244, 0.04, 0.078], [0.0145, 0.242, -0.04, 0.074], [0.043, 0.23, -0.13, 0.058]].forEach(([x, y, a, h]) => { add(new T.CapsuleGeometry(0.0165, h, 8, 20), CORAL, x, y, 0, [0, 0, a]); add(new T.CapsuleGeometry(0.012, h * 0.86, 6, 16), WHITE, x, y, 0.009, [0, 0, a]); });
    add(new T.CapsuleGeometry(0.0175, 0.05, 8, 20), CORAL, 0.071, 0.178, 0.004, [0, 0, -0.75]); add(new T.CapsuleGeometry(0.0125, 0.044, 6, 16), WHITE, 0.071, 0.178, 0.014, [0, 0, -0.75]); add(slab(star(0.021, 0), 0.004, 0.0015, false), GOLD, 0, 0.172, 0.035);
  },
  // Tierlists: the rows, best on top
  tiers: (add) => { foot(add, 0.085); ([[GREEN, 0.15], [YELLOW, 0.125], [ORANGE, 0.1], [RED, 0.075]] as [C, number][]).forEach(([c, w], i) => { const y = 0.072 + i * 0.05; add(rb(w, 0.044, w * 0.72, 0.01), c, 0, y); add(rb(w + 0.006, 0.006, w * 0.72 + 0.006, 0.003), GOLD, 0, y - 0.024); }); add(slab(star(0.036, 0), 0.012, 0.004, false), GOLD, 0, 0.276); },
  // Read the Game: the coach's board, a move drawn on it
  board: (add) => {
    foot(add); add(cyl(0.012, 0.016, 0.05), GOLD, 0, 0.062); add(rb(0.17, 0.215, 0.018, 0.009), GOLD, 0, 0.19); add(rb(0.152, 0.197, 0.012, 0.006), GREEN, 0, 0.19, 0.0065); const z = 0.0135, line = (w: number, h: number, x: number, y: number) => add(rb(w, h, 0.002, 0.001), WHITE, x, y, z); line(0.132, 0.0028, 0, 0.19); line(0.132, 0.0028, 0, 0.103); line(0.132, 0.0028, 0, 0.277); line(0.0028, 0.174, -0.066, 0.19); line(0.0028, 0.174, 0.066, 0.19); add(new T.TorusGeometry(0.022, 0.0014, 6, 40), WHITE, 0, 0.19, z); line(0.066, 0.0028, 0, 0.248); line(0.0028, 0.029, -0.033, 0.262); line(0.0028, 0.029, 0.033, 0.262);
    for (const [x, y, c] of [[-0.042, 0.13, RED], [0.038, 0.155, RED], [-0.014, 0.222, BLUE], [0.047, 0.226, BLUE]] as [number, number, C][]) { add(cyl(0.0115, 0.0125, 0.012), c, x, y, z + 0.004, [Math.PI / 2, 0, 0]); add(new T.TorusGeometry(0.0095, 0.0012, 6, 28), GOLD, x, y, z + 0.0105); }
    const path = new T.CatmullRomCurve3([[-0.036, 0.144], [-0.044, 0.19], [-0.03, 0.235], [0.004, 0.254]].map(([x, y]) => new T.Vector3(x, y, z + 0.004))); add(new T.TubeGeometry(path, 30, 0.0028, 8), YELLOW); add(new T.ConeGeometry(0.009, 0.018, 18), YELLOW, 0.012, 0.257, z + 0.004, [0, 0, -1.25]);
  },
  // Tic Tac Toe
  grid: (add) => {
    foot(add); add(cyl(0.012, 0.018, 0.05), GOLD, 0, 0.06); add(rb(0.21, 0.014, 0.024, 0.005), GOLD, 0, 0.085); const y0 = 0.197, s = 0.068; for (const k of [-1, 1]) { add(rb(0.012, 0.21, 0.02, 0.005), GOLD, (k * s) / 2, y0); add(rb(0.21, 0.012, 0.02, 0.005), GOLD, 0, y0 + (k * s) / 2); }
    ["O X", "XO ", "X O"].forEach((row, j) => row.split("").forEach((c, i) => { const x = (i - 1) * s, y = y0 + (1 - j) * s; if (c === "X") for (const a of [-1, 1]) add(rb(0.056, 0.014, 0.018, 0.006), RED, x, y, 0, [0, 0, (a * Math.PI) / 4]); if (c === "O") add(new T.TorusGeometry(0.0195, 0.0075, 16, 48), BLUE, x, y); }));
  },
  // Draft: the first pick
  card: (add) => {
    const edge = (k: number): [number, number][] => ([[-0.085, 0.27], [-0.045, 0.285], [0, 0.308], [0.045, 0.285], [0.085, 0.27], [0.088, 0.18], [0.082, 0.105], [0.04, 0.082], [0, 0.058], [-0.04, 0.082], [-0.082, 0.105], [-0.088, 0.18]] as [number, number][]).map(([x, y]) => [x * k, 0.185 + (y - 0.185) * k]);
    foot(add); add(slab(edge(1), 0.016, 0.006), GOLD); add(slab(edge(0.9), 0.024, 0.003), PURPLE); const z = 0.017; add(new T.SphereGeometry(0.0225, 28, 18).scale(1, 1.12, 0.55), GOLD, 0, 0.228, z); add(slab([...Array(25)].map((_, i) => { const a = (i / 24) * Math.PI; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7 * 0.052, 0.142 + Math.sin(a) ** 0.8 * 0.05] as [number, number]; }), 0.012, 0.004, false), GOLD, 0, 0, z); for (let i = -1; i <= 1; i++) add(slab(star(0.0115, 0), 0.004, 0.0015, false), GOLD, i * 0.03, 0.115 - (i ? 0 : 0.006), z); add(rb(0.09, 0.004, 0.004, 0.0015), GOLD, 0, 0.134, z);
  },
  // Football Raiders: four stands, four lights
  stadium: (add) => {
    foot(add, 0.1); add(rb(0.2, 0.02, 0.15, 0.008), GOLD, 0, 0.054); add(rb(0.105, 0.008, 0.066, 0.002), GREEN, 0, 0.068); add(rb(0.0022, 0.0095, 0.062, 0.0008), WHITE, 0, 0.0682); add(new T.TorusGeometry(0.011, 0.0011, 6, 32), WHITE, 0, 0.0726, 0, [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 4; k++) { const long = k % 2 === 0, w = long ? 0.12 : 0.078, a = (k * Math.PI) / 2, out = long ? 0.034 : 0.054; for (let i = 0; i < 4; i++) { const d = out + 0.006 + i * 0.0095, x = Math.sin(a) * d, z = Math.cos(a) * d; add(rb(w + i * 0.006, 0.016 + i * 0.013, 0.0105, 0.002), i % 2 ? WHITE : RED, x, 0.064 + (0.016 + i * 0.013) / 2, z, [0, a, 0]); } const d = out + 0.037; add(rb(w + 0.03, 0.005, 0.018, 0.002), GOLD, Math.sin(a) * (d + 0.004), 0.14, Math.cos(a) * (d + 0.004), [0, 0, 0].map((_, i) => (i === 1 ? a : 0)) as C); add(rb(w + 0.026, 0.05, 0.005, 0.002), WHITE, Math.sin(a) * (d + 0.01), 0.09, Math.cos(a) * (d + 0.01), [0, a, 0]); for (let i = -2; i <= 2; i++) add(rb(0.006, 0.078, 0.009, 0.002), GOLD, Math.sin(a) * (d + 0.011) + Math.cos(a) * i * (w / 4.4), 0.102, Math.cos(a) * (d + 0.011) - Math.sin(a) * i * (w / 4.4), [0, a, 0]); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { add(cyl(0.003, 0.0042, 0.16), GOLD, x * 0.094, 0.14, z * 0.069); const a = Math.atan2(-x, -z); add(rb(0.034, 0.024, 0.006, 0.003), GOLD, x * 0.094, 0.225, z * 0.069, [0, a, 0]); for (let i = 0; i < 6; i++) { const u = ((i % 3) - 1) * 0.0098, q = x * 0.094 + Math.cos(a) * u + Math.sin(a) * 0.0036, p = z * 0.069 - Math.sin(a) * u + Math.cos(a) * 0.0036; add(new T.SphereGeometry(0.0041, 10, 8), WHITE, q, 0.2305 - Math.floor(i / 3) * 0.0105, p); } }
  },
  // Fans FC: the one the whole end sings to
  loud: (add) => {
    foot(add); add(cyl(0.011, 0.016, 0.125), GOLD, 0, 0.1); const A = -1.16, t: C = [0, 0, A], X = (d: number): C => [-Math.sin(A) * d, 0.196 + Math.cos(A) * d, 0], lathe = (p: [number, number][]) => new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(x, y)), 56);
    add(lathe([[0.026, -0.085], [0.029, -0.04], [0.036, 0], [0.05, 0.045], [0.074, 0.088], [0.096, 0.112], [0.1, 0.116], [0.092, 0.113], [0.068, 0.083], [0.044, 0.04], [0.028, 0]]), GOLD, ...X(0), t); add(lathe([[0.031, -0.03], [0.0385, 0.004], [0.053, 0.046], [0.045, 0.046], [0.027, -0.03]]), RED, ...X(0), t); add(lathe([[0.095, 0.108], [0.103, 0.112], [0.1045, 0.118], [0.099, 0.122], [0.093, 0.117]]), WHITE, ...X(0), t);
    add(cyl(0.031, 0.031, 0.04), BLACK, ...X(-0.1), t); add(cyl(0.026, 0.02, 0.014), GOLD, ...X(-0.126), t); add(rb(0.02, 0.07, 0.026, 0.008), BLACK, -0.03, 0.143, 0, [0, 0, -0.3]); add(slab(star(0.017, 0), 0.003, 0.0012, false), GOLD, 0.012, 0.203, 0.0435);
  },
  // Pro Career: your own number ten
  shirt: (add) => {
    foot(add); add(cyl(0.011, 0.016, 0.05), GOLD, 0, 0.064); const half: [number, number][] = [[0.0, 0.088], [0.072, 0.088], [0.074, 0.15], [0.073, 0.212], [0.098, 0.19], [0.128, 0.222], [0.088, 0.276], [0.038, 0.294], [0.022, 0.276], [0, 0.268]], out: [number, number][] = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
    add(slab(out, 0.026, 0.011, false), BLUE); for (const s of [-1, 1]) { add(rb(0.0125, 0.168, 0.05, 0.004), WHITE, s * 0.052, 0.17); add(rb(0.052, 0.012, 0.0515, 0.004), GOLD, s * 0.114, 0.2085, 0, [0, 0, s * 0.82]); add(new T.CapsuleGeometry(0.0055, 0.034, 6, 14), GOLD, s * 0.0155, 0.279, 0.0195, [0, 0, s * 0.95]); } add(rb(0.15, 0.011, 0.0515, 0.004), GOLD, 0, 0.088);
    add(rb(0.014, 0.088, 0.01, 0.004), GOLD, -0.027, 0.172, 0.0265); add(rb(0.024, 0.014, 0.01, 0.004), GOLD, -0.034, 0.209, 0.0265, [0, 0, 0.6]); add(new T.TorusGeometry(0.0205, 0.0068, 14, 44).scale(1, 1.82, 1), GOLD, 0.02, 0.172, 0.0265);
  },
  // Road to the Golden Ball
  ball: (add) => { foot(add); add(new T.LatheGeometry([[0.045, 0.04], [0.03, 0.05], [0.017, 0.07], [0.015, 0.095], [0.024, 0.118], [0.042, 0.135], [0.04, 0.14], [0, 0.14]].map(([x, y]) => new T.Vector2(x, y)), 48), GOLD); football(add, 0.095, [0, 0.224, 0], GOLD, [0.42, 0.14, 0.012]); },
  // Ten-A-Ball: ten of them, one on top
  ten: (add) => { foot(add, 0.09); add(rb(0.235, 0.014, 0.05, 0.006), GOLD, 0, 0.056); const r = 0.0285; for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) { const x = (i - (3 - row) / 2) * r * 2, y = 0.063 + r + row * r * 1.732, top = row === 3; football(add, r, [x, y, 0], top ? GOLD : WHITE, top ? [0.42, 0.14, 0.012] : row % 2 ? RED : BLUE); } },
  // Blind Rankings: first, second, third, and no looking
  blind: (add) => {
    foot(add, 0.092); [[-0.062, 0.062, CORAL], [0, 0.1, PURPLE], [0.062, 0.042, SKY]].forEach(([x, h, c]) => { add(rb(0.06, h as number, 0.074, 0.006), c as C, x as number, 0.045 + (h as number) / 2); add(rb(0.063, 0.008, 0.077, 0.003), GOLD, x as number, 0.045 + (h as number)); }); for (const [x, y, n] of [[-0.062, 0.078, 2], [0, 0.1, 1], [0.062, 0.066, 3]]) for (let i = 0; i < n; i++) add(rb(0.0055, 0.024, 0.006, 0.002), WHITE, x + (i - (n - 1) / 2) * 0.011, y, 0.038);
    football(add, 0.062, [0, 0.211, 0], WHITE, BLACK); add(new T.CylinderGeometry(0.0645, 0.0645, 0.03, 48, 1, true), RED, 0, 0.218, 0, [0.12, 0, 0]); for (const s of [-1, 1]) add(new T.TorusGeometry(0.0645, 0.0025, 8, 48), GOLD, 0, 0.218 + s * 0.015, -s * 0.0018 * -1, [Math.PI / 2 + 0.12, 0, 0]); add(new T.SphereGeometry(0.014, 16, 12), RED, 0.03, 0.222, -0.06); for (const s of [-1, 1]) add(rb(0.02, 0.07, 0.006, 0.003), RED, 0.032 + s * 0.016, 0.19, -0.066, [0.15, 0, s * 0.3]);
  },
  // Mind the Window: straight through it
  window: (add) => {
    foot(add, 0.085); add(rb(0.21, 0.018, 0.06, 0.006), GOLD, 0, 0.056); const y0 = 0.184; add(rb(0.186, 0.02, 0.03, 0.006), GOLD, 0, 0.3); add(rb(0.02, 0.24, 0.03, 0.006), GOLD, -0.083, y0); add(rb(0.02, 0.24, 0.03, 0.006), GOLD, 0.083, y0); add(rb(0.011, 0.22, 0.018, 0.004), GOLD, 0, y0); add(rb(0.16, 0.011, 0.018, 0.004), GOLD, 0, y0);
    for (const [x, y] of [[-0.039, 0.239], [0.039, 0.127], [-0.039, 0.127]]) { add(rb(0.069, 0.099, 0.004, 0.001), SKY, x, y); add(rb(0.006, 0.07, 0.006, 0.002), WHITE, x - 0.012, y, 0.001, [0, 0, -0.6]); } for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2, r = 0.043 + (i % 3) * 0.006; add(new T.TetrahedronGeometry(0.013 + (i % 2) * 0.004).scale(1, 1.5, 0.3), SKY, 0.039 + Math.cos(a) * r * 0.75, 0.239 + Math.sin(a) * r, 0.012 + (i % 4) * 0.008, [0.3, 0.2 * i, a - Math.PI / 2]); }
    football(add, 0.034, [0.039, 0.239, 0.03], WHITE, BLACK);
  },
};
export function prize(s: Shape, m: T.Material): T.Group { const g = new T.Group(), add: Add = (geo, c, x = 0, y = 0, z = 0, turn = [0, 0, 0]) => { const o = new T.Mesh(paint(geo, c), m); o.position.set(x, y, z); o.rotation.set(...turn); o.userData.own = true; g.add(o); }; MAKE[s](add); return g; }
