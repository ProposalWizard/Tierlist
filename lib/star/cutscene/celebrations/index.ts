/**
 * GOAL CELEBRATIONS AS CUT SCENES (docs/celebrations/PLAN.md). Each one is a PERFORMANCE: every man's whole body
 * for the few seconds it lasts, made together in the corner's own metres (tools/celebrations3d/ writes the clip
 * file and the paths in <id>.json beside this file), and a script that hangs the camera, the faces, the hands,
 * the grass and the sounds on its beats. The same script plays in any ground, light and kit.
 */
import type { TimeOfDay } from "../../style3d/real/assets";
import type { CameraRail, CastMember, CutsceneScript, Expression, HandPose, MoodId, Track } from "../types";
import landing from "./big-landing.json";
import slide from "./long-slide.json";

export type CelebrationId = "long-slide" | "big-landing";

/** The scene's light for a match's kick-off (style3d/matchTod.ts matchTodFor). */
export const CELEBRATION_LIGHT: Record<TimeOfDay, MoodId> = { day: "overcast", golden: "golden-hour", night: "floodlit-night" };

/** Where it happens: the ground's size, the light, and whose fans are in this corner. */
export interface CelebrationGround { capacity?: number; mood?: MoodId; end?: "home" | "away"; away?: string; away2?: string; seed?: number }

interface Performance { id: string; dur: number; moments: Record<string, number>; men: Record<string, { at: number; clip: string; fps: number; p: number[][] }> }

/** Everyone in a performance: who he is, where he starts, and his clip on his path. */
function play(P: Performance): { cast: CastMember[]; tracks: Track[] } {
  const cast: CastMember[] = [], tracks: Track[] = [];
  let far = 0;
  for (const [id, m] of Object.entries(P.men)) {
    // a man who comes in later waits far up the pitch, out of every shot
    cast.push({ id, role: id === "you" ? "you" : "teammate", look: { back: true }, mark: m.at > 0 ? [-30 - 2 * far++, 0, 80] : [m.p[0][0], 0, m.p[0][1]], face: m.p[0][2] });
    tracks.push({ type: "clip", at: m.at, actor: id, clip: m.clip, raw: true, blendIn: 0 });
    tracks.push({ type: "travel", at: m.at, actor: id, dur: P.dur - m.at, fps: m.fps, p: m.p });
  }
  return { cast, tracks };
}

/** His face through the scene: [[from second, expression], …], each until the next. */
const faces = (actor: string, end: number, list: [number, Expression, number?][]): Track[] =>
  list.map(([at, expression, amount], i) => ({ type: "face", at, actor, expression, dur: (list[i + 1]?.[0] ?? end) - at + 0.12, blendIn: 0.12, ...(amount ? { amount } : {}) }));
/** A hand's shapes through the scene, the same way. */
const hands = (actor: string, hand: "L" | "R" | "both", end: number, list: [number, HandPose][]): Track[] =>
  list.map(([at, pose], i) => ({ type: "hand", at, actor, hand, pose, dur: (list[i + 1]?.[0] ?? end) - at + 0.1, blendIn: 0.14 }));
const sounds = (list: [number, string, number][]): Track[] => list.map(([at, cue, volume]) => ({ type: "sound", at, dur: 0, cue, volume }));
/** One operator, from `at` to `to`. */
const shot = (name: string, at: number, to: number, rail: CameraRail): Track =>
  ({ type: "camera", at, dur: to - at, cut: "cut", name, shot: { preset: "full", subject: { actor: "you" }, rail } });

/** A TV camera's long lens: he is sharp, the fans well behind him are soft, and a team-mate comes into focus as he arrives. */
const LONG_LENS = { from: 1.5, to: 14, size: 0.0042 };

/** crowd: the moments his fans leap with him. */
type Beats = { title: string; key: [number, number, number]; near: [number, number]; crowd: (m: Record<string, number>) => number[]; tracks: (P: Performance) => Track[] };

const SCENES: Record<CelebrationId, { data: Performance; beats: Beats }> = {
  "long-slide": {
    data: slide as unknown as Performance,
    beats: {
      title: "The Long Slide", key: [0.55, 0.75, 0.45], near: [1, -4], crowd: (m) => [m.hit, m.stop + 0.5, m.cheer],
      tracks: ({ dur, moments: m }) => [
        // the run: a man with a camera on his heels, sinking as he drops; the cut comes with the knees
        shot("On his heels", 0, m.hit, {
          with: { actor: "you", pos: true, look: true, lag: 0.16 }, hand: 0.022, soft: LONG_LENS,
          keys: [
            { t: 0, pos: [-3.3, 0.8, 1.5], look: [0.7, 1.2, -0.25], lens: 52 },
            { t: m.off - 0.25, pos: [-3.1, 0.62, 1.55], look: [0.65, 1.22, -0.22], lens: 47 },
            { t: m.hit, pos: [-2.85, 0.4, 1.65], look: [0.5, 0.98, -0.15], lens: 41 },
          ],
        }),
        // the slide: from the grass by the flag: he comes at it and fills it, his knees in the picture until he stops.
        // In for the roar, then back and up to let the others in
        shot("From the grass by the flag", m.hit, dur, {
          with: { actor: "you", look: true, lag: 0.09 }, hand: 0.009, soft: LONG_LENS,
          keys: [
            { t: 0, pos: [0.98, 0.27, 4.6], look: [0, 1.12, 0], lens: 72, tall: 1.25 },
            { t: 0.9, pos: [0.94, 0.28, 4.54], look: [-0.05, 1.08, 0.11], lens: 66, tall: 1.23 },
            { t: m.stop - m.hit, pos: [0.86, 0.32, 4.44], look: [0, 1.02, 0], lens: 54, tall: 1.31 },
            { t: m.stop + 0.7 - m.hit, pos: [0.76, 0.36, 4.34], look: [0, 1.12, 0], lens: 68 },
            { t: m.stop1 - 0.1 - m.hit, pos: [0.7, 0.42, 4.36], look: [-0.08, 1.16, 0.03], lens: 53 },
            { t: m.land2 - m.hit, pos: [0.62, 0.52, 4.5], look: [-0.1, 1.25, 0.02], lens: 49 },
            { t: dur - m.hit, pos: [0.32, 0.64, 4.46], look: [-0.15, 1.25, 0.02], lens: 50 },
          ],
          kicks: [[0.02, 0.014], [m.stop + 0.5 - m.hit, 0.007], [m.stop1 - m.hit, 0.006]],
        }),
        ...faces("you", dur, [[0, "whoop", 0.6], [m.off - 0.1, "determined"], [m.hit + 0.1, "whoop"], [m.stop + 0.1, "whoop", 0.5], [m.stop + 0.32, "bellow"], [m.stop1 - 0.05, "whoop", 0.8], [m.cheer - 0.12, "bellow"], [m.cheer + 0.28, "whoop", 0.8], [m.cheer + 0.34, "bellow"], [m.cheer + 0.7, "whoop", 0.8], [m.cheer + 0.78, "bellow"]]),
        // he shuts his eyes and lets it wash over him for half a second, in the middle of the slide
        { type: "face", at: m.hit + 0.7, actor: "you", expression: "eyes-closed", amount: 0.85, dur: 0.75, blendIn: 0.2 },
        ...hands("you", "L", dur, [[0, "relax"], [m.off - 0.5, "spread"], [m.hit + 0.86, "fist"]]),
        ...hands("you", "R", dur, [[0, "relax"], [m.off - 0.5, "spread"], [m.hit + 0.86, "fist"], [m.stop1 - 0.22, "open"], [m.stop1 + 0.1, "flat"]]),
        ...faces("mate1", dur, [[0, "elated"], [m.stop1, "bellow"], [m.stop1 + 0.42, "elated"], [m.cheer - 0.12, "whoop"], [m.cheer + 0.42, "bellow"], [m.cheer + 0.86, "whoop"]]),
        ...hands("mate1", "L", dur, [[0, "open"], [m.stop1 - 0.2, "flat"]]),
        ...hands("mate1", "R", dur, [[0, "relax"], [m.hit1 - 0.8, "fist"]]),
        ...faces("mate2", dur, [[0, "elated"], [m.land2, "bellow"], [m.land2 + 0.46, "elated"], [m.cheer + 0.52, "whoop"]]),
        ...hands("mate2", "R", dur, [[0, "relax"], [m.land2 - 0.35, "open"], [m.land2, "grip"]]),
        ...hands("mate2", "L", dur, [[0, "relax"], [m.land2 - 0.6, "fist"]]),
        ...faces("mate3", dur, [[0, "elated"], [4.4, "whoop"], [5.0, "bellow"], [5.5, "whoop"]]),
        ...hands("mate3", "both", dur, [[0, "relax"], [4.3, "spread"]]),
        { type: "fx", fx: "turf", at: m.hit, dur: m.stop - m.hit, around: { actor: "you", local: [0, 0, 0.2] }, width: 0.26 },
        { type: "fx", fx: "turf", at: m.hit1, dur: m.stop1 - m.hit1, around: { actor: "mate1", local: [0, 0, 0.2] }, width: 0.26, amount: 0.6 },
        ...sounds([[0.01, "crowd-roar", 0.85], [m.hit, "turf-slide", 0.9], [m.stop + 0.3, "crowd-roar", 1], [m.hit1, "turf-slide", 0.35], [m.cheer - 1.1, "fans-chant", 0.8]]),
      ],
    },
  },
  "big-landing": {
    data: landing as unknown as Performance,
    beats: {
      title: "The Big Landing", key: [-0.6, 0.8, 0.5], near: [0.5, -5], crowd: (m) => [m.land, m.cheer - 0.06],
      tracks: ({ dur, moments: m }) => [
        // one man with a camera, one take: on his heels as he runs at the fans, down as he leaps, and there he is,
        // landing with his face to the lens. In for the roar, back to let the others in
        shot("One take, on his heels", 0, dur, {
          with: { actor: "you", pos: true, look: true, lag: 0.14 }, hand: 0.014, soft: LONG_LENS,
          keys: [
            { t: 0, pos: [-0.7, 0.95, 3.25], look: [0.35, 1.15, -0.5], lens: 50 },
            { t: m.plant - 0.1, pos: [-1.0, 0.62, 3.1], look: [0.25, 1.12, -0.35], lens: 45 },
            { t: m.off + 0.26, pos: [-1.35, 0.4, 3.2], look: [0.05, 1.42, -0.05], lens: 38 },
            { t: m.land + 0.02, pos: [-1.52, 0.36, 3.12], look: [0, 1.04, 0], lens: 39, up: 0.16, tall: 1.05 },
            { t: m.land + 0.5, pos: [-1.5, 0.38, 3.06], look: [0, 1.08, 0], lens: 40, up: 0.22, tall: 1.05 },
            { t: m.land + 1.0, pos: [-1.44, 0.46, 2.88], look: [0, 1.3, 0], lens: 59, tall: 0.82 },
            { t: m.second - 0.18, pos: [-1.52, 0.48, 3.45], look: [0.24, 1.14, 0.1], lens: 42, up: 0.44, tall: 1.02 },
            { t: m.second + 0.1, pos: [-1.64, 0.5, 3.95], look: [0.34, 1.12, 0.17], lens: 37, up: 0.64, tall: 1.03 },
            { t: m.hug + 0.2, pos: [-1.66, 0.54, 3.98], look: [0.24, 1.1, 0.13], lens: 37, up: 0.68, tall: 1.1 },
            { t: dur, pos: [-1.6, 0.58, 3.72], look: [0.23, 1.12, 0.12], lens: 38, up: 0.6, tall: 1.155 },
          ],
          kicks: [[m.land + 0.01, 0.03], [m.second + 0.01, 0.016], [m.hug + 0.02, 0.008]],
        }),
        ...faces("you", dur, [[0, "whoop", 0.6], [m.plant - 0.1, "determined"], [m.off + 0.2, "whoop", 0.8], [m.land - 0.04, "determined"], [m.land + 0.24, "bellow"], [m.free - 0.3, "elated"], [m.free + 0.02, "whoop"], [m.hug + 0.06, "elated"], [m.cheer - 0.08, "bellow"], [m.cheer + 0.24, "whoop", 0.8], [m.cheer + 0.36, "bellow"], [m.cheer + 0.68, "whoop", 0.8], [m.cheer + 0.8, "bellow"]]),
        ...hands("you", "L", dur, [[0, "relax"], [m.off - 0.2, "open"], [m.land - 0.2, "spread"], [m.free - 0.06, "fist"]]),
        ...hands("you", "R", dur, [[0, "relax"], [m.off - 0.2, "open"], [m.land - 0.2, "spread"], [m.free - 0.06, "fist"], [m.hug + 0.44, "open"], [m.hug + 0.7, "flat"]]),
        ...faces("mate1", dur, [[0, "elated"], [m.second - 0.05, "determined"], [m.second + 0.14, "bellow"], [m.free + 0.24, "elated"], [m.hug + 0.1, "bellow"], [m.cheer, "elated"], [m.cheer + 0.3, "whoop"]]),
        ...hands("mate1", "L", dur, [[0, "relax"], [m.second - 0.5, "spread"], [m.free + 0.16, "fist"]]),
        ...hands("mate1", "R", dur, [[0, "relax"], [m.second - 0.5, "spread"], [m.free + 0.3, "point"]]),
        ...faces("mate2", dur, [[0, "elated"], [m.hug - 0.3, "whoop"], [m.hug + 0.4, "bellow"], [m.cheer + 0.36, "elated"], [m.cheer + 0.78, "bellow"]]),
        ...hands("mate2", "L", dur, [[0, "relax"], [m.hug - 0.5, "open"], [m.hug + 0.12, "grip"]]),
        ...hands("mate2", "R", dur, [[0, "relax"], [m.hug - 0.4, "fist"]]),
        ...faces("mate3", dur, [[0, "elated"], [4.3, "bellow"], [4.9, "whoop"]]),
        ...hands("mate3", "both", dur, [[0, "relax"], [4.0, "spread"]]),
        { type: "fx", fx: "turf", at: m.off - 0.05, dur: 0.06, around: { actor: "you", local: [0, 0, -0.1] }, width: 0.06, amount: 0.25 },
        { type: "fx", fx: "turf", at: m.land, dur: 0.08, around: { actor: "you", local: [0, 0, 0.04] }, width: 0.92 },
        { type: "fx", fx: "turf", at: m.second, dur: 0.08, around: { actor: "mate1", local: [0, 0, 0.04] }, width: 0.88, amount: 0.7 },
        ...sounds([[0.01, "crowd-roar", 0.8], [m.land, "turf-land", 1], [m.land + 0.22, "crowd-roar", 1], [m.second, "turf-land", 0.6], [m.hug - 0.1, "fans-chant", 0.8]]),
      ],
    },
  },
};

export const CELEBRATIONS = (Object.keys(SCENES) as CelebrationId[]).map((id) => ({ id, title: SCENES[id].beats.title, dur: SCENES[id].data.dur }));

export function celebrationScene(id: CelebrationId, g: CelebrationGround = {}): CutsceneScript {
  const { data: P, beats } = SCENES[id];
  const { cast, tracks } = play(P);
  return {
    id: `celebration-${id}`, title: beats.title, duration: P.dur, seed: g.seed ?? 5, cuts: "own", clipFiles: [`celeb-${id}`],
    set: {
      location: "corner", mood: g.mood ?? "floodlit-night", look: "real",
      options: { capacity: g.capacity ?? 42000, end: g.end ?? "home", away: g.away ?? "#1d4ed8", away2: g.away2 ?? "#ffffff", nearX: beats.near[0], nearZ: beats.near[1], beats: beats.crowd(P.moments).map((x) => x.toFixed(2)).join(","), keyX: beats.key[0], keyY: beats.key[1], keyZ: beats.key[2] },
    },
    cast,
    tracks: [...tracks, ...beats.tracks(P)],
  };
}
