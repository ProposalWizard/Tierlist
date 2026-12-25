/**
 * THE GOALS THAT MATTER, CELEBRATED. The performances, faces and camera cuts are the game's own goal celebrations
 * (lib/star/cutscene/celebrations, untouched): this only says which goal of the story gets one, who is in it, and where.
 * At the Rec it is the Rec of the talking scenes, moved so that the road, the parked cars and the goal are behind him.
 */
import { castMember, CLUB, type ClubId } from "../cast";
import { CELEBRATION_LIGHT, celebrationScene, type CelebrationId } from "../../cutscene/celebrations";
import type { CareerContext, CastMember, CutsceneScript, MoodId, Track, Vec3 } from "../../cutscene/types";
import { presetById, presetLook } from "../../people/presets";
import { numberOf, setupFor } from "./teams";

type Who = "you" | "marv" | "ellis" | "garrity";
/** by "match.moment": which one, and who gets to him first. */
const PARTY: Record<string, [CelebrationId, Who | null]> = {
  "sunday.winner": ["long-slide", null], // (Marv is on the bus by then, in one slider)
  "debut.last": ["big-landing", "garrity"],
  "january.j3": ["long-slide", "garrity"],
  "rec2.yourleft": ["long-slide", "marv"],
  "april.r2": ["big-landing", "garrity"],
  "semi.semileft": ["big-landing", "ellis"],
  "semi2.semilast": ["long-slide", "garrity"],
  "final1.f2": ["big-landing", "garrity"],
  "lastmarv.m2": ["long-slide", "you"],
  "lastpair.p3": ["long-slide", "marv"],
  "lastother.o2": ["long-slide", "garrity"],
  "lastalone.a2": ["long-slide", "garrity"],
};
export const hasParty = (matchId: string, momentId: string): boolean => `${matchId}.${momentId}` in PARTY;

/** Where their corner flag stands at the Rec: he comes across from the goal by the road and ends in front of the camera, with the road behind him. */
const REC_AT: [number, number] = [0.5, -8.8];
/**
 * Kingsmoor's amber as it has to be painted for the stadium's lights, which turn the real one a little yellow.
 * Everything a look says about colour is a string: the same look, with that one changed.
 */
const AMBER = "#f0a11f", AMBER_LIT = "#f09a16";
const lit = <V,>(v: V): V => (typeof v === "string" ? ((v.toLowerCase() === AMBER ? AMBER_LIT : v) as V)
  : Array.isArray(v) ? (v.map(lit) as V) : v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype ? (Object.fromEntries(Object.entries(v).map(([k, x]) => [k, lit(x)])) as V) : v);

/** After a big landing: the one who points stands a step wider and the last man in a step nearer the scorer, so the arm is across nobody (RUL-3D-005); the lens opens to hold all four. */
const LANDING: Record<string, [number, number]> = { mate1: [0.19, 0.08], mate3: [-0.27, 0] };
const LANDING_WIDER = 3.5;

const moved = (p: Vec3, [x, z]: [number, number]): Vec3 => [p[0] + x, p[1], p[2] + z];
function move(t: Track, by: [number, number]): Track {
  if (t.type === "travel") return { ...t, p: t.p.map(([x, z, ...r]) => [x + by[0], z + by[1], ...r]) };
  if (t.type !== "camera" || !t.shot.rail) return t;
  const w = t.shot.rail.with; // what rides along with him is measured from him already
  return { ...t, shot: { ...t.shot, rail: { ...t.shot.rail, keys: t.shot.rail.keys.map((k) => ({ ...k, pos: w?.pos ? k.pos : moved(k.pos, by), look: w?.look ? k.look : moved(k.look, by) })) } } };
}

/** Fetched while the first card is up, so that building one later is only the building. Nothing here touches the screen. */
export function fetchParty(matchId: string, moments: string[]): void {
  const ids = new Set(moments.map((q) => PARTY[`${matchId}.${q}`]?.[0]).filter(Boolean));
  if (!ids.size) return;
  void import("../../cutscene/director").catch(() => {});
  if (setupFor(matchId).ground === "rec") void import("../../cutscene/storySetsOut").catch(() => {});
  ids.forEach((id) => void fetch(`/star/anims3d/celeb-${id}.glb`).catch(() => {}));
}

export interface Party { script: CutsceneScript; career: CareerContext; soft: boolean; light: "rain" | "gold" | "lamps" }

/** First to him when no friend of the story is: a fair-haired man, no beard (the one cast for the part was ginger, and read as Marv). */
const fairMate = (id: string, k: { shirt: string; trim: string; shorts: string }) => {
  const l = presetLook(presetById("ply-25")!, id, "player", { kit: k }), black = <A extends { slot: string }>(a: A): A => (a.slot === "boots" ? { ...a, color: "#1d1c1b" } : a);
  return { ...l, accessories: l.accessories.map(black), dress: { ...l.dress, accessories: l.dress.accessories?.map(black) } };
};

export function partyFor(matchId: string, momentId: string, as: "you" | "marv" | "ellis", yours: number): Party | null {
  const row = PARTY[`${matchId}.${momentId}`];
  if (!row) return null;
  const setup = setupFor(matchId), rec = setup.ground === "rec", club: ClubId = rec ? "feathers" : "city";
  const mood: MoodId = rec ? (setup.tod === "golden" ? "golden-hour" : "rain-day") : CELEBRATION_LIGHT[setup.tod];
  const s = celebrationScene(row[0], { capacity: setup.ground === "national" ? 82000 : 12000, mood, away: setup.them.shirt, away2: setup.them.shorts, seed: 12 });
  const by = rec ? REC_AT : ([0, 0] as [number, number]);
  const shirt = (id: Who): CastMember["look"] => {
    const n = id === "garrity" ? 8 : numberOf(id, matchId, yours);
    const look = castMember(id, { id: "match", chapter: rec ? 1 : 5, place: rec ? "rec" : "pitch" }, { cloth: "kit", kit: { club, number: n }, on: undefined, colours: undefined }).look!;
    return { ...(rec ? look : lit(look)), back: true };
  };
  const cast = s.cast.map((c): CastMember => {
    const at = c.mark as Vec3, who = c.id === "you" ? as : c.id === "mate1" ? row[1] : null;
    return { ...c, mark: moved(at, by), ...(who ? { role: "teammate", look: shirt(who) } : c.id === "mate1" ? { look: { ...c.look, cloth: { kind: "kit" }, people: fairMate(c.id, rec ? CLUB.feathers : lit(CLUB.city)) } } : {}) };
  });
  return {
    soft: rec, light: rec ? (setup.tod === "golden" ? "gold" : "rain") : "lamps",
    career: { player: { name: "Jamie", surname: "Rook", number: yours, hairStyle: "short" }, club: { name: setup.us.name, short: setup.us.name, shirt: rec ? CLUB.feathers.shirt : AMBER_LIT, trim: rec ? CLUB.feathers.shorts : setup.us.shorts } },
    script: {
      ...s, id: `story-party-${matchId}-${momentId}`, cast, tracks: s.tracks.map((t) => (rec && t.type === "fx" && t.fx === "turf" ? { ...t, color: "#dda59a" } : t)).map((t) => {
        if (row[0] !== "big-landing") return move(t, by);
        const o = t.type === "travel" ? LANDING[t.actor] : undefined;
        if (o) return move(t, [by[0] + o[0], by[1] + o[1]]);
        const u = move(t, by), rail = u.type === "camera" ? u.shot.rail : undefined;
        return u.type === "camera" && rail ? { ...u, shot: { ...u.shot, rail: { ...rail, keys: rail.keys.map((k, i) => (i > 6 && k.lens ? { ...k, lens: k.lens - LANDING_WIDER } : k)) } } } : u;
      }),
      ...(rec ? { set: { location: "rec", mood, options: { rainFrom: 4 } } } : {}),
    },
  };
}
