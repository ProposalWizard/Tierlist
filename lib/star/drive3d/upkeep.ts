/**
 * THE STREETS GET BETTER AS THE CLUB DOES (towns v2, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md §11).
 *
 * Harry, 3 Dec: "lock the area to the club, but maybe naturally the area starts improving if your club becomes
 * richer (would be a nice way to show progression)".
 *
 * The town never changes with the club's fortunes: its streets are its streets (./route.ts townPieces). What
 * changes is how WELL KEPT they are: ../neighbourhood/forCareer.ts upkeepLevel (0..4; 2 = the club where it is
 * listed, +1 a division above, −1 below). Drawn in four clear steps:
 *
 *   0 RUN DOWN   potholes, patched and cracked tarmac, no kerb stones, broken and leaning lamps, litter, bins
 *                spilling bags, boarded shops and to-let boards, ragged hedges, muddy verges, old bangers
 *   1 TIRED      fewer of all that; the odd dark lamp and boarded window
 *   2 KEPT       the street as it always was, with clean kerb stones and a bench or two
 *   3 SMART      fresh dark tarmac, new heritage lamps with flower baskets, benches, planters, street trees,
 *                painted shop fronts with awnings, trimmed hedges, newer cars on the drives
 *
 * Every piece is made of the house look's own parts (lib/star/houseLook: the ground-detail kit's marks, kerb
 * stones and gutters, and the world-space grime laid on the road and the pavements) and the drive's one-draw
 * plain-colour props. Nothing is downloaded and no file is added. Seeded: the same town at the same step looks
 * the same every drive.
 *
 * The look table (UPKEEP) is pure numbers (tests/star/upkeep.mts reads it); `dressStreets` lays the pieces.
 */
import { offsetAt, ROAD_HALF, type Route } from "./route";
import type { GroundKit } from "../houseLook/ground";
import type { DriveCarId } from "./cars";
import { boxSolid, type Solid } from "./walkGround";

export type UpkeepStep = 0 | 1 | 2 | 3;

/** The career's upkeep level (0..4) as one of the four drawn steps. Absent: 2 (kept). */
export function upkeepStep(level?: number | null): UpkeepStep {
  if (level == null || !Number.isFinite(level)) return 2;
  return Math.max(0, Math.min(3, Math.round(level))) as UpkeepStep;
}

export interface UpkeepLook {
  name: string;
  /** The road's colour over its picture (the old road is faded, the new one dark), and the grime laid on it. */
  roadTint: string; roadGrime: number; paveGrime: number; paveTint: string;
  /** Fly-tipped rubbish (an old mattress, a sofa, a fridge) per 100 m of your street. */
  dumped: number;
  /** Per 100 m of road: potholes, patches of other tarmac, cracks and oil stains. */
  potholes: number; patches: number; cracks: number;
  /** Kerb stones along your street (else a gritty gutter and weeds). */
  kerbs: boolean; kerbColour: string;
  /** Per 100 m of pavement: bits of litter; grime stains. */
  litter: number; stains: number;
  /** Lamps: old (rusty, some dark or leaning), plain (as they were), new (black heritage posts with baskets). */
  lamps: "old" | "plain" | "new"; darkLamps: number; leaningLamps: number;
  /** Street furniture, metres apart along your street (0 = none). Bins spill bags below step 2. */
  benchEvery: number; planterEvery: number; binEvery: number; treeEvery: number;
  /** House fronts: share boarded up, share with a to-let board; painted doors and window boxes. */
  boarded: number; toLet: number; painted: boolean;
  /** Shop fronts on the high street: share boarded, share shuttered, share with an awning. */
  shopBoarded: number; shopShutters: number; awnings: number;
  /** Hedges: height of the front-garden and lane hedges (m), their colour; the verges' state; lane bushes. */
  frontHedge: number; laneHedge: number; hedgeTint: string; muddyVerge: number; laneBush: number;
  /** The neighbours' cars on their drives (the light copies), and their paint. */
  parked: DriveCarId[]; paint: string[];
}

export const UPKEEP: Record<UpkeepStep, UpkeepLook> = {
  0: {
    name: "Run down", roadTint: "#f6f1e6", roadGrime: 1, paveGrime: 0.9, paveTint: "#a39d92", dumped: 2.2, potholes: 12, patches: 14, cracks: 22, kerbs: false, kerbColour: "#9d978c",
    litter: 60, stains: 18, lamps: "old", darkLamps: 0.45, leaningLamps: 0.25, benchEvery: 0, planterEvery: 0, binEvery: 55, treeEvery: 0,
    boarded: 0.3, toLet: 0.35, painted: false, shopBoarded: 0.5, shopShutters: 0.3, awnings: 0,
    frontHedge: 1.3, laneHedge: 2.05, hedgeTint: "#b9b98c", muddyVerge: 0.7, laneBush: 0.85,
    parked: ["classic", "hatch", "classic"], paint: ["#6d6a5f", "#7a3b2e", "#3f4a3f"],
  },
  1: {
    name: "Tired", roadTint: "#efede8", roadGrime: 0.8, paveGrime: 0.65, paveTint: "#aea89d", dumped: 0.6, potholes: 4, patches: 7, cracks: 10, kerbs: false, kerbColour: "#aaa498",
    litter: 20, stains: 9, lamps: "plain", darkLamps: 0.2, leaningLamps: 0.05, benchEvery: 0, planterEvery: 0, binEvery: 70, treeEvery: 0,
    boarded: 0.1, toLet: 0.2, painted: false, shopBoarded: 0.2, shopShutters: 0.3, awnings: 0.1,
    frontHedge: 1.1, laneHedge: 1.85, hedgeTint: "#c2cfa2", muddyVerge: 0.35, laneBush: 0.65,
    parked: ["hatch", "family", "classic"], paint: ["#8b8f94", "#2f4c6e", "#6b1f24"],
  },
  2: {
    name: "Kept", roadTint: "#ffffff", roadGrime: 0.55, paveGrime: 0.45, paveTint: "#b9b4aa", dumped: 0, potholes: 0, patches: 1.5, cracks: 2, kerbs: true, kerbColour: "#c3beb3",
    litter: 3, stains: 4, lamps: "plain", darkLamps: 0, leaningLamps: 0, benchEvery: 90, planterEvery: 0, binEvery: 90, treeEvery: 0,
    boarded: 0, toLet: 0.08, painted: false, shopBoarded: 0, shopShutters: 0.12, awnings: 0.3,
    frontHedge: 0.95, laneHedge: 1.7, hedgeTint: "#c9dcb0", muddyVerge: 0, laneBush: 0.5,
    parked: ["family", "suv", "classic"], paint: [],
  },
  3: {
    name: "Smart", roadTint: "#8f9197", roadGrime: 0.2, paveGrime: 0.15, paveTint: "#ccc8c0", dumped: 0, potholes: 0, patches: 0, cracks: 0, kerbs: true, kerbColour: "#e0dcd3",
    litter: 0, stains: 1, lamps: "new", darkLamps: 0, leaningLamps: 0, benchEvery: 40, planterEvery: 32, binEvery: 80, treeEvery: 26,
    boarded: 0, toLet: 0, painted: true, shopBoarded: 0, shopShutters: 0, awnings: 0.8,
    frontHedge: 0.8, laneHedge: 1.3, hedgeTint: "#cfe6ad", muddyVerge: 0, laneBush: 0.2,
    parked: ["suv", "sports", "family"], paint: ["", "", "#e9e6df"],
  },
};

/** A small seeded random (mulberry32). */
export function upkeepRand(seed: number) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A plain-colour box for the drive's one-draw props: size, middle, turn about up, then a tilt about its own x (sloped) or z (leaning). */
export type PropBox = (w: number, h: number, d: number, x: number, y: number, z: number, ry: number, col: string, tilt?: { x?: number; z?: number }) => void;

/** A shop's front on the high street (from the map's buildings): its middle at the foot, the way it faces (out to the road), its width. */
export interface ShopFront { x: number; z: number; out: number; w: number }

export interface DressCtx {
  R: Route;
  step: UpkeepStep;
  seed: number;
  low: boolean;
  box: PropBox;
  /** The ground-detail kit (null: Low quality without it). */
  kit: GroundKit | null;
  solids: Solid[] | null;
  /** Your street, and the high street / lane / compound road, as stretches of the drive's road (s from, s to). */
  street: [number, number][];
  lane: [number, number][];
  /** Kerbs of streets that are not the drive's own (side +1 = on the left going along the run). */
  moreKerbs?: { run: [number, number][]; side: 1 | -1 }[];
  /** Is a side street's mouth within r of (x, z)? (nothing is put across one) */
  mouth: (x: number, z: number, r: number) => boolean;
  /** The houses of your street: x, z, turn (their front faces the road), and which one is yours. */
  houses: number[];
  homeAt: { x: number; z: number } | null;
  shops: ShopFront[];
  /** The club's colours (your front door, the flag by your gate). */
  kit3?: { shirt: string; trim: string };
  /** Out: bushes for planters (x, z, size) and street trees (x, z, height), stood by the drive's own tree cards. */
  bushes: number[];
  trees: number[];
}

const RH = ROAD_HALF;
/** The pavement's top (the drive's raised pavement ribbon). */
const PAVE_Y = 0.12;
const LITTER = ["#eeeeea", "#c23b2e", "#b8bcc2", "#e2b93b", "#5f8f5a", "#3561a0", "#eeeeea", "#d8cfb8"];

/** A point on the house's front face, `lx` along it (+ = the house's own +x) and `out` off it, from its middle. */
function front(x: number, z: number, ry: number, lx: number, out: number): [number, number] {
  const lz = 3.75 + out;
  return [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
}

/**
 * Lay the step's pieces along the drive's road. The lamps of your street come from `lamp` (called by the scene
 * where its lamp posts stand); everything else is laid here.
 */
export function dressStreets(c: DressCtx): void {
  const L = UPKEEP[c.step], r = upkeepRand(c.seed * 131 + c.step * 7 + 3), R = c.R, box = c.box;
  const solid = (s: Solid) => c.solids?.push(s);
  const along = (spans: [number, number][], every: number, f: (s: number) => void) => { for (const [a, b] of spans) for (let s = a + every / 2; s < b - 2; s += every) f(s); };
  const per100 = (spans: [number, number][], n: number, f: (s: number) => void) => { for (const [a, b] of spans) { const k = Math.round(((b - a) / 100) * n); for (let i = 0; i < k; i++) f(a + r() * (b - a)); } };
  const all = [...c.street, ...c.lane];
  // the first stretch of your street, by your own gate, stays tidy (your house is the one thing you keep)
  const nearHome = (x: number, z: number, d = 9) => !!c.homeAt && Math.hypot(x - c.homeAt.x, z - c.homeAt.z) < d;

  // ── 1. the road surface ──
  per100(all, L.potholes, (s) => {
    const p = offsetAt(R, s, (r() < 0.5 ? 1 : -1) * (0.7 + r() * 2.3));
    if (c.mouth(p.x, p.z, 1) || nearHome(p.x, p.z, 4)) return;
    const rad = 0.3 + r() * 0.35;
    // the hole: a ragged dark dish (three turned pieces, so it is never a square), cracks and grit round it
    c.kit?.mark("scuff", p.x, p.z, rad * 3.4, { turn: r() * 6, tint: "#6b665c", opacity: 0.9 });
    c.kit?.mark(r() < 0.5 ? "crack" : "crack2", p.x, p.z, rad * 4.6, { turn: p.h + r(), stretch: 1.5, opacity: 0.95 });
    for (let j = 0; j < 3; j++) box(rad * (1.1 + r() * 0.6), 0.014, rad * (0.8 + r() * 0.5), p.x + (r() - 0.5) * rad * 0.7, 0.0, p.z + (r() - 0.5) * rad * 0.7, r() * 3, j ? "#26272a" : "#1b1c1e");
  });
  per100(all, L.patches, (s) => {
    const p = offsetAt(R, s, (r() - 0.5) * 3.6);
    if (c.mouth(p.x, p.z, 1.5)) return;
    const w = 0.9 + r() * 1.8, l = 1.4 + r() * 3.2, newer = r() < 0.55;
    // a cut-out and filled patch: squarer than wear, a different tarmac (newer and darker, or old and grey), its seams cracking
    box(w, 0.009, l, p.x, 0.0, p.z, p.h + (r() - 0.5) * 0.12, newer ? "#45474b" : "#6e6d69");
    if (r() < 0.5) c.kit?.mark("crack2", p.x, p.z, Math.max(w, l) * 1.1, { turn: p.h, stretch: 1.3, opacity: 0.7 });
  });
  per100(all, L.cracks, (s) => {
    const p = offsetAt(R, s, (r() - 0.5) * 6);
    const k = r();
    c.kit?.mark(k < 0.55 ? (r() < 0.5 ? "crack" : "crack2") : k < 0.8 ? "oil" : "oil2", p.x, p.z, 1.2 + r() * 1.6, { turn: p.h + r() * 6, stretch: k < 0.55 ? 1.6 : 1, opacity: 0.85 });
  });
  // drains and manhole covers: every street has them
  along(c.street, 37, (s) => { const p = offsetAt(R, s, (r() < 0.5 ? 1 : -1) * (RH - 0.35)); if (!c.mouth(p.x, p.z, 1)) c.kit?.mark("grate", p.x, p.z, 0.62, { turn: p.h }); });
  along(all, 71, (s) => { const p = offsetAt(R, s, (r() - 0.5) * 2); c.kit?.mark("manhole", p.x, p.z, 0.9, { turn: p.h, opacity: c.step >= 2 ? 1 : 0.8 }); });

  // ── 2. the kerb: clean kerb stones and a gutter (kept, smart), or a gritty gutter with weeds (run down, tired) ──
  for (const [a, b] of c.street) for (const side of [1, -1] as const) {
    let run: [number, number][] = [];
    const flush = () => {
      if (run.length >= 3) {
        if (L.kerbs) { if (!c.low) c.kit?.kerb(run, { road: side === 1 ? -1 : 1, colour: L.kerbColour, w: 0.16, h: 0.14, gutter: c.step === 3 ? 0.3 : 0.38 }); }
        else { c.kit?.path(run, { kind: "gutter", width: 0.5, smooth: false, tint: c.step === 0 ? "#bdb6a4" : "#ffffff" }); if (c.step === 0) c.kit?.edge(run, { side: side === 1 ? 1 : -1, width: 0.35, tint: "#9aa57a" }); }
      }
      run = [];
    };
    for (let s = a; s <= b; s += 1) {
      const p = offsetAt(R, s, side * (RH - 0.02));
      if (c.mouth(p.x, p.z, 1.2)) { flush(); continue; }
      run.push([p.x, p.z]);
    }
    flush();
  }
  // the street behind your gate has the same kerbs (./roadSkin.ts)
  for (const k of c.moreKerbs ?? []) if (k.run.length >= 3) {
    if (L.kerbs) { if (!c.low) c.kit?.kerb(k.run, { road: k.side === 1 ? -1 : 1, colour: L.kerbColour, w: 0.16, h: 0.14, gutter: c.step === 3 ? 0.3 : 0.38 }); }
    else c.kit?.path(k.run, { kind: "gutter", width: 0.5, smooth: false, tint: c.step === 0 ? "#bdb6a4" : "#ffffff" });
  }
  // muddy, rutted verges on the lane (run down)
  if (L.muddyVerge > 0) for (const [a, b] of c.lane) for (const side of [1, -1]) {
    for (let s = a; s < b; s += 9) {
      if (r() > L.muddyVerge) continue;
      const len = 4 + r() * 8, pts: [number, number][] = [];
      for (let q = s; q <= Math.min(b, s + len); q += 1) { const p = offsetAt(R, q, side * (RH + 0.45 + r() * 0.08)); pts.push([p.x, p.z]); }
      if (pts.length >= 3 && !c.mouth(pts[0][0], pts[0][1], 2)) c.kit?.path(pts, { kind: r() < 0.6 ? "dirt" : "worn", width: 0.8 + r() * 0.5, fade: 1.2 });
    }
  }

  // ── 3. the pavements: stains, litter ──
  per100(c.street, L.stains, (s) => {
    const side = r() < 0.5 ? 1 : -1, p = offsetAt(R, s, side * (RH + 0.4 + r() * 1.5));
    if (c.mouth(p.x, p.z, 1)) return;
    const k = r();
    c.kit?.mark(k < 0.4 ? "rain" : k < 0.7 ? "scuff" : k < 0.85 ? "oil2" : "crack2", p.x, p.z, 0.7 + r() * 1.1, { turn: r() * 6, y: PAVE_Y + 0.012, opacity: 0.8 });
  });
  const bit = (x: number, y: number, z: number) => {
    const k = Math.floor(r() * LITTER.length), col = LITTER[k];
    if (k === 1 || k === 2) box(0.08, 0.08, 0.15, x, y + 0.04, z, r() * 6, col);             // a can on its side
    else if (k === 4) box(0.09, 0.09, 0.3, x, y + 0.045, z, r() * 6, col);                    // a bottle
    else box(0.22 + r() * 0.2, 0.015, 0.16 + r() * 0.18, x, y + 0.008, z, r() * 6, col);     // paper, a crisp packet
  };
  per100(c.street, L.litter, (s) => {
    const side = r() < 0.5 ? 1 : -1, off = r();
    // in the gutter, on the pavement, or under the front hedge
    const o = off < 0.4 ? RH - 0.25 - r() * 0.3 : off < 0.85 ? RH + 0.3 + r() * 1.7 : RH + 2.0;
    const p = offsetAt(R, s, side * o);
    if (c.mouth(p.x, p.z, 0.6) || nearHome(p.x, p.z, 5)) return;
    bit(p.x, o > RH ? PAVE_Y : 0, p.z);
  });
  // fly-tipping against the front hedges: an old mattress, a sofa, a fridge on its side
  per100(c.street, L.dumped, (s) => {
    const side = r() < 0.5 ? 1 : -1, p = offsetAt(R, s, side * (RH + 1.7));
    if (c.mouth(p.x, p.z, 2.5) || nearHome(p.x, p.z, 10)) return;
    const k = r(), ry = p.h + (r() - 0.5) * 0.5;
    if (k < 0.4) { box(1.9, 0.9, 0.2, p.x, PAVE_Y + 0.47, p.z, ry, "#d9d2c0", { z: side * 0.25 }); box(0.6, 0.5, 0.02, p.x, PAVE_Y + 0.5, p.z, ry, "#b89f6a", { z: side * 0.25 }); }
    else if (k < 0.75) { box(1.8, 0.42, 0.8, p.x, PAVE_Y + 0.21, p.z, ry, "#6e4a3a"); box(1.8, 0.45, 0.2, p.x - Math.cos(ry) * 0, PAVE_Y + 0.62, p.z, ry, "#6e4a3a"); box(0.2, 0.3, 0.8, p.x + Math.sin(ry + Math.PI / 2) * 0.8, PAVE_Y + 0.55, p.z + Math.cos(ry + Math.PI / 2) * 0.8, ry, "#5e3e30"); }
    else box(0.65, 0.7, 1.5, p.x, PAVE_Y + 0.35, p.z, ry, "#e8e8e4");
    solid(boxSolid(p.x, p.z, 0.5, 0.95, ry));
  });
  per100(c.lane, L.litter * 0.35, (s) => { const side = r() < 0.5 ? 1 : -1, p = offsetAt(R, s, side * (RH + 0.3 + r() * 0.9)); if (!c.mouth(p.x, p.z, 0.6)) bit(p.x, 0, p.z); });

  // ── 4. street furniture: bins, benches, planters, street trees (your street, the house side of the pavement) ──
  const spot = (s: number, side: number, off: number) => { const p = offsetAt(R, s, side * off); return c.mouth(p.x, p.z, 1.8) || nearHome(p.x, p.z, 6) ? null : p; };
  if (L.binEvery) along(c.street, L.binEvery, (s) => {
    const side = Math.floor(s / L.binEvery) % 2 ? 1 : -1, p = spot(s + 3, side, RH + 0.55); if (!p) return;
    const col = c.step === 3 ? "#1d2227" : "#2f4a38";
    box(0.5, 0.95, 0.5, p.x, PAVE_Y + 0.475, p.z, p.h, col);
    box(0.56, 0.06, 0.56, p.x, PAVE_Y + 0.98, p.z, p.h, c.step === 3 ? "#b99a4a" : "#24392b");
    solid({ k: "circle", x: p.x, z: p.z, r: 0.32 });
    if (c.step <= 1) {
      // full: black bags round it, a split one, litter blown off
      const n = c.step === 0 ? 3 : 1;
      for (let i = 0; i < n; i++) { const q = offsetAt(R, s + 3 + (i - 1) * 0.55, side * (RH + 0.6 + r() * 0.5)); box(0.5, 0.42 + r() * 0.12, 0.42, q.x, PAVE_Y + 0.22, q.z, r() * 3, "#17181a"); }
      for (let i = 0; i < 4 + c.step * -2; i++) { const q = offsetAt(R, s + 3 + (r() - 0.5) * 3, side * (RH + 0.3 + r() * 1.6)); bit(q.x, PAVE_Y, q.z); }
    }
  });
  if (L.benchEvery) along(c.street, L.benchEvery, (s) => {
    const side = Math.floor(s / L.benchEvery) % 2 ? -1 : 1, p = spot(s, side, RH + 1.75); if (!p) return;
    // facing the road: the seat, its back on the house side, two iron ends
    const face = p.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    const [ox, oz] = [Math.sin(face), Math.cos(face)];
    const wood = c.step === 3 ? "#7a4d2c" : "#8a6a4a", iron = c.step === 3 ? "#1d2227" : "#3c4146";
    box(1.7, 0.06, 0.44, p.x, PAVE_Y + 0.45, p.z, face, wood);
    box(1.7, 0.36, 0.05, p.x - ox * 0.22, PAVE_Y + 0.72, p.z - oz * 0.22, face, wood);
    for (const e of [-0.78, 0.78]) box(0.06, 0.5, 0.46, p.x + Math.cos(face) * e, PAVE_Y + 0.25, p.z - Math.sin(face) * e, face, iron);
    solid(boxSolid(p.x, p.z, 0.85, 0.3, p.h));
  });
  if (L.planterEvery) along([...c.street, ...c.lane.slice(0, 1)], L.planterEvery, (s) => {
    const side = Math.floor(s / L.planterEvery) % 2 ? 1 : -1;
    const onStreet = c.street.some(([a, b]) => s >= a && s <= b);
    const p = spot(s + 7, side, onStreet ? RH + 0.65 : RH + 1.6); if (!p) return;
    const y0 = onStreet ? PAVE_Y : 0;
    box(1.2, 0.5, 0.55, p.x, y0 + 0.25, p.z, p.h, "#8e8b84");
    box(1.26, 0.05, 0.61, p.x, y0 + 0.52, p.z, p.h, "#a9a59c");
    box(1.1, 0.04, 0.45, p.x, y0 + 0.5, p.z, p.h, "#3b2c20");
    c.bushes.push(p.x, p.z, 1.05);
    solid(boxSolid(p.x, p.z, 0.3, 0.62, p.h));
  });
  if (L.treeEvery) along(c.street, L.treeEvery, (s) => {
    const side = Math.floor(s / L.treeEvery) % 2 ? -1 : 1, p = spot(s + 12, side, RH + 1.0); if (!p) return;
    // a young street tree in a grille
    box(0.9, 0.02, 0.9, p.x, PAVE_Y + 0.01, p.z, p.h, "#2c2f33");
    box(0.06, 1.4, 0.06, p.x + 0.18, PAVE_Y + 0.7, p.z, p.h, "#6b5a45");
    c.trees.push(p.x, p.z, 6.5 + r() * 1.5);
    solid({ k: "circle", x: p.x, z: p.z, r: 0.3 });
  });

  // ── 5. house fronts: boards over the windows, to-let boards, painted doors and window boxes; yours in the club's colours ──
  const H = c.houses;
  for (let i = 0; i < H.length; i += 3) {
    const x = H[i], z = H[i + 1], ry = H[i + 2];
    const mine = !!c.homeAt && Math.hypot(x - c.homeAt.x, z - c.homeAt.z) < 16 && i === 0;
    const n = i / 3, k3 = r();
    // fixed patterns (not dice), so a run-down street always shows its boarded houses and boards near you
    const k = c.step === 0 ? (n % 3 === 1 ? 0 : 1) : c.step === 1 ? (n % 6 === 4 ? 0 : 1) : 1;
    const k2 = c.step === 0 ? (n % 3 === 2 || n % 5 === 0 ? 0 : 1) : c.step === 1 ? (n % 4 === 1 ? 0 : 1) : c.step === 2 ? (n % 11 === 7 ? 0 : 1) : 1;
    const at = (lx: number, out: number) => front(x, z, ry, lx, out);
    if (mine) {
      if (c.kit3) {
        // your front door in the club's colour, a flag by the path in its colours (the house is re-skinned per club)
        const [dx, dz] = at(1.98, 0.03); box(1.5, 2.1, 0.05, dx, 1.29, dz, ry, c.kit3.shirt);
        const [fx, fz] = at(-3.4, 4.4); box(0.06, 2.4, 0.06, fx, 1.2, fz, ry, "#e9e6df");
        const [gx, gz] = at(-3.0, 4.4); box(0.75, 0.48, 0.03, gx, 2.1, gz, ry, c.kit3.shirt); box(0.75, 0.12, 0.035, gx, 1.92, gz, ry, c.kit3.trim);
        solid({ k: "circle", x: fx, z: fz, r: 0.1 });
      }
      continue;
    }
    if (k < 0.5 && L.boarded > 0) {
      // boarded up: plywood over the ground floor's window, the door and one window up
      for (const [lx, ly, w, h] of [[-1.76, 1.6, 2.8, 1.55], [1.98, 1.3, 1.6, 2.2], [-1.93, 4.18, 2.45, 1.4], [1.89, 4.18, 2.45, 1.4]] as const) {
        const [bx, bz] = at(lx, 0.04); box(w, h, 0.04, bx, ly, bz, ry, k3 < 0.5 ? "#b58f5c" : "#a3835a");
      }
    } else if (L.painted) {
      const doors = ["#1f3a5c", "#6b1f24", "#1f5c46", "#2b2b2f", "#c49a2c", "#5b3f6b"];
      const [dx, dz] = at(1.98, 0.03); box(1.5, 2.1, 0.05, dx, 1.29, dz, ry, doors[Math.floor(k3 * doors.length)]);
      // a window box of flowers under the ground floor's window
      const [wx, wz] = at(-1.76, 0.18); box(2.6, 0.22, 0.3, wx, 0.76, wz, ry, "#5a4632");
      for (let f = 0; f < 6; f++) { const [qx, qz] = at(-2.88 + f * 0.45, 0.2); box(0.3, 0.2, 0.22, qx, 0.96, qz, ry + f, f % 2 ? "#d65a8a" : "#4f8a3a"); }
    }
    if (k2 < 0.5 && L.toLet > 0) {
      // an estate agent's board on a post in the front garden: white, a red band (no name on it)
      const [px, pz] = at(-3.2, 4.4), tilt = c.step === 0 && k3 < 0.4 ? 0.22 : 0;
      box(0.08, 2.3, 0.08, px, 1.15, pz, ry, "#e7e4dc", { z: tilt });
      const [sx, sz] = at(-3.2 + tilt * 1.7, 4.4);
      box(0.9, 0.62, 0.03, sx, 2.05, sz, ry, "#f3f2ee", { z: tilt });
      box(0.9, 0.16, 0.035, sx, 1.83, sz, ry, "#c8322b", { z: tilt });
      solid({ k: "circle", x: px, z: pz, r: 0.08 });
    }
  }

  // ── 6. shop fronts on the high street: boarded, shuttered, or painted with an awning ──
  for (const f of c.shops) {
    const k = r(), w = Math.min(7, f.w * 0.8);
    const [ox, oz] = [Math.sin(f.out), Math.cos(f.out)];
    const ry = f.out;
    const P = (out: number) => [f.x + ox * out, f.z + oz * out] as const;
    if (k < L.shopBoarded) {
      const [x, z] = P(0.05); box(w, 2.7, 0.05, x, 1.35, z, ry, r() < 0.5 ? "#b58f5c" : "#9f8059");
      if (r() < 0.7) { const [x2, z2] = P(0.08); box(1.3, 0.75, 0.03, x2 + Math.cos(ry) * w * 0.25, 3.4, z2 - Math.sin(ry) * w * 0.25, ry, "#f3f2ee"); box(1.3, 0.18, 0.035, x2 + Math.cos(ry) * w * 0.25, 3.1, z2 - Math.sin(ry) * w * 0.25, ry, "#c8322b"); }
    } else if (k < L.shopBoarded + L.shopShutters) {
      // a roller shutter, pulled down: grey slats, its box at the top
      for (let y = 0.15; y < 2.6; y += 0.3) { const [x, z] = P(0.05); box(w, 0.26, 0.04, x, y + 0.13, z, ry, y % 0.6 < 0.3 ? "#8d9196" : "#7c8086"); }
      const [x, z] = P(0.14); box(w + 0.1, 0.32, 0.24, x, 2.8, z, ry, "#6b6f74");
    } else if (k < L.shopBoarded + L.shopShutters + L.awnings) {
      // a canvas awning, sloping out over the pavement, its valance in white
      const cols = ["#b8322b", "#1f5c46", "#24486e", "#d39a2c", "#6b2f5c"], col = cols[Math.floor(r() * cols.length)];
      const [x, z] = P(0.62); box(w, 0.05, 1.3, x, 3.05, z, ry, col, { x: 0.38 });
      const [x2, z2] = P(1.24); box(w, 0.22, 0.03, x2, 2.7, z2, ry, "#f1efe8");
      if (c.step === 3) { const [x3, z3] = P(0.7); box(0.9, 0.42, 0.42, x3 + Math.cos(ry) * (w / 2 - 0.4), PAVE_Y + 0.21, z3 - Math.sin(ry) * (w / 2 - 0.4), ry, "#8e8b84"); c.bushes.push(x3 + Math.cos(ry) * (w / 2 - 0.4), z3 - Math.sin(ry) * (w / 2 - 0.4), 0.8); }
    }
  }
}

/**
 * One lamp post of your street, as this step has it (the scene calls this where its lamp posts stand: `lp` on
 * the kerb, `arm` over the road's edge, `h` the road's heading there, `side` +1 left, −1 right).
 */
export function lampPost(box: PropBox, step: UpkeepStep, rnd: () => number, lp: { x: number; z: number; h: number }, arm: { x: number; z: number }, side: number): void {
  const L = UPKEEP[step];
  const k = rnd(), k2 = rnd();
  if (L.lamps === "new") {
    // a black heritage post on a plinth, a bigger lantern, a basket of flowers on every other one
    box(0.3, 0.5, 0.3, lp.x, 0.25, lp.z, lp.h, "#1d2227");
    box(0.15, 5.2, 0.15, lp.x, 2.6, lp.z, lp.h, "#1d2227");
    box(0.9, 0.09, 0.1, arm.x, 5.15, arm.z, lp.h, "#1d2227");
    box(0.5, 0.18, 0.3, arm.x - Math.cos(lp.h) * side * 0.3, 5.05, arm.z + Math.sin(lp.h) * side * 0.3, lp.h, "#fff3cf");
    box(0.56, 0.06, 0.36, arm.x - Math.cos(lp.h) * side * 0.3, 5.17, arm.z + Math.sin(lp.h) * side * 0.3, lp.h, "#1d2227");
    if (k < 0.5) { box(0.46, 0.34, 0.46, lp.x, 3.6, lp.z, lp.h + 0.6, "#4f8a3a"); box(0.36, 0.14, 0.36, lp.x, 3.84, lp.z, lp.h, "#d65a8a"); }
    return;
  }
  const post = L.lamps === "old" ? "#5b5048" : "#4a4f55";
  if (k < L.leaningLamps) {
    // knocked by a car, leaning out of true, its arm and lamp gone
    box(0.12, 5.2, 0.12, lp.x, 2.55, lp.z, lp.h, post, { z: side * (0.1 + k2 * 0.08) });
    return;
  }
  box(0.12, 5.2, 0.12, lp.x, 2.6, lp.z, lp.h, post);
  // the arm reaches out over the road (it lay along it, so the lamp hung in the air beside the post)
  box(0.9, 0.1, 0.12, arm.x, 5.15, arm.z, lp.h, post);
  box(0.5, 0.07, 0.24, arm.x - Math.cos(lp.h) * side * 0.3, 5.16, arm.z + Math.sin(lp.h) * side * 0.3, lp.h, post);
  const dark = k < L.leaningLamps + L.darkLamps;
  // a dark lamp: its glass smashed, the head grey; a third of them lost their head altogether
  if (dark && k2 < 0.33) return;
  box(0.42, 0.07, 0.18, arm.x - Math.cos(lp.h) * side * 0.3, 5.09, arm.z + Math.sin(lp.h) * side * 0.3, lp.h, dark ? "#3b3d40" : "#f3efd8");
}
