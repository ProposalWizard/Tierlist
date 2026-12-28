/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE OTHER PEOPLE IN A ROOM (story mode, inside): the lad doing his laces at the far end, four men at the next table,
 * thirty reporters. All of a room's extras are ONE mesh, one draw, about 700 triangles each; none of them ever speaks.
 *
 * A man is a pose (where his hands, feet and head are; elbows and knees are worked out) and can have a second one he
 * goes over to and back (a pint up to his mouth, a phone held up). In between he breathes, and looks about.
 * Their faces are for four metres off and more. Anybody nearer is one of the cast.
 */
import { loft, mix, tone, type Paint, type P3 } from "../storyMesh";
import { rng, smooth } from "../math";
import { Parts, type Room } from "./room";

export type Pose = "rest" | "elbows" | "folded" | "clasped" | "laces" | "write" | "pint" | "sip" | "phone" | "film" | "eat" | "fork" | "bottle" | "drink" | "read" | "stand" | "pockets" | "behind" | "hips" | "bar" | "camera" | "point" | "hand-up" | "carry" | "mop";
export type Thing = "pint" | "mug" | "phone" | "pad" | "bottle" | "fork" | "paper" | "camera" | "ball" | "towel" | "mop";
export interface Extra {
  at: P3; yaw: number;
  /** He sits, the seat's top this high (else he stands). */ sit?: number;
  /** Metres tall; how broad (1). */ h?: number; wide?: number;
  skin?: string; hair?: ["short" | "bald" | "bun" | "bob" | "long" | "curly" | "cap" | "beanie", string]; beard?: string; glasses?: boolean;
  /** What he has on, its colour, and its trim (a collar, a shirt front). */ top: ["kit" | "coat" | "jumper" | "shirt" | "suit" | "track", string, string?];
  legs?: string; shorts?: boolean; socks?: string; shoes?: string;
  pose: Pose; /** the pose he goes over to now and then */ to?: Pose; /** how often, seconds */ every?: number; /** or when this act says so (0..1) */ act?: string;
  holds?: Thing; tint?: string;
  /** Where his head is turned, degrees; how far down he looks, radians; how much he looks about (1). */ turn?: number; down?: number; lively?: number;
}

const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: P3, b: P3): P3 => add(a, b, -1), dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: P3): P3 => { const l = Math.hypot(...a) || 1e-6; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The elbow or the knee between a and b (bones l1, l2), bent towards `pole`, and where b really gets to. */
function bend(a: P3, b: P3, l1: number, l2: number, pole: P3): [P3, P3] {
  const d = sub(b, a), L = Math.min(Math.hypot(...d), (l1 + l2) * 0.995), n = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [add(add(a, n, x), unit(add(pole, n, -dot(pole, n))), h), add(a, n, L)];
}
type RR = [number, number][];
/** A soft pipe through these points, [across, through] at each; `side`: which way "across" is. */
function pipe(T: any, pts: P3[], r: RR, n: number, side: P3, caps: [boolean, boolean] = [false, false]) {
  return loft(T, pts.map((p, i) => {
    const d = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), u = unit(add(side, d, -dot(side, d))), v = cross(d, u);
    return Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return add(add(p, u, Math.cos(a) * r[i][0]), v, Math.sin(a) * r[i][1]); });
  }), caps);
}
/** Rings round the y axis: [height, half width, half depth, forward]; `lift`: how much higher a ring runs (`front` 1 at the face, −1 behind). */
function egg(T: any, rings: [number, number, number, number][], n: number, caps: [boolean, boolean], lift?: (front: number, j: number) => number) {
  return loft(T, rings.map(([y, rx, rz, z], j) => Array.from({ length: n }, (_, i) => { const a = (-i / n) * Math.PI * 2, s = Math.sin(a); return [Math.cos(a) * rx, y + (lift ? lift(s, j) : 0), z + s * rz] as P3; })), caps);
}

interface Shape { lean: number; nod: number; R: P3; L: P3; poleR?: P3; poleL?: P3 }
/** Where everything is, for a man with his hips at b. His right hand is on the −x side. */
function shape(p: Pose, sits: boolean, b: number): Shape {
  const two = (x: number, y: number, z: number): [P3, P3] => [[-x, y, z], [x, y, z]], both = (lean: number, nod: number, R: P3, L: P3, pole?: [P3, P3]): Shape => ({ lean, nod, R, L, poleR: pole?.[0], poleL: pole?.[1] });
  switch (p) {
    case "elbows": return both(0.86, 0.62, [-0.035, b + 0.05, 0.56], [0.035, b + 0.04, 0.57], two(0.5, -1, -0.1));
    case "laces": return both(1.25, 0.75, [-0.06, 0.16, 0.56], [0.04, 0.17, 0.57], two(1, 0, 0));
    case "clasped": return both(0.34, 0.2, [-0.04, b + 0.1, 0.4], [0.04, b + 0.09, 0.41], two(0.8, -1, -0.4));
    case "folded": return both(sits ? 0.02 : -0.03, 0.05, [0.12, b + 0.27, 0.2], [-0.1, b + 0.22, 0.24], two(1, -0.7, 0));
    case "write": return both(0.42, 0.55, [-0.05, b + 0.17, 0.36], [0.1, b + 0.13, 0.35], two(1, -0.6, -0.3));
    case "read": return both(0.16, 0.42, [-0.13, b + 0.3, 0.4], [0.13, b + 0.3, 0.4]);
    case "pint": return both(0.22, 0.1, [-0.17, b + 0.24, 0.42], [0.16, b + 0.2, 0.4]);
    case "sip": return both(0.02, -0.24, [-0.07, b + 0.55, 0.24], [0.16, b + 0.2, 0.38], [[-1, -0.5, 0.1], [0.55, -1, -0.45]]);
    case "bottle": return both(0.3, 0.25, [-0.13, b + 0.1, 0.42], [0.12, b + 0.06, 0.38]);
    case "drink": return both(-0.05, -0.42, [-0.05, b + 0.62, 0.22], [0.13, b + 0.06, 0.34], [[-1, 0.1, 0.2], [0.55, -1, -0.45]]);
    case "phone": return both(0.3, 0.58, [-0.05, b + 0.24, 0.33], [0.07, b + 0.2, 0.32]);
    case "film": return both(0.02, 0, [-0.07, b + 0.56, 0.44], [0.1, b + 0.16, 0.34], [[-0.5, -1, 0], [0.55, -1, -0.45]]);
    case "camera": return both(0.14, 0.06, [-0.08, b + 0.6, 0.19], [0.07, b + 0.56, 0.3], two(1, -0.8, 0));
    case "eat": return both(0.42, 0.42, [-0.13, b + 0.24, 0.4], [0.14, b + 0.23, 0.4]);
    case "fork": return both(0.32, 0.12, [-0.05, b + 0.52, 0.27], [0.14, b + 0.23, 0.4], [[-1, -0.4, 0.2], [0.55, -1, -0.45]]);
    case "bar": return both(0.34, 0.02, [-0.2, 1.12, 0.4], [0.18, 1.12, 0.4], two(1, -0.4, 0));
    case "pockets": return both(0.02, 0.05, [-0.2, b + 0.02, 0.1], [0.2, b + 0.02, 0.1], two(1, 0, -0.8));
    case "behind": return both(0, 0.05, [-0.05, b - 0.02, -0.19], [0.05, b - 0.04, -0.2], two(1, 0, 0));
    case "hips": return both(-0.02, 0.05, [-0.19, b + 0.08, 0.05], [0.19, b + 0.08, 0.05], two(1, 0, -0.5));
    case "point": return both(0.05, 0, [-0.3, b + 0.4, 0.58], [0.21, b - 0.08, 0.06], [[-0.6, -1, 0], [0.55, -1, -0.45]]);
    case "hand-up": return both(0.02, -0.08, [-0.22, b + 0.98, 0.12], [0.12, b + 0.07, 0.36], [[-1, 0, 0.3], [0.55, -1, -0.45]]);
    case "carry": return both(0, 0.12, [-0.15, b + 0.16, 0.36], [0.15, b + 0.16, 0.36]);
    case "mop": return both(0.26, 0.4, [-0.02, b + 0.12, 0.42], [0.03, b + 0.36, 0.34], two(1, -0.6, 0));
    case "stand": return both(0, 0.03, [-0.25, b - 0.13, 0.06], [0.25, b - 0.13, 0.05], two(0, -0.25, -1));
    default: return both(0.04, 0.08, [-0.13, b + 0.07, 0.36], [0.13, b + 0.07, 0.35]);
  }
}

const DARK = "#1b1a1c";
export class Extras {
  readonly mesh: any;
  private E: any[] = []; private seeds: number[];

  constructor(r: Room, private list: Extra[], seed = 5) {
    const T = r.T, A = new Parts(T), B = new Parts(T), who: number[] = [], N: any[] = [], R = rng(seed), n = Math.max(1, list.length);
    this.seeds = list.map(() => R.next() * 100);
    list.forEach((x, i) => {
      const neck = this.man(A, x, x.pose, i, who); this.man(B, x, x.to ?? x.pose, i, []);
      this.E.push(new T.Vector4(0, 0, 0, 0)); N.push(new T.Vector4(...neck, (x.yaw * Math.PI) / 180));
    });
    const mat = r.own(r.kit.mat("#ffffff", { rough: 0.85 })); mat.vertexColors = true;
    const me = A.mesh(mat, { cast: false, receive: false, pass: true, name: "the others" }), to = B.mesh(mat), pa = me.geometry.attributes.position, pb = to.geometry.attributes.position, d = new Float32Array(pa.count * 3);
    for (let i = 0; i < d.length; i++) d[i] = pb.array[i] - pa.array[i];
    to.geometry.dispose();
    me.geometry.setAttribute("aTo", new T.BufferAttribute(d, 3)); me.geometry.setAttribute("aWho", new T.BufferAttribute(new Float32Array(who), 1));
    // (aWho: which man, and a half more on the points of his head; uE: how far over to his second pose, his head's turn and nod, his breath)
    mat.onBeforeCompile = (sh: any) => {
      sh.uniforms.uE = { value: this.E }; sh.uniforms.uN = { value: N };
      sh.vertexShader = `attribute vec3 aTo; attribute float aWho; uniform vec4 uE[${n}]; uniform vec4 uN[${n}];\n${sh.vertexShader}`
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
  int eI = int(floor(aWho + 0.1)); float eH = step(0.25, fract(aWho + 0.1)); vec4 eV = uE[eI], eP = uN[eI]; float eC = cos(eV.y * eH), eS = sin(eV.y * eH);
  objectNormal = vec3(objectNormal.x * eC + objectNormal.z * eS, objectNormal.y, objectNormal.z * eC - objectNormal.x * eS);`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
  transformed += aTo * eV.x; vec3 eQ = transformed - eP.xyz; vec2 eF = vec2(sin(eP.w), cos(eP.w)); float eB = eV.z * eH, eZ = dot(eQ.xz, eF), eY = eQ.y;
  eQ.y -= sin(eB) * eZ; eQ.xz += eF * sin(eB) * max(0.0, eY);
  eQ.xz = vec2(eQ.x * eC + eQ.z * eS, eQ.z * eC - eQ.x * eS);
  transformed = eP.xyz + eQ; transformed.y += eV.w * smoothstep(-0.55, 0.05, eY);`);
    };
    mat.customProgramCacheKey = () => `story-extras-${n}`;
    r.own(me.geometry); r.G.add(me); this.mesh = me; r.on((t) => this.tick(t, r));
  }

  private tick(t: number, r: Room) {
    this.list.forEach((x, i) => {
      const s = this.seeds[i], e = this.E[i], k = x.lively ?? 1, every = x.every ?? 9;
      let w = 0;
      if (x.act) w = r.acts.get(x.act);
      else if (x.to) { const p = (t + s * 1.7) % every; w = smooth((p - 0.4) / 0.7) * (1 - smooth((p - 2.4) / 0.8)); }
      // he looks about: mostly still, then somewhere else
      const u = t / 3.7 + s, q = Math.floor(u), f = smooth((u - q) * 5), at = (m: number) => { const v = Math.sin(m * 127.1 + s) * 43758.5; return (v - Math.floor(v)) * 2 - 1; };
      e.x = w; e.y = (at(q) * f + at(q - 1) * (1 - f)) * 0.42 * k * (1 - w * 0.8); e.z = (at(q + 50) * f + at(q + 49) * (1 - f)) * 0.08 * k; e.w = Math.sin(t * 1.35 + s) * 0.004;
    });
  }

  /** One man; returns where his neck is. The same pieces in the same order whatever the pose: the second pose is then only how far each point goes. */
  private man(P: Parts, x: Extra, pose: Pose, i: number, who: number[]): P3 {
    const T = P.T, k = (x.h ?? 1.78) / 1.78, yaw = (x.yaw * Math.PI) / 180, w = x.wide ?? 1, sits = x.sit !== undefined, skin = x.skin ?? "#d9a27c", [cut, hairC] = x.hair ?? ["short", "#2b1b12"], [kind, col, trim = "#eef0f2"] = x.top;
    const legs = x.legs ?? "#23262d", bulk = kind === "coat" ? 1.12 : kind === "suit" || kind === "track" ? 1.05 : 1, bare = kind === "kit", out: P3 = [1, 0, 0], hip: P3 = [0, sits ? x.sit! / k + 0.1 : 0.94, sits ? -0.03 : 0], q = shape(pose, sits, hip[1]);
    let head = 0, neck: P3 = hip; const put = (g: any, paint: Paint) => { for (let j = 0; j < g.attributes.position.count; j++) who.push(i + head); P.add(g, paint); };
    P.in({ at: x.at, rot: [0, yaw, 0], scale: k }, () => {
      // the back, from the hips up: more bent the higher
      const N = 6, spine: P3[] = [add(hip, [0, -0.09, 0])]; let p = add(hip, [0, -0.03, 0]), up: P3 = [0, 1, 0];
      for (let j = 0; j <= N; j++) { const a = q.lean * (0.45 + (0.8 * j) / N); up = [0, Math.cos(a), Math.sin(a)]; spine.push(p); p = add(p, up, 0.088); }
      const chest = spine[N], b0 = spine[0][1], rr = ([[0.15, 0.12], [0.178, 0.132], [0.168, 0.124], [0.166, 0.122], [0.185, 0.13], [0.2, 0.13], [0.176, 0.105], [0.085, 0.075]] as RR).map(([a, b]) => [a * w * bulk, b * (0.4 + 0.6 * w) * bulk]) as RR;
      put(pipe(T, spine, rr, 10, out, [true, true]), (_x, y, z) => tone(col, Math.max(-0.22, Math.min(0.03, (y - b0) * 0.42 - 0.2)) + (z < 0 ? -0.03 : 0)));
      if (kind === "suit" || kind === "coat" || kind === "track") put(pipe(T, [add(add(chest, up, -0.17), [0, 0, 0.128 * bulk]), add(chest, [0, 0, 0.1 * bulk]), add(add(chest, up, 0.07), [0, 0, 0.045])], [[0.012, 0.012], [0.05, 0.02], [0.062, 0.03]], 5, out), trim);
      neck = add(spine[N + 1], up, 0.02); const top = add(neck, unit([0, 1, Math.sin(q.lean) * 0.9]), 0.07);
      put(pipe(T, [add(neck, up, -0.05), top], [[0.058, 0.06], [0.05, 0.054]], 7, out), tone(skin, -0.12));
      put(pipe(T, [add(neck, up, -0.045), add(neck, up, 0.012)], [[0.088 * bulk, 0.08], [0.064, 0.066]], 8, out), kind === "suit" ? "#e9e7e1" : bare ? trim : tone(col, kind === "shirt" ? 0.05 : -0.12));

      // the head: skull, nose, ears, eyes, brows, a mouth, hair
      head = 0.5; const H = add(top, [0, 0.105, 0.022 + Math.sin(Math.min(1, q.lean)) * 0.03]), M = new T.Matrix4().makeRotationFromEuler(new T.Euler(q.nod + (x.down ?? 0), ((x.turn ?? 0) * Math.PI) / 180, 0, "YXZ")).setPosition(H[0], H[1], H[2]);
      // (painted in the head's own frame, then put on the neck)
      const on = (g: any, c: Paint) => { for (let j = 0; j < g.attributes.position.count; j++) who.push(i + head); const m = M.clone(); const e = new T.Euler().setFromRotationMatrix(m, "YXZ"); P.add(g, c, { at: H, rot: [e.x, e.y, e.z] }); };
      on(egg(T, [[-0.118, 0.026, 0.03, 0.05], [-0.098, 0.05, 0.062, 0.028], [-0.06, 0.066, 0.083, 0.014], [-0.015, 0.0745, 0.091, 0.004], [0.03, 0.077, 0.094, -0.002], [0.07, 0.074, 0.091, -0.006], [0.105, 0.055, 0.069, -0.01], [0.125, 0.02, 0.027, -0.012]], 10, [true, true]), (_x, y, z) => (x.beard && y < -0.035 && z > -0.03 ? x.beard : skin));
      on(new T.ConeGeometry(0.0165, 0.042, 4).rotateX(-0.32).translate(0, -0.012, 0.099), tone(skin, -0.06));
      for (const s of [-1, 1]) {
        on(new T.BoxGeometry(0.014, 0.044, 0.026).rotateY(s * 0.3).translate(s * 0.078, -0.006, -0.004), tone(skin, -0.12));
        on(new T.PlaneGeometry(0.0195, 0.0105).rotateY(s * 0.32).translate(s * 0.0285, 0.014, 0.0945), "#241a18");
        on((x.glasses ? new T.PlaneGeometry(0.044, 0.007) : new T.PlaneGeometry(0.031, 0.0068)).rotateZ(s * -0.1).rotateY(s * 0.34).translate(s * 0.029, x.glasses ? 0.027 : 0.034, 0.0955), x.glasses ? DARK : cut === "bald" ? tone(skin, -0.45) : tone(hairC, -0.1));
      }
      on(new T.PlaneGeometry(0.036, 0.0068).rotateX(0.18).translate(0, -0.0565, 0.1), mix(skin, "#6a2a26", 0.6));
      const long = cut === "bob" || cut === "long", hat = cut === "cap" || cut === "beanie", side = long ? -0.085 : 0.006, back = long ? -0.13 : -0.062, big = cut === "curly" ? 1.13 : long ? 1.09 : 1.045, hc = cut === "bald" ? tone(skin, 0.05) : hairC, y0 = cut === "bald" ? 0.092 : hat ? 0.045 : side;
      const lift = (f: number, j: number) => (j > 2 || cut === "bald" || hat ? 0 : (f > 0.25 ? (f - 0.25) * 1.33 * (0.082 - side) : 0) * (1 - j / 3) + (f < 0 ? -f * (back - side) * (1 - j / 3) : 0));
      const cap = egg(T, [[y0, 0.08 * big, 0.097 * big, -0.006], [Math.max(y0 + 0.004, 0.045), 0.082 * big, 0.099 * big, -0.008], [Math.max(y0 + 0.008, 0.082), 0.077 * big, 0.093 * big, -0.012], [0.116 + (big - 1) * 0.1, 0.056 * big, 0.069 * big, -0.016], [0.136 + (big - 1) * 0.16, 0.018, 0.024, -0.016]], 10, [false, true], lift);
      if (cut === "curly") { const a = cap.attributes.position; for (let j = 0; j < a.count; j++) { const m = 1 + 0.07 * Math.sin(j * 5.3) * Math.cos(j * 2.1); a.setXYZ(j, a.getX(j) * m, a.getY(j) * (1 + 0.03 * Math.sin(j * 3.7)), a.getZ(j) * m); } }
      on(cap, (_x, y) => tone(hc, y * 0.9 - 0.03));
      if (cut === "cap") on(new T.CylinderGeometry(0.075, 0.08, 0.008, 9, 1, false, -1.35, 2.7).rotateX(0.16).translate(0, 0.05, 0.075), hc);
      if (cut === "bun") on(new T.SphereGeometry(0.042, 9, 6).translate(0, 0.105, -0.085), hc);
      if (cut === "long") on(egg(T, [[-0.24, 0.06, 0.026, -0.082], [-0.1, 0.084, 0.05, -0.062], [0.03, 0.08, 0.05, -0.05]], 8, [true, false]), tone(hc, -0.1));
      head = 0;

      // the arms: a sleeve, a forearm, a hand and what is in it
      for (const s of [-1, 1]) {
        const S: P3 = add(add(chest, up, -0.012), [s * 0.178 * w * bulk, 0, 0]), [el, wr] = bend(S, s < 0 ? q.R : q.L, 0.285, 0.255, (s < 0 ? q.poleR : q.poleL) ?? [s * 0.55, -1, -0.45]), fat = (kind === "coat" ? 1.2 : 1) * (0.5 + 0.5 * w), root = add(S, [s * -0.035, 0.022, 0]);
        const sleeve: Paint = (_x, y) => tone(col, -0.06 + Math.max(-0.1, (y - S[1]) * 0.12));
        if (bare) { put(pipe(T, [root, add(S, sub(el, S), 0.18), add(S, sub(el, S), 0.72)], [[0.052, 0.055], [0.062, 0.062], [0.066, 0.064]], 7, [0, 0, 1], [true, true]), sleeve); put(pipe(T, [add(S, sub(el, S), 0.6), el, wr], [[0.043, 0.043], [0.039, 0.039], [0.028, 0.026]], 6, [0, 0, 1]), tone(skin, -0.05)); }
        else put(pipe(T, [root, add(S, sub(el, S), 0.22), el, add(el, sub(wr, el), 0.96)], ([[0.052, 0.055], [0.06, 0.06], [0.05, 0.05], [0.036, 0.036]] as RR).map(([a, b]) => [a * fat, b * fat]) as RR, 7, [0, 0, 1], [true, true]), sleeve);
        const f = unit(sub(wr, el)); put(pipe(T, [wr, add(wr, f, 0.035), add(wr, f, 0.085), add(wr, f, 0.12)], [[0.025, 0.021], [0.036, 0.022], [0.034, 0.02], [0.014, 0.012]], 6, [1, 0, 0.3], [true, true]), tone(skin, -0.03));
        if (s < 0) this.thing(T, x, put, add(wr, f, 0.075));
      }
      // the legs
      for (const s of [-1, 1]) {
        const J: P3 = [s * 0.09 * w, hip[1] - 0.02, hip[2]], [kn, an] = bend(J, sits ? [s * 0.125, 0.085, 0.4 + s * 0.035] : [s * 0.105, 0.085, s * 0.04], 0.44, 0.44, sits ? [s * 0.12, 1, 0.7] : [s * 0.1, 0, 1]), mid = add(J, sub(kn, J), 0.55), shin = add(kn, sub(an, kn), 0.5), c = sits ? 0.082 : 0.086;
        if (x.shorts) {
          put(pipe(T, [add(J, [0, 0.05, 0]), J, add(J, sub(kn, J), 0.74)], [[0.08, 0.075], [0.092, 0.09], [0.096, 0.084]], 8, out, [true, true]), tone(legs, -0.04));
          put(pipe(T, [mid, kn, add(kn, sub(an, kn), 0.24)], [[0.068, 0.066], [0.054, 0.054], [0.05, 0.05]], 7, out), tone(skin, -0.08));
          put(pipe(T, [add(kn, sub(an, kn), 0.16), shin, an], [[0.054, 0.054], [0.054, 0.056], [0.038, 0.042]], 7, out), x.socks ?? col);
        } else put(pipe(T, [add(J, [0, 0.05, 0]), J, mid, kn, shin, an], [[0.078 * w, 0.075], [c * w, c * w], [0.074, 0.074], [0.061, 0.062], [0.055, 0.058], [0.05, 0.056]], 8, out, [true, false]), (_x, y) => tone(legs, Math.min(0, y * 0.12 - 0.12)));
        put(pipe(T, [add(an, [0, -0.03, -0.075]), add(an, [0, -0.035, 0]), add(an, [s * 0.008, -0.045, 0.09]), add(an, [s * 0.014, -0.055, 0.175])], [[0.03, 0.034], [0.042, 0.048], [0.046, 0.038], [0.028, 0.022]], 7, out, [true, true]), x.shoes ?? "#1a1a1c");
      }
    });
    const c = Math.cos(yaw), s = Math.sin(yaw); return [x.at[0] + (neck[0] * c + neck[2] * s) * k, x.at[1] + neck[1] * k, x.at[2] + (neck[2] * c - neck[0] * s) * k];
  }

  /** What is in his right hand. */
  private thing(T: any, x: Extra, put: (g: any, c: Paint) => void, g: P3) {
    const at = (geo: any, dx: number, dy: number, dz: number, c: Paint, rx = 0, ry = 0) => put(geo.rotateX(rx).rotateY(ry).translate(g[0] + dx, g[1] + dy, g[2] + dz), c), tube = (a: number, b: number, h: number, n = 9) => new T.CylinderGeometry(a, b, h, n), box = (a: number, b: number, c: number) => new T.BoxGeometry(a, b, c);
    switch (x.holds) {
      case "pint": at(tube(0.041, 0.033, 0.125), 0.02, 0.03, 0.03, x.tint ?? "#b4661c"); at(tube(0.042, 0.041, 0.024), 0.02, 0.104, 0.03, "#efe3c6"); break;
      case "mug": at(tube(0.041, 0.037, 0.09), 0.02, 0.02, 0.03, x.tint ?? "#e9e4d8"); at(tube(0.036, 0.036, 0.004), 0.02, 0.066, 0.03, "#6d4528"); break;
      case "bottle": at(tube(0.03, 0.032, 0.17), 0.02, 0.03, 0.03, x.tint ?? "#cfe0e6"); at(tube(0.014, 0.022, 0.045, 8), 0.02, 0.135, 0.03, "#2f6fb0"); break;
      case "phone": at(box(0.075, 0.15, 0.009), 0.025, 0.055, 0.035, DARK, -0.25); at(new T.PlaneGeometry(0.066, 0.138), 0.025, 0.055, 0.0285, x.tint ?? "#bcd3ea", 0.25, Math.PI); break;
      case "pad": at(box(0.13, 0.19, 0.012), 0.12, -0.035, 0.045, x.tint ?? "#efece2", -1.05); at(tube(0.004, 0.004, 0.14, 5), 0.015, 0.03, 0.02, DARK, 0.5); break;
      case "paper": at(box(0.3, 0.38, 0.006), 0.13, 0.08, 0.02, x.tint ?? "#dcd6c6", -0.45); break;
      case "fork": at(box(0.008, 0.006, 0.16), 0.02, 0.012, 0.06, "#c9ccd1", -0.2); at(box(0.026, 0.022, 0.03), 0.02, 0.03, 0.145, x.tint ?? "#8a4a26", -0.2); break;
      case "camera": at(box(0.15, 0.1, 0.075), 0.075, 0.04, 0.02, DARK); at(tube(0.041, 0.036, 0.15, 11), 0.075, 0.04, 0.125, "#26272b", Math.PI / 2); at(tube(0.034, 0.034, 0.004, 11), 0.075, 0.04, 0.202, "#5a6c86", Math.PI / 2); break;
      case "ball": at(new T.SphereGeometry(0.11, 12, 8), 0.12, 0.02, 0.06, "#e4e1d8"); break;
      case "towel": at(box(0.17, 0.3, 0.03), 0.03, -0.12, 0.03, x.tint ?? "#d8d4c8"); break;
      case "mop": at(tube(0.012, 0.012, 1.5, 6), 0.02, -0.28, 0.14, "#a5794a", -0.32); at(tube(0.05, 0.13, 0.12), 0.02, -0.97, 0.37, "#c9c4b4"); break;
      default: break;
    }
  }
}
