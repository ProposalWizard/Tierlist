/**
 * lib/star/three3d/realBall.ts — the one 3D football: a real black-and-white
 * ball, 12 black pentagons and 20 white hexagons with thin dark seams
 * (a truncated icosahedron blown up onto a sphere).
 *
 * Harry, 1 Nov 2026 (live share): the old ball was a white sphere with six
 * black dots stuck on, "so unrealistic … why hasn't [it] just created a model
 * which has the exact pattern of a regular black and white football".
 *
 * One sphere, one material, one draw call. The pattern is painted once into a
 * shared picture (equirectangular, exact per pixel: each pixel is the panel
 * whose flat face the ray from the centre meets first), then every ball reuses it.
 *
 * A ball won on the Star Pass (../ballDesign.ts, 25 Dec 2026) is painted the same way in its own colours: the same
 * panels worn and cream, or gold; or eight stars on white or navy. Nothing to download.
 */
import type * as THREE from "three";
import { ballDesign, starAt, type BallDesign } from "../ballDesign";

type Three = typeof import("three");
type V = [number, number, number];

const norm = (v: V): V => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The 32 panels: unit normal, distance of the flat face from the centre, and kind. */
function panels(): { n: V; d: number; black: boolean }[] {
  const p = (1 + Math.sqrt(5)) / 2;
  const ico: V[] = [];
  for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
    ico.push([0, s1, s2 * p], [s1, s2 * p, 0], [s2 * p, 0, s1]);
  }
  // icosahedron faces: triples of vertices all at edge length 2
  const faces: [number, number, number][] = [];
  const edge = (i: number, j: number) => Math.abs(Math.hypot(ico[i][0] - ico[j][0], ico[i][1] - ico[j][1], ico[i][2] - ico[j][2]) - 2) < 1e-6;
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    if (edge(i, j) && edge(j, k) && edge(i, k)) faces.push([i, j, k]);
  }
  // A truncated-icosahedron vertex: one third of the way along an edge.
  const a = ico[0], b = ico[faces.find((f) => f.includes(0))!.find((x) => x !== 0)!];
  const tv: V = [a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3, a[2] + (b[2] - a[2]) / 3];
  const pentN = norm(a);
  const dPent = dot(tv, pentN);
  const f0 = faces.find((f) => f.includes(0) && f.includes(ico.indexOf(b)))!;
  const hexN = norm([0, 1, 2].map((q) => (ico[f0[0]][q] + ico[f0[1]][q] + ico[f0[2]][q]) / 3) as V);
  const dHex = dot(tv, hexN);
  return [
    ...ico.map((v) => ({ n: norm(v), d: dPent, black: true })),
    ...faces.map((f) => ({ n: norm([0, 1, 2].map((q) => ico[f[0]][q] + ico[f[1]][q] + ico[f[2]][q]) as V), d: dHex, black: false })),
  ];
}

type Ink = [number, number, number];
/** The panel balls' colours: hexagon, pentagon, seam. */
const PANEL_INK: Record<"plain" | "scuffed" | "golden", { hex: Ink; pent: Ink; seam: Ink }> = {
  plain: { hex: [246, 246, 244], pent: [30, 30, 33], seam: [40, 40, 41] },
  scuffed: { hex: [226, 216, 194], pent: [52, 48, 48], seam: [92, 80, 66] },
  golden: { hex: [246, 204, 96], pent: [206, 146, 44], seam: [122, 80, 20] },
};
/** The star balls' colours: ball, star, the thin line round each star. */
const STAR_INK: Record<"star" | "european", { ball: Ink; star: Ink; line: Ink }> = {
  star: { ball: [246, 247, 248], star: [15, 27, 66], line: [150, 160, 184] },
  european: { ball: [28, 48, 114], star: [248, 249, 252], line: [120, 138, 190] },
};
/** The middles of the eight stars (a cube's corners), each with its point towards the nearer pole. */
const STAR_AT: { n: V; up: V; side: V }[] = [];
for (const sy of [1, -1]) for (let k = 0; k < 4; k++) {
  const lon = Math.PI / 4 + (k * Math.PI) / 2, lat = sy * 0.6155;
  const n: V = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
  const up = norm([-n[1] * n[0] * sy, (1 - n[1] * n[1]) * sy, -n[1] * n[2] * sy]);
  STAR_AT.push({ n, up, side: [n[1] * up[2] - n[2] * up[1], n[2] * up[0] - n[0] * up[2], n[0] * up[1] - n[1] * up[0]] });
}
/** Smooth noise on the ball (0..1), for the worn patches of the scuffed one. */
function wear(d: V, f: number): number {
  const h = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const q = d.map((v) => v * f + 9), i = q.map(Math.floor), u = q.map((v, k) => { const t = v - i[k]; return t * t * (3 - 2 * t); });
  let out = 0;
  for (let c = 0; c < 8; c++) {
    const o = [c & 1, (c >> 1) & 1, c >> 2];
    out += h(i[0] + o[0], i[1] + o[1], i[2] + o[2]) * o.reduce((w, b, k) => w * (b ? u[k] : 1 - u[k]), 1);
  }
  return out;
}

/**
 * Far away the ball is 10 to 25 dots across and its black panels would blur into grey (Harry, 13 Oct 2026: "u cant see
 * the black spots on it"). So each smaller picture of it has its panels a little bigger: how much earlier a black panel
 * takes over from a white one, by the picture's width. 28% of the ball is dark up close, 39% at match distance.
 */
export const FAR_PATCH: Record<number, number> = { 256: 0.012, 128: 0.026, 64: 0.036, 32: 0.04, 16: 0.04 };
/** How a match ball takes the light: matt, and white short of white-out in the sun (Harry, 25 Dec 2026: "the ball is extremely glossy"). */
export const BALL_SKIN = Object.freeze({ rough: 0.92, paint: 0.6 });

const shared = new Map<string, HTMLCanvasElement[]>();
/** A grain no line can be seen in: each dot its own number, 0..1. */
const speck = (x: number, y: number) => { let h = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

/** A ball's picture, painted once each (1024 × 512, wrapped round a sphere). No design: the black and white one. */
export const realBallCanvas = (design: BallDesign | null = null): HTMLCanvasElement => realBallMips(design)[0];

/** The same ball at every distance, 1024 wide down to 1: each its own painting, not the big one shrunk (FAR_PATCH). */
export function realBallMips(design: BallDesign | null = null): HTMLCanvasElement[] {
  const key = design ?? "plain", had = shared.get(key);
  if (had) return had;
  const out: HTMLCanvasElement[] = [], P = panels();
  for (let W = 1024; W >= 1; W >>= 1) {
    const c = document.createElement("canvas"), H = Math.max(1, W >> 1);
    c.width = W; c.height = H;
    const x = c.getContext("2d")!;
    if (W >= 16) { const img = x.createImageData(W, H); paintBall(img.data, W, H, design, P); x.putImageData(img, 0, 0); }
    else x.drawImage(out[out.length - 1], 0, 0, W, H);
    out.push(c);
  }
  shared.set(key, out);
  return out;
}

/** One picture of the ball, W × H, painted into `data`. Small ones take several looks at each dot. */
export function paintBall(data: Uint8ClampedArray, W: number, H: number, design: BallDesign | null = null, P = panels()): void {
  const far = FAR_PATCH[W] ?? 0, n = W >= 512 ? 1 : W >= 128 ? 2 : 4;
  const big = new Uint8ClampedArray(n > 1 ? W * n * H * n * 4 : 0);
  paintAt(n > 1 ? big : data, W * n, H * n, design, P, far, W >= 512);
  if (n === 1) return;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 4; k++) {
    let t = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) t += big[((y * n + j) * W * n + x * n + i) * 4 + k];
    data[(y * W + x) * 4 + k] = Math.round(t / (n * n));
  }
}

function paintAt(data: Uint8ClampedArray, W: number, H: number, design: BallDesign | null, P: ReturnType<typeof panels>, far: number, grain: boolean): void {
  const starry = design === "star" || design === "european" ? STAR_INK[design] : null;
  const ink = PANEL_INK[design === "scuffed" || design === "golden" ? design : "plain"];
  for (let py = 0; py < H; py++) {
    // three.js SphereGeometry: v = 1 at the top (+y); phi runs round from -x
    const theta = ((py + 0.5) / H) * Math.PI;
    const y = Math.cos(theta), sr = Math.sin(theta);
    for (let px = 0; px < W; px++) {
      const phi = ((px + 0.5) / W) * Math.PI * 2;
      const dir: V = [-Math.cos(phi) * sr, y, Math.sin(phi) * sr];
      const o = (py * W + px) * 4;
      data[o + 3] = 255;
      if (starry) {
        // the star whose middle is nearest, flat on the ball there
        let bi = 0, bd = -2;
        for (let i = 0; i < STAR_AT.length; i++) { const s = dot(dir, STAR_AT[i].n); if (s > bd) { bd = s; bi = i; } }
        const S = STAR_AT[bi], R = 0.5;
        const e = bd > 0.2 ? starAt(dot(dir, S.side) / bd / R, dot(dir, S.up) / bd / R) : -1;
        const inside = Math.min(1, Math.max(0, e / 0.03 + 0.5)), line = Math.min(1, Math.max(0, (e + 0.07) / 0.03));
        for (let k = 0; k < 3; k++) {
          const under = starry.ball[k] + (starry.line[k] - starry.ball[k]) * line;
          data[o + k] = Math.round(under + (starry.star[k] - under) * inside);
        }
        continue;
      }
      // the face the ray meets first has the largest dot/d
      let best = -1, second = -1, bi = 0;
      for (let i = 0; i < P.length; i++) {
        const s = (dot(dir, P[i].n) / P[i].d) * (P[i].black ? 1 + far : 1);
        if (s > best) { second = best; best = s; bi = i; } else if (s > second) second = s;
      }
      const gap = (best - second) / best; // 0 on a seam
      const seam = Math.min(1, gap / 0.012);
      const black = P[bi].black;
      // panel colour, a touch of curve shading towards its edges, dark seam
      const base = black ? ink.pent : ink.hex;
      const edgeShade = black ? 0 : Math.round((1 - Math.min(1, gap / 0.08)) * 14);
      // the scuffed ball: grey rubbed patches on the dark panels, mud and shade on the light ones
      const rub = design === "scuffed" ? Math.max(0, wear(dir, 5) * 0.65 + wear(dir, 13) * 0.35 - 0.5) * 2.6 : 0;
      const leather = grain ? (speck(px, py) - 0.5) * (black ? 10 : 7) : 0;
      for (let k = 0; k < 3; k++) {
        let v = base[k] - edgeShade;
        if (rub) v += ((black ? [158, 150, 142] : [150, 134, 112])[k] - v) * Math.min(0.85, rub);
        data[o + k] = Math.round((v + leather) * seam + ink.seam[k] * (1 - seam));
      }
    }
  }
}

/** The ball's pictures as one texture, every distance its own. */
export function realBallTexture(T: Three, design: BallDesign | null = null): THREE.CanvasTexture {
  const m = realBallMips(design), tex = new T.CanvasTexture(m[0]);
  tex.mipmaps = m as never; tex.generateMipmaps = false; tex.minFilter = T.LinearMipmapLinearFilter;
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

/** A real football of `radius` metres: the ball you play with (ballDesign.ts), or the one asked for. One mesh;
 *  `dispose()` frees its geometry, material and texture copy. */
export function makeRealBall(T: Three, radius = 0.11, opts: { roughness?: number; segments?: number; design?: BallDesign | null } = {}): THREE.Mesh & { dispose(): void } {
  const design = opts.design === undefined ? ballDesign() : opts.design;
  const tex = realBallTexture(T, design);
  // (gold is shiny, but mostly its own colour: a full metal ball turns black where there is nothing to mirror)
  const mat = new T.MeshStandardMaterial({ map: tex, roughness: design === "golden" ? 0.24 : design === "scuffed" ? 0.8 : opts.roughness ?? BALL_SKIN.rough, metalness: design === "golden" ? 0.45 : 0 });
  const seg = opts.segments ?? 32;
  const mesh = new T.Mesh(new T.SphereGeometry(radius, seg, Math.round(seg * 0.75)), mat) as unknown as THREE.Mesh & { dispose(): void };
  mesh.dispose = () => { mesh.geometry.dispose(); mat.dispose(); tex.dispose(); };
  return mesh;
}
