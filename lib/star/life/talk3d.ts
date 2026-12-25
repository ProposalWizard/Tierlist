/**
 * A STORY TALK IN 3D (Harry 28 Nov 2026: "every convo (or a lot of them) should be in 3D with a real person";
 * 25 Dec 2026: "faces never react", "weird angles"). A beat with stage "3d" → talk3dFor() → a script for the
 * cut-scene director (lib/star/cutscene, read its README) with the two of you standing in the place the story names,
 * and a live talk (talkLive.ts) that plays the people and the camera as the words come. TalkWorld3D.tsx draws it.
 *
 * This file only says WHO stands WHERE. How they act is talkRig.ts, how it is filmed is talkCamera.ts, what a line
 * feels like is talkFeel.ts.
 *
 * Who he looks like: the cut-scene casting (casting.ts castAll) from his role and HIS OWN id, so the same person looks
 * the same in every story. A woman (your mum, your partner, the physio, the reporter …: life/women.ts) is cast as a
 * woman. Only where the director has a set that IS the place (places.ts): never a different place.
 */
import type { CareerState } from "../types";
import type { CastMember, CareerContext, CutsceneScript, LocationId, MoodId, Role, Track, Vec3 } from "../cutscene/types";
import { kitsOf } from "../kits";
import { skinToneHex, resolveHairStyle, hairColourHex } from "../playerIdentity";
import { personInfo, roleOf } from "./people";
import { herCast, herLook } from "./women";
import { WOMAN_HEIGHT } from "../people/women";
import { placeFor } from "./places";
import { LIVE, LiveTalk, type LiveTalkOptions } from "./talkLive";
import type { RigPerson } from "./talkRig";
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

/** Where the two of you stand in a set. The camera looks along `side` (degrees, 0 = +z) at both of you: he is on the
 *  left of the picture, you on the right, so your answers on a wide screen lie over your back. */
interface Spot {
  /** The middle between you, on the floor. */
  at: [number, number];
  side: number;
  /** Metres between you. */
  gap?: number;
  /** He walks up: from here (points), or "yes" (from the back left of the picture). None: he is already there. */
  walk?: Vec3[] | "yes";
  /** Free floor behind him and behind you (m), for a step back. */
  room?: number;
}
const SPOTS: Record<LocationId, Spot> = {
  office: { at: [0, 0], side: 90, gap: 1.3, room: 0 },
  tunnel: { at: [0, 6.6], side: 0, gap: 1.12, walk: [[0.5, 0, 10.4]], room: 0.45 },
  "dressing-room": { at: [0, 0.3], side: 180, walk: [[-1.2, 0, 2.7]] },
  "press-room": { at: [0, 1.4], side: 180 },
  pitch: { at: [0, 18.9], side: 160, walk: "yes" },
  "training-ground": { at: [-0.1, 1.9], side: 200, walk: "yes" },
  airport: { at: [0, 0.6], side: 180, walk: "yes" },
  garden: { at: [0, 1.4], side: 200, walk: "yes" },
  "awards-stage": { at: [-0.6, 4.2], side: 180 },
  driveway: { at: [-1.95, -3.2], side: 180 },
  "car-bay": { at: [-2.35, -1.2], side: 180 },
  "front-door": { at: [0.25, -2.6], side: 200 },
  canteen: { at: [0, 0.4], side: 180 },
  car: { at: [0, 0], side: 180, gap: 0.8 },
  lounge: { at: [0, 0.5], side: 180 },
  pub: { at: [0, 1.4], side: 180 },
  street: { at: [0, 0.6], side: 180 },
  // the story mode's places outside (25 Dec 2026), on their marks (you -2.6, 2.4 and him -3.6, 1.6). No career story
  // uses them yet: not looked at through this camera.
  rec: { at: [-3.1, 2], side: 141, gap: 1.28 },
  carwash: { at: [-1.7, 3.35], side: 192, gap: 1.25 },
  busstop: { at: [-1.75, 2.5], side: 205, gap: 1.25 },
  // the clear floor between the table and the units (inside; also not looked at through this camera)
  kitchen: { at: [-0.2, -0.7], side: 180, gap: 1.1 },
  // the story's other rooms: the clear floor in each (measured off the sets, not looked at through this camera)
  "city-dressing-room": { at: [-0.1, 0.5], side: 180 }, "gaffer-office": { at: [0.75, 0.75], side: 180, gap: 1.0 }, feathers: { at: [0, 0], side: 180 }, "front-room": { at: [0.7, 0.35], side: 180, gap: 1.0 },
  "city-press-room": { at: [0.1, 1.0], side: 180, gap: 1.0 }, "city-tunnel": { at: [0, 0.3], side: 180 }, "city-canteen": { at: [0.2, -0.1], side: 180, gap: 1.0 },
  // by the shooting spots in the cage; on your pavement in front of the wall (not looked at through this camera)
  cage: { at: [0.7, 1.85], side: 200, gap: 1.25 },
  terrace: { at: [-0.1, 2.5], side: 200, gap: 1.2 },
  // on the pitch behind the gate; by the van at the far end of the car park (not looked at through this camera)
  "city-training": { at: [-9.4, -1.2], side: 200, gap: 1.25 }, carpark: { at: [1.4, 1.2], side: 200, gap: 1.2 },
};
/** How far each of you turns from the other towards the camera (degrees): two people square on to each other show it
 *  only the sides of their heads. */
const OPEN = 13;

/** Your place and his, and which way each faces. */
function stand(sp: Spot): { you: Vec3; him: Vec3; youYaw: number; himYaw: number; from: Vec3[] | null } {
  const a = (sp.side * Math.PI) / 180, g = (sp.gap ?? 1.15) / 2;
  // the way the camera looks, and the right of its picture
  const f = [Math.sin(a), Math.cos(a)], r = [-Math.cos(a), Math.sin(a)];
  const at = (right: number, deep: number): Vec3 => [sp.at[0] + r[0] * right + f[0] * deep, 0, sp.at[1] + r[1] * right + f[1] * deep];
  return {
    you: at(g, 0), him: at(-g, 0), youYaw: sp.side + 90 + OPEN, himYaw: sp.side - 90 - OPEN,
    from: sp.walk === "yes" ? [at(-g - 1.5, 2.7)] : sp.walk ?? null,
  };
}

export interface Talk3D {
  script: CutsceneScript;
  career: CareerContext;
  /** Who is in it, for the live talk (his place, what his body rests on, room for a step back). */
  people: RigPerson[];
  live: LiveTalkOptions;
  /** Seconds the place is on the screen before the first words: he walks up, or you just look at it. A tap goes on. */
  opening: number;
  /** Seconds until he has walked up (0: he is there). */
  intro: number;
  /** A cut scene handed over to (withCutScene): it starts at `at`, in the same scene. */
  cut?: { at: number; duration: number; title: string };
  who: { id: string; role: Role; name: string };
}

/** The live talk for a script of ours, and the script with its tracks in it. */
export function liveTalk(talk: Talk3D, o: LiveTalkOptions = {}): { live: LiveTalk; script: CutsceneScript } {
  const live = new LiveTalk(talk.people, { ...talk.live, ...o });
  return { live, script: { ...talk.script, tracks: [...talk.script.tracks, ...live.tracks] } };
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
  const set = setFor(place) ?? (herCast(c, personId) ? herSetFor(place) : null);
  return set && talk3dIn(c, personId, set);
}

/** You and a person, in one of the director's places. */
export function talk3dIn(c: CareerState, personId: string, { location, mood }: { location: LocationId; mood: MoodId }): Talk3D {
  const lifeRole = roleOf(personId);
  const info = personInfo(c, personId);
  const role = castRoleFor(lifeRole);
  const her = herCast(c, personId);
  const spot = SPOTS[location], at = stand(spot);
  const O = personId;
  // He walks up to you (Harry: "he should just be on the training ground and walk up to you"); in his own office he is
  // already there.
  const from = at.from;
  const steps = from ? [...from.slice(1), at.him] : [];
  const way = from ? [...from, at.him].reduce((d, p, i, L) => (i ? d + Math.hypot(p[0] - L[i - 1][0], p[2] - L[i - 1][2]) : 0), 0) : 0;
  const walk = way / 1.4, intro = from ? walk + 0.45 : 0;
  const cast: CastMember[] = [
    { id: "you", role: "you", mark: at.you, face: at.youYaw },
    { id: O, role, mark: from ? from[0] : at.him, face: from ? "you" : at.himYaw, ...(her ? { look: her } : {}) },
  ];
  const boss = role === "manager" || role === "chairman" || role === "agent";
  const tracks: Track[] = from ? [
    { type: "move", actor: O, at: 0.1, dur: walk, path: steps, gait: "walk", ease: 0.35, facing: "path" },
    { type: "turn", actor: O, at: walk - 0.1, dur: 0.55, to: at.himYaw },
  ] : [];
  const script: CutsceneScript = {
    id: `talk3d-${location}`, title: `A word with ${info?.short ?? "him"}`, duration: LIVE,
    set: { location, mood }, cast, props: [], tracks, beats: [], seed: 7,
    source: { kind: "fixture", event: { kind: "mentor-advice", stakes: 0.4, emotion: "calm", intensity: 0.4 } },
  };
  const people: RigPerson[] = [
    { id: "you", at: at.you, yaw: at.youYaw, room: spot.room ?? 0.6 },
    { id: O, at: at.him, yaw: at.himYaw, room: spot.room ?? 0.6, ...(boss ? { rest: "idle-boss", talk: ["talk-boss", "idle-talk"], jacket: true } : {}) },
  ];
  return { script, career: careerContext(c), people, live: { side: spot.side, seed: 7 }, opening: from ? Math.max(1.1, intro - 0.6) : 1.1, intro, who: { id: O, role, name: info?.short ?? "" } };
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
 *  moved to start when the live talk's hour ends; its own cast entries for "you" and him are dropped (they are
 *  already standing there), anyone new in it joins; its first camera blends in over `blend` seconds. */
export function withCutScene(talk: Talk3D, cut: CutsceneScript, blend = 0.9): Talk3D | null {
  if (cut.set.location !== talk.script.set.location) return null;
  const at = LIVE;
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
  const st = stand(SPOTS[set.location]);
  const id = mode === "solo" ? personId : "you";
  const at = mode === "solo" ? st.him : st.you;
  const from = mode === "solo" ? st.you : st.him;
  // the phone's camera a couple of metres off, at head height, so his head and shoulders fill the
  // upright frame (from the other spot, 1.1 m away and long-lensed, it filled the phone with his shirt)
  const dx = from[0] - at[0], dz = from[2] - at[2], len = Math.hypot(dx, dz) || 1, back = 1.9;
  // (a woman is shorter than the men's 1.83 m: the camera comes down with her, k = her height / 1.83)
  const cam = { pos: [at[0] + (dx / len) * back, 1.6 * k, at[2] + (dz / len) * back] as Vec3, look: [at[0], 1.5 * k, at[2]] as Vec3, lens: 30 };
  const cast: CastMember[] = [{ id, role: mode === "solo" ? role : "you", mark: at, face: Math.atan2(from[0] - at[0], from[2] - at[2]) * (180 / Math.PI), ...(her ? { look: her } : {}) }];
  const tracks: Track[] = [
    ...(mode === "solo" ? [] : [
      { type: "clip", actor: "you", at: 0, clip: "idle", loop: true } as Track,
      { type: "prop", prop: "phone", at: 0, action: "attach", actor: "you", hand: "R" } as Track,
      { type: "look", actor: "you", at: 0, dur: LIVE, target: { prop: "phone" }, amount: 0.8 } as Track,
    ]),
    { type: "camera", at: 0, dur: LIVE, name: mode === "solo" ? "Him, on the call" : "You, with your phone", cut: "cut", shot: { preset: "medium-close", subject: { actor: id, part: "head" }, fixed: cam } },
  ];
  const script: CutsceneScript = {
    id: `talk3d-${mode}-${set.location}`, title: name, duration: LIVE, set, cast,
    props: mode === "alone" ? [{ id: "phone", kind: "phone" }] : [], tracks, beats: [], seed: 7,
    source: { kind: "fixture", event: { kind: "mentor-advice", stakes: 0.3, emotion: "calm", intensity: 0.3 } },
  };
  // on a call he looks into the lens; you, alone, only stand there (the script does that)
  const people: RigPerson[] = mode === "solo" ? [{ id, eyesOn: cam.pos }] : [];
  return { script, career: careerContext(c), people, live: { ownCamera: true, seed: 7 }, opening: 0.4, intro: 0, who: { id, role: mode === "solo" ? role : "you", name } };
}
