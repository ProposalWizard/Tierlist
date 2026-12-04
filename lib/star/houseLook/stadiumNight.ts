/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STADIUM AT NIGHT: a whole bowl of stands for the floodlit ceremonies (the farewell's guard of honour,
 * the standing ovation). Dec 2026, Harry on the stills: "why is there no more stadium". Before, each stand
 * was one straight block that stopped at the edge of the picture, an empty upper tier and black sky above.
 * Now one cross-section is swept round the pitch (the sums: ./bowl.ts), so the stands turn the corners:
 *
 *   - the lower terraces (one mesh), a balcony, the upper tier's rake in the home club's seats, a back
 *     wall and a roof with a lit strip under its front edge;
 *   - FLOODLIGHTS: a row of lamps on a gantry along the roof's front edge, each with a soft glow, and a
 *     haze of light over the roof. Glow and haze are one billboard mesh, worked out in its shader (no
 *     picture, no new lights, nothing casts a shadow);
 *   - the advertising boards, following the same line (two meshes, one a colour).
 *
 *     const st = await stadiumNight(T, scene, { mats, shape, terraces: 5, seat });
 *
 * The fans are the crowd kit's (lib/star/crowd3d); `bowlSpots` (./bowl.ts) says where they stand.
 * Draw calls: 6 (lower tier, shell, seats, lights, glow, and the boards' two). Every part is merged.
 */
import { boxGeometryM, type HouseMaterials } from "./materials";
import { bowlPath, bowlDims, offsetPath, along, type BowlShape, type BowlPath, type BowlDims } from "./bowl";

export interface StadiumNightOptions {
  mats: HouseMaterials;
  shape: BowlShape;
  /** Lower-tier terraces (2.4 m by 1.1 m each). */
  terraces: number;
  /** The upper tier's rise above the terraces (m). Default 7. */
  rise?: number;
  /** The lower terraces' concrete, and the upper shell's (darker: under the roof). */
  lowColour?: string;
  colour?: string;
  /** The light strip's and the lamps' colour. Default warm white. */
  light?: string;
  /** The upper tier's seats (the home club's colour reads as a real ground). Default a dark blue. */
  seat?: string;
  /** Advertising boards: how far in front of the terraces (m), their two colours, and where they stop. */
  boards?: { inset: number; colours: [string, string]; keep?: (x: number, z: number) => boolean };
  /** A lamp on the roof every this many metres (default 6). */
  lampEvery?: number;
}

export interface StadiumNight {
  group: any;
  path: BowlPath;
  dims: BowlDims;
  draws: number;
  triangles: number;
  /** The boards' line (for the house ground's grime at their foot). */
  boardLine: [number, number][];
  dispose(): void;
}

/** Rows of seats, 2 m across and one 0.8 m row high: a riser, the seat backs in the seat colour, 0.5 m apart. */
function seatCanvas(seat: string): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 128; c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1b2029"; g.fillRect(0, 0, 128, 64);
  g.fillStyle = seat;
  for (let k = 0; k < 4; k++) g.fillRect(k * 32 + 3, 6, 26, 30);
  g.fillStyle = "#3a4250"; g.fillRect(0, 54, 128, 4);
  // a night stand under floodlights: the colour a shade down, so it never outshines the pitch
  g.fillStyle = "rgba(8,10,16,0.28)"; g.fillRect(0, 0, 128, 64);
  return c;
}

/**
 * A ribbon swept along the bowl: the profile edge from (outA, yA) to (outB, yB), seen from the side on its
 * left as you go from A to B (the pitch side of a riser going up, the top of a tread going out). Metric UVs:
 * u along the line, v along the edge. Pushes positions, normals, uvs and indices into `buf`.
 */
function ribbon(buf: Buf, p: BowlPath, outA: number, yA: number, outB: number, yB: number) {
  const a = offsetPath(p, outA), b = offsetPath(p, outB);
  const len = Math.hypot(outB - outA, yB - yA);
  // the face's normal in the (out, y) plane: the edge's direction turned left
  const dOut = (outB - outA) / (len || 1), dy = (yB - yA) / (len || 1);
  const nOut = -dy, nY = dOut;
  const base = buf.pos.length / 3;
  for (let i = 0; i < a.length; i++) {
    const s = (a[i].s + b[i].s) / 2;
    buf.pos.push(a[i].x, yA, a[i].z, b[i].x, yB, b[i].z);
    const nx = a[i].nx * nOut, nz = a[i].nz * nOut;
    buf.nor.push(nx, nY, nz, nx, nY, nz);
    buf.uv.push(s, 0, s, len);
  }
  for (let i = 0; i < a.length - 1; i++) {
    const i0 = base + i * 2, i1 = i0 + 1, i2 = i0 + 2, i3 = i0 + 3;
    // which way round: the triangle's face must look the way the normal says
    const ax = buf.pos[i0 * 3], ay = buf.pos[i0 * 3 + 1], az = buf.pos[i0 * 3 + 2];
    const ux = buf.pos[i1 * 3] - ax, uy = buf.pos[i1 * 3 + 1] - ay, uz = buf.pos[i1 * 3 + 2] - az;
    const vx = buf.pos[i2 * 3] - ax, vy = buf.pos[i2 * 3 + 1] - ay, vz = buf.pos[i2 * 3 + 2] - az;
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const ok = cx * buf.nor[i0 * 3] + cy * buf.nor[i0 * 3 + 1] + cz * buf.nor[i0 * 3 + 2] >= 0;
    if (ok) buf.idx.push(i0, i1, i2, i1, i3, i2); else buf.idx.push(i0, i2, i1, i1, i2, i3);
  }
}

interface Buf { pos: number[]; nor: number[]; uv: number[]; idx: number[] }
const newBuf = (): Buf => ({ pos: [], nor: [], uv: [], idx: [] });
function toGeometry(T: any, b: Buf): any {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(b.pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(b.nor, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(b.uv, 2));
  g.setIndex(b.idx);
  g.computeBoundingSphere();
  return g;
}

/** The glow: billboards whose light falls off from the middle (worked out here, no picture). Additive. */
const GLOW_VERT = /* glsl */ `
attribute vec3 aCorner;
attribute float aGain;
varying vec2 vUv;
varying float vGain;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  mv.xy += aCorner.xy * aCorner.z;
  vUv = aCorner.xy;
  vGain = aGain;
  gl_Position = projectionMatrix * mv;
}`;
const GLOW_FRAG = /* glsl */ `
uniform vec3 uColour;
varying vec2 vUv;
varying float vGain;
void main() {
  float d = length(vUv);
  if (d > 1.0) discard;
  float a = 1.0 - d;
  a = a * a * (0.35 + 0.65 * a);
  gl_FragColor = vec4(uColour * a * vGain, 1.0);
}`;

export async function stadiumNight(T: any, scene: any, o: StadiumNightOptions): Promise<StadiumNight> {
  const { mergeGeometries } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
  const path = bowlPath(o.shape);
  const d = bowlDims({ terraces: o.terraces, rise: o.rise });
  const group = new T.Group();
  group.name = "stadium-night";
  const owned: any[] = [];
  const mesh = (geo: any, mat: any) => { const m = new T.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = false; group.add(m); owned.push(geo, mat); return m; };

  // ── the lower tier: the stepped terraces, one mesh ──
  const low = newBuf();
  for (let k = 0; k < d.terraces; k++) {
    ribbon(low, path, k * d.d, k * d.h, k * d.d, (k + 1) * d.h); // the riser
    ribbon(low, path, k * d.d, (k + 1) * d.h, (k + 1) * d.d, (k + 1) * d.h); // the tread
  }
  const lowGeo = toGeometry(T, low);
  mesh(lowGeo, o.mats.concrete({ colour: o.lowColour ?? "#4a5060" }));

  // ── the shell: balcony, back wall, roof, fascia and the lamps' gantry ──
  const sh = newBuf();
  ribbon(sh, path, d.lowOut, d.lowTop, d.lowOut, d.balconyTop); // the balcony's face
  ribbon(sh, path, d.lowOut, d.balconyTop, d.rakeOut0, d.balconyTop); // its top
  ribbon(sh, path, d.backOut, d.rakeY1 - 0.1, d.backOut, d.roofY); // the back wall above the top row
  ribbon(sh, path, d.backOut + 0.3, d.roofY, d.roofFront, d.roofY + 0.25); // the roof's underside, seen from below
  ribbon(sh, path, d.roofFront, d.roofY - 0.8, d.roofFront, d.roofY + 0.45); // the fascia's face
  ribbon(sh, path, d.roofFront + 0.4, d.roofY - 0.8, d.roofFront, d.roofY - 0.8); // the fascia's underside
  ribbon(sh, path, d.roofFront + 0.35, d.roofY + 0.45, d.roofFront + 0.35, d.roofY + 1.75); // the gantry the lamps hang on
  ribbon(sh, path, d.roofFront, d.roofY + 0.45, d.roofFront + 0.35, d.roofY + 0.45); // a ledge in front of it
  const shellGeo = toGeometry(T, sh);
  mesh(shellGeo, o.mats.concrete({ colour: o.colour ?? "#2c3343" }));

  // ── the upper tier: rows of seats on the rake (its own picture) ──
  const rk = newBuf();
  ribbon(rk, path, d.rakeOut0, d.rakeY0, d.rakeOut1, d.rakeY1);
  const rakeGeo = toGeometry(T, rk);
  const seatMap = new T.CanvasTexture(seatCanvas(o.seat ?? "#26375a"));
  seatMap.colorSpace = T.SRGBColorSpace; seatMap.wrapS = seatMap.wrapT = T.RepeatWrapping; seatMap.repeat.set(1 / 2, 1 / 0.8); seatMap.anisotropy = 4;
  owned.push(seatMap);
  mesh(rakeGeo, new T.MeshStandardMaterial({ map: seatMap, roughness: 0.85, metalness: 0 }));

  // ── the lights: the strip under the roof's edge and the lamps on the gantry (one unlit mesh) ──
  const li = newBuf();
  ribbon(li, path, d.roofFront + 0.3, d.roofY - 0.82, d.roofFront + 0.3, d.roofY - 0.62);
  ribbon(li, path, d.roofFront + 0.7, d.roofY - 0.83, d.roofFront + 0.3, d.roofY - 0.83);
  const lightGeos = [toGeometry(T, li)];
  const lamps = along(path, d.roofFront + 0.3, o.lampEvery ?? 6, 2);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, "YXZ"), one = new T.Vector3(1, 1, 1), at = new T.Vector3();
  for (const L of lamps) {
    // a lamp panel facing the pitch, tipped down towards the middle of the field
    const g = new T.PlaneGeometry(1.7, 0.85);
    e.set(0.35, Math.atan2(-L.nx, -L.nz), 0);
    at.set(L.x, d.roofY + 1.1, L.z);
    m4.compose(at, q.setFromEuler(e), one);
    g.applyMatrix4(m4);
    g.deleteAttribute("uv");
    lightGeos.push(g);
  }
  for (const g of lightGeos) if (g.attributes.uv) g.deleteAttribute("uv");
  const lightGeo = mergeGeometries(lightGeos, false);
  for (const g of lightGeos) g.dispose();
  const lightCol = new T.Color(o.light ?? "#fff4d6");
  mesh(lightGeo, new T.MeshBasicMaterial({ color: lightCol.clone().multiplyScalar(1.8), toneMapped: false, fog: false }));

  // ── the glow: one soft billboard on every lamp, and a haze of light over the roof ──
  const gp: number[] = [], gc: number[] = [], gg: number[] = [], gi: number[] = [];
  const glow = (x: number, y: number, z: number, size: number, gain: number) => {
    const b = gp.length / 3;
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { gp.push(x, y, z); gc.push(cx, cy, size); gg.push(gain); }
    gi.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  // the glows stand 1.8 m in front of their lamps (and 0.6 m lower, on the line from the pitch to the lamp), so
  // the roof's edge never cuts a dark notch out of them;
  // a bright core and a wide soft halo (Low has no bloom: this IS its glow)
  for (const L of lamps) {
    glow(L.x - L.nx * 1.8, d.roofY + 0.5, L.z - L.nz * 1.8, 1.6, 1.3);
    glow(L.x - L.nx * 1.8, d.roofY + 0.5, L.z - L.nz * 1.8, 4.5, 0.3);
  }
  for (const H of along(path, d.roofFront + 4, 16, 6)) glow(H.x, d.roofY + 5, H.z, 15, 0.1);
  const glowGeo = new T.BufferGeometry();
  glowGeo.setAttribute("position", new T.Float32BufferAttribute(gp, 3));
  glowGeo.setAttribute("aCorner", new T.Float32BufferAttribute(gc, 3));
  glowGeo.setAttribute("aGain", new T.Float32BufferAttribute(gg, 1));
  glowGeo.setIndex(gi);
  glowGeo.computeBoundingSphere();
  glowGeo.boundingSphere.radius += 16;
  const glowMat = new T.ShaderMaterial({
    uniforms: { uColour: { value: new T.Color(o.light ?? "#fff1cf") } },
    vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
  });
  const glowMesh = mesh(glowGeo, glowMat);
  glowMesh.renderOrder = 5;
  glowMesh.frustumCulled = false;

  // ── the advertising boards along the same line, in front of the terraces ──
  let boardLine: [number, number][] = [];
  let boardDraws = 0, boardTris = 0;
  if (o.boards) {
    const B = o.boards, keep = B.keep ?? (() => true);
    const line = offsetPath(path, -B.inset).filter((p) => keep(p.x, p.z));
    boardLine = line.map((p) => [p.x, p.z]);
    const pieces: any[][] = [[], []];
    const len = 2.8;
    let k = 0;
    for (const b of along(path, -B.inset, len + 0.06, len / 2)) {
      if (!keep(b.x, b.z)) continue;
      const g = boxGeometryM(T, len, 0.8, 0.12);
      e.set(0, Math.atan2(-b.nx, -b.nz), 0);
      at.set(b.x, 0.4, b.z);
      m4.compose(at, q.setFromEuler(e), one);
      g.applyMatrix4(m4);
      // two boards a colour (5.6 m, as before)
      pieces[Math.floor(k++ / 2) % 2].push(g);
    }
    pieces.forEach((list, i) => {
      if (!list.length) return;
      const g = mergeGeometries(list, false);
      for (const x of list) x.dispose();
      mesh(g, new T.MeshBasicMaterial({ color: new T.Color(B.colours[i]), toneMapped: false }));
      boardDraws++;
      boardTris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
  }

  scene.add(group);
  const tris = (g: any) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  return {
    group, path, dims: d, boardLine,
    draws: 5 + boardDraws,
    triangles: tris(lowGeo) + tris(shellGeo) + tris(rakeGeo) + tris(lightGeo) + gi.length / 3 + boardTris,
    dispose() { scene.remove(group); for (const x of owned) x.dispose?.(); },
  };
}
