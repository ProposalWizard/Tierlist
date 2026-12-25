/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE PEOPLE WHO TURN UP. Fourteen of them at the Rec, all in one draw: coats, hoods, a flat cap, an umbrella, mugs,
 * a lad on his phone, somebody's little sister. Each stands his own way (hands in pockets, arms folded, a hand up
 * against the rain), shifts his weight, and has a second pair of arms, up in the air, for when one goes in. Nobody
 * stands with his arms hanging.
 *
 * Everybody is built facing +z with his feet at 0, about 300 triangles, then put in his place.
 */
import type { StyleKit } from "../../style3d/kit";
import { loftGeo, tone, type P3 } from "../../cutscene/storyOutKit";

export type Pose = "pockets" | "folded" | "mug" | "brolly" | "phone" | "hips" | "behind" | "call";
export interface Fan {
  x: number; z: number; yaw: number;
  /** Metres. */
  h: number;
  pose: Pose;
  coat: string; legs: string; boots?: string; skin: string;
  /** What is on the head. */
  top: "hair" | "bald" | "beanie" | "cap" | "hood" | "bun";
  topColour?: string;
  /** Where the coat stops: a jacket at the hip, a parka, a long coat. */
  coatTo?: "hip" | "thigh" | "knee";
  scarf?: string;
  brolly?: string;
  /** Rounder. */
  wide?: number;
}

/** Rings of an egg-shaped tube: [y, half width, half depth, z, x]. */
type Ring = [number, number, number, number?, number?];
function rings(T: any, list: Ring[], sides: number, caps = true) {
  return loftGeo(T, [...list].sort((a, b) => a[0] - b[0]).map(([y, rx, rz, z = 0, x = 0]) => Array.from({ length: sides }, (_, i) => { const a = (-i / sides) * Math.PI * 2; return [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz] as P3; })), caps);
}
/** A sleeve, a trouser leg: a tapering tube from a to b. */
function limb(T: any, a: P3, b: P3, ra: number, rb: number, sides = 6, caps = false) {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A).normalize();
  const u = new T.Vector3(Math.abs(d.y) > 0.8 ? 1 : 0, Math.abs(d.y) > 0.8 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u);
  const ring = (p: any, r: number): P3[] => Array.from({ length: sides }, (_, i) => { const k = (i / sides) * Math.PI * 2, q = p.clone().addScaledVector(u, Math.cos(k) * r).addScaledVector(v, Math.sin(k) * r); return [q.x, q.y, q.z]; });
  return loftGeo(T, [ring(A, ra), ring(B, rb)], caps);
}

/** What each point does: 0 the body, 1 his arms as he stands, 2 his arms in the air. */
type Set = 0 | 1 | 2;
type Put = (geo: any, colour: string | ((y: number, nz: number) => string), set?: Set, pivot?: P3) => void;

function person(T: any, f: Fan, put: Put, low: boolean) {
  const w = f.wide ?? 1, n = low ? 7 : 9, c = f.coat, boots = f.boots ?? "#1d1c1b", hem = f.coatTo === "knee" ? 0.5 : f.coatTo === "hip" ? 0.86 : 0.68;
  const under = (hex: string) => (y: number) => tone(hex, y < 0.75 ? -0.16 : y > 1.38 ? 0.05 : 0);
  // boots and legs, one foot a little in front: nobody stands to attention
  for (const s of [-1, 1]) {
    const x = s * 0.095 * w, z = s * 0.045;
    put(limb(T, [x * 1.12, 0.09, z], [x, Math.max(0.86, hem + 0.1), 0], 0.056, 0.083 * w, 6), f.legs);
    const b = new T.BoxGeometry(0.095, 0.1, 0.26); b.translate(x * 1.15, 0.05, z + 0.045); put(b, boots);
  }
  // the coat
  put(rings(T, [[hem, 0.2 * w, 0.15 * w], [(hem + 1.0) / 2 + 0.05, 0.195 * w, 0.148 * w], [1.05, 0.192 * w, 0.142 * w], [1.27, 0.212 * w, 0.14 * w, 0.004], [1.405, 0.192 * w, 0.112, 0], [1.475, 0.1, 0.085, 0.004], [1.52, 0.07, 0.068, 0.008]], n), under(c));
  // the face, then whatever is on top of it
  put(rings(T, [[1.5, 0.05, 0.054, 0.012], [1.565, 0.071, 0.084, 0.018], [1.64, 0.079, 0.096, 0.016], [1.715, 0.074, 0.088, 0.008], [1.77, 0.034, 0.04, 0.004]], n - 1), f.skin);
  const hc = f.topColour ?? "#33261c";
  if (f.top === "hair") put(rings(T, [[1.605, 0.081, 0.07, -0.032], [1.69, 0.088, 0.1, -0.012], [1.75, 0.076, 0.09, -0.004], [1.79, 0.03, 0.036, -0.002]], n - 1), hc);
  if (f.top === "bun") { put(rings(T, [[1.56, 0.078, 0.062, -0.036], [1.69, 0.087, 0.098, -0.014], [1.755, 0.07, 0.084, -0.006], [1.785, 0.03, 0.034]], n - 1), hc); const b = new T.SphereGeometry(0.045, 6, 5); b.translate(0, 1.755, -0.088); put(b, hc); }
  if (f.top === "beanie") { put(rings(T, [[1.67, 0.09, 0.106, -0.002], [1.705, 0.092, 0.108, -0.002], [1.76, 0.08, 0.092, -0.006], [1.81, 0.036, 0.04, -0.01]], n - 1), (y) => tone(hc, y < 1.71 ? 0.12 : 0)); }
  if (f.top === "cap") { put(rings(T, [[1.69, 0.092, 0.112, 0], [1.735, 0.1, 0.12, 0.004], [1.765, 0.07, 0.085, -0.004]], n - 1), hc); const p = new T.BoxGeometry(0.13, 0.016, 0.07); p.rotateX(0.2); p.translate(0, 1.692, 0.13); put(p, tone(hc, -0.25)); put(rings(T, [[1.6, 0.082, 0.05, -0.04], [1.69, 0.088, 0.09, -0.02]], n - 2, false), "#8f8a83"); }
  if (f.top === "hood") put(rings(T, [[1.44, 0.115, 0.1, -0.03], [1.55, 0.104, 0.104, -0.034], [1.66, 0.103, 0.112, -0.03], [1.755, 0.09, 0.1, -0.024], [1.82, 0.035, 0.045, -0.03]], n - 1), (y) => tone(c, y > 1.6 ? 0.05 : -0.06));
  else put(rings(T, [[1.42, 0.12, 0.06, -0.075], [1.49, 0.1, 0.052, -0.088], [1.54, 0.05, 0.03, -0.085]], 6), tone(c, -0.12)); // a hood, down
  if (f.scarf) put(rings(T, [[1.455, 0.088, 0.088, 0.012], [1.5, 0.095, 0.096, 0.014], [1.545, 0.077, 0.08, 0.014]], n - 1, false), f.scarf);

  // ── his arms ──
  const S = (s: number): P3 => [s * 0.2 * w, 1.365, 0], slv = tone(c, -0.05), sh = 0.062, el = 0.052, wr = 0.044, hand = (p: P3, r = 0.042) => { const g = new T.SphereGeometry(r, 6, 5); g.translate(...p); return g; };
  const arm = (s: number, e: P3, h: P3, set: Set, show = true) => { const a = S(s); put(limb(T, a, e, sh, el, 6), slv, set, a); put(limb(T, e, h, el, wr, 6), slv, set, a); if (show) put(hand([h[0] + (h[0] - e[0]) * 0.13, h[1] + (h[1] - e[1]) * 0.13, h[2] + (h[2] - e[2]) * 0.13]), f.skin, set, a); };
  const P: Record<Pose, () => void> = {
    pockets: () => { for (const s of [-1, 1]) arm(s, [s * 0.31 * w, 1.1, -0.05], [s * 0.2 * w, 0.93, 0.115], 1, false); },
    folded: () => { arm(-1, [-0.27 * w, 1.1, 0.1], [0.1, 1.17, 0.2], 1); arm(1, [0.27 * w, 1.12, 0.08], [-0.1, 1.205, 0.175], 1); },
    mug: () => { arm(-1, [-0.31 * w, 1.1, -0.05], [-0.2 * w, 0.93, 0.115], 1, false); arm(1, [0.26 * w, 1.11, 0.05], [0.09, 1.31, 0.22], 1); const m = new T.CylinderGeometry(0.036, 0.03, 0.1, 7); m.translate(0.075, 1.36, 0.245); put(m, "#ece7da", 1, S(1)); },
    brolly: () => { arm(-1, [-0.31 * w, 1.1, -0.05], [-0.2 * w, 0.93, 0.115], 1, false); arm(1, [0.27 * w, 1.13, 0.07], [0.15, 1.32, 0.2], 1); },
    phone: () => { arm(-1, [-0.31 * w, 1.1, -0.05], [-0.2 * w, 0.93, 0.115], 1, false); arm(1, [0.25 * w, 1.1, 0.06], [0.1, 1.28, 0.25], 1); const m = new T.BoxGeometry(0.075, 0.15, 0.012); m.rotateX(-0.5); m.translate(0.09, 1.36, 0.285); put(m, "#20242a", 1, S(1)); },
    hips: () => { for (const s of [-1, 1]) arm(s, [s * 0.4 * w, 1.13, -0.05], [s * 0.21 * w, 0.99, 0.05], 1); },
    behind: () => { for (const s of [-1, 1]) arm(s, [s * 0.29 * w, 1.1, -0.1], [s * 0.05, 0.97, -0.19], 1); },
    call: () => { for (const s of [-1, 1]) arm(s, [s * 0.31 * w, 1.33, 0.16], [s * 0.085, 1.565, 0.17], 1); },
  };
  P[f.pose]();
  // one in: both arms up (the umbrella's owner, one)
  for (const s of [-1, 1]) { if (f.pose === "brolly" && s > 0) continue; arm(s, [s * 0.36 * w, 1.56, 0.02], [s * 0.3 * w, 1.86, 0.06], 2); }
  if (f.brolly) {
    const N = 8, R = 0.62, Y = 1.98, q = (i: number, r: number, y: number): P3 => { const a = (i / N) * Math.PI * 2 + 0.2; return [0.1 + Math.cos(a) * r, y, 0.12 + Math.sin(a) * r]; };
    for (const under of [false, true]) for (let i = 0; i < N; i++) {
      const g = new T.BufferGeometry(), y = under ? -0.012 : 0, a = q(i, R, Y + y), b = q(i + 1, R, Y + y), m = q(i, R * 0.55, Y + 0.14 + y), k = q(i + 1, R * 0.55, Y + 0.14 + y), t: P3 = [0.1, Y + 0.2 + y, 0.12];
      g.setAttribute("position", new T.Float32BufferAttribute([...a, ...b, ...k, ...m, ...t], 3)); g.setIndex(under ? [0, 1, 2, 0, 2, 3, 3, 2, 4] : [0, 2, 1, 0, 3, 2, 3, 4, 2]); g.computeVertexNormals();
      put(g, tone(i % 2 ? f.brolly : tone(f.brolly, 0.5), under ? -0.45 : 0));
    }
    put(limb(T, [0.13, 1.18, 0.21], [0.1, Y + 0.24, 0.12], 0.009, 0.009, 4), "#8d9194");
  }
}

export interface Crowd { mesh: any; /** 0 watching .. 1 it has gone in */ update(t: number, cheer: number): void; dispose(): void; tris: number }

/** Everybody, one draw. Light: the sun and the sky of the place, as the grass has it. */
export function crowdMesh(T: any, kit: StyleKit, fans: Fan[], low = false): Crowd {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], who: number[] = [], piv: number[] = [], ix: number[] = [], c = new T.Color(), M = new T.Matrix4(), v = new T.Vector3(), m3 = new T.Matrix3();
  fans.forEach((f, k) => {
    const s = f.h / 1.8;
    M.compose(new T.Vector3(f.x, 0, f.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), f.yaw), new T.Vector3(s, s, s)); m3.getNormalMatrix(M);
    const phase = ((k * 0.618 + 0.13) % 1) * 6.283;
    person(T, f, (g, colour, set = 0, pivot = [0, 0, 0]) => {
      const P = g.attributes.position, N = g.attributes.normal, b = pos.length / 3, p = v.set(...pivot).applyMatrix4(M).toArray() as P3;
      for (let i = 0; i < P.count; i++) {
        const y = P.getY(i); c.set(typeof colour === "string" ? colour : colour(y, N.getZ(i)));
        // darker towards the ground: the only shade a grey day has
        const k2 = 0.72 + 0.28 * Math.min(1, y / 1.1);
        v.set(P.getX(i), y, P.getZ(i)).applyMatrix4(M); pos.push(v.x, v.y, v.z);
        v.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(m3).normalize(); nor.push(v.x, v.y, v.z);
        col.push(c.r * k2, c.g * k2, c.b * k2); who.push(phase, set, s); piv.push(p[0], p[1], p[2]);
      }
      const I = g.index; for (let i = 0; i < (I ? I.count : P.count); i++) ix.push(b + (I ? I.getX(i) : i));
      g.dispose();
    }, low);
  });
  const g = new T.BufferGeometry();
  for (const [k, a, n] of [["position", pos, 3], ["normal", nor, 3], ["color", col, 3], ["aW", who, 3], ["aV", piv, 3]] as [string, number[], number][]) g.setAttribute(k, new T.Float32BufferAttribute(a, n));
  g.setIndex(pos.length / 3 > 65535 ? new T.Uint32BufferAttribute(ix, 1) : new T.Uint16BufferAttribute(ix, 1));
  const u = { uT: { value: 0 }, uCheer: { value: 0 } }, m = kit.mat("#ffffff", { rough: 0.9 });
  m.vertexColors = true;
  m.onBeforeCompile = (sh: any) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `attribute vec3 aW, aV;\nuniform float uT, uCheer;\n${sh.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
  float cUp = smoothstep(0.18, 0.5, uCheer * (0.75 + 0.25 * sin(aW.x * 5.0)));
  float cShow = aW.y < 0.5 ? 1.0 : aW.y < 1.5 ? 1.0 - cUp : cUp;
  transformed = mix(aV, transformed, cShow);
  float cY = transformed.y;
  // weight from one foot to the other; then off the floor
  transformed.x += sin(uT * (0.5 + 0.13 * sin(aW.x)) + aW.x) * 0.014 * cY;
  transformed.z += sin(uT * 0.41 + aW.x * 1.7) * 0.011 * cY;
  transformed.x += cUp * step(1.5, aW.y) * sin(uT * 11.0 + aW.x) * 0.05 * max(0.0, cY - 1.35 * aW.z);
  transformed.y += cUp * abs(sin(uT * (6.4 + 0.9 * sin(aW.x * 3.0)) + aW.x)) * 0.17 * aW.z;`);
  };
  m.customProgramCacheKey = () => "story-match-crowd";
  const mesh = new T.Mesh(g, m); mesh.name = "crowd"; mesh.castShadow = false; mesh.receiveShadow = false;
  // a jump and two raised arms outside the box it was built in
  g.computeBoundingSphere(); g.boundingSphere.radius += 1;
  return { mesh, tris: ix.length / 3, update(t, cheer) { u.uT.value = t; u.uCheer.value = cheer; }, dispose() { g.dispose(); m.dispose(); } };
}
