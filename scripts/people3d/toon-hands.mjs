#!/usr/bin/env node
/**
 * THE ONE HAND every Style A body wears (25 Dec 2026).
 *
 * The generated bodies came with 34 different hands: thumbs that carried no weight at all (so no grip ever
 * closed), fingers grown together, torn tips. This takes each packed body file, cuts its own hand off at the
 * wrist, and joins on one clean hand made here: four separate fingers and a thumb, three real joints each, in the
 * size, the place and the direction of the hand it replaces (RUL-3D-006: people never change size). The skin is
 * the wrist's own colour out of the body's own picture, so every tone, glove and tape still paints it.
 *
 * It also writes what the game poses the hand from (people3d.ts poseFingers): the finger and thumb bones moved
 * into the new fingers, their weights, and the file's `fingers` notes (which way each finger bends).
 *
 *   thumb: `axis` closes it across the fingers, `swing` (+) brings it round in front of the palm.
 *
 * Run it on a body straight after it is built (build_toon_bodies.py, reshape_heads.mjs, the women's and kids'
 * builds), then pack:
 *   node scripts/people3d/toon-hands.mjs --tools=<dir> star/people3d/toon-p3.glb …
 *   node scripts/perf3d/shrink-models.mjs --tools=<dir> star/people3d/toon-p3.glb …
 * No names: all 17 bodies. --out=<dir> writes elsewhere (a try). A body that already has the hand is skipped
 * (--again does it again).
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = new URL("../../", import.meta.url).pathname;
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const req = createRequire(path.join(path.resolve(opt("tools") ?? process.env.SHRINK_TOOLS ?? ROOT), "noop.js"));
const { NodeIO } = req("@gltf-transform/core");
const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer");
const sharp = req("sharp");

/** Lengths are in hand lengths (wrist joint to the middle fingertip). a: towards the fingertips, p: out of the
 *  palm, t: towards the thumb. Each finger: its knuckle, how it fans out (degrees), its length from the knuckle,
 *  its half width at the root, the middle joint and the last joint. */
const SHAPES = {
  man: {
    fingers: {
      Index: { at: [0.485, -0.012, 0.176], fan: 2, len: 0.435, w: [0.065, 0.061, 0.055] },
      Middle: { at: [0.5, -0.016, 0.056], fan: 0, len: 0.495, w: [0.066, 0.062, 0.056] },
      Ring: { at: [0.48, -0.006, -0.066], fan: -4, len: 0.455, w: [0.063, 0.059, 0.053] },
      Little: { at: [0.44, 0.008, -0.178], fan: -9, len: 0.365, w: [0.057, 0.053, 0.048] },
    },
    thumb: { cmc: [0.12, 0.035, 0.13], mcp: [0.315, 0.062, 0.29], ip: [0.445, 0.06, 0.385], tip: [0.575, 0.045, 0.465], w: [0.084, 0.073, 0.067, 0.06] },
    back: 0.092, palm: 0.108, wrist: [0.135, 0.2],
  },
};
SHAPES.woman = scaleShape(SHAPES.man, { w: 0.86, thick: 0.9 });
SHAPES.kid = scaleShape(SHAPES.man, { w: 1.04, thick: 1.04, len: 0.94 });
SHAPES.broad = { ...scaleShape(SHAPES.woman, { w: 1.2, thick: 1.12, wide: 1.2 }), heel: 0.35, off: 0.5 };
/** w: finger thickness, thick: the palm's, len: the fingers' length, wide: the whole hand from side to side. */
function scaleShape(s, { w = 1, thick = 1, len = 1, wide = 1 }) {
  const f = {}, out = (v) => [v[0], v[1], v[2] * wide];
  for (const [k, v] of Object.entries(s.fingers)) f[k] = { ...v, at: out(v.at), len: v.len * len, w: v.w.map((x) => x * w) };
  const T = s.thumb;
  return { fingers: f, thumb: { cmc: out(T.cmc), mcp: out(T.mcp), ip: out(T.ip), tip: out(T.tip), w: T.w.map((x) => x * w) }, back: s.back * thick, palm: s.palm * thick, wrist: [s.wrist[0], s.wrist[1] * wide], side: (s.side ?? 1) * wide };
}

/** Where each body's own hand is cut (hand lengths past the wrist joint), and which hand it gets. `cuff`: the
 *  body wears a painted long sleeve: the hand comes out of the sleeve's closed end instead of joining the wrist. */
const BODIES = {
  ...Object.fromEntries(["toon-p1", "toon-p2", "toon-p3", "toon-p4", "toon-p5", "toon-p6", "toon-p7", "toon-p8", "toon-p9"].map((n) => [`star/people3d/${n}.glb`, { shape: "man", cut: 0.0 }])),
  "star/people3d/toon-mgr.glb": { shape: "man", cut: -0.08, cuff: true },
  "star/people3d/toon-mgr2.glb": { shape: "man", cut: -0.08, cuff: true },
  "star/people3d/toon-mgr3.glb": { shape: "man", cut: -0.08, cuff: true },
  "star/women3d/toon-w1.glb": { shape: "woman", cut: 0.0 },
  "star/women3d/toon-w2.glb": { shape: "broad", cut: -0.2 }, // (her old thumb grew out of the wrist itself)
  "star/women3d/toon-w3.glb": { shape: "woman", cut: 0.0 },
  "star/kids3d/toon-k1.glb": { shape: "kid", cut: 0.0 },
  "star/kids3d/toon-k2.glb": { shape: "kid", cut: 0.0 },
};
const FINGERS = ["Index", "Middle", "Ring", "Little"];

// ── small vectors ────────────────────────────────────────────────────────────
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => mul(a, 1 / (len(a) || 1));
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/** Triangles that share their winding, turned over together if they face `inside`. */
function faceOut(list, inside, at) {
  let s = 0;
  for (const [a, b, c] of list) { const A = at(a), B = at(b), C = at(c); s += dot(cross(sub(B, A), sub(C, A)), unit(sub(mul(add(add(A, B), C), 1 / 3), inside))); }
  return s >= 0 ? list : list.map(([a, b, c]) => [a, c, b]);
}

// ── the hand, in its own space (a, p, t) ─────────────────────────────────────
/** Points with their weights ([bone, weight] pairs; bones "Hand", "Index1" …) and triangles. */
function makeHand(S, wristLoop) {
  const pts = [], tris = [];
  const P = (pos, w) => { pts.push({ pos, w: Object.entries(w).filter(([, v]) => v > 0.001) }); return pts.length - 1; };
  /** A triangle turned to face away from `inside`. */
  const tri = (a, b, c, inside) => {
    const A = pts[a].pos, B = pts[b].pos, C = pts[c].pos;
    const n = cross(sub(B, A), sub(C, A)), m = mul(add(add(A, B), C), 1 / 3);
    if (dot(n, sub(m, inside)) >= 0) tris.push([a, b, c]); else tris.push([a, c, b]);
  };
  /** A whole band, every triangle wound the same way round, turned as one to face away from `inside`. */
  const band = (list, inside) => tris.push(...faceOut(list, inside, (i) => pts[i].pos));
  const strip = (A, B, inside) => { // two closed loops of the same length
    const n = A.length, out = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.push([A[i], A[j], B[j]], [A[i], B[j], B[i]]); }
    band(out, inside);
  };
  /** Two closed loops of different lengths, both given with an angle per point (same way round). */
  const zip = (A, ca, B, cb, inside) => {
    const norm = (x) => ((x % 1) + 1) % 1, out = [];
    const a = A.map((v, i) => ({ v, c: norm(ca[i]) })).sort((x, y) => x.c - y.c), b = B.map((v, i) => ({ v, c: norm(cb[i]) })).sort((x, y) => x.c - y.c);
    let i = 0, j = 0;
    // start the b loop at the point nearest a's first
    let best = 9, bj = 0;
    b.forEach((q, k) => { const d = Math.abs(norm(q.c - a[0].c + 0.5) - 0.5); if (d < best) { best = d; bj = k; } });
    const bs = [...b.slice(bj), ...b.slice(0, bj)];
    const un = (arr) => { let last = -9; return arr.map((q) => { let c = q.c; while (c < last - 1e-9) c += 1; last = c; return { v: q.v, c }; }); };
    const aa = un(a), bb = un(bs.map((q) => ({ ...q, c: q.c - a[0].c > 0.5 ? q.c - 1 : q.c })));
    while (i < aa.length || j < bb.length) {
      const a0 = aa[i % aa.length].v, b0 = bb[j % bb.length].v;
      const an = i < aa.length ? (i + 1 < aa.length ? aa[i + 1].c : aa[0].c + 1) : 99, bn = j < bb.length ? (j + 1 < bb.length ? bb[j + 1].c : bb[0].c + 1) : 99;
      if (an <= bn) { out.push([a0, aa[(i + 1) % aa.length].v, b0]); i++; } else { out.push([a0, bb[(j + 1) % bb.length].v, b0]); j++; }
    }
    band(out, inside);
  };

  // the fingers: a path (knuckle, middle joint, last joint, tip) and rings round it
  const info = {};
  const path3 = (f) => {
    const s = S.fingers[f], fan = (s.fan * Math.PI) / 180, curl = [0, 3, 6].map((d) => (d * Math.PI) / 180);
    const dir = (c) => [Math.cos(c) * Math.cos(fan), Math.sin(c), Math.cos(c) * Math.sin(fan)];
    const L = [0.47, 0.29, 0.24].map((k) => k * s.len);
    const j1 = s.at, j2 = add(j1, dir(curl[0]), L[0]), j3 = add(j2, dir(curl[1]), L[1]), tip = add(j3, dir(curl[2]), L[2]);
    return { j: [j1, j2, j3, tip], d: curl.map(dir), side: [-Math.sin(fan), 0, Math.cos(fan)], s };
  };
  const at = (F, u) => { // u: 0 knuckle .. 1 tip
    const cuts = [0, 0.47, 0.76, 1];
    const k = u < cuts[1] ? 0 : u < cuts[2] ? 1 : 2;
    const f = (u - cuts[k]) / (cuts[k + 1] - cuts[k]);
    const c = lerp(F.j[k], F.j[k + 1], f);
    // the direction turns over a joint, so a ring at a joint is not skewed
    const d = unit(lerp(F.d[Math.max(0, k - (f < 0.15 ? 1 : 0))], F.d[Math.min(2, k + (f > 0.85 ? 1 : 0))], f < 0.15 || f > 0.85 ? 0.5 : 1));
    return { c, d, q: unit(cross(F.side, d)[1] >= 0 ? cross(F.side, d) : mul(cross(F.side, d), -1)) };
  };
  const width = (w, u) => (u < 0.47 ? w[0] + (w[1] - w[0]) * (u / 0.47) : u < 0.76 ? w[1] + (w[2] - w[1]) * ((u - 0.47) / 0.29) : w[2]);
  // six points round a finger, from the thumb side through the palm side: t+, p+t+, p+t-, t-, p-t-, p-t+
  const ANG = [0, 60, 120, 180, 240, 300].map((d) => (d * Math.PI) / 180);
  const RINGS = [[0.25, 1.0], [0.4, 1.0], [0.55, 1.0], [0.75, 0.99], [0.9, 0.93], [0.975, 0.6]];
  const fw = (f, u) => { // weights along a finger
    const a = smooth(0.4, 0.56, u), b = smooth(0.68, 0.84, u);
    return { [`${f}1`]: 1 - a, [`${f}2`]: a - Math.min(a, b), [`${f}3`]: b };
  };
  for (const f of FINGERS) {
    const F = path3(f); info[f] = { ...F, rings: [] };
    for (let r = 0; r < RINGS.length; r++) {
      const [u, k] = RINGS[r], g = at(F, u), w = width(F.s.w, u) * k * 1.06, h = w * (0.96 - 0.1 * u);
      const ring = ANG.map((an, i) => {
        if (r === 0 && (i === 0 || i === 3)) return -1; // the webs: made once, between two fingers
        const pos = add(add(g.c, F.side, Math.cos(an) * w), g.q, Math.sin(an) * h);
        const W = fw(f, u);
        if (r === 0) { W[`${f}1`] = 0.88; W.Hand = 0.12; }
        return P(pos, W);
      });
      info[f].rings.push(ring); info[f][`c${r}`] = g;
    }
    const tipAt = at(F, 1);
    info[f].cap = P(F.j[3], fw(f, 1)); info[f].tipDir = tipAt.d;
  }
  // the webs between the fingers, and the two outer sides
  const sideOf = (f, sgn) => { const F = info[f], g = at(F, RINGS[0][0]); return add(g.c, F.side, sgn * width(F.s.w, 0.25) * 1.06); };
  for (let k = 0; k < 4; k++) {
    const f = FINGERS[k];
    if (k === 0) info[f].rings[0][0] = P(sideOf(f, 1), { [`${f}1`]: 0.85, Hand: 0.15 });
    if (k === 3) info[f].rings[0][3] = P(sideOf(f, -1), { [`${f}1`]: 0.85, Hand: 0.15 });
    if (k < 3) {
      const g = FINGERS[k + 1];
      const m = add(lerp(sideOf(f, -1), sideOf(g, 1), 0.5), [1, 0, 0], -0.018);
      info[f].rings[0][3] = info[g].rings[0][0] = P(m, { [`${f}1`]: 0.35, [`${g}1`]: 0.35, Hand: 0.3 });
    }
  }
  for (const f of FINGERS) {
    const F = info[f];
    for (let r = 0; r + 1 < F.rings.length; r++) strip(F.rings[r], F.rings[r + 1], lerp(F[`c${r}`].c, F[`c${r + 1}`].c, 0.5));
    const last = F.rings[F.rings.length - 1];
    for (let i = 0; i < 6; i++) tri(last[i], last[(i + 1) % 6], F.cap, F[`c${F.rings.length - 1}`].c);
  }

  // the palm: loops of ten (thumb side, four backs, little side, four palm sides back again)
  const loop = (st, backs, sl, palms) => [st, ...backs, sl, ...[...palms].reverse()];
  const cols = FINGERS.map((f) => S.fingers[f].at), wide = S.side ?? 1;
  const wr = mul([...wristLoop.centre, 0], S.off ?? 1); // where the wrist's own middle sits, off the joint (p, t)
  const M = loop(
    P([cols[0][0] - 0.03, 0.005, cols[0][2] + 0.07 * wide], { Hand: 0.92, Index1: 0.08 }),
    cols.map((c, i) => P([c[0] + 0.004, c[1] - S.back * [0.98, 1.02, 0.97, 0.86][i], c[2]], { Hand: 0.8, [`${FINGERS[i]}1`]: 0.2 })),
    P([cols[3][0] - 0.03, 0.012, cols[3][2] - 0.058 * wide], { Hand: 0.92, Little1: 0.08 }),
    cols.map((c, i) => P([c[0] - 0.045, c[1] + S.palm * [0.96, 0.9, 0.9, 0.9][i], c[2] * 0.99], { Hand: 0.94, [`${FINGERS[i]}1`]: 0.06 })),
  );
  const mix = (v, k) => [v[0], v[1] + wr[0] * k, v[2] + wr[1] * k];
  const N = loop(-1,
    cols.map((c, i) => P(mix([0.29 - i * 0.008, -S.back * [1.02, 1.12, 1.08, 0.94][i], c[2] * 0.93], 0.5), i === 0 ? { Hand: 0.85, Thumb1: 0.15 } : { Hand: 1 })),
    P(mix([0.255, 0.012, -0.222 * wide], 0.5), { Hand: 1 }),
    cols.map((c, i) => P(mix([0.27 - i * 0.008, S.palm * [1.18, 0.86, 0.88, 1.08][i], c[2] * 0.93], 0.5), i === 0 ? { Hand: 0.55, Thumb1: 0.45 } : i === 1 ? { Hand: 0.92, Thumb1: 0.08 } : { Hand: 1 })),
  );
  // the heel: between the wrist's own outline and the palm
  const heel = (ang) => { const e = [S.wrist[0] * Math.sin(ang), S.wrist[1] * Math.cos(ang)], o = wristLoop.radius(ang); const k = S.heel ?? 0.65; return [(1 - k) * e[0] + k * o[0], (1 - k) * e[1] + k * o[1]]; };
  const HA = [0, -48, -74, -106, -132, 180, 132, 106, 74, 48]; // round from the thumb side over the back, degrees (p up)
  const H = HA.map((d, i) => { const h = heel((d * Math.PI) / 180); return P([0.105, h[0] * (d > 0 && d < 180 ? 1.02 : 0.97) + wr[0], h[1] + wr[1]], i === 0 ? { Hand: 0.9, Thumb1: 0.1 } : i === 9 ? { Hand: 0.88, Thumb1: 0.12 } : { Hand: 1 }); });
  // M: 0 thumb side, 1-4 backs index..little, 5 little side, 6-9 palms little..index
  const mid = [0.3, 0, 0];
  // knuckles to webs: K goes round the outside of the four finger roots
  const R0 = FINGERS.map((f) => info[f].rings[0]); // [t+, p+t+, p+t-, t-, p-t-, p-t+]
  const K = [R0[0][0], ...R0.flatMap((r) => [r[5], r[4]]), R0[3][3], ...[...R0].reverse().flatMap((r) => [r[2], r[1]])];
  const Mc = [0, 0.09, 0.19, 0.31, 0.41, 0.5, 0.59, 0.69, 0.81, 0.91];
  const Kc = [0, 0.065, 0.115, 0.165, 0.215, 0.285, 0.335, 0.385, 0.435, 0.5, 0.565, 0.615, 0.665, 0.715, 0.785, 0.835, 0.885, 0.935];
  zip(M, Mc, K, Kc, [0.52, 0, 0]);
  for (let k = 0; k < 3; k++) { // the skin between two fingers, back and palm
    const a = R0[k], b = R0[k + 1], back = [0.4, 0, (cols[k][2] + cols[k + 1][2]) / 2];
    tri(a[4], b[5], a[3], back); tri(a[2], a[3], b[1], back);
  }
  const TH = new Set([9, 0]); // the two side faces the thumb grows out of
  for (let i = 0; i < 10; i++) { if (TH.has(i)) continue; const j = (i + 1) % 10; tri(M[i], M[j], N[j], mid); tri(M[i], N[j], N[i], mid); tri(N[i], N[j], H[j], [0.2, 0, 0]); tri(N[i], H[j], H[i], [0.2, 0, 0]); }

  // the thumb: grows out of [M side, M palm, N palm, H palm, H side, H back, N back, M back]
  const T = S.thumb;
  const d0 = unit(sub(T.tip, T.mcp));
  const e = unit(add([1, 0, -1.1], d0, -dot([1, 0, -1.1], d0))); // in the palm's plane, towards the fingers
  const pp = unit(add([0, 1, 0], d0, -d0[1]));
  const tiltA = (22 * Math.PI) / 180;
  const n0 = unit(add(mul(e, Math.cos(tiltA)), pp, Math.sin(tiltA))); // the way its pad faces
  const b0 = unit(add(mul(pp, Math.cos(tiltA)), e, -Math.sin(tiltA))); // its side that looks out of the palm
  const base = [M[0], M[9], N[9], H[9], H[0], H[1], N[1], M[1]];
  const ringT = (c, w, d, W, k = 0.9) => {
    const x = unit(add(n0, d, -dot(n0, d))), y = unit(add(b0, d, -dot(b0, d)));
    return ANG.map((an) => P(add(add(c, x, Math.cos(an) * w * k * 1.06), y, Math.sin(an) * w * 1.06), W));
  };
  const d1 = unit(sub(T.mcp, T.cmc)), d2 = unit(sub(T.ip, T.mcp)), d3 = unit(sub(T.tip, T.ip));
  const rT = [
    ringT(lerp(T.cmc, T.mcp, 0.84), T.w[0], unit(add(d1, d2)), { Thumb1: 0.88, Hand: 0.12 }, 0.96),
    ringT(lerp(T.mcp, T.ip, 0.3), T.w[1], d2, { Thumb1: 0.22, Thumb2: 0.78 }, 0.93),
    ringT(lerp(T.mcp, T.ip, 0.86), T.w[2], d2, { Thumb2: 0.72, Thumb3: 0.28 }, 0.9),
    ringT(lerp(T.ip, T.tip, 0.3), T.w[2] * 1.02, d3, { Thumb2: 0.08, Thumb3: 0.92 }, 0.86),
    ringT(lerp(T.ip, T.tip, 0.72), T.w[3], d3, { Thumb3: 1 }, 0.8),
    ringT(lerp(T.ip, T.tip, 0.93), T.w[3] * 0.6, d3, { Thumb3: 1 }, 0.8),
  ];
  const cT = [lerp(T.cmc, T.mcp, 0.84), lerp(T.mcp, T.ip, 0.3), lerp(T.mcp, T.ip, 0.86), lerp(T.ip, T.tip, 0.3), lerp(T.ip, T.tip, 0.72), lerp(T.ip, T.tip, 0.93)];
  zip(base, [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875], rT[0], [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6], lerp(T.cmc, T.mcp, 0.35));
  for (let r = 0; r + 1 < rT.length; r++) strip(rT[r], rT[r + 1], lerp(cT[r], cT[r + 1], 0.5));
  const capT = P(T.tip, { Thumb3: 1 });
  for (let i = 0; i < 6; i++) tri(rT[5][i], rT[5][(i + 1) % 6], capT, cT[5]);

  const bones = { Thumb1: T.cmc, Thumb2: T.mcp, Thumb3: T.ip };
  for (const f of FINGERS) for (let k = 0; k < 3; k++) bones[`${f}${k + 1}`] = info[f].j[k];
  // which way each finger bends: +axis closes it (towards the palm, for the thumb towards its pad)
  const bend = { thumb: { d: d3, axis: cross(d2, n0), swing: cross(d1, unit(add(b0, d1, -dot(b0, d1)))), len: len(sub(T.mcp, T.cmc)) + len(sub(T.ip, T.mcp)) + len(sub(T.tip, T.ip)), tip: len(sub(T.tip, T.ip)) } };
  for (const f of FINGERS) { const F = info[f]; bend[f.toLowerCase()] = { d: F.d[2], axis: cross(F.d[0], unit(add([0, 1, 0], F.d[0], -F.d[0][1]))), len: F.s.len, tip: 0.24 * F.s.len }; }
  return { pts, tris, heel: H, heelA: HA, bones, bend };
}

// ── one body ─────────────────────────────────────────────────────────────────
async function doBody(io, rel, src, dst) {
  const how = BODIES[rel];
  const doc = await io.read(src);
  const root = doc.getRoot(), scene = root.listScenes()[0], extras = structuredClone(scene.getExtras());
  if (extras.oneHand && !args.includes("--again")) return `${rel}: has the hand already`;
  if (extras.oneHand) throw new Error("--again needs the file from before the hand (git)");
  const node = root.listNodes().find((n) => n.getMesh() && n.getSkin()), prim = node.getMesh().listPrimitives()[0], skin = node.getSkin();
  const joints = skin.listJoints(), names = joints.map((j) => j.getName()), ji = Object.fromEntries(names.map((n, i) => [n, i]));
  const q = extras.quant;
  const get = (sem) => { const a = prim.getAttribute(sem), n = a.getCount(), k = a.getElementSize(), o = new Float64Array(n * k), el = []; for (let i = 0; i < n; i++) { a.getElement(i, el); for (let j = 0; j < k; j++) o[i * k + j] = el[j]; } return o; };
  const pos = get("POSITION"), nor = get("NORMAL"), uv = get("TEXCOORD_0"), jn = get("JOINTS_0"), wt = get("WEIGHTS_0");
  const nv = pos.length / 3;
  if (q) for (let i = 0; i < pos.length; i++) pos[i] = pos[i] * q.scale + q.offset[i % 3];
  // vertices as plain records: easy to cut and join
  const V = [];
  for (let i = 0; i < nv; i++) {
    const w = []; let s = 0;
    for (let k = 0; k < 4; k++) if (wt[i * 4 + k] > 0) { w.push([jn[i * 4 + k], wt[i * 4 + k]]); s += wt[i * 4 + k]; }
    V.push({ p: [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], n: unit([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]), u: [uv[i * 2], uv[i * 2 + 1]], w: w.map(([j, x]) => [j, x / s]) });
  }
  let T = []; { const ix = prim.getIndices().getArray(); for (let i = 0; i < ix.length; i += 3) T.push([ix[i], ix[i + 1], ix[i + 2]]); }
  const t0 = T.length;
  // the bind matrices, in metres again (dequantize() in people3d.ts, backwards)
  const ibm = Float64Array.from(skin.getInverseBindMatrices().getArray());
  if (q) for (let m = 0; m < ibm.length; m += 16) {
    const M = ibm.slice(m, m + 16), s = q.scale, o = q.offset, Di = [1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, 1 / s, 0, -o[0] / s, -o[1] / s, -o[2] / s, 1];
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let v = 0; for (let k = 0; k < 4; k++) v += M[k * 4 + r] * Di[c * 4 + k]; ibm[m + c * 4 + r] = v; }
  }
  const world = {}; // each bone's rest matrix (rotation part and place), from its bind matrix
  names.forEach((n, i) => { world[n] = invRigid(ibm.slice(i * 16, i * 16 + 16)); });
  // his own picture: the skin near the wrist gives the new hand its colour
  const mat = prim.getMaterial();
  const img = async (t) => { const { data, info } = await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height, c: info.channels }; };
  const pic = await img(mat.getBaseColorTexture()), msk = mat.getOcclusionTexture() ? await img(mat.getOcclusionTexture()) : null;
  const px = (I, u, v) => { const x = Math.min(I.w - 1, Math.max(0, Math.round(u * I.w - 0.5))), y = Math.min(I.h - 1, Math.max(0, Math.round(v * I.h - 0.5))), k = (y * I.w + x) * I.c; return [I.data[k], I.data[k + 1], I.data[k + 2]]; };
  const isSkin = (u) => !msk || px(msk, u[0], u[1])[1] > 200;
  const handOf = new Set(names.map((n, i) => (/Hand/.test(n) ? i : -1)));
  const oldHands = median(V.filter((v) => v.w.reduce((s, [j, x]) => s + (handOf.has(j) ? x : 0), 0) > 0.9 && isSkin(v.u)).map((v) => px(pic, v.u[0], v.u[1])));
  const log = [];

  for (const [side, pre] of [["L", "Left"], ["R", "Right"]]) {
    const hh = extras.hands[side], L = hh.len, W = extras.joints[`${pre}Hand`];
    // the file's own hand direction was measured over the whole old hand, thumb and all: 10 to 16° off the forearm where
    // its knuckles were 3 to 13° (w2's 34°, a round, thick hand). At rest a hand goes on from the arm: within 8°, and the file told
    { const F = unit(sub(W, extras.joints[`${pre}ForeArm`])), g = Math.acos(Math.min(1, dot(unit(hh.along), F))) * 57.2958;
      if (g > 8) { const ax = unit(cross(hh.along, F)), r = (g - 8) / 57.2958, turn = (v) => add(add(mul(v, Math.cos(r)), cross(ax, v), Math.sin(r)), ax, dot(ax, v) * (1 - Math.cos(r))); for (const k of ["along", "palm", "thumb"]) hh[k] = turn(hh[k]).map((x) => +x.toFixed(4)); } }
    const A = unit(hh.along), Pn = unit(add(hh.palm, A, -dot(hh.palm, A)));
    let Th = unit(cross(A, Pn)); const flip = dot(Th, hh.thumb) < 0; if (flip) Th = mul(Th, -1);
    const local = (v) => { const d = sub(v, W); return [dot(d, A) / L, dot(d, Pn) / L, dot(d, Th) / L]; };
    const out = (v) => add(add(add(W, A, v[0] * L), Pn, v[1] * L), Th, v[2] * L);
    const dirOut = (v) => unit(add(add(mul(A, v[0]), Pn, v[1]), Th, v[2]));
    const armJ = new Set(names.map((n, i) => (n.startsWith(`${pre}Hand`) || n === `${pre}ForeArm` ? i : -1)));
    const isArm = V.map((v) => v.w.reduce((s, [j, x]) => s + (armJ.has(j) ? x : 0), 0) > 0.5);
    const a = V.map((v, i) => (isArm[i] ? local(v.p)[0] : -9));
    // 1. cut his own hand off at the wrist: whole triangles past the cut go, the ones across it are cut through
    const cut = how.cut, keep = [], edge = [], made = new Map();
    const onEdge = (i, j) => {
      const k = i < j ? `${i}_${j}` : `${j}_${i}`;
      if (made.has(k)) return made.get(k);
      const f = (cut - a[i]) / (a[j] - a[i]), x = V[i], y = V[j], w = new Map();
      for (const [b, v] of x.w) w.set(b, (w.get(b) ?? 0) + v * (1 - f)); for (const [b, v] of y.w) w.set(b, (w.get(b) ?? 0) + v * f);
      // whatever was a finger's or the hand's share here belongs to the hand
      const hand = ji[`${pre}Hand`]; let hs = 0; for (const [b, v] of [...w]) if (names[b].startsWith(`${pre}Hand`)) { hs += v; w.delete(b); } if (hs > 0) w.set(hand, hs);
      const top = [...w].sort((m, n) => n[1] - m[1]).slice(0, 4), s = top.reduce((m, r) => m + r[1], 0);
      V.push({ p: lerp(x.p, y.p, f), n: unit(lerp(x.n, y.n, f)), u: [x.u[0] + (y.u[0] - x.u[0]) * f, x.u[1] + (y.u[1] - x.u[1]) * f], w: top.map(([b, v]) => [b, v / s]) });
      a.push(cut); isArm.push(true); made.set(k, V.length - 1); return V.length - 1;
    };
    for (const t of T) {
      const inn = t.map((i) => a[i] <= cut), k = inn.filter(Boolean).length;
      if (!t.every((i) => isArm[i])) { keep.push(t); continue; }
      if (k === 3) { keep.push(t); continue; }
      if (k === 0) continue;
      const r = k === 1 ? inn.indexOf(true) : inn.indexOf(false); // the odd one out
      const x = t[r], y = t[(r + 1) % 3], z = t[(r + 2) % 3], xy = onEdge(x, y), xz = onEdge(x, z);
      if (k === 1) keep.push([x, xy, xz]); else { keep.push([xy, y, z]); keep.push([xy, z, xz]); }
      edge.push([xy, xz]);
    }
    // 2. the cut's outline, joined up by place (the picture's seams doubled some points)
    const key = (v) => v.map((x) => Math.round(x * 20000)).join(",");
    const nodeAt = new Map(), nb = new Map();
    for (const i of edge.flat()) if (!nodeAt.has(key(V[i].p))) nodeAt.set(key(V[i].p), i);
    for (const [x, y] of edge) { const kx = key(V[x].p), ky = key(V[y].p); if (kx === ky) continue; for (const [m, n] of [[kx, ky], [ky, kx]]) { if (!nb.has(m)) nb.set(m, new Set()); nb.get(m).add(n); } }
    const loops = [], seen = new Set();
    for (const k of nb.keys()) { if (seen.has(k)) continue; const path = []; let c = k; while (c && !seen.has(c)) { seen.add(c); path.push(c); c = [...nb.get(c)].find((n) => !seen.has(n)); } loops.push(path.map((p) => nodeAt.get(p))); }
    const per = (l) => l.reduce((s, v, i) => s + len(sub(V[v].p, V[l[(i + 1) % l.length]].p)), 0);
    loops.sort((x, y) => per(y) - per(x));
    let ring = loops[0];
    const pt = (v) => { const l = local(V[v].p); return [l[1], l[2]]; };
    const c0 = ring.map(pt).reduce((s, x) => [s[0] + x[0] / ring.length, s[1] + x[1] / ring.length], [0, 0]);
    // fewer, even points round the wrist: every old point goes to the nearest kept one (the forearm's end follows)
    const angOf = (v) => { const x = pt(v); return Math.atan2(x[0] - c0[0], x[1] - c0[1]); };
    ring = [...ring].sort((x, y) => angOf(x) - angOf(y));
    const N = how.cuff ? ring.length : Math.min(14, ring.length), kept = [];
    if (N < ring.length) {
      for (let k = 0; k < N; k++) { const want = -Math.PI + ((k + 0.5) * 2 * Math.PI) / N; let b = ring[0], bd = 9; for (const v of ring) { const d = Math.abs(((angOf(v) - want + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (d < bd) { bd = d; b = v; } } if (!kept.includes(b)) kept.push(b); }
      const move = new Map();
      for (const v of made.values()) { if (!loops[0].some((x) => key(V[x].p) === key(V[v].p))) continue; let b = kept[0], bd = 9; for (const k of kept) { const d = len(sub(V[k].p, V[v].p)); if (d < bd) { bd = d; b = k; } } move.set(v, b); }
      for (const [v, b] of move) if (v !== b) { V[v].p = V[b].p; V[v].n = V[b].n; V[v].w = V[b].w; }
    } else kept.push(...ring);
    // 3. the new hand
    const loopR = kept.map((v) => { const x = pt(v); return { an: Math.atan2(x[0] - c0[0], x[1] - c0[1]), x: [x[0] - c0[0], x[1] - c0[1]] }; });
    const S = SHAPES[how.shape];
    const radius = how.cuff ? (an) => [S.wrist[0] * Math.sin(an), S.wrist[1] * Math.cos(an)] : (an) => { // the wrist's own outline at an angle
      let best = null; const u = [Math.sin(an), Math.cos(an)];
      for (let i = 0; i < loopR.length; i++) { const x = loopR[i].x, y = loopR[(i + 1) % loopR.length].x, ex = y[0] - x[0], ey = y[1] - x[1], den = u[0] * ey - u[1] * ex; if (Math.abs(den) < 1e-9) continue; const r = (x[0] * ey - x[1] * ex) / den, s = (x[0] * u[1] - x[1] * u[0]) / den; if (r > 0 && s >= -1e-6 && s <= 1 + 1e-6 && (!best || r > best)) best = r; }
      const r = best ?? S.wrist[1]; return [u[0] * r, u[1] * r];
    };
    const hand = makeHand(S, { centre: how.cuff ? [0, 0] : c0, radius });
    // its colour: the evenest skin in his own picture that is closest to the skin round the wrist
    const skinC = how.cuff ? oldHands : median(V.filter((v, i) => isArm[i] && a[i] > cut - 0.35 && a[i] < cut + 0.02 && isSkin(v.u)).map((v) => px(pic, v.u[0], v.u[1])));
    let bestU = null, bs = 1e9;
    for (let i = 0; i < nv; i++) {
      if (!isSkin(V[i].u)) continue;
      const near = isArm[i] ? 0 : 6; let s = 0, m = [0, 0, 0], cs = [], ok = true;
      for (let dy = -3; dy <= 3 && ok; dy += 3) for (let dx = -3; dx <= 3; dx += 3) { const u = [V[i].u[0] + dx / pic.w, V[i].u[1] + dy / pic.h]; if (!isSkin(u)) { ok = false; break; } const c = px(pic, u[0], u[1]); cs.push(c); m = add(m, c, 1 / 9); }
      if (!ok) continue;
      for (const c of cs) s += len(sub(c, m)) / 9;
      const score = len(sub(m, skinC)) + 1.5 * s + near; if (score < bs) { bs = score; bestU = V[i].u; }
    }
    const first = V.length, hi = ji[`${pre}Hand`];
    for (const pnt of hand.pts) V.push({ p: out(pnt.pos), n: [0, 0, 0], u: bestU, w: pnt.w.map(([b, x]) => [b === "Hand" ? hi : ji[`${pre}Hand${b}`], x]) });
    const nt = hand.tris.map((t) => { const x = t.map((i) => i + first); return flip ? [x[0], x[2], x[1]] : x; });
    // 4. join it to the wrist (or close the sleeve and let the hand come out of it)
    const ringOut = [];
    const orient = (t, inside) => { const [x, y, z] = t.map((i) => V[i].p), n = cross(sub(y, x), sub(z, x)); return dot(n, sub(mul(add(add(x, y), z), 1 / 3), inside)) >= 0 ? t : [t[0], t[2], t[1]]; };
    if (!how.cuff) {
      for (const v of kept) { V.push({ p: V[v].p, n: [0, 0, 0], u: bestU, w: V[v].w, skinN: V[v].n }); ringOut.push(V.length - 1); }
      const ang = (i) => { const l = local(V[i].p); return Math.atan2(l[1] - c0[0], l[2] - c0[1]); };
      const X = ringOut.map((i) => [i, ang(i)]).sort((x, y) => x[1] - y[1]), Y = hand.heel.map((i) => [i + first, ang(i + first)]).sort((x, y) => x[1] - y[1]);
      const inside = out([cut + 0.05, c0[0], c0[1]]);
      let i = 0, j = 0; const join = []; // zip the two loops round
      const X2 = X.map((x) => x[1]), Y2 = Y.map((y) => y[1]);
      while (i < X.length || j < Y.length) {
        const xn = i < X.length ? (i + 1 < X.length ? X2[i + 1] : X2[0] + 2 * Math.PI) : 99, yn = j < Y.length ? (j + 1 < Y.length ? Y2[j + 1] : Y2[0] + 2 * Math.PI) : 99;
        const x0 = X[i % X.length][0], y0 = Y[j % Y.length][0];
        if (xn <= yn) { join.push([x0, X[(i + 1) % X.length][0], y0]); i++; } else { join.push([x0, Y[(j + 1) % Y.length][0], y0]); j++; }
      }
      nt.push(...faceOut(join, inside, (v) => V[v].p));
    } else {
      // the hand's own wrist goes back into the sleeve
      const back = hand.heel.map((i) => { const l = local(V[i + first].p); V.push({ p: out([cut - 0.1, l[1] * 0.96, l[2] * 0.96]), n: [0, 0, 0], u: bestU, w: [[hi, 1]] }); return V.length - 1; });
      const inside = out([cut, 0, 0]);
      for (let i = 0; i < back.length; i++) { const j = (i + 1) % back.length; nt.push(orient([hand.heel[i] + first, hand.heel[j] + first, back[j]], inside)); nt.push(orient([hand.heel[i] + first, back[j], back[i]], inside)); }
      // and the sleeve's end is closed with its own cloth, a little way in
      const isCloth = (u) => [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].every(([dx, dy]) => px(msk, u[0] + dx / msk.w, u[1] + dy / msk.h)[1] < 40);
      const sleeve = V.slice(0, nv).filter((v, i) => isArm[i] && a[i] < cut && a[i] > cut - 0.5 && isCloth(v.u)), clothC = median(sleeve.map((v) => px(pic, v.u[0], v.u[1])));
      const clothU = sleeve.reduce((b, v) => { const d = len(sub(px(pic, v.u[0], v.u[1]), clothC)); return d < b.d ? { d, u: v.u } : b; }, { d: 1e9, u: V[ring[0]].u }).u;
      for (const l of loops) {
        if (l.length < 3) continue;
        const cc = mul(l.reduce((s, v) => add(s, V[v].p), [0, 0, 0]), 1 / l.length), cloth = clothU;
        const m = l.map((v) => { V.push({ p: V[v].p, n: [0, 0, 0], u: cloth, w: V[v].w }); return V.length - 1; });
        V.push({ p: add(cc, A, -0.03 * L), n: [0, 0, 0], u: cloth, w: V[l[0]].w }); const mid2 = V.length - 1;
        for (let i = 0; i < m.length; i++) nt.push(orient([m[i], m[(i + 1) % m.length], mid2], add(cc, A, -0.5 * L)));
      }
    }
    // smooth shading over the new skin; at the join, the arm's own
    const acc = new Map();
    for (const t of nt) { const [x, y, z] = t.map((i) => V[i].p), n = cross(sub(y, x), sub(z, x)); for (let k = 0; k < 3; k++) { const u1 = unit(sub(V[t[(k + 1) % 3]].p, V[t[k]].p)), u2 = unit(sub(V[t[(k + 2) % 3]].p, V[t[k]].p)), an = Math.acos(Math.max(-1, Math.min(1, dot(u1, u2)))); acc.set(t[k], add(acc.get(t[k]) ?? [0, 0, 0], unit(n), an)); } }
    for (const [i, n] of acc) V[i].n = V[i].skinN ?? unit(n);
    T = [...keep, ...nt].filter((t) => { const [x, y, z] = t.map((i) => V[i].p); return len(cross(sub(y, x), sub(z, x))) > 1e-9; });
    // 5. the bones into the new fingers (their own turn kept: every clip still means the same), and the notes
    const fing = {};
    for (const [b, v] of Object.entries(hand.bones)) { const n = `${pre}Hand${b}`, P1 = out(v); world[n] = { ...world[n], t: P1 }; extras.joints[n] = P1.map((x) => +x.toFixed(4)); }
    for (const [f, m] of Object.entries(hand.bend)) {
      const cap = f[0].toUpperCase() + f.slice(1), s = flip ? -1 : 1; // an axis turns the other way in a mirrored hand
      fing[f] = { bones: [1, 2, 3].map((k) => `${pre}Hand${cap}${k}`), axis: mul(dirOut(m.axis), s).map((x) => +x.toFixed(5)), dir: dirOut(m.d).map((x) => +x.toFixed(5)), len: +((f === "thumb" ? m.tip / 0.24 : m.len) * L).toFixed(4) };
      if (m.swing) fing[f].swing = mul(dirOut(m.swing), s).map((x) => +x.toFixed(5));
      // half its thickness at each joint, and the palm's, for closing on a thing (lib/star/people/grip.ts)
      fing[f].rad = (f === "thumb" ? S.thumb.w.slice(1).map((w) => w * 0.95) : S.fingers[cap].w.map((w) => w * 0.94)).map((w) => +(w * L).toFixed(4));
    }
    extras.fingers[side] = fing; extras.hands[side].thick = +(S.palm * 0.92 * L).toFixed(4);
    log.push(`${side} ${nt.length} tris, wrist ${kept.length}`);
  }
  // write it back: metres, plain floats (shrink-models.mjs packs it)
  const used = new Map(), order = []; for (const t of T) for (const i of t) if (!used.has(i)) { used.set(i, order.length); order.push(i); }
  const n = order.length, fp = new Float32Array(n * 3), fn = new Float32Array(n * 3), fu = new Float32Array(n * 2), fj = new Uint8Array(n * 4), fw = new Uint8Array(n * 4);
  order.forEach((o, i) => {
    const v = V[o]; fp.set(v.p, i * 3); fn.set(v.n, i * 3); fu.set(v.u, i * 2);
    // the four strongest bones, in 255ths that add up to one (a third of the size of plain numbers, packed)
    const w = [...v.w].sort((x, y) => y[1] - x[1]).slice(0, 4), s = w.reduce((x, y) => x + y[1], 0); let left = 255;
    w.forEach(([b, x], k) => { const u = k === 0 ? 0 : Math.min(left, Math.round((x / s) * 255)); if (u) { fj[i * 4 + k] = b; fw[i * 4 + k] = u; left -= u; } });
    fj[i * 4] = w[0][0]; fw[i * 4] = left;
  });
  for (const e of root.listExtensionsUsed()) if (/meshopt|quantization/i.test(e.extensionName)) e.dispose();
  const buf = root.listBuffers()[0], mk = (type, arr, norm = false) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf);
  prim.setAttribute("POSITION", mk("VEC3", fp)).setAttribute("NORMAL", mk("VEC3", fn)).setAttribute("TEXCOORD_0", mk("VEC2", fu)).setAttribute("JOINTS_0", mk("VEC4", fj)).setAttribute("WEIGHTS_0", mk("VEC4", fw, true));
  prim.setIndices(mk("SCALAR", n < 65535 ? Uint16Array.from(T.flat(), (i) => used.get(i)) : Uint32Array.from(T.flat(), (i) => used.get(i))));
  const ib = new Float32Array(names.length * 16); names.forEach((nm, i) => ib.set(bindOf(world[nm]), i * 16));
  skin.setInverseBindMatrices(mk("MAT4", ib));
  // the moved bones' places under their parents
  const parent = new Map(); for (const nd of root.listNodes()) for (const c of nd.listChildren()) parent.set(c, nd);
  joints.forEach((jt, i) => { if (!/Hand(Thumb|Index|Middle|Ring|Little)[123]$/.test(names[i])) return; const par = world[parent.get(jt).getName()]; const d = sub(world[names[i]].t, par.t); jt.setTranslation([dot(d, par.x) / par.s ** 2, dot(d, par.y) / par.s ** 2, dot(d, par.z) / par.s ** 2]); });
  delete extras.quant; extras.oneHand = 1;
  scene.setExtras(extras);
  for (const acc2 of root.listAccessors()) if (!acc2.listParents().some((p) => p !== root)) acc2.dispose();
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  await io.write(dst, doc);
  return `${rel}: ${t0} → ${T.length} triangles (${log.join("; ")})`;
}
/** A rigid (with one scale) matrix, column-major, turned round: its axes, scale and place. */
function invRigid(m) {
  const s = Math.hypot(m[0], m[1], m[2]); // the bind matrix's own scale
  const R = [[m[0] / s, m[1] / s, m[2] / s], [m[4] / s, m[5] / s, m[6] / s], [m[8] / s, m[9] / s, m[10] / s]], t = [m[12], m[13], m[14]];
  // inverse: rotation transposed, scale 1/s
  const x = mul([R[0][0], R[1][0], R[2][0]], 1 / s), y = mul([R[0][1], R[1][1], R[2][1]], 1 / s), z = mul([R[0][2], R[1][2], R[2][2]], 1 / s);
  return { x, y, z, s: 1 / s, t: [-(x[0] * t[0] + y[0] * t[1] + z[0] * t[2]), -(x[1] * t[0] + y[1] * t[1] + z[1] * t[2]), -(x[2] * t[0] + y[2] * t[1] + z[2] * t[2])] };
}
/** The bind matrix of a bone at rest (invRigid backwards). */
function bindOf(b) {
  const k = 1 / b.s ** 2, x = mul(b.x, k), y = mul(b.y, k), z = mul(b.z, k);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, b.t), -dot(y, b.t), -dot(z, b.t), 1];
}
function median(a) { if (!a.length) return null; return [0, 1, 2].map((k) => a.map((x) => x[k]).sort((x, y) => x - y)[a.length >> 1]); }

await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const todo = args.filter((x) => !x.startsWith("--")).map((f) => f.replace(/^public\//, "").replace(/^\//, ""));
for (const rel of todo.length ? todo : Object.keys(BODIES)) {
  if (!BODIES[rel]) { console.error(`${rel}: not a Style A body this knows`); process.exitCode = 1; continue; }
  const src = path.join(opt("from") ?? path.join(ROOT, "public"), rel), dst = opt("out") ? path.join(opt("out"), rel) : src;
  console.log(await doBody(io, rel, src, dst));
}
