/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CASINO CARPET, LAID LIKE A REAL ONE (look round 6, 4 Dec 2026). After round 5 the medallion grid still
 * showed in long views: one 2 m pattern laid square across the whole 14 x 16 m floor. A real casino floor is
 * laid in pieces: the field, a rug under each table zone with a border band round it, and runners along the
 * walkways. So:
 *  - the floor is cut into cells (carpetFloorGeometry); each LAY turns, offsets and scales the same pattern
 *    (the table rugs at 45 degrees and 1.3x, the racing rug 1.15x, the field left and right of the main
 *    runner a quarter turn apart). Still one mesh, one material: the same one draw as before.
 *  - every seam between two lays sits under a border band or a runner (BANDS, RUNNERS), so it never shows.
 *  - the border bands (navy and gold) and the runners (navy with a gold trellis) are two painted pictures:
 *    two more draws (freezeStatic joins every band, and every runner).
 * The world-space tone patches (houseLook GRIME) still lie over all of it.
 * Pure numbers here (where the rugs and runners go) are checked against the plan by tests/star/casinoCarpet.mts.
 */
import { ROOM, ROUL, BJ, SCREEN } from "./plan";

/** A piece of the floor with its own lay of the pattern: [x0, x1, z0, z1], turned `rot` radians, `scale` x bigger, shifted. */
export interface Lay { x0: number; x1: number; z0: number; z1: number; rot: number; scale: number; ox: number; oz: number; border: boolean }

/** The field, left and right of the main runner (the seam at x = 0 is under the runner). */
const FIELD: Lay[] = [
  { x0: -ROOM.x, x1: 0, z0: -ROOM.z, z1: ROOM.z, rot: 0, scale: 1, ox: 0, oz: 0, border: false },
  { x0: 0, x1: ROOM.x, z0: -ROOM.z, z1: ROOM.z, rot: Math.PI / 2, scale: 1, ox: 0.37, oz: 0.61, border: false },
];
/** The rugs: the roulette and blackjack zones and the racing screen's viewing area, each with a border band. */
export const RUGS: Lay[] = [
  { x0: ROUL.x - 2.6, x1: -0.8, z0: ROUL.z - 2.1, z1: ROUL.z + 2.1, rot: Math.PI / 4, scale: 1.3, ox: 0.2, oz: 0.5, border: true },
  { x0: 0.9, x1: BJ.x + 2.3, z0: BJ.z - 2.0, z1: BJ.z + 2.5, rot: Math.PI / 4, scale: 1.3, ox: 0.7, oz: 0.1, border: true },
  { x0: SCREEN.x - 3.0, x1: SCREEN.x + 3.0, z0: -ROOM.z + 0.3, z1: -5.0, rot: 0, scale: 1.15, ox: 0.5, oz: 0.3, border: true },
];
/** Border band width (metres). */
export const BAND_W = 0.28;
/** The runners: [x0, x1, z0, z1]; the long side is the way you walk. The main one from the doors to the racing rug. */
export const RUNNERS: [number, number, number, number][] = [
  [-0.55, 0.55, -5.0 + BAND_W / 2, ROOM.z],
  [-4.3, -0.55, 2.3, 3.3],
  [0.55, 5.4, 2.3, 3.3],
];

/** The lay a point of the floor is in: the last rug that holds it, else the field. */
export function layAt(x: number, z: number): Lay {
  for (let i = RUGS.length - 1; i >= 0; i--) { const r = RUGS[i]; if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r; }
  return x < 0 ? FIELD[0] : FIELD[1];
}
/** The pattern's (u, v) in metres at a point of the floor, for its lay (the field's left half: as the old plane). */
export function layUV(l: Lay, x: number, z: number): [number, number] {
  const u0 = x + ROOM.x, v0 = ROOM.z - z;
  const cx = (l.x0 + l.x1) / 2 + ROOM.x, cz = ROOM.z - (l.z0 + l.z1) / 2;
  const c = Math.cos(l.rot), s = Math.sin(l.rot), du = u0 - cx, dv = v0 - cz;
  return [(du * c - dv * s) / l.scale + cx + l.ox, (du * s + dv * c) / l.scale + cz + l.oz];
}

/** The floor, cut wherever a lay starts or ends, each cell carrying its lay's UVs. One mesh; normals up. */
export function carpetFloorGeometry(T: any): any {
  const xs = new Set<number>([-ROOM.x, ROOM.x, 0]), zs = new Set<number>([-ROOM.z, ROOM.z]);
  for (const r of RUGS) { xs.add(Math.max(-ROOM.x, r.x0)); xs.add(Math.min(ROOM.x, r.x1)); zs.add(Math.max(-ROOM.z, r.z0)); zs.add(Math.min(ROOM.z, r.z1)); }
  const X = Array.from(xs).sort((a, b) => a - b), Z = Array.from(zs).sort((a, b) => a - b);
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [];
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
    const x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1];
    if (x1 - x0 < 1e-4 || z1 - z0 < 1e-4) continue;
    const l = layAt((x0 + x1) / 2, (z0 + z1) / 2);
    // two triangles, facing up: (x0,z1) (x1,z1) (x1,z0) and (x0,z1) (x1,z0) (x0,z0)
    for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]]) {
      pos.push(x, 0, z); nrm.push(0, 1, 0); uv.push(...layUV(l, x, z));
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return g;
}

/** Seeded random. */
const rnd = (seed: number) => { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
const pile = (g: CanvasRenderingContext2D, w: number, h: number, seed: number, n: number) => {
  const r = rnd(seed);
  for (let y = 0; y < h; y += 6) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(0, y, w, 2); }
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,230,200,${0.03 + r() * 0.05})` : `rgba(0,0,0,${0.05 + r() * 0.09})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 2);
  }
};

/**
 * The border band, 0.56 m along to one copy (u) by its 0.28 m width (v), 512 x 256 px: a navy ground, gold
 * edge lines and a red inner line, a running chain of gold lozenges with teal hearts.
 */
export function bandCanvas(): HTMLCanvasElement {
  const W = 512, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#18203f"; g.fillRect(0, 0, W, H);
  const GOLD = "#c9993f";
  for (const [y, h, col] of [[10, 12, GOLD], [30, 5, "#7a1424"], [H - 22, 12, GOLD], [H - 35, 5, "#7a1424"]] as [number, number, string][]) { g.fillStyle = col; g.fillRect(0, y, W, h); }
  // the chain: lozenges every 128 px (4 to a copy, so it tiles), joined by a thin gold line
  g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  for (let k = 0; k < 4; k++) {
    const x = 64 + k * 128;
    g.fillStyle = GOLD; g.beginPath(); g.moveTo(x, H / 2 - 62); g.lineTo(x + 46, H / 2); g.lineTo(x, H / 2 + 62); g.lineTo(x - 46, H / 2); g.closePath(); g.fill();
    g.fillStyle = "#174440"; g.beginPath(); g.moveTo(x, H / 2 - 36); g.lineTo(x + 26, H / 2); g.lineTo(x, H / 2 + 36); g.lineTo(x - 26, H / 2); g.closePath(); g.fill();
    g.fillStyle = "#e8d4a6"; g.beginPath(); g.arc(x, H / 2, 7, 0, Math.PI * 2); g.fill();
    // small gold dots between the lozenges
    g.fillStyle = GOLD; for (const dy of [-28, 28]) { g.beginPath(); g.arc(x + 64, H / 2 + dy, 6, 0, Math.PI * 2); g.fill(); }
  }
  pile(g, W, H, 17, 30000);
  return c;
}

/**
 * The runner, 1.1 m across (u) by 1.1 m along (v) to one copy, 512 x 512 px: a navy field with a gold trellis
 * of small diamonds, a burgundy and gold border down each side.
 */
export function runnerCanvas(): HTMLCanvasElement {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#141b36"; g.fillRect(0, 0, S, S);
  const GOLD = "#b88a36";
  // the trellis: diagonals every 128 px (tiles), a small diamond at each crossing
  g.strokeStyle = "rgba(184,138,54,0.55)"; g.lineWidth = 3;
  for (let k = -4; k <= 8; k++) {
    g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128 + S, S); g.stroke();
    g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128 - S, S); g.stroke();
  }
  for (let y = 0; y <= S; y += 64) for (let x = (y / 64) % 2 ? 64 : 0; x <= S; x += 128) {
    g.fillStyle = GOLD; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 10, y); g.lineTo(x, y + 14); g.lineTo(x - 10, y); g.closePath(); g.fill();
  }
  // the side borders (u = 0 and u = 1 are the runner's edges)
  for (const x0 of [0, S - 62]) {
    g.fillStyle = "#5a0e1c"; g.fillRect(x0, 0, 62, S);
    g.fillStyle = GOLD; g.fillRect(x0 + (x0 ? 0 : 50), 0, 8, S); g.fillRect(x0 + (x0 ? 54 : 4), 0, 4, S);
    for (let y = 16; y < S; y += 32) { g.beginPath(); g.arc(x0 + 30, y, 6, 0, Math.PI * 2); g.fill(); }
  }
  pile(g, S, S, 23, 50000);
  return c;
}

/** One strip lying flat: from (x0, z0) to (x1, z1) along its length, `w` wide; u along it in copies of `copy` m, v across 0..1. */
export function stripGeometry(T: any, x0: number, z0: number, x1: number, z1: number, w: number, copy: number, y: number, uAcross = false): any {
  const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len, nx = -dz * (w / 2), nz = dx * (w / 2);
  const P = [[x0 - nx, z0 - nz], [x1 - nx, z1 - nz], [x1 + nx, z1 + nz], [x0 + nx, z0 + nz]];
  const U = uAcross ? [[0, 0], [0, len / copy], [1, len / copy], [1, 0]] : [[0, 0], [len / copy, 0], [len / copy, 1], [0, 1]];
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [];
  // facing up whichever way the strip runs
  const up = (P[1][0] - P[0][0]) * (P[3][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[3][0] - P[0][0]) < 0;
  const order = up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  for (const k of order) { pos.push(P[k][0], y, P[k][1]); nrm.push(0, 1, 0); uv.push(U[k][0], U[k][1]); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return g;
}

/**
 * Lay the border bands round every rug and the runners (see the top). `pileN`: the carpet's pile bump map, if
 * it has one. Returns the meshes added (all loose in the scene: freezeStatic joins them).
 */
export function layCarpetTrim(T: any, scene: any, pileN: any, tex: (cv: HTMLCanvasElement) => any): any[] {
  const out: any[] = [];
  const matOf = (cv: HTMLCanvasElement, copyW: number, copyH: number) => {
    const t = tex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; void copyW; void copyH;
    const m = new T.MeshStandardMaterial({ map: t, roughness: 0.97, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    if (pileN) { m.normalMap = pileN; m.normalScale = new T.Vector2(0.6, 0.6); }
    return m;
  };
  const bandM = matOf(bandCanvas(), 0.56, BAND_W), runM = matOf(runnerCanvas(), 1.1, 1.1);
  const add = (g: any, m: any) => { const me = new T.Mesh(g, m); me.userData.flat = true; scene.add(me); out.push(me); return me; };
  const B = BAND_W, h = B / 2;
  for (const r of RUGS) {
    const x0 = Math.max(-ROOM.x, r.x0), x1 = Math.min(ROOM.x, r.x1), z0 = Math.max(-ROOM.z, r.z0), z1 = Math.min(ROOM.z, r.z1);
    // the band lies over the rug's edge, half on each side (the seam is under its middle): long sides full, short sides between
    add(stripGeometry(T, x0 - h, z0, x1 + h, z0, B, 0.56, 0.003), bandM);
    add(stripGeometry(T, x0 - h, z1, x1 + h, z1, B, 0.56, 0.003), bandM);
    add(stripGeometry(T, x0, z0 + h, x0, z1 - h, B, 0.56, 0.003), bandM);
    add(stripGeometry(T, x1, z0 + h, x1, z1 - h, B, 0.56, 0.003), bandM);
  }
  for (const [x0, x1, z0, z1] of RUNNERS) {
    const alongZ = z1 - z0 > x1 - x0;
    if (alongZ) add(stripGeometry(T, (x0 + x1) / 2, z1, (x0 + x1) / 2, z0, x1 - x0, 1.1, 0.0045, true), runM);
    else add(stripGeometry(T, x0, (z0 + z1) / 2, x1, (z0 + z1) / 2, z1 - z0, 1.1, 0.0045, true), runM);
  }
  return out;
}
