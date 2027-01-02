/**
 * WHERE YOU PLAY. A match goes through four places; each has its own ground shape, things in the way and weather.
 * The numbers live in places.json so the rules here and the picture maker (tools/survivors/places.py) can never disagree.
 * x runs across, y up the screen, metres.
 */
import raw from "./places.json";
export type PlaceId = "park" | "square" | "beach" | "roof" | "snow" | "stadium";
export const PLACE_IDS: PlaceId[] = ["park", "square", "beach", "roof", "snow", "stadium"];
/** which places each step of a match can be */
export const ROUTE: PlaceId[][] = [["park"], ["square", "beach"], ["roof", "snow"], ["stadium"]];
export type Underfoot = "mud" | "sea" | "ice";
/** round when `d` is 0: then `w` is the radius. Otherwise half sizes, turned by `a`. `h`: how high a ball must be to go over */
export interface Block { what: string; x: number; y: number; w: number; d: number; a: number; h: number; c: number; s: number }
export interface Place { id: PlaceId; name: string; /** the corners of its picture, and where its light comes from */ win: number[]; sun: number[]; /** people can walk in over the edge anywhere */ open: boolean; start: [number, number]; edge: [number, number][]; tunnels: [number, number][]; goals: [number, number][]; doors: [number, number][]; spots: [number, number][]; blocks: Block[]; zones: { what: Underfoot; x: number; y: number; r: number }[] }
type Raw = { name: string; win: number[]; sun: number[]; open: boolean; start: number[]; edge: number[][]; tunnels: number[][]; goals: number[][]; doors: number[][]; spots: number[][]; blocks: (string | number)[][]; zones: (string | number)[][] };
const P = (l: number[][]) => l.map((q) => [q[0], q[1]] as [number, number]);
const read = (id: PlaceId): Place => { const q = (raw as unknown as Record<PlaceId, Raw>)[id]; return { id, name: q.name, win: q.win, sun: q.sun, open: q.open, start: [q.start[0], q.start[1]], edge: P(q.edge), tunnels: P(q.tunnels), goals: P(q.goals), doors: P(q.doors), spots: P(q.spots), blocks: q.blocks.map((b) => { const a = b[5] as number; return { what: b[0] as string, x: b[1] as number, y: b[2] as number, w: b[3] as number, d: b[4] as number, a, h: b[6] as number, c: Math.cos(a), s: Math.sin(a) }; }), zones: q.zones.map((z) => ({ what: z[0] as Underfoot, x: z[1] as number, y: z[2] as number, r: z[3] as number })) }; };
export const PLACES = Object.fromEntries(PLACE_IDS.map((id) => [id, read(id)])) as Record<PlaceId, Place>;

const CELL = 3, N = 50, OFF = (N * CELL) / 2;
interface Spot { x: number; y: number }
/** One place, ready to be asked thousands of times a second: am I in a tree, am I off the edge, what am I standing on. */
export class Land {
  private near: (Block[] | null)[] = new Array(N * N).fill(null); /** which way out of the last block: unit, and how deep */ nx = 0; ny = 0; deep = 0;
  constructor(readonly at: Place) { for (const b of at.blocks) { const r = (b.d ? Math.hypot(b.w, b.d) : b.w) + 2.6; for (let i = this.ix(b.x - r); i <= this.ix(b.x + r); i++) for (let j = this.ix(b.y - r); j <= this.ix(b.y + r); j++) { const k = j * N + i; (this.near[k] ??= []).push(b); } } }
  private ix(v: number) { const i = Math.floor((v + OFF) / CELL); return i < 0 ? 0 : i >= N ? N - 1 : i; }
  /** the block a circle is in, if any */
  hits(x: number, y: number, r: number, z = 0): Block | null {
    const l = this.near[this.ix(y) * N + this.ix(x)]; if (!l) return null; for (const b of l) {
      if (z > b.h && b.h > 0 || (z > 0.5 && b.h === 0)) continue; const dx = x - b.x, dy = y - b.y; if (!b.d) { const R = b.w + r, q = dx * dx + dy * dy; if (q >= R * R) continue; const e = Math.sqrt(q) || 1e-6; this.nx = dx / e; this.ny = dy / e; this.deep = R - e; return b; }
      const u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c, ou = b.w + r - Math.abs(u), ov = b.d + r - Math.abs(v); if (ou <= 0 || ov <= 0) continue; if (ou < ov) { const s = u < 0 ? -1 : 1; this.nx = s * b.c; this.ny = s * b.s; this.deep = ou; } else { const s = v < 0 ? -1 : 1; this.nx = -s * b.s; this.ny = s * b.c; this.deep = ov; } return b;
    } return null;
  }
  /** put him back outside whatever he is in */
  out(o: Spot, r: number) { for (let i = 0; i < 3; i++) { if (!this.hits(o.x, o.y, r)) return; o.x += this.nx * this.deep; o.y += this.ny * this.deep; } }
  inside(x: number, y: number): boolean { let on = false; const e = this.at.edge; for (let i = 0, j = e.length - 1; i < e.length; j = i++) { const [ax, ay] = e[i], [bx, by] = e[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on; } return on; }
  /** keep him `r` inside the edge; true if he had to be moved */
  hold(o: Spot, r: number): boolean {
    let moved = false; const e = this.at.edge; for (let n = 0; n < 3; n++) { let best = 1e18, px = 0, py = 0; for (let i = 0, j = e.length - 1; i < e.length; j = i++) { const [ax, ay] = e[j], [bx, by] = e[i], ux = bx - ax, uy = by - ay, k = Math.max(0, Math.min(1, ((o.x - ax) * ux + (o.y - ay) * uy) / (ux * ux + uy * uy))), x = ax + ux * k, y = ay + uy * k, d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < best) { best = d; px = x; py = y; } } const d = Math.sqrt(best), inn = this.inside(o.x, o.y); if (inn && d >= r - 1e-4) return moved; moved = true; const s = inn ? 1 : -1; if (d < 1e-5) { const c = this.at.start; const q = Math.hypot(c[0] - o.x, c[1] - o.y) || 1; o.x += ((c[0] - o.x) / q) * r; o.y += ((c[1] - o.y) / q) * r; continue; } o.x = px + ((o.x - px) / d) * s * r; o.y = py + ((o.y - py) / d) * s * r; } return moved;
  }
  under(x: number, y: number): Underfoot | null { for (const z of this.at.zones) if ((x - z.x) ** 2 + (y - z.y) ** 2 < z.r * z.r) return z.what; return null; }
}
const lands = new Map<PlaceId, Land>();
export const landOf = (id: PlaceId) => { let l = lands.get(id); if (!l) lands.set(id, (l = new Land(PLACES[id]))); return l; };
