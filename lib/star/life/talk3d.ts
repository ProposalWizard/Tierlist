/**
 * A STORY TALK IN 3D (job H, Harry 28 Nov 2026: "every convo (or a lot of them) should be in 3D with a
 * real person"). The smallest real version, built only by IMPORTING the 3D side (nothing in it edited):
 *
 *   a beat with stage "3d" → talkScript() → a CutsceneScript on the cut-scene director's sets
 *   (lib/star/cutscene, read its README) → components/star/life/TalkWorld3D.tsx plays it behind
 *   Telltale (its `world` slot). You and the person stand face to face in the place the story names;
 *   the camera is over your shoulder at him while he talks, and over his at you once you answer.
 *
 * Who he looks like: the cut-scene casting (casting.ts castAll) from his role and HIS OWN id, so the
 * same person looks the same in every story. Limits today, listed in docs/plans/TALK_3D_PLAN.md:
 *  - there are no women's bodies in 3D yet, so a woman's beat (your mum, your partner, the physio,
 *    the reporter …) keeps its 2D still (`talk3dFor` returns null);
 *  - his pool look (pool.ts `look`, e.g. Den's "trk-old-physio") is not used: castAll picks from the
 *    role's presets by his id;
 *  - the set is the nearest of the director's nine (a house is the garden, a café the training ground).
 */
import type { CareerState } from "../types";
import type { CastMember, CareerContext, CutsceneScript, LocationId, MoodId, Role, Track, Vec3 } from "../cutscene/types";
import { kitsOf } from "../kits";
import { skinToneHex, resolveHairStyle, hairColourHex } from "../playerIdentity";
import { personInfo, roleOf } from "./people";

/** Life roles that are women in the book today (no 3D body yet). */
export const NO_3D_BODY = new Set(["mum", "partner", "sister", "physio", "reporter", "kidfan", "neighbour", "broadsheet"]);

/** The cut-scene role a life person is cast as (his clothes and preset pool). */
export function castRoleFor(lifeRole: string): Role {
  switch (lifeRole) {
    case "manager": return "manager";
    case "chairman": return "chairman";
    case "agent": case "sponsor": return "agent";
    case "tabloid": return "journalist";
    case "legend": return "mentor";
    case "kitman": case "groundsman": case "coach": case "canteen": return "physio"; // staff in a club tracksuit
    case "teammate": return "teammate";
    case "rival": return "rival";
    case "referee": return "keeper";
    default: return "family"; // dad, brother, pal, fan, a stranger: casual clothes
  }
}

/** The director's set nearest a story's place ("compound:office", "home:sofa", "stadium:tunnel" …). */
export function setFor(place: string): { location: LocationId; mood: MoodId } {
  const p = place.toLowerCase();
  if (/office|boardroom|directors/.test(p)) return { location: "office", mood: "golden-hour" };
  if (/tunnel/.test(p)) return { location: "tunnel", mood: "golden-hour" };
  if (/dressing|changing|boot-room|kit-room|physio|gym|lounge/.test(p)) return { location: "dressing-room", mood: "interior-warm" };
  if (/press/.test(p)) return { location: "press-room", mood: "interior-cool" };
  if (/^(stadium|ground):/.test(p)) return { location: "pitch", mood: "floodlit-night" };
  if (/hotel|airport|away:coach/.test(p)) return { location: "airport", mood: "golden-hour" };
  if (/^home|garden|^town:(rec|street)|door|driveway/.test(p)) return { location: "garden", mood: "golden-hour" };
  return { location: "training-ground", mood: "golden-hour" };
}

/** Where the two of you stand in each set: [you, him], a metre and a bit apart, facing. */
const SPOTS: Record<LocationId, [Vec3, Vec3]> = {
  office: [[0.04, 0, 0.55], [-0.04, 0, -0.55]],
  tunnel: [[-0.5, 0, 6.2], [0.45, 0, 7.0]],
  "dressing-room": [[-0.7, 0, 0.6], [0.55, 0, -0.2]],
  "press-room": [[-0.6, 0, 2.2], [0.6, 0, 2.0]],
  pitch: [[-0.6, 0, 18.5], [0.6, 0, 19.3]],
  "training-ground": [[0.5, 0, 1.5], [-0.75, 0, 2.3]],
  airport: [[-0.5, 0, 1.0], [0.6, 0, 0.3]],
  garden: [[-0.55, 0, 1.4], [0.6, 0, 0.6]],
  "awards-stage": [[-1.2, 0, 4.2], [0, 0, 3.4]],
};

export interface Talk3D {
  script: CutsceneScript;
  career: CareerContext;
  /** The two halves: t in [0, HALF) he talks, [HALF, 2·HALF) you do. */
  half: number;
  who: { id: string; role: Role; name: string };
}

export const TALK3D_HALF = 20;

/** The career's look for the director (you, your club's colours, your gaffer). */
export function careerContext(c: CareerState): CareerContext {
  const kit = kitsOf(c.player.club, c.clubKits?.[c.player.club]).home;
  const hs = resolveHairStyle(c.player.hairStyle);
  return {
    player: { name: `${c.player.firstName} ${c.player.lastName}`, surname: c.player.lastName, number: c.squadNumber ?? 9, skin: skinToneHex(c.player.skinTone), hair: hairColourHex(c.player.hairColour), hairStyle: hs },
    club: { name: c.player.club, shirt: kit.shirt, trim: kit.trim },
    manager: { name: c.manager?.name },
    home: true,
  };
}

/** The 3D talk for a person in a place, or null when he cannot stand there yet (no body for her). */
export function talk3dFor(c: CareerState, personId: string, place: string): Talk3D | null {
  if (!personId || personId.startsWith("oneoff:")) return null;
  const lifeRole = roleOf(personId);
  if (NO_3D_BODY.has(lifeRole)) return null;
  const info = personInfo(c, personId);
  const role = castRoleFor(lifeRole);
  const { location, mood } = setFor(place);
  const [youAt, himAt] = SPOTS[location];
  const H = TALK3D_HALF, D = 2 * H;
  const O = personId;
  const cast: CastMember[] = [
    { id: "you", role: "you", mark: youAt, face: O },
    { id: O, role, mark: himAt, face: "you" },
  ];
  const tracks: Track[] = [
    { type: "clip", actor: "you", at: 0, clip: "idle", loop: true },
    { type: "clip", actor: O, at: 0, clip: role === "manager" || role === "chairman" || role === "agent" ? "talk-boss" : "talk", loop: true, dur: H - 0.2, blendOut: 0.3 },
    { type: "clip", actor: O, at: H, clip: role === "manager" || role === "chairman" || role === "agent" ? "idle-boss" : "idle", loop: true, blendIn: 0.3 },
    { type: "clip", actor: "you", at: H, clip: "talk", loop: true, blendIn: 0.3 },
    { type: "look", actor: "you", at: 0, dur: D, target: { actor: O, part: "eyes" }, amount: 0.95 },
    { type: "look", actor: O, at: 0, dur: D, target: { actor: "you", part: "eyes" }, amount: 0.95 },
    { type: "speak", actor: O, at: 0.6, dur: H - 1.4 },
    { type: "speak", actor: "you", at: H + 0.4, dur: H - 1.2 },
    { type: "face", actor: O, at: 0, expression: "talking", amount: 0.6 },
    { type: "face", actor: "you", at: 0, expression: "focused", amount: 0.7 },
    { type: "face", actor: O, at: H, expression: "focused", amount: 0.7 },
    { type: "face", actor: "you", at: H, expression: "talking", amount: 0.6 },
    // on him while he talks, then on you once you answer
    { type: "camera", at: 0, dur: H, name: "Him", cut: "cut", shot: { preset: "medium-close", subject: { actor: O, part: "head" }, subject2: { actor: "you" }, move: "push", moveAmount: 0.1 } },
    { type: "camera", at: H, dur: H, name: "You", cut: "cut", shot: { preset: "medium-close", subject: { actor: "you", part: "head" }, subject2: { actor: O }, move: "push", moveAmount: 0.1 } },
  ];
  const script: CutsceneScript = {
    id: `talk3d-${location}`, title: `A word with ${info?.short ?? "him"}`, duration: D,
    set: { location, mood }, cast, props: [], tracks, beats: [], seed: 7,
    source: { kind: "fixture", event: { kind: "mentor-advice", stakes: 0.4, emotion: "calm", intensity: 0.4 } },
  };
  return { script, career: careerContext(c), half: H, who: { id: O, role, name: info?.short ?? "" } };
}
