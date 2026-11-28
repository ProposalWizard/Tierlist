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
 *    shot, a clip, at most ONE line: job I's rule, a cut scene is never a conversation; the talk is live 3D). ./storyPlaces/scene.ts plays it; the director (lib/star/cutscene) can take the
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
  // a narrow room (the tunnel, the coach): even a quarter of the way out can be past a wall; hold it inside
  const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  return [cl(look[0] + dx * t, x0, x1), Math.min(ceil, look[1] + dy * t), cl(look[2] + dz * t, z0, z1)];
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
    // head and shoulders, not the face filling the phone (28 Nov still: 1.15 m was a nose)
    cam = [him[0] - fx * 1.75 + rx * 0.3, hy - 0.05, him[1] - fz * 1.75 + rz * 0.3];
    look = [him[0], hy - 0.22, him[1]];
    fov = tall ? 50 : 38;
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

/** Which shot a talk line gets: his lines on him (the first over your shoulder: a small room has no room for
 *  a side-on two-shot, 28 Nov still), yours on you, never one shot twice running. */
export function shotForLine(i: number, who: "him" | "you" | "none", last: ShotKind | null): ShotKind {
  const want: ShotKind = i === 0 ? "ots-him" : who === "you" ? "ots-you" : who === "none" ? "wide" : i % 4 === 3 ? "close-him" : "ots-him";
  if (want !== last) return want;
  return want === "ots-him" ? "close-him" : "ots-him";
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
  cast: { id: string; name: string; title: string; spot: string; role?: "player" | "staff" | "fan"; preset?: string }[];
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
    cast: [{ id: "kitman", name: "{kitman}", title: "Kit man", spot: "hook", role: "staff", preset: "trk-kit-man" }],
    duration: 10,
    steps: [
      { at: 0, do: "shot", shot: "wide", a: "kitman", b: "you" },
      { at: 0.8, do: "walk", who: "kitman", to: "door" },
      { at: 1.0, do: "shot", shot: "fixed", cam: [1.0, 1.55, 0.9], look: [3.4, 1.2, -0.6], fov: 52 },
      { at: 3.4, do: "face", who: "you", to: "kitman" },
      { at: 4.0, do: "show", what: "name-on-door" },
      { at: 4.1, do: "act", who: "kitman", clip: "idle", secs: 2.2 },
      { at: 4.2, do: "shot", shot: "fixed", cam: [1.15, 1.3, -0.35], look: [3.55, 1.12, -0.6], fov: 50 },
      { at: 7.2, do: "shot", shot: "close-him", a: "kitman", b: "you" },
      { at: 7.4, do: "face", who: "kitman", to: "you" },
      { at: 7.8, do: "line", who: "kitman", text: "Don't let it go to your head." },
    ],
  },
  {
    id: "two-am", place: "hotel-room", line: "Away trip, two in the morning: you can't sleep either, and go to the window.",
    cast: [{ id: "mate", name: "{mate}", title: "Room-mate", spot: "bed" }],
    duration: 8,
    steps: [
      { at: 0, do: "shot", shot: "wide", a: "mate", b: "you" },
      { at: 1.0, do: "walk", who: "you", to: "window" },
      { at: 1.2, do: "shot", shot: "fixed", cam: [1.6, 1.5, 0.9], look: [-0.4, 1.4, -3.6], fov: 54 },
      { at: 5.4, do: "shot", shot: "fixed", cam: [-0.3, 1.62, -1.6], look: [-0.3, 1.5, -3.6], fov: 58 },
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
      // behind you as you reach the steps: you, the steward at the top, the light (a phone's frame is narrow)
      { at: 5.4, do: "shot", shot: "fixed", cam: [0.25, 1.7, -1.3], look: [0.3, 1.45, -6.2], fov: 60 },
    ],
  },
  {
    id: "the-reveal", place: "town-mural", line: "The-wall: you see it for the first time, from the pavement.",
    cast: [{ id: "fan", name: "{fan}", title: "Painted it", spot: "wall", role: "fan" }],
    duration: 8,
    steps: [
      { at: 0, do: "shot", shot: "fixed", cam: [1.5, 1.6, 6.4], look: [0, 1.5, -4.5], fov: 56 },
      { at: 0.8, do: "walk", who: "you", to: "you" },
      { at: 3.0, do: "shot", shot: "fixed", cam: [0.8, 1.2, 4.2], look: [0, 6.2, -4.5], fov: 62 },
      { at: 5.6, do: "line", who: "fan", text: "Three weeks on a ladder. Go on, look up." },
    ],
  },
  // ── job S (key items): the moment a key opens its place ──
  {
    id: "the-key-turns", place: "old-club-room", line: "The brass key: it fits the old club room. The door goes in, the lamps come up.",
    cast: [{ id: "legend", name: "{legend}", title: "Club legend", spot: "corridor", role: "staff" }],
    duration: 19.5,
    steps: [
      // the corridor, behind you: the old door, the brass plate
      { at: 0, do: "shot", shot: "fixed", cam: [0.7, 1.62, 4.05], look: [0, 1.15, 2.6], fov: 52 },
      { at: 0.4, do: "walk", who: "you", to: [0.05, 3.08], face: Math.PI },
      { at: 2.4, do: "show", what: "key" },
      // close on the lock as it turns
      { at: 2.5, do: "shot", shot: "fixed", cam: [1.05, 1.28, 3.1], look: [0.4, 0.95, 2.6], fov: 48 },
      { at: 4.0, do: "show", what: "unlock" },
      // from inside the dark room: the door swings in, the corridor's light, then the lamps
      { at: 4.3, do: "shot", shot: "fixed", cam: [1.9, 1.75, -2.9], look: [0, 1.2, 2.4], fov: 56 },
      { at: 6.2, do: "walk", who: "you", to: "you" },
      { at: 8.6, do: "walk", who: "legend", to: "board" },
      // the two of them under the honours board, the fire lit, from beside the long table
      { at: 13.0, do: "shot", shot: "fixed", cam: [2.7, 1.7, 0.4], look: [0.3, 1.25, -3.1], fov: 54 },
      // turn him only once he is there (a turn stops a walk)
      { at: 16.6, do: "face", who: "legend", to: "you" },
      { at: 16.9, do: "line", who: "legend", text: "Forty years nobody's been in. It's yours as much as mine now." },
    ],
  },
  {
    id: "the-old-room", place: "old-club-room", line: "The old club room, opened: the honours board over the fire, the long table, the cabinet, the photographs.",
    cast: [{ id: "legend", name: "{legend}", title: "Club legend", spot: "board", role: "staff" }],
    duration: 9,
    steps: [
      // from the corner by the door: the whole room, him under the board
      { at: 0, do: "shot", shot: "fixed", cam: [3.2, 2.15, 2.2], look: [-0.6, 1.0, -2.6], fov: 60 },
      { at: 0.5, do: "walk", who: "you", to: "you" },
      { at: 5.0, do: "shot", shot: "fixed", cam: [-2.6, 1.75, 1.6], look: [1.2, 1.3, -3.2], fov: 58 },
      { at: 5.4, do: "face", who: "legend", to: "you" },
    ],
  },
  {
    id: "the-watch-at-the-door", place: "legends-lounge", line: "The stopped watch: the steward sees it on a matchday, and the old lads make room.",
    cast: [
      { id: "steward", name: "Steward", title: "Steward", spot: "steward", role: "staff" },
      { id: "legend", name: "{legend}", title: "Club legend", spot: "table", role: "staff" },
    ],
    duration: 11,
    steps: [
      { at: 0, do: "shot", shot: "fixed", cam: [-2.2, 1.7, 3.6], look: [-0.5, 1.2, -2.5], fov: 56 },
      { at: 0.3, do: "walk", who: "you", to: [-2.55, 2.2] },
      { at: 1.6, do: "face", who: "steward", to: "you" },
      // over the steward's shoulder from the lounge side: you at the door, him in his hi-vis
      { at: 2.0, do: "shot", shot: "fixed", cam: [0.4, 1.7, 0.2], look: [-2.2, 1.35, 2.45], fov: 52 },
      { at: 2.4, do: "line", who: "steward", text: "Twenty-three minutes. You'll be wanting his table." },
      { at: 5.4, do: "walk", who: "you", to: [-0.7, -1.0] },
      { at: 5.6, do: "shot", shot: "fixed", cam: [2.6, 1.6, 1.8], look: [-1.6, 0.9, -1.6], fov: 54 },
      { at: 8.0, do: "show", what: "your-chair" },
      // the brass plate on the back of the chair by the window
      { at: 8.1, do: "shot", shot: "fixed", cam: [2.85, 1.05, -1.45], look: [1.86, 0.72, -2.0], fov: 44 },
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
  // job I's rule: a cut scene is never a conversation (one line at most; the talk itself is live 3D)
  const lines = m.steps.filter((s) => s.do === "line").length;
  if (lines > 1) out.push(`${m.id}: ${lines} lines (a cut scene has one at most)`);
  for (const c of m.cast) if (!spots.includes(c.spot)) out.push(`${m.id}: ${c.id} starts on no spot (${c.spot})`);
  return out;
}
