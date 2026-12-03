/**
 * THE PLACES ON THE MAP (free driving and the mini-map, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md).
 *
 * Harry, 3 Dec: "There's no map in the top right like a GTA or a Zelda … if a story leads to something,
 * follow through."
 *
 * Every place you can drive to, with the BAY you stop in to get out. Always there: your house, the training
 * ground, the high street (the shop, the showroom, the boutique, the barber), the casino, the stadium. Then
 * the places a story has opened for THIS career (../life/unlocks.ts: the kart track, the cage pitch, the rec,
 * your mural, your statue), each at a fixed spot of the map, and a flag on the place a story wants you at now.
 *
 * `built` says the truth: true = getting out there opens a real 3D place; false = you can drive there and
 * stop, and the card says "Not built yet". Pure: no three.js, no React.
 */
import { at, offsetAt, LANE, ROAD_HALF, type Route } from "./route";
import type { RoadNet } from "./freeRoads";

export type MapPlaceId =
  | "home" | "compound" | "highstreet" | "casino" | "stadium"
  | "kart-track" | "cage-pitch" | "the-rec" | "town-mural" | "statue-plinth";

export interface MapPlace {
  id: MapPlaceId;
  name: string;
  /** One or two letters on the map's marker. */
  mark: string;
  colour: string;
  /** Where you stop: the middle of the bay and the way the road runs there. */
  x: number; z: number; h: number;
  /** Getting out here opens a real 3D place. */
  built: boolean;
  /** One plain line for the map's card. */
  line: string;
  /** A story opened it (not one of the always-there five). */
  unlocked?: boolean;
  /** A story wants you here now. */
  wanted?: boolean;
}

/** The unlock ids (../life/unlocks.ts) that are places on the map. */
export const MAP_UNLOCKS: MapPlaceId[] = ["kart-track", "cage-pitch", "the-rec", "town-mural", "statue-plinth"];

/** You are "in the bay" this near its middle (m), and stopped under this speed (m/s). */
export const BAY_R = 4.2;
export const BAY_STOP_V = 0.6;

const INFO: Record<MapPlaceId, { name: string; mark: string; colour: string; line: string; built: boolean }> = {
  home: { name: "Your house", mark: "H", colour: "#38bdf8", line: "Park outside and walk in through your garden gate.", built: true },
  compound: { name: "Training ground", mark: "T", colour: "#facc15", line: "The club's training ground: the barrier, your bay, the gym.", built: true },
  highstreet: { name: "High street", mark: "S", colour: "#f472b6", line: "The shop, the car showroom, the boutique and the barber.", built: true },
  casino: { name: "Casino", mark: "C", colour: "#a78bfa", line: "The casino, at the end of the road off the roundabout.", built: true },
  stadium: { name: "Stadium", mark: "G", colour: "#fb923c", line: "Not built yet: you can drive to the ground, there is no car park to get out in.", built: false },
  "kart-track": { name: "Your kart track", mark: "K", colour: "#34d399", line: "Not built yet as a place to drive into. The karting itself is in your stories.", built: false },
  "cage-pitch": { name: "The cage pitch", mark: "P", colour: "#34d399", line: "Not built yet as a place to drive into. The cage itself is in your stories.", built: false },
  "the-rec": { name: "The rec", mark: "R", colour: "#34d399", line: "Not built yet: the council pitch has a spot on the map, nothing to walk into.", built: false },
  "town-mural": { name: "Your mural", mark: "M", colour: "#34d399", line: "Not built yet: the wall has a spot on the map, the painting is not on it.", built: false },
  "statue-plinth": { name: "Your statue", mark: "U", colour: "#34d399", line: "Not built yet: it will stand outside the ground.", built: false },
};

export interface MapPlaceOpts {
  /** The middle of the high street's shops (the world map's "shop" place), if the map has one. */
  shops?: { x: number; z: number }[];
  /** Unlock ids this career has (only the MAP_UNLOCKS ones matter). */
  unlocked?: Iterable<string>;
  /** The place a story wants you at now. */
  wanted?: MapPlaceId | null;
  /** The map's seed (which dead end each story place gets). */
  seed?: number;
  /** This build has no casino (the packed phone app). */
  noCasino?: boolean;
}

/** Your garden gate along your street (./scene.ts GATE_S). */
const GATE_S = 6;
/** The compound's bay: this far before its way in, on your side of the road. */
export const COMPOUND_BAY_BEFORE = 14;

export function mapPlaces(R: Route, net: RoadNet, o: MapPlaceOpts = {}): MapPlace[] {
  const out: MapPlace[] = [];
  const add = (id: MapPlaceId, x: number, z: number, h: number, extra: Partial<MapPlace> = {}) => {
    const k = net.clamp(x, z);
    out.push({ id, ...INFO[id], x: k.x, z: k.z, h, ...extra });
  };
  const kerb = ROAD_HALF - 1.25;
  // your house: the kerb by your gate (the first house on the left)
  { const p = offsetAt(R, GATE_S - 3, LANE); add("home", p.x, p.z, p.h); }
  // the training ground: the left kerb of the compound road, just before its way in
  { const p = offsetAt(R, R.gateS - COMPOUND_BAY_BEFORE, kerb); add("compound", p.x, p.z, p.h); }
  // the high street: the kerb nearest the shops (or the middle of the road out of the roundabout)
  {
    const link = R.pts.filter((p) => p.kind === "link");
    let s = link.length ? link[Math.floor(link.length / 2)].s : R.length * 0.3;
    if (o.shops?.length) {
      const cx = o.shops.reduce((a, b) => a + b.x, 0) / o.shops.length, cz = o.shops.reduce((a, b) => a + b.z, 0) / o.shops.length;
      let best = Infinity;
      for (const p of R.pts) { if (p.kind !== "link" && p.kind !== "lane") continue; const d = Math.hypot(p.x - cx, p.z - cz); if (d < best) { best = d; s = p.s; } }
    }
    const p = offsetAt(R, s, kerb); add("highstreet", p.x, p.z, p.h);
  }
  // the roundabout's other two roads: the stadium on the first, the casino on the second (worldMap.ts places)
  {
    const I = R.island, rs = R.pts.find((p) => p.kind === "roundabout");
    if (rs) [Math.PI / 2, -Math.PI / 2].forEach((a, i) => {
      const hh = rs.h + a, d = I.ringOuter + 31;
      const id: MapPlaceId = i === 0 ? "stadium" : "casino";
      if (id === "casino" && o.noCasino) return;
      // on the left of the road as you drive out to it
      add(id, I.x + Math.sin(hh) * d + Math.cos(hh) * LANE, I.z + Math.cos(hh) * d - Math.sin(hh) * LANE, hh);
    });
  }
  // ── the places a story opened ──
  const have = new Set<string>(o.unlocked ?? []);
  if (o.wanted) have.add(o.wanted);
  const ends = net.deadEnds().filter((e) => e.far > 30).sort((a, b) => a.x * 7.13 + a.z - (b.x * 7.13 + b.z));
  const taken = new Set<number>();
  const endFor = (n: number) => {
    if (!ends.length) return null;
    let i = ((o.seed ?? 1) * 31 + n * 17) % ends.length;
    for (let k = 0; k < ends.length && taken.has(i); k++) i = (i + 1) % ends.length;
    taken.add(i);
    return ends[i];
  };
  MAP_UNLOCKS.forEach((id, n) => {
    if (!have.has(id)) return;
    if (id === "town-mural") { const p = offsetAt(R, R.gateS - 78, kerb); add(id, p.x, p.z, p.h, { unlocked: true }); return; }
    if (id === "statue-plinth") { const st = out.find((p) => p.id === "stadium"); if (st) add(id, st.x - Math.sin(st.h) * 24 - Math.cos(st.h) * LANE * 2, st.z - Math.cos(st.h) * 24 + Math.sin(st.h) * LANE * 2, st.h, { unlocked: true }); return; }
    const e = endFor(n);
    if (e) add(id, e.x + Math.sin(e.h) * 3, e.z + Math.cos(e.h) * 3, e.h, { unlocked: true });
    else { const p = offsetAt(R, at(R, R.gateS - 120 - n * 30).s, kerb); add(id, p.x, p.z, p.h, { unlocked: true }); }
  });
  if (o.wanted) for (const p of out) if (p.id === o.wanted) p.wanted = true;
  return out;
}

/** A story beat's place word ("compound:canteen", "home:sofa", "town:cage-pitch" …) → the place on the map. */
export function mapPlaceForWord(word: string): MapPlaceId | null {
  const w = word.toLowerCase();
  if (/cage/.test(w)) return "cage-pitch";
  if (/kart/.test(w)) return "kart-track";
  if (/\brec\b|park-pitch/.test(w)) return "the-rec";
  if (/mural/.test(w)) return "town-mural";
  if (/^home|^house|garden/.test(w)) return "home";
  if (/^(compound|club|training)/.test(w)) return "compound";
  if (/^(stadium|ground)/.test(w)) return "stadium";
  if (/casino/.test(w)) return "casino";
  if (/^town|street|shop|cafe|barber|pub/.test(w)) return "highstreet";
  return null;
}

/** Which bay you are in (stopped, inside its circle), or null. */
export function bayAt(places: MapPlace[], x: number, z: number, v: number): MapPlace | null {
  if (Math.abs(v) > BAY_STOP_V) return null;
  for (const p of places) if (Math.hypot(p.x - x, p.z - z) <= BAY_R) return p;
  return null;
}
