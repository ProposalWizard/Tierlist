/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE HOUSE SCENERY — the third part of the house look (Harry, 3 Dec 2026): after the light (./baseline.ts)
 * and the surfaces (./materials.ts), what stands BEHIND the play area.
 *
 * "Textures are starting to look better, need the same for background — look at those dead trees, should be
 * the low polygon ones we have in house and garden. And off-screen grass / sky / lighting still needs some
 * tweaking."
 *
 * One kit an area asks for by name:
 *
 *     const scn = houseScenery(THREE, scene, { area: "karting", tier: area.tier, look: area.look, sun: area.sun, mats, shadowMap: false });
 *     scn.sky();                                        // the lighting's sky: clouds, the sun where the light is
 *     scn.backdrop({ kind: "country", inner: 130 });    // rolling far ground, a far tree line: no hard horizon
 *     scn.trees(ringSpots(7, 30, 62, 96));              // the garden's low-poly trees, one draw a kind
 *     scn.tufts({ n: 300, box: [-90, 90, -90, 90], skip });  scn.fence(points);  scn.hedge(w, h, d);
 *     const b = scn.blob(1.6, 2.2);                     // a soft shadow patch (no shadow map)
 *
 * TREES (Harry, 3 Dec 2026: "try the other tree"): on Medium and High, the garden's DEFAULT trees, the
 * scanned leaf cards (lib/star/garden3d/cardTrees.ts: a bark trunk, a crown of cut-out leaf sprays, one
 * 437 KB picture shared with the garden). On Low, and whenever that picture cannot be fetched, the garden's
 * low-poly ones (lib/star/garden3d/lowPolyTrees.ts, the "facet" style). One switch: SCENERY_TREES below.
 * Either way not a new model: five kinds (HOUSE_TREES), each built ONCE for the page's life and drawn as
 * one InstancedMesh a kind, with a seeded height, width, turn and tint for every tree. Heights are real: a
 * man is 1.8 m, a tree 6 to 12 m. Low draws about half of them, two kinds, at the plainest detail.
 * The leaf cards are cut out (alpha TEST, they write depth): no sorting, no flicker, their shadow cut out too.
 * The area names "trees" in its house materials' `photos` so the picture is there before it builds.
 *
 * NOTHING IS DOWNLOADED: trees, clouds, hills, rooftops and tufts are all built or painted in code. three.js
 * is the caller's (no import here), so this file adds nothing to a page's first load: an area imports it on
 * demand, as it does the materials.
 *
 * THE SKY is drawn through the tone curve like everything else (it used to be drawn "as is": deep on Low,
 * pale on High, docs/plans/LOOK_FOUNDATION.md). Its horizon is the lighting's haze colour, and the far
 * ground fades into that same haze, so the two meet with no line. Numbers: ./baseline.ts HOUSE_SKY.
 */
import type { Quality3d } from "../three3d/quality";
import { addBush, addTree, binGeometry, newBin, plantMaterial, rand, type Lod, type TreeShape } from "../garden3d/lowPolyTrees";
import { addCardBush, addCardTree, cardGeometry, cardMaterial, newCardBin } from "../garden3d/cardTrees";
import { hedgeCanvas } from "../garden3d/textures";
import { HOUSE_BLOB_SHADOW, HOUSE_SKY, type ResolvedLook } from "./baseline";
import { boxGeometryM, type HouseMaterials } from "./materials";

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// the trees
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export type TreeKind = "oak" | "lime" | "chestnut" | "poplar" | "pine";
/** The five kinds: the garden's shapes, how wide for its height, how tall it grows (metres), its two greens. */
export const HOUSE_TREES: Record<TreeKind, { shape: TreeShape; wide: number; h: [number, number]; seed: number; light: string; dark: string }> = {
  oak: { shape: "round", wide: 0.78, h: [7, 10], seed: 11, light: "#79a844", dark: "#2d5a24" },
  lime: { shape: "round", wide: 0.66, h: [8, 11], seed: 47, light: "#8bb556", dark: "#386a2c" },
  chestnut: { shape: "wide", wide: 0.95, h: [6, 8.5], seed: 23, light: "#6b9a3c", dark: "#294f21" },
  poplar: { shape: "tall", wide: 0.42, h: [9, 12], seed: 5, light: "#86b04f", dark: "#33622a" },
  pine: { shape: "pine", wide: 0.46, h: [8, 12], seed: 31, light: "#4f7d42", dark: "#1c3f22" },
};
export const TREE_KINDS = Object.keys(HOUSE_TREES) as TreeKind[];
/** Low: the two plainest kinds. */
const LOW_KINDS: TreeKind[] = ["oak", "pine"];

/**
 * THE ONE SWITCH for the scenery's trees on Medium and High. "cards": the garden's scanned leaf-card trees
 * (Harry, 3 Dec 2026: "try the other tree"). "facet": the low-poly ones (what 3 Dec's first scenery pass
 * used). Low stands the same trees, fewer of them and at the lightest detail (audit fix 9, Dec 2026).
 */
export const SCENERY_TREES: "cards" | "facet" = "cards";
/** The leaf-card trees' leaf tints per kind (the garden's own is "#c6e09a" broadleaf, "#b4d0a4" pine). */
const CARD_TINT: Record<TreeKind, string> = { oak: "#c6e09a", lime: "#d2e6a0", chestnut: "#b6d48c", poplar: "#cfe4a2", pine: "#b4d0a4" };

export interface TreeSpot { x: number; z: number; /** Ground height there (a tree on a far hill). */ y?: number; kind?: TreeKind; /** Metres tall (else seeded from the kind's range). */ h?: number; turn?: number }

// one tree of each kind and detail, 1 unit tall, kept for the page's life (an area's release() frees only the GPU copy)
const TREE_GEO = new Map<string, { geo: any; tris: number }>();
function treeGeo(T: any, kind: TreeKind, lod: Lod) {
  const key = `${kind}|${lod}`;
  let g = TREE_GEO.get(key);
  if (!g) {
    const s = HOUSE_TREES[kind], bin = newBin();
    const tris = addTree(T, bin, { h: 1, w: s.wide, shape: s.shape, seed: s.seed, style: "facet", lod, light: s.light, dark: s.dark });
    g = { geo: binGeometry(T, bin), tris };
    TREE_GEO.set(key, g);
  }
  return g;
}
const BUSH_GEO = new Map<string, { geo: any; tris: number }>();
function bushGeo(T: any, v: number, lod: Lod) {
  const key = `${v}|${lod}`;
  let g = BUSH_GEO.get(key);
  if (!g) {
    const bin = newBin();
    addBush(T, bin, { x: 0, z: 0, s: 1, seed: 501 + v * 13, style: "facet", lod, light: v ? "#78a848" : "#5f8f3a", dark: v ? "#2a5222" : "#1f421b" });
    g = { geo: binGeometry(T, bin), tris: bin.p.length / 9 };
    BUSH_GEO.set(key, g);
  }
  return g;
}

// the same, as leaf cards (1 unit tall); kept for the page's life
const CARD_GEO = new Map<string, { geo: any; tris: number }>();
function cardTreeGeo(T: any, kind: TreeKind, lod: Lod) {
  const key = `${kind}|${lod}`;
  let g = CARD_GEO.get(key);
  if (!g) {
    const s = HOUSE_TREES[kind], bin = newCardBin();
    const tris = addCardTree(T, bin, { h: 1, w: s.wide, pine: s.shape === "pine", seed: s.seed, tint: CARD_TINT[kind], lod });
    g = { geo: cardGeometry(T, bin), tris };
    CARD_GEO.set(key, g);
  }
  return g;
}
const CARD_BUSH_GEO = new Map<string, { geo: any; tris: number }>();
function cardBushGeo(T: any, v: number, lod: Lod) {
  const key = `${v}|${lod}`;
  let g = CARD_BUSH_GEO.get(key);
  if (!g) {
    const bin = newCardBin();
    addCardBush(T, bin, { x: 0, z: 0, s: 1, seed: 501 + v * 13, lod, tint: v ? "#b4d690" : "#9cc47c" });
    g = { geo: cardGeometry(T, bin), tris: bin.p.length / 9 };
    CARD_BUSH_GEO.set(key, g);
  }
  return g;
}

// ── where to put them (pure: the same seed gives the same spots) ──

/** Trees scattered in a ring `r0`..`r1` metres from the middle. `skip` leaves a spot out (a building, the track). */
export function ringSpots(seed: number, n: number, r0: number, r1: number, o: { centre?: [number, number]; skip?: (x: number, z: number) => boolean; kinds?: TreeKind[] } = {}): TreeSpot[] {
  const r = rand(seed), out: TreeSpot[] = [], [cx, cz] = o.centre ?? [0, 0], kinds = o.kinds ?? TREE_KINDS;
  for (let k = 0; k < n; k++) {
    const a = ((k + r() * 0.8) / n) * Math.PI * 2, d = r0 + (r1 - r0) * r();
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, kind = kinds[Math.floor(r() * kinds.length) % kinds.length];
    if (!o.skip?.(x, z)) out.push({ x, z, kind });
  }
  return out;
}
/** A row from A to B, a tree about every `gap` metres, each a little off the line. */
export function rowSpots(seed: number, ax: number, az: number, bx: number, bz: number, gap: number, o: { jitter?: number; kinds?: TreeKind[] } = {}): TreeSpot[] {
  const r = rand(seed), len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / gap)), j = o.jitter ?? gap * 0.18, kinds = o.kinds ?? TREE_KINDS, out: TreeSpot[] = [];
  for (let k = 0; k <= n; k++) { const t = k / n; out.push({ x: ax + (bx - ax) * t + (r() - 0.5) * 2 * j, z: az + (bz - az) * t + (r() - 0.5) * 2 * j, kind: kinds[k % kinds.length] }); }
  return out;
}
/** A clump of `n` trees within `rad` metres of a spot, mostly one kind (a copse). */
export function clumpSpots(seed: number, cx: number, cz: number, n: number, rad: number, kind?: TreeKind): TreeSpot[] {
  const r = rand(seed), main = kind ?? TREE_KINDS[Math.floor(r() * TREE_KINDS.length) % TREE_KINDS.length], out: TreeSpot[] = [];
  for (let k = 0; k < n; k++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad; out.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, kind: r() < 0.75 ? main : TREE_KINDS[Math.floor(r() * TREE_KINDS.length) % TREE_KINDS.length] }); }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// the painted sky
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The dome's canvas runs from straight up (its top row) to this far below the horizon (its bottom row). */
const SKY_SPAN = (100 * Math.PI) / 180;

/**
 * Paint a lighting's sky: the fade, the sun's glow, soft clouds lit from the sun's side, stars. `sunAz` and
 * `sunEl` are where the light is (radians: azimuth as the dome's own angle, elevation above the horizon).
 * Pure but for the canvas, so a test page can show it flat.
 */
export function paintSky(c: HTMLCanvasElement, look: ResolvedLook, sunAz: number, sunEl: number, seed = 5): void {
  const sky = HOUSE_SKY[look.lighting];
  const g = c.getContext("2d")!, W = c.width, H = c.height;
  const haze = look.fog?.color ?? look.background;
  if (!sky) { g.fillStyle = haze; g.fillRect(0, 0, W, H); return; }
  const rowOf = (el: number) => ((Math.PI / 2 - el) / SKY_SPAN) * H;
  const deg = Math.PI / 180;
  // ── the fade: overhead, a third up, just above the haze, the haze itself ──
  const gr = g.createLinearGradient(0, 0, 0, H);
  const stop = (elDeg: number, col: string) => gr.addColorStop(Math.max(0, Math.min(1, rowOf(elDeg * deg) / H)), col);
  stop(90, sky.top); stop(62, sky.top); stop(28, sky.mid); stop(9, sky.low); stop(2.5, haze); stop(-10, haze);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const pxAz = W / (Math.PI * 2), pxEl = H / SKY_SPAN;
  /** Draw at an angle on the sky, three times across the seam; x is stretched as the dome narrows upwards. */
  const at = (az: number, el: number, draw: (stretch: number) => void) => {
    const u = ((az / (Math.PI * 2)) % 1 + 1) % 1, st = 1 / Math.max(0.25, Math.cos(el));
    for (const dx of [-W, 0, W]) { g.save(); g.translate(u * W + dx, rowOf(el)); draw(st); g.restore(); }
  };
  const soft = (rad: number, col: string, a0: number, mid = 0.5, aMid = 0.45) => {
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, rad);
    rg.addColorStop(0, rgba(col, a0)); rg.addColorStop(mid, rgba(col, a0 * aMid)); rg.addColorStop(1, rgba(col, 0));
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.fill();
  };
  const r = rand(seed);
  // ── stars (before the glow and the clouds, which cover them) ──
  for (let k = 0; k < sky.stars; k++) {
    const az = r() * Math.PI * 2, el = (6 + 80 * Math.pow(r(), 1.3)) * deg, big = r() < 0.12;
    at(az, el, (st) => { g.scale(st, 1); g.fillStyle = rgba(r() < 0.3 ? "#cfdcff" : "#ffffff", 0.35 + r() * 0.6); g.beginPath(); g.arc(0, 0, (big ? 1.5 : 0.9) * (W / 2048), 0, Math.PI * 2); g.fill(); });
  }
  // ── the sun's glow in the air round it ──
  if (sky.disc.glowSize > 0) {
    g.globalCompositeOperation = "lighter";
    at(sunAz, sunEl, (st) => {
      g.scale((pxAz * st) / pxEl, 1);
      // fades out as a curve, with no edge: a straight fade leaves a ring in the sky
      const rad = sky.disc.glowSize * deg * pxEl, rg = g.createRadialGradient(0, 0, 0, 0, 0, rad);
      for (let i = 0; i <= 10; i++) { const t = i / 10; rg.addColorStop(t, rgba(sky.disc.glow, 0.5 * Math.pow(1 - t, 2.6))); }
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.fill();
    });
    g.globalCompositeOperation = "source-over";
  }
  // ── thin high streaks ──
  for (let k = 0; k < sky.clouds.streaks; k++) {
    const az = r() * Math.PI * 2, el = (22 + r() * 34) * deg, len = (14 + r() * 22) * deg, th = (0.7 + r() * 0.9) * deg, tilt = (r() - 0.5) * 0.12;
    at(az, el, (st) => { g.rotate(tilt); g.scale((len * pxAz * st) / (th * pxEl), 1); soft(th * pxEl, sky.clouds.lit, 0.34, 0.5, 0.5); });
  }
  // ── clouds: heaps of soft puffs on a flat base, the underside first, the sunlit side on top ──
  const firm = (rad: number, col: string, a0: number) => {
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, rad);
    rg.addColorStop(0, rgba(col, a0)); rg.addColorStop(0.58, rgba(col, a0)); rg.addColorStop(0.84, rgba(col, a0 * 0.4)); rg.addColorStop(1, rgba(col, 0));
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.fill();
  };
  const n = Math.round(sky.clouds.cover * 78);
  for (let k = 0; k < n; k++) {
    const az = ((k + r() * 0.9) / n) * Math.PI * 2;
    const el = (6.5 + 34 * Math.pow(r(), 1.45)) * deg;     // more of them low, where the sky is far away
    const size = (0.55 + el / (55 * deg)) * (0.75 + r() * 0.5); // and the far ones smaller
    const wide = (5 + r() * 7.5) * deg * size, tall = wide * (0.2 + r() * 0.1);
    const puffs = 5 + Math.floor(r() * 5);
    const list: [number, number, number][] = [];
    for (let p = 0; p < puffs; p++) {
      const t = (p + 0.5) / puffs - 0.5, edge = 1 - Math.pow(Math.abs(t) * 2, 1.7);
      list.push([t * wide, tall * edge * (0.2 + r() * 0.8), tall * (0.5 + 0.7 * edge) * (0.8 + r() * 0.4)]);
    }
    // which way the sun is from this cloud (it lights that side)
    let dAz = sunAz - az; dAz = Math.atan2(Math.sin(dAz), Math.cos(dAz));
    const sx = Math.max(-1, Math.min(1, dAz / 1.2)) * 0.2, sy = 0.24;
    at(az, el, (st) => {
      const kx = pxAz * st, ky = pxEl;
      // the underside: a flat grey base; then the sunlit heaps above it
      g.save(); g.scale((wide * 0.5 * kx) / (tall * 0.42 * ky), 1); soft(tall * 0.42 * ky, sky.clouds.shade, 0.85, 0.6, 0.8); g.restore();
      for (const [x, up, rad] of list) { g.save(); g.translate(x * kx, -(up - rad * 0.1) * ky); g.scale(kx / ky, 1); firm(rad * ky, sky.clouds.shade, 0.9); g.restore(); }
      for (const [x, up, rad] of list) { g.save(); g.translate((x + rad * sx) * kx, -(up + rad * sy) * ky); g.scale(kx / ky, 1); firm(rad * 0.84 * ky, sky.clouds.lit, 0.96); g.restore(); }
    });
  }
  // ── the haze covers the foot of everything: the horizon row is the haze colour exactly ──
  const y0 = rowOf(7 * deg), y1 = rowOf(1.5 * deg);
  const hz = g.createLinearGradient(0, y0, 0, y1);
  hz.addColorStop(0, rgba(haze, 0)); hz.addColorStop(1, rgba(haze, 1));
  g.fillStyle = hz; g.fillRect(0, y0, W, y1 - y0);
  g.fillStyle = haze; g.fillRect(0, y1, W, H - y1);
}
function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}
function canvasOf(w: number, h: number): HTMLCanvasElement { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// the kit
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface SceneryOptions {
  area: string;
  tier: Quality3d;
  /** The area's look (area.look): the sky and the haze are read from it. */
  look: ResolvedLook;
  /** The area's sun (area.sun). Its place is read when a piece is made, so place the sun first. */
  sun: any;
  /** The house materials (the far ground wears the meadow). Without: a plain green. */
  mats?: HouseMaterials;
  /** Has this area a shadow map now? true: trees cast real shadows. false: each gets a soft patch on the ground. Default: the tier's. */
  shadowMap?: boolean;
  seed?: number;
}
export interface TreeOpts { /** "far": always the plainest detail, no shadow, no patch (a distant line). */ far?: boolean; seed?: number; /** Every tree this many times its height (a small garden tree: 0.6). */ scale?: number }
export interface BackdropOpts {
  /** "country": rolling fields and a far tree line. "town": a low row of far rooftops with trees between. */
  kind: "country" | "town";
  /** Metres from the middle where it starts (past everything the area built itself). */
  inner: number;
  /** How deep the ring is, metres (default: as deep as `inner`, 60 to 140). */
  width?: number;
  centre?: [number, number];
  seed?: number;
}
export interface HouseScenery {
  /** The lighting's sky. It stays round the camera. Returns its group. */
  sky(): any;
  /** Low-poly trees at these spots: one draw a kind. */
  trees(spots: TreeSpot[], o?: TreeOpts): any;
  /** Round bushes: [x, z, radius in metres]. One or two draws. */
  bushes(spots: [number, number, number][], o?: { seed?: number }): any;
  /** A clipped hedge, w x h x d metres, its middle at the ground (place and turn the mesh). */
  hedge(w: number, h: number, d: number): any;
  /** The far ground, tree line and rooftops, so the ground never ends in a line. Returns the far ground's height at a spot. */
  backdrop(o: BackdropOpts): { group: any; heightAt: (x: number, z: number) => number };
  /** Grass tufts scattered over a box [x0, x1, z0, z1], `skip` leaves a spot out. One draw. */
  tufts(o: { n: number; box: [number, number, number, number]; skip?: (x: number, z: number) => boolean; seed?: number }): any;
  /** Grass tufts along a line (a path's edge, a wall's foot), within `spread` metres of it on `side` (+1 left of the line's direction, -1 right, 0 both). One draw. */
  tuftsAlong(points: [number, number][], o: { n: number; spread?: number; side?: 1 | -1 | 0; seed?: number }): any;
  /** A post-and-rail timber fence along these points. One draw. */
  fence(points: [number, number][], o?: { h?: number; closed?: boolean; colour?: string }): any;
  /** A soft dark patch, w x d metres, to lay under a kart or a person where there is no shadow map. Move it with `shadowShift`. */
  blob(w: number, d: number, opacity?: number): any;
  /** Which way shadows fall on the ground (a unit [x, z], away from the sun), and how long a shadow is for each metre of height. */
  shadowShift(): { x: number; z: number; perMetre: number };
  /** What this kit has added: draws, triangles, trees. */
  stats(): SceneryNote;
}
export interface SceneryNote { area: string; tier: Quality3d; lighting: string; sky: boolean; backdrop: string | null; trees: number; draws: number; triangles: number; /** "cards" (leaf cards) or "facet" (low-poly): which trees stood. */ treeLook: "cards" | "facet" }
const NOTES = new Map<string, SceneryNote>();
/** Every area that asked for house scenery this session. */
export function areaScenery(): SceneryNote[] { return Array.from(NOTES.values()); }

/** The house scenery for one area. Nothing is fetched; everything is added to `scene`. */
export function houseScenery(T: any, scene: any, o: SceneryOptions): HouseScenery {
  const low = o.tier === "low", high = o.tier === "high";
  const shadowMap = o.shadowMap ?? !low;
  // the leaf-card trees: every tier (Low stands fewer of the same trees, audit fix 9), the switch on, and their
  // picture fetched (the area's `photos: ["trees"]`)
  const leaf = SCENERY_TREES === "cards" ? o.mats?.leafAtlas?.() ?? null : null;
  const note: SceneryNote = { area: o.area, tier: o.tier, lighting: o.look.lighting, sky: false, backdrop: null, trees: 0, draws: 0, triangles: 0, treeLook: leaf ? "cards" : "facet" };
  NOTES.set(o.area, note);
  if (typeof window !== "undefined") (window as any).__houseScenery = note;
  const count = (mesh: any, tris: number, n = 1) => { note.draws++; note.triangles += Math.round(tris * n); return mesh; };
  const sunDir = () => { const v = new T.Vector3().copy(o.sun.position).sub(o.sun.target.position); return v.lengthSq() > 1e-6 ? v.normalize() : new T.Vector3(0.4, 0.8, 0.4); };
  const shadowShift = () => {
    const d = sunDir(), flat = Math.hypot(d.x, d.z) || 1;
    // a low sun would throw a patch a field long: no longer than 1.6 times the height
    return { x: -d.x / flat, z: -d.z / flat, perMetre: Math.min(1.6, flat / Math.max(0.2, d.y)) };
  };
  let plantM: any = null;
  const plantMat = () => (plantM ??= plantMaterial(T));
  let cardM: any = null;
  const cardMat = () => (cardM ??= cardMaterial(T, leaf!.map, leaf!.nrm));
  let blobT: any = null;
  const blobTex = () => {
    if (!blobT) {
      const c = canvasOf(64, 64), g = c.getContext("2d")!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.5, "rgba(0,0,0,0.62)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      blobT = new T.CanvasTexture(c);
    }
    return blobT;
  };
  const blobMat = (opacity: number) => new T.MeshBasicMaterial({ map: blobTex(), color: "#0a0d08", transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const flatPlane = () => { const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; };

  const trees = (spots: TreeSpot[], to: TreeOpts = {}) => {
    const group = new T.Group(); scene.add(group);
    const r = rand((to.seed ?? o.seed ?? 3) * 7 + 1);
    const lod: Lod = to.far || low ? 2 : high ? 0 : 1;
    // Low: about half of them (every other one of a far line; the near ones keep the picture's shape, so 2 in 3)
    const kept = spots.filter((_, i) => !low || (to.far ? i % 2 === 0 : i % 3 !== 2));
    const by = new Map<TreeKind, { s: TreeSpot; h: number; w: number; turn: number; tint: number }[]>();
    for (const s of kept) {
      let kind = s.kind ?? TREE_KINDS[Math.floor(r() * TREE_KINDS.length) % TREE_KINDS.length];
      // Low: two kinds (a broadleaf and a pine), so two draws, not five; the same leaf-card look as High
      if (low && !LOW_KINDS.includes(kind)) kind = HOUSE_TREES[kind].shape === "pine" ? "pine" : "oak";
      const range = HOUSE_TREES[kind].h;
      const h = (s.h ?? range[0] + (range[1] - range[0]) * r()) * (to.scale ?? 1);
      const list = by.get(kind) ?? []; by.set(kind, list);
      list.push({ s, h, w: 0.88 + r() * 0.26, turn: s.turn ?? r() * Math.PI * 2, tint: 0.9 + r() * 0.2 });
    }
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), col = new T.Color();
    const patches: { x: number; z: number; w: number; h: number }[] = [];
    by.forEach((list, kind) => {
      const { geo, tris } = leaf ? cardTreeGeo(T, kind, lod) : treeGeo(T, kind, lod);
      const im = new T.InstancedMesh(geo, leaf ? cardMat() : plantMat(), list.length);
      // the cut-out leaves cast a cut-out shadow (the card material's own depth pictures)
      if (leaf) { im.customDepthMaterial = cardMat().userData.depth; im.customDistanceMaterial = cardMat().userData.distance; }
      list.forEach((t, i) => {
        q.setFromAxisAngle(up, t.turn);
        m4.compose(new T.Vector3(t.s.x, t.s.y ?? 0, t.s.z), q, new T.Vector3(t.h * t.w, t.h, t.h * t.w));
        im.setMatrixAt(i, m4);
        im.setColorAt(i, col.setRGB(t.tint, t.tint * (0.97 + 0.06 * ((i * 7) % 5) / 4), t.tint * 0.96));
        if (!to.far) patches.push({ x: t.s.x, z: t.s.z, w: t.h * t.w * HOUSE_TREES[kind].wide, h: t.h });
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = shadowMap && !to.far; im.receiveShadow = false;
      im.computeBoundingSphere?.();
      group.add(count(im, tris, list.length));
      note.trees += list.length;
    });
    // no shadow map: a soft patch under each near tree, lying away from the sun
    if (!shadowMap && patches.length) {
      const sh = shadowShift(), yaw = Math.atan2(sh.x, sh.z);
      const im = new T.InstancedMesh(flatPlane(), blobMat(HOUSE_BLOB_SHADOW.opacity * 0.8), patches.length);
      patches.forEach((p, i) => {
        const len = p.w * 1.25 + p.h * 0.45 * Math.min(1.2, sh.perMetre), off = (len - p.w * 1.1) / 2;
        q.setFromAxisAngle(up, yaw);
        m4.compose(new T.Vector3(p.x + sh.x * off, HOUSE_BLOB_SHADOW.lift, p.z + sh.z * off), q, new T.Vector3(p.w * 1.3, 1, len));
        im.setMatrixAt(i, m4);
      });
      im.instanceMatrix.needsUpdate = true; im.renderOrder = 1; im.computeBoundingSphere?.();
      group.add(count(im, 2, patches.length));
    }
    return group;
  };

  const bushes = (spots: [number, number, number][], bo: { seed?: number } = {}) => {
    const group = new T.Group(); scene.add(group);
    const r = rand((bo.seed ?? 9) * 13 + 5), lod: Lod = high ? 0 : 1;
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    for (const v of low ? [0] : [0, 1]) {
      const list = spots.filter((_, i) => low || i % 2 === v);
      if (!list.length) continue;
      const { geo, tris } = leaf ? cardBushGeo(T, v, lod) : bushGeo(T, v, lod);
      const im = new T.InstancedMesh(geo, leaf ? cardMat() : plantMat(), list.length);
      if (leaf) im.customDepthMaterial = cardMat().userData.depth;
      list.forEach(([x, z, s], i) => { q.setFromAxisAngle(up, r() * 6.28); m4.compose(new T.Vector3(x, 0, z), q, new T.Vector3(s * (0.9 + r() * 0.25), s * (0.85 + r() * 0.3), s * (0.9 + r() * 0.25))); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true; im.castShadow = shadowMap; im.computeBoundingSphere?.();
      group.add(count(im, tris, list.length));
    }
    return group;
  };

  let hedgeT: any = null;
  const hedge = (w: number, h: number, d: number) => {
    if (!hedgeT) { hedgeT = new T.CanvasTexture(hedgeCanvas()); hedgeT.colorSpace = T.SRGBColorSpace; hedgeT.wrapS = hedgeT.wrapT = T.RepeatWrapping; hedgeT.repeat.set(1 / 1.6, 1 / 1.6); }
    const me = new T.Mesh(boxGeometryM(T, w, h, d), new T.MeshStandardMaterial({ map: hedgeT, roughness: 0.95 }));
    me.castShadow = shadowMap; me.receiveShadow = true;
    scene.add(count(me, 12));
    return me;
  };

  const sky = () => {
    const group = new T.Group(); scene.add(group);
    const d = sunDir(), el = Math.asin(Math.max(-1, Math.min(1, d.y))), az = Math.atan2(d.z, -d.x);
    const c = canvasOf(low ? 1024 : 2048, low ? 256 : 512);
    paintSky(c, o.look, az, el, 5 + (o.seed ?? 0));
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace; map.wrapS = T.RepeatWrapping; map.anisotropy = 1;
    const R = 50;
    // through the tone curve like the rest (toneMapped), so Low and High agree; never hazed, never in the way
    const dome = new T.Mesh(new T.SphereGeometry(R, 40, 14, 0, Math.PI * 2, 0, SKY_SPAN), new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, depthWrite: false, depthTest: false }));
    dome.renderOrder = -20; dome.frustumCulled = false;
    // it stays round the camera, so the clouds and the sun are as far as the real ones
    dome.onBeforeRender = (_r: any, _s: any, cam: any) => { group.position.set(cam.matrixWorld.elements[12], 0, cam.matrixWorld.elements[14]); group.updateMatrixWorld(true); };
    group.add(count(dome, 40 * 14 * 2));
    const disc = HOUSE_SKY[o.look.lighting]?.disc;
    if (disc && disc.size > 0 && el > -0.05) {
      const dc = canvasOf(128, 128), g = dc.getContext("2d")!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      // the disc itself is the middle quarter; the rest is its halo
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.22, "rgba(255,255,255,1)"); gr.addColorStop(0.27, "rgba(255,255,255,0.28)"); gr.addColorStop(0.55, "rgba(255,255,255,0.07)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const size = 2 * R * Math.tan((disc.size * Math.PI) / 360) * 4;
      const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: new T.CanvasTexture(dc), color: new T.Color(disc.color).multiplyScalar(disc.strength), blending: T.AdditiveBlending, fog: false, depthWrite: false, depthTest: false }));
      // (not "transparent": it is drawn with the sky, before the world, so a tree in front of the sun hides it)
      m.position.copy(d).multiplyScalar(R * 0.96); m.lookAt(0, 0, 0); m.renderOrder = -19; m.frustumCulled = false;
      group.add(count(m, 2));
    }
    note.sky = true;
    return group;
  };

  const backdrop = (bo: BackdropOpts) => {
    const group = new T.Group(); scene.add(group);
    const [cx, cz] = bo.centre ?? [0, 0], inner = bo.inner, width = bo.width ?? Math.max(60, Math.min(140, inner)), seed = bo.seed ?? o.seed ?? 1;
    const p1 = seed * 1.7, p2 = seed * 3.1 + 1, p3 = seed * 0.9 + 4;
    // gently rolling: never over 5 degrees above the horizon from the middle
    const top = (inner + width) * (bo.kind === "town" ? 0.05 : 0.085);
    const heightAt = (x: number, z: number) => {
      const dx = x - cx, dz = z - cz, rr = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
      const t = Math.max(0, Math.min(1, (rr - inner) / width)), s = t * t * (3 - 2 * t);
      const roll = 0.5 + 0.5 * (0.6 * Math.sin(a * 3 + p1) + 0.4 * Math.sin(a * 7 + p2)), fine = 0.5 + 0.5 * Math.sin(a * 13 + p3 + t * 5);
      return top * s * (0.3 + 0.7 * roll) * (0.86 + 0.14 * fine) - 0.35 * (1 - t);
    };
    // ── the far ground: a ring that starts under the area's own ground and rises out of it ──
    {
      const segs = low ? 48 : 96, rings = low ? 4 : 7;
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let j = 0; j <= rings; j++) for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2, rr = inner + (width * 1.25 * j) / rings;
        const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
        pos.push(x, j === rings ? heightAt(x, z) * 0.6 : heightAt(x, z), z); uv.push(x, z);
      }
      for (let j = 0; j < rings; j++) for (let i = 0; i < segs; i++) { const a = j * (segs + 1) + i, b = a + 1, c2 = a + segs + 1, e = c2 + 1; idx.push(a, b, c2, b, e, c2); }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = o.mats ? o.mats.meadow() : new T.MeshStandardMaterial({ color: "#6f9a4a", roughness: 1 });
      const me = new T.Mesh(g, m); me.receiveShadow = false;
      group.add(count(me, segs * rings * 2));
    }
    const r = rand(seed * 31 + 7);
    if (bo.kind === "town") {
      // ── a low row of far rooftops: brick boxes, slate roofs, a chimney each, in terraces with gaps ──
      const pos: number[] = [], col: number[] = [], nor: number[] = [];
      const tri = (a: number[], b: number[], c: number[], colr: number[]) => {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
        pos.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { nor.push(nx / l, ny / l, nz / l); col.push(...colr); }
      };
      const quad = (a: number[], b: number[], c: number[], d2: number[], colr: number[]) => { tri(a, b, c, colr); tri(a, c, d2, colr); };
      const lin = (hex: string, k = 1) => { const c = new T.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
      const BRICK = ["#9a5138", "#a86246", "#8a4a36", "#b08a6a", "#c9b9a0"], ROOF = ["#4b4f57", "#5a4a44", "#3f434a"];
      const n = low ? 14 : 26;
      for (let k = 0; k < n; k++) {
        const a = ((k + r() * 0.5) / n) * Math.PI * 2, rr = inner + width * (0.12 + r() * 0.3);
        const hx = cx + Math.cos(a) * rr, hz2 = cz + Math.sin(a) * rr, y0 = heightAt(hx, hz2);
        if (r() < 0.14) continue; // a gap in the row
        const len = 14 + r() * 22, dep = 7 + r() * 2, eave = 5.2 + r() * 2.2, ridge = eave + 2.4 + r() * 1.2;
        // the terrace runs across the view (along the ring), its front to the middle
        const tx = -Math.sin(a), tz = Math.cos(a), nx = Math.cos(a), nz = Math.sin(a);
        const P = (u: number, y: number, v: number) => [hx + tx * u + nx * v, y0 + y, hz2 + tz * u + nz * v];
        const wall = lin(BRICK[Math.floor(r() * BRICK.length) % BRICK.length], 0.9 + r() * 0.2), roof = lin(ROOF[Math.floor(r() * ROOF.length) % ROOF.length]);
        const L = len / 2, D = dep / 2;
        quad(P(-L, -1, -D), P(L, -1, -D), P(L, eave, -D), P(-L, eave, -D), wall);            // the front (to the middle)
        quad(P(L, -1, D), P(-L, -1, D), P(-L, eave, D), P(L, eave, D), wall);                // the back
        for (const s of [-1, 1]) { quad(P(s * L, -1, s * D), P(s * L, -1, -s * D), P(s * L, eave, -s * D), P(s * L, eave, s * D), wall); tri(P(s * L, eave, -s * D), P(s * L, ridge, 0), P(s * L, eave, s * D), wall); }
        quad(P(-L - 0.3, eave, -D - 0.3), P(L + 0.3, eave, -D - 0.3), P(L + 0.3, ridge, 0), P(-L - 0.3, ridge, 0), roof);
        quad(P(L + 0.3, eave, D + 0.3), P(-L - 0.3, eave, D + 0.3), P(-L - 0.3, ridge, 0), P(L + 0.3, ridge, 0), roof);
        if (!low) for (let u = -L + 3.5; u < L - 1; u += 7) { // the chimneys
          const c0 = lin("#7a4a3a"), w2 = 0.45, t = ridge + 1.1;
          quad(P(u - w2, ridge - 0.6, -w2), P(u + w2, ridge - 0.6, -w2), P(u + w2, t, -w2), P(u - w2, t, -w2), c0);
          quad(P(u + w2, ridge - 0.6, w2), P(u - w2, ridge - 0.6, w2), P(u - w2, t, w2), P(u + w2, t, w2), c0);
          quad(P(u - w2, ridge - 0.6, w2), P(u - w2, ridge - 0.6, -w2), P(u - w2, t, -w2), P(u - w2, t, w2), c0);
          quad(P(u + w2, ridge - 0.6, -w2), P(u + w2, ridge - 0.6, w2), P(u + w2, t, w2), P(u + w2, t, -w2), c0);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
      group.add(count(new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide })), pos.length / 9));
    }
    // ── the far tree line: clumps and gaps, standing ON the far ground ──
    {
      const n = bo.kind === "town" ? 44 : 110, spots: TreeSpot[] = [];
      for (let k = 0; k < n; k++) {
        const a = ((k + r() * 0.9) / n) * Math.PI * 2;
        const dense = 0.5 + 0.5 * Math.sin(a * 5 + p2) + 0.3 * Math.sin(a * 11 + p1);
        if (dense < 0.25 && r() < 0.75) { r(); r(); continue; }
        const rr = inner + width * (bo.kind === "town" ? 0.02 + r() * 0.5 : 0.1 + r() * 0.55);
        const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
        spots.push({ x, z, y: heightAt(x, z) - 0.15, kind: TREE_KINDS[Math.floor(r() * 9) % TREE_KINDS.length] });
      }
      const line = trees(spots, { far: true, seed: seed + 17 });
      scene.remove(line); group.add(line);
    }
    note.backdrop = bo.kind;
    return { group, heightAt };
  };

  let tuftG: any = null, tuftM: any = null;
  const tuftMesh = (n: number) => {
    if (!tuftG) {
      // one tuft: nine short blades fanned out, darker at the foot, light at the tip
      const pos: number[] = [], col: number[] = [];
      const foot = new T.Color("#4f8a34"), tip = new T.Color("#b9d97c");
      for (let b = 0; b < 9; b++) {
        const a = (b / 9) * Math.PI * 2 + (b % 2) * 0.4, lean = 0.05 + (b % 3) * 0.06, h = 0.16 + ((b * 5) % 4) * 0.05, w = 0.022;
        const cxx = Math.cos(a), czz = Math.sin(a);
        const A = [cxx * 0.03 - czz * w, 0, czz * 0.03 + cxx * w], B = [cxx * 0.03 + czz * w, 0, czz * 0.03 - cxx * w], C = [cxx * (0.03 + lean), h, czz * (0.03 + lean)];
        pos.push(...A, ...B, ...C, ...B, ...A, ...C);
        for (let k = 0; k < 2; k++) col.push(foot.r, foot.g, foot.b, foot.r, foot.g, foot.b, tip.r, tip.g, tip.b);
      }
      tuftG = new T.BufferGeometry();
      tuftG.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); tuftG.setAttribute("color", new T.Float32BufferAttribute(col, 3));
      tuftG.setAttribute("normal", new T.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      tuftM = new T.MeshLambertMaterial({ vertexColors: true });
    }
    return new T.InstancedMesh(tuftG, tuftM, Math.max(1, n));
  };
  const tuftsAlong = (pts: [number, number][], ta: { n: number; spread?: number; side?: 1 | -1 | 0; seed?: number }) => {
    const r = rand((ta.seed ?? 6) * 23 + 1), n = Math.round(ta.n * (low ? 0.35 : high ? 1 : 0.7)), spread = ta.spread ?? 0.35, side = ta.side ?? 0;
    const im = tuftMesh(n);
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = d[d.length - 1] || 1;
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    let put = 0;
    for (let k = 0; k < n; k++) {
      const s = r() * total; let i = 0; while (i < d.length - 2 && d[i + 1] < s) i++;
      const t = d[i + 1] > d[i] ? (s - d[i]) / (d[i + 1] - d[i]) : 0;
      const tx = pts[i + 1][0] - pts[i][0], tz = pts[i + 1][1] - pts[i][1], l = Math.hypot(tx, tz) || 1;
      // left of the line's direction is (tz, -tx); most tufts close to the line, a few further out
      const off = (side === 0 ? r() * 2 - 1 : side * r()) * spread * (0.3 + 0.7 * r());
      const x = pts[i][0] + tx * t + (tz / l) * off, z = pts[i][1] + tz * t + (-tx / l) * off;
      const sc = 0.7 + r() * 0.9;
      q.setFromAxisAngle(up, r() * 6.28); m4.compose(new T.Vector3(x, 0, z), q, new T.Vector3(sc, sc * (0.8 + r() * 0.5), sc));
      im.setMatrixAt(put++, m4);
    }
    im.count = put; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere?.();
    scene.add(count(im, 18, put));
    return im;
  };
  const tufts = (to: { n: number; box: [number, number, number, number]; skip?: (x: number, z: number) => boolean; seed?: number }) => {
    const r = rand((to.seed ?? 4) * 19 + 3), n = Math.round(to.n * (low ? 0.35 : high ? 1 : 0.7));
    // (each blade is drawn twice, once for each side, so both sides are lit from above)
    const im = tuftMesh(n);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    const [x0, x1, z0, z1] = to.box;
    let put = 0;
    for (let k = 0; k < n * 4 && put < n; k++) {
      // in loose drifts, not an even sprinkle
      const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r(), drift = Math.sin(x * 0.21 + 1) * Math.sin(z * 0.17 + 2);
      if (drift < -0.1 && r() < 0.8) continue;
      if (to.skip?.(x, z)) continue;
      const s = 0.8 + r() * 0.9;
      q.setFromAxisAngle(up, r() * 6.28); m4.compose(new T.Vector3(x, 0, z), q, new T.Vector3(s, s * (0.8 + r() * 0.5), s));
      im.setMatrixAt(put++, m4);
    }
    im.count = put; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere?.();
    scene.add(count(im, 18, put));
    return im;
  };

  const fence = (points: [number, number][], fo: { h?: number; closed?: boolean; colour?: string } = {}) => {
    const h = fo.h ?? 1.15, pts = fo.closed ? [...points, points[0]] : points;
    const post = new T.Color(fo.colour ?? "#8a6f52"), rail = new T.Color(fo.colour ?? "#9a7f60").multiplyScalar(1.06);
    const pos: number[] = [], nor: number[] = [], col: number[] = [];
    const box = (x: number, y: number, z: number, w: number, hh: number, d: number, yaw: number, c: any) => {
      const g = new T.BoxGeometry(w, hh, d); g.rotateY(yaw); g.translate(x, y, z);
      const ng = g.toNonIndexed(), p = ng.attributes.position.array, nn = ng.attributes.normal.array;
      for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(nn[i]); }
      for (let i = 0; i < p.length / 3; i++) col.push(c.r, c.g, c.b);
      g.dispose(); ng.dispose();
    };
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2.4)), yaw = Math.atan2(bx - ax, bz - az);
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n, x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
        box(x0, h / 2, z0, 0.11, h, 0.11, yaw, post);
        for (const y of [h * 0.45, h * 0.84]) box((x0 + x1) / 2, y, (z0 + z1) / 2, 0.04, 0.1, Math.hypot(x1 - x0, z1 - z0), yaw, rail);
      }
    }
    if (!fo.closed) { const [lx, lz] = pts[pts.length - 1]; box(lx, h / 2, lz, 0.11, h, 0.11, 0, post); }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    const me = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    me.castShadow = shadowMap;
    scene.add(count(me, pos.length / 9));
    return me;
  };

  const blob = (w: number, d: number, opacity: number = HOUSE_BLOB_SHADOW.opacity) => {
    const g = flatPlane(); g.scale(w, 1, d);
    const me = new T.Mesh(g, blobMat(opacity));
    me.position.y = HOUSE_BLOB_SHADOW.lift; me.renderOrder = 1;
    return me;
  };

  return { sky, trees, bushes, hedge, backdrop, tufts, tuftsAlong, fence, blob, shadowShift, stats: () => ({ ...note }) };
}
