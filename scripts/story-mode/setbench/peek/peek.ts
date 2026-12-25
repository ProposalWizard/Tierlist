/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE QUICK LOOK's drawing half (peek.mjs runs it in plain node): builds one of the story's places with the real
 * builder, stands wooden people on its marks and draws it with a small software drawer. No browser, no lock, two
 * seconds. It has the shapes, the colours, the painted textures and roughly the light; not the style (lines, bands,
 * grain, bloom) and not the real people. For judging what is in the picture and where, before the album's turn.
 */
import * as T from "three";
import { MiniCanvas, MiniPath } from "./minicanvas";
(globalThis as any).Path2D = MiniPath;
(globalThis as any).Image = class { onerror: any; onload: any; set src(_: string) { setTimeout(() => this.onerror?.(new Error("no pictures here")), 0); } };
(globalThis as any).document = { createElement: () => new MiniCanvas(), createElementNS: () => new MiniCanvas() };
(globalThis as any).window = globalThis; (globalThis as any).self = globalThis;
(globalThis as any).fetch = async () => { throw new Error("no net"); };
import { MOODS, applyMood } from "@/lib/star/cutscene/presets/moods";
import { STYLES } from "@/lib/star/style3d/styles";
import { LOCATIONS } from "@/lib/star/cutscene/presets/locations";
import { buildSet } from "@/lib/star/cutscene/locations3d";
import { TalkLight, TALK_LIGHT } from "@/lib/star/cutscene/presets/talkLight";

type V3 = [number, number, number];
export interface Peek { set: string; mood?: string; options?: any; t?: number; w: number; h: number; shot?: { pos: V3; look: V3; lens: number }; people?: { mark?: string; at?: V3; yaw?: number; sit?: boolean; top?: string; hair?: string; legs?: string }[]; acts?: Record<string, number>; /** whose shot it is: his place in `people` */ on?: number }

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255));
const toS = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

function wooden(p: NonNullable<Peek["people"]>[number], L: any): any {
  const g = new T.Group(), m = p.mark ? L.marks[p.mark] : null, skin = "#d9a27c", put = (geo: any, c: string, x: number, y: number, z: number, rx = 0) => { const me = new T.Mesh(geo, new T.MeshLambertMaterial({ color: c })); me.position.set(x, y, z); me.rotation.x = rx; g.add(me); };
  const top = p.top ?? "#41516e", legs = p.legs ?? "#2b2e37", hair = p.hair ?? "#2b1b12", dy = p.sit ? -0.42 : 0;
  put(new T.SphereGeometry(0.105, 12, 10).scale(0.9, 1.2, 1), skin, 0, 1.63 + dy, 0.02); put(new T.SphereGeometry(0.112, 12, 8, 0, 6.3, 0, 1.6).scale(0.95, 1.1, 1.02), hair, 0, 1.655 + dy, 0); put(new T.SphereGeometry(0.02, 6, 5), skin, 0, 1.61 + dy, 0.125);
  put(new T.CapsuleGeometry(0.17, 0.34, 4, 12).scale(1.15, 1, 0.72), top, 0, 1.2 + dy, 0);
  for (const s of [-1, 1]) { put(new T.CapsuleGeometry(0.05, 0.5, 3, 8), top, s * 0.24, 1.13 + dy, 0.02); if (p.sit) { put(new T.CapsuleGeometry(0.075, 0.36, 3, 8), legs, s * 0.1, 0.53, 0.2, Math.PI / 2); put(new T.CapsuleGeometry(0.06, 0.36, 3, 8), legs, s * 0.1, 0.27, 0.42); } else put(new T.CapsuleGeometry(0.075, 0.76, 3, 8), legs, s * 0.09, 0.45, 0); put(new T.BoxGeometry(0.09, 0.08, 0.26), "#1d1c1f", s * 0.1, 0.04, p.sit ? 0.48 : 0.05); }
  const at = p.at ?? m?.pos ?? [0, 0, 0]; g.position.set(at[0], at[1], at[2]); g.rotation.y = p.yaw !== undefined ? (p.yaw * Math.PI) / 180 : m?.yaw ?? 0; return g;
}

const BUILT = new Map<string, any>();
export function peek(o: Peek): { w: number; h: number; rgb: Uint8Array; draws: number; tris: number; ms: number; note: string } {
  const t0 = Date.now(), L = (LOCATIONS as any)[o.set], moodId = (o.mood ?? L.mood) as any, mood = (MOODS as any)[moodId]; let front = true;
  const kit: any = { mat: (color: any, q: any = {}) => { const { rough: _r, metal: _m, ...rest } = q; void _r; void _m; return new T.MeshLambertMaterial({ color, ...rest }); }, def: {}, tier: "medium" };
  const key = JSON.stringify([o.set, moodId, o.options, o.t]);
  if (!BUILT.has(key)) { for (const b of Array.from(BUILT.values())) b.dispose?.(); BUILT.clear(); const b: any = buildSet(T, kit, "medium", o.set as any, { shirt: "#f0a020", trim: "#141414", club: "Kingsmoor City", lamps: TalkLight.setLamps(mood.lamps), seed: 3, night: moodId.includes("night"), options: o.options } as any); for (let i = 0; i <= 4; i++) b.update(((o.t ?? 1.2) * i) / 4, 0.3); b.group.traverse((x: any) => { if (x.isLight) x.userData.k0 = x.intensity; }); BUILT.set(key, b); }
  const set: any = BUILT.get(key); set.group.traverse((x: any) => { if (x.isLight) x.intensity = x.userData.k0; });
  const root = new T.Scene(); root.add(set.group); for (const p of o.people ?? []) root.add(wooden(p, L));
  const S = o.shot ?? L.establish, A = o.w / o.h, cam = new T.PerspectiveCamera((2 * Math.atan(12 / (S.lens * Math.min(1, A))) * 180) / Math.PI, A, 0.05, 400); cam.position.set(...(S.pos as V3)); cam.lookAt(...(S.look as V3)); cam.updateMatrixWorld(true);
  // the light as the director mixes it for the story (light: "soft", presets/talkLight.ts), the look's steps (kit.ts gradient), the curve and the grade (post.ts)
  const d0: any = structuredClone(applyMood(STYLES.golden, moodId)); if (L.indoor) d0.hemi.intensity *= 0.6; d0.sun.intensity *= 0.82; d0.hemi.intensity *= 1.3; d0.post.vignette *= 0.7;
  const def: any = TalkLight.look(d0), C = (c: string) => new T.Color(c), post = def.post, talk = new TalkLight(T, moodId);
  const hemi0 = new T.HemisphereLight(def.hemi.sky, def.hemi.ground, def.hemi.intensity), sun0 = new T.DirectionalLight(def.sun.color, def.sun.intensity); sun0.position.set(...(def.sunDir as V3)).multiplyScalar(100); root.add(hemi0, sun0, sun0.target, talk.key); root.updateMatrixWorld(true); talk.bind(root);
  const faces = (o.people ?? []).map((p, i) => { const m = p.mark ? L.marks[p.mark] : null, at = p.at ?? m?.pos ?? [0, 0, 0]; return { id: String(i), at: [at[0], at[1] + (p.sit ? 1.11 : 1.53), at[2]] as V3, yaw: p.yaw !== undefined ? (p.yaw * Math.PI) / 180 : m?.yaw ?? 0 }; }).filter((f) => Math.hypot(f.at[0] - S.look[0], f.at[2] - S.look[2]) < 4);
  const gain = talk.frame({ faces, on: o.on === undefined ? null : String(o.on), camera: S.pos as V3, sunDir: def.sunDir, sunlit: () => true }); post.exposure *= gain;
  const sd = new T.Vector3(...(def.sunDir as V3)).normalize(), sunC = C(def.sun.color).multiplyScalar(sun0.intensity), hemis: { s: any; g: any; up: any }[] = [], pts: { p: any; c: any; r: number; k: number }[] = [], fog = def.fog, fogC = C(fog.color);
  root.traverse((x: any) => { if (!x.visible) return; if (x.isPointLight) pts.push({ p: x.getWorldPosition(new T.Vector3()), c: x.color.clone().multiplyScalar(x.intensity), r: x.distance, k: x.decay }); else if (x.isHemisphereLight) hemis.push({ s: x.color.clone().multiplyScalar(x.intensity), g: x.groundColor.clone().multiplyScalar(x.intensity), up: x === talk.key ? x.position.clone().normalize() : new T.Vector3(0, 1, 0) }); });
  // (a thing: twelve even steps; a person: his two soft ones)
  let man = false; const band = (d: number) => { if (man) { const x = Math.min(1, Math.max(0, (Math.max(0, d) + TALK_LIGHT.lift - 0.1) / 0.22)); return 0.41 + 0.57 * x * x * (3 - 2 * x); } return 0.235 + 0.765 * Math.min(1, Math.floor((d * 0.5 + 0.5) * 12) / 11); }, IP = 1 / Math.PI, L3: V3 = [0, 0, 0];
  const shade = (px: number, py: number, pz: number, nx: number, ny: number, nz: number): V3 => {
    let a = 0, b = 0, c = 0; for (const h of hemis) { const k = (nx * h.up.x + ny * h.up.y + nz * h.up.z) * 0.5 + 0.5; a += h.g.r + (h.s.r - h.g.r) * k; b += h.g.g + (h.s.g - h.g.g) * k; c += h.g.b + (h.s.b - h.g.b) * k; }
    const s0 = band(nx * sd.x + ny * sd.y + nz * sd.z); a += sunC.r * s0; b += sunC.g * s0; c += sunC.b * s0;
    for (const l of pts) { const dx = l.p.x - px, dy = l.p.y - py, dz = l.p.z - pz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3; if (l.r > 0 && d >= l.r) continue; let q = 1 / Math.max(0.01, Math.pow(d, l.k)); if (l.r > 0) { const w = 1 - Math.pow(d / l.r, 4); q *= w * w; } q *= band((nx * dx + ny * dy + nz * dz) / d); a += l.c.r * q; b += l.c.g * q; c += l.c.b * q; }
    L3[0] = a * IP; L3[1] = b * IP; L3[2] = c * IP; return L3;
  };
  const W = o.w, H = o.h, Z = new Float32Array(W * H).fill(Infinity), col = new Float32Array(W * H * 3); const sky = C(def.sky.mid); for (let i = 0; i < W * H; i++) { col[i * 3] = sky.r; col[i * 3 + 1] = sky.g; col[i * 3 + 2] = sky.b; }
  let draws = 0, tris = 0; const jobs: { me: any; mats: any; order: number; man: boolean }[] = [];
  root.traverseVisible((x: any) => { if (x.isMesh) { let par = x, inSet = false; while (par) { if (par === set.group) inSet = true; par = par.parent; } const n = ((x.geometry.index?.count ?? x.geometry.attributes.position.count) / 3) * (x.isInstancedMesh ? x.count : 1); if (inSet) { draws++; tris += n; } jobs.push({ me: x, man: !inSet, mats: x.material, order: (x.material.transparent ? 1000 : 0) + (x.renderOrder ?? 0) }); } });
  jobs.sort((a, b) => a.order - b.order);
  const view = cam.matrixWorldInverse, f = 1 / Math.tan((cam.fov * Math.PI) / 360), near = 0.05, wp = new T.Vector3(), wn = new T.Vector3(), nm = new T.Matrix3(), mw = new T.Matrix4(), im = new T.Matrix4();
  for (const { me, mats: m, man: is } of jobs) {
    man = is; if (m.isShaderMaterial) continue;
    const g = me.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = m.vertexColors ? g.attributes.color : null, ix = g.index, basic = m.isMeshBasicMaterial, base = m.color ?? C("#fff"), em = m.emissive && m.emissiveIntensity ? m.emissive.clone().multiplyScalar(m.emissiveIntensity) : null;
    const tx = m.map?.image?.data ? m.map : null, ax = m.alphaMap?.image?.data ? m.alphaMap : null, op = m.transparent ? m.opacity : 1, cnt = ix ? ix.count : P.count;
    const samp = (t: any, u: number, v: number): V3 & { a?: number } => { u = u * t.repeat.x + t.offset.x; v = v * t.repeat.y + t.offset.y; const I = t.image, wr = t.wrapS === T.RepeatWrapping; u = wr ? u - Math.floor(u) : Math.min(0.9999, Math.max(0, u)); v = wr ? v - Math.floor(v) : Math.min(0.9999, Math.max(0, v)); const X = u * I.width - 0.5, Y = (1 - v) * I.height - 0.5, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0, r: any = [0, 0, 0]; let al = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const xx = wr ? (x0 + i + I.width) % I.width : Math.min(I.width - 1, Math.max(0, x0 + i)), yy = wr ? (y0 + j + I.height) % I.height : Math.min(I.height - 1, Math.max(0, y0 + j)), q = (yy * I.width + xx) * 4, k = (i ? fx : 1 - fx) * (j ? fy : 1 - fy); r[0] += LIN[I.data[q]] * k; r[1] += LIN[I.data[q + 1]] * k; r[2] += LIN[I.data[q + 2]] * k; al += (I.data[q + 3] / 255) * k; } r.a = al; return r; };
    const inst = me.isInstancedMesh ? me.count : 1;
    for (let q = 0; q < inst; q++) {
      if (me.isInstancedMesh) { me.getMatrixAt(q, im); mw.multiplyMatrices(me.matrixWorld, im); } else mw.copy(me.matrixWorld);
      nm.getNormalMatrix(mw); const n = P.count, vx = new Float32Array(n * 3), lit = new Float32Array(n * 3), flip = mw.determinant() < 0, pw = new Float32Array(n * 3), nw = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        wp.fromBufferAttribute(P, i).applyMatrix4(mw); pw[i * 3] = wp.x; pw[i * 3 + 1] = wp.y; pw[i * 3 + 2] = wp.z;
        if (!basic) { wn.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nw[i * 3] = wn.x; nw[i * 3 + 1] = wn.y; nw[i * 3 + 2] = wn.z; }
        lit[i * 3] = base.r * (K ? K.getX(i) : 1); lit[i * 3 + 1] = base.g * (K ? K.getY(i) : 1); lit[i * 3 + 2] = base.b * (K ? K.getZ(i) : 1);
        wp.applyMatrix4(view); vx[i * 3] = wp.x; vx[i * 3 + 1] = wp.y; vx[i * 3 + 2] = -wp.z;
      }
      type VV = number[]; // x y z(depth) r g b u v
      const vert = (i: number): VV => [vx[i * 3], vx[i * 3 + 1], vx[i * 3 + 2], lit[i * 3], lit[i * 3 + 1], lit[i * 3 + 2], U ? U.getX(i) : 0, U ? U.getY(i) : 0, pw[i * 3], pw[i * 3 + 1], pw[i * 3 + 2], nw[i * 3], nw[i * 3 + 1], nw[i * 3 + 2], K && K.itemSize === 4 ? K.getW(i) : 1];
      for (let i = 0; i < cnt; i += 3) {
        const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
        if (vx[a * 3 + 2] < near && vx[b * 3 + 2] < near && vx[c * 3 + 2] < near) continue;
        let poly = [vert(a), vert(b), vert(c)]; if (flip) poly = [poly[0], poly[2], poly[1]];
        if (poly.some((p) => p[2] < near)) { const out: VV[] = []; for (let k = 0; k < poly.length; k++) { const p = poly[k], r = poly[(k + 1) % poly.length]; if (p[2] >= near) out.push(p); if ((p[2] >= near) !== (r[2] >= near)) { const t = (near - p[2]) / (r[2] - p[2]); out.push(p.map((v, j) => v + (r[j] - v) * t)); } } poly = out; if (poly.length < 3) continue; }
        const s = poly.map((p) => [(p[0] * f) / A / p[2] * (W / 2) + W / 2, H / 2 - ((p[1] * f) / p[2]) * (H / 2), 1 / p[2]]);
        for (let k = 1; k < poly.length - 1; k++) {
          const [p0, p1, p2] = [s[0], s[k], s[k + 1]], [q0, q1, q2] = [poly[0], poly[k], poly[k + 1]], area = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
          if (Math.abs(area) < 1e-6) continue; front = area < 0; if (m.side === T.BackSide ? front : m.side !== T.DoubleSide && !front) continue;
          const x0 = Math.max(0, Math.floor(Math.min(p0[0], p1[0], p2[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(p0[0], p1[0], p2[0]))), y0 = Math.max(0, Math.floor(Math.min(p0[1], p1[1], p2[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(p0[1], p1[1], p2[1])));
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const X = x + 0.5, Y = y + 0.5, w0 = ((p1[0] - X) * (p2[1] - Y) - (p2[0] - X) * (p1[1] - Y)) / area, w1 = ((p2[0] - X) * (p0[1] - Y) - (p0[0] - X) * (p2[1] - Y)) / area, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue;
            const iz = w0 * p0[2] + w1 * p1[2] + w2 * p2[2], z = 1 / iz, I = y * W + x, bias = m.polygonOffset ? 0.002 * z : 0; if (z - bias >= Z[I]) continue;
            const e0 = w0 * p0[2] * z, e1 = w1 * p1[2] * z, e2 = w2 * p2[2] * z; let r = q0[3] * e0 + q1[3] * e1 + q2[3] * e2, gg = q0[4] * e0 + q1[4] * e1 + q2[4] * e2, bb = q0[5] * e0 + q1[5] * e1 + q2[5] * e2, al = op;
            if (tx || ax) { const u = q0[6] * e0 + q1[6] * e1 + q2[6] * e2, v = q0[7] * e0 + q1[7] * e1 + q2[7] * e2; if (tx) { const t = samp(tx, u, v) as any; r *= t[0]; gg *= t[1]; bb *= t[2]; if (m.alphaTest && t.a < m.alphaTest) continue; if (m.transparent) al *= t.a; } if (ax) al *= (samp(ax, u, v) as any)[1]; }
            if (q0.length > 14) al *= q0[14] * e0 + q1[14] * e1 + q2[14] * e2; if (al < 0.004) continue;
            const X3 = q0[8] * e0 + q1[8] * e1 + q2[8] * e2, Y3 = q0[9] * e0 + q1[9] * e1 + q2[9] * e2, Z3 = q0[10] * e0 + q1[10] * e1 + q2[10] * e2;
            if (!basic) { let nx = q0[11] * e0 + q1[11] * e1 + q2[11] * e2, ny = q0[12] * e0 + q1[12] * e1 + q2[12] * e2, nz = q0[13] * e0 + q1[13] * e1 + q2[13] * e2; const nl = Math.hypot(nx, ny, nz) || 1, sg = m.side === T.DoubleSide && !front ? -1 / nl : 1 / nl; nx *= sg; ny *= sg; nz *= sg; const l = shade(X3, Y3, Z3, nx, ny, nz); r = r * l[0] + (em?.r ?? 0); gg = gg * l[1] + (em?.g ?? 0); bb = bb * l[2] + (em?.b ?? 0); }
            if (m.fog !== false && fog) { const fk = Math.min(1, Math.max(0, (z - fog.near) / (fog.far - fog.near))); if (fk > 0) { r += (fogC.r - r) * fk; gg += (fogC.g - gg) * fk; bb += (fogC.b - bb) * fk; } }
            const J = I * 3; if (m.blending === T.AdditiveBlending) { col[J] += r * al; col[J + 1] += gg * al; col[J + 2] += bb * al; } else { col[J] += (r - col[J]) * al; col[J + 1] += (gg - col[J + 1]) * al; col[J + 2] += (bb - col[J + 2]) * al; }
            if (!m.transparent || m.depthWrite) Z[I] = z;
          }
        }
      }
    }
  }
  const rgb = new Uint8Array(W * H * 3), aces = (x: number) => { x *= post.exposure; return Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14))); }, ec = C(post.edgeColor).convertLinearToSRGB(), dz = (x: number, y: number) => Math.min(400, Z[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const I = (y * W + x) * 3; let r = toS(aces(col[I])), g = toS(aces(col[I + 1])), b = toS(aces(col[I + 2])); const lu = 0.299 * r + 0.587 * g + 0.114 * b, q = Math.floor(lu * post.posterize + 0.5) / post.posterize / Math.max(lu, 0.02), pm = post.posterMix; r += (r * q - r) * pm; g += (g * q - g) * pm; b += (b * q - b) * pm;
    r = (r * post.tint[0] + post.lift[0] - 0.5) * post.contrast + 0.5; g = (g * post.tint[1] + post.lift[1] - 0.5) * post.contrast + 0.5; b = (b * post.tint[2] + post.lift[2] - 0.5) * post.contrast + 0.5; const l2 = 0.299 * r + 0.587 * g + 0.114 * b; r = l2 + (r - l2) * post.sat; g = l2 + (g - l2) * post.sat; b = l2 + (b - l2) * post.sat;
    if (post.edge > 0) { const dc = dz(x, y), e = (Math.abs(dz(x - 1, y) - dz(x + 1, y)) + Math.abs(dz(x, y - 1) - dz(x, y + 1))) / Math.max(dc, 0.001), k = Math.min(1, Math.max(0, (e - 0.06) / 0.14)), f1 = k * k * (3 - 2 * k) * post.edge * (dc > 150 ? 0 : 1); r += (ec.r - r) * f1; g += (ec.g - g) * f1; b += (ec.b - b) * f1; }
    const vx = (x + 0.5) / W - 0.5, vy = (y + 0.5) / H - 0.5, vg = 1 - post.vignette * (vx * vx + vy * vy) * 1.6; rgb[I] = Math.round(255 * Math.min(1, Math.max(0, r * vg))); rgb[I + 1] = Math.round(255 * Math.min(1, Math.max(0, g * vg))); rgb[I + 2] = Math.round(255 * Math.min(1, Math.max(0, b * vg)));
  }
  root.remove(set.group); talk.dispose();
  return { w: W, h: H, rgb, draws, tris: Math.round(tris), ms: Date.now() - t0, note: `picture x${gain.toFixed(2)}, room on faces ${faces.map((f) => talk.meter(f, true).toFixed(2)).join(" ")}` };
}
