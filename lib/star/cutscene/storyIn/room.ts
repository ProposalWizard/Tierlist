/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE KIT THE STORY'S INSIDE PLACES ARE MADE WITH (story mode "Half Each", 25 Dec 2026): a room whose walls are seen
 * from inside only (so a camera may stand outside and look in), everything still in it merged into a few meshes by
 * material, soft dark patches where things meet the floor, lamps, steam, rain on glass, a telly that shows a match,
 * and ACTS: the few things in a place that move when the story says so (a tap, a glovebox, the wipers, a window).
 *
 * An act is a number (0 off, 1 on). It is set in three ways, all from the scene's own clock, so a film of the scene is
 * the same every time: the script's options (`{ tap: true }`), cues in the options (`{ cues: "window:0@0 window:1@6.5" }`,
 * seconds), or by the game while it plays: `storySetAct("wipers", 1)`.
 */
import type { StyleKit } from "../../style3d/kit";
import type { BuiltSet, SetOpts } from "../locations3d";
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

/** Something in the place moves: "tap", "glovebox", "wipers", "window", "telly" … (each place's list is in storySetsIn.ts). True if a place that is up knows it. */
export function storySetAct(name: string, value: number | boolean = 1, place?: string): boolean {
  let hit = false;
  for (const a of LIVE) if (a.has(name) && (!place || a.place === place)) { a.set(name, Number(value)); hit = true; }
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

export interface Shell {
  x0: number; x1: number; z0: number; z1: number; h: number;
  /** How far floor, ceiling and side walls run on past the open side (z1), so a camera standing back sees no edge. */
  ext?: number;
  /** One colour, or one each: back (z0), front (z1), left (x0), right (x1). */
  wall: string | { b: string; f?: string; l: string; r: string };
  ceil: string;
  /** Holes cut in a wall: along it (x for back and front, z for the sides) from, to, up from, up to. */
  holes?: { b?: [number, number, number, number][]; f?: [number, number, number, number][]; l?: [number, number, number, number][]; r?: [number, number, number, number][] };
  /** Below this height the walls are this colour (a dado), with a rail on it. */
  dado?: { h: number; colour: string; rail?: string };
  skirt?: string;
}

export class Room {
  readonly G: any;
  readonly acts: Acts;
  readonly R = rng(77);
  private disp: any[] = [];
  private ups: ((t: number, dt: number) => void)[] = [];
  private shade: { x: number; z: number; w: number; d: number; k: number; y: number }[] = [];
  private ready: Promise<any>[] = [];
  readonly opt: Record<string, string | number | boolean>;

  constructor(readonly T: any, readonly kit: StyleKit, readonly id: string, readonly o: SetOpts, acts: Record<string, number> = {}, ease: Record<string, number> = {}) {
    this.G = new T.Group();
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

  lamp(k: number, range: number, decay: number, at: P3, colour = this.o.lamps.color) { const l = new this.T.PointLight(colour, k * this.o.lamps.intensity, range, decay); l.position.set(...at); this.G.add(l); return l; }
  sky(top: string, ground: string, k: number) { this.G.add(new this.T.HemisphereLight(top, ground, k)); }

  /** A soft dark patch on the floor (or on a table, at `y`) under something w × d. */
  under(x: number, z: number, w: number, d: number, k = 1, y = 0.006) { this.shade.push({ x, z, w, d, k, y }); }

  /** Walls, floor and ceiling. The floor's own picture is yours (`floor`: a repeating texture, metres × `floorK`). */
  shell(s: Shell, floor: { map?: any; k?: number; colour?: string; rough?: number }) {
    const T = this.T, ext = s.ext ?? 0, W = s.x1 - s.x0, zf = s.z1 + ext, D = zf - s.z0, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + zf) / 2;
    const col = typeof s.wall === "string" ? { b: s.wall, f: s.wall, l: s.wall, r: s.wall } : { f: s.wall.b, ...s.wall };
    // the floor
    const F = this.parts(true); F.add(this.sheetGeo(W, D, floor.k ?? 1), floor.colour ?? "#ffffff", { at: [cx, 0, cz], rot: [-Math.PI / 2, 0, 0] });
    this.solid(F, { map: floor.map, rough: floor.rough ?? 0.75, cast: false, name: "floor" });
    // the walls: a faint unevenness over the paint, the same picture for all of them
    const plaster = this.tex(paint(128, 128, (g) => { rect(g, "#ffffff", 0, 0, 128, 128); const R = rng(4); for (let i = 0; i < 60; i++) { const x = R.next() * 128, y = R.next() * 128, r = 8 + R.next() * 22, k = R.next() < 0.5; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, k ? "rgba(70,50,30,0.05)" : "rgba(255,255,255,0.10)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }), [1, 1]);
    const P = this.parts(true), Q = this.parts();
    const wall = (from: number, to: number, holes: [number, number, number, number][], c: string, put: (u: number) => { at: P3; rot: P3 }) => {
      // split round its holes; `u` runs along the wall in world metres
      const piece = (a: number, b: number, y0: number, y1: number) => {
        if (b - a < 0.002 || y1 - y0 < 0.002) return;
        const bands: [number, number, string][] = s.dado ? [[0, s.dado.h, s.dado.colour], [s.dado.h, s.h, c]] : [[0, s.h, c]];
        for (const [b0, b1, cc] of bands) { const lo = Math.max(y0, b0), hi = Math.min(y1, b1); if (hi - lo < 0.002) continue; const p = put((a + b) / 2); P.add(this.sheetGeo(b - a, hi - lo, 0.7, a, lo), cc, { at: [p.at[0], (lo + hi) / 2, p.at[2]], rot: p.rot }); }
      };
      const hs = [...holes].sort((a, b) => a[0] - b[0]); let u = from;
      for (const [a, b, y0, y1] of hs) { piece(u, a, 0, s.h); piece(a, b, 0, y0); piece(a, b, y1, s.h); u = b; }
      piece(u, to, 0, s.h);
      // skirting board, dado rail
      const run = (a: number, b: number) => { if (b - a < 0.02) return; const p = put((a + b) / 2), nx = Math.sin(p.rot[1]), nz = Math.cos(p.rot[1]); if (s.skirt) Q.box(b - a, 0.1, 0.018, p.at[0] + nx * 0.009, 0.05, p.at[2] + nz * 0.009, s.skirt, p.rot); };
      u = from; for (const [a, b, y0] of hs) { if (y0 < 0.05) { run(u, a); u = b; } } run(u, to);
      if (s.dado?.rail) { u = from; const rail = (a: number, b: number) => { if (b - a < 0.02) return; const p = put((a + b) / 2), nx = Math.sin(p.rot[1]), nz = Math.cos(p.rot[1]); Q.box(b - a, 0.045, 0.022, p.at[0] + nx * 0.011, s.dado!.h, p.at[2] + nz * 0.011, s.dado!.rail!, p.rot); }; for (const [a, b, y0, y1] of hs) if (y0 < s.dado.h && y1 > s.dado.h) { rail(u, a); u = b; } rail(u, to); }
    };
    wall(s.x0, s.x1, s.holes?.b ?? [], col.b, (u) => ({ at: [u, 0, s.z0], rot: [0, 0, 0] }));
    wall(s.x0, s.x1, s.holes?.f ?? [], col.f!, (u) => ({ at: [u, 0, s.z1], rot: [0, Math.PI, 0] }));
    wall(s.z0, zf, s.holes?.l ?? [], col.l, (u) => ({ at: [s.x0, 0, u], rot: [0, Math.PI / 2, 0] }));
    wall(s.z0, zf, s.holes?.r ?? [], col.r, (u) => ({ at: [s.x1, 0, u], rot: [0, -Math.PI / 2, 0] }));
    P.add(this.sheetGeo(W, D, 0.7), s.ceil, { at: [cx, s.h, cz], rot: [Math.PI / 2, 0, 0] });
    this.solid(P, { map: plaster, rough: 0.92, cast: false, name: "walls" });
    if (!Q.empty) this.solid(Q, { rough: 0.6, cast: false, name: "skirting" });
    // the corners go a little dark where the walls meet the floor and the ceiling
    const e = 0.34;
    for (const [x, z, w, d] of [[cx, s.z0, W, e], [s.x0, cz, e, D], [s.x1, cz, e, D]] as const) this.under(x, z, w + (w === e ? e : 0), d + (d === e ? e : 0), 0.55, 0.004);
    void T;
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
    // the dark patches: one mesh, a soft-edged square
    if (this.shade.length) {
      const map = this.tex(paint(64, 64, (g) => { const im = g.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const f = (v: number) => { const k = Math.min(1, Math.max(0, (1 - Math.abs(v / 31.5 - 1)) / 0.62)); return k * k * (3 - 2 * k); }; im.data[(y * 64 + x) * 4 + 3] = Math.round(255 * f(x) * f(y)); } g.putImageData(im, 0, 0); }));
      const P = this.parts(true), col = "#1c120b";
      this.shade.forEach((q, i) => { for (let n = 0; n < (q.k > 1 ? 2 : 1); n++) P.add(new T.PlaneGeometry(q.w, q.d), col, { at: [q.x, q.y + i * 0.00004, q.z], rot: [-Math.PI / 2, 0, 0] }); });
      const m = this.own(new T.MeshBasicMaterial({ map, vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1 }));
      const me = P.mesh(m, { cast: false, receive: false, pass: true, name: "dark patches" }); this.own(me.geometry); me.renderOrder = 1; this.G.add(me);
    }
    this.acts.tick(0); for (const u of this.ups) u(0, 0);
    return {
      group: this.G, stadium: null, ready: this.ready.length ? Promise.all(this.ready).then(() => undefined) : undefined,
      update: (t, dt) => { this.acts.tick(t); for (const u of this.ups) u(t, dt); },
      dispose: () => { this.acts.dispose(); for (const d of this.disp) d.dispose?.(); },
    };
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

/** A hanging cloth edge: along x from −w/2 to w/2, falling h from the origin, gathered `n` times, `deep` metres. */
export function drape(P: Parts, w: number, h: number, n: number, deep: number, col: Paint, uv?: (u: number, v: number) => [number, number], put: { at?: P3; rot?: P3 } = {}) {
  P.add(surface(P.T, Math.max(8, n * 6), 5, (u, v) => { const k = 1 - v; return [(u - 0.5) * w, -k * h, deep * Math.sin(u * Math.PI * 2 * n + Math.sin(u * 9) * 0.6) * (0.45 + 0.55 * k)]; }, uv), col, put);
}
