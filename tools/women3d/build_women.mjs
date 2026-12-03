#!/usr/bin/env node
/**
 * WOMEN IN 3D (job M, 28 Nov 2026). Harry, asked who builds the woman's body: "you".
 *
 * Three Style A women's bodies made from the team's own Buzz & beard body (toon-p3, the close-cut head
 * every modelled hairstyle is built on), re-shaped as a mesh, the SAME skeleton (54 joints, same names,
 * same parents, same rest turns) so every clip (walk, sit, talk, nod, hug, handshake, the gym poses)
 * plays on her unchanged. Nothing from outside the repo: the body, its picture and its mask are toon-p3's.
 *
 *   w1  Woman        1.68 m in the game (a real 1.65 m: the toon men are 1.83 for a real 1.80)
 *   w2  Fuller, older 1.63 m (mum, nan, the canteen): a fuller waist and hips, softer arms
 *   w3  Girl          1.51 m (a young fan, 12-13): a child's build, the head a touch smaller
 *
 * How (each joint moves WITH the skin, so the bones keep their turns and every clip means the same):
 *   - torso (hips, spine, shoulders): a field by height: narrower shoulders and chest, a waist, hips kept
 *     full, a bust and a seat, everything below the neck scaled down to her height;
 *   - arms and legs: each bone's piece moved to its new joint and scaled along the bone (her height) and
 *     across it (slimmer arms and calves); hands and feet a size smaller, the soles kept on the ground;
 *   - neck and head: one piece, a slimmer neck, the head scaled a touch about the neck joint, and a softer
 *     face (a narrower jaw, a smaller chin) that leaves the skull above the ears alone, so the modelled hair
 *     still sits on it; the face's measured spots move by the same rule (faceFileLandmarks, keyed by file).
 *   The joints and bind matrices are rebuilt from the moved joints; the kit lines, face and hand numbers in
 *   the file's extras are moved too.
 *
 *   node tools/women3d/build_women.mjs --tools=<dir with @gltf-transform core/extensions, meshoptimizer> [w1 w2 w3]
 *   node scripts/perf3d/shrink-models.mjs --tools=<dir> star/women3d/toon-w1.glb star/women3d/toon-w2.glb star/women3d/toon-w3.glb
 * Writes public/star/women3d/toon-<id>.glb (float, then packed as the other Style A bodies) and
 * lib/star/people/womenLandmarks.ts (the moved face spots and heights; generated, do not edit by hand).
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const ROOT = new URL("../../", import.meta.url).pathname;
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const want = args.filter((a) => !a.startsWith("--"));
const req = createRequire(path.join(path.resolve(opt("tools") ?? process.env.SHRINK_TOOLS ?? ROOT), "noop.js"));
const { NodeIO } = req("@gltf-transform/core");
const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const r4 = (v) => Math.round(v * 1e4) / 1e4;
/** Piecewise-linear through [y, value] knots (y ascending). */
const knots = (K) => (y) => { if (y <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (y <= K[i][0]) { const t = (y - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); const s = t * t * (3 - 2 * t); return mix(K[i - 1][1], K[i][1], s); } return K[K.length - 1][1]; };

/** h3's measured face (faceLandmarks.ts TOON_FACE_LANDMARKS.h3, as tools/hair3d/reshape_heads.mjs carries it). */
const LM_H3 = {"eyes":[[-0.0515,1.6776,0.0176,0.0098],[0.0439,1.6776,0.0193,0.0098]],"iris":[[-0.0504,1.6799,0.0098],[0.0424,1.6799,0.0103]],"eyeZ":0.1458,"browY":1.7064,"nose":[-0.006,1.622,0.1931],"mouth":[-0.0001,1.5809,0.0325,0.1734],"chinY":1.5209,"colors":{"white":"#ddd5cf","lid":"#7b472d","lash":"#35231c"}};

/**
 * Each body's dials (y in the man's rest metres).
 *   sv     everything below the neck scaled to her height (about the floor)
 *   wx/wz  the torso's width / depth at each height (x about the middle, z about the torso's own middle)
 *   bust, seat  metres added at the front of the chest / the back of the hips
 *   arm    [upper, fore] girth; leg [thigh, shin] girth; hand, foot: a size (soles kept on the ground)
 *   head   the head's size about the neck joint; neck: the neck's girth; jaw: how much narrower the jaw is
 */
/**
 * REBUILD (3 Dec 2026, docs/plans/WOMEN_REBUILD.md option C). Harry: "that is not a WOMAN". Her proportions are now
 * MEASURED off MakeHuman's own woman against the game's man (tools/human3d/female_shape.py → tools/women3d/mh_measures.json):
 * the torso's width, front and back depth at every height between the hips and the neck; the arms', legs' and neck's girth;
 * the hand; the head's size. `s` is how much of MakeHuman's change she takes (1 all of it), clamped.
 * New dials: `lift` a longer neck (metres, the head raised on it), `back` the head carried further back (metres: the
 * man's head juts forward), `nose`; `jaw`/`chin` stronger than before.
 */
const MH = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/women3d/mh_measures.json"), "utf8"));
const TOON_HIPS = 0.8863, TOON_NECK = 1.5128; // toon-p3's Hips and neck joints (rest), where t = 0 and t = 1
const clampv = (v, a, b) => Math.max(a, Math.min(b, v));
/** MakeHuman's torso ratio (col 1 width, 2 front depth, 3 back depth) as knots in the man's y, smoothed, taken by s, clamped. */
function mhKnots(id, col, s, lim, cap) {
  const rows = MH[id].torso.filter((r) => r[0] <= 0.95);
  return knots(rows.map((r, i) => {
    const a = rows[Math.max(0, i - 1)][col], b = r[col], c = rows[Math.min(rows.length - 1, i + 1)][col];
    const v = (a + 2 * b + c) / 4, t = r[0];
    const [lo, hi] = cap?.(t) ?? lim;
    return [TOON_HIPS + t * (TOON_NECK - TOON_HIPS), clampv(1 + (v - 1) * s, lo, hi)];
  }));
}
const mhLimb = (id, nm, s) => 1 + (MH[id].limbs[nm].girth - 1) * s;
const mhBody = (id, o) => {
  const S = o.s ?? 0.85;
  return {
    ...o,
    wx: mhKnots(id, 1, S, [0.76, 1.2], (t) => (t > 0.78 ? [o.shoulders ?? 0.85, 1] : null)),
    wf: mhKnots(id, 2, 0.8, [0.84, 1.08]),
    wb: mhKnots(id, 3, 0.6, [0.86, 1.18]),
    arm: [mhLimb(id, "upperArm", S), mhLimb(id, "foreArm", S)],
    leg: [mhLimb(id, "thigh", S), mhLimb(id, "shin", S)],
    neck: Math.min(o.neckMax ?? 0.8, mhLimb(id, "neck", 1)),
    hand: 1 + ((MH[id].hand ?? 0.85) - 1) * 0.65,
    head: o.head ?? 1 + (((MH[id].head[0] + MH[id].head[1] + MH[id].head[2]) / 3) - 1) * 0.8,
  };
};
const BODIES = {
  w1: mhBody("w1", { label: "Woman", sv: 0.892, jaw: 0.32, chin: 1.6, nose: 0.42, hipFlare: 0, lift: 0.024, back: 0.012, bust: 0, seat: 0.012, foot: 0.86, shoulders: 0.88 }),
  w2: mhBody("w2", { label: "Fuller, older", sv: 0.88, jaw: 0.24, chin: 1.2, nose: 0.34, hipFlare: 0, lift: 0.014, back: 0.008, bust: 0, seat: 0.016, foot: 0.86, shoulders: 0.88, s: 0.75, neckMax: 0.84 }),
  w3: mhBody("w3", { label: "Girl", sv: 0.802, jaw: 0.3, chin: 1.4, nose: 0.38, hipFlare: 0, lift: 0.016, back: 0.008, bust: 0.006, seat: 0.006, foot: 0.84, shoulders: 0.84, s: 0.55, head: 0.9 }),
};

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const GROUP = (n) => /^(Left|Right)(Arm|ForeArm|Hand)/.test(n) ? "arm" : /^(Left|Right)(UpLeg|Leg|Foot|ToeBase)$/.test(n) ? "leg" : /^(neck|Head|head_end|headfront)$/.test(n) ? "head" : "torso";
const CHILD = { LeftArm: "LeftForeArm", LeftForeArm: "LeftHand", RightArm: "RightForeArm", RightForeArm: "RightHand", LeftUpLeg: "LeftLeg", LeftLeg: "LeftFoot", RightUpLeg: "RightLeg", RightLeg: "RightFoot" };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return scl(a, 1 / l); };
const Mmul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const inv = (m) => {
  // general 4x4 inverse (column-major)
  const a = m, o = new Array(16);
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = a;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  const det = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return o;
};
const applyM = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];

const lmOut = {};
for (const id of want.length ? want : Object.keys(BODIES)) {
  const B = BODIES[id];
  const doc = await io.read(path.join(ROOT, "public/star/people3d/toon-p3.glb"));
  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  const ex = structuredClone(scene.getExtras());
  const q = ex.quant;
  const body = root.listNodes().find((n) => n.getName() === "Body");
  const skin = body.getSkin();
  const jointNodes = skin.listJoints();
  const names = jointNodes.map((j) => j.getName());
  // the true pivots: each joint node's own world spot (the extras' left middle finger is 34 mm off its node in toon-p3)
  const NODEW = Object.fromEntries(jointNodes.map((j) => { const w = j.getWorldMatrix(); return [j.getName(), [w[12], w[13], w[14]]]; }));
  // the bind spots the skin really uses: bone world at bind = D x inverse(IBM) (D: the file's unpacking)
  const D = [q.scale, 0, 0, 0, 0, q.scale, 0, 0, 0, 0, q.scale, 0, q.offset[0], q.offset[1], q.offset[2], 1];
  const ibm0 = skin.getInverseBindMatrices();
  const BIND = jointNodes.map((_, k) => Mmul(D, inv(ibm0.getElement(k, []))));
  const BINDP = Object.fromEntries(jointNodes.map((j, k) => [j.getName(), [BIND[k][12], BIND[k][13], BIND[k][14]]]));
  const J = (n) => BINDP[n] ?? ex.joints[n];
  const prim = body.getMesh().listPrimitives()[0];
  const aP = prim.getAttribute("POSITION"), aJ = prim.getAttribute("JOINTS_0"), aW = prim.getAttribute("WEIGHTS_0"), aU = prim.getAttribute("TEXCOORD_0");
  const n = aP.getCount();
  const F0 = { eyeY: ex.face.eyeY, browY: ex.face.browY, chinY: ex.face.chinY, mouthY: LM_H3.mouth[1] };

  // ── the torso field ──
  const zMid = (y) => mix(0.02, 0.03, sm(0.9, 1.3, y));
  const bustAt = (p) => {
    const [x, y, z] = p;
    if (z < 0.02) return [0, 0, 0];
    const g = Math.exp(-(((Math.abs(x) - 0.083) / 0.06) ** 2) - (((y - 1.262) / 0.06) ** 2)) * sm(0.02, 0.12, z);
    return [Math.sign(x) * 0.12 * g * B.bust, -0.2 * g * B.bust, g * B.bust];
  };
  const seatAt = (p) => {
    const [x, y, z] = p;
    if (z > -0.02) return [0, 0, 0];
    const g = Math.exp(-(((Math.abs(x) - 0.075) / 0.07) ** 2) - (((y - 0.86) / 0.07) ** 2)) * sm(-0.02, -0.09, z);
    return [0, 0, -g * B.seat];
  };
  const torso = (p) => {
    const [x, y, z] = p;
    const zc = zMid(y);
    const b = bustAt(p), s = seatAt(p);
    // front and back depth apart (MakeHuman's woman: a chest out front, a flatter back), blended across the middle
    const d = z - zc, wz = B.wz ? B.wz(y) : mix(B.wb(y), B.wf(y), sm(-0.02, 0.02, d));
    return [x * B.wx(y) + b[0], y * B.sv + b[1], zc + d * wz + b[2] + s[2]];
  };

  // ── the joints, moved with the skin ──
  const NJ = {};
  const M = {};      // per bone: (v) => moved v, for the vertices it carries
  // torso joints (and the shoulders) ride the torso field
  for (const nm of names) if (GROUP(nm) === "torso") { NJ[nm] = torso(J(nm)); M[nm] = torso; }
  // the neck and head: one piece about the neck joint, scaled by B.head, the face softened first
  const neck0 = J("neck"), neck1 = torso(neck0);
  NJ.neck = neck1;
  const face = (p) => {
    let [x, y, z] = p;
    const s = Math.sign(x) || 1;
    // a narrower, softer jaw: from under the cheekbones to the jaw's edge, the front of the head only
    const w = sm(F0.eyeY - 0.025, F0.mouthY - 0.01, y) * sm(F0.chinY - 0.045, F0.chinY - 0.01, y) * sm(-0.045, 0.03, z);
    x = x * (1 - B.jaw * w);
    // a smaller chin: lifted a little and set back
    const chin = Math.exp(-(((y - F0.chinY) / 0.022) ** 2)) * sm(0.04, 0.11, z) * sm(0.06, 0.015, Math.abs(x));
    y += 0.004 * B.chin * chin; z -= 0.004 * B.chin * chin;
    // a shorter lower face: below the mouth, everything drawn up towards it (a smaller, rounder chin)
    const lower = sm(F0.mouthY + 0.005, F0.mouthY - 0.02, y) * sm(-0.05, 0.02, z) * sm(F0.chinY - 0.05, F0.chinY - 0.02, y);
    y += (F0.mouthY - y) * 0.13 * B.chin * lower;
    // a smaller nose
    const nz = LM_H3.nose;
    const gn = Math.exp(-(((x - nz[0]) ** 2 + (y - nz[1]) ** 2 + (z - nz[2]) ** 2) / (2 * 0.016 ** 2)));
    x = nz[0] + (x - nz[0]) * (1 - (B.nose ?? 0.14) * gn); z = z - 0.005 * gn * (B.nose ? B.nose / 0.14 : 1);
    // a softer brow ridge
    const brow = Math.exp(-(((y - (F0.browY - 0.004)) / 0.012) ** 2)) * sm(0.1, 0.16, z);
    z -= 0.004 * brow;
    // a little fullness high on the cheek
    const ch = Math.exp(-(((Math.abs(x) - 0.06) / 0.025) ** 2) - (((y - (F0.eyeY - 0.035)) / 0.02) ** 2)) * sm(0.04, 0.12, z);
    x += s * 0.002 * ch; z += 0.0015 * ch;
    return [x, y, z];
  };
  const collarY = ex.kit.collarY;
  const headPiece = (p) => {
    // her slimmer neck: between the collar and the jaw, about the neck's own line
    const nk = sm(collarY - 0.035, collarY + 0.005, p[1]) * sm(F0.chinY + 0.005, F0.chinY - 0.035, p[1]);
    const g = mix(1, B.neck, nk);
    const pf = face(p);
    const q0 = [neck0[0] + (pf[0] - neck0[0]) * g, pf[1], neck0[2] + (pf[2] - neck0[2]) * mix(1, (1 + B.neck) / 2, nk)];
    return add(add(neck1, scl(sub(q0, neck0), B.head)), up(p[1]));
  };
  // a longer neck: from the collar up to the jaw the neck stretches by `lift`, the head above it rides up and a little back
  const up = (y) => { const k = sm(collarY + 0.006, F0.chinY - 0.005, y); return [0, (B.lift ?? 0) * k, -(B.back ?? 0) * k]; };
  for (const nm of ["neck", "Head", "head_end", "headfront"]) { NJ[nm] = add(add(neck1, scl(sub(J(nm), neck0), B.head)), up(J(nm)[1])); M[nm] = headPiece; }
  // arms and legs: down each chain from its first joint
  const limb = (nm, parentMoved) => {
    const g = GROUP(nm);
    const j0 = J(nm);
    const j1 = NJ[nm] ?? parentMoved(j0);
    NJ[nm] = j1;
    const isHand = /Hand/.test(nm), isFoot = /Foot|ToeBase/.test(nm);
    let f;
    if (isFoot) {
      // a smaller foot about the ankle; down by the body's own height scale, so the sole stays on the ground
      const k = B.foot;
      f = (v) => [j1[0] + (v[0] - j0[0]) * k, j1[1] + (v[1] - j0[1]) * B.sv, j1[2] + (v[2] - j0[2]) * k];
    } else if (isHand) {
      const k = B.hand;
      f = (v) => add(j1, scl(sub(v, j0), k));
    } else {
      const c = CHILD[nm];
      const d = nrm(sub(J(c), j0));
      const L = B.sv;
      const R = g === "arm" ? (/ForeArm/.test(nm) ? B.arm[1] : B.arm[0]) : (/UpLeg/.test(nm) ? B.leg[0] : B.leg[1]);
      // her hips: the outside of the top of each thigh pushed out (a woman's hip width is at the top of the thigh, not the pelvis)
      const len = Math.hypot(...sub(J(c), j0)), sx = Math.sign(j0[0]) || 1;
      const flare = /UpLeg/.test(nm) ? (B.hipFlare ?? 0) : 0;
      f = (v) => {
        const r = sub(v, j0); const a = dot(r, d); const perp = sub(r, scl(d, a));
        const o = add(j1, add(scl(d, a * L), scl(perp, R)));
        if (flare) { const out = Math.max(0, (perp[0] * sx) / (Math.hypot(...perp) || 1)); o[0] += sx * flare * out * (1 - sm(0.05, 0.5, a / len)); }
        return o;
      };
    }
    M[nm] = f;
    for (const cn of names) {
      const node = jointNodes[names.indexOf(cn)];
      if (node.getParentNode && node.getParentNode()?.getName() === nm) limb(cn, f);
    }
  };
  // gltf-transform: a node's parent
  const parentOf = new Map();
  for (const nd of root.listNodes()) for (const c of nd.listChildren()) parentOf.set(c, nd);
  for (const nd of jointNodes) nd.getParentNode = () => parentOf.get(nd) ?? null;
  for (const top of ["LeftArm", "RightArm", "LeftUpLeg", "RightUpLeg"]) limb(top, torso);

  // ── the vertices: every bone's own move, blended by the skin weights ──
  const P = new Float32Array(n * 3), UV = new Float32Array(n * 2), W4 = new Float32Array(n * 4);
  const orig = new Float32Array(n * 3);
  let most = 0;
  for (let i = 0; i < n; i++) {
    const e = aP.getElement(i, []);
    const p = [e[0] * q.scale + q.offset[0], e[1] * q.scale + q.offset[1], e[2] * q.scale + q.offset[2]];
    orig.set(p, i * 3);
    const jj = aJ.getElement(i, []), ww = aW.getElement(i, []);
    const ws = aW.getNormalized() ? ww : ww;
    let tot = 0; const o = [0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const w = ws[k]; if (!(w > 0)) continue;
      const f = M[names[jj[k]]] ?? torso;
      const v = f(p);
      o[0] += v[0] * w; o[1] += v[1] * w; o[2] += v[2] * w; tot += w;
    }
    const v = scl(o, 1 / (tot || 1));
    P.set(v, i * 3);
    W4.set(ws.map((w) => w / (tot || 1)), i * 4);
    const u = aU.getElement(i, []); UV.set([u[0], u[1]], i * 2);
    most = Math.max(most, Math.hypot(...sub(v, p)));
  }

  // normals: from the moved triangles, welded by the original position (no seams at the picture's cuts)
  const idx = prim.getIndices().getArray();
  const key = (i) => `${Math.round(orig[i * 3] * 2e4)},${Math.round(orig[i * 3 + 1] * 2e4)},${Math.round(orig[i * 3 + 2] * 2e4)}`;
  const weld = new Map(); const wid = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = key(i); let w = weld.get(k); if (w === undefined) { w = weld.size; weld.set(k, w); } wid[i] = w; }
  const acc = new Float64Array(weld.size * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const pa = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], pb = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], pc = [P[c * 3], P[c * 3 + 1], P[c * 3 + 2]];
    const u1 = sub(pb, pa), u2 = sub(pc, pa);
    const cr = [u1[1] * u2[2] - u1[2] * u2[1], u1[2] * u2[0] - u1[0] * u2[2], u1[0] * u2[1] - u1[1] * u2[0]];
    for (const v of [a, b, c]) { acc[wid[v] * 3] += cr[0]; acc[wid[v] * 3 + 1] += cr[1]; acc[wid[v] * 3 + 2] += cr[2]; }
  }
  const N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const w = wid[i]; const v = nrm([acc[w * 3], acc[w * 3 + 1], acc[w * 3 + 2]]); N.set(v, i * 3); }

  prim.getAttribute("POSITION").setArray(P).setNormalized(false);
  prim.getAttribute("NORMAL").setArray(N).setNormalized(false);
  aU.setArray(UV).setNormalized(false);
  aW.setArray(W4).setNormalized(false);

  // ── the skeleton: each joint's world spot moved, its turn kept; the bind matrices rebuilt ──
  // top-down: a joint's local spot = its parent's (new) world inverse × its new world spot
  const ordered = [];
  const visit = (nd) => { if (names.includes(nd.getName())) ordered.push(nd); for (const c of nd.listChildren()) visit(c); };
  visit(root.listNodes().find((x) => x.getName() === "Armature"));
  let worstJ = 0;
  for (const nd of ordered) worstJ = Math.max(worstJ, Math.hypot(...sub(NODEW[nd.getName()], BINDP[nd.getName()])));
  for (const nd of ordered) {
    const par = parentOf.get(nd);
    const pw = par.getWorldMatrix();
    // the node keeps its own offset from its bind spot (0 everywhere but toon-p3's left middle finger), scaled with the hand
    const nm = nd.getName(), off = sub(NODEW[nm], BINDP[nm]);
    const local = applyM(inv(pw), add(NJ[nm], scl(off, /Hand/.test(nm) ? B.hand : 1)));
    nd.setTranslation(local);
  }
  const ibm = skin.getInverseBindMatrices();
  // the rule (bone world × inverse bind = the unpacking D; ours are plain metres, so D is gone), checked on the file as it came
  {
    let worst = 0;
    for (let k = 0; k < names.length; k++) {
      const want = Mmul(inv(BIND[k]), D), have = ibm.getElement(k, []);
      let w1 = 0; for (let e = 0; e < 16; e++) w1 = Math.max(w1, Math.abs(want[e] - have[e]) / (Math.abs(have[e]) + 1));
      if (w1 > 1e-3 && process.env.WDEBUG) console.log('ibm off', names[k], w1.toFixed(4));
      worst = Math.max(worst, w1);
    }
    if (worst > 1e-3) throw new Error(`bind matrices: the rule does not match the file (${worst})`);
  }
  const IB = new Float32Array(names.length * 16);
  for (let k = 0; k < names.length; k++) { const Bn = BIND[k].slice(); const p = NJ[names[k]]; Bn[12] = p[0]; Bn[13] = p[1]; Bn[14] = p[2]; IB.set(inv(Bn), k * 16); }
  ibm.setArray(IB);
  for (const e of root.listExtensionsUsed()) if (["EXT_meshopt_compression", "KHR_mesh_quantization"].includes(e.extensionName)) e.dispose();

  // ── the extras: joints, kit lines, face, hands, fingers ──
  const ty = (y) => r4(y * B.sv);
  for (const nm of Object.keys(ex.joints)) if (NJ[nm]) ex.joints[nm] = NJ[nm].map(r4);
  ex.kit = { ...ex.kit, hemY: ty(ex.kit.hemY), sockY: ty(ex.kit.sockY), bootY: ty(ex.kit.bootY), collarY: r4(torso([0, ex.kit.collarY, 0])[1]), shortsLoY: ty(ex.kit.shortsLoY) };
  const H = (p) => headPiece(p);
  const fp = H([0.045, ex.face.eyeY, LM_H3.eyeZ]);
  ex.face = { chinY: r4(H([0, ex.face.chinY, LM_H3.mouth[3] - 0.03])[1]), eyeY: r4(fp[1]), browY: r4(H([0.045, ex.face.browY, LM_H3.eyeZ + 0.01])[1]), frontZ: r4(H([LM_H3.nose[0], LM_H3.nose[1], ex.face.frontZ])[2]) };
  for (const s of ["L", "R"]) if (ex.hands?.[s]) ex.hands[s].len = r4(ex.hands[s].len * B.hand);
  if (ex.fingers) for (const s of ["L", "R"]) for (const f of Object.keys(ex.fingers[s])) ex.fingers[s][f].len = r4(ex.fingers[s][f].len * B.hand);
  const out = `toon-${id}`;
  ex.model = out;
  ex.woman = { id, label: B.label, height: r4(Math.max(...Array.from({ length: n }, (_, i) => P[i * 3 + 1]))) };
  delete ex.quant;
  scene.setExtras(ex);

  // the face's spots, moved by the same rule
  const lm = LM_H3;
  const pt = (x, y, z) => H([x, y, z]);
  const eyes = lm.eyes.map(([x, y, hw, hh]) => { const c = pt(x, y, lm.eyeZ), a = pt(x - hw, y, lm.eyeZ), b = pt(x + hw, y, lm.eyeZ), u = pt(x, y + hh, lm.eyeZ), d = pt(x, y - hh, lm.eyeZ); return [r4(c[0]), r4(c[1]), r4((b[0] - a[0]) / 2), r4((u[1] - d[1]) / 2)]; });
  const iris = lm.iris.map(([x, y, r]) => { const c = pt(x, y, lm.eyeZ), a = pt(x - r, y, lm.eyeZ), b = pt(x + r, y, lm.eyeZ); return [r4(c[0]), r4(c[1]), r4((b[0] - a[0]) / 2)]; });
  const eyeZ = r4((pt(lm.iris[0][0], lm.iris[0][1], lm.eyeZ)[2] + pt(lm.iris[1][0], lm.iris[1][1], lm.eyeZ)[2]) / 2);
  const mo = pt(lm.mouth[0], lm.mouth[1], lm.mouth[3]), ma = pt(lm.mouth[0] - lm.mouth[2], lm.mouth[1], lm.mouth[3] - 0.01), mb = pt(lm.mouth[0] + lm.mouth[2], lm.mouth[1], lm.mouth[3] - 0.01);
  lmOut[out] = { eyes, iris, eyeZ, browY: r4(pt(0.045, lm.browY, lm.eyeZ + 0.01)[1]), nose: pt(...lm.nose).map(r4), mouth: [r4(mo[0]), r4(mo[1]), r4((mb[0] - ma[0]) / 2), r4(mo[2])], chinY: r4(pt(0, lm.chinY, lm.mouth[3] - 0.02)[1]), colors: lm.colors };
  // the head as one piece: where the h3 hair must go on her (hair files are rebuilt on her own scalp: tools/women3d/build_hair_women.sh)
  lmOut[out].__head = { neck0, neck1: neck1.map(r4), scale: B.head };

  fs.mkdirSync(path.join(ROOT, "public/star/women3d"), { recursive: true });
  await io.write(path.join(ROOT, "public/star/women3d", `${out}.glb`), doc);
  console.log(`${id} ${B.label}: ${out}.glb  height ${ex.woman.height} m, the most a vertex moved ${(most * 100).toFixed(1)} cm, a node off its bind spot by up to ${(worstJ * 1000).toFixed(2)} mm; face ${JSON.stringify(ex.face)}; kit ${JSON.stringify(ex.kit)}`);
}

// the generated landmarks file (merged with what is there, so one body can be rebuilt alone)
const LMF = path.join(ROOT, "lib/star/people/womenLandmarks.ts");
let have = {};
if (fs.existsSync(LMF)) { const m = fs.readFileSync(LMF, "utf8").match(/= (\{[\s\S]*\});\s*$/m); if (m) have = JSON.parse(m[1]); }
const all = { ...have, ...Object.fromEntries(Object.entries(lmOut).map(([k, v]) => { const { __head, ...rest } = v; return [k, rest]; })) };
fs.writeFileSync(LMF, `/**
 * WHERE THE FACE IS ON EACH WOMAN'S BODY FILE (job M), keyed by the file's model name. Generated by
 * tools/women3d/build_women.mjs from the Buzz & beard head's own measured face (faceLandmarks.ts h3),
 * moved by the same rule that shaped her. Do not edit by hand: build again.
 */
import type { ToonFaceLandmarks } from "../style3d/toon/faceLandmarks";

export const WOMEN_FACE_LANDMARKS: Record<string, ToonFaceLandmarks> = ${JSON.stringify(all)};
`);
console.log("wrote", path.relative(ROOT, LMF));
