/**
 * THE STORY BEATS (job I, 28 Nov 2026) — the short moments a story's choice can lead to, on the one
 * cut-scene system: each is a beat (tracks + shot intents, like beats.ts) and a story plan (place,
 * the other person, acts), so `generateScript(event, seed)` makes the scene and the cinema rules
 * shoot it. Nothing here is a bespoke loop.
 *
 * Harry, 28 Nov 2026: "It's not always cut scenes. It can actually be more so 3D scenes where you're
 * talking to someone. Sometimes the options you pick will lead to different cut scenes." So these are
 * SHORT and NON-INTERACTIVE (3 to 12 s): the drive with the call on the speaker, the car park, the
 * sofa with the text, a mug pushed across a table, a hand-over, a handshake. Conversations happen in
 * the live 3D talk scenes, never here. A scene shows at most two short lines (a call, a text).
 *
 * The event's `detail` fills a scene from the story: `lines` (the call or the text: who and what),
 * `otherRole` (who the other person is cast as) and `where` (a caption for the place and time).
 *
 * The library (which id is which kind, what it fits) is storyScenes.ts.
 */
import { CAR_FIT, FRONT_DOORS, WALL_T } from "../transitions/plan";
import type { CastMember, EventKind, PropSpec, Role, Target, Track, Vec3 } from "./types";
import type { BeatCtx, BeatDef, BeatOut, ShotIntent } from "./beats";
import type { Story } from "./story";
import { performFor, handshake, tunnelLineUp, walkOut, farewellWalk, applause } from "./beats";
import { CAR } from "./presets/locations";

const Y = (c: BeatCtx): Target => ({ actor: c.ids.you });
const O = (c: BeatCtx): Target => ({ actor: c.ids.other ?? c.ids.you });
const CAP_MAX = 2;

/** Seconds a line stays up: enough to read on a phone. */
const readTime = (text: string) => Math.min(4.2, 1.4 + text.length * 0.045);

/** The story's lines as captions from `t` (at most two), and how long they take. */
function lineCaptions(c: BeatCtx, t: number, speakerYou?: string): { tracks: Track[]; dur: number } {
  const lines = (c.ev.detail?.lines ?? []).slice(0, CAP_MAX);
  const tracks: Track[] = [];
  let at = t;
  for (const l of lines) {
    const d = readTime(l.text);
    tracks.push({ type: "caption", at, dur: d, text: l.text, style: "subtitle", speaker: l.who });
    if (speakerYou && l.who === "You") tracks.push({ type: "speak", actor: speakerYou, at: at + 0.1, dur: d - 0.3, line: l.text });
    at += d + 0.15;
  }
  return { tracks, dur: at - t };
}

/** The place and time as a lower third at the start ("Thursday · the training ground"). */
const whereCaption = (c: BeatCtx, t: number): Track[] => (c.ev.detail?.where ? [{ type: "caption", at: t + 0.3, dur: 2.2, text: c.ev.detail.where, style: "lower-third" }] : []);

const def = (id: string, kinds: EventKind[], at: BeatDef["at"], act: BeatDef["act"], build: (c: BeatCtx, t: number) => BeatOut): BeatDef => ({
  id, act, at, weight: (e) => (kinds.includes(e.kind) ? 1 : 0), build,
});

// ═════════════════════════════ IN THE CAR ═══════════════════════════════

/** Both hands on the wheel (world points either side of its top). */
const onWheel = (who: string, at: number, dur: number): Track[] => ([-1, 1] as const).map((s) => ({
  type: "reach", actor: who, hand: s < 0 ? "R" : "L", at, dur, blendIn: 0,
  target: { point: [CAR.driverX - s * 0.15, CAR.wheelY + 0.05, CAR.wheelZ + 0.05] as Vec3 },
  along: [0, 0.6, 0.6] as Vec3, palm: [s * 0.8, 0, 0.3] as Vec3, grip: "grip",
} as Track));

const WINDSCREEN = { pos: [-0.25, 1.3, 2.35] as Vec3, look: [CAR.driverX, 1.12, 0] as Vec3, lens: 34 };
const SIDE_WINDOW = { pos: [-2.25, 1.2, 0.2] as Vec3, look: [CAR.driverX, 1.1, 0.15] as Vec3, lens: 36 };
const ALONGSIDE = { pos: [-3.4, 1.9, 4.6] as Vec3, look: [-0.2, 0.95, 0.2] as Vec3, lens: 26 };

/** The drive: you at the wheel, the road running past; a call on the speaker (its lines as captions), or
 *  (drive-past) nothing said, a look out of the side window at the ground, eyes back on the road. */
export const driveBeat = def("story-drive-on", ["story-drive"], ["car"], "moment", (c, t) => {
  const you = c.ids.you;
  const call = (c.ev.detail?.lines ?? []).length > 0;
  const caps = lineCaptions(c, t + 2.0, you);
  const d = call ? 2.0 + caps.dur + 1.4 : 6.2;
  const perf = performFor(c.ev.emotion, c.ev.intensity ?? 0.5, c.valence);
  const tr: Track[] = [
    { type: "clip", actor: you, at: 0, clip: "sit" },
    ...onWheel(you, t, d + 1),
    { type: "look", actor: you, at: t, dur: d, target: { point: [CAR.driverX, 1.2, 14] }, amount: 0.7 },
    { type: "face", actor: you, at: t, expression: call ? "focused" : perf.face, amount: 0.7 },
    ...whereCaption(c, t),
  ];
  const shots: ShotIntent[] = [
    { at: t, dur: 2.0, purpose: "establish", subject: Y(c), weight: 1, name: "On the road", hint: { preset: "wide", fixed: ALONGSIDE, move: "dolly-in", moveAmount: 0.1 } },
  ];
  if (call) {
    tr.push(
      { type: "look", actor: you, at: t + 2.0, dur: 0.9, target: { prop: "phone" }, amount: 0.8 },
      ...caps.tracks,
      { type: "face", actor: you, at: t + 2.0 + caps.dur, expression: perf.face, amount: 0.8 },
    );
    shots.push(
      { at: t + 2.0, dur: 1.0, purpose: "detail", subject: { prop: "phone" }, weight: 0.7, name: "The phone on the dash", hint: { preset: "insert", lens: 40 } },
      { at: t + 3.0, dur: Math.max(1.2, caps.dur - 1.0), purpose: "emotion", subject: Y(c), weight: 1, name: "Through the windscreen", hint: { preset: "medium-close", fixed: WINDSCREEN } },
      { at: t + 2.0 + caps.dur, dur: d - 2.0 - caps.dur, purpose: "reaction", subject: Y(c), weight: 0.9, name: "Eyes on the road", hint: { preset: "profile", fixed: SIDE_WINDOW } },
    );
  } else {
    tr.push(
      { type: "look", actor: you, at: t + 2.2, dur: 1.8, target: { point: [-9, 2, 2] }, amount: 0.9, blendIn: 0.4, blendOut: 0.5 },
      { type: "face", actor: you, at: t + 2.2, expression: c.valence < 0 ? "sad" : "tense", amount: 0.8 },
    );
    shots.push(
      { at: t + 2.0, dur: 2.2, purpose: "emotion", subject: Y(c), weight: 1, name: "The ground goes past", hint: { preset: "profile", fixed: SIDE_WINDOW } },
      { at: t + 4.2, dur: d - 4.2, purpose: "reaction", subject: Y(c), weight: 0.9, name: "Eyes front", hint: { preset: "medium-close", fixed: WINDSCREEN } },
    );
  }
  return { name: call ? "The call on the speaker" : "Driving past", act: "moment", dur: d, tracks: tr, shots };
});

// ═════════════════════════════ THE CAR PARK ═════════════════════════════

const CAR_AT: Vec3 = [4.2, 0, -3.6];
/** Pulled up at the training ground: out of the car with your bag, across to the pitches. Someone waiting nods. */
export const carParkBeat = def("story-car-park-arrive", ["story-car-park"], ["training-ground"], "setup", (c, t) => {
  const you = c.ids.you, other = c.ids.other;
  const d = 5.2;
  const tr: Track[] = [
    { type: "place", actor: you, at: t, to: [3.3, 0, -1.9], yaw: 200 },
    { type: "prop", prop: "bag", at: t, action: "attach", actor: you, hand: "R", dur: 0.01 },
    { type: "move", actor: you, at: t + 0.5, dur: 3.9, path: [[1.6, 0, -0.2], [0.5, 0, 1.2]], gait: c.valence < 0 ? "walk-sad" : "walk", ease: 0.3 },
    { type: "face", actor: you, at: t, expression: performFor(c.ev.emotion, 0.5, c.valence).face, amount: 0.6 },
    ...whereCaption(c, t),
  ];
  if (other) tr.push(
    { type: "look", actor: other, at: t, dur: d, target: { actor: you, part: "head" }, amount: 0.8 },
    { type: "pose", actor: other, at: t + 3.6, dur: 1.5, pose: "nod" },
    { type: "look", actor: you, at: t + 3.2, dur: d - 3.2, target: { actor: other, part: "eyes" }, amount: 0.9 },
  );
  return {
    name: "The car park", act: "setup", dur: d, tracks: tr,
    // your real car (the transition clips' prop) and its driver's door, shut: the door is its own piece on its
    // hinge (car-local [-width/2, 0, door.z0], turned with the car's 90°)
    props: [{ id: "car", kind: "car", at: CAR_AT, yaw: 90, label: "hatch" }, { id: "cdoor", kind: "car-door", at: [CAR_AT[0] + CAR_FIT.hatch.door.z0, 0, CAR_AT[2] + CAR_FIT.hatch.width / 2], yaw: 90, label: "hatch" }, { id: "bag", kind: "bag" }],
    shots: [
      { at: t, dur: 1.9, purpose: "establish", subject: Y(c), weight: 1, name: "Pulls in", hint: { preset: "wide", yaw: 200, lens: 26 } },
      { at: t + 1.9, dur: 1.8, purpose: "follow", subject: Y(c), weight: 0.8, name: "Across to the pitches", hint: { preset: "medium-wide", move: "follow" } },
      { at: t + 3.7, dur: d - 3.7, purpose: other ? "two" : "emotion", subject: Y(c), subject2: other ? O(c) : undefined, weight: 1, name: other ? "A nod" : "Another day" },
    ],
  };
});

// ═════════════════════════════ THE DRESSING ROOM ════════════════════════

/** You walk into the dressing room; the lads at their pegs look up, one nods. */
export const dressingRoomBeat = def("story-dressing-room-in", ["story-dressing-room"], ["dressing-room"], "setup", (c, t) => {
  const you = c.ids.you, mates = c.ids.mates;
  const d = 5.0;
  const spots: [Vec3, number][] = [[[-2.0, 0, -1.0], 90], [[2.0, 0, -0.9], -90], [[2.0, 0, 1.5], -90]];
  const tr: Track[] = [
    { type: "place", actor: you, at: t, to: "door", yaw: 180 },
    { type: "move", actor: you, at: t + 0.2, dur: 3.0, path: [[-0.4, 0, 1.4], [-1.3, 0, 0.6]], gait: c.valence < 0 ? "walk-sad" : "walk", ease: 0.3 },
    { type: "turn", actor: you, at: t + 3.3, dur: 0.6, to: { actor: mates[1] ?? mates[0] ?? you } },
    { type: "face", actor: you, at: t, expression: performFor(c.ev.emotion, 0.5, c.valence).face, amount: 0.6 },
    ...whereCaption(c, t),
  ];
  mates.forEach((m, i) => tr.push(
    { type: "clip", actor: m, at: 0, clip: "idle", from: i * 0.8 },
    { type: "look", actor: m, at: t + 0.8 + i * 0.3, dur: d, target: { actor: you, part: "head" }, amount: 0.8 },
    ...(i === 1 ? [{ type: "pose", actor: m, at: t + 3.6, dur: 1.4, pose: "nod" } as Track] : []),
  ));
  return {
    name: "Into the dressing room", act: "setup", dur: d, tracks: tr,
    cast: mates.map((m, i) => ({ id: m, role: "teammate" as Role, mark: spots[i % spots.length][0], face: spots[i % spots.length][1] })),
    shots: [
      { at: t, dur: 1.8, purpose: "establish", subject: Y(c), weight: 1, name: "The dressing room" },
      { at: t + 1.8, dur: 1.6, purpose: "follow", subject: Y(c), weight: 0.8, name: "To your peg", hint: { preset: "medium", move: "follow" } },
      { at: t + 3.4, dur: d - 3.4, purpose: "emotion", subject: Y(c), weight: 1, name: "Looks round" },
    ],
  };
});

// ═════════════════════════════ THE SOFA ═════════════════════════════════

/** On the sofa at home, the phone in your hand: the text comes up (its lines as captions), you put the phone down. */
export const sofaBeat = def("story-sofa-text", ["story-sofa"], ["lounge"], "moment", (c, t) => {
  const you = c.ids.you;
  const caps = lineCaptions(c, t + 1.6);
  const read = Math.max(2.2, caps.dur);
  const d = 1.6 + read + 1.8;
  const perf = performFor(c.ev.emotion, c.ev.intensity ?? 0.5, c.valence);
  return {
    name: "A text on the sofa", act: "moment", dur: d,
    props: [{ id: "phone", kind: "phone" }],
    tracks: [
      { type: "clip", actor: you, at: 0, clip: "sit" },
      { type: "prop", prop: "phone", at: t, action: "attach", actor: you, hand: "R", dur: 0.01 },
      { type: "reach", actor: you, hand: "R", at: t, dur: 1.6 + read, target: { actor: you, local: [-0.08, 0.74, 0.36] }, along: [0.2, 0.9, 0.2], palm: [0, 0.2, -1], grip: "grip", blendIn: 0.3, blendOut: 0.6 },
      { type: "reach", actor: you, hand: "L", at: t, dur: d + 1, target: { actor: you, local: [0.2, 0.62, 0.32] }, along: [-0.2, -0.2, 1], palm: [0, -1, 0], blendIn: 0 },
      { type: "look", actor: you, at: t + 0.4, dur: 1.2 + read, target: { prop: "phone" }, amount: 0.95 },
      { type: "look", actor: you, at: t + 1.6 + read, dur: 1.8, target: { mark: "tv" }, amount: 0.7 },
      { type: "face", actor: you, at: t, expression: "focused", amount: 0.6 },
      { type: "face", actor: you, at: t + 1.6 + read * 0.5, expression: perf.face, amount: 0.9 },
      ...caps.tracks,
      ...whereCaption(c, t),
    ],
    shots: [
      { at: t, dur: 1.6, purpose: "establish", subject: Y(c), weight: 1, name: "Home" },
      { at: t + 1.6, dur: read * 0.45, purpose: "detail", subject: { prop: "phone" }, weight: 0.8, name: "The text", hint: { preset: "insert", lens: 40 } },
      { at: t + 1.6 + read * 0.45, dur: read * 0.55, purpose: "emotion", subject: Y(c), weight: 1, name: "Reads it" },
      { at: t + 1.6 + read, dur: 1.8, purpose: "reaction", subject: Y(c), weight: 0.9, name: "Puts it down", hint: { preset: "medium" } },
    ],
  };
});

// ═════════════════════════════ A TABLE FOR TWO ══════════════════════════

const tableProps = (pub: boolean): PropSpec[] => [
  { id: "chairY", kind: "chair", at: "chairpos.you", yaw: 180 }, { id: "chairO", kind: "chair", at: "chairpos.other", yaw: 0 },
  { id: "mug", kind: "mug", at: "table.other", color: pub ? "#c8942f" : "#f2efe8" },
];
const seatedHands = (who: string, at: number, dur: number, lap = false): Track[] => [
  // the pub's table (the office desk's size) is close: a forearm on it; the canteen's chairs sit back from its tables: a hand on the knee
  { type: "reach", actor: who, hand: "L", at, dur, target: { actor: who, local: lap ? [0.17, 0.6, 0.32] : [0.19, 0.795, 0.4] }, along: [-0.25, -0.15, 1], palm: [-0.15, -1, 0.05], blendIn: 0 },
];

/** At a table (the canteen, the pub corner): the other pushes a mug across to you; you take it, a nod, nothing said. */
export const tableBeat = def("story-table-mug", ["story-canteen", "story-pub"], ["canteen", "pub"], "moment", (c, t) => {
  const you = c.ids.you, other = c.ids.other!;
  const d = 5.6;
  const perf = performFor(c.ev.emotion, c.ev.intensity ?? 0.5, c.valence);
  // the compound's canteen: side by side on its chairs (he is on your left), lower seats, no office chairs
  const side = c.loc === "canteen";
  const takeHand = side ? "L" : "R";
  return {
    name: "A mug pushed across", act: "moment", dur: d,
    props: side ? [{ id: "mug", kind: "mug", at: "table.other" }] : tableProps(true),
    tracks: [
      { type: "clip", actor: you, at: 0, clip: side ? "sit-listen" : "sit" },
      { type: "clip", actor: other, at: 0, clip: side ? "sit-listen" : "sit-boss" },
      ...(side ? [
        { type: "reach", actor: you, hand: "R", at: t, dur: d + 1, target: { actor: you, local: [-0.17, 0.6, 0.32] }, along: [0.25, -0.15, 1], palm: [0.15, -1, 0.05], blendIn: 0 } as Track,
        { type: "reach", actor: other, hand: "L", at: t, dur: d + 1, target: { actor: other, local: [0.17, 0.6, 0.32] }, along: [-0.25, -0.15, 1], palm: [-0.15, -1, 0.05], blendIn: 0 } as Track,
        { type: "reach", actor: you, hand: "L", at: t, dur: 2.4, target: { actor: you, local: [0.17, 0.6, 0.32] }, along: [-0.25, -0.15, 1], palm: [-0.15, -1, 0.05], blendIn: 0, blendOut: 0.4 } as Track,
        { type: "pose", actor: other, at: t + 0.5, dur: 1.9, pose: "lean-in", amount: 0.6 } as Track,
        { type: "pose", actor: you, at: t + 2.3, dur: d - 2.3, pose: "lean-in", amount: 0.5 } as Track,
      ] : [
        ...seatedHands(you, t, d + 1), ...seatedHands(other, t, d + 1),
        { type: "reach", actor: you, hand: "R", at: t, dur: 2.4, target: { actor: you, local: [-0.19, 0.795, 0.4] }, along: [0.25, -0.15, 1], palm: [0.15, -1, 0.05], blendIn: 0, blendOut: 0.4 } as Track,
      ]),
      { type: "reach", actor: other, hand: "R", at: t + 0.6, dur: 1.7, target: { prop: "mug", handle: "grip" }, grip: "grip", blendIn: 0.35, blendOut: 0.4 },
      { type: "prop", prop: "mug", at: t + 1.0, action: "place", to: "table.you", dur: 0.9 },
      { type: "reach", actor: you, hand: takeHand, at: t + 2.4, dur: d - 2.4 + 1, target: { prop: "mug", handle: "grip" }, grip: "grip", blendIn: 0.4 },
      { type: "look", actor: you, at: t, dur: 2.2, target: { prop: "mug" }, amount: 0.7 },
      { type: "look", actor: you, at: t + 2.4, dur: d, target: { actor: other, part: "eyes" }, amount: 0.9 },
      { type: "look", actor: other, at: t, dur: d, target: { actor: you, part: "eyes" }, amount: 0.85 },
      { type: "pose", actor: other, at: t + 3.2, dur: 1.4, pose: "nod" },
      { type: "face", actor: other, at: t, expression: c.valence < 0 ? "sad" : "smile", amount: 0.6 },
      { type: "face", actor: you, at: t + 2.6, expression: perf.face === "elated" ? "smile" : perf.face, amount: 0.8 },
      ...whereCaption(c, t),
    ],
    shots: [
      { at: t, dur: 1.0, purpose: "establish", subject: Y(c), subject2: O(c), weight: 1, name: c.loc === "pub" ? "The corner table" : "The canteen" },
      { at: t + 1.0, dur: 1.3, purpose: "detail", subject: { prop: "mug" }, weight: 0.8, name: "Across the table", hint: { preset: "insert", lens: 40 } },
      { at: t + 2.3, dur: 1.6, purpose: "emotion", subject: O(c), subject2: Y(c), weight: 0.9, name: "A nod" },
      { at: t + 3.9, dur: d - 3.9, purpose: "reaction", subject: Y(c), subject2: O(c), weight: 1, name: "You" },
    ],
  };
});

// ═════════════════════════════ PEOPLE, STANDING ═════════════════════════

/** Where the other person comes from and stops, per place (two people standing ~0.9 m apart, face to face). */
const MEET: Partial<Record<BeatCtx["loc"], { you: Vec3; youYaw: number; from: Vec3; to: Vec3 }>> = {
  "training-ground": { you: [0.5, 0, 1.5], youYaw: 200, from: [-1.6, 0, -1.6], to: [0.2, 0, 0.62] },
  garden: { you: [0, 0, -2.2], youYaw: 0, from: [0.8, 0, 4.5], to: [0.05, 0, -1.3] },
  "dressing-room": { you: [-0.6, 0, -0.4], youYaw: 90, from: [0, 0, 3.0], to: [0.3, 0, -0.4] },
  tunnel: { you: [-0.4, 0, 8.6], youYaw: 0, from: [0.4, 0, 13.5], to: [-0.3, 0, 9.5] },
  pitch: { you: [0, 0, 41], youYaw: 180, from: [3, 0, 37], to: [0, 0, 40.1] },
  street: { you: [1.2, 0, 7], youYaw: 180, from: [-2, 0, 3], to: [1.1, 0, 6.1] },
  // your own front door (the transition clips' set, transitionSets.ts: the wall on z 0, outside -z): you on the
  // step with the door open behind you, he comes up the path
  "front-door": { you: [0.02, 0, -0.5], youYaw: 180, from: [0.25, 0, -5.2], to: [0.04, 0, -1.4] },
};

/** He walks up to you and stops, face to face (the setup for a hand-over or a handshake). */
export const walkUpBeat: BeatDef = {
  id: "story-walk-up", act: "setup", at: ["training-ground", "garden", "dressing-room", "tunnel", "pitch", "street", "front-door"],
  weight: (e) => (["story-hand-over", "story-handshake", "story-doorstep", "story-kit-room", "legend-handshake"].includes(e.kind) ? 1 : 0),
  build: (c, t) => {
    const you = c.ids.you, other = c.ids.other!;
    const m = MEET[c.loc] ?? MEET["training-ground"]!;
    const d = 3.4;
    return {
      name: "He comes over", act: "setup", dur: d,
      tracks: [
        { type: "place", actor: you, at: t, to: m.you, yaw: m.youYaw },
        { type: "place", actor: other, at: t, to: m.from, yaw: { actor: you } },
        { type: "clip", actor: you, at: t, clip: "idle" },
        { type: "move", actor: other, at: t + 0.2, dur: 2.9, path: [m.to], gait: "walk", ease: 0.4, facing: { actor: you } },
        { type: "turn", actor: you, at: t + 1.2, dur: 0.8, to: { actor: other } },
        { type: "look", actor: you, at: t + 0.6, dur: d, target: { actor: other, part: "head" }, amount: 0.85 },
        { type: "look", actor: other, at: t + 0.4, dur: d, target: { actor: you, part: "eyes" }, amount: 0.9 },
        { type: "face", actor: other, at: t, expression: c.valence < 0 ? "sad" : "smile", amount: 0.6 },
        ...whereCaption(c, t),
      ],
      shots: [
        { at: t, dur: 1.8, purpose: "establish", subject: Y(c), subject2: O(c), weight: 1, name: "He comes over" },
        { at: t + 1.8, dur: d - 1.8, purpose: "two", subject: O(c), subject2: Y(c), weight: 0.8, name: "Face to face" },
      ],
    };
  },
};

/** Something changes hands: he gives it to you (a watch, a medal, a scarf; your shirt in the kit room), or you
 *  give it to him (detail.record "shirt:you"). The one who takes it looks down at it; a hand on the shoulder; he goes. */
export const handOverBeat: BeatDef = {
  id: "story-hand-over-give", act: "moment", at: ["training-ground", "garden", "dressing-room", "tunnel", "pitch", "street"],
  weight: (e) => (e.kind === "story-hand-over" || e.kind === "story-kit-room" ? 1 : 0),
  build: (c, t) => {
    const you = c.ids.you, other = c.ids.other!;
    const kitRoom = c.ev.kind === "story-kit-room";
    const [thing, by] = (c.ev.detail?.record ?? "watch").split(":");
    const kind: PropSpec["kind"] = kitRoom ? "shirt" : (["watch", "medal", "shirt", "scarf"] as const).find((k) => k === thing) ?? "watch";
    const youGive = !kitRoom && by === "you";
    const giver = youGive ? you : other, taker = youGive ? other : you;
    const G = youGive ? Y(c) : O(c), K = youGive ? O(c) : Y(c);
    const item = kind === "shirt" ? "shirt" : "gift";
    const d = kitRoom ? 6.2 : 5.6;
    const perf = performFor(c.ev.emotion, c.ev.intensity ?? 0.6, c.valence);
    const tr: Track[] = [
      { type: "prop", prop: item, at: t, action: "attach", actor: giver, hand: "R", dur: 0.01 },
      { type: "reach", actor: giver, hand: "R", at: t, dur: 1.9, target: { actor: taker, local: [-0.12, 1.05, 0.38] }, grip: "grip", palm: [0, 1, 0], along: [0, 0, 1], blendIn: 0.6, blendOut: 0.4 },
      { type: "reach", actor: taker, hand: "R", at: t + 0.7, dur: 1.6, target: { actor: taker, local: [-0.12, 1.02, 0.36] }, grip: "grip", palm: [0, 1, 0], along: [0, 0, 1], blendIn: 0.5, blendOut: 0.3 },
      // from one hand straight into the other (the two hands are together here): an attach eases in from the
      // prop's resting place, which for a held thing is nowhere (under the floor), and the insert is aimed then
      { type: "prop", prop: item, at: t + 1.5, action: "attach", actor: taker, hand: "R", dur: 0.01 },
      { type: "look", actor: taker, at: t + 0.6, dur: 2.2, target: { prop: item }, amount: 0.95 },
      { type: "look", actor: taker, at: t + 2.8, dur: d - 2.8, target: { actor: giver, part: "eyes" }, amount: 0.9 },
      { type: "face", actor: taker, at: t + 1.6, expression: perf.face === "elated" ? "smile" : perf.face, amount: 0.9 },
      { type: "reach", actor: giver, hand: "L", at: t + 2.4, dur: 1.4, target: { actor: taker, part: "shoulder.R" }, offset: [0, 0.05, 0], grip: "flat", palm: [0, -1, 0.2], along: [1, 0, 0.3], blendIn: 0.4, blendOut: 0.4 },
      { type: "pose", actor: giver, at: t + 2.6, dur: 1.2, pose: "nod" },
    ];
    // he goes when he has given you his thing; when it is yours he stands there holding it up
    if (!youGive) tr.push({ type: "move", actor: other, at: t + 4.0, dur: d - 4.0, path: [[2.2, 0, -1.4]].map(([x, y, z]) => [x + (MEET[c.loc]?.to[0] ?? 0), y, z + (MEET[c.loc]?.to[2] ?? 0)] as Vec3), gait: "walk", ease: 0.3 });
    if (kind === "shirt") tr.push({ type: "pose", actor: taker, at: t + 4.2, dur: d - 4.2, pose: "hold-shirt-up", prop: "shirt", blendIn: 0.5 });
    return {
      name: kitRoom ? "Your shirt" : youGive ? "Into his hand" : "Into your hand", act: "moment", dur: d, tracks: tr,
      props: [{ id: item, kind }],
      shots: [
        { at: t, dur: 1.5, purpose: "two", subject: G, subject2: K, weight: 0.8, name: youGive ? "You hold it out" : "He holds it out" },
        { at: t + 1.5, dur: 1.3, purpose: "detail", subject: { prop: item }, weight: 0.9, name: youGive ? "In his hand" : "In your hand", hint: { preset: "insert", lens: kind === "watch" || kind === "medal" || kitRoom ? 42 : 28 } },
        { at: t + 2.8, dur: 1.4, purpose: "emotion", subject: K, subject2: G, weight: 1, name: youGive ? "Him" : "You" },
        { at: t + 4.2, dur: d - 4.2, purpose: "reaction", subject: K, subject2: G, weight: 0.9, name: kind === "shirt" ? "Holds it up" : "Watches him go", hint: { preset: "medium-close", move: "push" } },
      ],
    };
  },
};

// ═════════════════════════════ THE PHYSIO ROOM ══════════════════════════

/** The physio comes in, looks at your knee with you, a hand on your shoulder. */
export const physioBeat = def("story-physio-look", ["story-physio"], ["dressing-room"], "moment", (c, t) => {
  const you = c.ids.you, other = c.ids.other!;
  const d = 5.4;
  return {
    name: "The physio room", act: "moment", dur: d,
    tracks: [
      { type: "place", actor: you, at: t, to: [-0.9, 0, -0.6], yaw: 60 },
      { type: "place", actor: other, at: t, to: [0, 0, 2.6], yaw: { actor: you } },
      { type: "pose", actor: you, at: t, dur: d, pose: "hands-on-hips", amount: 0.8, blendIn: 0 },
      { type: "move", actor: other, at: t + 0.2, dur: 2.4, path: [[-0.15, 0, 0.15]], gait: "walk", ease: 0.4, facing: { actor: you } },
      { type: "look", actor: you, at: t, dur: 2.6, target: { actor: you, part: "knee.R" }, amount: 0.7 },
      { type: "look", actor: you, at: t + 2.8, dur: d - 2.8, target: { actor: other, part: "eyes" }, amount: 0.9 },
      { type: "look", actor: other, at: t + 1.0, dur: 1.8, target: { actor: you, part: "knee.R" }, amount: 0.8 },
      { type: "look", actor: other, at: t + 2.8, dur: d - 2.8, target: { actor: you, part: "eyes" }, amount: 0.9 },
      { type: "reach", actor: other, hand: "R", at: t + 3.0, dur: 1.8, target: { actor: you, part: "shoulder.L" }, offset: [0, 0.05, 0], grip: "flat", palm: [0, -1, 0.2], along: [-1, 0, 0.3], blendIn: 0.4, blendOut: 0.4 },
      { type: "face", actor: you, at: t, expression: c.valence > 0 ? "smile" : "tense", amount: 0.8 },
      { type: "face", actor: other, at: t + 2.8, expression: c.valence < 0 ? "sad" : "smile", amount: 0.7 },
      ...whereCaption(c, t),
    ],
    shots: [
      { at: t, dur: 1.6, purpose: "establish", subject: Y(c), weight: 1, name: "The physio room" },
      { at: t + 1.6, dur: 1.4, purpose: "two", subject: O(c), subject2: Y(c), weight: 0.8, name: "The knee" },
      { at: t + 3.0, dur: d - 3.0, purpose: "emotion", subject: Y(c), subject2: O(c), weight: 1, name: "Hand on the shoulder" },
    ],
  };
});

// ═════════════════════════════ THE TOUCHLINE ════════════════════════════

/** On the touchline: the gaffer points you on, you nod and jog onto the pitch. */
export const benchBeat = def("story-bench-on", ["story-bench"], ["pitch"], "moment", (c, t) => {
  const you = c.ids.you, other = c.ids.other!;
  const d = 5.6;
  return {
    name: "On the touchline", act: "moment", dur: d,
    tracks: [
      { type: "place", actor: you, at: t, to: [-32.6, 0, 40], yaw: -90 },
      { type: "place", actor: other, at: t, to: [-33.5, 0, 40.8], yaw: { actor: you } },
      { type: "clip", actor: you, at: t, clip: "idle" },
      { type: "clip", actor: other, at: t + 0.6, clip: "point", dur: 1.6, blendIn: 0.3, blendOut: 0.4 },
      { type: "look", actor: other, at: t, dur: 3.0, target: { actor: you, part: "eyes" }, amount: 0.9 },
      { type: "look", actor: you, at: t, dur: 2.6, target: { actor: other, part: "eyes" }, amount: 0.9 },
      { type: "pose", actor: you, at: t + 2.0, dur: 1.2, pose: "nod" },
      { type: "face", actor: you, at: t + 2.0, expression: "determined", amount: 0.9 },
      { type: "move", actor: you, at: t + 3.2, dur: d - 3.2, path: [[-29.4, 0, 39.4]], gait: "jog", ease: 0.3 },
      { type: "sound", at: t, cue: "crowd-murmur", volume: 0.7 },
      ...whereCaption(c, t),
    ],
    shots: [
      { at: t, dur: 1.6, purpose: "two", subject: Y(c), subject2: O(c), weight: 1, name: "The touchline" },
      { at: t + 1.6, dur: 1.6, purpose: "emotion", subject: Y(c), subject2: O(c), weight: 1, name: "You're on" },
      { at: t + 3.2, dur: d - 3.2, purpose: "follow", subject: Y(c), weight: 0.8, name: "On you go", hint: { preset: "medium-wide", move: "follow" } },
    ],
  };
});

// ═════════════════════════════ THE PARK ═════════════════════════════════

/** A walk side by side, slow, then you both stop and look at each other. */
export const parkBeat = def("story-park-walk", ["story-park"], ["garden", "training-ground"], "moment", (c, t) => {
  const you = c.ids.you, other = c.ids.other!;
  const d = 6.4, walk = 4.4;
  return {
    name: "A walk", act: "moment", dur: d,
    tracks: [
      { type: "place", actor: you, at: t, to: [-0.45, 0, 9.2], yaw: 180 },
      { type: "place", actor: other, at: t, to: [0.5, 0, 9.4], yaw: 180 },
      { type: "move", actor: you, at: t + 0.1, dur: walk, path: [[-0.45, 0, 3.6]], gait: "walk", ease: 0.2 },
      { type: "move", actor: other, at: t, dur: walk + 0.1, path: [[0.5, 0, 3.6]], gait: "walk", ease: 0.2 },
      { type: "turn", actor: you, at: t + walk + 0.2, dur: 0.7, to: { actor: other } },
      { type: "turn", actor: other, at: t + walk + 0.3, dur: 0.7, to: { actor: you } },
      { type: "look", actor: you, at: t + walk, dur: d - walk, target: { actor: other, part: "eyes" }, amount: 0.9 },
      { type: "look", actor: other, at: t + walk, dur: d - walk, target: { actor: you, part: "eyes" }, amount: 0.9 },
      { type: "face", actor: you, at: t + walk, expression: performFor(c.ev.emotion, 0.5, c.valence).face, amount: 0.8 },
      ...whereCaption(c, t),
    ],
    shots: [
      { at: t, dur: 2.0, purpose: "establish", subject: Y(c), subject2: O(c), weight: 1, name: "The park" },
      { at: t + 2.0, dur: walk - 2.0, purpose: "follow", subject: Y(c), subject2: O(c), weight: 0.8, name: "Side by side", hint: { preset: "medium-wide", move: "follow" } },
      { at: t + walk, dur: d - walk, purpose: "two", subject: Y(c), subject2: O(c), weight: 1, name: "They stop" },
    ],
  };
});

// ═════════════════════════════ A QUIET MOMENT ═══════════════════════════

/** People standing quietly, heads bowed. Nothing said, nothing acted (a farewell or a remembrance: never dramatised). */
export const quietBeat = def("story-quiet-stand", ["story-quiet"], ["garden", "training-ground", "pitch"], "moment", (c, t) => {
  const you = c.ids.you, mates = c.ids.mates;
  const d = 6.0;
  const row = (i: number): Vec3 => [(-1.6 + i * 0.95) + (i % 2 ? 0.05 : -0.04), 0, 2.4 + (i % 2) * 0.25];
  const tr: Track[] = [
    { type: "place", actor: you, at: t, to: [0.3, 0, 2.5], yaw: 180 },
    { type: "pose", actor: you, at: t, dur: d, pose: "head-down", amount: 0.45, blendIn: 0 },
    { type: "face", actor: you, at: t, expression: "sad", amount: 0.5 },
    ...whereCaption(c, t),
  ];
  mates.forEach((m, i) => tr.push(
    { type: "clip", actor: m, at: 0, clip: "idle", from: i * 0.7 },
    { type: "pose", actor: m, at: t, dur: d, pose: "head-down", amount: 0.35 + (i % 3) * 0.08, blendIn: 0 },
  ));
  const spots = [0, 1, 3, 4].slice(0, mates.length);
  return {
    name: "Standing quietly", act: "moment", dur: d, tracks: tr,
    cast: mates.map((m, i) => ({ id: m, role: (i === 0 && c.ev.detail?.otherRole) || "teammate", mark: row(spots[i]), face: 180, ...(i === 0 && c.ev.detail?.otherLook ? { look: c.ev.detail.otherLook } : {}) } as CastMember)),
    shots: [
      { at: t, dur: 2.6, purpose: "establish", subject: Y(c), weight: 1, name: "Quiet", hint: { preset: "wide", lens: 28, move: "dolly-in", moveAmount: 0.15 } },
      { at: t + 2.6, dur: d - 2.6, purpose: "emotion", subject: Y(c), weight: 1, name: "You", hint: { preset: "medium", move: "push" } },
    ],
  };
});

// ═════════════════════════════ THE BIG ONES ═════════════════════════════

/** The anthem at your first cap: the line on the halfway line, you among them, the stadium on its feet. */
export const anthemBeat = def("anthem-line", ["anthem"], ["pitch"], "moment", (c, t) => {
  const you = c.ids.you, mates = c.ids.mates;
  const d = 7.4;
  // a line across the pitch at the halfway, facing the near goal end (the cameras' side)
  const slot = (i: number): Vec3 => [-3.85 + i * 1.1, 0, 52.5];
  const order = [...mates.slice(0, 3), you, ...mates.slice(3)];
  const tr: Track[] = [
    { type: "face", actor: you, at: t, expression: "proud", amount: 0.8 },
    { type: "look", actor: you, at: t, dur: d, target: { point: [-2, 14, 10] }, amount: 0.55 },
    { type: "pose", actor: you, at: t + 3.6, dur: d - 3.6, pose: "lean-back", amount: 0.25 },
    { type: "sound", at: t, cue: "crowd-murmur" },
    { type: "sound", at: t + 4.2, cue: "crowd-roar", volume: 0.7 },
    { type: "fx", fx: "camera-flashes", at: t + 0.5, dur: d - 0.5, around: { point: [0, 1.2, 46] }, amount: 0.6 },
    ...whereCaption(c, t),
  ];
  order.forEach((id, i) => tr.push({ type: "place", actor: id, at: t, to: slot(i), yaw: 180 }, ...(id === you ? [] : [{ type: "clip", actor: id, at: 0, clip: "idle", from: i * 0.6 } as Track])));
  return {
    name: "The anthem", act: "moment", dur: d, tracks: tr,
    cast: mates.map((m) => ({ id: m, role: "teammate" as Role, mark: slot(order.indexOf(m)), face: 180 })),
    shots: [
      { at: t, dur: 2.0, purpose: "establish", subject: Y(c), weight: 1, name: "The line", hint: { preset: "wide", lens: 26, rise: 0.6, move: "dolly-in", moveAmount: 0.2 } },
      { at: t + 2.0, dur: 1.6, purpose: "two", subject: { actor: mates[2] ?? you }, subject2: Y(c), weight: 0.8, name: "Along the line", hint: { preset: "medium", yaw: 35 } },
      { at: t + 3.6, dur: 2.0, purpose: "emotion", subject: Y(c), weight: 1, name: "Your first cap", hint: { preset: "close", move: "push" } },
      { at: t + 5.6, dur: d - 5.6, purpose: "crowd", subject: Y(c), weight: 0.8, name: "The stadium", hint: { preset: "low-hero", lens: 24, move: "crane-up", moveAmount: 0.4 } },
    ],
  };
});

/** The legend's handshake: he waits by the tunnel and shakes your hand (walk-up + the shared handshake). */
// (story plan only: legend-handshake = walk-up at the tunnel, then the shared handshake beat)

/** Your number retired: you hold your framed shirt up on the pitch, the chairman beside you, the stadium applauds. */
export const numberRetiredBeat = def("number-retired-frame", ["number-retired"], ["pitch"], "moment", (c, t) => {
  const you = c.ids.you, other = c.ids.other!;
  const d = 5.6;
  return {
    name: "Your number, framed", act: "moment", dur: d,
    props: [{ id: "frame", kind: "frame", at: undefined }],
    tracks: [
      { type: "place", actor: you, at: t, to: [-0.36, 0, 41], yaw: 180 },
      { type: "place", actor: other, at: t, to: [0.5, 0, 41.1], yaw: 180 },
      { type: "clip", actor: you, at: t, clip: "idle" },
      { type: "clip", actor: other, at: t, clip: "idle-boss" },
      { type: "prop", prop: "frame", at: t, action: "show" },
      { type: "pose", actor: you, at: t, dur: d, pose: "hold-shirt-up", prop: "frame", blendIn: 0 },
      { type: "reach", actor: other, hand: "R", at: t, dur: d, target: { actor: you, part: "shoulder.L" }, offset: [0.03, 0.05, -0.06], grip: "flat", along: [-1, 0, 0.1], palm: [0, -1, 0], blendIn: 0 },
      { type: "look", actor: you, at: t, dur: d, target: { point: [0, 9, 20] }, amount: 0.6 },
      { type: "look", actor: other, at: t, dur: d, target: { actor: you, part: "head" }, amount: 0.6 },
      { type: "face", actor: you, at: t, expression: "proud", amount: 1 },
      { type: "face", actor: other, at: t, expression: "smile", amount: 0.9 },
      { type: "fx", fx: "camera-flashes", at: t + 0.3, dur: d - 0.3, around: { point: [0, 1.2, 36] }, amount: 0.9 },
      { type: "sound", at: t, cue: "applause" },
      { type: "sound", at: t + 0.4, cue: "camera-shutters" },
      ...whereCaption(c, t),
    ],
    shots: [
      { at: t, dur: 2.0, purpose: "hero", subject: Y(c), subject2: O(c), weight: 1, name: "Your shirt, framed", hint: { preset: "medium-wide" } },
      { at: t + 2.0, dur: 1.6, purpose: "detail", subject: { prop: "frame" }, weight: 0.8, name: "The number", hint: { preset: "insert", lens: 40 } },
      { at: t + 3.6, dur: d - 3.6, purpose: "emotion", subject: Y(c), weight: 1, name: "Takes it in" },
    ],
  };
});

/** The testimonial walk-out: the shared walk-out, with your family walking out beside you. */
export const testimonialWalkBeat: BeatDef = {
  id: "testimonial-walk", act: "moment", at: ["tunnel"],
  weight: (e) => (e.kind === "testimonial-walkout" ? 1 : 0),
  build: (c, t) => {
    const o = walkOut.build(c, t);
    const fam = "family0";
    const tr: Track[] = [
      ...o.tracks,
      // beside you on the wall side, in step a moment behind (walkOut: your row sets off at +0.35 s)
      { type: "move", actor: fam, at: t + 0.45, dur: o.dur - 0.45, path: [[-1.15, 0, 14.2], [-1.3, 0, 18.7]], gait: "walk", ease: 0.25 },
      { type: "look", actor: fam, at: t + 3.0, dur: o.dur - 3.0, target: { actor: c.ids.you, part: "head" }, amount: 0.6 },
      { type: "face", actor: fam, at: t, expression: "smile", amount: 0.9 },
      { type: "sound", at: t + 2.8, cue: "applause" },
    ];
    return { ...o, name: "The testimonial walk-out", tracks: tr, cast: [...(o.cast ?? []), { id: fam, role: "family", mark: [-1.15, 0, 8.45], face: 0 }] };
  },
};

/** The guard of honour: both teams clap you out (the farewell walk, the far line in the other team's kit). */
export const guardBeat: BeatDef = {
  id: "guard-of-honour-walk", act: "moment", at: ["pitch"],
  weight: (e) => (e.kind === "guard-of-honour" ? 1 : 0),
  build: (c, t) => {
    const o = farewellWalk.build({ ...c, ev: { ...c.ev, kind: "retired" } }, t);
    return { ...o, name: "The guard of honour", cast: (o.cast ?? []).map((m, i) => (i % 2 ? { ...m, role: "rival" as Role } : m)) };
  },
};

/** The open-top bus (the smallest real version): the squad on the top deck in the street by the ground, you lift the trophy, the street roars. */
export const paradeBeat = def("trophy-parade-deck", ["trophy-parade"], ["street"], "moment", (c, t) => {
  const you = c.ids.you, mates = c.ids.mates;
  const d = 6.8;
  const tr: Track[] = [
    { type: "place", actor: you, at: t, to: "deck.0", yaw: 0 },
    { type: "clip", actor: you, at: t, clip: "idle" },
    { type: "pose", actor: you, at: t, dur: 1.6, pose: "trophy-chest", prop: "trophy", blendIn: 0.1 },
    { type: "pose", actor: you, at: t + 1.4, dur: d - 1.4, pose: "trophy-overhead", prop: "trophy", blendIn: 0.35 },
    { type: "look", actor: you, at: t + 1.6, dur: d, target: { point: [-6, 4, 10] }, amount: 0.6 },
    { type: "face", actor: you, at: t + 1.5, expression: "shout", amount: 1 },
    { type: "fx", fx: "ticker-tape", at: t + 1.6, dur: d - 1.6, around: { mark: "deck.0" }, amount: 1 },
    { type: "sound", at: t, cue: "fans-chant" },
    { type: "sound", at: t + 1.6, cue: "crowd-roar" },
    ...whereCaption(c, t),
  ];
  mates.forEach((m, i) => tr.push(
    { type: "place", actor: m, at: t, to: `deck.${i + 1}`, yaw: i % 2 ? -60 : 60 },
    { type: "pose", actor: m, at: t, dur: 1.5, pose: "applaud" },
    { type: "clip", actor: m, at: t + 1.5 + i * 0.08, clip: i % 2 ? "cheer" : "celebrate", loop: true, blendIn: 0.3 },
    { type: "face", actor: m, at: t + 1.5, expression: "elated" },
  ));
  return {
    name: "The open-top bus", act: "moment", dur: d, tracks: tr,
    props: [{ id: "bus", kind: "bus", at: "bus", yaw: 0 }, { id: "trophy", kind: c.ev.detail?.trophy === "fa-cup" ? "trophy-cup" : "trophy-league" }],
    cast: mates.map((m, i) => ({ id: m, role: "teammate" as Role, mark: `deck.${i + 1}`, face: i % 2 ? -60 : 60 })),
    shots: [
      { at: t, dur: 1.6, purpose: "establish", subject: Y(c), weight: 1, name: "The street", hint: { preset: "wide", fixed: { pos: [6.5, 3.4, 16], look: [0, 3.0, 4.5], lens: 26 }, move: "dolly-in", moveAmount: 0.15 } },
      { at: t + 1.6, dur: 2.4, purpose: "hero", subject: Y(c), weight: 1, name: "Up it goes", hint: { preset: "low-hero", fixed: { pos: [2.4, 1.6, 10.4], look: [-0.55, 4.0, 6.6], lens: 28 }, move: "crane-up", moveAmount: 0.3 } },
      { at: t + 4.0, dur: d - 4.0, purpose: "crowd", subject: Y(c), weight: 0.8, name: "The town", hint: { preset: "wide", fixed: { pos: [-4.0, 5.2, 14.5], look: [0, 3.0, 4], lens: 24 }, move: "dolly-in", moveAmount: 0.1 } },
    ],
  };
});

/** The unveiling (the smallest real version): you pull the sheet off your statue outside the ground; the chairman and a few fans clap. */
export const statueBeat = def("statue-unveil", ["statue-unveiling"], ["street"], "moment", (c, t) => {
  const you = c.ids.you, other = c.ids.other!, mates = c.ids.mates;
  const d = 7.0, pull = t + 2.2;
  const tr: Track[] = [
    { type: "place", actor: you, at: t, to: "unveil.you", yaw: { prop: "statue" } },
    { type: "place", actor: other, at: t, to: "unveil.other", yaw: { prop: "statue" } },
    { type: "clip", actor: you, at: t, clip: "idle" },
    { type: "clip", actor: other, at: t, clip: "idle-boss" },
    { type: "move", actor: you, at: t + 0.4, dur: 1.4, path: [[1.05, 0, -4.9]], gait: "walk", ease: 0.5, facing: { prop: "statue" } },
    { type: "reach", actor: you, hand: "R", at: t + 1.6, dur: 1.2, target: { prop: "sheet", handle: "grip" }, grip: "grip", blendIn: 0.4, blendOut: 0.3 },
    { type: "prop", prop: "sheet", at: pull, action: "place", to: [1.7, 0, -5.4], dur: 0.7, arc: 0.3 },
    { type: "prop", prop: "sheet", at: pull + 0.75, action: "hide" },
    { type: "move", actor: you, at: pull + 0.6, dur: 1.0, path: [[1.6, 0, -3.9]], gait: "walk", ease: 0.5, facing: { prop: "statue" } },
    { type: "look", actor: you, at: t, dur: d, target: { prop: "statue", handle: "top" }, amount: 0.8 },
    { type: "look", actor: other, at: t, dur: d, target: { prop: "statue", handle: "top" }, amount: 0.7 },
    { type: "face", actor: you, at: pull + 0.6, expression: "proud", amount: 1 },
    { type: "pose", actor: other, at: pull + 0.6, dur: d - (pull + 0.6 - t), pose: "applaud" },
    { type: "fx", fx: "camera-flashes", at: pull, dur: d - (pull - t), around: { point: [0, 1.4, -2] }, amount: 0.8 },
    { type: "sound", at: pull + 0.3, cue: "applause" },
    { type: "sound", at: pull + 0.4, cue: "camera-shutters", volume: 0.6 },
    ...whereCaption(c, t),
  ];
  mates.forEach((m, i) => tr.push(
    { type: "clip", actor: m, at: 0, clip: "idle", from: i * 0.7 },
    { type: "pose", actor: m, at: pull + 0.5 + i * 0.1, dur: d, pose: "applaud" },
    { type: "look", actor: m, at: t, dur: d, target: { prop: "statue", handle: "top" }, amount: 0.7 },
  ));
  return {
    name: "The unveiling", act: "moment", dur: d, tracks: tr,
    props: [{ id: "statue", kind: "statue", at: "statue", yaw: 0 }, { id: "sheet", kind: "sheet", at: [0, 1.38, -6], yaw: 0 }],
    cast: mates.map((m, i) => ({ id: m, role: "fan" as Role, mark: `watch.${i % 3}`, face: 180 })),
    shots: [
      { at: t, dur: 1.8, purpose: "establish", subject: Y(c), weight: 1, name: "Outside the ground", hint: { preset: "wide", fixed: { pos: [3.4, 2.0, 2.6], look: [0, 1.6, -5.2], lens: 26 }, move: "dolly-in", moveAmount: 0.12 } },
      { at: t + 1.8, dur: 1.4, purpose: "action", subject: Y(c), weight: 0.9, name: "The sheet", hint: { preset: "medium-wide" } },
      { at: t + 3.2, dur: 2.0, purpose: "hero", subject: { prop: "statue", handle: "top" }, weight: 1, name: "Your statue", hint: { preset: "low-hero", fixed: { pos: [0.6, 0.9, -2.7], look: [0, 2.6, -6], lens: 26 }, move: "crane-up", moveAmount: 0.2 } },
      { at: t + 5.2, dur: d - 5.2, purpose: "emotion", subject: Y(c), weight: 1, name: "You look up" },
    ],
  };
});

export const STORY_BEATS: BeatDef[] = [
  driveBeat, carParkBeat, dressingRoomBeat, sofaBeat, tableBeat, walkUpBeat, handOverBeat, physioBeat, benchBeat, parkBeat, quietBeat,
  anthemBeat, numberRetiredBeat, testimonialWalkBeat, guardBeat, paradeBeat, statueBeat,
  // shared beats, opened to the story kinds by wrapping (their own weight leaves them out)
  { ...tunnelLineUp, id: "story-tunnel-breath", weight: (e) => (e.kind === "story-tunnel" || e.kind === "testimonial-walkout" ? 1 : 0) },
  { ...handshake, id: "story-handshake-shake", at: [...handshake.at, "garden", "street", "front-door"], weight: (e) => (["story-handshake", "story-doorstep", "legend-handshake"].includes(e.kind) ? 1 : 0) },
  { ...applause, id: "story-applause", weight: (e) => (["number-retired", "guard-of-honour"].includes(e.kind) ? 1 : 0) },
];

/** The story plans: place, the other person and the acts for each story kind (story.ts merges these in). */
export const STORY_PLANS: Partial<Record<EventKind, Story>> = {
  "story-drive": { loc: () => "car", you: { mark: "seat.driver" }, props: [{ id: "phone", kind: "phone", at: "phone.dash", yaw: 180 }], acts: [{ act: "moment", beats: ["story-drive-on"] }] },
  "story-car-park": { loc: () => "training-ground", other: { id: "other", role: "teammate", mark: [-0.9, 0, 2.6], face: 160 }, acts: [{ act: "setup", beats: ["story-car-park-arrive"] }] },
  "story-dressing-room": { loc: () => "dressing-room", mates: () => 3, acts: [{ act: "setup", beats: ["story-dressing-room-in"] }] },
  "story-sofa": { loc: () => "lounge", you: { mark: "sofa.you" }, acts: [{ act: "moment", beats: ["story-sofa-text"] }] },
  "story-canteen": { loc: () => "canteen", you: { mark: "chair.you" }, other: { id: "other", role: "teammate", mark: "chair.other" }, acts: [{ act: "moment", beats: ["story-table-mug"] }] },
  "story-pub": { loc: () => "pub", you: { mark: "chair.you" }, other: { id: "other", role: "teammate", mark: "chair.other" }, acts: [{ act: "moment", beats: ["story-table-mug"] }] },
  "story-tunnel": { loc: () => "tunnel", acts: [{ act: "setup", beats: ["story-tunnel-breath"] }] },
  "story-physio": { loc: () => "dressing-room", other: { id: "other", role: "physio", mark: [0, 0, 2.6] }, acts: [{ act: "moment", beats: ["story-physio-look"] }] },
  // your own front door, open into your hallway (the 3D world build's transition set: the starter house's front)
  "story-doorstep": { loc: () => "front-door", other: { id: "other", role: "family", mark: [0.25, 0, -5.2] }, you: { mark: [0.02, 0, -0.5], face: 180 },
    props: [{ id: "door", kind: "house-door", at: [FRONT_DOORS.starter.hingeX, 0, WALL_T], yaw: -85, label: "starter" }], acts: [{ act: "setup", beats: ["story-walk-up"] }, { act: "reaction", beats: ["story-handshake-shake"] }] },
  "story-kit-room": { loc: () => "dressing-room", other: { id: "other", role: "mentor", mark: [0, 0, 3.0] }, you: { mark: [-0.6, 0, -0.4], face: 90 }, acts: [{ act: "setup", beats: ["story-walk-up"] }, { act: "moment", beats: ["story-hand-over-give"] }] },
  "story-bench": { loc: () => "pitch", other: { id: "other", role: "manager", mark: [-33.5, 0, 40.8] }, you: { mark: [-32.6, 0, 40], face: -90 }, acts: [{ act: "moment", beats: ["story-bench-on"] }] },
  "story-park": { loc: () => "garden", other: { id: "other", role: "teammate", mark: [0.5, 0, 9.4], face: 180 }, you: { mark: [-0.45, 0, 9.2], face: 180 }, acts: [{ act: "moment", beats: ["story-park-walk"] }] },
  "story-hand-over": { loc: (e) => e.where ?? "training-ground", other: { id: "other", role: "mentor", mark: [-1.6, 0, -1.6] }, you: { mark: [0.5, 0, 1.5], face: 200 }, acts: [{ act: "setup", beats: ["story-walk-up"] }, { act: "moment", beats: ["story-hand-over-give"] }] },
  "story-handshake": { loc: (e) => e.where ?? "training-ground", other: { id: "other", role: "teammate", mark: [-1.6, 0, -1.6] }, you: { mark: [0.5, 0, 1.5], face: 200 }, acts: [{ act: "setup", beats: ["story-walk-up"] }, { act: "reaction", beats: ["story-handshake-shake"] }] },
  "story-quiet": { loc: () => "garden", mates: () => 4, you: { mark: [0.3, 0, 2.5], face: 180 }, acts: [{ act: "moment", beats: ["story-quiet-stand"] }] },
  anthem: { loc: () => "pitch", mates: () => 7, you: { mark: [-0.55, 0, 52.5], face: 180 }, acts: [{ act: "moment", beats: ["anthem-line"] }] },
  "legend-handshake": { loc: () => "tunnel", other: { id: "other", role: "mentor", mark: [0.4, 0, 13.5] }, you: { mark: [-0.4, 0, 8.6], face: 0 }, acts: [{ act: "setup", beats: ["story-walk-up"] }, { act: "moment", beats: ["story-handshake-shake"] }] },
  "number-retired": { loc: () => "pitch", other: { id: "other", role: "chairman", mark: [0.5, 0, 41.1] }, you: { mark: [-0.36, 0, 41], face: 180 }, acts: [{ act: "moment", beats: ["number-retired-frame"] }, { act: "aftermath", beats: ["story-applause"] }] },
  "testimonial-walkout": { loc: () => "tunnel", acts: [{ act: "setup", beats: ["story-tunnel-breath"] }, { act: "moment", beats: ["testimonial-walk"] }] },
  "guard-of-honour": { loc: () => "pitch", mates: () => 14, you: { mark: [0, 0, 47] }, acts: [{ act: "moment", beats: ["guard-of-honour-walk"] }, { act: "aftermath", beats: ["story-applause"] }] },
  "trophy-parade": { loc: () => "street", mates: () => 5, you: { mark: "deck.0" }, acts: [{ act: "moment", beats: ["trophy-parade-deck"] }] },
  "statue-unveiling": { loc: () => "street", other: { id: "other", role: "chairman", mark: "unveil.other" }, mates: () => 3, you: { mark: "unveil.you" }, acts: [{ act: "moment", beats: ["statue-unveil"] }] },
};
