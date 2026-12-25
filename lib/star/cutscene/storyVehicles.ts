/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STORY'S VEHICLES (story mode, 25 Dec 2026): Len's old beige hatchback with its wipers going, Dad's white van
 * (filthy, or washed), a very clean silver saloon, a new black car, a big white one at the car wash, and the bus.
 * No real makes, no badges. Nothing is downloaded: one body builder (`shell`) draws every car from a side profile,
 * with real wheel arches, glass you can see through, seats, a dashboard and (if asked) somebody at the wheel.
 *
 * Every vehicle stands at 0 on the ground, facing +z, its driver on his own right (−x). `group` is moved about by
 * the place it is in; `set` works its switches live. A car is 2 draws (body, glass), 3 with its wipers; one that is
 * only parked (`parkedCar`) is none: it is painted into the place's own bag.
 */
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { StyleKit } from "../style3d/kit";
import { Bag, bodyRings, cv, litBank, loftGeo, mixHex, paintMat, rand, tex, tone, type LitBank, type P3, type Paint, type PieceOpts, type Put } from "./storyOutKit";

/** The switches: 0 off .. 1 on. dirt: how filthy; steam: windows steamed up; window: the driver's window down. */
export type VehicleSwitch = "lamps" | "tail" | "brake" | "wipers" | "dirt" | "steam" | "inside" | "driver" | "writing" | "wet" | "window";
export interface Vehicle {
  group: any;
  /** Middle of each front lamp and back lamp, in the vehicle's own frame (for the halos). */
  heads: P3[]; tails: P3[];
  /** Length, width, height. */
  size: P3;
  set(k: VehicleSwitch, v: number): void;
  get(k: VehicleSwitch): number;
  update(t: number): void;
  dispose(): void;
}

// ═════════════════════════════════ the body builder ═════════════════════════════════

interface Spec {
  /** Nose and tail (z), and how tall it is. */
  zf: number; zb: number; h: number;
  /** The top line from nose to tail: z, height, how round that corner is. */
  top: [number, number, number][];
  /** The line under the windows: z, height. */
  belt: [number, number][];
  sill: number;
  /** Half its width, and how that narrows towards the ends: z, share. */
  w: number; plan: [number, number][];
  /** How far the windows lean in (metres to the metre), the roof's curve across. */
  tumble: number; crown: number;
  /** The windscreen's foot and head (z), the back window's head and foot. */
  cowl: number; head: number; backHead: number; backFoot: number;
  /** Side windows: from z to z. */
  side: [number, number][];
  wheelZ: [number, number]; wheelR: number; wheelW: number; arch: number; track: number;
}

const table = (pts: [number, number][]) => { const p = [...pts].sort((a, b) => a[0] - b[0]); return (z: number) => { if (z <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (z <= p[i][0]) { const k = (z - p[i - 1][0]) / Math.max(1e-6, p[i][0] - p[i - 1][0]); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k; } return p[p.length - 1][1]; }; };
/** The top line with its corners rounded off. */
function rounded(pts: [number, number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const [z, y, r] = pts[i];
    if (!r || i === 0 || i === pts.length - 1) { out.push([z, y]); continue; }
    const cut = (q: [number, number, number]) => { const d = Math.hypot(q[0] - z, q[1] - y), k = Math.min(0.48, r / d); return [z + (q[0] - z) * k, y + (q[1] - y) * k]; };
    const a = cut(pts[i - 1]), b = cut(pts[i + 1]);
    for (let s = 0; s <= 4; s++) { const t = s / 4, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * z + t * t * b[0], u * u * a[1] + 2 * u * t * y + t * t * b[1]]); }
  }
  return out.sort((a, b) => a[0] - b[0]);
}

interface Shell { body: any; glass: any; /** the driver's front side window, by itself */ pane: any; liner: any; sideX(z: number, y: number): number; top(z: number): number; bottom(z: number): number }
function shell(T: any, s: Spec, o: { solidBack?: boolean; coarse?: boolean } = {}): Shell {
  const line = rounded(s.top), top = table(line), belt0 = table(s.belt), plan = table(s.plan);
  const bottom = (z: number) => { for (const w of s.wheelZ) { const d = Math.abs(z - w); if (d < s.arch) return Math.max(s.sill, s.wheelR + Math.sqrt(s.arch * s.arch - d * d)); } return s.sill; };
  // half of the car's cross-section at z, from under the sill up to the middle of the roof
  const rows = (z: number): [number, number][] => {
    const W = s.w * plan(z), t = top(z), bl = Math.min(belt0(z), t - 0.022), yb = bottom(z), xw = W * 0.978;
    const yr = Math.max(bl + 0.002, t - s.crown), gh = yr - bl, xr = xw - s.tumble * gh, at = (k: number): [number, number] => [xw + (xr - xw) * k, bl + gh * k];
    const mid = Math.min(bl - 0.02, Math.max(bl * 0.6 + s.sill * 0.4, yb + 0.05));
    return [[W * 0.9, Math.min(yb + 0.015, mid - 0.02)], [W * 0.966, Math.min(yb, mid - 0.03)], [W, mid], [xw, bl], at(Math.min(0.45, 0.028 / Math.max(gh, 1e-3))), at(Math.max(0.55, 1 - 0.055 / Math.max(gh, 1e-3))), [xr, yr], [Math.max(0.02, xr - 0.062), yr + (t - yr) * 0.55], [xr * 0.5, yr + (t - yr) * 0.9], [0, t]];
  };
  const zs = [s.zf, s.zb, ...line.map((p) => p[0]), ...s.plan.map((p) => p[0]), s.cowl - 0.025, s.head + 0.03, s.backHead - 0.03, s.backFoot + 0.03, ...s.side.flat()];
  for (const w of s.wheelZ) for (const a of o.coarse ? [0, 0.5, 1.1] : [0, 0.15, 0.4, 0.75, 1.15, Math.PI / 2]) zs.push(w + s.arch * Math.cos(a), w - s.arch * Math.cos(a));
  for (const w of s.wheelZ) zs.push(w + s.arch + 0.004, w - s.arch - 0.004);
  const Z = zs.filter((z) => z >= s.zb && z <= s.zf).sort((a, b) => a - b).filter((z, i, a) => i === 0 || z - a[i - 1] > 0.0035).filter((z, i, a) => !o.coarse || i === 0 || i === a.length - 1 || z - a[i - 1] > 0.02);
  const R = Z.map(rows), body: number[] = [], glass: number[] = [], pane: number[] = [], liner: number[] = [];
  const tri = (out: number[], ...p: P3[]) => { const [a, b, c] = p; const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 2e-6) return; out.push(...a, ...b, ...c); };
  const isGlass = (j: number, z: number) => {
    if (j === 4) return s.side.some(([a, b]) => z > a && z < b) && top(z) - belt0(z) > 0.1;
    if (j >= 7) return (z < s.cowl - 0.02 && z > s.head + 0.025) || (!o.solidBack && z < s.backHead - 0.025 && z > s.backFoot + 0.025);
    return false;
  };
  for (let i = 0; i < Z.length - 1; i++) for (let j = 0; j < 9; j++) {
    const zm = (Z[i] + Z[i + 1]) / 2, isG = isGlass(j, zm), mine = isG && j === 4 && zm > s.side[0][0] && zm < s.side[0][1];
    for (const q of [1, -1]) {
      const out = !isG ? body : mine && q < 0 ? pane : glass;
      const a: P3 = [R[i][j][0] * q, R[i][j][1], Z[i]], b: P3 = [R[i][j + 1][0] * q, R[i][j + 1][1], Z[i]], c: P3 = [R[i + 1][j + 1][0] * q, R[i + 1][j + 1][1], Z[i + 1]], d: P3 = [R[i + 1][j][0] * q, R[i + 1][j][1], Z[i + 1]];
      if (q > 0) { tri(out, a, b, c); tri(out, a, c, d); } else { tri(out, a, c, b); tri(out, a, d, c); }
      // the inside of the cabin, a finger's width in
      if (out === body && !o.coarse && j >= 2 && zm < s.cowl + 0.04 && zm > s.zb + 0.1) {
        const n = (p: P3): P3 => [p[0] * 0.955, p[1] - (j >= 6 ? 0.03 : 0.004), p[2]];
        if (q > 0) { tri(liner, n(a), n(c), n(b)); tri(liner, n(a), n(d), n(c)); } else { tri(liner, n(a), n(b), n(c)); tri(liner, n(a), n(c), n(d)); }
      }
    }
  }
  for (const [i, f] of [[0, -1], [Z.length - 1, 1]] as [number, number][]) for (let j = 0; j < 9; j++) {
    const z = Z[i], a: P3 = [-R[i][j][0], R[i][j][1], z], b: P3 = [R[i][j][0], R[i][j][1], z], c: P3 = [R[i][j + 1][0], R[i][j + 1][1], z], d: P3 = [-R[i][j + 1][0], R[i][j + 1][1], z];
    if (f > 0) { tri(body, a, b, c); tri(body, a, c, d); } else { tri(body, a, c, b); tri(body, a, d, c); }
  }
  const geo = (p: number[]) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return toCreasedNormals(g, 0.62); };
  const sideX = (z: number, y: number) => { const r = rows(z); for (let j = 1; j < r.length - 1; j++) if (y <= r[j + 1][1]) { const k = Math.max(0, (y - r[j][1]) / Math.max(1e-6, r[j + 1][1] - r[j][1])); return r[j][0] + (r[j + 1][0] - r[j][0]) * k; } return 0; };
  return { body: geo(body), glass: geo(glass), pane: geo(pane), liner: geo(liner), sideX, top, bottom };
}

// ═════════════════════════════════ its painted skin ═════════════════════════════════

/**
 * The picture on a body, 512 × 512: its side (0..192 down, tail to nose), its back (0..256 across, 192..448), its
 * front (256..512), a dusty strip for the top. White = the paint's own colour. `X(z)`, `Y(y)` on the side; `X(x)` from
 * his left as you look at that end.
 */
type Draw = (g: CanvasRenderingContext2D, X: (at: number) => number, Y: (y: number) => number, M: number) => void;
interface Art { side?: Draw; back?: Draw; front?: Draw; top?: string }
const SK = { side: 192, end: 256 };
function skin(s: Spec, art: Art, muckOnly = false): HTMLCanvasElement {
  const [c, g] = cv(512, 512); if (!muckOnly) { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512); }
  const clip = (x: number, y: number, w: number, h: number, fn: () => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  if (art.top) { g.fillStyle = art.top; g.fillRect(0, 448, 470, 64); }
  clip(0, 0, 512, SK.side, () => art.side?.(g, (z) => ((z - s.zb) / (s.zf - s.zb)) * 512, (y) => SK.side - (y / s.h) * SK.side, 512 / (s.zf - s.zb)));
  clip(0, SK.side, 256, SK.end, () => art.back?.(g, (x) => ((x + s.w) / (2 * s.w)) * 256, (y) => 448 - (y / s.h) * SK.end, 256 / (2 * s.w)));
  clip(256, SK.side, 256, SK.end, () => art.front?.(g, (x) => 256 + ((x + s.w) / (2 * s.w)) * 256, (y) => 448 - (y / s.h) * SK.end, 256 / (2 * s.w)));
  return c;
}
const WHITE = (): [number, number] => [0.97, 0.06];
const skinUv = (s: Spec) => (x: number, y: number, z: number, nx: number, _ny: number, nz: number): [number, number] => {
  if (Math.abs(nx) > 0.55) return [(z - s.zb) / (s.zf - s.zb), 0.625 + Math.min(1, y / s.h) * 0.375];
  if (nz < -0.55) return [(0.5 * (s.w - x)) / (2 * s.w), 0.125 + Math.min(1, y / s.h) * 0.5];
  if (nz > 0.55) return [0.5 + (0.5 * (x + s.w)) / (2 * s.w), 0.125 + Math.min(1, y / s.h) * 0.5];
  return [0.1 + 0.7 * ((z - s.zb) / (s.zf - s.zb)), 0.06];
};
const ink = "rgba(20,20,22,0.85)";
/** Road muck: thick at the bottom, thrown up behind the wheels, streaks down from the seams. */
function muck(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k: number, seed: number, wheels: number[] = [], up = 0.55) {
  const r = rand(seed), l = g.createLinearGradient(0, y + h, 0, y + h * (1 - up));
  l.addColorStop(0, `rgba(84,66,46,${0.92 * k})`); l.addColorStop(0.4, `rgba(104,86,62,${0.6 * k})`); l.addColorStop(1, "rgba(120,102,78,0)"); g.fillStyle = l; g.fillRect(x, y, w, h);
  g.fillStyle = `rgba(146,132,110,${0.3 * k})`; g.fillRect(x, y, w, h);
  for (let i = 0; i < 34 * k; i++) { const a = x + r() * w, b = y + r() * h * 0.5, q = 18 + r() * h * 0.5, s = g.createLinearGradient(0, b, 0, b + q); s.addColorStop(0, `rgba(78,64,48,${0.34 * k * r()})`); s.addColorStop(1, "rgba(78,64,48,0)"); g.fillStyle = s; g.fillRect(a, b, 2 + r() * 5, q); }
  for (const wx of wheels) for (let i = 0; i < 260 * k; i++) { const d = r(), a = wx - d * 74 + (r() - 0.5) * 20, b = y + h - 14 - r() * (72 - d * 34); g.fillStyle = `rgba(66,50,34,${0.25 + r() * 0.5})`; g.beginPath(); g.ellipse(a, b, 0.8 + r() * 3.2, 0.6 + r() * 2, 0, 0, 7); g.fill(); }
}
const rust = (g: CanvasRenderingContext2D, x: number, y: number, q: number, seed: number) => { const r = rand(seed); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${104 + r() * 44},${54 + r() * 22},${24 + r() * 14},${0.35 + r() * 0.5})`; g.beginPath(); g.ellipse(x + (r() - 0.5) * q * 2, y + (r() - 0.5) * q, 1 + r() * q * 0.3, 1 + r() * q * 0.2, r() * 3, 0, 7); g.fill(); } };
const plate = (g: CanvasRenderingContext2D, x: number, y: number, w: number, bg: string, text: string) => { const h = w * 0.21; g.fillStyle = "#17181a"; g.fillRect(x - w / 2 - 1.5, y - h / 2 - 1.5, w + 3, h + 3); g.fillStyle = bg; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = "#121212"; g.font = `900 ${Math.round(h * 0.86)}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, x, y + 0.5, w * 0.92); };

// ═════════════════════════════════ putting one together ═════════════════════════════════

const G = { head: 1, tail: 2, inside: 3, brake: 4 } as const;

interface Look {
  paint: string; trim: string; seat: string;
  /** How much sky a clean panel shows, 0..1. */
  shine?: number;
  hub: string; hubs?: (string | null)[];
  glass: [string, string]; plate: string;
  heads: { x: number; y: number; w: number; h: number; round?: boolean }; tails: { x: number; y: number; w: number; h: number };
  bumper: { y: number; h: number; out: number };
  driver?: Sitter | null;
  /** His window winds down (`window` 0..1): a draw of its own. */
  winds?: boolean;
  /** Fits it out further. */
  extra?(b: Bag, s: Spec, sh: Shell, white: { uv: () => [number, number] }): void;
  wipers?: boolean;
  solidBack?: boolean;
  /** Seats and dashboard at these heights. */
  seatY: number; wheelY: number; seatZ: number;
}

/** A road wheel: tyre, rim and hub off one turned line. */
function wheel(T: any, b: Bag, x: number, y: number, z: number, r: number, w: number, hub: string, side: number, uv: { uv: () => [number, number] }) {
  const g = new T.LatheGeometry([[0.3, -0.5], [0.9, -0.5], [1, -0.4], [1, 0.34], [0.94, 0.48], [0.68, 0.46], [0.62, 0.44], [0.56, 0.2], [0.24, 0.26], [0.2, 0.34], [0.001, 0.3]].map(([a, q]) => new T.Vector2(a * r, q * w)), 18);
  g.rotateZ(-Math.PI / 2); if (side < 0) g.rotateY(Math.PI);
  const dark = tone(hub, -0.45);
  b.add(g, (_x, py, pz) => { const q = Math.hypot(py, pz) / r; if (q > 0.65) return q > 0.97 ? "#26272a" : "#1b1c1e"; if (q < 0.16) return dark; const a = (Math.atan2(pz, py) / (Math.PI * 2)) * 18; return q > 0.3 && q < 0.58 && Math.round(a) % 3 === 0 ? dark : hub; }, { at: [x, y, z] }, uv);
}

/** Who can be drawn sitting: Len (flat cap, glasses, beige mac, his notebook), a neat man in a dark coat, a customer, Baz (cap, apron, his paper). */
export type Sitter = "len" | "man" | "customer" | "baz";
const WHO: Record<Sitter, { coat: string; skin: string; hair: string; front?: string; glasses?: boolean; cap?: string; brow: string }> = {
  len: { coat: "#c9b48c", skin: "#d6a083", hair: "#e4e0d8", front: "#3d4a3a", glasses: true, cap: "#6b5f4c", brow: "#d8d2c6" },
  man: { coat: "#2c3140", skin: "#d3a083", hair: "#4a4038", front: "#eef0f2", glasses: true, brow: "#4a4038" },
  customer: { coat: "#4b5a6c", skin: "#cf9a7c", hair: "#2d2622", front: "#c9cdd2", brow: "#2d2622" },
  baz: { coat: "#5f6f52", skin: "#c98f70", hair: "#5a5148", front: "#c7472f", cap: "#22324d", brow: "#5a5148" },
};
/** Somebody sitting, from the hips up, at x, y, z facing +z. `hold`: his hands on a wheel, or a paper held up. */
export function sitter(T: any, b: Bag, who: Sitter, x: number, y: number, z: number, uv: Partial<PieceOpts> = {}, o: { lit?: number; hold?: "wheel" | "paper"; down?: number } = {}) {
  const W = WHO[who], skinC: Paint = (_x, py, pz) => { const low = Math.max(0, 0.66 - py) * 1.6, side = Math.max(0, 0.06 - pz) * 1.4; return tone(W.skin, -Math.min(0.42, low + side + (W.cap && py > 0.715 ? 0.22 : 0))); }, q0 = { ...uv, lit: o.lit ?? 0 }, dn = o.down ?? 0;
  b.in({ at: [x, y, z] }, () => {
    b.add(bodyRings(T, [[0, 0.17, 0.13], [0.2, 0.185, 0.13], [0.42, 0.205, 0.12], [0.5, 0.15, 0.1], [0.55, 0.06, 0.065]], 10), (_x, py) => tone(W.coat, -0.25 + py * 0.5), {}, q0);
    if (W.front) b.add(bodyRings(T, [[0.06, 0.1, 0.03, 0.108], [0.34, 0.1, 0.03, 0.1], [0.5, 0.062, 0.022, 0.088]], 8), W.front, {}, q0);
    if (who === "baz") { b.box(0.2, 0.3, 0.012, 0, 0.18, 0.142, W.front!, q0); for (const q of [-1, 1]) b.rod([q * 0.09, 0.33, 0.14], [q * 0.06, 0.52, 0.06], 0.008, W.front!, 4, q0); }
    // the head tips about the neck
    b.in({ at: [0, 0.56, 0.01], rot: [dn, 0, 0] }, () => b.in({ at: [0, -0.56, -0.01] }, () => {
      b.add(bodyRings(T, [[0.5, 0.055, 0.06], [0.6, 0.058, 0.066, 0.01]], 8), tone(W.skin, -0.3), {}, q0);
      b.add(bodyRings(T, [[0.555, 0.03, 0.034, 0.052], [0.575, 0.05, 0.062, 0.036], [0.615, 0.068, 0.085, 0.024], [0.66, 0.076, 0.094, 0.02], [0.7, 0.081, 0.098, 0.018], [0.74, 0.08, 0.096, 0.014], [0.79, 0.07, 0.085, 0.005], [0.83, 0.03, 0.04]], 14), skinC, {}, q0);
      b.add(new T.ConeGeometry(0.019, 0.055, 5), tone(W.skin, 0.06), { at: [0, 0.668, 0.12], rot: [-0.32, 0, 0] }, q0); b.ball(0.0155, 0, 0.648, 0.124, tone(W.skin, -0.04), 7, 1, q0);
      b.box(0.046, 0.007, 0.012, 0, 0.61, 0.107, "#8c4f43", q0);
      for (const q of [-1, 1]) {
        b.ball(0.024, q * 0.083, 0.672, 0.012, tone(W.skin, -0.12), 7, [0.5, 1.2, 0.85], q0);
        b.ball(0.0135, q * 0.033, 0.694, 0.103, "#f2eee6", 7, [1.25, 0.8, 0.6], q0); b.ball(0.0085, q * 0.033, 0.692, 0.1105, "#241b17", 6, 1, q0);
        b.box(0.036, 0.008, 0.012, q * 0.034, 0.718, 0.108, W.brow, { ...q0, rot: [0, 0, q * -0.12] });
        if (W.glasses) { b.add(new T.TorusGeometry(0.027, 0.0038, 4, 12), "#1d1b19", { at: [q * 0.034, 0.69, 0.117] }, q0); b.rod([q * 0.06, 0.692, 0.112], [q * 0.082, 0.692, 0.02], 0.003, "#1d1b19", 4, q0); }
      }
      if (W.glasses) b.rod([-0.009, 0.694, 0.119], [0.009, 0.694, 0.119], 0.0032, "#1d1b19", 4, q0);
      if (W.cap) {
        b.add(bodyRings(T, [[0.62, 0.079, 0.066, -0.032], [0.7, 0.087, 0.076, -0.034], [0.74, 0.085, 0.07, -0.03]], 10), W.hair, {}, q0);
        // a flat cap: a flat drum pulled forward, and its peak (Baz's is a baseball cap: rounder, a longer peak)
        const flat = who === "len";
        b.add(bodyRings(T, flat ? [[0.735, 0.094, 0.105, 0.0], [0.775, 0.112, 0.128, 0.012], [0.81, 0.1, 0.115, 0.02], [0.83, 0.05, 0.06, 0.02]] : [[0.735, 0.09, 0.104, 0.0], [0.79, 0.09, 0.103, -0.002], [0.835, 0.066, 0.076, -0.004], [0.855, 0.02, 0.026]], 14), (_x, py) => tone(W.cap!, py < 0.75 ? -0.25 : (py - 0.78) * 1.4), {}, q0);
        b.add(new T.CylinderGeometry(flat ? 0.088 : 0.084, flat ? 0.092 : 0.088, 0.012, 14, 1, false, -Math.PI / 2, Math.PI), tone(W.cap, -0.2), { at: [0, 0.745, flat ? 0.075 : 0.085], rot: [0.14, 0, 0], scale: flat ? 1 : [1, 1, 1.25] }, q0);
      } else b.add(bodyRings(T, [[0.68, 0.085, 0.072, -0.032], [0.745, 0.091, 0.1, -0.01], [0.8, 0.084, 0.096, -0.004], [0.845, 0.055, 0.065], [0.86, 0.02, 0.026]], 12), (_x, py) => tone(W.hair, (py - 0.78) * 1.6), {}, q0);
    }));
    for (const q of [-1, 1]) {
      b.rod([q * 0.19, 0.44, 0], [q * 0.25, 0.2, 0.14], 0.05, tone(W.coat, -0.1), 7, q0);
      if (who === "len" && q < 0) continue; // his writing arm is a piece of its own
      const [hx, hy, hz] = o.hold === "paper" ? [q * 0.2, 0.3, 0.36] : [q * 0.13, 0.28, 0.41];
      b.rod([q * 0.25, 0.2, 0.14], [hx, hy - 0.01, hz - 0.03], 0.042, W.coat, 7, q0); b.ball(0.042, hx, hy, hz, tone(W.skin, -0.05), 7, 1, q0);
    }
    if (who === "len") { b.box(0.17, 0.008, 0.21, 0.02, 0.33, 0.4, "#f4f0e4", { ...q0, rot: [0.9, 0, 0] }); for (let i = 0; i < 6; i++) b.box(0.12, 0.003, 0.006, 0.01, 0.4 - i * 0.022, 0.352 + i * 0.0175, "#7c86a8", { ...q0, rot: [0.9, 0, 0] }); }
    if (o.hold === "paper") for (const q of [-1, 1]) { b.quad([0, 0.12, 0.33], [q * 0.27, 0.13, 0.38], [q * 0.26, 0.47, 0.36], [0, 0.46, 0.31], "#e6e2d6", q0); b.quad([q * 0.27, 0.13, 0.381], [0, 0.12, 0.331], [0, 0.46, 0.311], [q * 0.26, 0.47, 0.361], "#efece2", q0); for (let i = 0; i < 5; i++) b.box(0.2, 0.012, 0.003, q * 0.135, 0.19 + i * 0.05, 0.372 - i * 0.004, i === 4 ? "#22242a" : "#8b8b86", { ...q0, rot: [0.06, q * -0.18, 0] }); }
  });
}
const atWheel = (T: any, b: Bag, who: Sitter, x: number, y: number, z: number, uv: { uv: () => [number, number] }) => sitter(T, b, who, x, y, z, uv, { lit: G.inside, hold: "wheel", down: who === "len" ? 0.12 : 0 });

function makeCar(T: any, kit: StyleKit, s: Spec, k: Look, art: Art, o: { dirty?: number; /** muck that washes off */ muck?: Art } = {}): Vehicle {
  const own: any[] = [], lit: LitBank = litBank(), group = new T.Group(), sh = shell(T, s, { solidBack: k.solidBack }), b = new Bag(T), W = { uv: WHITE };
  const dirt = { value: o.dirty ?? 1 }, r = s.wheelR;
  // the body: the paint, a touch darker towards the road
  const shine = k.shine ?? 0.12, shade: Paint = (_x, y, z, nx, ny) => { const low = mixHex(k.paint, "#2a2622", Math.max(0, 0.22 - y * 0.28)), edge = Math.abs(nx) > 0.5 ? Math.max(0, 1 - Math.abs(y - sh.top(z) * 0.62) / 0.16) * 0.6 : Math.max(0, ny); return mixHex(low, "#c4d2da", edge * shine); };
  b.add(sh.body, shade, {}, { uv: skinUv(s) });
  b.add(sh.liner, (_x, y, _z, _nx, ny) => (ny < -0.6 ? "#b9b2a4" : y > 0.95 ? "#6d675e" : "#3a3733"), {}, W);
  // under it, the wheels, the wells and the arches' lips
  b.box(s.w * 1.7, 0.16, s.zf - s.zb - 0.5, 0, s.sill + 0.03, (s.zf + s.zb) / 2, "#141416", W);
  s.wheelZ.forEach((z, a) => { for (const q of [1, -1]) {
    wheel(T, b, q * s.track, r, z, r, s.wheelW, k.hubs?.[a * 2 + (q > 0 ? 0 : 1)] ?? k.hub, q, W);
    const n = 8; for (let i = 0; i < n; i++) { const p = (j: number, x: number): P3 => { const t = (j / n) * Math.PI; return [x * q, r + Math.sin(t) * s.arch * 0.99, z + Math.cos(t) * s.arch * 0.99]; }; const [A, B, C, D] = [p(i, s.w * 0.95), p(i + 1, s.w * 0.95), p(i + 1, s.w * 0.45), p(i, s.w * 0.45)]; if (q > 0) b.quad(B, A, D, C, "#131315", W); else b.quad(A, B, C, D, "#131315", W); }
    const x = sh.sideX(z, r + s.arch + 0.03) + 0.004, g = new T.TorusGeometry(s.arch + 0.004, 0.014, 4, 12, Math.PI); g.rotateY(Math.PI / 2); b.add(g, tone(k.trim, 0.04), { at: [q * x, r, z] }, W);
  } });
  // bumpers, wrapped round the corners
  for (const [z, f] of [[s.zf, 1], [s.zb, -1]]) {
    const w = s.w * 0.95; b.cbox(w * 2, k.bumper.h, 0.12, 0.03, 0, k.bumper.y, z + f * (k.bumper.out - 0.06), k.trim, W);
    for (const q of [1, -1]) b.cbox(0.07, k.bumper.h, 0.34, 0.025, q * (s.w * 0.955), k.bumper.y, z - f * 0.13, k.trim, W);
  }
  // lamps: glass in a dark bezel
  const hz = s.zf + 0.006, heads: P3[] = [], tails: P3[] = [];
  for (const q of [1, -1]) {
    const H = k.heads, L = k.tails;
    b.cbox(H.w + 0.03, H.h + 0.03, 0.04, 0.01, q * H.x, H.y, hz - 0.012, "#1b1c1e", W);
    if (H.round) { b.add(new T.CylinderGeometry(H.h / 2, H.h / 2, 0.03, 14), "#f4f0e2", { at: [q * H.x, H.y, hz + 0.005], rot: [Math.PI / 2, 0, 0] }, { ...W, lit: G.head }); }
    else {
      // ribbed glass with the bulb's bowl showing through it
      b.cbox(H.w, H.h, 0.04, 0.012, q * H.x, H.y, hz + 0.004, (_x, y) => (y > 0 ? "#e9e5d6" : "#cfcab9"), { ...W, lit: G.head });
      b.add(new T.CylinderGeometry(H.h * 0.4, H.h * 0.4, 0.004, 12), "#fffbee", { at: [q * (H.x - H.w * 0.14), H.y, hz + 0.0255], rot: [Math.PI / 2, 0, 0] }, { ...W, lit: G.head });
      for (let i = 1; i < 7; i++) b.box(0.0035, H.h * 0.9, 0.003, q * H.x - H.w / 2 + (i * H.w) / 7, H.y, hz + 0.0275, "#a5a193", { ...W, lit: G.head });
    }
    b.cbox(0.05, H.h * 0.92, 0.05, 0.01, q * (H.x + H.w / 2 + 0.045), H.y, hz - 0.012, "#d07a26", W);
    b.cbox(L.w, L.h, 0.05, 0.012, q * L.x, L.y, s.zb - 0.008, (_x, y) => (y > L.h * 0.18 ? "#c9781f" : y < -L.h * 0.3 ? "#e6e0d6" : "#b01f1c"), { ...W, lit: G.tail });
    heads.push([q * H.x, H.y, hz + 0.05]); tails.push([q * L.x, L.y, s.zb - 0.06]);
  }
  // mirrors
  for (const q of [1, -1]) { const z = s.cowl - 0.12, x = sh.sideX(z, s.belt[1][1] + 0.05); b.cbox(0.13, 0.1, 0.07, 0.02, q * (x + 0.1), s.belt[1][1] + 0.07, z, k.trim, W); b.panel(0.105, 0.075, q * (x + 0.1), s.belt[1][1] + 0.07, z - 0.037, "#8fa0a8", { ...W, rot: [0, Math.PI, 0] }); b.rod([q * (x - 0.01), s.belt[1][1] + 0.03, z], [q * (x + 0.06), s.belt[1][1] + 0.05, z], 0.015, k.trim, 5, W); }
  // inside: the floor, the dash, a wheel, two seats and a bench
  const iw = s.w * 0.86, sy = k.seatY;
  b.box(iw * 2, 0.05, s.cowl - s.zb - 0.25, 0, sy - 0.16, (s.cowl + s.zb) / 2, "#26231f", W);
  b.cbox(iw * 2, 0.26, 0.3, 0.05, 0, k.wheelY + 0.02, s.cowl - 0.12, "#24211e", W);
  { const g = new T.TorusGeometry(0.17, 0.014, 5, 18); b.add(g, "#1a1917", { at: [-0.36, k.wheelY + 0.08, k.seatZ + 0.5], rot: [-0.45, 0, 0] }, W); }
  for (const q of [1, -1]) { b.cbox(0.46, 0.14, 0.46, 0.05, q * 0.36, sy, k.seatZ + 0.02, k.seat, W); b.cbox(0.46, 0.58, 0.13, 0.05, q * 0.36, sy + 0.32, k.seatZ - 0.24, k.seat, { ...W, rot: [-0.2, 0, 0] }); b.cbox(0.26, 0.17, 0.09, 0.04, q * 0.36, sy + 0.71, k.seatZ - 0.32, k.seat, W); }
  if (!k.solidBack) { b.cbox(iw * 1.7, 0.16, 0.44, 0.05, 0, sy, k.seatZ - 0.86, k.seat, W); b.cbox(iw * 1.7, 0.5, 0.13, 0.05, 0, sy + 0.3, k.seatZ - 1.1, k.seat, { ...W, rot: [-0.24, 0, 0] }); }
  k.extra?.(b, s, sh, W);
  const map = tex(T, skin(s, art), { aniso: 4 }), dm = o.muck ? tex(T, skin(s, o.muck, true), { aniso: 4 }) : null, bodyM = paintMat(kit, lit, { map, dirt: dm ? { k: dirt, map: dm } : undefined }), body = b.mesh(bodyM, { name: "vehicle", pass: false });
  own.push(map, bodyM, body.geometry); if (dm) own.push(dm); group.add(body);
  // the driver is a mesh of his own, so he can get out
  let driver: any = null, arm: any = null;
  if (k.driver) {
    const d = new Bag(T); atWheel(T, d, k.driver, -0.36, sy + 0.06, k.seatZ - 0.02, W);
    const man = paintMat(kit, lit); driver = d.mesh(man, { cast: false, pass: true }); own.push(man, driver.geometry); group.add(driver);
    if (k.driver === "len") {
      // his writing arm swings from the elbow, the pen on the notebook
      const a = new Bag(T), L = { lit: G.inside }; a.rod([0, 0, 0], [0.19, 0.12, 0.22], 0.042, "#c9b48c", 7, L); a.ball(0.042, 0.21, 0.135, 0.245, "#d9a68a", 7, 1, L); a.rod([0.225, 0.13, 0.275], [0.205, 0.215, 0.215], 0.006, "#1d2b52", 5, L);
      arm = a.mesh(man, { cast: false, pass: true }); arm.position.set(-0.36 - 0.25, sy + 0.26, k.seatZ + 0.12); own.push(arm.geometry); driver.add(arm);
    }
  }
  // the glass: dark low down, the sky in it high up
  const gb = new Bag(T), gl = sh.glass; gl.computeBoundingBox(); const y0 = gl.boundingBox.min.y, y1 = gl.boundingBox.max.y;
  const tint: Paint = (_x, y) => mixHex(k.glass[0], k.glass[1], Math.pow(Math.max(0, Math.min(1, (y - y0) / (y1 - y0))), 1.6)), pb = new Bag(T);
  gb.add(gl, tint); (k.winds ? pb : gb).add(sh.pane, tint);
  const clear = 0.27, gm = paintMat(kit, lit, { transparent: true, opacity: clear }); gm.depthWrite = false;
  const glass = gb.mesh(gm, { cast: false, receive: false, order: 3 }); own.push(gm, glass.geometry); group.add(glass);
  const pane = k.winds ? pb.mesh(gm, { cast: false, receive: false, order: 3, pass: true }) : null; if (pane) { own.push(pane.geometry); group.add(pane); }
  // rain on the windscreen, wiped clear in two fans, and the wipers
  let blades: any = null, drops: any = null;
  const foot = new T.Vector3(0, sh.top(s.cowl - 0.03), s.cowl - 0.03), hd = new T.Vector3(0, sh.top(s.head + 0.04), s.head + 0.04), up = hd.clone().sub(foot), gLen = up.length(); up.normalize();
  const across = new T.Vector3(1, 0, 0), nrm = across.clone().cross(up).normalize(), piv = [0.1, -0.44], bl = Math.min(0.46, gLen * 0.78);
  if (k.wipers) {
    const wb = new Bag(T); wb.box(bl, 0.012, 0.014, bl / 2, 0, 0.012, "#141414"); wb.box(bl * 0.5, 0.02, 0.012, bl * 0.25, 0, 0.004, "#1d1d1d");
    const wm = paintMat(kit, lit), src = wb.mesh(wm); blades = new T.InstancedMesh(src.geometry, wm, 2); blades.frustumCulled = false; own.push(src.geometry, wm); group.add(blades);
    const [c, g] = cv(256, 128), q = rand(12), wide = s.w * 1.62;
    for (let i = 0; i < 620; i++) { const x = q() * 256, y = q() * 128, p = 0.4 + q() * 1.2; g.fillStyle = `rgba(214,226,232,${0.2 + q() * 0.4})`; g.beginPath(); g.arc(x, y, p, 0, 7); g.fill(); }
    for (let i = 0; i < 22; i++) { const x = q() * 256; g.strokeStyle = "rgba(222,232,238,0.3)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, q() * 60); g.lineTo(x + (q() - 0.5) * 6, 128); g.stroke(); }
    g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; for (const p of piv) { g.beginPath(); g.moveTo(((p + wide / 2) / wide) * 256, 128); g.ellipse(((p + wide / 2) / wide) * 256, 126, (bl / wide) * 256, (bl / gLen) * 128, 0, -Math.PI * 0.56, 0); g.fill(); }
    const dt = tex(T, c), dm = new T.MeshBasicMaterial({ map: dt, transparent: true, depthWrite: false, opacity: 0.8 });
    drops = new T.Mesh(new T.PlaneGeometry(wide, gLen), dm); drops.matrixAutoUpdate = false; drops.renderOrder = 4; drops.userData.cameraPass = true;
    drops.matrix.makeBasis(across, up, nrm).setPosition(foot.clone().add(hd).multiplyScalar(0.5).add(nrm.clone().multiplyScalar(0.012)));
    own.push(dt, dm, drops.geometry); group.add(drops);
  }
  const v: Partial<Record<VehicleSwitch, number>> = { lamps: 0, tail: 0, brake: 0, wipers: 0, dirt: o.dirty ?? 1, steam: 0, inside: 0, driver: k.driver ? 1 : 0, writing: 1, wet: 0, window: 0 };
  const base = new T.Color("#ffffff"), fogged = new T.Color("#e9eef0"), M = new T.Matrix4(), Q = new T.Matrix4();
  const apply = () => {
    lit.value[G.head] = 1.05 * v.lamps!; lit.value[G.tail] = 0.7 * Math.max(v.tail!, v.lamps! * 0.6) + 1.6 * v.brake!; lit.value[G.inside] = v.inside!;
    dirt.value = v.dirt!; gm.opacity = clear + (0.86 - clear) * v.steam!; gm.color.copy(base).lerp(fogged, v.steam!); gm.emissive.set("#8d979c").multiplyScalar(0.55 * v.steam!);
    if (pane) { pane.position.y = -0.5 * v.window!; pane.visible = v.window! < 0.97; }
    if (driver) driver.visible = v.driver! > 0.5;
    if (drops) drops.visible = v.wet! > 0.02; if (drops) drops.material.opacity = 0.8 * v.wet!;
  };
  const wipe = (t: number) => {
    if (!blades) return;
    const a = v.wipers! > 0.02 ? (Math.PI * 0.27) * (1 - Math.cos((t * Math.PI * 2) / 1.45)) : 0.0;
    piv.forEach((x, i) => { M.makeBasis(across, up, nrm).setPosition(foot.clone().add(across.clone().multiplyScalar(x)).add(nrm.clone().multiplyScalar(0.01)).add(up.clone().multiplyScalar(0.015))); Q.makeRotationZ(a + 0.03); blades.setMatrixAt(i, M.multiply(Q)); });
    blades.instanceMatrix.needsUpdate = true;
  };
  apply(); wipe(0);
  return {
    group, heads, tails, size: [s.w * 2, s.h, s.zf - s.zb],
    set(key, x) { v[key] = x; apply(); }, get: (key) => v[key] ?? 0,
    update(t) { wipe(t); if (arm) { const n = v.writing! > 0.5 ? 1 : 0; arm.rotation.set(Math.sin(t * 9.1) * 0.035 * n, (((t * 0.32) % 1) - 0.5) * 0.24 * n, 0); } },
    dispose() { for (const x of own) x.dispose(); blades?.dispose?.(); },
  };
}

// ═════════════════════════════════ the cars ═════════════════════════════════

const HATCH: Spec = {
  zf: 1.74, zb: -1.7, h: 1.42, sill: 0.24, w: 0.785, tumble: 0.25, crown: 0.05,
  top: [[1.74, 0.72, 0], [1.69, 0.815, 0.05], [0.8, 0.955, 0.05], [0.2, 1.375, 0.12], [-0.4, 1.42, 0.35], [-1.06, 1.385, 0.12], [-1.58, 0.97, 0.05], [-1.68, 0.93, 0.03], [-1.7, 0.78, 0]],
  belt: [[1.74, 0.79], [0.8, 0.915], [-1.7, 0.945]],
  plan: [[1.74, 0.925], [1.69, 0.955], [1.5, 0.982], [0.9, 1], [-1.0, 1], [-1.45, 0.985], [-1.64, 0.96], [-1.7, 0.935]],
  cowl: 0.8, head: 0.2, backHead: -1.07, backFoot: -1.56, side: [[-0.26, 0.76], [-1.1, -0.36]],
  wheelZ: [1.1, -1.13], wheelR: 0.28, wheelW: 0.17, arch: 0.345, track: 0.69,
};
/** Len's: twenty-odd years old, beige, looked after by a man who writes everything down. */
export function oldHatch(T: any, kit: StyleKit, o: { driver?: boolean } = {}): Vehicle {
  return makeCar(T, kit, HATCH, {
    paint: "#d3bf95", trim: "#2b2c2e", seat: "#5b4a3a", hub: "#8d8f8e", hubs: ["#8d8f8e", "#8d8f8e", "#4a4b4d", "#8d8f8e"], glass: ["#1d2529", "#8fa0a6"], plate: "E471 KMR",
    heads: { x: 0.53, y: 0.665, w: 0.25, h: 0.145 }, tails: { x: 0.64, y: 0.76, w: 0.13, h: 0.24 }, bumper: { y: 0.44, h: 0.15, out: 0.07 },
    driver: o.driver === false ? null : "len", winds: true, wipers: true, seatY: 0.47, wheelY: 0.83, seatZ: -0.1,
    extra(b, s, sh, W) {
      // a rubbing strip, door handles, an aerial with a bend in it, a tartan blanket on the back shelf
      for (const q of [1, -1]) { for (const [a, z] of [[0.72, 0.38], [-0.74, -0.24]]) b.box(0.014, 0.035, Math.abs(a - z), q * (sh.sideX((a + z) / 2, 0.6) + 0.004), 0.6, (a + z) / 2, "#2b2c2e", W); b.box(0.022, 0.03, 0.13, q * (sh.sideX(-0.16, 0.86) + 0.008), 0.855, -0.14, "#1e1f21", W); }
      b.tube([[0.55, 0.93, 0.9], [0.57, 1.2, 0.84], [0.6, 1.5, 0.72], [0.66, 1.66, 0.62]], 0.004, "#1d1d1f", 8, 4, W);
      b.box(1.1, 0.02, 0.4, 0, 0.965, -1.2, "#7c2f2b", W); b.box(1.1, 0.012, 0.06, 0, 0.978, -1.12, "#d8c069", W); b.box(1.1, 0.012, 0.05, 0, 0.978, -1.27, "#2e4a34", W);
      b.cyl(0.02, 0.024, 0.16, -0.42, 0.28, -1.76, "#3b3b3d", 8, { ...W, rot: [Math.PI / 2, 0, 0] });
      // dealer's strip and wiper box under the screen
      b.box(1.3, 0.016, 0.09, 0, 0.952, 0.845, "#1e1f21", { ...W, rot: [0.16, 0, 0] });
    },
  }, {
    top: "#f1ece0",
    side(g, X, Y, M) {
      g.strokeStyle = ink; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(X(0.66), Y(0.9)); g.lineTo(X(0.7), Y(0.55)); g.lineTo(X(0.62), Y(0.29)); g.lineTo(X(-0.3), Y(0.27)); g.lineTo(X(-0.31), Y(0.92)); g.stroke(); // the door
      g.lineWidth = 1; g.strokeStyle = "rgba(20,20,22,0.4)"; g.beginPath(); g.moveTo(X(1.66), Y(0.74)); g.lineTo(X(-1.64), Y(0.8)); g.stroke();
      g.beginPath(); g.arc(X(-0.98), Y(0.78), 0.075 * M, 0, 7); g.stroke();
      rust(g, X(1.1) - 0.36 * M, Y(0.36), 12, 3); rust(g, X(-1.13) + 0.37 * M, Y(0.34), 14, 5); rust(g, X(-1.13) - 0.3 * M, Y(0.5), 9, 7); rust(g, X(0.2), Y(0.27), 16, 9);
      muck(g, 0, 0, 512, 192, 0.42, 5, [X(1.1), X(-1.13)], 0.34);
    },
    back(g, X, Y, M) {
      g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(X(-0.6), Y(0.93), 1.2 * M, 0.42 * M);
      plate(g, X(0), Y(0.72), 0.52 * M, "#e8c53a", "E471 KMR");
      g.fillStyle = "#1c1c1e"; g.fillRect(X(-0.12), Y(0.86), 0.24 * M, 0.035 * M);
      muck(g, 0, 192, 256, 256, 0.6, 8, [], 0.4);
    },
    front(g, X, Y, M) {
      // the grille: dark slats between the lamps
      g.fillStyle = "#1a1b1d"; g.fillRect(X(-0.42), Y(0.735), 0.84 * M, 0.145 * M); g.fillStyle = "#3f4144"; for (let i = 0; i < 4; i++) g.fillRect(X(-0.42), Y(0.71 - i * 0.034), 0.84 * M, 1.6);
      plate(g, X(0), Y(0.44), 0.52 * M, "#ece9df", "E471 KMR"); g.fillStyle = "#1a1b1d"; g.fillRect(X(-0.5), Y(0.35), 1.0 * M, 0.06 * M);
      muck(g, 256, 192, 256, 256, 0.4, 11, [], 0.36);
    },
  });
}

const BIG: Spec = {
  zf: 2.28, zb: -2.24, h: 1.62, sill: 0.3, w: 0.94, tumble: 0.3, crown: 0.06,
  top: [[2.28, 0.86, 0], [2.18, 0.985, 0.08], [1.15, 1.13, 0.1], [0.36, 1.57, 0.26], [-0.4, 1.62, 0.6], [-1.5, 1.55, 0.3], [-2.08, 1.12, 0.12], [-2.2, 1.04, 0.06], [-2.24, 0.88, 0]],
  belt: [[2.28, 0.94], [1.15, 1.06], [-2.24, 1.15]],
  plan: [[2.28, 0.86], [2.22, 0.905], [2.05, 0.95], [1.6, 0.985], [1.0, 1], [-1.4, 1], [-1.9, 0.975], [-2.14, 0.94], [-2.24, 0.9]],
  cowl: 1.12, head: 0.36, backHead: -1.52, backFoot: -2.03, side: [[0.02, 1.08], [-0.92, -0.06], [-1.62, -1.02]],
  wheelZ: [1.42, -1.38], wheelR: 0.37, wheelW: 0.24, arch: 0.435, track: 0.81,
};
const bigArt = (paint: string, pl: string): Art => ({
  top: "#ffffff",
  side(g, X, Y, M) {
    g.strokeStyle = "rgba(6,6,8,0.8)"; g.lineWidth = 1.5;
    for (const [a, b] of [[0.98, 0.0], [-0.04, -0.98]]) { g.beginPath(); g.moveTo(X(a), Y(1.06)); g.lineTo(X(a + 0.03), Y(0.5)); g.lineTo(X(a - 0.05), Y(0.36)); g.lineTo(X(b), Y(0.36)); g.lineTo(X(b), Y(1.1)); g.stroke(); }
    g.fillStyle = "rgba(255,255,255,0.85)"; for (const z of [0.18, -0.8]) g.fillRect(X(z) - 0.1 * M, Y(0.98), 0.2 * M, 3);
    // the light lying along its shoulder
    g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 2; g.beginPath(); g.moveTo(X(2.1), Y(0.9)); g.lineTo(X(-2.1), Y(1.0)); g.stroke();
    g.fillStyle = "#17181a"; g.fillRect(0, Y(0.4), 512, 14); void paint;
  },
  back(g, X, Y, M) { g.strokeStyle = "rgba(6,6,8,0.7)"; g.lineWidth = 2; g.strokeRect(X(-0.7), Y(1.1), 1.4 * M, 0.52 * M); plate(g, X(0), Y(0.82), 0.52 * M, "#e8c53a", pl); },
  front(g, X, Y, M) { g.fillStyle = "#0d0e10"; g.beginPath(); g.moveTo(X(-0.46), Y(0.84)); g.lineTo(X(0.46), Y(0.84)); g.lineTo(X(0.38), Y(0.54)); g.lineTo(X(-0.38), Y(0.54)); g.fill(); g.strokeStyle = "#5a5e64"; g.lineWidth = 1.6; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(X(-0.44 + i * 0.01), Y(0.84 - i * 0.05)); g.lineTo(X(0.44 - i * 0.01), Y(0.84 - i * 0.05)); g.stroke(); } plate(g, X(0), Y(0.46), 0.52 * M, "#ece9df", pl); },
});
/** A big new car. Black: Tull's. White: the car-wash customer's (he sits in it). Blue: yours, by the end. */
export function bigCar(T: any, kit: StyleKit, colour: "black" | "white" | "blue" | "red", o: { driver?: boolean; /** wipers and a window that winds down */ works?: boolean } = {}): Vehicle {
  const paint = { black: "#1d2026", white: "#e9ebec", blue: "#27466e", red: "#b0241c" }[colour];
  return makeCar(T, kit, BIG, {
    paint, shine: colour === "white" ? 0.2 : 0.42, trim: colour === "white" ? "#33363a" : "#101114", wipers: o.works, winds: o.works, seat: "#2a2b30", hub: "#c3c7cb", glass: ["#0d1114", "#8fa3ad"], plate: "", heads: { x: 0.66, y: 0.82, w: 0.3, h: 0.1 }, tails: { x: 0.72, y: 0.98, w: 0.26, h: 0.13 },
    bumper: { y: 0.46, h: 0.13, out: 0.03 }, driver: o.driver ? (colour === "white" || colour === "red" ? "customer" : "man") : null, seatY: 0.62, wheelY: 0.98, seatZ: 0.12,
    extra(b, s, sh, W) { for (const q of [1, -1]) { b.rod([q * 0.62, 1.6, 0.2], [q * 0.62, 1.58, -1.4], 0.016, "#8e9398", 6, W); void sh; void s; } },
  }, bigArt(paint, { black: "KM23 RTX", white: "KM24 BGG", blue: "KM24 RKY", red: "KM22 HNS" }[colour]));
}

const SALOON: Spec = {
  zf: 2.34, zb: -2.34, h: 1.44, sill: 0.27, w: 0.91, tumble: 0.36, crown: 0.055,
  top: [[2.34, 0.7, 0], [2.24, 0.795, 0.08], [1.12, 0.965, 0.1], [0.3, 1.39, 0.3], [-0.3, 1.44, 0.6], [-1.02, 1.37, 0.34], [-1.78, 1.045, 0.2], [-2.24, 1.01, 0.1], [-2.34, 0.86, 0]],
  belt: [[2.34, 0.77], [1.12, 0.905], [-1.4, 0.975], [-2.34, 0.985]],
  plan: [[2.34, 0.85], [2.28, 0.9], [2.1, 0.945], [1.6, 0.985], [0.9, 1], [-1.2, 1], [-1.9, 0.97], [-2.24, 0.925], [-2.34, 0.88]],
  cowl: 1.1, head: 0.3, backHead: -1.04, backFoot: -1.74, side: [[0.0, 1.02], [-1.0, -0.07], [-1.42, -1.08]],
  wheelZ: [1.42, -1.42], wheelR: 0.335, wheelW: 0.22, arch: 0.39, track: 0.795,
};
/** The very clean silver one. A man in it, looking straight ahead. */
export function silverSaloon(T: any, kit: StyleKit, o: { driver?: boolean } = {}): Vehicle {
  const a = bigArt("#c9ced3", "KM22 CRN");
  return makeCar(T, kit, SALOON, {
    paint: "#c3c9cf", shine: 0.5, trim: "#8d949b", seat: "#33353b", hub: "#dfe3e6", glass: ["#10161a", "#9fb4bf"], plate: "", heads: { x: 0.62, y: 0.68, w: 0.3, h: 0.1 }, tails: { x: 0.66, y: 0.86, w: 0.3, h: 0.12 },
    bumper: { y: 0.42, h: 0.1, out: 0.025 }, driver: o.driver === false ? null : "man", seatY: 0.46, wheelY: 0.82, seatZ: 0.05,
  }, { ...a, side: (g, X, Y, M) => {
    g.strokeStyle = "rgba(20,24,28,0.75)"; g.lineWidth = 1.4;
    for (const [p, q] of [[0.92, -0.02], [-0.05, -1.0]]) { g.beginPath(); g.moveTo(X(p), Y(0.92)); g.lineTo(X(p + 0.03), Y(0.45)); g.lineTo(X(p - 0.06), Y(0.31)); g.lineTo(X(q), Y(0.31)); g.lineTo(X(q), Y(0.95)); g.stroke(); }
    g.fillStyle = "#eef2f5"; for (const z of [0.14, -0.84]) g.fillRect(X(z) - 0.1 * M, Y(0.84), 0.2 * M, 3.4);
    g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.beginPath(); g.moveTo(X(2.1), Y(0.72)); g.lineTo(X(-2.2), Y(0.83)); g.stroke(); g.strokeStyle = "rgba(60,70,80,0.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(X(2.1), Y(0.69)); g.lineTo(X(-2.2), Y(0.8)); g.stroke();
  } });
}

const VAN: Spec = {
  zf: 2.42, zb: -2.46, h: 2.2, sill: 0.3, w: 0.98, tumble: 0.115, crown: 0.09,
  top: [[2.42, 0.94, 0], [2.34, 1.06, 0.08], [1.72, 1.3, 0.08], [1.06, 2.02, 0.16], [0.86, 2.13, 0.12], [0.4, 2.2, 0.3], [-2.3, 2.18, 0.1], [-2.42, 2.12, 0.05], [-2.46, 2.02, 0]],
  belt: [[2.42, 1.0], [1.72, 1.2], [0.4, 1.2], [-2.46, 1.2]],
  plan: [[2.42, 0.88], [2.36, 0.925], [2.16, 0.965], [1.7, 0.99], [1.2, 1], [-2.3, 1], [-2.42, 0.985], [-2.46, 0.965]],
  cowl: 1.72, head: 1.02, backHead: -2.48, backFoot: -2.5, side: [[0.62, 1.66]],
  wheelZ: [1.6, -1.42], wheelR: 0.345, wheelW: 0.2, arch: 0.42, track: 0.86,
};
/** Dad's van. Filthy at 1, washed at 0: `set("dirt", k)` washes it by degrees. */
export function dadsVan(T: any, kit: StyleKit, o: { dirty?: number; driver?: boolean; /** his window winds down */ winds?: boolean } = {}): Vehicle {
  return makeCar(T, kit, VAN, {
    paint: "#eceae3", trim: "#3a3c3f", seat: "#4a4c52", hub: "#9a9c9d", glass: ["#161d21", "#a9bcc4"], plate: "", heads: { x: 0.68, y: 0.86, w: 0.3, h: 0.2 }, tails: { x: 0.86, y: 1.0, w: 0.13, h: 0.46 },
    bumper: { y: 0.46, h: 0.24, out: 0.09 }, driver: o.driver ? "man" : null, wipers: true, winds: o.winds, solidBack: true, seatY: 0.86, wheelY: 1.12, seatZ: 0.78,
    extra(b, s, sh, W) {
      // the sliding door's rail, handles, the mirrors' long arms, a roof rack with a ladder, a tow ball, back windows, mud flaps
      for (const q of [1, -1]) { b.box(0.016, 0.034, 1.5, q * (sh.sideX(-1.4, 1.24) + 0.004), 1.24, -1.42, "#33363a", W); b.box(0.024, 0.036, 0.17, q * (sh.sideX(0.66, 1.08) + 0.01), 1.08, 0.7, "#1d1e20", W); b.box(0.024, 0.036, 0.17, q * (sh.sideX(0.4, 1.08) + 0.01), 1.08, 0.36, "#1d1e20", W); b.cbox(0.05, 0.26, 0.17, 0.02, q * (s.w + 0.2), 1.38, 1.56, "#1d1e20", W); b.rod([q * (s.w - 0.05), 1.26, 1.6], [q * (s.w + 0.18), 1.36, 1.56], 0.016, "#1d1e20", 5, W); for (const z of s.wheelZ) b.box(0.24, 0.3, 0.014, q * s.track, 0.3, z - s.arch - 0.03, "#1a1a1c", W); }
      for (const q of [0.42, -0.42]) { b.cbox(0.5, 0.46, 0.02, 0.02, q, 1.62, s.zb - 0.006, "#23292c", W); b.panel(0.42, 0.38, q, 1.62, s.zb - 0.0175, (_x, y) => (y > 0 ? "#93a4aa" : "#46535a"), { ...W, rot: [0, Math.PI, 0] }); }
      b.box(0.05, 0.16, 0.03, 0.06, 1.06, s.zb - 0.015, "#1d1e20", W);
      for (const z of [0.1, -0.9, -1.9]) { b.rod([-0.82, 2.27, z], [0.82, 2.27, z], 0.017, "#70757a", 6, W); for (const q of [-0.8, 0.8]) b.rod([q, 2.12, z], [q, 2.27, z], 0.014, "#70757a", 5, W); }
      for (const q of [0.12, 0.5]) b.rod([q, 2.32, 0.5], [q, 2.32, -2.4], 0.025, "#b9bcbd", 6, W); for (let i = 0; i < 9; i++) b.rod([0.12, 2.32, 0.35 - i * 0.32], [0.5, 2.32, 0.35 - i * 0.32], 0.014, "#b9bcbd", 5, W);
      b.box(1.5, 0.02, 0.13, 0, 1.285, 1.78, "#1e1f21", { ...W, rot: [0.32, 0, 0] });
      // the bulkhead behind the seats, and the junk along the dash
      b.box(1.72, 1.1, 0.03, 0, 1.45, 0.42, "#6d6a62", W); b.box(0.2, 0.05, 0.14, 0.3, 1.29, 1.55, "#c43c2f", W); b.box(0.26, 0.02, 0.18, -0.2, 1.275, 1.54, "#e9e6da", W); b.cyl(0.035, 0.03, 0.1, 0.56, 1.31, 1.52, "#e8e2d2", 8, W);
    },
  }, {
    side(g, X, Y, M) {
      g.strokeStyle = ink; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(X(1.62), Y(1.2)); g.lineTo(X(1.64), Y(0.86)); g.lineTo(X(1.16), Y(0.36)); g.lineTo(X(0.56), Y(0.34)); g.lineTo(X(0.55), Y(2.02)); g.stroke();
      g.strokeRect(X(-0.7), Y(2.0), 1.18 * M, 1.64 * M); g.lineWidth = 1.2; g.strokeStyle = "rgba(30,28,26,0.4)"; g.strokeRect(X(-2.3), Y(1.94), 1.48 * M, 0.62 * M); g.strokeRect(X(-0.6), Y(1.9), 0.98 * M, 0.56 * M);
      // where a firm's name was, once
      g.fillStyle = "rgba(120,130,138,0.2)"; for (let i = 0; i < 9; i++) g.fillRect(X(-2.1) + i * 0.14 * M, Y(1.76), 0.1 * M, 0.2 * M);
      rust(g, X(-1.42) + 0.44 * M, Y(0.4), 12, 31); rust(g, X(0.5), Y(0.33), 13, 33); rust(g, X(-2.3), Y(0.42), 10, 35);
    },
    back(g, X, Y, M) { g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), Y(2.1)); g.lineTo(X(0), Y(0.5)); g.stroke(); g.strokeRect(X(-0.88), Y(2.08), 1.76 * M, 1.56 * M); plate(g, X(-0.42), Y(0.72), 0.5 * M, "#e8c53a", "KM09 GRK"); },
    front(g, X, Y, M) { g.fillStyle = "#1a1b1d"; g.fillRect(X(-0.5), Y(0.96), 1.0 * M, 0.19 * M); g.fillStyle = "#44474a"; for (let i = 0; i < 4; i++) g.fillRect(X(-0.5), Y(0.93 - i * 0.045), 1.0 * M, 1.8); plate(g, X(0), Y(0.5), 0.52 * M, "#ece9df", "KM09 GRK"); },
  }, { dirty: o.dirty ?? 1, muck: {
    top: "rgba(120,104,82,0.62)",
    side(g, X, Y, M) {
      muck(g, 0, 0, 512, 192, 1.1, 15, [X(1.6), X(-1.42)], 0.85);
      // four fingers' swipe by the handle: the paint shows through
      g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(0,0,0,${0.62 - i * 0.09})`; g.lineWidth = 1.7 - i * 0.15; g.beginPath(); g.moveTo(X(0.43 - i * 0.012), Y(1.04 - i * 0.03)); g.quadraticCurveTo(X(0.36 - i * 0.01), Y(0.95 - i * 0.032), X(0.2 + i * 0.012), Y(0.9 - i * 0.03)); g.stroke(); } g.globalCompositeOperation = "source-over";
    },
    back(g, X, Y, M) {
      muck(g, 0, 192, 256, 256, 1.1, 19, [], 0.9);
      // written in it with a finger, as on every white van in the country
      g.globalCompositeOperation = "destination-out"; g.font = `700 ${Math.round(0.155 * M)}px "Comic Sans MS", "Segoe Print", cursive`; g.textAlign = "center"; g.fillStyle = "rgba(0,0,0,0.95)";
      ["ALSO", "AVAILABLE", "IN WHITE"].forEach((w, i) => { g.save(); g.translate(X(0.43), Y(1.24 - i * 0.18)); g.rotate(-0.05); g.fillText(w, 0, 0, 0.8 * M); g.restore(); }); g.globalCompositeOperation = "source-over";
    },
    front(g) { muck(g, 256, 192, 256, 256, 1.05, 23, [], 0.95); },
  } });
}

/**
 * A car that is only parked: the same shapes, no inside, painted straight into a place's own bag (no draws of its own,
 * about 1,300 triangles). `frost`: how white with it.
 */
export function parkedCar(T: any, b: Bag, put: Put, kind: "hatch" | "saloon" | "big" | "van", paint: string, o: { frost?: number; lit?: number } = {}) {
  const s = { hatch: HATCH, saloon: SALOON, big: BIG, van: VAN }[kind], sh = shell(T, s, { solidBack: kind === "van", coarse: true }), fr = o.frost ?? 0, ice = (c: string, k: number) => (fr ? mixHex(c, "#dfe9f2", fr * k) : c), belt = table(s.belt);
  b.in(put, () => {
    b.add(sh.body, (_x, y, z, nx, ny, nz) => { const seam = Math.abs(nx) > 0.5 && y < belt(z) - 0.03 && y > s.sill + 0.05 && s.side.some(([p, q]) => Math.abs(z - (p + q) / 2) < 0.02); return seam ? tone(paint, -0.5) : ice(tone(mixHex(paint, "#2a2622", Math.max(0, 0.3 - y * 0.36)), Math.max(0, ny) * 0.16 - Math.max(0, -ny) * 0.4 + (Math.abs(nz) > 0.6 ? -0.06 : 0)), 0.15 + Math.max(0, ny) * 0.75); });
    for (const g of [sh.glass, sh.pane]) b.add(g, (_x, y, _z, _nx, ny) => ice(mixHex("#171d21", "#7f929c", Math.pow(Math.max(0, Math.min(1, (y - belt(0)) / Math.max(0.1, s.h - belt(0)))), 1.5) * 0.75 + Math.max(0, ny) * 0.2), 0.8));
    b.box(s.w * 1.75, 0.2, s.zf - s.zb - 0.4, 0, s.sill + 0.02, (s.zf + s.zb) / 2, "#101012");
    for (const z of s.wheelZ) for (const q of [1, -1]) { b.cyl(s.wheelR, s.wheelR, s.wheelW, q * s.track, s.wheelR, z, "#191a1c", 12, { rot: [0, 0, Math.PI / 2] }); b.cyl(s.wheelR * 0.6, s.wheelR * 0.6, 0.02, q * (s.track + s.wheelW / 2), s.wheelR, z, "#8f9294", 9, { rot: [0, 0, Math.PI / 2] }); }
    for (const [z, f] of [[s.zf, 1], [s.zb, -1]]) { b.box(s.w * 1.86, 0.12, 0.1, 0, s.wheelR + 0.14, z, "#26282b"); b.box(0.5, 0.1, 0.012, 0, s.wheelR + 0.15, z + f * 0.056, f > 0 ? "#e2dfd4" : "#d8b83c"); for (const q of [1, -1]) b.box(0.27, 0.12, 0.05, q * s.w * 0.7, belt(z) - 0.09, z, f > 0 ? "#e4e2d6" : "#9c1f1c", { lit: f > 0 ? 0 : o.lit ?? 0 }); }
  });
}

// ═════════════════════════════════ the bus ═════════════════════════════════

/** A row of lit bus windows, painted: seats, poles, and the people on it. `door` near its front end. */
function deck(g: CanvasRenderingContext2D, w: number, h: number, seed: number, who: number, door: 0 | 1 | -1, day: boolean) {
  const r = rand(seed), l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, day ? "#aebabd" : "#fff3cf"); l.addColorStop(0.3, day ? "#8d9a9e" : "#f7d891"); l.addColorStop(1, day ? "#57646a" : "#c9954a"); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.fillStyle = day ? "#c9d2d2" : "#fffdf0"; g.fillRect(0, h * 0.06, w, h * 0.05);
  // the far side's windows, dark
  g.fillStyle = day ? "rgba(214,226,230,0.55)" : "rgba(58,44,40,0.5)"; for (let x = 6; x < w; x += 47) g.fillRect(x, h * 0.22, 39, h * 0.42);
  for (let x = 14; x < w; x += 23) { g.fillStyle = x % 2 ? "#8c2f2c" : "#7a2826"; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 1, h * 0.6); g.quadraticCurveTo(x + 8, h * 0.52, x + 15, h * 0.6); g.lineTo(x + 16, h); g.fill(); g.fillStyle = "#e0b04a"; g.fillRect(x + 1, h * 0.57, 14, 2); }
  g.strokeStyle = "#e8a92e"; g.lineWidth = 1.8; for (let x = 36; x < w; x += 69) { g.beginPath(); g.moveTo(x, h * 0.1); g.lineTo(x, h); g.stroke(); }
  for (let i = 0; i < who; i++) {
    const x = 26 + ((i + r() * 0.7) / who) * (w - 60), y = h * (0.42 + r() * 0.05), c = ["#26303c", "#4a3a34", "#3d4a3a", "#5a2f33", "#2c2c33"][Math.floor(r() * 5)], sk = ["#c99272", "#a56f52", "#d8a88a", "#6d4a38"][Math.floor(r() * 4)];
    g.fillStyle = c; g.beginPath(); g.moveTo(x - 11, h); g.quadraticCurveTo(x - 11, y + 10, x, y + 8); g.quadraticCurveTo(x + 11, y + 10, x + 11, h); g.fill(); g.fillStyle = sk; g.beginPath(); g.ellipse(x, y, 5.4, 6.8, 0, 0, 7); g.fill(); g.fillStyle = r() > 0.4 ? "#2a211c" : "#c9c4ba"; g.beginPath(); g.ellipse(x, y - 3.4, 6, 4.6, 0, 0, 7); g.fill();
  }
  // pillars, and the doors
  g.fillStyle = "#15181a"; for (let x = 0; x < w; x += 58) g.fillRect(x - 2, 0, 5, h); g.fillRect(0, 0, w, 2.5); g.fillRect(0, h - 3, w, 3);
  if (door) { const x = door > 0 ? w - 54 : 8; g.fillStyle = "#15181a"; g.fillRect(x - 3, 0, 48, h); g.fillStyle = day ? "#9fb0b4" : "#ffe9b4"; g.fillRect(x + 1, 3, 18, h - 5); g.fillRect(x + 23, 3, 18, h - 5); g.strokeStyle = "#e8a92e"; g.lineWidth = 2; for (const q of [x + 6, x + 36]) { g.beginPath(); g.moveTo(q, h * 0.3); g.lineTo(q, h * 0.85); g.stroke(); } }
}
/** The club's badge: a shield, a rook on a bar (the same bird as on the team sheet: storyProps.ts). */
export function clubBadge(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: string, d: string) {
  g.save(); g.translate(x, y); g.scale(r / 34, r / 34);
  g.beginPath(); g.moveTo(-28, -32); g.lineTo(28, -32); g.lineTo(28, 2); g.quadraticCurveTo(26, 24, 0, 36); g.quadraticCurveTo(-26, 24, -28, 2); g.closePath(); g.fillStyle = a; g.fill(); g.lineWidth = 5; g.strokeStyle = d; g.stroke();
  g.fillStyle = d; g.beginPath(); g.moveTo(-15, 10); g.quadraticCurveTo(-13, -10, 4, -12); g.quadraticCurveTo(8, -20, 15, -14); g.lineTo(21, -11); g.lineTo(14, -8); g.quadraticCurveTo(14, 8, -4, 10); g.lineTo(-20, 17); g.closePath(); g.fill(); g.fillRect(-16, 16, 32, 5); g.restore();
}

/**
 * The bus: a double-decker in green and cream, its windows lit, people on it, and the club's advert all over its back.
 * Two draws. It faces +z with its doors on its left (+x). `number`, `to`: what the blind says.
 */
export function theBus(T: any, kit: StyleKit, o: { number?: string; to?: string; day?: boolean } = {}): Vehicle {
  const own: any[] = [], lit = litBank(), group = new T.Group(), b = new Bag(T), pic = new Bag(T), day = o.day ?? false;
  const X = 1.24, F = 5.1, B = -5.3, H = 4.3, green = "#23564a", cream = "#e6dcc0", W = { uv: (): [number, number] => [0, 0] };
  // the shell: the same rounded box all the way up, closing over the top
  const ring = (y: number, x: number, f: number, k: number, c = 0.24): P3[] => { const p: P3[] = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI], [1, -1, Math.PI * 1.5]]) for (let i = 0; i <= 3; i++) { const a = a0 + (i / 3) * (Math.PI / 2); p.push([sx * (x - c) + Math.cos(a) * c, y, (sz > 0 ? f - c : k + c) + Math.sin(a) * c]); } return p.reverse(); };
  const at: [number, number, number, number, number?][] = [[0.3, X - 0.03, F - 0.02, B + 0.02], [0.44, X, F, B], [1.02, X, F, B], [1.021, X, F, B], [2.06, X, F, B], [2.061, X, F, B], [2.5, X, F, B], [2.501, X, F, B], [3.46, X - 0.02, F - 0.07, B + 0.02], [3.461, X - 0.02, F - 0.07, B + 0.02], [3.72, X - 0.05, F - 0.12, B + 0.04], [4.0, X - 0.14, F - 0.24, B + 0.12, 0.3], [4.18, X - 0.34, F - 0.46, B + 0.32, 0.34], [H, X - 0.72, F - 0.95, B + 0.8, 0.3]];
  b.add(loftGeo(T, at.map(([y, x, f, k, c]) => ring(y, x, f, k, c))), (_x, y, _z, _nx, ny) => (y < 1.0205 ? tone(green, y < 0.5 ? -0.25 : 0) : y < 2.0605 ? "#1b2022" : y < 2.5005 ? cream : y < 3.4605 ? "#1b2022" : tone(cream, ny > 0.6 ? -0.06 : 0)), {}, W);
  b.quad([-X + 0.95, H - 0.004, F - 1.2], [X - 0.95, H - 0.004, F - 1.2], [X - 0.95, H - 0.004, B + 1], [-X + 0.95, H - 0.004, B + 1], cream, W);
  b.box(2.3, 0.3, 9.6, 0, 0.32, -0.1, "#101213", W); b.box(2.5, 0.05, 10.42, 0, 1.03, -0.1, "#c9a94a", W);
  for (const z of [3.15, -2.95]) for (const q of [1, -1]) { b.cyl(0.66, 0.66, 0.05, q * (X - 0.01), 0.52, z, "#0c0d0e", 18, { ...W, rot: [0, 0, Math.PI / 2] }); wheel(T, b, q * (X - 0.13), 0.49, z, 0.49, 0.3, "#8f9596", q, W); }
  // lamps front and back, mirrors, number plates
  const heads: P3[] = [], tails: P3[] = [];
  for (const q of [1, -1]) { b.cbox(0.3, 0.2, 0.05, 0.02, q * 0.86, 0.72, F + 0.005, "#f4efdf", { ...W, lit: G.head }); b.cbox(0.12, 0.12, 0.05, 0.02, q * 1.08, 0.72, F - 0.015, "#d07a26", W); heads.push([q * 0.86, 0.72, F + 0.06]); b.cbox(0.13, 0.42, 0.05, 0.02, q * 1.05, 1.32, B - 0.005, "#c0211c", { ...W, lit: G.tail }); b.cbox(0.13, 0.15, 0.05, 0.02, q * 1.05, 0.98, B - 0.005, "#d07a26", W); tails.push([q * 1.05, 1.32, B - 0.06]); b.rod([q * (X - 0.05), 2.2, F - 0.12], [q * (X + 0.2), 2.02, F + 0.16], 0.02, "#17191a", 5, W); b.cbox(0.07, 0.36, 0.2, 0.02, q * (X + 0.2), 1.86, F + 0.16, "#17191a", W); }
  b.box(2.36, 0.24, 0.07, 0, 0.44, F + 0.0, "#1a2f2a", W); b.box(2.36, 0.26, 0.07, 0, 0.44, B - 0.0, "#17191a", W); for (let i = 0; i < 5; i++) b.box(1.3, 0.03, 0.03, 0, 0.62 + i * 0.075, B - 0.004, "#0f1112", W);
  // the pictures: both decks both sides, front and back
  const [c, g] = cv(512, 512); g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 512);
  const cell = (x: number, y: number, w: number, h: number, fn: (w: number, h: number) => void): [number, number, number, number] => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); return [(x + 0.5) / 512, 1 - (y + h - 0.5) / 512, (x + w - 0.5) / 512, 1 - (y + 0.5) / 512]; };
  const up = cell(0, 0, 512, 48, (w, h) => deck(g, w, h, 4, 5, 0, day)), lowL = cell(0, 50, 512, 52, (w, h) => deck(g, w, h, 9, 6, 1, day)), lowR = cell(0, 104, 512, 52, (w, h) => deck(g, w, h, 14, 7, 0, day));
  const side = cell(0, 158, 512, 24, (w, h) => { g.fillStyle = cream; g.fillRect(0, 0, w, h); g.fillStyle = "#23564a"; g.font = "700 15px Georgia, 'Times New Roman', serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("KINGSMOOR CORPORATION BUSES", w * 0.44, h / 2 + 1); g.fillStyle = "#12110d"; g.fillRect(w - 92, 2, 60, h - 4); g.fillStyle = "#ffab2a"; g.font = "700 13px Arial, sans-serif"; g.fillText(`${o.number ?? "9"}  ${o.to ?? "MILL LANE"}`, w - 62, h / 2 + 1, 56); });
  const wind = cell(0, 184, 170, 84, (w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, day ? "#b9c6c9" : "#6d5a3c"); l.addColorStop(1, day ? "#4c585d" : "#2a241e"); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = day ? "rgba(230,240,244,0.5)" : "rgba(255,226,160,0.5)"; g.fillRect(10, 6, w - 20, 5); g.fillStyle = "#1c2026"; g.beginPath(); g.moveTo(18, h); g.quadraticCurveTo(20, 46, 38, 44); g.quadraticCurveTo(56, 46, 60, h); g.fill(); g.fillStyle = "#b98465"; g.beginPath(); g.ellipse(39, 35, 7.5, 9.5, 0, 0, 7); g.fill(); g.fillStyle = "#3a3a3e"; g.beginPath(); g.ellipse(39, 28, 8.4, 5, 0, 0, 7); g.fill(); g.strokeStyle = "#0d0e10"; g.lineWidth = 3; g.beginPath(); g.ellipse(46, 74, 18, 7, 0, 0, 7); g.stroke(); g.fillStyle = "#15181a"; g.fillRect(w / 2 - 2, 0, 4, h); g.fillRect(0, h - 5, w, 5); });
  const upF = cell(172, 184, 170, 70, (w, h) => { deck(g, w, h, 21, 2, 0, day); g.fillStyle = "#15181a"; g.fillRect(w / 2 - 2, 0, 5, h); });
  const blind = cell(172, 256, 170, 40, (w, h) => { g.fillStyle = "#0e0d0b"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffab2a"; g.textBaseline = "middle"; g.font = "900 32px Arial, sans-serif"; g.textAlign = "left"; g.fillText(o.number ?? "9", 7, h / 2 + 2); g.font = "700 21px Arial, sans-serif"; g.textAlign = "right"; g.fillText(o.to ?? "MILL LANE", w - 7, h / 2 + 2, 112); });
  const back = cell(0, 300, 200, 210, (w, h) => {
    g.fillStyle = "#f0a11f"; g.fillRect(0, 0, w, h); g.fillStyle = "#17181b"; g.fillRect(0, h - 52, w, 52); clubBadge(g, w / 2, 58, 44, "#f0a11f", "#17181b"); g.textAlign = "center"; g.fillStyle = "#17181b"; g.font = "900 25px 'Arial Black', Arial, sans-serif"; g.fillText("KINGSMOOR", w / 2, 132, w - 16); g.fillText("CITY", w / 2, 153, w - 16); g.fillStyle = "#f7efdd"; g.font = "900 21px 'Arial Black', Arial, sans-serif"; g.fillText("IT'S ONLY RAIN.", w / 2, h - 27, w - 20); g.font = "700 11px Arial, sans-serif"; g.fillText("SATURDAY, 3 O'CLOCK", w / 2, h - 11);
  });
  const backUp = cell(202, 300, 170, 60, (w, h) => { deck(g, w, h, 33, 2, 0, day); g.fillStyle = "#15181a"; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); });
  const plateC = cell(202, 362, 100, 24, (w, h) => plate(g, w / 2, h / 2, w - 6, "#e8c53a", "KM56 BUS"));
  const I = { lit: G.inside }, e = 0.012;
  for (const q of [1, -1]) {
    const run = (y0: number, y1: number, x0: number, x1: number, u: [number, number, number, number], lo: PieceOpts) => { const zA = q > 0 ? F - 0.24 : B + 0.24, zB = q > 0 ? B + 0.24 : F - 0.24; pic.quad([q * (x0 + e), y0, zA], [q * (x0 + e), y0, zB], [q * (x1 + e), y1, zB], [q * (x1 + e), y1, zA], "#ffffff", { ...lo, cell: u } as any); };
    // from outside, the left side's front is on the left of the picture; the painted front is on the right: turn it round
    const turn = (u: [number, number, number, number]): [number, number, number, number] => (q > 0 ? [u[2], u[1], u[0], u[3]] : u);
    run(1.05, 2.04, X, X, turn(q > 0 ? lowL : lowR), I); run(2.53, 3.44, X, X - 0.02, turn(up), I); run(2.075, 2.48, X, X, side, { lit: G.brake });
  }
  const face = (f: number, z: number, w: number, y0: number, y1: number, u: [number, number, number, number], lo: PieceOpts, lean = 0) => pic.quad([-f * w, y0, z], [f * w, y0, z], [f * w, y1, z - f * lean], [-f * w, y1, z - f * lean], "#ffffff", { ...lo, cell: u } as any);
  face(1, F + e, 1.02, 1.0, 2.05, wind, I); face(1, F + e, 1.02, 2.08, 2.47, blind, { lit: G.head }); face(1, F + e, 1.02, 2.53, 3.44, upF, I, 0.07);
  face(-1, B - e, 0.95, 0.98, 2.56, back, { lit: G.brake }); face(-1, B - e, 0.98, 2.6, 3.42, backUp, I, 0.02); face(-1, B - 0.04, 0.27, 0.38, 0.51, plateC, {});
  const map = tex(T, c, { aniso: 8 }), pm = paintMat(kit, lit), im = paintMat(kit, lit, { map }), body = b.mesh(pm, { name: "bus", pass: true }), pics = pic.mesh(im, { name: "bus-windows", pass: true, cast: false });
  own.push(map, pm, im, body.geometry, pics.geometry); group.add(body, pics);
  const v: Partial<Record<VehicleSwitch, number>> = { lamps: 1, tail: 1, brake: 0, inside: 1 };
  const apply = () => { lit.value[G.head] = 1.0 * v.lamps!; lit.value[G.tail] = 0.8 * v.tail! + 1.3 * v.brake!; lit.value[G.inside] = (day ? 0.12 : 0.95) * v.inside!; lit.value[G.brake] = day ? 0.1 : 0.42; };
  apply();
  return { group, heads, tails, size: [X * 2, H, F - B], set(k, x) { v[k] = x; apply(); }, get: (k) => v[k] ?? 0, update() {}, dispose() { for (const x of own) x.dispose(); } };
}
