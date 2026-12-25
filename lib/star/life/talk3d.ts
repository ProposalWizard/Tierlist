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
 *  - a woman (your mum, your partner, the physio, the reporter …: life/women.ts) is cast as a woman in 3D
 *    (job U: castAll + the people layer build her from lib/star/people/women*.ts);
 *  - his pool look (pool.ts `look`, e.g. Den's "trk-old-physio") is not used: castAll picks from the
 *    role's presets by his id;
 *  - only where the director has a set that IS the place (places.ts): elsewhere the beat is drawn
 *    (PlaceScene.tsx), never a different place.
 */
import type { CareerState } from "../types";
import type { CastMember, CareerContext, CutsceneScript, LocationId, MoodId, Role, Track, Vec3 } from "../cutscene/types";
import { kitsOf } from "../kits";
import { skinToneHex, resolveHairStyle, hairColourHex } from "../playerIdentity";
import { personInfo, roleOf } from "./people";
import { herCast, herLook } from "./women";
import { WOMAN_HEIGHT } from "../people/women";
import { placeFor } from "./places";
import { compose } from "../cutscene/generate";
import { handshake } from "../cutscene/beats";
import { cinematograph } from "../cutscene/cinema";

/** Life roles with no 3D body. Empty since job U (28 Nov 2026): the women are cast as women in 3D
 *  (life/women.ts herCast). Kept as the one switch LivePlace3D and the story rooms read. */
export const NO_3D_BODY = new Set<string>([]);

/** A woman's talk in a place whose own 3D builds only men (your house, the world kit's rooms: other chats'
 *  files): the director's set that is that place, so she stands there as herself. */
export function herSetFor(place: string): { location: LocationId; mood: MoodId } | null {
  const a = placeFor(place).def.area;
  if (a?.kind === "home") return /door|driveway|hall/.test(place) ? { location: "front-door", mood: "golden-hour" } : /garden/.test(place) ? { location: "garden", mood: "golden-hour" } : { location: "lounge", mood: "interior-warm" };
  if (a?.kind === "world") return a.place === "canteen" ? { location: "canteen", mood: "interior-warm" } : a.place === "compound" ? { location: "training-ground", mood: "golden-hour" } : null;
  return null;
}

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

/** The director's set for a story's place, or null when no 3D set is that place (places.ts). */
export function setFor(place: string): { location: LocationId; mood: MoodId } | null {
  const p = placeFor(place);
  return !p.fallback && p.def.area?.kind === "director" ? p.def.area.set : null;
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
  // the transition clips' sets (28 Nov): no story place uses them yet (the drive, the bay and the front door
  // show in Home3D and the compound); spots beside the car / on the path, for when one does
  driveway: [[-1.9, 0, -2.6], [-2.0, 0, -3.9]],
  "car-bay": [[-2.3, 0, -0.6], [-2.4, 0, -1.9]],
  "front-door": [[0.2, 0, -3.4], [0.3, 0, -2.2]],
  // job I's cut-scene sets (28 Nov). Stories talk in the real 3D areas (places.ts), so these are only
  // a fallback: a metre apart, facing, near each set's middle (not yet checked by eye).
  canteen: [[-0.5, 0, 0.8], [0.5, 0, 0.1]],
  car: [[-0.4, 0, 0.0], [0.4, 0, 0.0]],
  lounge: [[-0.6, 0, 0.9], [0.5, 0, 0.2]],
  pub: [[-0.5, 0, 0.8], [0.5, 0, 0.1]],
  street: [[-0.5, 0, 1.0], [0.6, 0, 0.3]],
  // the story mode's places outside (25 Dec 2026): on their marks
  rec: [[-2.6, 0, 2.4], [-3.6, 0, 1.6]],
};

/** Where he walks up from in each set (points, then his spot): none = he is already there. */
const WALK_FROM: Partial<Record<LocationId, Vec3[]>> = {
  "training-ground": [[-4.6, 0, 6.8]],
  pitch: [[3.6, 0, 23.5]],
  garden: [[2.8, 0, 4.6]],
  tunnel: [[0.45, 0, 11.5]],
  "dressing-room": [[0, 0, 3.0], [0.6, 0, 1.4]],
  airport: [[0.6, 0, -4.5]],
};

export interface Talk3D {
  script: CutsceneScript;
  career: CareerContext;
  /** The two halves: t in [0, HALF) he walks up (the first `intro` seconds) and talks, [HALF, 2·HALF) you do. */
  half: number;
  /** Seconds of him walking up to you before he talks (0: he is already there). */
  intro: number;
  /** A cut scene handed over to (withCutScene): it starts at 2·half, in the same scene. */
  cut?: { at: number; duration: number; title: string };
  who: { id: string; role: Role; name: string };
}

export const TALK3D_HALF = 20;
/**
 * The office stage's camera rule (Office3D.tsx): over your shoulder at him while he talks, over his at
 * you once you answer; while he walks up, from behind you, wider. Placed by hand, not by the film
 * rules, because on a phone the talk fills the lower half: the face must sit in the top third.
 */
export function talkCameras(you: Vec3, him: Vec3, start?: Vec3) {
  const dx = him[0] - you[0], dz = him[2] - you[2];
  const L = Math.hypot(dx, dz) || 1;
  const d = [dx / L, dz / L], r = [d[1], -d[0]];
  const at = (p: Vec3, back: number, side: number, y: number): Vec3 => [p[0] - d[0] * back + r[0] * side, y, p[2] - d[1] * back + r[1] * side];
  const far = start ?? him;
  return {
    him: { pos: at(you, 0.95, 0.42, 1.66), look: [him[0], 1.02, him[2]] as Vec3, lens: 42 },
    you: { pos: at(him, -0.95, -0.42, 1.66), look: [you[0], 1.02, you[2]] as Vec3, lens: 42 },
    // from behind you, looking down the grass at him, so he walks into the top of the frame
    walk: { pos: at(you, 1.3, 0.5, 1.9), look: [you[0] + (far[0] - you[0]) * 0.55, 0.15, you[2] + (far[2] - you[2]) * 0.55] as Vec3, lens: 26 },
  };
}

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
export function talk3dFor(c: CareerState, personId: string, place: string, mode: "talk" | "solo" | "alone" = "talk"): Talk3D | null {
  // "alone": just you in the place (your phone goes; or she has no 3D body yet); "solo": just him (his end of a video call)
  if (mode !== "alone" && (!personId || personId.startsWith("oneoff:"))) return null;
  const lifeRole = personId ? roleOf(personId) : "teammate";
  if (mode !== "alone" && NO_3D_BODY.has(lifeRole)) return null;
  if (mode !== "talk") {
    const set = setFor(place);
    if (!set) return null;
    return soloScript(c, set, mode, personId, castRoleFor(lifeRole), personInfo(c, personId)?.short ?? "", mode === "solo" ? herCast(c, personId) : null, mode === "solo" ? herHeight(c, personId) : 1);
  }
  const info = personInfo(c, personId);
  const role = castRoleFor(lifeRole);
  const her = herCast(c, personId);
  const set = setFor(place) ?? (her ? herSetFor(place) : null);
  if (!set) return null;
  const { location, mood } = set;
  const [youAt, himAt] = SPOTS[location];
  const H = TALK3D_HALF, D = 2 * H;
  const O = personId;
  // He walks up to you (Harry: "he should just be on the training ground and walk up to you"), from
  // across the grass outdoors, through the door indoors; in his own office he is already there.
  const from = WALK_FROM[location];
  const I = from ? 4.2 : 0;
  const cast: CastMember[] = [
    { id: "you", role: "you", mark: youAt, face: O },
    { id: O, role, mark: from ? from[0] : himAt, face: "you", ...(her ? { look: her } : {}) },
  ];
  const boss = role === "manager" || role === "chairman" || role === "agent";
  const cams = talkCameras(youAt, himAt, from?.[0]);
  const tracks: Track[] = [
    { type: "clip", actor: "you", at: 0, clip: "idle", loop: true },
    ...(from ? [
      { type: "move", actor: O, at: 0.2, dur: 3.4, path: [...from.slice(1), himAt], gait: "walk", ease: 0.35, facing: "path" } as Track,
      { type: "turn", actor: O, at: 3.6, dur: 0.5, to: { actor: "you" } } as Track,
      { type: "camera", at: 0, dur: I, name: "He walks up", cut: "cut", shot: { preset: "full", subject: { actor: O }, subject2: { actor: "you" }, fixed: cams.walk } } as Track,
    ] : []),
    { type: "clip", actor: O, at: I, clip: boss ? "talk-boss" : "talk", loop: true, dur: H - I - 0.2, blendIn: 0.3, blendOut: 0.3 },
    { type: "clip", actor: O, at: H, clip: role === "manager" || role === "chairman" || role === "agent" ? "idle-boss" : "idle", loop: true, blendIn: 0.3 },
    { type: "clip", actor: "you", at: H, clip: "talk", loop: true, blendIn: 0.3 },
    { type: "look", actor: "you", at: 0, dur: D, target: { actor: O, part: "eyes" }, amount: 0.95 },
    { type: "look", actor: O, at: 0, dur: D, target: { actor: "you", part: "eyes" }, amount: 0.95 },
    { type: "speak", actor: O, at: I + 0.4, dur: H - I - 1.2 },
    { type: "speak", actor: "you", at: H + 0.4, dur: H - 1.2 },
    { type: "face", actor: O, at: 0, expression: "talking", amount: 0.6 },
    { type: "face", actor: "you", at: 0, expression: "focused", amount: 0.7 },
    { type: "face", actor: O, at: H, expression: "focused", amount: 0.7 },
    { type: "face", actor: "you", at: H, expression: "talking", amount: 0.6 },
    // on him while he talks, then on you once you answer
    { type: "camera", at: I, dur: H - I, name: "Him", cut: "cut", shot: { preset: "ots", subject: { actor: O, part: "head" }, subject2: { actor: "you" }, fixed: cams.him } },
    { type: "camera", at: H, dur: H, name: "You", cut: "cut", shot: { preset: "ots", subject: { actor: "you", part: "head" }, subject2: { actor: O }, fixed: cams.you } },
  ];
  const script: CutsceneScript = {
    id: `talk3d-${location}`, title: `A word with ${info?.short ?? "him"}`, duration: D,
    set: { location, mood }, cast, props: [], tracks, beats: [], seed: 7,
    source: { kind: "fixture", event: { kind: "mentor-advice", stakes: 0.4, emotion: "calm", intensity: 0.4 } },
  };
  return { script, career: careerContext(c), half: H, intro: I, who: { id: O, role, name: info?.short ?? "" } };
}

// ── THE HAND-OVER TO A CUT SCENE (Harry 28 Nov 2026: "when you get to certain points, the 3D scenes
// can transition into cut scenes") ──
//
// Job H owns the talk stage; job I owns the cut scenes and decides WHEN one plays (a beat, a choice,
// an ending). This is the seam between them: a cut scene written for the same set, with the same
// two people ("you" and the person's own id), is appended to the talk's script, so ONE director plays
// both: nobody is rebuilt or moved, no cut to black, and its first shot BLENDS from where the talk's
// camera is. TalkWorld3D's `cutScene` prop jumps the clock to it and plays it through.

/** The talk with a cut scene after it, or null if the cut scene is for another place. Its tracks are
 *  moved to start at 2·half; its own cast entries for "you" and him are dropped (they are already
 *  standing there), anyone new in it joins; its first camera blends in over `blend` seconds. */
export function withCutScene(talk: Talk3D, cut: CutsceneScript, blend = 0.9): Talk3D | null {
  if (cut.set.location !== talk.script.set.location) return null;
  const at = 2 * talk.half;
  const ids = new Set(talk.script.cast.map((m) => m.id));
  let firstCam = true;
  const moved: Track[] = cut.tracks.map((tr) => {
    const x = { ...tr, at: tr.at + at } as Track;
    if (x.type === "camera" && firstCam) { firstCam = false; return { ...x, cut: "blend", blend } as Track; }
    return x;
  });
  const script: CutsceneScript = {
    ...talk.script,
    id: `${talk.script.id}+${cut.id}`,
    duration: at + cut.duration,
    cast: [...talk.script.cast, ...cut.cast.filter((m) => !ids.has(m.id))],
    props: [...(talk.script.props ?? []), ...(cut.props ?? [])],
    tracks: [...talk.script.tracks, ...moved],
  };
  return { ...talk, script, cut: { at, duration: cut.duration, title: cut.title } };
}

/** A stand-in cut scene for the test page only, until job I's are in: the beat library's handshake
 *  (cutscene/beats.ts), filmed by the cut-scene camera (cinema.ts), in the talk's own set. */
export function demoHandshake(talk: Talk3D): CutsceneScript {
  const loc = talk.script.set.location;
  const ev = { kind: "mentor-advice" as const, stakes: 0.5, emotion: "gratitude" as const, intensity: 0.6 };
  const c = compose([handshake], ev, { you: "you", other: talk.who.id, mates: [] }, loc, 3, 0.2, { cast: talk.script.cast, props: [] });
  const cams = cinematograph(c.shots, { ev, seed: 3, duration: c.duration, loc, mainPair: ["you", talk.who.id] });
  return { id: "demo-handshake", title: "The handshake", duration: c.duration + 0.6, set: talk.script.set, cast: [], props: c.props, tracks: [...c.tracks, ...cams], beats: c.beats, seed: 3 };
}

/** Her height over the men's (1.83 m), for a camera framed on a man's head; 1 for a man. */
function herHeight(c: CareerState, id: string): number {
  const l = herLook(c, id);
  return l ? WOMAN_HEIGHT[l.woman] / 1.83 : 1;
}

/** One person in the place: him on his end of a video call ("solo"), or you with your phone ("alone"). */
function soloScript(c: CareerState, set: { location: LocationId; mood: MoodId }, mode: "solo" | "alone", personId: string, role: Role, name: string, her: CastMember["look"] | null = null, k = 1): Talk3D {
  const [youAt, himAt] = SPOTS[set.location];
  const H = TALK3D_HALF, D = 2 * H;
  const id = mode === "solo" ? personId : "you";
  const at = mode === "solo" ? himAt : youAt;
  const from = mode === "solo" ? youAt : himAt;
  // the phone's camera a couple of metres off, at head height, so his head and shoulders fill the
  // upright frame (from the other spot, 1.1 m away and long-lensed, it filled the phone with his shirt)
  const dx = from[0] - at[0], dz = from[2] - at[2], len = Math.hypot(dx, dz) || 1, back = 1.9;
  // (a woman is shorter than the men's 1.83 m: the camera comes down with her, k = her height / 1.83)
  const cam = { pos: [at[0] + (dx / len) * back, 1.6 * k, at[2] + (dz / len) * back] as Vec3, look: [at[0], 1.5 * k, at[2]] as Vec3, lens: 30 };
  const cast: CastMember[] = [{ id, role: mode === "solo" ? role : "you", mark: at, face: Math.atan2(from[0] - at[0], from[2] - at[2]) * (180 / Math.PI), ...(her ? { look: her } : {}) }];
  const tracks: Track[] = [
    { type: "clip", actor: id, at: 0, clip: mode === "solo" ? "talk" : "idle", loop: true },
    ...(mode === "solo" ? [{ type: "speak", actor: id, at: 0.3, dur: D - 0.6 } as Track, { type: "face", actor: id, at: 0, expression: "talking", amount: 0.6 } as Track]
      : [{ type: "prop", prop: "phone", at: 0, action: "attach", actor: "you", hand: "R" } as Track, { type: "look", actor: "you", at: 0, dur: D, target: { prop: "phone" }, amount: 0.8 } as Track]),
    { type: "camera", at: 0, dur: D, name: mode === "solo" ? "Him, on the call" : "You, with your phone", cut: "cut", shot: { preset: "medium-close", subject: { actor: id, part: "head" }, fixed: cam } },
  ];
  const script: CutsceneScript = {
    id: `talk3d-${mode}-${set.location}`, title: name, duration: D, set, cast,
    props: mode === "alone" ? [{ id: "phone", kind: "phone" }] : [], tracks, beats: [], seed: 7,
    source: { kind: "fixture", event: { kind: "mentor-advice", stakes: 0.3, emotion: "calm", intensity: 0.3 } },
  };
  return { script, career: careerContext(c), half: H, intro: 0, who: { id, role: mode === "solo" ? role : "you", name } };
}
