/**
 * WATCHES, CHAINS, HEADPHONES, SUNGLASSES, CAPS AND BEANIES ON A PERSON (Harry, 28 Nov 2026: "buying
 * boots/accessories needs to translate onto your guy … in your wardrobe / wearable for the rest").
 *
 *   wearAccessories(T, p, looks)   after dressPerson3d and dressCloth: one skinned mesh, ONE draw, for everything
 *                                  he wears (lib/star/wearables.ts AccessoryLook: colours, stones, shine by level).
 *
 * v2, THE GAME WAY (3 Dec 2026, Harry: "there has to be a better way to do accessories"; docs/plans/ACCESSORY_FIT.md):
 * every rigid thing is ONE modelled object, the same on every person, put on with one scale and one offset from a
 * few measured numbers (style3d/fit/rigid.ts; the numbers: style3d/fit/fitData.json). Never moulded on a body:
 *   cap, beanie  a modelled crown on the brim line (the brow, measured), scaled to the skull under it; hair that
 *                stands out of it is hat hair, pressed in under the crown (style3d/fit/cover.ts)
 *   sunglasses   a modelled front scaled to the temples, at the eye line, 7 mm off the face; the arms on their
 *                hinges, swung out to clear the side of the head
 *   watch        a modelled oval strap round the wrist's (or the sleeve's cuff's) cross-section, scaled to hold it
 *                with 2.5 mm to spare: it sits ON a cuff instead of sinking into it; the case on the back
 *   headphones   a modelled band (an oval, higher behind) round the neck, scaled to clear the collar and
 *                shoulders, the cups at its ends on the collarbones
 * The chain alone still lies on the body point by point (a chain drapes: that is what it is).
 * Each rigid item is carried by ONE set of shares, the part it sits on (the skull's, the face's, the wrist's), so
 * its shape never bends.
 *
 * Cost: one draw and 1.2k to 6k triangles per person (no ink line: they are small). Low quality: no stones.
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import type { AccessoryLook } from "../../wearables";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bodySourceOf, bindJoint, blendShares, bodyFit, sharesToSkin } from "../fit/attach";
import { keepBeard } from "./beardShell";
import { BEARD_FIT } from "./beardFit";
import { coverHead, uncoverHead, type Press } from "../fit/cover";
import { BEANIE, CAP, buildCrown, buildGlasses, crownPress, fitOval, ovalAt, paint, paramSurface, type RigidInfo } from "../fit/rigid";

type Three = typeof import("three");
type V = THREE.Vector3;
type Skin = [number[], number[]];

/** Every point of the body and its cloth in the bind pose, in his own frame (root at the origin, facing +z). */
interface Cloud { p: Float32Array; n: number; si: Uint16Array; sw: Float32Array; tri: Uint32Array }

/** What was built (read by the bench and the tests). `rigid`: how each modelled item was placed (its vertex ranges in `mesh`). */
export interface WornAccessories { mesh: THREE.SkinnedMesh; tris: number; kinds: string[]; rigid: RigidInfo[] }

const NAME = "Accessories";

/** One part of what he wears: its geometry (colours on), how it is carried, and its placement if it is modelled. */
interface Part { g: THREE.BufferGeometry; w: Skin | ((i: number, pos: V) => Skin); rigid?: RigidInfo }

export function wearAccessories(T: Three, p: Person3D, looks: AccessoryLook[], opts: { low?: boolean } = {}): WornAccessories | null {
  const parent = p.body.parent;
  if (!parent) return null;
  // a second call (a change of watch) replaces what he wore, and gives back the body and hair the last cap pressed
  for (const o of [...parent.children]) if (o.name === NAME) { parent.remove(o); disposeMesh(o as THREE.Mesh); }
  uncoverHead(p);
  keepBeard(T, p);
  if (!looks.length) return null;
  const B = p.bones;
  if (!B.LeftHand || !B.LeftForeArm || !B.neck || !B.Head) return null;

  // Everything is measured and built in the body's BIND space (the body file's own, which the skin, the cloth and
  // the hair share), never off the body as it stands: so the clip he is in does not matter.
  const W = (n: string) => bindJoint(T, p, n) ?? new T.Vector3();
  const fit = bodyFit(p);
  const headBone = p.body.skeleton.bones.indexOf(p.bones.Head);
  const allHead: Skin = [[Math.max(0, headBone), 0, 0, 0], [1, 0, 0, 0]];
  // (v2: a hat rides the Head bone alone, as in a game: the skull under it is all Head, and a crown carried by the
  // measured shares cw (4 to 10% neck) lagged it by 3 to 7 mm when the head turned and sank in. Glasses keep the
  // face's shares fw: on these bodies the cheeks and temples under them are themselves about half neck.)
  const faceW = fit ? sharesToSkin(p, fit.head.fw) : allHead, crownW = allHead;
  const eyeY = (p.meta as { face?: { eyeY?: number } }).face?.eyeY ?? (fit ? fit.head.eye[1] / 1000 : 0);
  const cloud = cloudOf(T, p);
  const parts: Part[] = [];
  const kinds: string[] = [];
  let press: Press | null = null;
  for (const look of looks) {
    let got: Part[] | null = null;
    if (look.slot === "head") {
      if (!fit) continue;
      const sp = look.kind === "beanie" ? BEANIE : CAP;
      const b = buildCrown(T, fit.head, sp, { main: look.main, second: look.second, detail: look.detail, shine: look.shine });
      if (b) {
        // the crown rides the Head; the cap's bill, from its root to its tip, is carried more and more as the face
        // is (on these bodies the face under it is partly carried by the neck: a bill on the Head alone dipped into
        // the nose when he looked down). Its shape is still the one modelled shape (only how it moves differs).
        const inv = b.fit.inv, uu = new T.Vector3();
        const billW = sp.id === "cap" && fit ? (_i: number, pos: V): Skin => {
          uu.copy(pos).applyMatrix4(inv);
          const kb = uu.y < 0.2 ? Math.max(0, Math.min(1, (uu.z - 0.97) / 0.45)) : 0;
          // (and the band's low front corners, over the temples and brow, a little and evenly, so the bill's root moves with the band: that skin is partly the neck's too)
          const kt = uu.y < 0.18 && uu.z > 0.2 ? 0.4 * (1 - Math.max(0, uu.y) / 0.18) * Math.min(1, (uu.z - 0.2) / 0.3) : 0;
          const k = Math.max(kb, kt);
          return k > 0 ? sharesToSkin(p, blendShares(fit.head.cw, fit.head.fw, k)) : crownW;
        } : crownW;
        got = [{ g: b.geo, w: billW, rigid: b.rigid }]; press = crownPress(T, sp, b.fit);
      }
    } else if (look.slot === "eyes") {
      if (!fit) continue;
      const b = buildGlasses(T, fit.head, eyeY, { frame: look.main, lens: look.second, arm: look.detail, shine: look.shine }, p.toonHead ? BEARD_FIT[p.toonHead]?.ear : undefined);
      if (b) {
        // the front moves with the face; each arm's end moves with what it rests on (the ear and the hair over it), or it slides into big hair as the head turns
        const src = bodySourceOf(p), P0 = b.geo.getAttribute("position"), cx = fit.head.c[0] / 1000, zF = b.rigid.o[2] - 0.02;
        const ends = [-1, 1].map((sd) => { let e = -1; for (let i = 0; i < P0.count; i++) if ((P0.getX(i) - cx) * sd > 0 && (e < 0 || P0.getZ(i) < P0.getZ(e))) e = i; return e; });
        const own = ends.map((e) => {
          const m = new Map<string, number>(); let W = 0;
          for (let i = 0; i < src.pos.length / 3; i++) {
            const d = Math.hypot(src.pos[i * 3] - P0.getX(e), src.pos[i * 3 + 1] - P0.getY(e), src.pos[i * 3 + 2] - P0.getZ(e)); if (d > 0.018) continue;
            W++; for (let k = 0; k < 4; k++) if (src.sw[i * 4 + k]) { const n = src.bones[src.si[i * 4 + k]]; m.set(n, (m.get(n) ?? 0) + src.sw[i * 4 + k]); }
          }
          return W ? Array.from(m).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([n, w]) => [n, w / W] as [string, number]) : fit.head.fw;
        });
        const zE = ends.map((e) => P0.getZ(e));
        got = [{ g: b.geo, rigid: b.rigid, w: (_i: number, pos: V): Skin => { const q = pos.x > cx ? 1 : 0, k = Math.max(0, Math.min(1, (zF - pos.z) / Math.max(0.01, zF - zE[q] - 0.02))); return k > 0 ? sharesToSkin(p, blendShares(fit.head.fw, own[q], k)) : faceW; } }];
      }
    } else if (look.slot === "wrist") {
      const wr = fit ? sharesToSkin(p, fit.wristL.w) : null;
      got = watch(T, cloud, W, look, !!opts.low, wr, p.body.skeleton.bones.map((b) => b.name));
    } else if (look.kind === "headphones") got = headphones(T, cloud, W, look, p.body.skeleton.bones.map((b) => b.name));
    else if (look.slot === "neck") { const g = chain(T, cloud, W, look, !!opts.low); got = g ? [{ g, w: [[0, 0, 0, 0], [0, 0, 0, 0]] }] : null; }
    if (got) { parts.push(...got); kinds.push(look.kind); }
  }
  if (!parts.length) return null;
  // skin each part (a chain already carries its own per point), merge, and keep where each modelled item lies
  const rigid: RigidInfo[] = [];
  let at = 0;
  const done = parts.map((pt) => {
    const g = pt.g.getAttribute("skinIndex") ? pt.g : skin(T, pt.g, pt.w);
    if (pt.rigid) rigid.push({ ...pt.rigid, parts: pt.rigid.parts.map((r) => ({ start: r.start + at, count: r.count })) });
    at += g.getAttribute("position").count;
    return g;
  });
  const geo = mergeGeometries(done, false);
  done.forEach((g) => g.dispose());
  if (!geo) return null;
  geo.computeBoundingSphere();
  const mesh = new T.SkinnedMesh(geo, accessoryMaterial(T));
  mesh.name = NAME; mesh.frustumCulled = false; mesh.castShadow = p.body.castShadow; mesh.userData.kinds = kinds; mesh.userData.rigid = rigid;
  parent.add(mesh);
  mesh.bind(p.body.skeleton, p.body.bindMatrix);
  // the ink line round it, as round the clothes (a chain has none: painted with ink 0)
  accessoryInk(T, mesh);
  // hat hair: what stands out of a cap or beanie is pressed in under it, now and when his hair arrives later
  if (press && !(globalThis as { __noSquash?: boolean }).__noSquash) coverHead(T, p, press);
  return { mesh, tris: geo.getAttribute("position").count / 3, kinds, rigid };
}

/** Skin weights on a painted geometry: one set for all, or by vertex. */
function skin(T: Three, g: THREE.BufferGeometry, w: Part["w"]): THREE.BufferGeometry {
  const n = g.getAttribute("position").count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  const v = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const [si, sw] = typeof w === "function" ? w(i, v.fromBufferAttribute(g.getAttribute("position") as THREE.BufferAttribute, i)) : w;
    for (let q = 0; q < 4; q++) { SI[i * 4 + q] = si[q]; SW[i * 4 + q] = sw[q]; }
  }
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(SI, 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(SW, 4));
  return g;
}

function disposeMesh(m: THREE.Mesh) { m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); for (const c of m.children) ((c as THREE.Mesh).material as THREE.Material | undefined)?.dispose?.(); }

/** The body and every cloth piece over it (not the ink lines, hair or what he wears), in the body's bind space. */
function cloudOf(T: Three, p: Person3D): Cloud {
  const meshes = (p.body.parent?.children ?? []).filter((o): o is THREE.SkinnedMesh =>
    (o as THREE.SkinnedMesh).isSkinnedMesh && o !== p.outline && o.name !== "ClothInk" && o.name !== NAME && o.name !== "ToonHair" && o.name !== "ToonHairOutline" && !o.userData?.worn && (o.visible || o === p.body));
  let n = 0;
  for (const m of meshes) n += m.geometry.getAttribute("position").count;
  const P = new Float32Array(n * 3), SI = new Uint16Array(n * 4), SWt = new Float32Array(n * 4);
  const toBody = new T.Matrix4(), v = new T.Vector3();
  let k = 0;
  const tri: number[] = [];
  for (const m of meshes) {
    const ix = m.geometry.index, base = k, cnt = m.geometry.getAttribute("position").count;
    if (ix) for (let f = 0; f < ix.count; f++) tri.push(base + ix.getX(f)); else for (let f = 0; f < cnt; f++) tri.push(base + f);
    const same = m.bindMatrix.equals(p.body.bindMatrix);
    if (!same) toBody.copy(p.body.bindMatrixInverse).multiply(m.bindMatrix);
    const g = m.geometry, pa = g.getAttribute("position") as THREE.BufferAttribute, c = pa.count;
    const si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight");
    for (let i = 0; i < c; i++, k++) {
      v.fromBufferAttribute(pa, i);
      if (!same) v.applyMatrix4(toBody);
      P[k * 3] = v.x; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z;
      for (let q = 0; q < 4; q++) { SI[k * 4 + q] = si ? si.getComponent(i, q) : 0; SWt[k * 4 + q] = sw ? sw.getComponent(i, q) : q === 0 ? 1 : 0; }
    }
  }
  return { p: P, n: k, si: SI, sw: SWt, tri: Uint32Array.from(tri) };
}

/** Weights averaged over some cloud points, the four biggest kept. */
function avgWeights(c: Cloud, idx: number[]): Skin {
  const acc = new Map<number, number>();
  for (const i of idx) for (let q = 0; q < 4; q++) { const w = c.sw[i * 4 + q]; if (w > 0) acc.set(c.si[i * 4 + q], (acc.get(c.si[i * 4 + q]) ?? 0) + w); }
  const top = Array.from(acc.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = top.reduce((s, e) => s + e[1], 0) || 1;
  const si = [0, 0, 0, 0], sw = [0, 0, 0, 0];
  top.forEach(([b, w], q) => { si[q] = b; sw[q] = w / sum; });
  if (!top.length) sw[0] = 1;
  return [si, sw];
}

/** Colour, shine and weights on a piece (the chain's pieces: every vertex the same, or by a function of the vertex). */
function finish(T: Three, g: THREE.BufferGeometry, hex: string, shine: number, w: Skin | ((i: number, pos: V) => Skin)): THREE.BufferGeometry {
  return skin(T, paint(T, g, hex, shine, 0), w);
}

/** A piece placed by a basis (x, y, z axes and an origin). */
function place(T: Three, g: THREE.BufferGeometry, o: V, x: V, y: V, z: V): THREE.BufferGeometry {
  g.applyMatrix4(new T.Matrix4().makeBasis(x, y, z).setPosition(o));
  return g;
}

// ── the watch ─────────────────────────────────────────────────────────────

/** The strap as modelled: an oval (wider across the wrist than through it), its section at the typical scale. */
const STRAP = { ax: 1.25, ay: 1.0, n: 2.5, s0: 0.04, width: 0.017, thick: 0.0024 } as const;

function watch(T: Three, c: Cloud, W: (n: string) => V, look: AccessoryLook, low: boolean, wristW: Skin | null, bones: string[]): Part[] | null {
  const hand = W("LeftHand"), fore = W("LeftForeArm");
  const a = hand.clone().sub(fore).normalize();                  // along the forearm, to the hand
  // the back of the hand: from its finger bones (index → little across, wrist → middle along)
  const along = W("LeftHandMiddle1").sub(hand), across = W("LeftHandIndex1").sub(W("LeftHandLittle1"));
  let back = new T.Vector3().crossVectors(along, across).multiplyScalar(-1);
  if (back.lengthSq() < 1e-8) back = new T.Vector3(1, 0, 0);
  back.addScaledVector(a, -back.dot(a)).normalize();
  const side = new T.Vector3().crossVectors(back, a).normalize();
  const lux = look.kind === "luxwatch", smart = look.kind === "smartwatch";
  // the forearm's and hand's own points (never the hip the hanging hand is next to)
  const arm = new Set(bones.map((b, i) => (/^Left(Arm|ForeArm|Hand)/.test(b) ? i : -1)).filter((i) => i >= 0));
  const onArm = (i: number) => { let w = 0; for (let q = 0; q < 4; q++) if (arm.has(c.si[i * 4 + q])) w += c.sw[i * 4 + q]; return w >= 0.5; };
  // the cross-section under the strap and 6 mm either side of it, skin and cloth: [across, through]. Cut through the
  // surface's triangles too (a low-poly forearm has a ring of points only every few cm)
  const half = (smart ? 0.02 : STRAP.width) / 2 + 0.006;
  const sectionAt = (ctr: V) => {
    const sec: [number, number][] = [], idx: number[] = [];
    const d = new T.Vector3();
    const T3 = (i: number) => { d.set(c.p[i * 3] - ctr.x, c.p[i * 3 + 1] - ctr.y, c.p[i * 3 + 2] - ctr.z); return d.dot(a); };
    for (let i = 0; i < c.n; i++) {
      if (!onArm(i)) continue;
      const t = T3(i);
      if (Math.abs(t) > half) continue;
      d.addScaledVector(a, -t);
      if (d.length() > 0.11) continue;
      idx.push(i);
      sec.push([d.dot(side), d.dot(back)]);
    }
    const P = new T.Vector3(), Q = new T.Vector3();
    for (let f = 0; f + 2 < c.tri.length; f += 3) {
      const tr = [c.tri[f], c.tri[f + 1], c.tri[f + 2]];
      if (!tr.every(onArm)) continue;
      const ts = tr.map(T3);
      if (Math.min(...ts) > half || Math.max(...ts) < -half) continue;
      for (const t0 of [-half, 0, half]) for (let e = 0; e < 3; e++) {
        const i = tr[e], j = tr[(e + 1) % 3], ti = ts[e] - t0, tj = ts[(e + 1) % 3] - t0;
        if ((ti > 0) === (tj > 0) || ti === tj) continue;
        const kk = ti / (ti - tj);
        P.set(c.p[i * 3], c.p[i * 3 + 1], c.p[i * 3 + 2]); Q.set(c.p[j * 3], c.p[j * 3 + 1], c.p[j * 3 + 2]);
        P.lerp(Q, kk).sub(ctr);
        P.addScaledVector(a, -P.dot(a));
        if (P.length() > 0.11) continue;
        sec.push([P.dot(side), P.dot(back)]);
      }
    }
    return { sec, idx };
  };
  // where it goes: the slimmest place between 2 and 5 cm above the wrist joint (on a suit's sleeve the bare wrist
  // under the cuff, not round the cuff), nearest 3.5 cm when they are alike. One oval, one scale, 2 mm clear.
  // (the oval turned to suit the section, every 15°: a suit's sleeve is deeper than it is wide, a wrist the other way)
  let best: { ctr: V; sec: [number, number][]; idx: number[]; f: ReturnType<typeof fitOval>; rot: number; score: number } | null = null;
  for (let t0 = -0.05; t0 <= -0.0199; t0 += 0.0025) {
    const ctr = hand.clone().addScaledVector(a, t0);
    const { sec, idx } = sectionAt(ctr);
    if (idx.length + sec.length < 8) continue;
    let f = fitOval(sec, STRAP.ax, STRAP.ay, STRAP.n, 0.002), rot = 0;
    for (let r = 15; r < 180; r += 15) {
      const c0 = Math.cos((r * Math.PI) / 180), s0 = Math.sin((r * Math.PI) / 180);
      const fr = fitOval(sec.map(([x, y]) => [x * c0 + y * s0, -x * s0 + y * c0] as [number, number]), STRAP.ax, STRAP.ay, STRAP.n, 0.002);
      if (fr.s < f.s - 1e-4) { f = fr; rot = r; }
    }
    const score = f.s + 0.12 * Math.abs(t0 + 0.035);
    if ((globalThis as { __accDebug?: boolean }).__accDebug) { const xs = sec.map((q) => q[0]), ys = sec.map((q) => q[1]); console.info(`[watch] t ${t0.toFixed(4)} s ${f.s.toFixed(4)} pts ${sec.length} x ${Math.min(...xs).toFixed(3)}..${Math.max(...xs).toFixed(3)} y ${Math.min(...ys).toFixed(3)}..${Math.max(...ys).toFixed(3)}`); }
    if (!best || score < best.score) best = { ctr, sec, idx, f, rot, score };
  }
  if (!best) { console.info("[accessories] no wrist found"); return null; }
  const { ctr, idx, f, rot } = best;
  const cr = Math.cos((rot * Math.PI) / 180), sr = Math.sin((rot * Math.PI) / 180);
  const sideR = side.clone().multiplyScalar(cr).addScaledVector(back, sr), backR = back.clone().multiplyScalar(cr).addScaledVector(side, -sr);
  const k = f.s / STRAP.s0;                                       // the strap's section scales with it (one shape)
  const sw = (smart ? 0.02 : STRAP.width) * k, st = STRAP.thick * k;
  const o = ctr.clone().addScaledVector(sideR, f.cx).addScaledVector(backR, f.cy);
  const w = wristW ?? avgWeights(c, idx);
  const at = (q: number, off: number, t: number) => {
    const [x, y] = ovalAt(STRAP.ax, STRAP.ay, STRAP.n, f.s + off, q);
    return o.clone().addScaledVector(sideR, x).addScaledVector(backR, y).addScaledVector(a, t);
  };
  // the strap's four faces round its rectangular section: outside, inside, and its two edges
  const radial = (q: number) => at(q, 0, 0).sub(o);
  const faces = [
    paramSurface(T, 64, 1, (u, v) => at(u * Math.PI * 2, st, (v - 0.5) * sw), { wrapU: true, out: (pt) => pt.clone().sub(o).addScaledVector(a, -pt.clone().sub(o).dot(a)) }),
    paramSurface(T, 64, 1, (u, v) => at(u * Math.PI * 2, 0, (v - 0.5) * sw), { wrapU: true, out: (pt) => pt.clone().sub(o).addScaledVector(a, -pt.clone().sub(o).dot(a)).negate() }),
    paramSurface(T, 64, 1, (u, v) => at(u * Math.PI * 2, st * v, sw / 2), { wrapU: true, out: () => a.clone() }),
    paramSurface(T, 64, 1, (u, v) => at(u * Math.PI * 2, st * v, -sw / 2), { wrapU: true, out: () => a.clone().negate() }),
  ];
  void radial;
  const band = mergeGeometries(faces.map((g) => g.toNonIndexed()), false)!;
  faces.forEach((g) => g.dispose());
  const parts: Part[] = [];
  const frame = [sideR.x, sideR.y, sideR.z, backR.x, backR.y, backR.z, a.x, a.y, a.z];
  parts.push({ g: paint(T, band, look.main, look.shine * (smart ? 0.3 : 1), 0.3), w, rigid: { id: "watch-strap", s: f.s, o: [o.x, o.y, o.z], tilt: 0, parts: [{ start: 0, count: 0 }], basis: frame } });
  parts[0].rigid!.parts[0].count = parts[0].g.getAttribute("position").count;
  const out: THREE.BufferGeometry[] = [];
  // a metal bracelet (L3 and up, not the smartwatch): its links as bars across the band
  if (!smart && look.level >= 3) {
    for (let kk = 0; kk < 32; kk += 2) {
      const q = (kk / 32) * Math.PI * 2, p0 = at(q, st, 0), p1 = at(q + 0.01, st, 0);
      const n = p0.clone().sub(o); n.addScaledVector(a, -n.dot(a)).normalize();
      void p1;
      const lk = new T.BoxGeometry(0.0016, 0.0005, sw * 0.97);
      out.push(paint(T, place(T, lk, p0.addScaledVector(n, 0.00025), new T.Vector3().crossVectors(n, a), n, a), look.second, look.shine, 0));
    }
  }
  // the case on the back of the wrist, turned a little towards the front so it is seen
  const fwd = new T.Vector3(0, 0, 1).addScaledVector(a, -a.z).normalize();
  const faceDir = back.clone().addScaledVector(fwd, 0.35).normalize();
  const fSide = new T.Vector3().crossVectors(a, faceDir).normalize();
  const qFace = Math.atan2(faceDir.dot(backR), faceDir.dot(sideR));
  const caseR = lux ? 0.0185 : 0.0175, caseH = smart ? 0.0085 : 0.0075;
  const base = at(qFace, st - 0.0008, 0);
  // (the case's back flat on the strap: its corner over the strap's curve is lifted clear)
  const [ex, ey] = ovalAt(STRAP.ax, STRAP.ay, STRAP.n, f.s + st, qFace + caseR / f.s), [fx, fy] = ovalAt(STRAP.ax, STRAP.ay, STRAP.n, f.s + st, qFace - caseR / f.s);
  const rise = Math.max(0, ...[[ex, ey], [fx, fy]].map(([x, y]) => o.clone().addScaledVector(sideR, x).addScaledVector(backR, y).sub(base).dot(faceDir)));
  base.addScaledVector(faceDir, rise);
  const top = base.clone().addScaledVector(faceDir, caseH);
  for (const sg of [-1, 1]) {
    const lug = new T.BoxGeometry(caseR * 0.85, caseH * 0.5, 0.0055);
    out.push(paint(T, place(T, lug, base.clone().addScaledVector(faceDir, caseH * 0.25).addScaledVector(a, sg * caseR * 0.92), fSide, faceDir, a), look.second, look.shine, 0.3));
  }
  if (smart) {
    const caseG = new T.BoxGeometry(caseR * 1.75, caseH, caseR * 2.05);
    out.push(paint(T, place(T, caseG, base.clone().addScaledVector(faceDir, caseH / 2), fSide, faceDir, a), look.second, look.shine, 0.35));
    const scr = new T.BoxGeometry(caseR * 1.5, 0.0008, caseR * 1.8);
    out.push(paint(T, place(T, scr, top.clone().addScaledVector(faceDir, 0.0002), fSide, faceDir, a), "#0b0d12", 1, 0));
    const ring = new T.TorusGeometry(caseR * 0.55, 0.0011, 4, 24); ring.rotateX(Math.PI / 2);
    out.push(paint(T, place(T, ring, top.clone().addScaledVector(faceDir, 0.0008), fSide, faceDir, a), look.detail, 1, 0));
    for (const [x0, len] of [[-0.004, 0.006], [0.003, 0.004]] as const) {
      const bar = new T.BoxGeometry(0.0013, 0.0006, len); bar.translate(x0, 0, 0);
      out.push(paint(T, place(T, bar, top.clone().addScaledVector(faceDir, 0.0009), fSide, faceDir, a), "#ffffff", 1, 0));
    }
  } else {
    const caseG = new T.CylinderGeometry(caseR, caseR * 1.04, caseH, 32, 1);
    out.push(paint(T, place(T, caseG, base.clone().addScaledVector(faceDir, caseH / 2), fSide, faceDir, a), look.second, look.shine, 0.35));
    const bez = new T.TorusGeometry(caseR * 0.9, caseR * 0.1, 6, 32); bez.rotateX(Math.PI / 2);
    out.push(paint(T, place(T, bez, top, fSide, faceDir, a), look.second, Math.min(1, look.shine + 0.2), 0));
    const dial = new T.CylinderGeometry(caseR * 0.8, caseR * 0.8, 0.0008, 32);
    out.push(paint(T, place(T, dial, top.clone().addScaledVector(faceDir, 0.0002), fSide, faceDir, a), look.detail, 0.6, 0));
    const mark = look.level >= 4 ? look.second : "#2a2c33";
    for (let m = 0; m < 12; m++) {
      const q = (m / 12) * Math.PI * 2, big = m % 3 === 0;
      const mk = new T.BoxGeometry(big ? 0.0014 : 0.0009, 0.0006, big ? 0.0036 : 0.0022);
      mk.translate(0, 0, caseR * 0.62); mk.rotateY(q);
      out.push(paint(T, place(T, mk, top.clone().addScaledVector(faceDir, 0.0007), fSide, faceDir, a), mark, 0.8, 0));
    }
    for (const [len, ang, wd] of [[0.45, 0.95, 0.0016], [0.66, -0.55, 0.0011]] as const) {
      const hh = new T.BoxGeometry(wd, 0.0006, caseR * len);
      hh.translate(0, 0, caseR * len * 0.45); hh.rotateY(ang);
      out.push(paint(T, place(T, hh, top.clone().addScaledVector(faceDir, 0.0011), fSide, faceDir, a), "#16171c", 0.6, 0));
    }
    const pin = new T.CylinderGeometry(0.0013, 0.0013, 0.001, 8);
    out.push(paint(T, place(T, pin, top.clone().addScaledVector(faceDir, 0.0013), fSide, faceDir, a), look.second, 1, 0));
    const crown = new T.CylinderGeometry(0.0021, 0.0021, 0.0034, 10); crown.rotateZ(Math.PI / 2);
    out.push(paint(T, place(T, crown, base.clone().addScaledVector(faceDir, caseH * 0.5).addScaledVector(fSide, -(caseR + 0.0016)), fSide, faceDir, a), look.second, look.shine, 0.3));
  }
  if (look.stones > 0 && !low && !smart) {
    for (let s = 0; s < look.stones; s++) {
      const q = (s / look.stones) * Math.PI * 2;
      const g = new T.OctahedronGeometry(0.0015, 0);
      const p = top.clone().addScaledVector(faceDir, 0.0012).addScaledVector(fSide, Math.cos(q) * caseR * 0.9).addScaledVector(a, Math.sin(q) * caseR * 0.9);
      out.push(paint(T, place(T, g, p, fSide, faceDir, a), "#ffffff", 1, 0));
    }
  }
  const g = mergeGeometries(out, false);
  out.forEach((x) => x.dispose());
  if (g) parts.push({ g, w });
  return parts;
}

// ── headphones round the neck ─────────────────────────────────────────────

/** The band as modelled: an oval round the neck, 30% of its width higher behind than at the sides. */
const PHONES = { ax: 1.12, az: 1.0, n: 2.6, rise: 0.3, tube: 0.0075, s0: 0.11, cupR: 0.036, cupT: 0.022 } as const;

function headphones(T: Three, c: Cloud, W: (n: string) => V, look: AccessoryLook, bones: string[] = []): Part[] | null {
  // where the band can lie (just outside the neck and collar, on the shoulders): the chain's loop, as samples
  const { P, near } = neckLoop(T, c, W, 0.03, -0.005, 0.008, 48);
  if (near.some((i) => i < 0)) return null;
  const N = P.length, neck = W("neck");
  const ax = neck.x, az = neck.z + 0.008;
  const k0 = Math.round(N * 0.17), k1 = N - k0;
  const arc = Array.from({ length: k1 - k0 + 1 }, (_, i) => k0 + i);
  // one scale: the modelled oval holds every sample of the arc, the tube's radius and 2 mm clear
  const f = fitOval(arc.map((k) => [P[k].x - ax, P[k].z - az] as [number, number]).map(([x, z]) => [x, z]), PHONES.ax, PHONES.az, PHONES.n, PHONES.tube + 0.002);
  const o = new T.Vector3(ax + f.cx, 0, az + f.cy);
  // one height: the band's lowest point just over every sample under it
  const rise = (q: number) => PHONES.rise * f.s * Math.max(0, -Math.cos(q)) ** 1.5;
  const angOf = (k: number) => (k / N) * Math.PI * 2;
  let y0 = -Infinity;
  for (const k of arc) y0 = Math.max(y0, P[k].y + PHONES.tube * 0.6 - rise(angOf(k)));
  o.y = y0;
  // the same one scale, grown until the band clears every point of the body at its own height all along the arc
  // (it rises at the back, where a suit's collar stands higher and wider than at the sampled height)
  const q0a = angOf(k0), q1a = angOf(k1), F = (x: number, z: number) => Math.pow(Math.pow(Math.abs(x) / PHONES.ax, PHONES.n) + Math.pow(Math.abs(z) / PHONES.az, PHONES.n), 1 / PHONES.n);
  for (let it = 0; it < 4; it++) {
    const tubeR = PHONES.tube * (f.s / PHONES.s0);
    let need = f.s;
    for (let i = 0; i < c.n; i++) {
      const x = c.p[i * 3] - o.x, z = c.p[i * 3 + 2] - o.z;
      if (x * x + z * z > 0.022) continue;
      let q = Math.atan2(x, z); if (q < 0) q += Math.PI * 2;
      if (q < q0a || q > q1a) continue;
      if (Math.abs(c.p[i * 3 + 1] - (o.y + rise(q))) > tubeR + 0.005) continue;
      // (11 mm: the nape and the collar behind it swing back from the band when the head turns on the neck)
      need = Math.max(need, F(x, z) + tubeR + 0.011);
    }
    if (need <= f.s + 1e-5) break;
    f.s = need;
  }
  const ptAt = (q: number) => { const [x, z] = ovalAt(PHONES.ax, PHONES.az, PHONES.n, f.s, Math.PI / 2 - q); return new T.Vector3(o.x + x, o.y + rise(q), o.z + z); };
  const w = avgWeights(c, arc.map((k) => near[k]));
  const q0 = angOf(k0), q1 = angOf(k1);
  const bandPts = Array.from({ length: 41 }, (_, i) => ptAt(q0 + ((q1 - q0) * i) / 40));
  // (the band's thickness goes with its size: one shape, one scale)
  const bandG = new T.TubeGeometry(new T.CatmullRomCurve3(bandPts, false, "centripetal"), 48, PHONES.tube * (f.s / PHONES.s0), 8, false);
  const parts: Part[] = [{ g: paint(T, bandG, look.main, look.shine, 0.5), w, rigid: { id: "headphones-band", s: f.s, o: [o.x, o.y, o.z], tilt: 0, parts: [{ start: 0, count: 0 }] } }];
  parts[0].rigid!.parts[0].count = parts[0].g.getAttribute("position").count;
  // the cups at the band's ends, resting on the collarbones, facing out and forward
  const out: THREE.BufferGeometry[] = [];
  // the head's points as it turns on the neck (up to 45 degrees each way, the chin level or 15 down): a cup must
  // clear the jaw and the beard through all of it, not only as he stands
  const headI = bones.indexOf("Head"), neckJ = W("neck");
  const swept: number[] = [];
  if (headI >= 0) {
    const turns = [-45, -25, 25, 45].flatMap((y) => [0, 15].map((x) => new T.Matrix4().makeRotationY((y * Math.PI) / 180).multiply(new T.Matrix4().makeRotationX((x * Math.PI) / 180))));
    const v = new T.Vector3();
    for (let i = 0; i < c.n; i++) {
      let w = 0; for (let q = 0; q < 4; q++) if (c.si[i * 4 + q] === headI) w += c.sw[i * 4 + q];
      if (w < 0.3) continue;
      for (const R of turns) { v.set(c.p[i * 3], c.p[i * 3 + 1], c.p[i * 3 + 2]).sub(neckJ).applyMatrix4(R).add(neckJ); swept.push(v.x, v.y, v.z); }
    }
  }
  for (const q of [q0, q1]) {
    const at = ptAt(q);
    const outN = new T.Vector3(at.x - o.x, 0, at.z - o.z).normalize();
    const up = new T.Vector3(0, 1, 0), sideV = new T.Vector3().crossVectors(up, outN).normalize();
    const cup = new T.CylinderGeometry(PHONES.cupR, PHONES.cupR * 0.94, PHONES.cupT, 22);
    const oc = at.clone().addScaledVector(outN, PHONES.cupT / 2 - 0.002).addScaledVector(up, -PHONES.cupR * 0.3);
    // lifted until nothing of the body or its cloth is inside the cup (and 6 mm round it, room for the neck to turn): it rests on the collarbone
    const axis = new T.Vector3().crossVectors(sideV, outN);
    const all = [c.p.subarray(0, c.n * 3), Float32Array.from(swept)];
    // 0 clear, 1 the body under it (lift it), 2 the turning head (move it out to the side, never up toward the jaw)
    const inCup = () => {
      for (let a = 0; a < all.length; a++) for (let i = 0, A = all[a]; i < A.length / 3; i++) {
        const dx = A[i * 3] - oc.x, dy = A[i * 3 + 1] - oc.y, dz = A[i * 3 + 2] - oc.z;
        const ta = dx * outN.x + dy * outN.y + dz * outN.z;
        if (ta > PHONES.cupT / 2 + 0.006 || ta < -PHONES.cupT / 2 - 0.014) continue;
        const r1 = dx * axis.x + dy * axis.y + dz * axis.z, r2 = dx * sideV.x + dy * sideV.y + dz * sideV.z;
        if (Math.hypot(r1, r2) < PHONES.cupR + 0.006) return a + 1;
      }
      return 0;
    };
    for (let k = 0, hit = inCup(); k < 50 && hit; k++, hit = inCup()) {
      if (hit === 1) oc.addScaledVector(up, 0.0015).addScaledVector(outN, 0.0008);
      else oc.addScaledVector(outN, 0.0015);
    }
    out.push(paint(T, place(T, cup, oc, sideV, outN, new T.Vector3().crossVectors(sideV, outN)), look.second, look.shine * 0.6, 0.6));
    const pad = new T.CylinderGeometry(PHONES.cupR * 0.62, PHONES.cupR * 0.62, 0.002, 22);
    out.push(paint(T, place(T, pad, oc.clone().addScaledVector(outN, PHONES.cupT / 2), sideV, outN, new T.Vector3().crossVectors(sideV, outN)), look.detail, look.shine, 0));
  }
  const g = mergeGeometries(out, false);
  out.forEach((x) => x.dispose());
  if (g) parts.push({ g, w });
  return parts;
}

// ── the chain and the necklace ────────────────────────────────────────────

/**
 * The loop round the neck (0 = the front). Behind and at the sides it LIES on the shoulders: at a radius just
 * outside the neck (and any collar or hood), on top of whatever is there. At the front it HANGS down the chest:
 * the outermost skin or cloth at its height. Both pushed out by `out`. Returns the points and, for each, the body
 * point it rests on (its skin weights move it).
 */
function neckLoop(T: Three, c: Cloud, W: (n: string) => V, dropFront: number, lift: number, out: number, N = 48, vee = 1.4) {
  const neck = W("neck"), head = W("Head");
  const ax = neck.x, az = neck.z + 0.008;
  const y0 = neck.y + lift;
  const FRONT = 0.35;
  /** The outermost point at a height, along an angle: [radius, index]. */
  const radial = (dx: number, dz: number, y: number, rMax: number, band = 0.011): [number, number] => {
    let best = 0, bi = -1;
    for (let i = 0; i < c.n; i++) {
      const py = c.p[i * 3 + 1];
      if (Math.abs(py - y) > band) continue;
      const rx = c.p[i * 3] - ax, rz = c.p[i * 3 + 2] - az;
      const r = rx * dx + rz * dz;
      if (r <= 0 || r > rMax) continue;
      if (Math.abs(rx * dz - rz * dx) > Math.max(0.01, r * 0.15)) continue;
      if (r > best) { best = r; bi = i; }
    }
    return [best, bi];
  };
  /** The top of what lies at a radius along an angle (the shoulder under the loop, never the neck inside it): [y, index]. */
  const topAt = (dx: number, dz: number, r0: number, below: number): [number, number] => {
    let best = -1, bi = -1;
    for (let i = 0; i < c.n; i++) {
      const py = c.p[i * 3 + 1];
      if (py > below || py < below - 0.25) continue;
      const rx = c.p[i * 3] - ax, rz = c.p[i * 3 + 2] - az;
      const r = rx * dx + rz * dz;
      if (Math.abs(r - r0) > 0.006 || Math.abs(rx * dz - rz * dx) > 0.012) continue;
      if (py > best) { best = py; bi = i; }
    }
    return [best, bi];
  };
  const P: V[] = [], near: number[] = [];
  let yJoin = y0;
  // the back and sides first (so the front knows where it joins), then the front
  const order = Array.from({ length: N }, (_, k) => k).sort((a, b) => Math.cos((a / N) * Math.PI * 2) - Math.cos((b / N) * Math.PI * 2));
  const tmp: ({ p: V; i: number } | null)[] = new Array(N).fill(null);
  for (const k of order) {
    const q = (k / N) * Math.PI * 2, dx = Math.sin(q), dz = Math.cos(q), f = Math.max(0, dz);
    if (f < FRONT) {
      // just outside the neck (its skin, a collar, a hood) at the neck's base, then on top of what is there
      const [rn] = radial(dx, dz, y0 + 0.012, 0.11, 0.008);
      const r = Math.max(0.058 + 0.008 * Math.abs(dx), rn + out + 0.003);
      const x = ax + dx * r, z = az + dz * r;
      const [yt, it] = topAt(dx, dz, r, y0 + 0.03);
      const y = Math.max(y0, yt > 0 ? yt + out : y0);
      tmp[k] = { p: new T.Vector3(x, y, z), i: it };
      if (f > FRONT - 0.12) yJoin = Math.min(yJoin, y);
    } else {
      const t = (f - FRONT) / (1 - FRONT);
      const y = yJoin - dropFront * Math.pow(t, vee);
      const [r, i] = radial(dx, dz, y, 0.2);
      tmp[k] = { p: new T.Vector3(ax + dx * (r + out), y, az + dz * (r + out)), i };
    }
  }
  for (let k = 0; k < N; k++) { P.push(tmp[k]!.p); near.push(tmp[k]!.i); }
  // smooth the loop (a chain has no kinks), never into the body: each point only ever moves outwards or up
  for (let it = 0; it < 14; it++) {
    const Q = P.map((p) => p.clone());
    for (let k = 0; k < N; k++) {
      const a = Q[(k + N - 1) % N], b = Q[(k + 1) % N], m = a.clone().add(b).multiplyScalar(0.5);
      const rOld = Math.hypot(P[k].x - ax, P[k].z - az), rNew = Math.hypot(m.x - ax, m.z - az);
      if (rNew >= rOld) { P[k].x = m.x; P[k].z = m.z; }
      // (only behind and at the sides: the front hangs down the chest by design)
      if (m.y > P[k].y && Math.cos((k / N) * Math.PI * 2) < FRONT) P[k].y = m.y;
    }
  }
  // a point the scan missed takes the nearest found point's weights
  for (let k = 0; k < N; k++) if (near[k] < 0) { for (let o = 1; o < N; o++) { const j = near[(k + o) % N] >= 0 ? (k + o) % N : near[(k - o + N) % N] >= 0 ? (k - o + N) % N : -1; if (j >= 0) { near[k] = near[j]; break; } } }
  return { P, near };
}

function chain(T: Three, c: Cloud, W: (n: string) => V, look: AccessoryLook, low: boolean): THREE.BufferGeometry | null {
  const necklace = look.kind === "necklace";
  const th = look.thick;
  const { P, near } = neckLoop(T, c, W, necklace ? 0.075 : 0.095, -0.028, th * 1.5 + 0.0012, 48, 1.0);
  if (near.some((i) => i < 0)) return null;
  const N = P.length;
  const curve = new T.CatmullRomCurve3(P, true, "centripetal");
  // links: the tube's radius swells and narrows every `pitch` (a run of small beads/links, read as a chain at phone size)
  const len = curve.getLength(), pitch = necklace ? 0.0036 : 0.003 + th * 1.2;
  const links = Math.max(40, Math.round(len / pitch));
  const RPL = 2, RS = low ? 4 : 5, TS = links * RPL;
  const tube = new T.TubeGeometry(curve, TS, th, RS, true);
  const pos = tube.getAttribute("position") as THREE.BufferAttribute;
  const ring = new Float32Array(pos.count);
  const pt = new T.Vector3(), cen = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const j = Math.floor(i / (RS + 1));
    ring[i] = j;
    curve.getPointAt((j % TS) / TS, cen);
    const ph = (j % RPL) / RPL;
    const k = 0.45 + 0.85 * Math.sin(Math.PI * (ph + 0.5 / RPL));
    pt.fromBufferAttribute(pos, i).sub(cen).multiplyScalar(k).add(cen);
    pos.setXYZ(i, pt.x, pt.y, pt.z);
  }
  tube.setAttribute("aRing", new T.BufferAttribute(ring, 1));
  tube.computeVertexNormals();
  const idxW = Array.from({ length: N }, (_, k) => avgWeights(c, [near[k]]));
  const tubeW = tube.toNonIndexed(); tube.dispose();
  const rings = tubeW.getAttribute("aRing") as THREE.BufferAttribute;
  const out: THREE.BufferGeometry[] = [finish(T, tubeW, look.main, look.shine, (i) => idxW[Math.round((rings.getX(i) / TS) * N) % N])];
  // the pendant at the front, small: a drop for the necklace, a disc from L4 for the chain
  const front = P[0], fw = idxW[0];
  const outN = new T.Vector3(front.x - W("neck").x, 0, front.z - W("neck").z).normalize();
  const sideV = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), outN).normalize();
  const dn = new T.Vector3().crossVectors(outN, sideV).normalize();
  if (necklace) {
    const gem = new T.OctahedronGeometry(0.0055, 0); gem.scale(0.8, 1.3, 0.5);
    out.push(finish(T, place(T, gem, front.clone().addScaledVector(dn, -0.008).addScaledVector(outN, 0.0025), sideV, dn.clone().multiplyScalar(-1), outN), look.detail, 1, fw));
    if (!low) for (let st = 1; st < Math.max(1, look.stones); st++) {
      const sd = st % 2 ? 1 : -1, step = Math.ceil(st / 2);
      const kk = (sd > 0 ? step * 2 : N - step * 2) % N;
      const g = new T.OctahedronGeometry(0.0024, 0);
      out.push(finish(T, place(T, g, P[kk].clone().addScaledVector(outN, 0.0012), sideV, dn, outN), "#ffffff", 1, idxW[kk]));
    }
  } else if (look.level >= 4) {
    const med = new T.CylinderGeometry(0.0065, 0.0065, 0.0018, 20); med.rotateX(Math.PI / 2);
    out.push(finish(T, place(T, med, front.clone().addScaledVector(dn, -0.0085).addScaledVector(outN, 0.002), sideV, dn, outN), look.second, look.shine, fw));
    if (look.stones > 0 && !low) {
      const g = new T.OctahedronGeometry(0.0026, 0);
      out.push(finish(T, place(T, g, front.clone().addScaledVector(dn, -0.0085).addScaledVector(outN, 0.0035), sideV, dn, outN), "#ffffff", 1, fw));
    }
  }
  return mergeGeometries(out, false);
}

// ── the material and its ink: drawn as the clothes are ─────────────────────

/**
 * As the clothes (toon/clothes clothMaterial): MeshToonMaterial on the same three-step ramp, vertex colours, and the
 * same ink line round it (accessoryInk). Harry, 3 Dec 2026: the first modelled cap was "smooth and glossy" next to
 * cel-shaded people. A vertex's shine (aShine) now only gives a small hard-edged glint (a toon highlight, fixed in
 * the view): the helmet's shell, a lens, a watch's metal. A cap or a beanie has none.
 */
/** `like`: worn as part of the clothes under it (a coat's skirt): their white balance and sheen, so it is one cloth. */
export function accessoryMaterial(T: Three, like?: { whiteBalance: number; poly: boolean }): THREE.Material {
  const gm = new T.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, T.RedFormat);
  gm.minFilter = gm.magFilter = T.NearestFilter; gm.needsUpdate = true;
  const m = new T.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: gm });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aShine; varying float vShine;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvShine = aShine;");
    if (like) sh.fragmentShader = sh.fragmentShader
      .replace("#include <lights_toon_pars_fragment>", `vec3 kaWB(vec3 c) { return mix(c, vec3(dot(c, vec3(0.299, 0.587, 0.114))), ${like.whiteBalance.toFixed(3)}); }\n` + (T.ShaderChunk as Record<string, string>).lights_toon_pars_fragment
        .replace("* directLight.color;", "* kaWB(directLight.color);")
        .replace("reflectedLight.indirectDiffuse += irradiance *", "reflectedLight.indirectDiffuse += kaWB(irradiance) *"))
      .replace("#include <opaque_fragment>", `{
  float kaF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), kaS = ${like.poly ? "smoothstep(0.62, 0.78, kaF) * 0.22" : "smoothstep(0.35, 1.0, kaF) * 0.12"};
  outgoingLight += diffuseColor.rgb * kaS + vec3(kaS * 0.25 * clamp(0.3 + 2.2 * dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), 0.3, 1.0));
}
#include <opaque_fragment>`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vShine;")
      // never darker than ~half its own colour (a place lit by its environment map, not by lights: the garden, look H);
      // the glint: a hard step where the surface faces a fixed light over the camera's shoulder
      .replace("#include <opaque_fragment>", `${like ? "" : "outgoingLight = max(outgoingLight, diffuseColor.rgb * 0.55);"}
float kibGlint = step(0.975, dot(normalize(normal), normalize(vec3(0.35, 0.55, 0.76)))) * clamp(vShine, 0.0, 1.0);
outgoingLight = mix(outgoingLight, vec3(1.0, 0.98, 0.94), kibGlint * 0.7);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `kib-accessories-toon-v5${like ? `-${like.whiteBalance.toFixed(3)}-${like.poly}` : ""}`;
  return m;
}

/** The ink line's material: the people's (people3d outlineMaterial), its width per vertex (aInk × `width`). */
export function accessoryInkMaterial(T: Three, width = 0.0055 * 1.3): THREE.Material {
  const m = new T.MeshBasicMaterial({ color: 0x15171c, side: T.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aInk;")
      .replace("#include <begin_vertex>", `vec3 transformed = vec3(position) + normalize(normal) * (${width.toFixed(5)} * aInk);`)
      .replace("#include <project_vertex>", "#include <project_vertex>\nmvPosition.z -= 0.015 * step(0.001, aInk);\ngl_Position = projectionMatrix * mvPosition;");
  };
  m.customProgramCacheKey = () => `kib-accessories-ink-${width.toFixed(5)}`;
  return m;
}

/**
 * The ink line round a worn item: a child of its mesh (removed with it), the same points and skin, drawn back side
 * out. A part painted with ink 0 (a seam, an inside wall) gets none. `userData.ink`: not part of the item's surface.
 */
export function accessoryInk(T: Three, mesh: THREE.SkinnedMesh, mat?: THREE.Material): THREE.SkinnedMesh | null {
  if (!mesh.geometry.getAttribute("aInk")) return null;
  const ink = new T.SkinnedMesh(mesh.geometry, mat ?? accessoryInkMaterial(T));
  ink.name = `${mesh.name}Ink`; ink.frustumCulled = false; ink.userData.ink = true; ink.castShadow = false;
  mesh.add(ink);
  ink.bind(mesh.skeleton, mesh.bindMatrix);
  return ink;
}
