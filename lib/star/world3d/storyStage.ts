/**
 * THE STORY STAGE (job N, 28 Nov 2026): a story's talk and its cut scene in a walk-around 3D place.
 *
 * The 3D world chat's reply (28 Nov): "Put the camera hand-off to the cut-scene director in our own file, e.g.
 * lib/star/world3d/storyStage.ts." This is that file. Pure maths and data (no three.js), so the shots can be
 * tested without a screen (tests/star/storyPlaces.mts):
 *
 *  - THE TALK CAMERA: the two-person shots Office3D's talk uses (over your shoulder onto him, over his onto
 *    you, the two side-on, a wide), worked out from where the two people stand, kept inside the room's
 *    camera box and off the line between them. A story's talk cuts between them line by line
 *    (`shotForLine`): never the same shot twice running, his lines on him, yours on you.
 *  - A STORY MOMENT: a small cut scene in the place, as a list of timed steps (walk to a spot, turn, a
 *    line, a shot, a clip). ./storyPlaces/scene.ts plays it; the director (lib/star/cutscene) can take the
 *    same place later as a set (its build returns the same group, solids and marks).
 */
import type { XZ } from "../tapWalk";
import type { StoryPlaceId } from "./storyPlaces/plan";

export type V3 = [number, number, number];
export type ShotKind = "ots-him" | "ots-you" | "two" | "wide" | "close-him";
export interface Shot { kind: ShotKind; cam: V3; look: V3; fov: number }

/** Eye and chest heights (m) for the talk shots: a standing man's eyes, a seated man's. */
export const EYE = { stand: 1.6, sit: 1.15 };

/** Pull a camera in along its line to the look point until it is inside the box (x0..x1, z0..z1) and under the ceiling. */
export function insideBox(cam: V3, look: V3, box: [number, number, number, number], ceil: number): V3 {
  const [x0, x1, z0, z1] = box;
  let t = 1;
  const dx = cam[0] - look[0], dy = cam[1] - look[1], dz = cam[2] - look[2];
  if (cam[0] < x0 && dx < 0) t = Math.min(t, (x0 - look[0]) / dx);
  if (cam[0] > x1 && dx > 0) t = Math.min(t, (x1 - look[0]) / dx);
  if (cam[2] < z0 && dz < 0) t = Math.min(t, (z0 - look[2]) / dz);
  if (cam[2] > z1 && dz > 0) t = Math.min(t, (z1 - look[2]) / dz);
  if (cam[1] > ceil && dy > 0) t = Math.min(t, (ceil - look[1]) / dy);
  t = Math.max(0.25, t);
  return [look[0] + dx * t, look[1] + dy * t, look[2] + dz * t];
}

/**
 * One talk shot. `him` and `you` are where the two stand (or sit: `sat`), `box` the room's camera box,
 * `side` which side of the line the camera keeps (1 = your right; keep it for the whole talk: the 180° rule).
 */
export function talkShot(kind: ShotKind, him: XZ, you: XZ, o: { box: [number, number, number, number]; ceil: number; himSat?: boolean; youSat?: boolean; side?: 1 | -1; portrait?: boolean }): Shot {
  const side = o.side ?? 1;
  const hy = o.himSat ? EYE.sit : EYE.stand, yy = o.youSat ? EYE.sit : EYE.stand;
  const dx = him[0] - you[0], dz = him[1] - you[1];
  const sep = Math.hypot(dx, dz) || 1;
  const fx = dx / sep, fz = dz / sep; // from you to him
  const rx = -fz * side, rz = fx * side; // the camera's side of the line
  const tall = o.portrait !== false;
  let cam: V3, look: V3, fov: number;
  if (kind === "ots-him") {
    // behind you, a little to the side, looking past your shoulder at his face
    cam = [you[0] - fx * 0.85 + rx * 0.42, yy + 0.08, you[1] - fz * 0.85 + rz * 0.42];
    look = [him[0], hy - 0.05, him[1]];
    fov = tall ? 50 : 40;
  } else if (kind === "ots-you") {
    cam = [him[0] + fx * 0.85 + rx * 0.42, hy + 0.08, him[1] + fz * 0.85 + rz * 0.42];
    look = [you[0], yy - 0.05, you[1]];
    fov = tall ? 50 : 40;
  } else if (kind === "close-him") {
    cam = [him[0] - fx * 1.15 + rx * 0.2, hy, him[1] - fz * 1.15 + rz * 0.2];
    look = [him[0], hy - 0.02, him[1]];
    fov = tall ? 42 : 32;
  } else if (kind === "two") {
    // side-on: both in, the camera off the middle of the line
    const mx = (him[0] + you[0]) / 2, mz = (him[1] + you[1]) / 2;
    const d = Math.max(1.9, sep * 1.25 + 0.9);
    cam = [mx + rx * d, (hy + yy) / 2 - 0.05, mz + rz * d];
    look = [mx, (hy + yy) / 2 - 0.22, mz];
    fov = tall ? 58 : 45;
  } else {
    // wide: back along your side, high, both in and the room round them
    const mx = (him[0] + you[0]) / 2, mz = (him[1] + you[1]) / 2;
    cam = [mx + rx * 2.6 - fx * 2.2, 2.3, mz + rz * 2.6 - fz * 2.2];
    look = [mx, 1.05, mz];
    fov = tall ? 62 : 50;
  }
  return { kind, cam: insideBox(cam, look, o.box, o.ceil), look, fov };
}

/** Which shot a talk line gets: his lines on him, yours on you, the first a wide or a two-shot, never one shot twice running. */
export function shotForLine(i: number, who: "him" | "you" | "none", last: ShotKind | null): ShotKind {
  const want: ShotKind = i === 0 ? "two" : who === "you" ? "ots-you" : who === "none" ? "wide" : i % 4 === 3 ? "close-him" : "ots-him";
  if (want !== last) return want;
  return want === "ots-him" ? "close-him" : want === "two" ? "wide" : "two";
}

// ── A story moment (a small cut scene in the place) ────────────────────────

export type MomentStep =
  | { at: number; do: "walk"; who: string; to: string | XZ; face?: number }
  | { at: number; do: "face"; who: string; to: string }
  | { at: number; do: "line"; who: string; text: string }
  | { at: number; do: "shot"; shot: ShotKind | "fixed"; a?: string; b?: string; cam?: V3; look?: V3; fov?: number }
  | { at: number; do: "act"; who: string; clip: string; secs: number }
  | { at: number; do: "show"; what: string };

export interface StoryMoment {
  id: string;
  place: StoryPlaceId;
  /** Who is in it besides you (an id the scene casts), and where each starts (a spot name). */
  cast: { id: string; name: string; title: string; spot: string; role?: "player" | "staff" }[];
  duration: number;
  steps: MomentStep[];
  /** The line under it on the test page. */
  line: string;
}

/**
 * The first moments (one per place that a story beat needs a cut scene in; the review's storyboards).
 * Names are role words; the scene fills them from the career (Den, Ray… are the pool's, never written here).
 */
export const MOMENTS: StoryMoment[] = [
  {
    id: "the-chalk", place: "kit-room", line: "hundred-balls b4: a hundred out of a hundred, and he goes for the chalk.",
    cast: [{ id: "kitman", name: "{kitman}", title: "Kit man", spot: "hook", role: "staff" }],
    duration: 11,
    steps: [
      { at: 0, do: "shot", shot: "wide", a: "kitman", b: "you" },
      { at: 0.4, do: "line", who: "kitman", text: "A hundred. Out of a hundred." },
      { at: 2.6, do: "walk", who: "kitman", to: "door" },
      { at: 2.7, do: "shot", shot: "fixed", cam: [1.0, 1.55, 0.9], look: [3.4, 1.2, -0.6], fov: 52 },
      { at: 4.6, do: "face", who: "you", to: "kitman" },
      { at: 5.2, do: "show", what: "name-on-door" },
      { at: 5.3, do: "act", who: "kitman", clip: "idle", secs: 2.2 },
      { at: 5.6, do: "line", who: "kitman", text: "Forty years that door's been waiting. Don't let it go to your head." },
      { at: 8.4, do: "shot", shot: "close-him", a: "kitman", b: "you" },
      { at: 8.6, do: "face", who: "kitman", to: "you" },
      { at: 8.8, do: "line", who: "kitman", text: "Now go and get changed." },
    ],
  },
  {
    id: "two-am", place: "hotel-room", line: "Away trip, two in the morning: your room-mate can't sleep.",
    cast: [{ id: "mate", name: "{mate}", title: "Room-mate", spot: "bed" }],
    duration: 9,
    steps: [
      { at: 0, do: "shot", shot: "wide", a: "mate", b: "you" },
      { at: 0.5, do: "line", who: "mate", text: "You awake? I can't sleep before these." },
      { at: 3.4, do: "shot", shot: "ots-him", a: "mate", b: "you" },
      { at: 3.6, do: "line", who: "mate", text: "Forty thousand of them, and they all hate us." },
      { at: 6.6, do: "shot", shot: "two", a: "mate", b: "you" },
      { at: 6.8, do: "line", who: "you", text: "Good. Means we're worth hating." },
    ],
  },
  {
    id: "up-the-steps", place: "away-tunnel", line: "The away tunnel: up the steps into their noise.",
    cast: [{ id: "steward", name: "Steward", title: "Steward", spot: "steward", role: "staff" }],
    duration: 9,
    steps: [
      { at: 0, do: "shot", shot: "fixed", cam: [0.6, 1.7, 6.2], look: [0, 1.4, -6], fov: 52 },
      { at: 0.3, do: "walk", who: "you", to: [0.1, -4.4] },
      { at: 0.4, do: "line", who: "steward", text: "Two minutes, lads. Mind the step." },
      { at: 5.4, do: "shot", shot: "fixed", cam: [-0.9, 1.4, -2.6], look: [0.1, 1.4, -6.2], fov: 56 },
    ],
  },
  {
    id: "the-reveal", place: "town-mural", line: "The-wall: the sheet comes down off the gable end.",
    cast: [{ id: "fan", name: "{fan}", title: "Painted it", spot: "wall", role: "player" }],
    duration: 9,
    steps: [
      { at: 0, do: "shot", shot: "fixed", cam: [1.5, 1.6, 6.4], look: [0, 1.5, -4.5], fov: 56 },
      { at: 0.6, do: "line", who: "fan", text: "Three weeks on a ladder. Go on, look up." },
      { at: 3.0, do: "shot", shot: "fixed", cam: [0.8, 1.2, 4.2], look: [0, 6.2, -4.5], fov: 62 },
      { at: 6.2, do: "line", who: "fan", text: "Every kid on this estate walks past that on the way to school." },
    ],
  },
];

export const momentById = (id: string) => MOMENTS.find((m) => m.id === id) ?? null;

/** A moment's steps in order of time, checked: every step inside the moment, every person in its cast (or you). */
export function momentProblems(m: StoryMoment, spots: readonly string[]): string[] {
  const out: string[] = [];
  const who = new Set(["you", ...m.cast.map((c) => c.id)]);
  let last = -1;
  for (const s of m.steps) {
    if (s.at < last) out.push(`${m.id}: step at ${s.at}s comes before ${last}s`);
    last = s.at;
    if (s.at > m.duration) out.push(`${m.id}: step at ${s.at}s is after the end (${m.duration}s)`);
    if ("who" in s && !who.has(s.who)) out.push(`${m.id}: nobody called ${s.who}`);
    if (s.do === "walk" && typeof s.to === "string" && !spots.includes(s.to)) out.push(`${m.id}: no spot ${s.to}`);
    if (s.do === "face" && !who.has(s.to)) out.push(`${m.id}: faces nobody (${s.to})`);
  }
  for (const c of m.cast) if (!spots.includes(c.spot)) out.push(`${m.id}: ${c.id} starts on no spot (${c.spot})`);
  return out;
}
