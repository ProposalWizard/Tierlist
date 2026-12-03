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
 * PLACES AS DATA (3 Dec 2026): what a place is comes from the registry (./placeDefs.ts), and a story can add
 * one: for good (an unlock) or for a while (a mission with a deadline: `temp`). Each gets a spot of the KIND its
 * definition asks for (a dead end, the main road, by the roundabout, the edge of the map), picked from the
 * map's seed: the same spot every drive, never in another place's bay.
 *
 * `built` says the truth: true = getting out there opens something real; false = you can drive there and
 * stop, and the card says "Not built yet". Pure: no three.js, no React.
 */
import { at, offsetAt, LANE, ROAD_HALF, type Route } from "./route";
import type { RoadNet } from "./freeRoads";
import { PLACE_DEF_BY_ID, UNLOCK_PLACES, placeDefOf, placeForUnlock, type InlinePlaceDef, type PlaceDef, type PlaceIconId, type PlaceModelId, type PlaceOpens } from "./placeDefs";

/** A place's key on the map. The always-there and unlocked places use their definition's id; a story's
 *  temporary place has its own key (so two stories can each put a studio on the map). */
export type MapPlaceId = string;

export interface MapPlace {
  id: MapPlaceId;
  /** Its definition (./placeDefs.ts). */
  def: string;
  name: string;
  icon: PlaceIconId;
  model: PlaceModelId;
  colour: string;
  /** Where you stop: the middle of the bay and the way the road runs there. */
  x: number; z: number; h: number;
  /** Where its model stands on the 3D map (./map3d.ts), off the road and clear of the other places. */
  mx?: number; mz?: number;
  /** Getting out here opens something real. */
  built: boolean;
  /** What opens (null: not built yet). */
  opens: PlaceOpens | null;
  /** One plain line for the map's card. */
  line: string;
  /** A story opened it (not one of the always-there five). */
  unlocked?: boolean;
  /** A story wants you here now. */
  wanted?: boolean;
  /** A TEMPORARY place (a mission): when you must be there by, and how long is left, in words. */
  temp?: { by: string; left: string };
  /** New since you last looked at the map: the full map shows it rising out of the board. */
  fresh?: boolean;
  /** Its mission is over: the full map shows it sinking back into the board, then it is gone. It has no bay. */
  gone?: boolean;
  /** The town it was built in (the club's slug): ../life/mapMissions.ts. */
  town?: string;
  /** TOWNS (3 Dec 2026, ../towns/fog.ts): you have not been past it yet; the map shows a grey "?" (set by the screen). */
  unknown?: boolean;
  /** The colours its model is painted in on the 3D map, if not its own (the training ground: the club's kit). */
  accent?: { main: string; trim: string };
}

/** One more place for this drive's map: a definition (by id, or a story's own), and what this career adds. */
export interface PlacedInput {
  def: string | InlinePlaceDef | PlaceDef;
  /** Its key on the map (default: the definition's id). */
  key?: string;
  name?: string;
  line?: string;
  /** What opens when you get out (default: the definition's). */
  opens?: PlaceOpens | null;
  temp?: { by: string; left: string };
  fresh?: boolean;
  gone?: boolean;
  wanted?: boolean;
  /** Opened for good by a story. */
  unlocked?: boolean;
  town?: string;
}

/** The unlock ids (../life/unlocks.ts) that are places on the map (./placeDefs.ts `unlock`). */
export const MAP_UNLOCKS: MapPlaceId[] = UNLOCK_PLACES.map((d) => d.unlock!);

/** You are "in the bay" this near its middle (m), and stopped under this speed (m/s). */
export const BAY_R = 4.2;
export const BAY_STOP_V = 0.6;
/** Two bays are never nearer than this (m). */
export const BAY_APART = 16;

export interface MapPlaceOpts {
  /** The middle of the high street's shops (the world map's "shop" place), if the map has one. */
  shops?: { x: number; z: number }[];
  /** Unlock ids this career has (only the MAP_UNLOCKS ones matter). */
  unlocked?: Iterable<string>;
  /** The place a story wants you at now. */
  wanted?: MapPlaceId | null;
  /** More places for this map: a story's temporary place, a place new this drive, one that has just ended. */
  extra?: PlacedInput[];
  /** Keys of places that are new since the map was last looked at. */
  fresh?: Iterable<string>;
  /** The map's seed (which spot each story place gets). */
  seed?: number;
  /** This build has no casino (the packed phone app). */
  noCasino?: boolean;
  /** The club's kit (towns, 3 Dec 2026): the training ground's model on the 3D map is painted in it. */
  kit?: { shirt: string; trim: string };
}

/** Your garden gate along your street (./scene.ts GATE_S). */
const GATE_S = 6;
/** The compound's bay: this far before its way in, on your side of the road. */
export const COMPOUND_BAY_BEFORE = 14;

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export function mapPlaces(R: Route, net: RoadNet, o: MapPlaceOpts = {}): MapPlace[] {
  const out: MapPlace[] = [];
  const seed = o.seed ?? 1;
  const fresh = new Set<string>(o.fresh ?? []);
  const put = (def: PlaceDef, x: number, z: number, h: number, extra: Partial<MapPlace> = {}) => {
    const k = net.clamp(x, z);
    const opens = extra.opens !== undefined ? extra.opens : def.opens;
    const id = extra.id ?? def.id;
    out.push({ id, def: def.id, name: def.name, icon: def.icon, model: def.model, colour: def.colour, line: def.line, x: k.x, z: k.z, h, ...extra, opens, built: !!opens, ...(fresh.has(id) ? { fresh: true } : {}) });
  };
  const add = (id: string, x: number, z: number, h: number, extra: Partial<MapPlace> = {}) => put(PLACE_DEF_BY_ID.get(id)!, x, z, h, extra);
  const kerb = ROAD_HALF - 1.25;
  // (a place that has ended still holds its spot: it is on the board until it has been seen to leave)
  const clear = (x: number, z: number) => out.every((p) => Math.hypot(p.x - x, p.z - z) >= BAY_APART);
  // your house: the kerb by your gate (the first house on the left)
  // (towns v2: its front door on the 3D map in the club's colour, as the drive paints it)
  { const p = offsetAt(R, GATE_S - 3, LANE); add("home", p.x, p.z, p.h, o.kit && R.town != null ? { accent: { main: PLACE_DEF_BY_ID.get("home")!.colour, trim: o.kit.shirt } } : {}); }
  // the training ground: the left kerb of the compound road, just before its way in
  { const p = offsetAt(R, R.gateS - COMPOUND_BAY_BEFORE, kerb); add("compound", p.x, p.z, p.h, o.kit ? { accent: { main: o.kit.shirt, trim: o.kit.trim } } : {}); }
  // the high street: the kerb nearest the shops (or the middle of the road out of the roundabout)
  {
    const link = R.pts.filter((p) => p.kind === "link");
    let s = link.length ? link[Math.floor(link.length / 2)].s : R.length * 0.3;
    if (o.shops?.length) {
      const cx = o.shops.reduce((a, b) => a + b.x, 0) / o.shops.length, cz = o.shops.reduce((a, b) => a + b.z, 0) / o.shops.length;
      let best = Infinity;
      for (const p of R.pts) { if (p.kind !== "link" && p.kind !== "lane") continue; const d = Math.hypot(p.x - cx, p.z - cz); if (d < best) { best = d; s = p.s; } }
    }
    // a town of its own (towns v2) has its shops on the left or the right of the road, from its seed
    const right = R.town != null && (hash(`hs${R.town}`) & 1) === 1;
    const p = offsetAt(R, s, right ? -kerb : kerb); add("highstreet", p.x, p.z, right ? p.h + Math.PI : p.h);
  }
  // the roundabout's other two roads: the stadium on the first, the casino on the second (worldMap.ts places);
  // a town of its own (towns v2, ./route.ts townPieces) picks which is which from its seed
  {
    const I = R.island;
    const swap = R.town != null && (hash(`arms${R.town}`) & 1) === 1;
    (R.arms ?? []).forEach((hh, i) => {
      const d = I.ringOuter + 31;
      const id = (i === 0) !== swap ? "stadium" : "casino";
      if (id === "casino" && o.noCasino) return;
      // on the left of the road as you drive out to it
      add(id, I.x + Math.sin(hh) * d + Math.cos(hh) * LANE, I.z + Math.cos(hh) * d - Math.sin(hh) * LANE, hh);
    });
  }

  // ── the kinds of spot a place can get: each a list of candidates, the seed and the place's key pick one ──
  const ends = net.deadEnds().filter((e) => e.far > 30).sort((a, b) => a.x * 7.13 + a.z - (b.x * 7.13 + b.z));
  const midX = (net.bounds[0] + net.bounds[2]) / 2, midZ = (net.bounds[1] + net.bounds[3]) / 2;
  type Cand = { x: number; z: number; h: number };
  const endCand = (e: { x: number; z: number; h: number }): Cand => ({ x: e.x + Math.sin(e.h) * 3, z: e.z + Math.cos(e.h) * 3, h: e.h });
  /** A kerb of the drive's own road at `s`: the left one, or the right one (then the place stands on the right). */
  const kerbCand = (s: number, right: boolean): Cand => { const p = offsetAt(R, s, right ? -kerb : kerb); return { x: p.x, z: p.z, h: right ? p.h + Math.PI : p.h }; };
  const along = (from: number, to: number, key: string): Cand[] => {
    const list: Cand[] = [];
    const n = Math.max(1, Math.floor((to - from) / 12));
    const k0 = (seed * 31 + hash(key)) % n;
    for (let i = 0; i < n; i++) { const s = from + ((k0 + i * 5) % n) * 12 + 6; list.push(kerbCand(s, (hash(key) + i) % 2 === 1), kerbCand(s, (hash(key) + i) % 2 === 0)); }
    return list;
  };
  const sOf = (kind: string, last = false) => { const ps = R.pts.filter((p) => p.kind === kind); return ps.length ? (last ? ps[ps.length - 1].s : ps[0].s) : null; };
  const rot = <T,>(list: T[], k: number): T[] => (list.length ? [...list.slice(k % list.length), ...list.slice(0, k % list.length)] : list);
  const candidates = (def: PlaceDef, key: string, n: number): Cand[] => {
    const byEnd = rot(ends, seed * 31 + n * 17).map(endCand);
    const laneFrom = sOf("lane") ?? R.length * 0.35, laneTo = R.gateS - 40;
    const mainRoad = laneTo > laneFrom + 24 ? along(laneFrom + 10, laneTo, key) : [];
    if (def.site === "edge") {
      // the far corners of the map: the dead ends furthest from its middle, the key picks among the first four
      const far = [...ends].sort((a, b) => Math.hypot(b.x - midX, b.z - midZ) - Math.hypot(a.x - midX, a.z - midZ));
      return [...rot(far.slice(0, 4), seed + hash(key)), ...far.slice(4)].map(endCand).concat(mainRoad);
    }
    if (def.site === "main-road") return [...mainRoad, ...byEnd];
    if (def.site === "roundabout") {
      const a = sOf("link") ?? R.length * 0.3, b = (sOf("link", true) ?? a) + 46;
      return [...along(a + 4, b, key), ...mainRoad, ...byEnd];
    }
    return [...byEnd, ...mainRoad];
  };
  /** The first candidate that is on a road you can reach and clear of every other bay. */
  const site = (def: PlaceDef, key: string, n: number): Cand => {
    const home = out[0];
    for (const c of candidates(def, key, n)) {
      const k = net.clamp(c.x, c.z);
      if (!clear(k.x, k.z)) continue;
      if (home && !net.path(home.x, home.z, k.x, k.z)) continue;
      return { x: k.x, z: k.z, h: c.h };
    }
    // a full map: any stretch of any road you can reach, the key picks where the search starts
    const spots: Cand[] = [];
    for (const l of net.lines) {
      if (l.reach === false) continue;
      let run = 0;
      for (let i = 0; i + 3 < l.pts.length; i += 2) {
        const dx = l.pts[i + 2] - l.pts[i], dz = l.pts[i + 3] - l.pts[i + 1];
        run += Math.hypot(dx, dz);
        if (run >= 9) { run = 0; spots.push({ x: l.pts[i + 2], z: l.pts[i + 3], h: Math.atan2(dx, dz) }); }
      }
    }
    for (const c of rot(spots, seed * 13 + hash(key))) {
      const k = net.clamp(c.x, c.z);
      if (clear(k.x, k.z) && (!home || net.path(home.x, home.z, k.x, k.z))) return { x: k.x, z: k.z, h: c.h };
    }
    const p = offsetAt(R, at(R, Math.max(20, R.gateS - 120 - (n % 5) * 30)).s, kerb);
    return { x: p.x, z: p.z, h: p.h };
  };

  // ── the places a story opened for good ──
  const have = new Set<string>(o.unlocked ?? []);
  if (o.wanted && placeForUnlock(o.wanted)) have.add(o.wanted);
  UNLOCK_PLACES.forEach((def, n) => {
    if (!have.has(def.unlock!)) return;
    if (def.id === "town-mural") { const p = offsetAt(R, R.gateS - 78, kerb); put(def, p.x, p.z, p.h, { unlocked: true }); return; }
    if (def.id === "statue-plinth") { const st = out.find((p) => p.id === "stadium"); if (st) put(def, st.x - Math.sin(st.h) * 24 - Math.cos(st.h) * LANE * 2, st.z - Math.cos(st.h) * 24 + Math.sin(st.h) * LANE * 2, st.h, { unlocked: true }); return; }
    const c = site(def, def.id, n);
    put(def, c.x, c.z, c.h, { unlocked: true });
  });
  // ── the places this career adds: a story's temporary place, any other definition ──
  for (const e of o.extra ?? []) {
    const def = placeDefOf(e.def);
    if (!def) continue;
    const id = e.key ?? def.id;
    const more: Partial<MapPlace> = {
      id, ...(e.name ? { name: e.name } : {}), ...(e.line ? { line: e.line } : {}), ...(e.opens !== undefined ? { opens: e.opens } : {}),
      ...(e.temp ? { temp: e.temp } : {}), ...(e.fresh ? { fresh: true } : {}), ...(e.gone ? { gone: true } : {}), ...(e.wanted ? { wanted: true } : {}),
      ...(e.unlocked ? { unlocked: true } : {}), ...(e.town ? { town: e.town } : {}),
    };
    const was = out.findIndex((p) => p.id === id);
    if (was >= 0) { const opens = more.opens !== undefined ? more.opens : out[was].opens; out[was] = { ...out[was], ...more, opens, built: !!opens }; continue; }
    const c = site(def, id, hash(id) % 997);
    put(def, c.x, c.z, c.h, more);
  }
  if (o.wanted) for (const p of out) if (p.id === o.wanted) p.wanted = true;
  return out;
}

// ───────────────────────── where each place's MODEL stands on the 3D map ─────────────────────────

/** A place's model is this wide on the 3D map (m of map), from the map's size. (./map3d.ts uses the same.) */
export function modelUnit(bounds: [number, number, number, number], pad = 28): number {
  const long = Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1]) + pad * 2;
  return Math.max(26, Math.min(52, long * 0.095));
}

export interface ModelGround {
  bounds: [number, number, number, number];
  /** Every road you can drive (x, z pairs). */
  lines: { pts: number[]; reach?: boolean }[];
  /** Every ordinary building's outline (x, z pairs). */
  bldg?: { ring: number[] }[];
  pad?: number;
}

/**
 * Give every place the spot its model stands on (`mx`, `mz`): beside its bay, and for a story's place the side
 * with the fewest ordinary houses and the most room from the road. Never in another place's model, never off
 * the board. Pure and steady: the same places on the same map get the same spots.
 * Returns how many ordinary houses each story place's model still covers (the 3D map takes those houses off).
 */
export function siteModels(places: MapPlace[], g: ModelGround): Record<string, number> {
  const pad = g.pad ?? 28, U = modelUnit(g.bounds, pad);
  const x0 = g.bounds[0] - pad + U * 0.6, x1 = g.bounds[2] + pad - U * 0.6, z0 = g.bounds[1] - pad + U * 0.6, z1 = g.bounds[3] + pad - U * 0.6;
  const houses: number[] = [];
  for (const b of g.bldg ?? []) { const n = b.ring.length / 2; let mx = 0, mz = 0; for (let k = 0; k < n; k++) { mx += b.ring[k * 2]; mz += b.ring[k * 2 + 1]; } houses.push(mx / n, mz / n); }
  const roadGap = (x: number, z: number) => {
    let best = Infinity;
    for (const l of g.lines) {
      if (l.reach === false) continue;
      const P = l.pts;
      for (let i = 0; i + 3 < P.length; i += 2) {
        const ax = P[i], az = P[i + 1], dx = P[i + 2] - ax, dz = P[i + 3] - az, L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) best = d;
      }
    }
    return best;
  };
  const under = (x: number, z: number) => { let n = 0; for (let i = 0; i < houses.length; i += 2) if (Math.hypot(houses[i] - x, houses[i + 1] - z) < U * 0.5) n++; return n; };
  const done: MapPlace[] = [];
  const covered: Record<string, number> = {};
  for (const p of places) {
    const L = { x: Math.cos(p.h), z: -Math.sin(p.h) }, F = { x: Math.sin(p.h), z: Math.cos(p.h) };
    // left of the road, right of it, further off on each side, past the end of the road, and the corners between
    const offs: [number, number][] = [[0.72, 0], [-0.72, 0], [0.98, 0], [-0.98, 0], [0, -0.8], [0.6, -0.6], [-0.6, -0.6], [0.6, 0.6], [-0.6, 0.6], [1.3, 0], [-1.3, 0], [0, -1.2],
      [1.1, -0.9], [-1.1, -0.9], [1.1, 0.9], [-1.1, 0.9], [1.7, 0], [-1.7, 0], [0, -1.7], [0, 1.3], [1.6, -1.4], [-1.6, -1.4], [1.6, 1.4], [-1.6, 1.4], [2.2, 0], [-2.2, 0], [0, -2.3], [0, 2]];
    let best = Infinity, bx = p.x + L.x * U * 0.72, bz = p.z + L.z * U * 0.72;
    offs.forEach(([a, b], i) => {
      const x = Math.max(x0, Math.min(x1, p.x + L.x * U * a + F.x * U * b)), z = Math.max(z0, Math.min(z1, p.z + L.z * U * a + F.z * U * b));
      let cost = i * 0.4;
      for (const q of done) { const d = Math.hypot(q.mx! - x, q.mz! - z); if (d < U * 1.08) cost += 1000 + (U * 1.08 - d); }
      // the always-there places keep their side of the road (their look is known); a story's place looks for room
      if (!PLACE_DEF_BY_ID.get(p.def)?.always) {
        cost += under(x, z) * 3;
        const gap = roadGap(x, z); if (gap < U * 0.42) cost += ((U * 0.42 - gap) / U) * 30;
      } else if (i > 0) cost += 50;
      if (cost < best) { best = cost; bx = x; bz = z; }
    });
    p.mx = bx; p.mz = bz;
    done.push(p);
    if (p.unlocked || p.temp) covered[p.id] = under(bx, bz);
  }
  return covered;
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
  for (const p of places) if (!p.gone && Math.hypot(p.x - x, p.z - z) <= BAY_R) return p;
  return null;
}
