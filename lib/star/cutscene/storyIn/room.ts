/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE KIT THE STORY'S INSIDE PLACES ARE MADE WITH (story mode "Half Each", 25 Dec 2026).
 *
 * The bar is the Rec picture (RUL-3D-012): something near, something in the middle, something far, a floor that is
 * never plain, weather outside, light from a lamp or a window you can see. So:
 *   the shell    walls (seen from inside only: a camera may stand outside and look in), floor and ceiling are not lit
 *                live. Their light is worked out ONCE when the place is built, point by point: every lamp and window,
 *                soft shadows of the big things (`block`), dark where surfaces meet. Smooth, and free for a phone.
 *   the things   everything still, merged into a few meshes by material, lit by the same lamps as the people.
 *   the marks    wear, crumbs, wet footprints: one see-through picture over the whole floor.
 *   the acts     the few things that move when the story says so (a tap, a glovebox, the wipers, a window).
 *
 * An act is a number (0 off, 1 on). It is set in three ways, all from the scene's own clock, so a film of the scene is
 * the same every time: the script's options (`{ tap: true }`), cues in the options (`{ cues: "window:0@0 window:1@6.5" }`,
 * seconds), or by the game while it plays: `storySetAct("wipers", 1)`.
 */
import type { StyleKit } from "../../style3d/kit";
import type { BuiltSet, SetOpts } from "../locations3d";
import type { MoodId } from "../types";
import { MOODS } from "../presets/moods";
import { TALK_LIGHT, whiter } from "../presets/talkLight";
import { hashStr, rng } from "../math";
import { Parts, canvas, loft, paintMat, surface, tone, type P3, type Paint } from "../storyMesh";

export { canvas, loft, mix, surface, tone, type P3, type Paint } from "../storyMesh";
export { Parts };

// ═════════════════════════════ acts ═════════════════════════════

interface Act { from: number; to: number; at: number }
const LIVE = new Set<Acts>();

export class Acts {
  private now = 0;
  private cues: Record<string, { v: number; at: number }[]> = {};
  private live: Record<string, Act> = {};
  constructor(readonly place: string, options: SetOpts["options"], private base: Record<string, number>, private ease: Record<string, number> = {}) {
    for (const k of Object.keys(base)) { const v = options?.[k]; if (v !== undefined) this.base[k] = typeof v === "string" ? Number(v) || 0 : Number(v); }
    for (const w of String(options?.cues ?? "").split(/\s+/)) { const m = /^([\w-]+):(-?[\d.]+)@([\d.]+)$/.exec(w); if (m && m[1] in base) (this.cues[m[1]] ??= []).push({ v: Number(m[2]), at: Number(m[3]) }); }
    for (const k of Object.keys(this.cues)) this.cues[k].sort((a, b) => a.at - b.at);
    LIVE.add(this);
  }
  has(name: string) { return name in this.base; }
  all() { return Object.fromEntries(Object.keys(this.base).map((k) => [k, this.get(k)])); }
  /** From now on. */
  set(name: string, v: number) { this.live[name] = { from: this.get(name), to: v, at: this.now }; }
  tick(t: number) { this.now = t; }
  /** Where it is at this moment, eased. */
  get(name: string): number {
    const t = this.now, dur = this.ease[name] ?? 0.4, k = (at: number) => { const x = Math.min(1, Math.max(0, (t - at) / dur)); return x * x * (3 - 2 * x); };
    const L = this.live[name];
    if (L && t >= L.at) return L.from + (L.to - L.from) * k(L.at);
    let v = this.base[name] ?? 0;
    for (const c of this.cues[name] ?? []) { if (t < c.at) break; v += (c.v - v) * k(c.at); }
    return v;
  }
  dispose() { LIVE.delete(this); }
}

/** What acts a place that is up has, and where they stand (test pages). */
export const storyActs = (): Record<string, Record<string, number>> => Object.fromEntries(Array.from(LIVE).map((a) => [a.place, a.all()]));
/** Something in the place moves: "tap", "glovebox", "wipers", "window", "telly" … (each place's list is in storySetsIn.ts). True if a place that is up knows it. */
export function storySetAct(name: string, value: number | boolean = 1, place?: string): boolean {
  let hit = false;
  for (const a of Array.from(LIVE)) if (a.has(name) && (!place || a.place === place)) { a.set(name, Number(value)); hit = true; }
  return hit;
}

// ═════════════════════════════ pictures ═════════════════════════════

export const SANS = "'Arial Black', 'Helvetica Neue', Arial, system-ui, sans-serif";
export const SERIF = "Georgia, 'Times New Roman', serif";
export type Ctx = CanvasRenderingContext2D;
/** A canvas, painted. */
export const paint = (w: number, h: number, f: (g: Ctx, w: number, h: number) => void) => { const c = canvas(w, h); f(c.getContext("2d")!, w, h); return c; };
export const rect = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const disc = (g: Ctx, c: string, x: number, y: number, r: number, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
/** Wood grain along x, over whatever is there. */
export function grain(g: Ctx, w: number, h: number, seed = 1, k = 1) {
  const R = rng(seed);
  for (let i = 0; i < h / 2.2; i++) { const y = R.next() * h, dark = R.next() < 0.6; g.strokeStyle = dark ? `rgba(30,14,4,${0.05 + 0.12 * R.next() * k})` : `rgba(255,232,200,${0.04 + 0.08 * R.next() * k})`; g.lineWidth = 0.6 + R.next() * 1.6; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += w / 8) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 1.6); g.stroke(); }
}
/** Small marks all over: wear, dust, stone. */
export function specks(g: Ctx, w: number, h: number, n: number, cols: string[], size = 2, seed = 5) { const R = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const s = size * (0.4 + R.next()); g.fillRect(R.next() * w, R.next() * h, s, s * (0.6 + R.next() * 0.8)); } }

// ═════════════════════════════ the room ═════════════════════════════

type Hole = [number, number, number, number];
export interface Shell {
  x0: number; x1: number; z0: number; z1: number; h: number;
  /** How far floor, ceiling and side walls run on past the open side (z1), so a camera standing back sees no edge. */
  ext?: number;
  /** One colour, or one each: back (z0), front (z1), left (x0), right (x1). */
  wall: string | { b: string; f?: string; l: string; r: string };
  /** The walls' own picture (wallpaper, boards), times to the metre across and up; painted over the colour. */
  paper?: { map: any; k: [number, number] };
  ceil: string;
  /** Holes cut in a wall: along it (x for back and front, z for the sides) from, to, up from, up to. */
  holes?: { b?: Hole[]; f?: Hole[]; l?: Hole[]; r?: Hole[] };
  /** Below this height the walls are this colour (a dado), with a rail on it. */
  dado?: { h: number; colour: string; rail?: string };
  skirt?: string;
  /** The floor: its repeating picture, times to the metre, a colour over it. */
  floor: { map?: any; k?: number; colour?: string };
  /** How dark people's shadows fall on the floor (0.34). */
  shadow?: number;
}
/** A light the shell knows: a lamp (a ball of light), or a window (light from a flat hole, `n` the way it shines). */
interface Lit { at: P3; c: P3; k: number; soft: number; reach: number; n?: P3; w?: number; h?: number; /** how much of it goes up past its own shade (1: a bare bulb) */ up: number }
interface Block { a: P3; b: P3 }

export class Room {
  readonly G: any;
  readonly acts: Acts;
  readonly R = rng(77);
  private disp: any[] = [];
  private ups: ((t: number, dt: number) => void)[] = [];
  private shade: { x: number; z: number; w: number; d: number; k: number; y: number }[] = [];
  private ready: Promise<any>[] = [];
  readonly opt: Record<string, string | number | boolean>;
  /** The director hands a set its mood's lamps: that is how a place knows its mood. */
  readonly mood: MoodId;
  readonly low: boolean;

  constructor(readonly T: any, readonly kit: StyleKit, readonly id: string, readonly o: SetOpts, acts: Record<string, number> = {}, ease: Record<string, number> = {}) {
    this.G = new T.Group(); this.low = kit.tier === "low";
    // (a talk hands them over with their colour nearer white: presets/talkLight.ts)
    this.mood = (Object.values(MOODS).find((m) => m.lamps === o.lamps) ?? Object.values(MOODS).find((m) => m.lamps.intensity === o.lamps.intensity && whiter(m.lamps.color, TALK_LIGHT.white.lamps) === o.lamps.color))?.id ?? "interior-warm";
    this.opt = o.options ?? {};
    this.acts = new Acts(id, o.options, { ...acts }, ease);
  }

  parts(uv = false) { return new Parts(this.T, uv); }
  /** Something to let go of when the place goes. */
  own<X>(x: X): X { this.disp.push(x); return x; }
  on(f: (t: number, dt: number) => void) { this.ups.push(f); }
  wait(p: Promise<any>) { this.ready.push(p); }
  group(at: P3 = [0, 0, 0], parent: any = this.G) { const g = new this.T.Group(); g.position.set(...at); parent.add(g); return g; }

  tex(c: HTMLCanvasElement, rep?: [number, number]) {
    const t = new this.T.CanvasTexture(c); t.colorSpace = this.T.SRGBColorSpace; t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = this.T.RepeatWrapping; t.repeat.set(...rep); }
    return this.own(t);
  }
  /** Coloured pieces as one mesh. */
  solid(p: Parts, o: { rough?: number; metal?: number; side?: any; map?: any; transparent?: boolean; opacity?: number; cast?: boolean; receive?: boolean; pass?: boolean; name?: string; parent?: any } = {}) {
    const { cast, receive, pass, name, parent, ...m } = o;
    const me = p.mesh(this.own(paintMat(this.kit, m)), { cast, receive, pass, name }); this.own(me.geometry); (parent ?? this.G).add(me); return me;
  }
  /** Pieces that give off their own light, or are only a picture of what is outside: never shaded. */
  flat(p: Parts, o: { map?: any; transparent?: boolean; opacity?: number; side?: any; pass?: boolean; parent?: any; add?: boolean; order?: number; name?: string } = {}) {
    const T = this.T, m = this.own(new T.MeshBasicMaterial({ vertexColors: true, map: o.map ?? null, transparent: !!o.transparent, opacity: o.opacity ?? 1, side: o.side ?? T.FrontSide, depthWrite: !o.transparent, fog: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }));
    const me = p.mesh(m, { cast: false, receive: false, pass: o.pass, name: o.name }); if (o.order !== undefined) me.renderOrder = o.order;
    this.own(me.geometry); (o.parent ?? this.G).add(me); return me;
  }
  /** A panel w × h with its picture coordinates in metres × `k` (for a repeating picture). */
  sheetGeo(w: number, h: number, k = 1, ox = 0, oy = 0) { const g = new this.T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w + ox) * k, (uv.getY(i) * h + oy) * k); return g; }
  /** A panel showing one part of a picture sheet: the part as [x, y, w, h] in pixels of a W × H sheet. */
  cut(w: number, h: number, part: [number, number, number, number], W: number, H: number) { const g = new this.T.PlaneGeometry(w, h), uv = g.attributes.uv, [x, y, pw, ph] = part; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * pw) / W, 1 - (y + (1 - uv.getY(i)) * ph) / H); return g; }

  /** Only the people's and the things' lamp. */
  lamp(k: number, range: number, decay: number, at: P3, colour = this.o.lamps.color) { const l = new this.T.PointLight(colour, k * this.o.lamps.intensity, range, decay); l.position.set(...at); this.G.add(l); return l; }
  /** Only the shell's: `k` how bright at 1 m, `reach` where it has halved again, `up` what goes up past its shade. */
  glow(at: P3, colour: string, k: number, o: { reach?: number; soft?: number; up?: number } = {}) { this.lits.push({ at, c: this.rgb(colour), k, soft: o.soft ?? 0.1, reach: o.reach ?? 1.5, up: o.up ?? 1 }); }
  /** Light through a window or a door: the middle of the hole, its size, the way it shines. */
  pane(at: P3, w: number, h: number, n: P3, colour: string, k: number, reach = 2) { this.lits.push({ at, c: this.rgb(colour), k, soft: 0, reach, n, w, h, up: 1 }); }
  /** What is left where no lamp gets to: from above, from below. */
  dim(sky: string, ground: string, k: number) { this.amb = { s: this.rgb(sky).map((v) => v * k) as P3, g: this.rgb(ground).map((v) => v * k) as P3 }; }
  /** The people's and the things' own fill. */
  sky(top: string, ground: string, k: number) { this.G.add(new this.T.HemisphereLight(top, ground, k)); }
  /** Something big that stands in the light's way (a box: middle, size, from the floor up unless `y`). */
  block(x: number, z: number, w: number, d: number, h: number, y = 0) { this.blocks.push({ a: [x - w / 2, y, z - d / 2], b: [x + w / 2, y + h, z + d / 2] }); }
  private lits: Lit[] = []; private blocks: Block[] = []; private amb: { s: P3; g: P3 } = { s: [0.3, 0.3, 0.3], g: [0.2, 0.2, 0.2] }; private spec: Shell | null = null;
  private rgb(c: string): P3 { const q = new this.T.Color(c); return [q.r, q.g, q.b]; }

  /** A soft dark patch under something small w × d (on a table: `y`); the shell sees big things by itself (`block`). */
  under(x: number, z: number, w: number, d: number, k = 1, y = 0.006) { this.shade.push({ x, z, w, d, k, y }); }

  /** How light a point of the shell is: every lamp and window it can see, and how shut in it is. */
  private lightAt(p: P3, n: P3): P3 {
    const S = this.spec!, out: P3 = [0, 0, 0], up = n[1] * 0.5 + 0.5;
    // shut in: near where the room's own surfaces meet, and near the big things
    const near = (d: number, r: number, k: number) => (d >= r ? 1 : 1 - k * Math.pow(1 - Math.max(0, d) / r, 2));
    let ao = 1; if (Math.abs(n[1]) < 0.5) ao *= near(p[1], 0.5, 0.42) * near(S.h - p[1], 0.55, 0.3); if (Math.abs(n[0]) < 0.5) ao *= near(p[0] - S.x0, 0.6, 0.34) * near(S.x1 - p[0], 0.6, 0.34); if (Math.abs(n[2]) < 0.5) ao *= near(p[2] - S.z0, 0.6, 0.34);
    for (const b of this.blocks) { let q = 0; for (let i = 0; i < 3; i++) { const e = Math.max(b.a[i] - p[i], 0, p[i] - b.b[i]); q += e * e; } ao *= near(Math.sqrt(q), 0.34, 0.5); }
    for (let i = 0; i < 3; i++) out[i] = (this.amb.g[i] + (this.amb.s[i] - this.amb.g[i]) * up) * ao;
    const from: P3 = [p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02];
    for (const l of this.lits) {
      const m = l.n ? 9 : l.soft > 0.02 ? 6 : 1; let sum = 0;
      for (let j = 0; j < m; j++) {
        let q: P3;
        if (l.n) { const u = ((j % 3) - 1) * 0.33 * l.w!, v = (Math.floor(j / 3) - 1) * 0.33 * l.h!, flat = Math.abs(l.n[1]) > 0.5; q = Math.abs(l.n[0]) > 0.5 ? [l.at[0], l.at[1] + v, l.at[2] + u] : flat ? [l.at[0] + u, l.at[1], l.at[2] + v] : [l.at[0] + u, l.at[1] + v, l.at[2]]; }
        else { const a = j * 1.047; q = m === 1 ? l.at : [l.at[0] + Math.cos(a) * l.soft, l.at[1] + ((j % 3) - 1) * l.soft * 0.4, l.at[2] + Math.sin(a) * l.soft]; }
        const d: P3 = [q[0] - from[0], q[1] - from[1], q[2] - from[2]], L = Math.hypot(...d) || 1e-3, cos = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / L;
        if (cos <= -0.12) continue;
        let w = (cos + 0.12) / 1.12; if (l.n) w *= Math.max(0, -(d[0] * l.n[0] + d[1] * l.n[1] + d[2] * l.n[2]) / L);
        if (l.up < 1) { const e = -d[1] / L; w *= e < -0.1 ? 1 : l.up + (1 - l.up) * Math.max(0, Math.min(1, (0.28 - e) / 0.38)); }
        if (w <= 0.004 || this.hits(from, q)) continue;
        sum += w / (1 + (L * L) / (l.reach * l.reach));
      }
      const k = (l.k * sum) / m; for (let i = 0; i < 3; i++) out[i] += l.c[i] * k * (0.35 + 0.65 * ao);
    }
    return out;
  }
  private hits(a: P3, b: P3): boolean {
    for (const q of this.blocks) {
      let lo = 0, hi = 1, ok = true;
      for (let i = 0; i < 3 && ok; i++) { const d = b[i] - a[i]; if (Math.abs(d) < 1e-6) { if (a[i] < q.a[i] || a[i] > q.b[i]) ok = false; continue; } let t0 = (q.a[i] - a[i]) / d, t1 = (q.b[i] - a[i]) / d; if (t0 > t1) [t0, t1] = [t1, t0]; lo = Math.max(lo, t0); hi = Math.min(hi, t1); if (lo > hi) ok = false; }
      if (ok) return true;
    }
    return false;
  }

  /** Walls, floor and ceiling. They are built last, when every lamp and every big thing is known. */
  shell(s: Shell) { this.spec = s; }
  private buildShell(s: Shell) {
    const T = this.T, zf = s.z1 + (s.ext ?? 0), step = this.low ? 0.24 : 0.15;
    const col = typeof s.wall === "string" ? { b: s.wall, f: s.wall, l: s.wall, r: s.wall } : { f: s.wall.b, ...s.wall };
    // a flat piece as a net of points, each with its own light: `at(u, v)` puts it in the room
    const net = (us: number[], vs: number[], skip: (u: number, v: number) => boolean, at: (u: number, v: number) => P3, n: P3, uv: (u: number, v: number) => [number, number], colour: (u: number, v: number) => P3, into: { pos: number[]; col: number[]; uv: number[]; ix: number[] }, flip: boolean) => {
      const base = into.pos.length / 3, W = us.length;
      for (const v of vs) for (const u of us) { const p = at(u, v), l = this.lightAt(p, n), c = colour(u, v), q = uv(u, v); into.pos.push(...p); into.col.push(c[0] * l[0], c[1] * l[1], c[2] * l[2]); into.uv.push(...q); }
      for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < W - 1; i++) { if (skip((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue; const a = base + j * W + i, b = a + 1, c = a + W, d = c + 1; if (flip) into.ix.push(a, c, b, b, c, d); else into.ix.push(a, b, c, b, d, c); }
    };
    const cuts = (a: number, b: number, more: number[] = []) => { const e = Array.from(new Set([a, b, ...more.filter((x) => x > a && x < b)])).sort((x, y) => x - y), out: number[] = []; for (let i = 0; i < e.length - 1; i++) { const n = Math.max(1, Math.round((e[i + 1] - e[i]) / step)); for (let k = 0; k < n; k++) out.push(e[i] + ((e[i + 1] - e[i]) * k) / n); } out.push(b); return out; };
    const make = (d: { pos: number[]; col: number[]; uv: number[]; ix: number[] }, map: any, name: string) => { const g = this.own(new T.BufferGeometry()); g.setAttribute("position", new T.Float32BufferAttribute(d.pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(d.col, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(d.uv, 2)); g.setIndex(d.ix); g.computeVertexNormals(); const me = new T.Mesh(g, this.own(new T.MeshBasicMaterial({ vertexColors: true, map: map ?? null, fog: false }))); me.name = name; me.castShadow = me.receiveShadow = false; this.G.add(me); return me; };
    const empty = () => ({ pos: [] as number[], col: [] as number[], uv: [] as number[], ix: [] as number[] });
    const F = empty(), W = empty(), Q = this.parts(), k = s.floor.k ?? 1, fc = this.rgb(s.floor.colour ?? "#ffffff"), pk = s.paper?.k ?? [0.7, 0.7];
    net(cuts(s.x0, s.x1), cuts(s.z0, zf), () => false, (x, z) => [x, 0, z], [0, 1, 0], (x, z) => [x * k, -z * k], () => fc, F, true);
    make(F, s.floor.map, "floor");
    const cc = this.rgb(s.ceil); net(cuts(s.x0, s.x1), cuts(s.z0, zf), () => false, (x, z) => [x, s.h, z], [0, -1, 0], (x, z) => [x * 0.31 + 0.13, z * 0.27], () => cc, W, false);
    const walls = empty();
    const wall = (from: number, to: number, holes: Hole[], c: string, at: (u: number, v: number) => P3, n: P3, flip: boolean) => {
      const C = this.rgb(c), D = s.dado ? this.rgb(s.dado.colour) : C, dh = s.dado?.h ?? 0, vs = cuts(0, s.h, [...holes.flatMap((q) => [q[2], q[3]]), ...(s.dado ? [dh, dh + 0.002] : [])]);
      net(cuts(from, to, holes.flatMap((q) => [q[0], q[1]])), vs, (u, v) => holes.some((q) => u > q[0] && u < q[1] && v > q[2] && v < q[3]), at, n, (u, v) => [u * pk[0], v * pk[1]], (_, v) => (s.dado && v <= dh + 0.001 ? D : C), walls, flip);
      const ry = Math.atan2(n[0], n[2]), lie = (a: number, b: number, y: number, h: number, d: number, colour: string) => { if (b - a < 0.02) return; const p = at((a + b) / 2, y); if (n[2] < -0.5) Q.panel(b - a, h, p[0] + n[0] * d, y, p[2] + n[2] * d, colour, [0, ry, 0]); else Q.box(b - a, h, d, p[0] + (n[0] * d) / 2, y, p[2] + (n[2] * d) / 2, colour, [0, ry, 0]); };
      const run = (y: number, h: number, d: number, colour: string) => { let u = from; for (const q of [...holes].sort((a, b) => a[0] - b[0])) if (q[2] < y && q[3] > y) { lie(u, q[0], y, h, d, colour); u = q[1]; } lie(u, to, y, h, d, colour); };
      if (s.skirt) run(0.055, 0.11, 0.018, s.skirt); if (s.dado?.rail) run(dh, 0.045, 0.024, s.dado.rail);
    };
    wall(s.x0, s.x1, s.holes?.b ?? [], col.b, (u, v) => [u, v, s.z0], [0, 0, 1], false);
    wall(s.x0, s.x1, s.holes?.f ?? [], col.f!, (u, v) => [u, v, s.z1], [0, 0, -1], true);
    wall(s.z0, zf, s.holes?.l ?? [], col.l, (u, v) => [s.x0, v, u], [1, 0, 0], true);
    wall(s.z0, zf, s.holes?.r ?? [], col.r, (u, v) => [s.x1, v, u], [-1, 0, 0], false);
    make(W, this.plaster(), "ceiling"); make(walls, s.paper?.map ?? this.plaster(), "walls");
    if (!Q.empty) this.solid(Q, { rough: 0.6, cast: false, name: "skirting" });
    // people's shadows on it
    const sh = new T.Mesh(this.own(new T.PlaneGeometry(s.x1 - s.x0, zf - s.z0).rotateX(-Math.PI / 2)), this.own(new T.ShadowMaterial({ color: "#1a0f08", opacity: s.shadow ?? 0.34, fog: false, polygonOffset: true, polygonOffsetFactor: -1 })));
    sh.position.set((s.x0 + s.x1) / 2, 0.003, (s.z0 + zf) / 2); sh.receiveShadow = true; sh.castShadow = false; sh.renderOrder = 2; sh.userData.cameraPass = true; sh.name = "shadows"; this.G.add(sh);
  }
  private plasterMap: any = null;
  /** Old paint on plaster: roller marks, a few hairlines, nothing flat. */
  plaster() {
    return (this.plasterMap ??= this.tex(paint(256, 256, (g) => {
      rect(g, "#ffffff", 0, 0, 256, 256); const R = rng(4);
      for (let i = 0; i < 90; i++) { const x = R.next() * 256, y = R.next() * 256, r = 14 + R.next() * 44, k = R.next() < 0.6; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { if (x + ox + r < 0 || x + ox - r > 256 || y + oy + r < 0 || y + oy - r > 256) continue; const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, k ? "rgba(84,60,34,0.07)" : "rgba(255,255,255,0.16)"); gr.addColorStop(1, k ? "rgba(84,60,34,0)" : "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
      specks(g, 256, 256, 900, ["rgba(70,48,26,0.07)", "rgba(255,255,255,0.12)"], 2, 9);
      g.strokeStyle = "rgba(60,40,22,0.16)"; g.lineWidth = 1; for (const [x, y, n] of [[40, 20, 7], [190, 130, 6]]) { let px = x, py = y; g.beginPath(); g.moveTo(px, py); for (let i = 0; i < n; i++) { px += (R.next() - 0.35) * 16; py += 6 + R.next() * 12; g.lineTo(px, py); } g.stroke(); }
    }), [1, 1]));
  }

  /**
   * Wear and dirt over the whole floor: one see-through picture, 512 on its long side. `draw` paints in metres
   * (x, z as in the room): blob, line, print (a shoe), and the bare context for anything else.
   */
  marks(x0: number, x1: number, z0: number, z1: number, draw: (m: Marker) => void, y = 0.007) {
    const W = x1 - x0, D = z1 - z0, k = 512 / Math.max(W, D), w = Math.round(W * k), h = Math.round(D * k), c = canvas(w, h), g = c.getContext("2d")!;
    draw(new Marker(g, x0, z0, k)); const P = this.parts(true); P.add(new this.T.PlaneGeometry(W, D), "#ffffff", { at: [(x0 + x1) / 2, y, (z0 + z1) / 2], rot: [-Math.PI / 2, 0, 0] });
    return this.flat(P, { map: this.tex(c), transparent: true, pass: true, order: 1, name: "marks" });
  }

  private crisp: { cell: number; at: P3; w: number; d: number; yaw: number; c: string; k: number }[] = [];
  /** A crisp mark lying on the floor (or on a table: `y`): a shoe's print, scuffs, crumbs, a ring, drops, a lost hair. `w` across, `d` along the way it points (`yaw`, degrees). */
  mark(kind: keyof typeof CRISP, x: number, z: number, w: number, d: number, yaw: number, c: string, k = 1, y = 0.0085) { this.crisp.push({ cell: CRISP[kind], at: [x, y, z], w, d, yaw: (yaw * Math.PI) / 180, c, k }); }
  /** Somebody walked here: prints from one point to the next, left and right, fading. */
  steps(pts: [number, number][], c: string, k = 1, fade = 0.12, stride = 0.36) {
    let n = 0, left = 0.1; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, yaw = (Math.atan2(ux, uz) * 180) / Math.PI; let d = left; for (; d < L; d += stride) { const s = n % 2 ? 1 : -1, q = k * Math.pow(1 - fade, n); if (q > 0.05) this.mark(s < 0 ? "left" : "right", ax + ux * d + uz * s * 0.085, az + uz * d - ux * s * 0.085, 0.112, 0.29, yaw + s * -5, c, q); n++; } left = d - L; }
  }
  private putCrisp() {
    if (!this.crisp.length) return; const T = this.T, pos: number[] = [], col: number[] = [], uv: number[] = [], ix: number[] = [], q = new T.Color();
    this.crisp.forEach((m, i) => { const c = Math.cos(m.yaw), s = Math.sin(m.yaw), cx = (m.cell % 4) / 4, cy = 1 - Math.floor(m.cell / 4) / 4, e = 0.004; q.set(m.c); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = (u * m.w) / 2, z = (v * m.d) / 2; pos.push(m.at[0] + x * c + z * s, m.at[1] + i * 0.00002, m.at[2] - x * s + z * c); col.push(q.r, q.g, q.b, m.k); uv.push(cx + (u > 0 ? 0.25 - e : e), cy - (v > 0 ? e : 0.25 - e)); } const b = i * 4; ix.push(b, b + 2, b + 1, b, b + 3, b + 2); });
    const g = this.own(new T.BufferGeometry()); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 4)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const me = new T.Mesh(g, this.own(new T.MeshBasicMaterial({ map: this.tex(crispSheet()), vertexColors: true, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }))); me.renderOrder = 1; me.castShadow = me.receiveShadow = false; me.userData.cameraPass = true; me.name = "prints"; this.G.add(me);
  }

  /** Steam off something hot: `w` wide, `h` tall, its foot at `at`. `k` (an act's value, or 1) is how much there is. */
  steam(at: P3, w: number, h: number, k: () => number = () => 1, speed = 0.16) {
    const T = this.T, seed = hashStr(this.id + at.join()) % 97;
    const wisps = this.tex(paint(64, 256, (g) => { const R = rng(seed + 3); for (let i = 0; i < 34; i++) { const y = (i / 34) * 256, x = 32 + Math.sin(i * 0.55) * 13 + (R.next() - 0.5) * 8, r = 7 + R.next() * 11; for (const oy of [-256, 0, 256]) { const gr = g.createRadialGradient(x, y + oy, 0, x, y + oy, r); gr.addColorStop(0, `rgba(255,255,255,${0.16 + R.next() * 0.2})`); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x - r, y + oy - r, r * 2, r * 2); } } }), [1, 0.8]);
    const fade = this.tex(paint(16, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#000"); gr.addColorStop(0.35, "#777"); gr.addColorStop(0.8, "#fff"); gr.addColorStop(1, "#888"); g.fillStyle = gr; g.fillRect(0, 0, 16, 128); const s = g.createLinearGradient(0, 0, 16, 0); s.addColorStop(0, "rgba(0,0,0,1)"); s.addColorStop(0.3, "rgba(0,0,0,0)"); s.addColorStop(0.7, "rgba(0,0,0,0)"); s.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = s; g.fillRect(0, 0, 16, 128); }));
    const m = this.own(new T.MeshBasicMaterial({ map: wisps, alphaMap: fade, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }));
    const P = this.parts(true); for (const r of [0.5, 0.5 + Math.PI / 2]) P.add(new T.PlaneGeometry(w, h), "#ffffff", { at: [0, h / 2, 0], rot: [0, r, 0] });
    const me = P.mesh(m, { cast: false, receive: false }); this.own(me.geometry); me.position.set(...at); me.renderOrder = 4; this.G.add(me);
    this.on((t) => { const v = k(); me.visible = v > 0.02; wisps.offset.y = -((t * speed) % 1); wisps.offset.x = 0.05 * Math.sin(t * 0.7); m.opacity = Math.min(1, v) * 0.6; me.scale.set(0.9 + 0.12 * Math.sin(t * 0.9), 0.85 + 0.15 * v, 1); });
  }

  done(): BuiltSet {
    const T = this.T;
    const self = this; // eslint-disable-line @typescript-eslint/no-this-alias
    if (this.spec) this.buildShell(this.spec);
    // the dark patches: one mesh, a soft-edged square
    if (this.shade.length) {
      const map = this.tex(paint(64, 64, (g) => { const im = g.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const f = (v: number) => { const k = Math.min(1, Math.max(0, (1 - Math.abs(v / 31.5 - 1)) / 0.62)); return k * k * (3 - 2 * k); }; im.data[(y * 64 + x) * 4 + 3] = Math.round(255 * f(x) * f(y)); } g.putImageData(im, 0, 0); }));
      const P = this.parts(true), col = "#1c120b";
      this.shade.forEach((q, i) => { for (let n = 0; n < (q.k > 1 ? 2 : 1); n++) P.add(new T.PlaneGeometry(q.w, q.d), col, { at: [q.x, q.y + i * 0.00004, q.z], rot: [-Math.PI / 2, 0, 0] }); });
      const m = this.own(new T.MeshBasicMaterial({ map, vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1 }));
      const me = P.mesh(m, { cast: false, receive: false, pass: true, name: "dark patches" }); this.own(me.geometry); me.renderOrder = 1; this.G.add(me);
    }
    this.putCrisp();
    this.acts.tick(0); for (const u of this.ups) u(0, 0);
    this.G.userData.controls = { id: this.id, get switches() { return self.acts.all(); }, set: (name: string, to: number | boolean) => self.acts.has(name) && self.acts.set(name, Number(to)), call: () => undefined };
    return {
      group: this.G, stadium: null, ready: this.ready.length ? Promise.all(this.ready).then(() => undefined) : undefined,
      update: (t, dt) => { this.acts.tick(t); for (const u of this.ups) u(t, dt); },
      dispose: () => { this.acts.dispose(); for (const d of this.disp) d.dispose?.(); },
    };
  }
}

/** The crisp marks, each a sixteenth of one white picture (coloured when it is laid down). */
const CRISP = { right: 0, left: 1, crumbs: 2, scuffs: 3, ring: 4, drops: 5, hair: 6, stain: 7, wear: 8, streak: 9, leaf: 10, ash: 11 } as const;
const crispSheet = () => paint(512, 512, (g) => {
  const at = (cell: number, f: (R: { next(): number }) => void) => { g.save(); g.beginPath(); g.rect((cell % 4) * 128, Math.floor(cell / 4) * 128, 128, 128); g.clip(); g.translate((cell % 4) * 128, Math.floor(cell / 4) * 128); f(rng(cell + 41)); g.restore(); }, W = (a: number) => `rgba(255,255,255,${a})`;
  for (const [cell, side] of [[CRISP.right, 1], [CRISP.left, -1]] as const) at(cell, (R) => {
    // a trainer's sole, toe at the bottom (the way it points), broken where it did not press
    g.translate(64, 64); g.scale(side, 1); g.fillStyle = W(0.95); g.beginPath(); g.moveTo(-26, 8); g.bezierCurveTo(-46, 30, -40, 60, -6, 61); g.bezierCurveTo(34, 60, 44, 30, 34, 6); g.bezierCurveTo(26, -8, 22, -20, 24, -32); g.bezierCurveTo(28, -62, -26, -64, -27, -34); g.bezierCurveTo(-27, -18, -20, -6, -26, 8); g.fill();
    g.globalCompositeOperation = "destination-out"; g.strokeStyle = "rgba(0,0,0,0.85)"; g.lineWidth = 3.4; for (let y = -58; y < 60; y += 9.5) { g.beginPath(); g.moveTo(-50, y); for (let x = -50; x <= 50; x += 12.5) g.lineTo(x, y + ((x / 12.5) % 2 ? 4 : -1)); g.stroke(); } g.fillStyle = "rgba(0,0,0,0.8)"; g.fillRect(-50, -16, 100, 11); for (let i = 0; i < 60; i++) { const q = 1 + R.next() * 4; g.fillStyle = `rgba(0,0,0,${0.3 + R.next() * 0.6})`; g.fillRect(-46 + R.next() * 92, -62 + R.next() * 124, q, q); }
  });
  at(CRISP.crumbs, (R) => { for (let i = 0; i < 46; i++) { const a = R.next() * 6.3, d = Math.pow(R.next(), 0.8) * 56, q = 1.4 + R.next() * R.next() * 6; g.fillStyle = W(0.6 + R.next() * 0.4); g.fillRect(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, q, q * (0.5 + R.next() * 0.6)); } });
  at(CRISP.scuffs, (R) => { for (let i = 0; i < 11; i++) { const x = 14 + R.next() * 90, y = 12 + R.next() * 100, a = -0.5 + R.next(), l = 10 + R.next() * 34; g.strokeStyle = W(0.35 + R.next() * 0.5); g.lineWidth = 1.2 + R.next() * 3; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 + 4, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
  at(CRISP.ring, () => { g.strokeStyle = W(0.8); g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 46, 0.4, 5.6); g.stroke(); g.strokeStyle = W(0.35); g.lineWidth = 2; g.beginPath(); g.arc(66, 62, 53, 0, 7); g.stroke(); });
  at(CRISP.drops, (R) => { for (let i = 0; i < 26; i++) { const q = 1.5 + R.next() * R.next() * 9; disc(g, W(0.5 + R.next() * 0.4), 12 + R.next() * 104, 12 + R.next() * 104, q, q * (0.7 + R.next() * 0.3)); } });
  at(CRISP.hair, (R) => { g.lineCap = "round"; for (let i = 0; i < 9; i++) { const x = 20 + R.next() * 88, y = 20 + R.next() * 88, r = 8 + R.next() * 20, a = R.next() * 6.3; g.strokeStyle = W(0.95); g.lineWidth = 2.2 + R.next() * 2.4; g.beginPath(); g.arc(x, y, r, a, a + 1 + R.next() * 1.6); g.stroke(); } });
  at(CRISP.stain, (R) => { for (let i = 0; i < 9; i++) { const x = 40 + R.next() * 48, y = 40 + R.next() * 48, r = 18 + R.next() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, W(0.4)); gr.addColorStop(0.8, W(0.28)); gr.addColorStop(1, W(0)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
  at(CRISP.wear, (R) => { for (let i = 0; i < 420; i++) { const a = R.next() * 6.3, d = Math.sqrt(R.next()) * 60, q = 1 + R.next() * 3.4; g.fillStyle = W((1 - d / 64) * (0.25 + R.next() * 0.6)); g.fillRect(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, q * 1.6, q); } });
  at(CRISP.streak, () => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 62); gr.addColorStop(0, W(0.9)); gr.addColorStop(0.4, W(0.42)); gr.addColorStop(1, W(0)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  at(CRISP.leaf, () => { g.fillStyle = W(1); g.beginPath(); g.moveTo(64, 14); g.bezierCurveTo(104, 40, 98, 88, 64, 108); g.bezierCurveTo(30, 88, 24, 40, 64, 14); g.fill(); g.strokeStyle = "rgba(0,0,0,0.35)"; g.globalCompositeOperation = "destination-out"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(64, 20); g.lineTo(64, 120); g.stroke(); });
  at(CRISP.ash, (R) => { for (let i = 0; i < 120; i++) { g.fillStyle = W(0.2 + R.next() * 0.6); g.fillRect(R.next() * 126, R.next() * 126, 1 + R.next() * 2, 1 + R.next() * 2); } });
});

/** Paints on a floor (or a wall) in metres. */
export class Marker {
  readonly R = rng(23);
  constructor(readonly g: Ctx, private x0: number, private z0: number, readonly k: number) {}
  X = (x: number) => (x - this.x0) * this.k;
  Z = (z: number) => (z - this.z0) * this.k;
  /** A soft patch, `a` × `b` metres each way from its middle. `c`: "r,g,b". */
  blob(x: number, z: number, a: number, b: number, c: string, alpha: number, turn = 0) { const g = this.g; g.save(); g.translate(this.X(x), this.Z(z)); g.rotate(turn); g.scale(a * this.k, b * this.k); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${c},${alpha})`); gr.addColorStop(0.55, `rgba(${c},${alpha * 0.55})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore(); }
  line(pts: [number, number][], w: number, c: string) { const g = this.g; g.strokeStyle = c; g.lineWidth = Math.max(0.8, w * this.k); g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(this.X(x), this.Z(z)) : g.moveTo(this.X(x), this.Z(z)))); g.stroke(); }
  /** Scuffs of shoes and chair legs. */
  scuffs(x: number, z: number, a: number, b: number, n: number, c: string) { for (let i = 0; i < n; i++) { const px = x + (this.R.next() - 0.5) * 2 * a, pz = z + (this.R.next() - 0.5) * 2 * b, l = 0.03 + this.R.next() * 0.1, t = this.R.next() * 6.3, bend = (this.R.next() - 0.5) * 0.05; this.line([[px, pz], [px + Math.cos(t) * l * 0.5 + bend, pz + Math.sin(t) * l * 0.5], [px + Math.cos(t) * l, pz + Math.sin(t) * l]], 0.004 + this.R.next() * 0.006, c); } }
  crumbs(x: number, z: number, a: number, b: number, n: number, cs: string[], size = 0.008) { const g = this.g; for (let i = 0; i < n; i++) { const r = Math.sqrt(this.R.next()), t = this.R.next() * 6.3, s = Math.max(1, size * this.k * (0.5 + this.R.next())); g.fillStyle = cs[i % cs.length]; g.fillRect(this.X(x + Math.cos(t) * a * r), this.Z(z + Math.sin(t) * b * r), s, s * (0.6 + this.R.next() * 0.6)); } }
  /** The wet print of a studded or a plain shoe, toe the way `yaw` faces (radians, 0 = +z). */
  shoe(x: number, z: number, yaw: number, c: string, left = false, len = 0.27) {
    const g = this.g; g.save(); g.translate(this.X(x), this.Z(z)); g.rotate(-yaw); g.scale(this.k * len * (left ? -1 : 1), this.k * len); g.fillStyle = c;
    g.beginPath(); g.ellipse(0.02, 0.2, 0.17, 0.27, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-0.01, -0.33, 0.13, 0.16, 0, 0, 7); g.fill(); g.fillRect(-0.09, -0.2, 0.16, 0.12);
    g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,0.75)"; for (let i = 0; i < 7; i++) g.fillRect(-0.3, -0.02 + i * 0.075, 0.6, 0.022); for (let i = 0; i < 3; i++) g.fillRect(-0.3, -0.42 + i * 0.08, 0.6, 0.022); g.restore();
  }
}

// ═════════════════════════════ things many rooms have ═════════════════════════════

/** A kitchen or pub chair, its seat top at 0.45: the middle of the seat at the origin, the back at −z. */
export function chair(P: Parts, kind: "spindle" | "ladder" | "vinyl" | "plastic", wood: string, seat = wood) {
  const y = 0.45, w = 0.4, d = 0.39;
  if (kind === "vinyl" || kind === "plastic") {
    const chrome = kind === "vinyl" ? "#a9adb3" : "#5a5f68";
    for (const s of [-1, 1]) { P.tube([[s * 0.18, 0.004, 0.18], [s * 0.175, y - 0.05, 0.16], [s * 0.175, y - 0.03, 0.1], [s * 0.175, y - 0.03, -0.12]], 0.011, chrome, 12, 6); P.tube([[s * 0.19, 0.004, -0.23], [s * 0.18, y - 0.02, -0.17], [s * 0.175, y + 0.2, -0.2], [s * 0.17, y + 0.4, -0.235]], 0.011, chrome, 14, 6); }
    if (kind === "vinyl") { P.rbox(w, 0.055, d, 0.025, 0, y - 0.027, 0, seat, undefined, [0.75, 1], 2); P.rbox(0.38, 0.2, 0.05, 0.022, 0, y + 0.31, -0.215, seat, [-0.12, 0, 0], undefined, 2); }
    else { P.add(surface(P.T, 8, 10, (u, v) => { const x = (u - 0.5) * 0.44, k = v * 1.0; return k < 0.5 ? [x, y - 0.006 - 0.02 * Math.cos(x * 6) + 0.03 * Math.abs(x), 0.2 - k * 0.78] : [x * (1 - (k - 0.5) * 0.2), y - 0.01 + (k - 0.5) * 0.76, -0.19 - (k - 0.5) * 0.09 + 0.25 * x * x]; }), seat); P.add(surface(P.T, 8, 10, (u, v) => { const x = (0.5 - u) * 0.44, k = v * 1.0; return k < 0.5 ? [x, y - 0.018 - 0.02 * Math.cos(x * 6) + 0.03 * Math.abs(x), 0.2 - k * 0.78] : [x * (1 - (k - 0.5) * 0.2), y - 0.022 + (k - 0.5) * 0.76, -0.204 - (k - 0.5) * 0.09 + 0.25 * x * x]; }), tone(seat, -0.25)); }
    return;
  }
  P.rbox(w, 0.032, d, 0.012, 0, y - 0.016, 0, seat, undefined, [0.85, 1]);
  for (const s of [-1, 1]) { P.cyl(0.016, 0.013, y - 0.03, s * 0.165, (y - 0.03) / 2, 0.155, wood, 8, [-0.05, 0, s * 0.05], [0.6, 1]); P.cyl(0.016, 0.013, y - 0.03, s * 0.165, (y - 0.03) / 2, -0.165, wood, 8, [0.09, 0, s * 0.05], [0.6, 1]); P.cyl(0.011, 0.015, 0.46, s * 0.165, y + 0.215, -0.2, wood, 8, [-0.14, 0, -s * 0.03]); P.cyl(0.008, 0.008, 0.32, s * 0.165, 0.2, -0.005, wood, 6, [Math.PI / 2, 0, 0]); }
  P.cyl(0.008, 0.008, 0.33, 0, 0.26, 0.15, wood, 6, [0, 0, Math.PI / 2]);
  if (kind === "spindle") { P.rbox(0.4, 0.075, 0.022, 0.01, 0, y + 0.42, -0.232, wood, [-0.12, 0, 0]); for (let i = 0; i < 5; i++) P.cyl(0.0065, 0.0065, 0.4, -0.108 + i * 0.054, y + 0.2, -0.2, wood, 6, [-0.13, 0, 0]); }
  else for (let i = 0; i < 3; i++) P.rbox(0.32, 0.055, 0.016, 0.006, 0, y + 0.13 + i * 0.135, -0.19 - i * 0.019, wood, [-0.13, 0, 0]);
}

/** A mug standing on something. */
export function mugOn(P: Parts, x: number, y: number, z: number, col: string, tea = true, yaw = 0.6) {
  P.in({ at: [x, y, z], rot: [0, yaw, 0] }, () => { P.lathe([[0.001, 0.002], [0.036, 0], [0.04, 0.006], [0.0405, 0.09], [0.037, 0.09], [0.036, 0.012], [0.001, 0.01]], 0, 0, 0, col, 16); P.ring(0.023, 0.006, 0.042, 0.047, 0, col, [0, 0, -Math.PI / 2], Math.PI, 10); if (tea) { const c = new P.T.CircleGeometry(0.0365, 16); c.rotateX(-Math.PI / 2); P.add(c, "#9a5c2c", { at: [0, 0.074, 0] }); } });
}

/** A bottle: height, half its width, colour, label. */
export function bottle(P: Parts, x: number, y: number, z: number, h: number, r: number, col: string, label?: string, cap?: string) {
  P.lathe([[0.001, 0.001], [r * 0.94, 0], [r, 0.006], [r, h * 0.56], [r * 0.9, h * 0.63], [r * 0.38, h * 0.76], [r * 0.34, h * 0.95], [r * 0.4, h * 0.955], [r * 0.4, h], [0.001, h]], x, y, z, (_, yy) => (cap && yy > h * 0.9 ? cap : col), 12);
  if (label) P.cyl(r * 1.02, r * 1.02, h * 0.28, x, y + h * 0.31, z, label, 12);
}

/** A picture frame's four sides round w × h, facing +z at the origin. */
export function frame(P: Parts, w: number, h: number, t: number, d: number, col: Paint) {
  for (const s of [-1, 1]) { P.box(t, h + t * 2, d, s * (w / 2 + t / 2), 0, d / 2, col); P.box(w + t * 2, t, d, 0, s * (h / 2 + t / 2), d / 2, col); }
}

/** Picture coordinates for a surface that shows one part of a sheet: the part as [x, y, w, h] in pixels of a W × H sheet. */
export const cell = (part: [number, number, number, number], W: number, H: number) => (u: number, v: number): [number, number] => [(part[0] + u * part[2]) / W, 1 - (part[1] + (1 - v) * part[3]) / H];
/** A cloth hung over a rail that runs along x: `w` wide, `a` down the front (+z), `b` down the back. For a two-sided material. */
export function over(P: Parts, w: number, a: number, b: number, col: Paint, uv?: (u: number, v: number) => [number, number], put: { at?: P3; rot?: P3 } = {}, r = 0.013, wave = 0.016) {
  const turn = Math.PI * r, L = a + b + turn, s0 = (put.at?.[0] ?? 0) * 7;
  P.add(surface(P.T, 9, 12, (u, v) => { const s = v * L, y = s < a ? s - a : s < a + turn ? r * Math.sin((s - a) / r) : a + turn - s, z = s < a ? r : s < a + turn ? r * Math.cos((s - a) / r) : -r, k = Math.max(0, -y); return [(u - 0.5) * w * (1 - 0.1 * k), y - 0.012 * k * Math.sin(u * 5 + s0), z + (z >= 0 ? 1 : -1) * wave * (0.5 + 0.5 * Math.sin(u * 8 + s0)) * Math.min(1, k * 4)]; }, uv ? (u, v) => uv(u, Math.min(1, (v * L) / a)) : undefined), col, put);
}

/** A hanging cloth edge: along x from −w/2 to w/2, falling h from the origin, gathered `n` times, `deep` metres. */
export function drape(P: Parts, w: number, h: number, n: number, deep: number, col: Paint, uv?: (u: number, v: number) => [number, number], put: { at?: P3; rot?: P3 } = {}) {
  P.add(surface(P.T, Math.max(8, n * 6), 5, (u, v) => { const k = 1 - v; return [(u - 0.5) * w, -k * h, deep * Math.sin(u * Math.PI * 2 * n + Math.sin(u * 9) * 0.6) * (0.45 + 0.55 * k)]; }, uv), col, put);
}
